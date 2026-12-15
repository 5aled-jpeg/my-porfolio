import { useEffect, useState } from "react";

/**
 * Tracks whether a window/app container is narrower than `threshold` px
 * using ResizeObserver so apps adapt smoothly on both phones and narrow desktop windows.
 */
export function useWindowCompact(ref, threshold = 580) {
  const [isCompact, setIsCompact] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth < threshold + 40;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = (width) => {
      if (width > 0) {
        setIsCompact(width < threshold);
      }
    };

    update(el.getBoundingClientRect().width);

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          update(entry.contentRect.width);
        }
      });
      observer.observe(el);
      return () => observer.disconnect();
    }

    const onResize = () => update(el.getBoundingClientRect().width);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [ref, threshold]);

  return isCompact;
}

export default useWindowCompact;
