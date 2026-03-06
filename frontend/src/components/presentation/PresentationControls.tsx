"use client";

import { usePresentationStore } from "@/stores/presentationStore";
import { toggleFullscreen } from "@/lib/fullscreen";
import {
  ChevronLeftIcon, ChevronRightIcon, MusicIcon, FileTextIcon,
  MaximizeIcon, SettingsIcon, XIcon, TypeIcon, SkipForwardIcon, SkipBackIcon,
  ZoomInIcon, ZoomOutIcon,
} from "lucide-react";
import { useState } from "react";
import Link from "next/link";

export function PresentationControls() {
  const {
    songs, currentSongIndex, mode, currentPage, totalPages, fontSize, sheetZoom,
    nextPage, prevPage, nextSong, prevSong, setMode, setFontSize, goToSong, setSheetZoom,
  } = usePresentationStore();

  const [showSettings, setShowSettings] = useState(false);
  const currentSong = songs[currentSongIndex];

  return (
    <div className="bg-black/80 backdrop-blur-xl border-t border-white/10 px-4 py-3">
      {/* Song selector row */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-3 scrollbar-none">
        {songs.map((song, i) => (
          <button key={song.id} onClick={() => goToSong(i)}
            className={`px-3 py-1 rounded-full text-xs whitespace-nowrap transition-colors shrink-0 ${
              i === currentSongIndex
                ? "bg-[#C9A84C] text-black font-semibold"
                : "bg-white/10 text-white/60 hover:bg-white/20"
            }`}>
            {song.title}
          </button>
        ))}
      </div>

      {/* Main controls */}
      <div className="flex items-center gap-3">
        {/* Prev song */}
        <button onClick={prevSong} disabled={currentSongIndex === 0}
          className="p-2 text-white/60 hover:text-white disabled:opacity-30 transition-colors">
          <SkipBackIcon size={20} />
        </button>

        {/* Prev page */}
        <button onClick={prevPage} disabled={currentPage === 0 && currentSongIndex === 0}
          className="p-2 text-white hover:text-[#C9A84C] disabled:opacity-30 transition-colors">
          <ChevronLeftIcon size={24} />
        </button>

        {/* Song info */}
        <div className="flex-1 text-center">
          <p className="text-white font-semibold text-sm">{currentSong?.title || "—"}</p>
          <p className="text-white/40 text-xs">{currentPage + 1} / {totalPages}</p>
        </div>

        {/* Next page */}
        <button onClick={nextPage}
          className="p-2 text-white hover:text-[#C9A84C] transition-colors">
          <ChevronRightIcon size={24} />
        </button>

        {/* Next song */}
        <button onClick={nextSong} disabled={currentSongIndex >= songs.length - 1}
          className="p-2 text-white/60 hover:text-white disabled:opacity-30 transition-colors">
          <SkipForwardIcon size={20} />
        </button>

        <div className="w-px h-6 bg-white/20 mx-1" />

        {/* Mode toggle */}
        <button onClick={() => setMode(mode === "sheet" ? "lyrics" : "sheet")}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs transition-colors">
          {mode === "sheet" ? <><FileTextIcon size={14} /> 歌谱</> : <><MusicIcon size={14} /> 歌词</>}
        </button>

        {/* Zoom controls (for sheet mode) */}
        {mode === "sheet" && (
          <>
            <button onClick={() => setSheetZoom(Math.max(0.5, sheetZoom - 0.1))}
              className="p-2 text-white/60 hover:text-white transition-colors" title="缩小">
              <ZoomOutIcon size={16} />
            </button>
            <span className="text-white/40 text-xs min-w-[36px] text-center">{Math.round(sheetZoom * 100)}%</span>
            <button onClick={() => setSheetZoom(Math.min(3, sheetZoom + 0.1))}
              className="p-2 text-white/60 hover:text-white transition-colors" title="放大">
              <ZoomInIcon size={16} />
            </button>
          </>
        )}

        <div className="w-px h-6 bg-white/20 mx-1" />

        {/* Settings */}
        <button onClick={() => setShowSettings(!showSettings)}
          className={`p-2 transition-colors ${showSettings ? "text-[#C9A84C]" : "text-white/60 hover:text-white"}`}>
          <SettingsIcon size={18} />
        </button>

        {/* Fullscreen */}
        <button onClick={() => toggleFullscreen()} className="p-2 text-white/60 hover:text-white transition-colors">
          <MaximizeIcon size={18} />
        </button>

        {/* Close */}
        <Link href="/tab" className="p-2 text-white/60 hover:text-red-400 transition-colors">
          <XIcon size={18} />
        </Link>
      </div>

      {/* Settings panel */}
      {showSettings && (
        <div className="mt-3 pt-3 border-t border-white/10 space-y-3">
          {/* Font size (lyrics mode) */}
          <div className="flex items-center gap-4">
            <span className="text-white/60 text-xs flex items-center gap-1 w-16 shrink-0">
              <TypeIcon size={14} /> 字体大小
            </span>
            <div className="flex gap-2">
              {(["sm", "md", "lg", "xl"] as const).map((s) => (
                <button key={s} onClick={() => setFontSize(s)}
                  className={`px-3 py-1 rounded text-xs transition-colors ${
                    fontSize === s ? "bg-[#C9A84C] text-black font-semibold" : "bg-white/10 text-white/60 hover:bg-white/20"
                  }`}>
                  {s === "sm" ? "小" : s === "md" ? "中" : s === "lg" ? "大" : "特大"}
                </button>
              ))}
            </div>
          </div>
          {/* Zoom reset (sheet mode) */}
          {mode === "sheet" && (
            <div className="flex items-center gap-4">
              <span className="text-white/60 text-xs flex items-center gap-1 w-16 shrink-0">
                <ZoomInIcon size={14} /> 缩放
              </span>
              <input type="range" min="50" max="200" step="5"
                value={Math.round(sheetZoom * 100)}
                onChange={(e) => setSheetZoom(parseInt(e.target.value) / 100)}
                className="flex-1 accent-[#C9A84C]" />
              <span className="text-white/40 text-xs w-10 text-right">{Math.round(sheetZoom * 100)}%</span>
              <button onClick={() => setSheetZoom(1)} className="text-xs text-[#C9A84C] hover:underline">重置</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
