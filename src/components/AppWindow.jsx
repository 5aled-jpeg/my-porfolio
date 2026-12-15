import React, { useState, useRef, useEffect } from "react";
import { Rnd } from "react-rnd";
import { useAppStore } from "../store/Appstore.js";
import { AnimatePresence, motion } from "framer-motion";
import { toCanvas } from "html-to-image";
import { genieController, setAppSnapshot, getAppSnapshot, windowBoundsRegistry } from "./ui/GenieOverlay";

export default function AppWindow({ window: win }) {
  const close = useAppStore((s) => s.closeApp);
  const focus = useAppStore((s) => s.focusApp);
  const minimize = useAppStore((s) => s.minimizeApp);
  const toggleMaximize = useAppStore((s) => s.toggleMaximize);
  const isDarkMode = useAppStore((s) => s.isDarkMode);
  const [isVisible, setIsVisible] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const rndRef = useRef(null);

  // Calculate initial size and position
  const screenWidth = globalThis.innerWidth || 1200;
  const screenHeight = globalThis.innerHeight || 800;
  const isLaunchpad = win.appId === "Launchpad";
  const isGenie = win.appId === "Genie";
  const isMessages = win.appId === "Messages";
  const isFinder = win.appId === "Finder";
  const isMaps = win.appId === "Maps";
  const isFaceTime = win.appId === "FaceTime";
  const isPhone = win.appId === "Phone";
  const isContacts = win.appId === "Contacts";
  const isReminders = win.appId === "Reminders";
  const isBooking = win.appId === "Calendar";
  const isCompactPortrait = screenWidth < 640 && screenHeight > screenWidth;
  const isCompactLandscape = screenHeight < 520;
  const isNarrowDesktop = !isCompactPortrait && !isCompactLandscape && screenWidth < 1100;
  const desktopWidth = isBooking ? Math.min(736, screenWidth - 40) : isGenie ? Math.min(920, screenWidth * 0.78) : (isMaps || isFaceTime) ? screenWidth * 0.65 : (isMessages || isFinder || isPhone || isContacts || isReminders) ? screenWidth * 0.55 : isLaunchpad ? screenWidth * 0.45 : screenWidth * 0.7;
  const desktopHeight = isBooking ? Math.min(560, screenHeight - 104) : isGenie ? Math.min(650, screenHeight * 0.8) : (isMessages || isFinder || isMaps || isFaceTime || isPhone || isContacts || isReminders) ? screenHeight * 0.72 : isLaunchpad ? screenHeight * 0.65 : screenHeight * 0.76;
  const initialWidth = isCompactPortrait
    ? Math.max(280, screenWidth - 16)
    : isCompactLandscape
      ? Math.max(320, Math.min(screenWidth - 24, 700))
      : isNarrowDesktop
        ? Math.min(screenWidth - 28, isBooking ? 720 : Math.max(desktopWidth, 660))
        : desktopWidth;
  const initialHeight = isCompactPortrait
    ? Math.max(300, screenHeight - 92)
    : isCompactLandscape
      ? Math.max(240, screenHeight - 80)
      : isNarrowDesktop
        ? Math.min(screenHeight - 92, isBooking ? 560 : Math.max(desktopHeight, 520))
        : desktopHeight;
  const initialX = Math.max(8, Math.round((screenWidth - initialWidth) / 2));
  const initialY = isCompactPortrait || isCompactLandscape
    ? 32
    : Math.max(34, Math.round((screenHeight - initialHeight) / 2 - 16));

  // Track current size and position
  const [windowState, setWindowState] = useState({
    x: initialX,
    y: initialY,
    width: initialWidth,
    height: initialHeight,
  });
  
  // Store pre-maximize state
  const [preMaxState, setPreMaxState] = useState(null);

  const handleClose = () => {
    setIsVisible(false);
  };

  const handleExitComplete = () => {
    close(win.id);
  };

  const handleMinimize = () => {
    minimize(win.id);
  };

  const handleMaximize = () => {
    toggleMaximize(win.id);
  };

  // Map window appId to corresponding Dock app ID
  const getDockAppId = (id) => {
    const lower = (id || "").toLowerCase();
    if (lower === "textedit" || lower === "pdfviewer") return "finder";
    if (lower === "facetime") return "phone";
    if (lower === "spotify") return "music";
    if (lower === "gallary" || lower === "gallery") return "photos";
    return lower;
  };

  // Universal Genie minimize animation for ALL apps whenever win.minimized becomes true
  const prevMinimizedRef = useRef(win.minimized);

  useEffect(() => {
    if (!prevMinimizedRef.current && win.minimized) {
      const targetId = getDockAppId(win.appId);
      const dockIconEl =
        document.querySelector(`[data-app-id="${targetId}"]`) ||
        document.querySelector(`[title="${win.appId}" i]`) ||
        document.querySelector(`[aria-label="${win.appId}" i]`) ||
        document.querySelector(`[data-app-id="finder"]`);
      const rect = dockIconEl ? dockIconEl.getBoundingClientRect() : null;
      const dockPos = rect
        ? {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          }
        : {
            x: window.innerWidth / 2,
            y: window.innerHeight - 35,
          };

      // Get the exact live screen coordinates before hiding
      const el = rndRef.current?.getSelfElement();
      const domRect = el ? el.getBoundingClientRect() : null;
      const winRect = (domRect && domRect.width > 50 && domRect.height > 50)
        ? {
            x: domRect.left,
            y: domRect.top,
            width: domRect.width,
            height: domRect.height,
          }
        : {
            x: windowState.x,
            y: windowState.y,
            width: windowState.width,
            height: windowState.height,
          };

      // Store in shared bounds registry so Dock restore knows the exact position
      windowBoundsRegistry[win.appId.toLowerCase()] = { ...winRect };
      windowBoundsRegistry[targetId] = { ...winRect };

      // Also store on DOM elements for Dock restore
      const outerEl = document.querySelector(`.app-window-${win.appId.toLowerCase()}`);
      if (outerEl) {
        outerEl.dataset.lastX = winRect.x.toString();
        outerEl.dataset.lastY = winRect.y.toString();
        outerEl.dataset.lastW = winRect.width.toString();
        outerEl.dataset.lastH = winRect.height.toString();
      }
      if (el) {
        el.dataset.lastX = winRect.x.toString();
        el.dataset.lastY = winRect.y.toString();
        el.dataset.lastW = winRect.width.toString();
        el.dataset.lastH = winRect.height.toString();
      }

      genieController.play({
        dir: "minimize",
        appId: targetId,
        dock: dockPos,
        win: winRect,
        title: win.appId,
        texture: getAppSnapshot(win.appId),
        duration: 420,
      });
    }
    prevMinimizedRef.current = win.minimized;
  }, [win.minimized, win.appId, windowState]);

  // Pre-cache live app snapshot when window is idle/active
  useEffect(() => {
    if (!win.minimized && isVisible) {
      const timer = setTimeout(() => {
        const el =
          rndRef.current?.getSelfElement() ||
          document.querySelector(`.app-window-${win.appId.toLowerCase()}`);
        if (el) {
          toCanvas(el, { pixelRatio: 1, cacheBust: false })
            .then((canvas) => setAppSnapshot(win.appId, canvas))
            .catch(() => {});
        }
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [win.appId, win.minimized, isVisible, windowState]);

  // Handle maximize/restore
  useEffect(() => {
    if (win.maximized) {
      // Save current state before maximizing
      setPreMaxState({ ...windowState });
      // Maximize: fill screen below top bar
      setWindowState({
        x: 0,
        y: 28,
        width: globalThis.innerWidth || 1920,
        height: (globalThis.innerHeight || 1080) - 28,
      });
    } else if (preMaxState) {
      // Restore to previous size
      setWindowState(preMaxState);
    }
  }, [win.maximized]);

  // Hide if minimized (keep mounted so audio/video keeps playing)
  const minimizedStyle = win.minimized ? {
    opacity: 0,
    pointerEvents: 'none',
    visibility: 'hidden',
  } : {};

  // Resize handle styles for better visibility
  const resizeHandleStyles = {
    bottom: { cursor: 'ns-resize' },
    right: { cursor: 'ew-resize' },
    top: { cursor: 'ns-resize' },
    left: { cursor: 'ew-resize' },
    topRight: { cursor: 'nesw-resize' },
    bottomRight: { cursor: 'nwse-resize' },
    bottomLeft: { cursor: 'nesw-resize' },
    topLeft: { cursor: 'nwse-resize' },
  };

  return (
    <div style={minimizedStyle} className={`app-window-${win.appId.toLowerCase()}`}>
      <Rnd
        ref={rndRef}
        size={{ width: windowState.width, height: windowState.height }}
        position={{ x: windowState.x, y: windowState.y }}
        minWidth={Math.min(280, Math.max(240, (globalThis.innerWidth || 360) - 16))}
        minHeight={200}
        dragHandleClassName="window-drag-handle"
        cancel=".window-no-drag, [title='Close'], [title='Minimize'], [title='Maximize'], [title='Restore'], button, a, input, select, textarea"
        style={{ 
          zIndex: win.maximized ? 9999 : win.z,
        }}
        resizeHandleStyles={resizeHandleStyles}
        enableResizing={!win.maximized ? {
          top: !(isCompactPortrait || isCompactLandscape),
          right: true,
          bottom: true,
          left: true,
          topRight: !(isCompactPortrait || isCompactLandscape),
          bottomRight: true,
          bottomLeft: true,
          topLeft: !(isCompactPortrait || isCompactLandscape),
        } : false}
        onDragStart={() => {
          setIsDragging(true);
          focus(win.id);
        }}
        onDragStop={(e, d) => {
          setIsDragging(false);
          if (!win.maximized) {
            const vw = globalThis.innerWidth || 1200;
            const vh = globalThis.innerHeight || 800;
            const clampedX = Math.max(-windowState.width + 80, Math.min(vw - 80, d.x));
            const clampedY = Math.max(28, Math.min(vh - 64, d.y));
            setWindowState(prev => ({ ...prev, x: clampedX, y: clampedY }));
          }
        }}
        onResizeStart={() => {
          setIsResizing(true);
          focus(win.id);
        }}
        onResizeStop={(e, direction, ref, delta, position) => {
          setIsResizing(false);
          if (!win.maximized) {
            setWindowState({
              width: ref.offsetWidth,
              height: ref.offsetHeight,
              x: position.x,
              y: position.y,
            });
          }
        }}
        disableDragging={win.maximized}
      >
        <AnimatePresence onExitComplete={handleExitComplete}>
          {isVisible && (
            <motion.div
              key={win.id}
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ 
                opacity: 1, 
                scale: 1, 
                y: 0,
              }}
              exit={{
                opacity: 0,
                scale: 0.95,
                y: 12,
                transition: { duration: 0.15, ease: "easeOut" },
              }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={`flex flex-col overflow-hidden ${
                win.maximized ? "rounded-none" : win.appId === "Music" ? "rounded-2xl" : "rounded-xl"
              } ${
                win.appId === "Music"
                  ? isDarkMode
                    ? "backdrop-blur-xl bg-black/25 border border-white/18 text-white shadow-[0_24px_70px_rgba(0,0,0,0.5)]"
                    : "backdrop-blur-xl bg-white/20 border border-white/40 text-gray-900 shadow-[0_24px_60px_rgba(0,0,0,0.2)]"
                  : win.appId === "Launchpad"
                  ? isDarkMode
                    ? "backdrop-blur-3xl bg-[#1e1e1e]/45 border border-white/10 text-white shadow-2xl"
                    : "backdrop-blur-3xl bg-white/65 border border-black/10 text-gray-900 shadow-2xl"
                  : win.appId === "Safari"
                    ? isDarkMode
                      ? "bg-[#1e1e1e] text-white"
                      : "bg-white text-gray-900 shadow-2xl"
                  : win.appId === "FaceTime" || win.appId === "Phone"
                    ? isDarkMode
                      ? "bg-[#1e1e1e] text-white"
                      : "bg-white text-gray-900 shadow-2xl"
                  : win.appId === "Photos" || win.appId === "Finder" || win.appId === "TextEdit" || win.appId === "PDFViewer" || win.appId === "Trash" || win.appId === "Messages" || win.appId === "Maps" || win.appId === "Phone" || win.appId === "Calendar" || win.appId === "Contacts" || win.appId === "Reminders"
                    ? isDarkMode
                      ? "bg-[#1e1e1e] text-white border border-white/10"
                      : "bg-white text-gray-900 border border-black/10 shadow-2xl"
                    : "backdrop-blur-xl bg-black/40 border border-white/15 text-white shadow-xl"
              } ${isDragging ? "cursor-grabbing" : ""} ${isResizing ? "select-none" : ""}`}
              style={{
                width: '100%',
                height: '100%',
                willChange: isDragging || isResizing ? 'transform' : 'auto',
              }}
            >
              {/* Title Bar - Skip for Photos, Music, Safari, Finder, TextEdit, PDFViewer, Trash, Launchpad, Messages, Maps, FaceTime, Phone, Calendar, Contacts, and Reminders since they integrate their own */}
              {win.appId !== "Photos" && win.appId !== "Music" && win.appId !== "Safari" && win.appId !== "Finder" && win.appId !== "TextEdit" && win.appId !== "PDFViewer" && win.appId !== "Trash" && win.appId !== "Launchpad" && win.appId !== "Messages" && win.appId !== "Maps" && win.appId !== "FaceTime" && win.appId !== "Phone" && win.appId !== "Calendar" && win.appId !== "Contacts" && win.appId !== "Reminders" && (
                <div 
                  className={`window-drag-handle relative h-11 bg-linear-to-b from-white/10 to-transparent flex items-center cursor-grab active:cursor-grabbing select-none ${
                    win.maximized ? "" : "rounded-t-xl"
                  }`}
                  onDoubleClick={handleMaximize}
                >
                  {/* Traffic Light Buttons */}
                  <div className="absolute left-4 flex items-center gap-2 group z-10">
                    {/* Close Button */}
                    <div
                      className="w-3 h-3 bg-[#ff5f57] rounded-full cursor-pointer flex items-center justify-center hover:bg-[#ff4136] transition-all duration-150 shadow-sm"
                      onClick={(e) => { e.stopPropagation(); handleClose(); }}
                      title="Close"
                    >
                      <svg className="w-1.5 h-1.5 text-[#820005] opacity-0 group-hover:opacity-100 transition-opacity" viewBox="0 0 10 10">
                        <path d="M1 1L9 9M9 1L1 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                    </div>
                    {/* Minimize Button */}
                    <div
                      className="w-3 h-3 bg-[#febc2e] rounded-full cursor-pointer flex items-center justify-center hover:bg-[#ff9500] transition-all duration-150 shadow-sm"
                      onClick={(e) => { e.stopPropagation(); handleMinimize(); }}
                      title="Minimize"
                    >
                      <svg className="w-1.5 h-1.5 text-[#9a6400] opacity-0 group-hover:opacity-100 transition-opacity" viewBox="0 0 10 10">
                        <path d="M1 5H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                    </div>
                    {/* Maximize Button */}
                    <div
                      className="w-3 h-3 bg-[#28c840] rounded-full cursor-pointer flex items-center justify-center hover:bg-[#1aab29] transition-all duration-150 shadow-sm"
                      onClick={(e) => { e.stopPropagation(); handleMaximize(); }}
                      title={win.maximized ? "Restore" : "Maximize"}
                    >
                      <svg className="w-1.5 h-1.5 text-[#006500] opacity-0 group-hover:opacity-100 transition-opacity" viewBox="0 0 10 10">
                        {win.maximized ? (
                          <>
                            <rect x="1.5" y="3.5" width="5" height="5" fill="none" stroke="currentColor" strokeWidth="1.2"/>
                            <path d="M3.5 3.5V1.5H8.5V6.5H6.5" fill="none" stroke="currentColor" strokeWidth="1.2"/>
                          </>
                        ) : (
                          <>
                            <path d="M1 1L4 4M1 1V3.5M1 1H3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                            <path d="M9 9L6 6M9 9V6.5M9 9H6.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                          </>
                        )}
                      </svg>
                    </div>
                  </div>
 
                  {/* Center Title */}
                  <div className="absolute left-1/2 -translate-x-1/2 text-white/80 font-medium text-sm tracking-wide pointer-events-none">
                    {win.appId}
                  </div>
                </div>
              )}
 
              {/* App Content */}
              <div className={`flex-1 overflow-hidden flex flex-col ${win.appId === "Photos" || win.appId === "Music" || win.appId === "Safari" || win.appId === "Finder" || win.appId === "TextEdit" || win.appId === "PDFViewer" || win.appId === "Trash" || win.appId === "Launchpad" || win.appId === "Messages" || win.appId === "Calendar" ? "" : "text-white bg-black/20"}`}>
                {React.cloneElement(win.component, { windowId: win.id, maximized: win.maximized, isDragging, isResizing })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Rnd>
    </div>
  );
}
