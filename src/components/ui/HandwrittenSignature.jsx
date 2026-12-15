import React, { useEffect, useMemo, useRef, useState } from "react";

/* Pen speed comes from the path itself: sampled once, each sample gets a cost
   from how sharply the line turns there, so the pen races down straight strokes
   and slows through loops naturally. Ink is 3 copies nudged along a slanted nib
   for authentic broad-edged calligraphy weight. */

// Calligraphic cursive "khaled freeman" with a natural pen-lift between words
// and a sweeping return swash underneath. ViewBox: "10 14 452 106".
export const KHALED_FREEMAN_SIGNATURE =
  // "khaled"
  "M 24 76 " +
  "C 32 54 44 26 40 20 C 36 16 28 32 23 78 " +
  "C 26 68 35 55 44 55 C 49 55 46 64 36 67 C 42 69 47 78 55 77 " +
  "C 64 56 76 26 72 20 C 68 16 60 32 56 78 " +
  "C 60 66 68 55 75 56 C 81 57 77 74 84 77 " +
  "C 91 77 104 60 112 56 C 103 52 91 61 91 71 C 91 80 101 80 109 70 C 112 64 113 58 112 57 C 110 66 109 76 116 77 " +
  "C 125 58 138 26 134 20 C 130 16 122 32 119 76 C 119 81 127 80 135 72 " +
  "C 144 65 151 59 149 55 C 146 52 137 59 136 70 C 136 79 146 80 156 72 " +
  "C 164 64 176 58 182 56 C 173 52 162 61 162 71 C 162 80 172 80 180 70 " +
  "C 188 52 198 26 195 20 C 192 16 184 36 180 76 C 180 81 189 80 198 72 " +
  // pen-lift -> "freeman"
  "M 218 68 " +
  "C 228 52 242 26 238 20 C 234 15 224 34 218 94 C 216 103 222 104 226 94 C 230 82 232 68 242 62 " +
  "C 248 58 253 54 256 54 C 254 62 252 72 254 77 C 258 76 265 68 273 62 " +
  "C 280 58 284 55 282 53 C 278 51 269 59 268 70 C 268 79 278 80 288 72 " +
  "C 296 66 306 58 304 54 C 300 51 291 59 290 70 C 290 79 300 80 310 72 " +
  "C 314 66 318 57 321 56 C 324 55 320 70 318 77 C 322 66 330 56 335 56 C 339 56 335 70 334 77 C 338 66 346 56 351 56 C 355 56 350 72 356 77 " +
  "C 363 77 375 61 383 56 C 374 52 363 61 363 71 C 363 80 373 80 381 70 C 384 64 385 58 384 57 C 382 66 382 76 389 77 " +
  "C 394 69 400 56 404 56 C 407 56 403 70 402 77 C 407 66 416 56 421 56 C 426 56 420 72 424 78 " +
  "C 429 83 442 76 450 66 C 464 50 448 95 382 97 C 284 100 170 102 68 108";

const DURATION = 4000;
const CURVE_DRAG = 10;
const SAMPLES = 460;
const NIB_STEP = 1.35;
const NIB_COPIES = 3;

function buildTiming(path) {
  const total = path.getTotalLength();
  const pts = Array.from({ length: SAMPLES + 1 }, (_, i) =>
    path.getPointAtLength((total * i) / SAMPLES)
  );
  const lengths = new Float32Array(SAMPLES + 1);
  const times = new Float32Array(SAMPLES + 1);
  let t = 0;
  for (let i = 1; i <= SAMPLES; i++) {
    lengths[i] = (total * i) / SAMPLES;
    const a = pts[Math.max(0, i - 2)];
    const b = pts[i - 1];
    const c = pts[i];
    const turn = Math.abs(
      Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x)
    );
    const bend = Math.min(turn, 2 * Math.PI - turn);
    t += 1 + CURVE_DRAG * bend;
    times[i] = t;
  }
  for (let i = 0; i <= SAMPLES; i++) times[i] /= t;
  return { lengths, times };
}

function lengthAt({ lengths, times }, time) {
  let lo = 0;
  let hi = times.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (times[mid] < time) lo = mid;
    else hi = mid;
  }
  const span = times[hi] - times[lo] || 1;
  return lengths[lo] + ((time - times[lo]) / span) * (lengths[hi] - lengths[lo]);
}

const penEase = (x) =>
  x < 0.08 ? (x / 0.08) ** 2 * 0.04 : 0.04 + (x - 0.08) * (0.96 / 0.92);

