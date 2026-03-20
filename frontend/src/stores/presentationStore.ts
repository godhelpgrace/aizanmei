import { create } from "zustand";
import { SongListItem } from "@/lib/api";

type Mode = "sheet" | "lyrics";
type FontSize = "sm" | "md" | "lg" | "xl";

interface PresentationState {
  songs: SongListItem[];
  currentSongIndex: number;
  mode: Mode;
  currentPage: number;
  totalPages: number;
  fontSize: FontSize;
  sheetZoom: number;
  sheetOffset: number;
  isLocked: boolean;
  autoScroll: boolean;
  showControls: boolean;

  // Actions
  setSongs: (songs: SongListItem[]) => void;
  goToSong: (index: number) => void;
  nextSong: () => void;
  prevSong: () => void;
  nextPage: () => void;
  prevPage: () => void;
  setMode: (m: Mode) => void;
  setPage: (p: number) => void;
  setTotalPages: (n: number) => void;
  setFontSize: (f: FontSize) => void;
  setSheetZoom: (z: number) => void;
  setSheetOffset: (o: number) => void;
  setIsLocked: (l: boolean) => void;
  toggleAutoScroll: () => void;
  setShowControls: (v: boolean) => void;
}

export const usePresentationStore = create<PresentationState>((set, get) => ({
  songs: [],
  currentSongIndex: 0,
  mode: "sheet",
  currentPage: 0,
  totalPages: 1,
  fontSize: "md",
  sheetZoom: 1,
  sheetOffset: 0,
  isLocked: false,
  autoScroll: false,
  showControls: true,

  setSongs: (songs) => set({ songs, currentSongIndex: 0, currentPage: 0 }),
  goToSong: (i) => set({ currentSongIndex: i, currentPage: 0 }),
  nextSong: () => {
    const { songs, currentSongIndex } = get();
    if (currentSongIndex < songs.length - 1)
      set({ currentSongIndex: currentSongIndex + 1, currentPage: 0 });
  },
  prevSong: () => {
    const { currentSongIndex } = get();
    if (currentSongIndex > 0)
      set({ currentSongIndex: currentSongIndex - 1, currentPage: 0 });
  },
  nextPage: () => {
    const { currentPage, totalPages } = get();
    if (currentPage < totalPages - 1) set({ currentPage: currentPage + 1 });
    else get().nextSong();
  },
  prevPage: () => {
    const { currentPage } = get();
    if (currentPage > 0) set({ currentPage: currentPage - 1 });
    else get().prevSong();
  },
  setMode: (m) => set({ mode: m, currentPage: 0 }),
  setPage: (p) => set({ currentPage: p }),
  setTotalPages: (n) => set({ totalPages: n }),
  setFontSize: (f) => set({ fontSize: f }),
  setSheetZoom: (z) => set({ sheetZoom: z }),
  setSheetOffset: (o) => set({ sheetOffset: o }),
  setIsLocked: (l) => set({ isLocked: l }),
  toggleAutoScroll: () => set((s) => ({ autoScroll: !s.autoScroll })),
  setShowControls: (v) => set({ showControls: v }),
}));
