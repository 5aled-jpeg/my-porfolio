import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

const cosmosImages = [
  {
    url: "https://cdn.cosmos.so/01a11b0e-1487-7a3b-b72a-2c4f1f22e1aa?format=jpeg&w=800",
    width: 1200,
    height: 675,
  },
  {
    url: "https://cdn.cosmos.so/92778316-f851-4296-ae25-428bd2323d32?format=jpeg&w=800",
    width: 1080,
    height: 1080,
  },
  {
    url: "https://cdn.cosmos.so/07192f6c-3563-4ef6-a764-5b8e77a2d658?format=jpeg&w=800",
    width: 736,
    height: 736,
  },
  {
    url: "https://cdn.cosmos.so/1b6a0e80-b45b-41fc-b99e-18815450e700?format=jpeg&w=800",
    width: 397,
    height: 571,
  },
  {
    url: "https://cdn.cosmos.so/9e7ef20e-29a2-4c54-82df-6d5f189d89cf?format=jpeg&w=800",
    width: 1080,
    height: 1350,
  },
  {
    url: "https://cdn.cosmos.so/75eef314-8757-43d1-a221-18d231829a06?format=jpeg&w=800",
    width: 1029,
    height: 1200,
  },
  {
    url: "https://cdn.cosmos.so/8561bdbe-ed92-451c-9fb9-60cf61d0768a?format=jpeg&w=800",
    width: 1080,
    height: 1320,
  },
  {
    url: "https://cdn.cosmos.so/f0ef4e9b-470b-4178-8fae-3aab3a354df9?format=jpeg&w=800",
    width: 1152,
    height: 1801,
  },
  {
    url: "https://cdn.cosmos.so/5dd25ddb-dec2-4cdf-8ae1-85fd5a3bd01a?format=jpeg&w=800",
    width: 540,
    height: 540,
  },
  {
    url: "https://cdn.cosmos.so/64aae34c-86b6-4642-ad5b-b54f854871d7?format=jpeg&w=800",
    width: 1080,
    height: 630,
  },
  {
    url: "https://cdn.cosmos.so/4a9ef871-a414-4cd9-8ae8-9048cd9c1027?format=jpeg&w=800",
    width: 1080,
    height: 1350,
  },
  {
    url: "https://cdn.cosmos.so/5c5abc31-9c51-42f3-b837-30de4fa8fab0?format=jpeg&w=800",
    width: 2032,
    height: 2528,
  },
  {
    url: "https://cdn.cosmos.so/2a9c764a-7ba6-4cb8-b4df-32cc8cb579ba?format=jpeg&w=800",
    width: 506,
    height: 900,
  },
  {
    url: "https://cdn.cosmos.so/37e548f2-fad3-46ce-a068-129873a39cf0?format=jpeg&w=800",
    width: 1080,
    height: 1350,
  },
];

const COSMOS_BOARD_URL = "https://www.cosmos.so/khaledkbz/for-real";

// Compute balanced desktop photo frame dimensions matching each photo's true aspect ratio
function computeFrameDimensions(naturalWidth, naturalHeight) {
  if (!naturalWidth || !naturalHeight) {
    return { width: 250, height: 220 };
  }

  const ratio = naturalWidth / naturalHeight;
  const targetArea = 250 * 215; // Keeps portraits, squares, and landscapes visually balanced
  const minW = 165;
  const maxW = 340;
  const minH = 155;
  const maxH = 310;

  let width = Math.sqrt(targetArea * ratio);
  let height = width / ratio;

  if (width > maxW) {
    width = maxW;
    height = width / ratio;
  }
  if (height > maxH) {
    height = maxH;
    width = height * ratio;
  }
  if (width < minW) {
    width = minW;
    height = Math.min(maxH, width / ratio);
  }
  if (height < minH) {
    height = minH;
    width = Math.min(maxW, height * ratio);
  }

  // Add 14px for the 7px recessed frame matting on each side
  return {
    width: Math.round(width) + 14,
    height: Math.round(height) + 14,
  };
}

