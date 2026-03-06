import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { SongListItem } from '@/lib/api';

export type PresentationMode = 'sheet' | 'lyrics';

export interface PresentationItem {
  id: string;
  data: SongListItem;
  mode: PresentationMode;
}

interface PresentationQueueState {
  items: PresentationItem[];
  isOpen: boolean;
  defaultMode: PresentationMode;
  
  addItem: (song: SongListItem) => void;
  removeItem: (id: string) => void;
  clear: () => void;
  setMode: (id: string, mode: PresentationMode) => void;
  moveItem: (fromIndex: number, toIndex: number) => void;
  togglePanel: () => void;
  setPanelOpen: (open: boolean) => void;
  setDefaultMode: (mode: PresentationMode) => void;
}

export const usePresentationQueueStore = create<PresentationQueueState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      defaultMode: "sheet",

      addItem: (song) => {
        const { items, defaultMode } = get();
        if (items.some((i) => i.id === song.id)) return;
        
        set({
          items: [
            ...items,
            {
              id: song.id,
              data: song,
              mode: defaultMode,
            },
          ],
          isOpen: true, // Open panel when adding
        });
      },

      removeItem: (id) => {
        set((state) => ({
          items: state.items.filter((i) => i.id !== id),
        }));
      },

      clear: () => set({ items: [] }),

      setMode: (id, mode) => {
        set((state) => ({
          items: state.items.map((i) => 
            i.id === id ? { ...i, mode } : i
          ),
        }));
      },

      moveItem: (fromIndex, toIndex) => {
        set((state) => {
          const newItems = [...state.items];
          const [moved] = newItems.splice(fromIndex, 1);
          newItems.splice(toIndex, 0, moved);
          return { items: newItems };
        });
      },

      togglePanel: () => set((state) => ({ isOpen: !state.isOpen })),
      setPanelOpen: (open) => set({ isOpen: open }),
      setDefaultMode: (mode) => set({ defaultMode: mode }),
    }),
    {
      name: 'presentation-queue',
    }
  )
);
