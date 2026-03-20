"use client";

import { usePlayerStore } from "@/stores/playerStore";
import { XIcon, TrashIcon, PlayIcon, PauseIcon, GripVerticalIcon } from "lucide-react";
import { useRef } from "react";

export function QueueList({ onClose }: { onClose: () => void }) {
  const { queue, currentIndex, playAt, removeFromQueue, reorderQueue, isPlaying, togglePlay } = usePlayerStore();
  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);

  const handlePlay = (i: number) => {
    if (i === currentIndex) {
      togglePlay();
    } else {
      playAt(i);
    }
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    dragItem.current = index;
    // Set drag effect
    e.dataTransfer.effectAllowed = "move";
    // Make the drag image transparent or custom if needed
    // e.dataTransfer.setDragImage(e.currentTarget as Element, 0, 0);
  };

  const handleDragEnter = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    dragOverItem.current = index;
  };

  const handleDragEnd = () => {
    if (dragItem.current !== null && dragOverItem.current !== null && dragItem.current !== dragOverItem.current) {
      reorderQueue(dragItem.current, dragOverItem.current);
    }
    dragItem.current = null;
    dragOverItem.current = null;
  };

  if (queue.length === 0) {
    return (
      <div className="absolute bottom-20 right-4 w-80 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl shadow-2xl p-6 animate-fade-in z-50">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-sm">播放列表</h3>
          <button onClick={onClose} className="text-[var(--muted)] hover:text-[var(--foreground)]">
            <XIcon size={16} />
          </button>
        </div>
        <p className="text-center text-sm text-[var(--muted)] py-4">列表为空</p>
      </div>
    );
  }

  return (
    <div className="absolute bottom-20 right-4 w-80 max-h-[60vh] flex flex-col bg-[var(--card-bg)] border border-[var(--border)] rounded-xl shadow-2xl animate-fade-in z-50">
      <div className="flex justify-between items-center p-3 border-b border-[var(--border)]">
        <h3 className="font-bold text-sm">播放列表 <span className="text-[var(--muted)] font-normal text-xs">({queue.length})</span></h3>
        <button onClick={onClose} className="p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)] rounded transition-colors">
          <XIcon size={16} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
        {queue.map((song, i) => {
          const isCurrent = i === currentIndex;
          return (
            <div key={`${song.id}-${i}`} 
                 draggable
                 onDragStart={(e) => handleDragStart(e, i)}
                 onDragEnter={(e) => handleDragEnter(e, i)}
                 onDragEnd={handleDragEnd}
                 onDragOver={(e) => e.preventDefault()}
                 className={`group flex items-center gap-3 p-2 rounded-lg hover:bg-[var(--hover-bg)] transition-colors cursor-move ${isCurrent ? "bg-[var(--brand)]/5" : ""}`}>
              
              <div className="text-[var(--muted)] opacity-0 group-hover:opacity-50 cursor-grab active:cursor-grabbing">
                <GripVerticalIcon size={14} />
              </div>

              <div className="w-6 flex justify-center text-xs text-[var(--muted)]">
                {isCurrent ? (
                    <span className="text-[var(--brand)] text-[10px] animate-pulse">♫</span>
                ) : (
                    <span className="group-hover:hidden">{i + 1}</span>
                )}
                <button 
                    onClick={() => handlePlay(i)}
                    className={`hidden group-hover:block ${isCurrent ? "text-[var(--brand)]" : "text-[var(--foreground)]"}`}
                >
                    {isCurrent && isPlaying ? <PauseIcon size={12} fill="currentColor" /> : <PlayIcon size={12} fill="currentColor" />}
                </button>
              </div>

              <div className="flex-1 min-w-0 cursor-pointer" onClick={(e) => { e.stopPropagation(); handlePlay(i); }}>
                <p className={`text-sm truncate font-medium ${isCurrent ? "text-[var(--brand)]" : "text-[var(--foreground)]"}`}>{song.title}</p>
                <p className="text-xs text-[var(--muted)] truncate">{song.artist?.name || "未知歌手"}</p>
              </div>
              
              <button 
                onClick={(e) => { e.stopPropagation(); removeFromQueue(i); }} 
                className="p-1.5 text-[var(--muted)] hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all rounded hover:bg-red-50 dark:hover:bg-red-900/20"
                title="移除">
                <TrashIcon size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
