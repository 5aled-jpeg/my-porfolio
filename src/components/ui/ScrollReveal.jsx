import React, { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { HandwrittenSignature } from "./HandwrittenSignature";
import EyeTrackingAvatar from "./EyeTrackingAvatar";

// Short thumbs are hard to grab, so it never shrinks below this.
const MIN_THUMB = 32;

// Each word lights up over this share of the scroll, so several are always
// mid-fade and the edge between read and unread text stays soft.
const WINDOW = 0.14;

const SCROLL_REVEAL_CSS = `
@supports (animation-timeline: scroll()) {
  @media (prefers-reduced-motion: no-preference) {
    .scroll-reveal {
      scroll-timeline: --scroll-reveal y;
    }
    .scroll-reveal-word {
      animation: scroll-reveal-word linear both;
      animation-timeline: --scroll-reveal;
      animation-range: var(--start) var(--end);
    }
  }
}
@keyframes scroll-reveal-word {
  from {
    color: rgba(255, 255, 255, 0.32);
    opacity: 0.45;
    filter: blur(2.2px);
  }
  to {
    color: rgba(255, 255, 255, 0.96);
    opacity: 1;
    filter: blur(0px);
  }
}
`;

export function ScrollReveal({ text = "", blocks, label = "About me", className = "" }) {
  const normalizedBlocks =
    Array.isArray(blocks) && blocks.length > 0
      ? blocks
      : [{ id: "body", kind: "body", text }];

  const tokenizedBlocks = [];
  let runningIndex = 0;
  for (const block of normalizedBlocks) {
    const tokens = block.text.split(/\s+/).filter(Boolean).map((word) => ({
      word,
      index: runningIndex++,
    }));
    tokenizedBlocks.push({ ...block, tokens });
  }
  const totalWords = runningIndex;
  const last = Math.max(totalWords - 1, 1);

  const [reduceMotion, setReduceMotion] = useState(false);
  const [signatureClicks, setSignatureClicks] = useState(0);
  const easterEggUnlocked = signatureClicks >= 3;

  const scrollerRef = useRef(null);
  const trackRef = useRef(null);
  const thumbRef = useRef(null);
  const wordRefs = useRef([]);
  const drag = useRef(null);
  const supportsCssTimelineRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(mq.matches);
    supportsCssTimelineRef.current =
      typeof window.CSS !== "undefined" &&
      typeof window.CSS.supports === "function" &&
      window.CSS.supports("animation-timeline: scroll()");

    const onChange = (e) => setReduceMotion(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  // Written straight to the thumb (and JS fallback words if needed) on every scroll
  // so it tracks smoothly at 60fps without re-rendering React.
  const sync = useCallback(() => {
    const scroller = scrollerRef.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!scroller || !track || !thumb) return;

    const max = scroller.scrollHeight - scroller.clientHeight;
    const progress = max > 0 ? scroller.scrollTop / max : 0;

    const height = Math.max(
      (scroller.clientHeight / Math.max(scroller.scrollHeight, 1)) * track.clientHeight,
      MIN_THUMB
    );
    thumb.style.height = `${height}px`;
    thumb.style.transform = `translateY(${progress * (track.clientHeight - height)}px)`;

    // Fallback word reveal for browsers without CSS scroll-driven animation-timeline
    if (!supportsCssTimelineRef.current && !reduceMotion) {
      for (let i = 0; i < totalWords; i++) {
        const node = wordRefs.current[i];
        if (!node) continue;
        const start = (i / last) * (1 - WINDOW);
        const t = Math.max(0, Math.min(1, (progress - start) / WINDOW));
        const opacity = 0.42 + t * 0.58;
        const blur = (1 - t) * 2.2;
        node.style.opacity = opacity.toFixed(3);
        node.style.filter = blur < 0.05 ? "none" : `blur(${blur.toFixed(2)}px)`;
        node.style.color = `rgba(255, 255, 255, ${(0.34 + t * 0.62).toFixed(3)})`;
      }
    }
  }, [last, reduceMotion, totalWords]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [sync]);

  // How many px of scroll one px of thumb travel is worth.
  const ratio = () => {
    const scroller = scrollerRef.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!scroller || !track || !thumb) return 1;
    return (
      (scroller.scrollHeight - scroller.clientHeight) /
      Math.max(track.clientHeight - thumb.offsetHeight, 1)
    );
  };

  return (
    <div
      className={`relative h-[380px] w-[500px] max-w-[92vw] rounded-3xl bg-[#151517] border border-white/[0.09] shadow-[0_32px_80px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.08)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-white/40 ${className}`}
      style={{
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'SF Pro Display', sans-serif",
      }}
    >
      <style>{SCROLL_REVEAL_CSS}</style>

      {/* 44px fades hint that the text continues past each edge */}
      <div
        ref={scrollerRef}
        onScroll={sync}
        tabIndex={0}
        role="region"
        aria-label={label}
        className="scroll-reveal h-full overflow-y-auto overscroll-contain rounded-3xl outline-none [mask-image:linear-gradient(to_bottom,transparent,black_44px,black_calc(100%-44px),transparent)] [-webkit-mask-image:linear-gradient(to_bottom,transparent,black_44px,black_calc(100%-44px),transparent)] [scrollbar-width:none] notes-no-scrollbar"
      >
        {/* Padding puts the live reveal edge ~38% down from top from first line to last */}
        <div className="px-8 sm:px-10 pt-[136px] pb-8 text-pretty text-white/95">
          {tokenizedBlocks.map((block) => {
            const isSerif = block.kind === "quote" || block.kind === "author";
            const blockClass =
              block.kind === "lead"
                ? "text-[26px] sm:text-[30px] leading-[1.26] font-semibold tracking-[-0.025em] mb-4"
                : block.kind === "quote"
                  ? "text-[21px] sm:text-[24px] leading-[1.46] font-normal italic tracking-[-0.005em] border-l-2 border-white/20 pl-4 mt-8 mb-2.5"
                  : block.kind === "author"
                    ? "text-[15px] sm:text-[17px] leading-[1.4] font-normal italic tracking-[0.03em] pl-4 text-white/80"
                    : "text-[21px] sm:text-[23px] leading-[1.42] font-medium tracking-[-0.018em]";

            return (
              <p
                key={block.id}
                className={blockClass}
                style={
                  isSerif
                    ? { fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif" }
                    : undefined
                }
              >
                {block.tokens.map(({ word, index }) => {
                  const start = (index / last) * (1 - WINDOW);
                  return (
                    <Fragment key={index}>
                      <span
                        ref={(el) => {
                          wordRefs.current[index] = el;
                        }}
                        className="scroll-reveal-word inline-block will-change-[opacity,filter]"
                        style={{
                          "--start": `${start * 100}%`,
                          "--end": `${(start + WINDOW) * 100}%`,
                        }}
                      >
                        {word}
                      </span>{" "}
                    </Fragment>
                  );
                })}
              </p>
            );
          })}
        </div>

        {/* Broad-nib calligraphic signature + 3-click Khaled Easter egg */}
        <div className="px-8 sm:px-10 pt-2 pb-[110px] flex flex-wrap items-end justify-between gap-x-4 gap-y-5">
          <HandwrittenSignature
            name="khaled freeman"
            scrollRef={scrollerRef}
            onSignatureClick={() => {
              setSignatureClicks((prev) => {
                const next = prev + 1;
                if (next === 3 && scrollerRef.current) {
                  requestAnimationFrame(() => {
                    scrollerRef.current?.scrollTo({
                      top: scrollerRef.current.scrollHeight,
                      behavior: reduceMotion ? "auto" : "smooth",
                    });
                  });
                }
                return next;
              });
            }}
          />

          <AnimatePresence>
            {easterEggUnlocked && (
              <motion.div
                key="khaled-easter-egg"
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.55, y: 14, rotate: -6 }}
                animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.85, y: 8 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 360, damping: 22 }
                }
                className="relative flex flex-col items-end shrink-0"
              >
                {/* Cloud message bubble */}
                <motion.div
                  initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 8, scale: 0.85 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 380, damping: 24, delay: 0.1 }
                  }
                  className="relative mb-2.5 max-w-[184px] rounded-[18px] bg-white/95 px-3 py-2 text-[11.5px] font-medium leading-[1.3] text-[#141416] shadow-[0_12px_28px_rgba(0,0,0,0.45)] ring-1 ring-white/40"
                >
                  <span>ahaa you just discovered an easter egg</span>
                  {/* Thought-cloud trailing dots pointing down toward Khaled's avatar */}
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1.5 right-6 w-2.5 h-2.5 rounded-full bg-white/95 shadow-sm"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-3 right-4 w-1.5 h-1.5 rounded-full bg-white/90 shadow-sm"
                  />
                </motion.div>

                {/* Live SVG eye-tracking Memoji face */}
                <EyeTrackingAvatar
                  src="/icons/khaled-memoji.jpg"
                  alt="Khaled Easter Egg"
                  active={easterEggUnlocked}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-white/30 shadow-[0_10px_28px_rgba(0,0,0,0.55)]"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Custom draggable scrollbar rail outside the edge mask */}
      <div
        ref={trackRef}
        aria-hidden="true"
        className="group/bar absolute top-5 right-2.5 bottom-5 flex w-3.5 cursor-pointer touch-none justify-center"
        onPointerDown={(e) => {
          const scroller = scrollerRef.current;
          const thumb = thumbRef.current;
          if (!scroller || !thumb || e.button !== 0) return;
          if (e.target === thumb) {
            drag.current = { startY: e.clientY, startScroll: scroller.scrollTop };
            e.currentTarget.setPointerCapture(e.pointerId);
            return;
          }
          const box = e.currentTarget.getBoundingClientRect();
          const offset = e.clientY - box.top - thumb.offsetHeight / 2;
          scroller.scrollTo({
            top: offset * ratio(),
            behavior: reduceMotion ? "auto" : "smooth",
          });
        }}
        onPointerMove={(e) => {
          const scroller = scrollerRef.current;
          if (!drag.current || !scroller) return;
          scroller.scrollTop =
            drag.current.startScroll + (e.clientY - drag.current.startY) * ratio();
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
      >
        <div
          ref={thumbRef}
          className="w-1.5 rounded-full bg-white/25 transition-[width,background-color] duration-150 ease-out group-hover/bar:w-2 group-hover/bar:bg-white/45 group-active/bar:bg-white/65"
        />
      </div>
    </div>
  );
}

/**
 * Chromeless full-screen blurred modal for `about me.txt`.
 * No window manager, no titlebar — click anywhere outside or press Escape to exit.
 */
export function AboutMeOverlay({ isOpen, onClose, text, blocks }) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="about-me-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          onClick={onClose}
          className="fixed inset-0 z-[100001] flex flex-col items-center justify-center p-4 select-none"
          style={{
            background: "rgba(5, 6, 10, 0.56)",
            backdropFilter: "blur(22px)",
            WebkitBackdropFilter: "blur(22px)",
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex flex-col items-center"
          >
            <ScrollReveal label="About Khaled" text={text} blocks={blocks} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export default ScrollReveal;
