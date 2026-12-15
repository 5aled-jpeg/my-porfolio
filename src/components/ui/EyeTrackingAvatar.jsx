import React, { useEffect, useId, useRef } from "react";

// Pixel-measured normalized 0..1000 SVG paths aligned to public/icons/khaled-memoji.jpg (1024x1024)
const LEFT_EYE_PATH =
  "M 366 455 C 377 436, 398 430, 415 431 C 433 432, 446 440, 454 450 C 446 460, 431 464, 411 465 C 390 465, 374 462, 366 455 Z";
const RIGHT_EYE_PATH =
  "M 546 450 C 554 439, 569 431, 587 431 C 606 431, 623 438, 634 455 C 626 462, 610 465, 589 465 C 569 464, 554 460, 546 450 Z";

const LEFT_UPPER_LASH =
  "M 365 455 C 377 435, 398 429, 415 430 C 433 431, 447 439, 455 450";
const RIGHT_UPPER_LASH =
  "M 545 450 C 553 438, 569 430, 587 430 C 606 430, 623 437, 635 455";

const LEFT_CENTER = { x: 411, y: 447 };
const RIGHT_CENTER = { x: 589, y: 447 };

// Max gaze excursion in 0..1000 SVG space
const MAX_X = 14.5;
const MAX_Y = 8.5;

