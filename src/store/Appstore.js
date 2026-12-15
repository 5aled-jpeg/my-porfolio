import { create } from "zustand";
import { songs } from "../constants/songs";

// Pick a random starting track on every visit, avoiding back-to-back repeats across refreshes
function pickRandomInitialTrackIndex(count) {
  if (count <= 1) return 0;
  let lastIndex = -1;
  try {
    const saved = localStorage.getItem("os_last_initial_track_idx");
    if (saved !== null) lastIndex = parseInt(saved, 10);
  } catch {}
  let idx;
  do {
    idx = Math.floor(Math.random() * count);
  } while (idx === lastIndex);
  try {
    localStorage.setItem("os_last_initial_track_idx", String(idx));
  } catch {}
  return idx;
}

const initialTrackIndex = pickRandomInitialTrackIndex(songs.length);

// Single shared audio engine for the entire OS (Music App, Vinyl Widget, Control Center, Lock Screen)
export const audioInstance = new Audio(songs[initialTrackIndex]?.src || "");
audioInstance.crossOrigin = "anonymous";
audioInstance.preload = "metadata";
audioInstance.volume = 0.75;

// Singleton Web Audio API Analyser attached once to audioInstance so Vinyl Widget equalizer stays live
let sharedAudioCtx = null;
let sharedAnalyser = null;
let sharedFreqData = new Uint8Array(128);
let analyserConnected = false;

export function ensureSharedAudioAnalyser() {
  if (typeof window === "undefined") return null;
  try {
    if (!analyserConnected) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      const ctx = new Ctor();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      const source = ctx.createMediaElementSource(audioInstance);
      source.connect(analyser);
      analyser.connect(ctx.destination);
      sharedAudioCtx = ctx;
      sharedAnalyser = analyser;
      sharedFreqData = new Uint8Array(analyser.frequencyBinCount);
      analyserConnected = true;
    }
    if (sharedAudioCtx && sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAnalyser;
  } catch {
    return null;
  }
}

export function getSharedFrequencyData() {
  if (!sharedAnalyser) return null;
  sharedAnalyser.getByteFrequencyData(sharedFreqData);
  return sharedFreqData;
}

export function getSharedBandEnergy(lowBin, highBin) {
  if (!sharedAnalyser) return 0;
  sharedAnalyser.getByteFrequencyData(sharedFreqData);
  let sum = 0;
  const end = Math.min(highBin, sharedFreqData.length - 1);
  for (let i = lowBin; i <= end; i++) sum += sharedFreqData[i];
  const count = end - lowBin + 1;
  return count > 0 ? sum / (count * 255) : 0;
}