export default function PhotoWidget() {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [imageLoaded, setImageLoaded] = useState(false);

  const pointerDownPos = useRef(null);

  const currentItem = cosmosImages[currentImageIndex];
  const currentUrl = currentItem.url;
  const frameSize = computeFrameDimensions(currentItem.width, currentItem.height);

  // Preload upcoming photos for instant smooth swaps
  useEffect(() => {
    const indicesToPreload = [
      (currentImageIndex + 1) % cosmosImages.length,
      (currentImageIndex + 2) % cosmosImages.length,
    ];

    indicesToPreload.forEach((idx) => {
      const img = new Image();
      img.src = cosmosImages[idx].url;
    });
  }, [currentImageIndex]);

  // Auto-cycle every 8 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % cosmosImages.length);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  const handlePointerDown = (e) => {
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleClick = (e) => {
    if (!pointerDownPos.current) return;
    const dx = Math.abs(e.clientX - pointerDownPos.current.x);
    const dy = Math.abs(e.clientY - pointerDownPos.current.y);
    // Only advance photo on clean click (not after dragging the widget)
    if (dx < 5 && dy < 5) {
      setCurrentImageIndex((prev) => (prev + 1) % cosmosImages.length);
    }
  };

  const handleImageLoad = () => {
    setImageLoaded(true);
  };

  return (
    <motion.div
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      initial={false}
      animate={{
        width: frameSize.width,
        height: frameSize.height,
      }}
      transition={{
        width: { type: "spring", stiffness: 200, damping: 27, mass: 0.9 },
        height: { type: "spring", stiffness: 200, damping: 27, mass: 0.9 },
      }}
      className="p-[7px] rounded-[24px] relative group select-none shrink-0 pointer-events-auto cursor-pointer"
      style={{
        background:
          "linear-gradient(145deg, rgba(36, 37, 44, 0.92) 0%, rgba(16, 17, 21, 0.96) 100%)",
        boxShadow:
          "0 20px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.16), inset 0 -1px 0 rgba(0, 0, 0, 0.5)",
        border: "1px solid rgba(255, 255, 255, 0.12)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
      }}
      title="Click for next photo"
    >
      {/* Inner matted photo aperture */}
      <div
        className="w-full h-full rounded-[17px] overflow-hidden relative bg-[#0b0c10]"
        style={{
          boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.08)",
        }}
      >
        <AnimatePresence mode="sync" initial={false}>
          <motion.img
            key={currentUrl}
            src={currentUrl}
            alt={`Cosmos — for real (${currentImageIndex + 1})`}
            initial={{ opacity: 0, scale: 1.045, filter: "blur(6px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.975, filter: "blur(4px)" }}
            transition={{
              duration: 0.55,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            draggable={false}
            onLoad={handleImageLoad}
            onError={() => {
              setImageLoaded(false);
              setCurrentImageIndex((prev) => (prev + 1) % cosmosImages.length);
            }}
          />
        </AnimatePresence>

        {/* Subtle gallery glass sheen */}
        <div
          className="absolute inset-0 pointer-events-none rounded-[17px]"
          style={{
            background:
              "linear-gradient(135deg, rgba(255, 255, 255, 0.09) 0%, rgba(255, 255, 255, 0) 38%)",
          }}
        />

        {/* Subtle hover pill with counter & Cosmos link */}
        <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/75 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-between z-10">
          <span className="text-[10.5px] font-medium text-white/90 tracking-wide">
            for real · {currentImageIndex + 1}/{cosmosImages.length}
          </span>
          <a
            href={COSMOS_BOARD_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="px-2 py-0.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-[10px] font-medium text-white transition-colors"
          >
            Cosmos ↗
          </a>
        </div>

        {!imageLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 z-20">
            <span className="text-white/60 text-xs">Loading...</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}
