import { create } from "zustand";
import { SongListItem, API_BASE } from "@/lib/api";

export type RepeatMode = "none" | "all" | "one";

interface PlayerState {
  queue: SongListItem[];
  currentIndex: number;
  isPlaying: boolean;
  volume: number;
  muted: boolean;
  currentTime: number;
  duration: number;
  repeat: RepeatMode;
  shuffle: boolean;
  showLyrics: boolean;

  // Actions
  setQueue: (songs: SongListItem[], startIndex?: number) => void;
  appendToQueue: (song: SongListItem) => void;
  removeFromQueue: (index: number) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  playAt: (index: number) => void;
  playNext: () => void;
  playPrev: () => void;
  togglePlay: () => void;
  setPlaying: (v: boolean) => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  setCurrentTime: (t: number) => void;
  setDuration: (d: number) => void;
  setRepeat: (r: RepeatMode) => void;
  toggleShuffle: () => void;
  toggleLyrics: () => void;

  // Computed
  currentSong: () => SongListItem | null;
  audioUrl: () => string | null;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  queue: [],
  currentIndex: 0,
  isPlaying: false,
  volume: 0.8,
  muted: false,
  currentTime: 0,
  duration: 0,
  repeat: "none",
  shuffle: false,
  showLyrics: false,

  currentSong: () => {
    const { queue, currentIndex } = get();
    return queue[currentIndex] ?? null;
  },

  audioUrl: () => {
    const song = get().currentSong();
    if (!song || !song.has_audio) return null;
    return `${API_BASE}/songs/${song.id}/stream`;
  },

  setQueue: (songs, startIndex = 0) =>
    set({ queue: songs, currentIndex: startIndex, isPlaying: true }),

  appendToQueue: (song) => {
    const { queue } = get();
    // Only append if not already in queue to avoid duplicates (based on user request 2)
    // Actually user said "only add the operated song", implying simple append is correct but
    // "all added" was the issue.
    // Let's ensure we just append the single song.
    // Check if song exists to prevent duplicates if desired, but standard playlist usually allows duplicates.
    // However, for "add to queue", usually we append.
    set({ queue: [...queue, song] });
  },

  removeFromQueue: (index) => {
    const { queue, currentIndex } = get();
    const newQueue = [...queue];
    newQueue.splice(index, 1);
    
    let newIndex = currentIndex;
    // If removed item was before current
    if (index < currentIndex) {
      newIndex = currentIndex - 1;
    }
    // If removed item was current
    else if (index === currentIndex) {
        if (newQueue.length === 0) {
            set({ queue: [], currentIndex: 0, isPlaying: false });
            return;
        }
        if (newIndex >= newQueue.length) {
            newIndex = 0; // Loop to start or handle end
        }
    }
    set({ queue: newQueue, currentIndex: newIndex });
  },

  reorderQueue: (fromIndex: number, toIndex: number) => {
    set((state) => {
      const newQueue = [...state.queue];
      const [moved] = newQueue.splice(fromIndex, 1);
      newQueue.splice(toIndex, 0, moved);
      
      // Update currentIndex if necessary
      let newIndex = state.currentIndex;
      if (state.currentIndex === fromIndex) {
        newIndex = toIndex;
      } else if (state.currentIndex > fromIndex && state.currentIndex <= toIndex) {
        newIndex = state.currentIndex - 1;
      } else if (state.currentIndex < fromIndex && state.currentIndex >= toIndex) {
        newIndex = state.currentIndex + 1;
      }
      
      return { queue: newQueue, currentIndex: newIndex };
    });
  },

  playAt: (index) => set({ currentIndex: index, isPlaying: true, currentTime: 0 }),

  playNext: () => {
    const { queue, currentIndex, repeat, shuffle } = get();
    if (!queue.length) return;
    
    // Always calculate next index based on current queue state
    let nextIndex;
    
    if (shuffle) {
      nextIndex = Math.floor(Math.random() * queue.length);
    } else {
      nextIndex = currentIndex + 1;
      if (nextIndex >= queue.length) {
        if (repeat === "all") nextIndex = 0;
        else {
          set({ isPlaying: false });
          return;
        }
      }
    }
    
    set({ currentIndex: nextIndex, isPlaying: true, currentTime: 0 });
  },

  playPrev: () => {
    const { queue, currentIndex } = get();
    if (!queue.length) return;
    const prev = currentIndex - 1;
    if (prev < 0) {
       // Loop to end or stop depending on preference, currently stop at 0
       set({ currentIndex: 0, isPlaying: true, currentTime: 0 });
    } else {
       set({ currentIndex: prev, isPlaying: true, currentTime: 0 });
    }
  },

  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
  setPlaying: (v) => set({ isPlaying: v }),
  setVolume: (v) => set({ volume: v }),
  toggleMute: () => set((s) => ({ muted: !s.muted })),
  setCurrentTime: (t) => set({ currentTime: t }),
  setDuration: (d) => set({ duration: d }),
  setRepeat: (r) => set({ repeat: r }),
  toggleShuffle: () => set((s) => ({ shuffle: !s.shuffle })),
  toggleLyrics: () => set((s) => ({ showLyrics: !s.showLyrics })),
}));