export const useAppStore = create((set, get) => ({
  windows: [],
  maxZ: 1,
  isLocked: false,
  isDarkMode: localStorage.getItem("os_dark_mode") === "true",

  // Unified Audio Playback State (random starting track + shuffle on by default)
  currentTrackIndex: initialTrackIndex,
  currentTrack: songs[initialTrackIndex] || songs[0],
  isAudioPlaying: false,
  audioCurrentTime: 0,
  audioDuration: 0,
  audioVolume: 0.75,
  isShuffle: true,
  loopMode: "off", // 'off' | 'all' | 'one'
  trackDirection: null, // 'next' | 'prev' | null
  trackChangeTick: 0,

  setCurrentTrack: (track) => {
    const idx = songs.findIndex((s) => s.title === track?.title);
    const targetIndex = idx >= 0 ? idx : 0;
    const target = songs[targetIndex] || track;
    if (!target) return;
    if (audioInstance.src !== target.src) {
      audioInstance.src = target.src;
      audioInstance.load();
    }
    set((state) => ({
      currentTrackIndex: targetIndex,
      currentTrack: target,
      audioCurrentTime: 0,
      trackDirection: "next",
      trackChangeTick: state.trackChangeTick + 1,
    }));
  },

  playTrackByIndex: (index, direction = "next", autoplay = true) => {
    if (!songs.length) return;
    const safeIdx = ((index % songs.length) + songs.length) % songs.length;
    const target = songs[safeIdx];
    const state = get();

    // If clicking the currently loaded track with no explicit direction change, toggle play/pause
    if (safeIdx === state.currentTrackIndex && audioInstance.src === target.src && direction === null) {
      state.toggleAudio();
      return;
    }

    ensureSharedAudioAnalyser();
    if (audioInstance.src !== target.src) {
      audioInstance.src = target.src;
      audioInstance.load();
    } else {
      audioInstance.currentTime = 0;
    }

    set({
      currentTrackIndex: safeIdx,
      currentTrack: target,
      audioCurrentTime: 0,
      audioDuration: 0,
      trackDirection: direction || "next",
      trackChangeTick: state.trackChangeTick + 1,
      isAudioPlaying: autoplay,
    });

    if (autoplay) {
      audioInstance.play().catch((err) => {
        console.warn("Audio playback failed:", err);
        set({ isAudioPlaying: false });
      });
    } else {
      audioInstance.pause();
    }
  },

  toggleAudio: () => {
    const state = get();
    ensureSharedAudioAnalyser();
    if (state.isAudioPlaying || !audioInstance.paused) {
      audioInstance.pause();
      set({ isAudioPlaying: false });
    } else {
      const target = songs[state.currentTrackIndex] || songs[0];
      if (target && !audioInstance.src) {
        audioInstance.src = target.src;
        audioInstance.load();
      }
      audioInstance.play().catch((err) => {
        console.warn("Audio play failed:", err);
        set({ isAudioPlaying: false });
      });
      set({ isAudioPlaying: true });
    }
  },

  playAudio: () => {
    const state = get();
    ensureSharedAudioAnalyser();
    const target = songs[state.currentTrackIndex] || songs[0];
    if (target && !audioInstance.src) {
      audioInstance.src = target.src;
      audioInstance.load();
    }
    audioInstance.play().catch(() => set({ isAudioPlaying: false }));
    set({ isAudioPlaying: true });
  },

  pauseAudio: () => {
    audioInstance.pause();
    set({ isAudioPlaying: false });
  },

  nextTrack: (forcePlay) => {
    const state = get();
    if (!songs.length) return;
    let nextIdx;
    if (state.isShuffle && songs.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * songs.length);
      } while (nextIdx === state.currentTrackIndex);
    } else {
      nextIdx = (state.currentTrackIndex + 1) % songs.length;
    }
    const shouldPlay = typeof forcePlay === "boolean" ? forcePlay : state.isAudioPlaying;
    state.playTrackByIndex(nextIdx, "next", shouldPlay);
  },

  prevTrack: (forcePlay) => {
    const state = get();
    if (!songs.length) return;
    if (audioInstance.currentTime > 3) {
      audioInstance.currentTime = 0;
      set({ audioCurrentTime: 0 });
      return;
    }
    const prevIdx = state.currentTrackIndex <= 0 ? songs.length - 1 : state.currentTrackIndex - 1;
    const shouldPlay = typeof forcePlay === "boolean" ? forcePlay : state.isAudioPlaying;
    state.playTrackByIndex(prevIdx, "prev", shouldPlay);
  },

  seekAudio: (seconds) => {
    if (!Number.isFinite(seconds)) return;
    const dur = audioInstance.duration || get().audioDuration || 0;
    const clamped = Math.max(0, dur ? Math.min(dur, seconds) : seconds);
    audioInstance.currentTime = clamped;
    set({ audioCurrentTime: clamped });
  },

  setAudioVolume: (vol) => {
    const clamped = Math.max(0, Math.min(1, vol));
    audioInstance.volume = clamped;
    set({ audioVolume: clamped });
  },

  toggleShuffle: () => set((state) => ({ isShuffle: !state.isShuffle })),

  cycleLoopMode: () =>
    set((state) => ({
      loopMode: state.loopMode === "off" ? "all" : state.loopMode === "all" ? "one" : "off",
    })),

  toggleDarkMode: () =>
    set((state) => {
      const next = !state.isDarkMode;
      localStorage.setItem("os_dark_mode", String(next));
      return { isDarkMode: next };
    }),

  openApp: (appId, component) =>
    set((state) => {
      const newZ = state.maxZ + 1;
      return {
        maxZ: newZ,
        windows: [
          ...state.windows,
          {
            id: Date.now(),
            appId,
            component,
            minimized: false,
            maximized: false,
            z: newZ,
            prevSize: null,
          },
        ],
      };
    }),

  closeApp: (id) =>
    set((state) => ({
      windows: state.windows.filter((w) => w.id !== id),
    })),

  focusApp: (id) =>
    set((state) => {
      const newZ = state.maxZ + 1;
      return {
        maxZ: newZ,
        windows: state.windows.map((w) =>
          w.id === id ? { ...w, z: newZ } : w
        ),
      };
    }),

  minimizeApp: (id) =>
    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, minimized: true } : w
      ),
    })),

  restoreApp: (id) =>
    set((state) => {
      const newZ = state.maxZ + 1;
      return {
        maxZ: newZ,
        windows: state.windows.map((w) =>
          w.id === id ? { ...w, minimized: false, z: newZ } : w
        ),
      };
    }),

  toggleMaximize: (id) =>
    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, maximized: !w.maximized } : w
      ),
    })),

  setLocked: (locked) => set({ isLocked: locked }),

  hideAllWindows: () =>
    set((state) => ({
      windows: state.windows.map((w) => ({ ...w, minimized: true })),
    })),
}));

// Keep store synced to native audioInstance events
if (typeof window !== "undefined") {
  audioInstance.addEventListener("play", () => {
    useAppStore.setState({ isAudioPlaying: true });
  });
  audioInstance.addEventListener("pause", () => {
    useAppStore.setState({ isAudioPlaying: false });
  });
  audioInstance.addEventListener("loadedmetadata", () => {
    useAppStore.setState({
      audioDuration: Number.isFinite(audioInstance.duration) ? audioInstance.duration : 0,
    });
  });
  audioInstance.addEventListener("timeupdate", () => {
    useAppStore.setState({
      audioCurrentTime: audioInstance.currentTime || 0,
      audioDuration: Number.isFinite(audioInstance.duration)
        ? audioInstance.duration
        : useAppStore.getState().audioDuration,
    });
  });
  audioInstance.addEventListener("ended", () => {
    const state = useAppStore.getState();
    if (state.loopMode === "one") {
      audioInstance.currentTime = 0;
      audioInstance.play().catch(() => {});
    } else if (state.loopMode === "all" || state.currentTrackIndex < songs.length - 1 || state.isShuffle) {
      state.nextTrack(true);
    } else {
      useAppStore.setState({ isAudioPlaying: false, audioCurrentTime: 0 });
    }
  });
}