export function HandwrittenSignature({
  name = "khaled freeman",
  signature = KHALED_FREEMAN_SIGNATURE,
  viewBox = "12 12 454 106",
  scrollRef,
  replayKey = 0,
  onSignatureClick,
  className = "",
}) {
  const [reduceMotion, setReduceMotion] = useState(false);
  const [internalReplay, setInternalReplay] = useState(0);
  const root = useRef(null);
  const measure = useRef(null);
  const strokes = useRef([]);

  const subpaths = useMemo(
    () =>
      signature
        .split(/(?=M)/)
        .map((d) => d.trim())
        .filter(Boolean),
    [signature]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(mq.matches);
    const onChange = (e) => setReduceMotion(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  useEffect(() => {
    const el = root.current;
    const path = measure.current;
    if (!el || !path) return;

    const total = path.getTotalLength();
    const parts = strokes.current
      .slice(0, subpaths.length)
      .map((s) => s?.getTotalLength() ?? 0);
    const starts = parts.map((_, k) =>
      parts.slice(0, k).reduce((a, b) => a + b, 0)
    );

    const setDrawn = (len) => {
      strokes.current.forEach((s, i) => {
        if (!s) return;
        const k = i % subpaths.length;
        const part = parts[k];
        const drawn = Math.min(part, Math.max(0, len - starts[k]));
        s.style.strokeDasharray = `${part} ${part + 1}`;
        s.style.strokeDashoffset = String(part - drawn);
      });
    };

    setDrawn(0);

    let frame = 0;
    let start = 0;
    let timing = null;
    let finished = false;
    let pausedAt = 0;

    const tick = (now) => {
      if (!timing) return;
      if (!start) start = now;
      const p = Math.min(1, (now - start) / DURATION);
      setDrawn(lengthAt(timing, penEase(p)));
      if (p < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        finished = true;
        frame = 0;
      }
    };

    const startWriting = () => {
      if (finished || frame || pausedAt) return;
      if (reduceMotion) {
        finished = true;
        setDrawn(total);
        return;
      }
      timing ??= buildTiming(path);
      frame = requestAnimationFrame(tick);
    };

    const checkVisible = () => {
      if (finished || frame || pausedAt) return;
      const scroller = scrollRef?.current;
      const elRect = el.getBoundingClientRect();
      if (scroller) {
        const scRect = scroller.getBoundingClientRect();
        if (elRect.top < scRect.bottom - 16 && elRect.bottom > scRect.top) {
          startWriting();
        }
      } else if (elRect.top < window.innerHeight - 16 && elRect.bottom > 0) {
        startWriting();
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) startWriting();
      },
      { root: scrollRef?.current ?? null, threshold: 0.2 }
    );
    io.observe(el);

    const scrollerEl = scrollRef?.current;
    scrollerEl?.addEventListener("scroll", checkVisible, { passive: true });
    checkVisible();

    const onVisibility = () => {
      if (!frame && !pausedAt) return;
      if (document.hidden && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
        pausedAt = performance.now();
      } else if (!document.hidden && pausedAt) {
        start += performance.now() - pausedAt;
        pausedAt = 0;
        frame = requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      io.disconnect();
      scrollerEl?.removeEventListener("scroll", checkVisible);
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [subpaths, scrollRef, replayKey, internalReplay, reduceMotion]);

  return (
    <div
      ref={root}
      onClick={(e) => {
        e.stopPropagation();
        setInternalReplay((k) => k + 1);
        onSignatureClick?.();
      }}
      title="Click to replay signature"
      className={`inline-block cursor-pointer transition-opacity duration-150 hover:opacity-85 active:scale-[0.98] ${className}`}
    >
      <svg
        viewBox={viewBox}
        role="img"
        aria-label={`${name}'s signature`}
        className="h-11 sm:h-12 w-auto max-w-full overflow-visible text-white/95"
      >
        <path ref={measure} d={signature} fill="none" stroke="none" />
        {Array.from({ length: NIB_COPIES }, (_, copy) => (
          <g
            key={copy}
            transform={`translate(${copy * NIB_STEP} ${-copy * NIB_STEP})`}
          >
            {subpaths.map((d, k) => (
              <path
                key={k}
                ref={(el) => {
                  strokes.current[copy * subpaths.length + k] = el;
                }}
                data-subpath={k}
                d={d}
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ strokeDasharray: "0 1e4" }}
              />
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}

export default HandwrittenSignature;
