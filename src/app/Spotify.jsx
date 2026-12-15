import React, { useState, useRef } from "react";
import { motion } from "framer-motion";
import { useAppStore } from "../store/Appstore";
import { useWindowCompact } from "../hooks/useWindowCompact";
import { songs } from "../constants/songs";
import {
  FiSearch,
  FiHome,
  FiRadio,
  FiClock,
  FiMic,
  FiMusic,
  FiUser,
  FiVolume2,
  FiVolumeX,
  FiPlay,
  FiPause,
  FiSkipBack,
  FiSkipForward,
  FiRepeat,
  FiShuffle,
  FiHeart,
  FiMenu,
  FiX,
} from "react-icons/fi";
import { BsGrid, BsFileMusic } from "react-icons/bs";

// Traffic lights inside the Music sidebar
const TrafficLights = ({ windowId }) => {
  const close = useAppStore((s) => s.closeApp);
  const minimize = useAppStore((s) => s.minimizeApp);
  const toggleMaximize = useAppStore((s) => s.toggleMaximize);
  const windows = useAppStore((s) => s.windows);
  const win = windows.find((w) => w.id === windowId);
  const maximized = win ? win.maximized : false;

  return (
    <div
      className="flex items-center gap-2 group shrink-0"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className="w-3 h-3 bg-[#ff5f57] rounded-full cursor-pointer flex items-center justify-center hover:bg-[#ff4136] transition-all duration-150 shadow-sm"
        onClick={(e) => {
          e.stopPropagation();
          close(windowId);
        }}
        title="Close"
      >
        <svg className="w-1.5 h-1.5 text-[#820005] opacity-0 group-hover:opacity-100 transition-opacity" viewBox="0 0 10 10">
          <path d="M1 1L9 9M9 1L1 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      <button
        type="button"
        className="w-3 h-3 bg-[#febc2e] rounded-full cursor-pointer flex items-center justify-center hover:bg-[#ff9500] transition-all duration-150 shadow-sm"
        onClick={(e) => {
          e.stopPropagation();
          minimize(windowId);
        }}
        title="Minimize"
      >
        <svg className="w-1.5 h-1.5 text-[#9a6400] opacity-0 group-hover:opacity-100 transition-opacity" viewBox="0 0 10 10">
          <path d="M1 5H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      <button
        type="button"
        className="w-3 h-3 bg-[#28c840] rounded-full cursor-pointer flex items-center justify-center hover:bg-[#1aab29] transition-all duration-150 shadow-sm"
        onClick={(e) => {
          e.stopPropagation();
          toggleMaximize(windowId);
        }}
        title={maximized ? "Restore" : "Maximize"}
      >
        <svg className="w-1.5 h-1.5 text-[#006500] opacity-0 group-hover:opacity-100 transition-opacity" viewBox="0 0 10 10">
          {maximized ? (
            <>
              <rect x="1.5" y="3.5" width="5" height="5" fill="none" stroke="currentColor" strokeWidth="1.2" />
              <path d="M3.5 3.5V1.5H8.5V6.5H6.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
            </>
          ) : (
            <>
              <path d="M1 1L4 4M1 1V3.5M1 1H3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              <path d="M9 9L6 6M9 9V6.5M9 9H6.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            </>
          )}
        </svg>
      </button>
    </div>
  );
};

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export default function MusicApp({ windowId }) {
  const isDarkMode = useAppStore((s) => s.isDarkMode);
  const storeIsPlaying = useAppStore((s) => s.isAudioPlaying);
  const currentSongIndex = useAppStore((s) => s.currentTrackIndex);
  const currentSong = useAppStore((s) => s.currentTrack) || songs[0];
  const currentTime = useAppStore((s) => s.audioCurrentTime);
  const duration = useAppStore((s) => s.audioDuration);
  const audioVolume = useAppStore((s) => s.audioVolume);
  const isShuffle = useAppStore((s) => s.isShuffle);
  const loopMode = useAppStore((s) => s.loopMode);

  const playTrackByIndex = useAppStore((s) => s.playTrackByIndex);
  const toggleAudio = useAppStore((s) => s.toggleAudio);
  const nextTrack = useAppStore((s) => s.nextTrack);
  const prevTrack = useAppStore((s) => s.prevTrack);
  const seekAudio = useAppStore((s) => s.seekAudio);
  const setAudioVolume = useAppStore((s) => s.setAudioVolume);
  const toggleShuffle = useAppStore((s) => s.toggleShuffle);
  const cycleLoopMode = useAppStore((s) => s.cycleLoopMode);

  const rootRef = useRef(null);
  const isCompact = useWindowCompact(rootRef, 620);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("songs");

  const profilePhoto =
    localStorage.getItem("lock_profile_photo") || "/icons/khaled-memoji.jpg";
  const profileName = localStorage.getItem("lock_username") || "khaled :)";

  const filteredSongs = songs.filter(
    (song) =>
      song.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      song.artist.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const navItems = [
    { id: "home", label: "Home", icon: <FiHome size={14} /> },
    { id: "new", label: "New", icon: <BsGrid size={13} /> },
    { id: "radio", label: "Radio", icon: <FiRadio size={14} /> },
  ];

  const libraryItems = [
    { id: "recent", label: "Recently Added", icon: <FiClock size={14} /> },
    { id: "artists", label: "Artists", icon: <FiMic size={14} /> },
    { id: "albums", label: "Albums", icon: <BsFileMusic size={14} /> },
    { id: "songs", label: "Songs", icon: <FiMusic size={14} /> },
    { id: "made", label: "Made for You", icon: <FiUser size={14} /> },
  ];

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const volumePct = Math.round(audioVolume * 100);

  // Lightweight GPU-native Regular Liquid Glass surface styles
  const glassPanelStyle = isDarkMode
    ? {
        background: "rgba(22, 24, 32, 0.56)",
        backdropFilter: "blur(20px) saturate(170%)",
        WebkitBackdropFilter: "blur(20px) saturate(170%)",
        border: "1px solid rgba(255, 255, 255, 0.14)",
        boxShadow:
          "0 12px 32px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.22), inset 0 -1px 0 rgba(255, 255, 255, 0.05)",
      }
    : {
        background: "rgba(250, 250, 253, 0.62)",
        backdropFilter: "blur(20px) saturate(170%)",
        WebkitBackdropFilter: "blur(20px) saturate(170%)",
        border: "1px solid rgba(255, 255, 255, 0.48)",
        boxShadow:
          "0 10px 28px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.72), inset 0 -1px 0 rgba(0, 0, 0, 0.05)",
      };

  const glassPillStyle = isDarkMode
    ? {
        background: "rgba(28, 30, 40, 0.62)",
        backdropFilter: "blur(18px) saturate(165%)",
        WebkitBackdropFilter: "blur(18px) saturate(165%)",
        border: "1px solid rgba(255, 255, 255, 0.16)",
        boxShadow:
          "0 8px 24px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.25)",
      }
    : {
        background: "rgba(255, 255, 255, 0.68)",
        backdropFilter: "blur(18px) saturate(165%)",
        WebkitBackdropFilter: "blur(18px) saturate(165%)",
        border: "1px solid rgba(255, 255, 255, 0.58)",
        boxShadow:
          "0 8px 22px rgba(0, 0, 0, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.85)",
      };

  const sectionTitle =
    activeTab === "playlists"
      ? "Khaled's Playlist"
      : activeTab === "albums"
        ? "Albums"
        : activeTab === "artists"
          ? "Artists"
          : activeTab === "recent"
            ? "Recently Added"
            : activeTab === "home"
              ? "Home"
              : activeTab === "new"
                ? "New"
                : activeTab === "radio"
                  ? "Radio"
                  : activeTab === "made"
                    ? "Made for You"
                    : "Songs";

  const topTabs = [
    { id: "songs", label: "Songs" },
    { id: "playlists", label: "Playlists" },
    { id: "albums", label: "Albums" },
  ];

  const activeTopTab =
    activeTab === "playlists" ? "playlists" : activeTab === "albums" ? "albums" : "songs";

  return (
    <div
      ref={rootRef}
      className="relative flex h-full w-full overflow-hidden select-none"
      style={{
        fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif",
        background: isDarkMode
          ? "linear-gradient(145deg, rgba(16, 17, 24, 0.52) 0%, rgba(12, 13, 20, 0.68) 100%)"
          : "linear-gradient(145deg, rgba(245, 244, 252, 0.45) 0%, rgba(232, 232, 246, 0.58) 100%)",
      }}
    >
      {/* Subtle Ambient Accent Wash (lightweight CSS gradients only — zero lag) */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background: isDarkMode
            ? "radial-gradient(circle at 18% 15%, rgba(244, 63, 94, 0.16), transparent 46%), radial-gradient(circle at 82% 80%, rgba(99, 102, 241, 0.16), transparent 50%)"
            : "radial-gradient(circle at 18% 15%, rgba(244, 63, 94, 0.12), transparent 46%), radial-gradient(circle at 82% 80%, rgba(99, 102, 241, 0.14), transparent 50%)",
        }}
      />

      {/* Mobile Glass Drawer Backdrop */}
      {isCompact && mobileDrawerOpen && (
        <div
          onClick={() => setMobileDrawerOpen(false)}
          className="absolute inset-0 z-30 bg-black/40 backdrop-blur-[2px]"
        />
      )}

      {/* Floating Glass Sidebar */}
      {(!isCompact || mobileDrawerOpen) && (
      <aside
        className={`${
          isCompact
            ? "absolute left-0 top-0 bottom-0 z-40 m-2.5 w-56 h-[calc(100%-20px)] shadow-2xl"
            : "relative z-20 m-3 mr-0 w-52 h-[calc(100%-24px)]"
        } rounded-[20px] flex flex-col shrink-0 justify-between overflow-hidden`}
        style={glassPanelStyle}
      >
        <div
          className="flex flex-col flex-1 min-h-0 overflow-y-auto notes-no-scrollbar"
          style={{ scrollbarWidth: "none" }}
        >
          {/* Top Traffic Lights + Clean Drag Handle */}
          <div className="h-[46px] flex items-center justify-between px-4 shrink-0 window-drag-handle cursor-grab active:cursor-grabbing">
            <TrafficLights windowId={windowId} />
            {isCompact ? (
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className={`p-1 rounded-full transition ${isDarkMode ? "text-white/75 hover:bg-white/10" : "text-black/75 hover:bg-black/10"}`}
                title="Close Sidebar"
              >
                <FiX size={14} />
              </button>
            ) : (
              <span
                className={`text-[10px] font-semibold uppercase tracking-widest ${
                  isDarkMode ? "text-white/45" : "text-black/45"
                }`}
              >
                Music
              </span>
            )}
          </div>

          {/* Navigation */}
          <nav className="px-2.5 py-1.5 space-y-4">
            <div className="space-y-0.5">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileDrawerOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${
                      active
                        ? isDarkMode
                          ? "bg-white/15 text-white"
                          : "bg-black/10 text-black"
                        : isDarkMode
                          ? "text-white/80 hover:bg-white/8 hover:text-white"
                          : "text-black/75 hover:bg-black/6 hover:text-black"
                    }`}
                  >
                    <span className="text-rose-500">{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Library */}
            <div>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-3 select-none ${
                  isDarkMode ? "text-white/40" : "text-black/40"
                }`}
              >
                Library
              </span>
              <div className="mt-1.5 space-y-0.5">
                {libraryItems.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                      setActiveTab(item.id);
                      setMobileDrawerOpen(false);
                    }}
                      className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-[13px] transition-colors cursor-pointer ${
                        active
                          ? "font-semibold bg-rose-500/20 text-rose-500 dark:text-rose-300"
                          : isDarkMode
                            ? "font-medium text-white/80 hover:bg-white/8 hover:text-white"
                            : "font-medium text-black/75 hover:bg-black/6 hover:text-black"
                      }`}
                    >
                      <span className="text-rose-500">{item.icon}</span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Playlists */}
            <div>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-3 select-none ${
                  isDarkMode ? "text-white/40" : "text-black/40"
                }`}
              >
                Playlists
              </span>
              <div className="mt-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => setActiveTab("playlists")}
                  className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-[13px] transition-colors cursor-pointer ${
                    activeTab === "playlists"
                      ? "bg-rose-500/20 text-rose-500 dark:text-rose-300 font-semibold"
                      : isDarkMode
                        ? "font-medium text-white/80 hover:bg-white/8 hover:text-white"
                        : "font-medium text-black/75 hover:bg-black/6 hover:text-black"
                  }`}
                >
                  <FiHeart size={14} className="text-rose-500 shrink-0" />
                  <span className="truncate">Khaled&apos;s Playlist</span>
                </button>
              </div>
            </div>
          </nav>
        </div>

        {/* User Profile Footer */}
        <div
          className={`p-3 border-t flex items-center gap-2.5 shrink-0 ${
            isDarkMode ? "border-white/10" : "border-black/10"
          }`}
        >
          <div className="w-7 h-7 rounded-full overflow-hidden border border-white/25 shrink-0 shadow-sm">
            <img src={profilePhoto} alt="User profile" className="w-full h-full object-cover" />
          </div>
          <span
            className={`text-[12px] font-medium truncate ${
              isDarkMode ? "text-white/90" : "text-black/85"
            }`}
          >
            {profileName}
          </span>
        </div>
      </aside>
      )}

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 flex flex-col overflow-hidden h-full min-w-0">
        {/* Top Floating Glass Toolbar (drag handle on empty bar area) */}
        <header className={`h-[56px] ${isCompact ? "px-3 gap-2" : "px-5 gap-3"} flex items-center justify-between shrink-0 z-30 window-drag-handle cursor-grab active:cursor-grabbing`}>
          <div className="flex items-center gap-2 min-w-0">
            {isCompact && (
              <div className="flex items-center gap-2 shrink-0" onMouseDown={(e) => e.stopPropagation()}>
                <TrafficLights windowId={windowId} />
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(true)}
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition ${
                    isDarkMode ? "text-white/80 hover:bg-white/15" : "text-black/75 hover:bg-black/10"
                  }`}
                  style={glassPillStyle}
                  title="Library Menu"
                >
                  <FiMenu size={13} />
                </button>
              </div>
            )}

            {/* Left: Crisp Glass Segmented View Switcher */}
            <div
              className="flex items-center p-1 rounded-full shrink-0"
              style={glassPillStyle}
              onMouseDown={(e) => e.stopPropagation()}
            >
            {topTabs.map((tab) => {
              const isSelected = activeTopTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative px-3.5 py-1 rounded-full text-[11.5px] font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? isDarkMode
                        ? "text-white"
                        : "text-black"
                      : isDarkMode
                        ? "text-white/60 hover:text-white/90"
                        : "text-black/60 hover:text-black/90"
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="music-nav-pill"
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      className={`absolute inset-0 rounded-full ${
                        isDarkMode
                          ? "bg-white/18 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]"
                          : "bg-white/85 shadow-sm"
                      }`}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
          </div>

          {/* Right: Search Pill */}
          {!isCompact && (
            <div
              className="flex items-center gap-2 shrink-0"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <div
                className="flex items-center px-3 h-8 w-44 rounded-full"
                style={glassPillStyle}
              >
                <FiSearch
                  size={12}
                  className={`mr-2 shrink-0 ${isDarkMode ? "text-white/55" : "text-black/50"}`}
                />
                <input
                  type="text"
                  placeholder="Find in Songs"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full bg-transparent text-[11.5px] outline-none ${
                    isDarkMode
                      ? "text-white placeholder-white/45"
                      : "text-black placeholder-black/45"
                  }`}
                />
              </div>
            </div>
          )}
        </header>

        {/* Scrollable Track Grid */}
        <div
          className="flex-1 overflow-y-auto px-6 pt-2 pb-28 notes-no-scrollbar"
          style={{ scrollbarWidth: "none" }}
        >
          {/* Section Title Row */}
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p
                className={`text-[10.5px] font-semibold uppercase tracking-widest ${
                  isDarkMode ? "text-white/55" : "text-black/50"
                }`}
              >
                {activeTab === "playlists" ? "Personal Collection" : "Apple Music · Liquid Glass"}
              </p>
              <h1
                className={`text-[24px] font-bold tracking-tight leading-tight mt-0.5 ${
                  isDarkMode ? "text-white" : "text-black"
                }`}
              >
                {sectionTitle}
              </h1>
            </div>
            <span
              className={`text-[11.5px] font-medium ${
                isDarkMode ? "text-white/55" : "text-black/50"
              }`}
            >
              {filteredSongs.length} {filteredSongs.length === 1 ? "track" : "tracks"}
            </span>
          </div>

          {filteredSongs.length === 0 ? (
            <div
              className={`flex flex-col items-center justify-center h-64 text-center ${
                isDarkMode ? "text-white/50" : "text-black/45"
              }`}
            >
              <FiMusic size={38} className="mb-3 opacity-50" />
              <p className="text-[13px] font-medium">
                No songs found matching &quot;{searchQuery}&quot;
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-4 gap-y-5">
              {filteredSongs.map((song) => {
                const originalIndex = songs.findIndex((s) => s.title === song.title);
                const isActive = currentSongIndex === originalIndex;
                const isThisPlaying = isActive && storeIsPlaying;

                return (
                  <div
                    key={song.title}
                    onClick={() => playTrackByIndex(originalIndex, isActive ? null : "next", true)}
                    className="flex flex-col cursor-pointer group"
                  >
                    <div
                      className={`w-full aspect-square rounded-2xl overflow-hidden relative mb-2 shadow-lg transition-all duration-200 border ${
                        isActive
                          ? "border-rose-400/80 ring-2 ring-rose-500/35"
                          : isDarkMode
                            ? "border-white/12 group-hover:border-white/28"
                            : "border-black/10 group-hover:border-black/22"
                      }`}
                    >
                      <img
                        src={song.img}
                        alt={song.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        draggable={false}
                      />

                      {/* Hover / Playing Play Pill */}
                      <div
                        className={`absolute inset-0 bg-black/25 transition-opacity duration-200 flex items-center justify-center ${
                          isThisPlaying ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                        }`}
                      >
                        <div className="w-10 h-10 rounded-full bg-white/90 text-gray-900 shadow-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                          {isThisPlaying ? (
                            <FiPause size={15} className="fill-current" />
                          ) : (
                            <FiPlay size={15} className="fill-current ml-0.5" />
                          )}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`text-[12px] font-semibold truncate leading-snug px-0.5 ${
                        isActive
                          ? "text-rose-400"
                          : isDarkMode
                            ? "text-white"
                            : "text-black"
                      }`}
                    >
                      {song.title}
                    </span>
                    <span
                      className={`text-[11px] truncate mt-0.5 leading-none px-0.5 ${
                        isDarkMode ? "text-white/60" : "text-black/55"
                      }`}
                    >
                      {song.artist}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Floating Liquid Glass Media Player Bar */}
        <div
          className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[min(660px,calc(100%-32px))] h-[62px] rounded-full px-4 flex items-center justify-between gap-4 z-40"
          style={glassPillStyle}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {/* Left: Circular Glass Transport Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleShuffle}
              className={`w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                isShuffle
                  ? "bg-rose-500/25 text-rose-400"
                  : isDarkMode
                    ? "text-white/65 hover:text-white hover:bg-white/10"
                    : "text-black/60 hover:text-black hover:bg-black/8"
              }`}
              title="Shuffle"
            >
              <FiShuffle size={13} />
            </button>

            <button
              type="button"
              onClick={() => prevTrack()}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                isDarkMode
                  ? "text-white/85 hover:text-white hover:bg-white/12"
                  : "text-black/80 hover:text-black hover:bg-black/8"
              }`}
              title="Previous"
            >
              <FiSkipBack size={15} className="fill-current" />
            </button>

            <button
              type="button"
              onClick={toggleAudio}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-95 shadow-md ${
                isDarkMode
                  ? "bg-white/20 hover:bg-white/28 text-white border border-white/25"
                  : "bg-black/85 hover:bg-black text-white"
              }`}
              title={storeIsPlaying ? "Pause" : "Play"}
            >
              {storeIsPlaying ? (
                <FiPause size={14} className="fill-current" />
              ) : (
                <FiPlay size={14} className="fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => nextTrack()}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                isDarkMode
                  ? "text-white/85 hover:text-white hover:bg-white/12"
                  : "text-black/80 hover:text-black hover:bg-black/8"
              }`}
              title="Next"
            >
              <FiSkipForward size={15} className="fill-current" />
            </button>

            <button
              type="button"
              onClick={cycleLoopMode}
              className={`relative w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                loopMode !== "off"
                  ? "bg-rose-500/25 text-rose-400"
                  : isDarkMode
                    ? "text-white/65 hover:text-white hover:bg-white/10"
                    : "text-black/60 hover:text-black hover:bg-black/8"
              }`}
              title={`Repeat: ${loopMode}`}
            >
              <FiRepeat size={13} />
              {loopMode === "one" && (
                <span className="absolute -top-0.5 -right-0.5 text-[8px] font-bold">1</span>
              )}
            </button>
          </div>

          {/* Center: Now Playing Art + Non-Overlapping Title & Progress Scrubber */}
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {currentSong && (
              <img
                src={currentSong.img}
                alt={currentSong.title}
                className="w-9 h-9 rounded-xl object-cover shadow-md border border-white/20 shrink-0"
              />
            )}
            <div className="flex flex-col flex-1 min-w-0 justify-center">
              <div className="flex items-center justify-between gap-2 leading-none">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`text-[11.5px] font-semibold truncate ${
                      isDarkMode ? "text-white" : "text-black"
                    }`}
                  >
                    {currentSong?.title}
                  </span>
                  {currentSong?.spotifyUrl && (
                    <a
                      href={currentSong.spotifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className={`text-[10px] shrink-0 opacity-60 hover:opacity-100 transition-opacity ${
                        isDarkMode ? "text-white" : "text-black"
                      }`}
                      title="Open full track on Spotify"
                    >
                      ↗
                    </a>
                  )}
                </div>
                <span
                  className={`text-[9.5px] font-mono shrink-0 ${
                    isDarkMode ? "text-white/55" : "text-black/50"
                  }`}
                >
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              {/* Clean Scrubber Track */}
              <div
                className="mt-2 relative h-3 flex items-center cursor-pointer group"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  if (duration > 0) seekAudio(pct * duration);
                }}
              >
                <div
                  className={`w-full h-1 rounded-full overflow-hidden ${
                    isDarkMode ? "bg-white/20" : "bg-black/15"
                  }`}
                >
                  <div
                    className="h-full bg-rose-500 rounded-full transition-[width] duration-75"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white shadow-md pointer-events-none transition-transform group-hover:scale-125"
                  style={{ left: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right: Clean Contained Volume Control */}
          <div className="flex items-center gap-2 shrink-0 w-24">
            <button
              type="button"
              onClick={() => setAudioVolume(audioVolume > 0 ? 0 : 0.75)}
              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                isDarkMode
                  ? "text-white/70 hover:text-white hover:bg-white/10"
                  : "text-black/65 hover:text-black hover:bg-black/8"
              }`}
              title={audioVolume === 0 ? "Unmute" : "Mute"}
            >
              {audioVolume === 0 ? <FiVolumeX size={13} /> : <FiVolume2 size={13} />}
            </button>

            <div
              className="relative flex-1 h-4 flex items-center cursor-pointer group"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                setAudioVolume(pct);
              }}
            >
              <div
                className={`w-full h-1 rounded-full overflow-hidden ${
                  isDarkMode ? "bg-white/20" : "bg-black/15"
                }`}
              >
                <div
                  className={`h-full rounded-full ${isDarkMode ? "bg-white/85" : "bg-black/75"}`}
                  style={{ width: `${volumePct}%` }}
                />
              </div>
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white shadow-md pointer-events-none transition-transform group-hover:scale-125"
                style={{ left: `${volumePct}%` }}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
