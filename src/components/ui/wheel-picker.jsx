import React, { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { animate, useReducedMotion } from "framer-motion";

const ROW = 34;
// Five and a half rows: two full rows either side of the selection plus the
// foreshortened edge of a third, which is what sells the 3D cylinder curve.
const HEIGHT = 180;
const PAD = (HEIGHT - ROW) / 2;
// Each row sits this far around the drum, so the fifth row away reaches 90deg.
const STEP = 18;
const RADIUS = ROW / ((STEP * Math.PI) / 180);
// Apple's projection constant for natural flick deceleration.
const DECELERATION = 0.995;
// Critically damped spring so the wheel settles without flashing the wrong value.
const GLIDE = { type: "spring", visualDuration: 0.35, bounce: 0 };
const DRAG_SLOP = 4;

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));
const PERIODS = ["AM", "PM"];

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

function cn(...inputs) {
  return inputs.filter(Boolean).join(" ");
}

export function WheelPicker({ value, onChange, isDarkMode = true, className }) {
  const minute = String(value.minute).padStart(2, "0");

  return (
    <div
      role="group"
      aria-label="Pick a time"
      className={cn(
        "flex w-full flex-col items-center gap-3.5 rounded-2xl border px-3 pt-3 pb-4 transition-colors",
        isDarkMode
          ? "border-white/[0.08] bg-[#0B0B0D]"
          : "border-black/[0.08] bg-[#F7F6F2]",
        className
      )}
    >
      <div className="relative flex w-full justify-center gap-1.5">
        {/* Centered translucent highlight band behind transparent 3D columns */}
        <div
          aria-hidden="true"
          style={{ height: ROW }}
          className={cn(
            "pointer-events-none absolute inset-x-1 top-1/2 -translate-y-1/2 rounded-[11px]",
            isDarkMode
              ? "bg-white/[0.075] ring-1 ring-inset ring-white/[0.06]"
              : "bg-black/[0.055] ring-1 ring-inset ring-black/[0.05]"
          )}
        />
        <Column
          label="Hour"
          options={HOURS}
          index={clamp(value.hour - 1, 0, 11)}
          isDarkMode={isDarkMode}
          onIndexChange={(i) => onChange({ ...value, hour: i + 1 })}
        />
        <Column
          label="Minute"
          options={MINUTES}
          index={clamp(value.minute, 0, 59)}
          isDarkMode={isDarkMode}
          onIndexChange={(i) => onChange({ ...value, minute: i })}
        />
        <Column
          label="AM or PM"
          options={PERIODS}
          index={Math.max(0, PERIODS.indexOf(value.period))}
          isDarkMode={isDarkMode}
          onIndexChange={(i) => onChange({ ...value, period: PERIODS[i] })}
        />
      </div>

      <output
        aria-label="Selected time"
        className={cn(
          "text-3xl font-semibold tracking-[-0.03em] tabular-nums leading-none",
          isDarkMode ? "text-[#F5F5F7]" : "text-[#141416]"
        )}
      >
        {value.hour}:{minute}
        <span
          className={cn(
            "ml-1.5 text-base font-medium tracking-normal",
            isDarkMode ? "text-white/45" : "text-black/45"
          )}
        >
          {value.period}
        </span>
      </output>
    </div>
  );
}

