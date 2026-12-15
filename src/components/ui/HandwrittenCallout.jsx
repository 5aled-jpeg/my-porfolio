import React from "react";

/**
 * Hand-drawn coral-red annotation arrows paired with Caveat handwriting script.
 * Pure pointer-events-none overlay callouts designed for the Lock Screen and Desktop.
 */
const HANDWRITING_STYLE = {
  fontFamily: "'Caveat', cursive",
  color: "#F26A5B",
  textShadow: "0 1px 10px rgba(0, 0, 0, 0.55)",
};

const ARROW_STROKE = "#F26A5B";

export function HandwrittenCallout({
  variant = "login",
  className = "",
  hidden = false,
}) {
  const visibilityClass = hidden
    ? "opacity-0 scale-95"
    : "opacity-95 scale-100";

  if (variant === "login") {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none transition-all duration-300 ${visibilityClass} ${className}`}
      >
        <div className="relative flex items-start">
          {/* Handwritten 2-line label */}
          <div
            className="text-[22px] sm:text-[24px] font-semibold leading-[0.95] text-center whitespace-nowrap -rotate-[6deg] mt-1"
            style={HANDWRITING_STYLE}
          >
            <div>press here</div>
            <div>to login</div>
          </div>

          {/* Playful looping curved arrow pointing down-right into the login button */}
          <svg
            width="108"
            height="72"
            viewBox="0 0 116 74"
            fill="none"
            className="-ml-2 -mt-2 shrink-0 overflow-visible drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
          >
            <path
              d="M 8 28 C 28 6, 56 14, 52 32 C 48 46, 33 44, 37 31 C 43 13, 82 10, 102 60"
              stroke={ARROW_STROKE}
              strokeWidth="2.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 90 54 L 103 62 L 108 48"
              stroke={ARROW_STROKE}
              strokeWidth="2.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    );
  }

  if (variant === "socials") {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none transition-all duration-300 ${visibilityClass} ${className}`}
      >
        <div className="relative flex items-start">
          {/* Curved arrow arcing up-left toward the desktop folder (matching "try dragging this!" curve) */}
          <svg
            width="62"
            height="42"
            viewBox="0 0 68 44"
            fill="none"
            className="shrink-0 -mt-1 overflow-visible drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]"
          >
            <path
              d="M 55 37 C 54 15, 34 8, 9 14"
              stroke={ARROW_STROKE}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 18 7 L 7 14 L 18 20"
              stroke={ARROW_STROKE}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <div
            className="text-[20px] font-semibold leading-[0.95] whitespace-nowrap -rotate-[7deg] mt-4 -ml-2"
            style={HANDWRITING_STYLE}
          >
            <div>social media</div>
            <div className="pl-2">accounts</div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "projects") {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none transition-all duration-300 ${visibilityClass} ${className}`}
      >
        <div className="relative flex flex-col items-end">
          {/* Curved arrow arcing up-right toward the frosted Projects folder */}
          <svg
            width="74"
            height="42"
            viewBox="0 0 78 44"
            fill="none"
            className="-mb-3 mr-1 overflow-visible drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]"
          >
            <path
              d="M 10 38 C 16 14, 46 6, 69 20"
              stroke={ARROW_STROKE}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 58 13 L 70 21 L 57 25"
              stroke={ARROW_STROKE}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <span
            className="text-[22px] font-semibold leading-none whitespace-nowrap -rotate-[9deg] pr-5"
            style={HANDWRITING_STYLE}
          >
            projects!
          </span>
        </div>
      </div>
    );
  }

  if (variant === "booking") {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none opacity-100 ${className}`}
      >
        <div className="relative flex flex-col items-center">
          <div
            className="text-[20px] sm:text-[22px] font-bold leading-[0.92] text-center whitespace-nowrap -rotate-[6deg] translate-x-2"
            style={{
              fontFamily: "'Caveat', cursive",
              color: "#F26A5B",
              textShadow: "0 1px 8px rgba(0, 0, 0, 0.72), 0 0 2px rgba(0, 0, 0, 0.5)",
            }}
          >
            <div>book</div>
            <div>a call</div>
          </div>

          {/* Solid organic curved arrow pointing down to the Booking dock icon */}
          <svg
            width="38"
            height="36"
            viewBox="0 0 42 38"
            fill="none"
            className="-mt-0.5 overflow-visible drop-shadow-[0_2px_6px_rgba(0,0,0,0.68)]"
          >
            <path
              d="M 28 3 C 16 9, 14 21, 18 33"
              stroke={ARROW_STROKE}
              strokeWidth="2.55"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 11 26 L 18 34 L 24 25"
              stroke={ARROW_STROKE}
              strokeWidth="2.55"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    );
  }

  return null;
}

export default HandwrittenCallout;