export default function EyeTrackingAvatar({
  src,
  alt = "user",
  className = "",
  bgColor = "transparent",
  active = true,
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const containerRef = useRef(null);
  const leftIrisRef = useRef(null);
  const rightIrisRef = useRef(null);
  const leftHighlightRef = useRef(null);
  const rightHighlightRef = useRef(null);
  const leftLidRef = useRef(null);
  const rightLidRef = useRef(null);

  const isKhaledMemoji =
    typeof src === "string" && src.includes("khaled-memoji");

  // Smooth spring-lerp eye tracking loop (runs only while eyes are moving)
  useEffect(() => {
    if (!isKhaledMemoji || !active) return;

    const state = {
      tx: 0,
      ty: 0,
      cx: 0,
      cy: 0,
      raf: 0,
    };

    const applyTransform = (x, y) => {
      const irisTransform = `translate(${x.toFixed(2)} ${y.toFixed(2)})`;
      // Catchlight shifts slightly less than the iris so the studio light feels fixed in 3D space
      const glintTransform = `translate(${(x * 0.45).toFixed(2)} ${(
        y * 0.45
      ).toFixed(2)})`;
      if (leftIrisRef.current)
        leftIrisRef.current.setAttribute("transform", irisTransform);
      if (rightIrisRef.current)
        rightIrisRef.current.setAttribute("transform", irisTransform);
      if (leftHighlightRef.current)
        leftHighlightRef.current.setAttribute("transform", glintTransform);
      if (rightHighlightRef.current)
        rightHighlightRef.current.setAttribute("transform", glintTransform);
    };

    const tick = () => {
      const dx = state.tx - state.cx;
      const dy = state.ty - state.cy;
      state.cx += dx * 0.18;
      state.cy += dy * 0.18;

      if (Math.abs(dx) < 0.04 && Math.abs(dy) < 0.04) {
        state.cx = state.tx;
        state.cy = state.ty;
        applyTransform(state.cx, state.cy);
        state.raf = 0;
        return;
      }

      applyTransform(state.cx, state.cy);
      state.raf = requestAnimationFrame(tick);
    };

    const kick = () => {
      if (!state.raf) state.raf = requestAnimationFrame(tick);
    };

    const handlePointerMove = (e) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      // Eyes sit right around 45% down the circular portrait
      const eyeCenterX = rect.left + rect.width * 0.5;
      const eyeCenterY = rect.top + rect.height * 0.45;
      const dx = e.clientX - eyeCenterX;
      const dy = e.clientY - eyeCenterY;
      const dist = Math.hypot(dx, dy);

      if (dist < 1) {
        state.tx = 0;
        state.ty = 0;
      } else {
        // Smooth radial curve so both close and corner cursor positions feel natural
        const norm = Math.tanh(dist / 190);
        const angle = Math.atan2(dy, dx);
        state.tx = Math.cos(angle) * MAX_X * norm;
        state.ty = Math.sin(angle) * MAX_Y * norm;
      }
      kick();
    };

    const handlePointerLeave = () => {
      state.tx = 0;
      state.ty = 0;
      kick();
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);

    // Subtle natural periodic blink every 4.2–7.2 seconds
    let blinkTimeout;
    let blinkCloseTimer;
    const scheduleBlink = () => {
      const delay = 4200 + Math.random() * 3000;
      blinkTimeout = setTimeout(() => {
        if (leftLidRef.current) leftLidRef.current.style.transform = "scaleY(1)";
        if (rightLidRef.current) rightLidRef.current.style.transform = "scaleY(1)";
        blinkCloseTimer = setTimeout(() => {
          if (leftLidRef.current) leftLidRef.current.style.transform = "scaleY(0)";
          if (rightLidRef.current) rightLidRef.current.style.transform = "scaleY(0)";
          scheduleBlink();
        }, 125);
      }, delay);
    };
    scheduleBlink();

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handlePointerLeave);
      cancelAnimationFrame(state.raf);
      clearTimeout(blinkTimeout);
      clearTimeout(blinkCloseTimer);
    };
  }, [isKhaledMemoji, active]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden flex items-center justify-center ${className}`}
      style={{ backgroundColor: bgColor }}
    >
      {/* Original untouched portrait image */}
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="w-full h-full object-cover select-none pointer-events-none"
      />

      {/* Pixel-aligned SVG eyes overlay for Khaled's Memoji */}
      {isKhaledMemoji && (
        <svg
          viewBox="0 0 1000 1000"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none select-none"
        >
          <defs>
            <clipPath id={`${uid}-left-clip`}>
              <path d={LEFT_EYE_PATH} />
            </clipPath>
            <clipPath id={`${uid}-right-clip`}>
              <path d={RIGHT_EYE_PATH} />
            </clipPath>

            {/* 3D shaded warm sclera matching Memoji studio lighting */}
            <radialGradient id={`${uid}-sclera`} cx="50%" cy="52%" r="60%">
              <stop offset="0%" stopColor="#efeae6" />
              <stop offset="68%" stopColor="#ddd4cd" />
              <stop offset="100%" stopColor="#bcae9f" />
            </radialGradient>

            {/* Upper eyelid soft cast shadow over sclera & iris */}
            <linearGradient id={`${uid}-lid-shadow`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e1009" stopOpacity="0.48" />
              <stop offset="32%" stopColor="#2c170c" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#2c170c" stopOpacity="0" />
            </linearGradient>

            {/* Warm espresso Memoji iris shading */}
            <radialGradient id={`${uid}-iris`} cx="48%" cy="46%" r="54%">
              <stop offset="0%" stopColor="#3c2313" />
              <stop offset="58%" stopColor="#52321b" />
              <stop offset="86%" stopColor="#321c0e" />
              <stop offset="100%" stopColor="#1b0e07" />
            </radialGradient>
          </defs>

          {/* ── LEFT EYE ── */}
          <g clipPath={`url(#${uid}-left-clip)`}>
            {/* Sclera base covering static eye */}
            <path d={LEFT_EYE_PATH} fill={`url(#${uid}-sclera)`} />

            {/* Moving Iris + Pupil */}
            <g ref={leftIrisRef}>
              <circle
                cx={LEFT_CENTER.x}
                cy={LEFT_CENTER.y}
                r="23"
                fill={`url(#${uid}-iris)`}
              />
              {/* Subtle warm lower iris bounce light */}
              <ellipse
                cx={LEFT_CENTER.x}
                cy={LEFT_CENTER.y + 9}
                rx="13"
                ry="6"
                fill="#7a4c2a"
                opacity="0.32"
              />
              {/* Pupil */}
              <circle
                cx={LEFT_CENTER.x}
                cy={LEFT_CENTER.y}
                r="12.2"
                fill="#101112"
              />
            </g>

            {/* Glossy 3D catchlights */}
            <g ref={leftHighlightRef}>
              <circle
                cx={LEFT_CENTER.x - 7.5}
                cy={LEFT_CENTER.y - 8.5}
                r="4.6"
                fill="#ffffff"
                opacity="0.92"
              />
              <circle
                cx={LEFT_CENTER.x + 8}
                cy={LEFT_CENTER.y + 7.5}
                r="1.7"
                fill="#ffffff"
                opacity="0.28"
              />
            </g>

            {/* Top eyelid cast shadow */}
            <rect
              x="362"
              y="428"
              width="98"
              height="40"
              fill={`url(#${uid}-lid-shadow)`}
            />

            {/* Periodic blink eyelid */}
            <rect
              ref={leftLidRef}
              x="362"
              y="428"
              width="98"
              height="40"
              fill="#d69c77"
              style={{
                transformOrigin: "411px 429px",
                transform: "scaleY(0)",
                transition: "transform 110ms ease-in-out",
              }}
            />
          </g>
          {/* Crisp dark upper lash line seam */}
          <path
            d={LEFT_UPPER_LASH}
            fill="none"
            stroke="#2a170e"
            strokeWidth="4.2"
            strokeLinecap="round"
            opacity="0.88"
          />

          {/* ── RIGHT EYE ── */}
          <g clipPath={`url(#${uid}-right-clip)`}>
            {/* Sclera base covering static eye */}
            <path d={RIGHT_EYE_PATH} fill={`url(#${uid}-sclera)`} />

            {/* Moving Iris + Pupil */}
            <g ref={rightIrisRef}>
              <circle
                cx={RIGHT_CENTER.x}
                cy={RIGHT_CENTER.y}
                r="23"
                fill={`url(#${uid}-iris)`}
              />
              {/* Subtle warm lower iris bounce light */}
              <ellipse
                cx={RIGHT_CENTER.x}
                cy={RIGHT_CENTER.y + 9}
                rx="13"
                ry="6"
                fill="#7a4c2a"
                opacity="0.32"
              />
              {/* Pupil */}
              <circle
                cx={RIGHT_CENTER.x}
                cy={RIGHT_CENTER.y}
                r="12.2"
                fill="#101112"
              />
            </g>

            {/* Glossy 3D catchlights */}
            <g ref={rightHighlightRef}>
              <circle
                cx={RIGHT_CENTER.x - 7.5}
                cy={RIGHT_CENTER.y - 8.5}
                r="4.6"
                fill="#ffffff"
                opacity="0.92"
              />
              <circle
                cx={RIGHT_CENTER.x + 8}
                cy={RIGHT_CENTER.y + 7.5}
                r="1.7"
                fill="#ffffff"
                opacity="0.28"
              />
            </g>

            {/* Top eyelid cast shadow */}
            <rect
              x="542"
              y="428"
              width="98"
              height="40"
              fill={`url(#${uid}-lid-shadow)`}
            />

            {/* Periodic blink eyelid */}
            <rect
              ref={rightLidRef}
              x="542"
              y="428"
              width="98"
              height="40"
              fill="#d69c77"
              style={{
                transformOrigin: "589px 429px",
                transform: "scaleY(0)",
                transition: "transform 110ms ease-in-out",
              }}
            />
          </g>
          {/* Crisp dark upper lash line seam */}
          <path
            d={RIGHT_UPPER_LASH}
            fill="none"
            stroke="#2a170e"
            strokeWidth="4.2"
            strokeLinecap="round"
            opacity="0.88"
          />
        </svg>
      )}
    </div>
  );
}