const Column = memo(function Column({
  label,
  options,
  index,
  isDarkMode,
  onIndexChange,
}) {
  const reduceMotion = useReducedMotion() ?? false;
  const ref = useRef(null);
  const current = useRef(index);
  const goal = useRef(index);
  const glide = useRef(null);
  const report = useRef(onIndexChange);
  const drag = useRef(null);
  const suppressClick = useRef(false);
  const last = options.length - 1;

  useEffect(() => {
    report.current = onIndexChange;
  });

  // Paint rows straight onto the 3D cylinder from native scrollTop at 60fps
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rows = el.children;
    el.scrollTop = current.current * ROW;
    let lo = 0;
    let hi = rows.length - 1;
    let frame = 0;

    const paint = () => {
      frame = 0;
      const pos = el.scrollTop / ROW;
      const nextLo = Math.max(0, Math.floor(pos) - 6);
      const nextHi = Math.min(rows.length - 1, Math.ceil(pos) + 6);
      for (let i = Math.min(lo, nextLo); i <= Math.max(hi, nextHi); i++) {
        const style = rows[i].style;
        const offset = i - pos;
        const angle = offset * STEP;
        if (Math.abs(angle) >= 90) {
          style.opacity = "0";
          style.transform = "";
          continue;
        }
        const rad = (angle * Math.PI) / 180;
        const dy = RADIUS * Math.sin(rad) - offset * ROW;
        const dz = RADIUS * (Math.cos(rad) - 1);
        style.transform = `translate3d(0, ${dy}px, ${dz}px) rotateX(${-angle}deg)`;
        style.opacity = String(Math.max(1 - Math.abs(offset) * 0.22, 0));
      }
      lo = nextLo;
      hi = nextHi;
      const centred = clamp(Math.round(pos), 0, rows.length - 1);
      if (centred !== current.current) {
        current.current = centred;
        report.current(centred);
      }
    };

    paint();
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      glide.current?.stop();
    };
  }, [options]);

  const restoreSnap = () => {
    if (ref.current) ref.current.style.scrollSnapType = "";
  };

  const interrupt = () => {
    if (!glide.current) return;
    glide.current.stop();
    glide.current = null;
    restoreSnap();
  };

  const glideTo = (target, velocity = 0) => {
    const el = ref.current;
    if (!el) return;
    glide.current?.stop();
    const row = clamp(target, 0, last);
    goal.current = row;
    if (reduceMotion) {
      glide.current = null;
      restoreSnap();
      el.scrollTop = row * ROW;
      return;
    }
    el.style.scrollSnapType = "none";
    glide.current = animate(el.scrollTop, row * ROW, {
      ...GLIDE,
      velocity,
      onUpdate: (v) => {
        el.scrollTop = v;
      },
      onComplete: () => {
        glide.current = null;
        restoreSnap();
      },
    });
  };

  useEffect(() => {
    if (index !== current.current && index !== goal.current) {
      glideTo(index);
    }
  });

  const rows = useMemo(
    () =>
      options.map((option, i) => (
        <div
          key={option}
          data-index={i}
          style={{ height: ROW, backfaceVisibility: "hidden" }}
          className={cn(
            "flex shrink-0 snap-center items-center justify-center text-[20px] font-medium tabular-nums opacity-0",
            isDarkMode ? "text-[#F5F5F7]" : "text-[#141416]"
          )}
        >
          {option}
        </div>
      )),
    [options, isDarkMode]
  );

  return (
    <div
      ref={ref}
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={last}
      aria-valuenow={index}
      aria-valuetext={options[index]}
      style={{
        height: HEIGHT,
        paddingBlock: PAD,
        perspective: 520,
        scrollbarWidth: "none",
      }}
      className={cn(
        "relative w-[68px] cursor-grab snap-y snap-mandatory overflow-y-auto overscroll-contain rounded-[11px] outline-none select-none active:cursor-grabbing [&::-webkit-scrollbar]:hidden",
        isDarkMode
          ? "focus-visible:ring-1 focus-visible:ring-white/40"
          : "focus-visible:ring-1 focus-visible:ring-black/30"
      )}
      onWheel={interrupt}
      onTouchStart={interrupt}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.pointerType !== "mouse" || e.button !== 0) return;
        interrupt();
        suppressClick.current = false;
        drag.current = {
          y: e.clientY,
          top: e.currentTarget.scrollTop,
          active: false,
          samples: [{ y: e.clientY, t: e.timeStamp }],
        };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const dy = e.clientY - d.y;
        if (!d.active) {
          if (Math.abs(dy) < DRAG_SLOP) return;
          d.active = true;
          suppressClick.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.style.scrollSnapType = "none";
        }
        e.currentTarget.scrollTop = d.top - dy;
        d.samples.push({ y: e.clientY, t: e.timeStamp });
        while (d.samples.length > 2 && e.timeStamp - d.samples[0].t > 100) {
          d.samples.shift();
        }
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        if (!d?.active) return;
        const first = d.samples[0];
        const end = d.samples[d.samples.length - 1];
        const dt = (end.t - first.t) / 1000;
        const velocity = dt > 0 ? -(end.y - first.y) / dt : 0;
        const projected =
          e.currentTarget.scrollTop +
          ((velocity / 1000) * DECELERATION) / (1 - DECELERATION);
        glideTo(Math.round(projected / ROW), velocity);
      }}
      onPointerCancel={() => {
        drag.current = null;
        restoreSnap();
      }}
      onClick={(e) => {
        if (suppressClick.current) {
          suppressClick.current = false;
          return;
        }
        const row = e.target.closest("[data-index]");
        if (row) glideTo(Number(row.dataset.index));
      }}
      onKeyDown={(e) => {
        const from = glide.current ? goal.current : current.current;
        const next = {
          ArrowUp: from - 1,
          ArrowDown: from + 1,
          PageUp: from - 5,
          PageDown: from + 5,
          Home: 0,
          End: last,
        }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        glideTo(next);
      }}
    >
      {rows}
    </div>
  );
});

export default WheelPicker;
