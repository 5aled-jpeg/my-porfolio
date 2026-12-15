import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import FrostedFolderLookbook, { PROJECT_SHEETS } from "./FrostedFolderLookbook";
import HandwrittenCallout from "../ui/HandwrittenCallout";

export default function GlassProjectsFolderWidget() {
  const [overlayMounted, setOverlayMounted] = useState(false);
  const [folderOpen, setFolderOpen] = useState(false);
  const [closing, setClosing] = useState(false);

  const pointerDownPos = useRef(null);
  const closeFallbackTimer = useRef(null);

  const openOverlay = useCallback(() => {
    if (closeFallbackTimer.current) {
      clearTimeout(closeFallbackTimer.current);
      closeFallbackTimer.current = null;
    }
    setClosing(false);
    setFolderOpen(false);
    setOverlayMounted(true);
  }, []);

  // Once the full-stage overlay mounts closed, kick the spring opening animation
  useEffect(() => {
    if (!overlayMounted || closing) return;
    const t = setTimeout(() => {
      setFolderOpen(true);
    }, 60);
    return () => clearTimeout(t);
  }, [overlayMounted, closing]);

  const startClosing = useCallback(() => {
    if (!overlayMounted || closing) return;
    setClosing(true);
    setFolderOpen(false);
    // Safety fallback in case reduced motion or animation skips onRestClosed
    closeFallbackTimer.current = setTimeout(() => {
      setOverlayMounted(false);
      setClosing(false);
    }, 1500);
  }, [overlayMounted, closing]);

  const handleRestClosed = useCallback(() => {
    if (!closing) return;
    if (closeFallbackTimer.current) {
      clearTimeout(closeFallbackTimer.current);
      closeFallbackTimer.current = null;
    }
    setTimeout(() => {
      setOverlayMounted(false);
      setClosing(false);
    }, 120);
  }, [closing]);

  // Escape key closes the expanded projects folder
  useEffect(() => {
    if (!overlayMounted) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        startClosing();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [overlayMounted, startClosing]);

  useEffect(() => {
    return () => {
      if (closeFallbackTimer.current) clearTimeout(closeFallbackTimer.current);
    };
  }, []);

  const handlePointerDown = (e) => {
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleWidgetAction = () => {
    // Prevent opening if user just dragged the widget on the desktop
    if (pointerDownPos.current) {
      const last = window.__fflLastPointerUp;
      if (last) {
        const dx = Math.abs(last.x - pointerDownPos.current.x);
        const dy = Math.abs(last.y - pointerDownPos.current.y);
        if (dx >= 6 || dy >= 6) return;
      }
    }
    openOverlay();
  };

  const handlePointerUp = (e) => {
    window.__fflLastPointerUp = { x: e.clientX, y: e.clientY };
  };

  return (
    <>
      {/* Compact Desktop Widget — floats directly on the desktop with no black box */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        className="w-[295px] h-[365px] relative select-none shrink-0 pointer-events-auto"
        style={{ background: "transparent" }}
      >
        <FrostedFolderLookbook
          title="Projects"
          subtitle="Selected works"
          line="Khaled · 2026"
          footer="4 Live builds"
          wordmark="Folio"
          sheets={PROJECT_SHEETS}
          openLabel="Open projects"
          closeLabel="Close file"
          background="transparent"
          height="100%"
          onShellClick={handleWidgetAction}
        />

        {/* Handwritten callout arrow pointing to the Projects lookbook widget */}
        <HandwrittenCallout
          variant="projects"
          hidden={overlayMounted}
          className="hidden min-[700px]:block absolute right-[calc(100%-24px)] top-[46%] -translate-y-1/2 z-10"
        />
      </div>

      {/* Expanded Studio Spread Portal — transparent floating stage over blurred desktop */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {overlayMounted && (
              <motion.div
                key="projects-folder-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                onClick={startClosing}
                className="fixed inset-0 z-[9990] flex items-center justify-center p-4 sm:p-8"
                style={{
                  background: "rgba(4, 5, 8, 0.36)",
                  backdropFilter: "blur(14px)",
                  WebkitBackdropFilter: "blur(14px)",
                }}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="relative w-full max-w-[1140px] h-[min(84vh,640px)]"
                  style={{ background: "transparent" }}
                >
                  <FrostedFolderLookbook
                    title="Projects"
                    subtitle="Selected works archive"
                    line="Khaled · 2026"
                    footer="Click any sheet to visit"
                    wordmark="Folio"
                    sheets={PROJECT_SHEETS}
                    openLabel="Open projects"
                    closeLabel="Close file"
                    background="transparent"
                    height="100%"
                    controlledOpen={folderOpen}
                    onOpenChange={(next) => {
                      if (!next) startClosing();
                    }}
                    onRestClosed={handleRestClosed}
                  />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
