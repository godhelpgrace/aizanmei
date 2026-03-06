"use client";

import { useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { usePresentationStore } from "@/stores/presentationStore";
import { usePresentationQueueStore } from "@/stores/presentationQueueStore";
import { toggleFullscreen } from "@/lib/fullscreen";
import { SheetDisplay } from "@/components/presentation/SheetDisplay";

function PresentationContent() {
  const searchParams = useSearchParams();
  const {
    songs, currentSongIndex, nextPage, prevPage, setSongs,
    showControls, setShowControls, setMode,
  } = usePresentationStore();
  const { items: queueItems } = usePresentationQueueStore();

  // Parse songs from URL or Queue
  useEffect(() => {
    const source = searchParams.get("source");
    if (source === "queue" && queueItems.length > 0) {
      setSongs(queueItems.map(i => i.data));
    } else {
      try {
        const raw = searchParams.get("songs");
        if (raw) {
          const parsed = JSON.parse(decodeURIComponent(raw));
          // Convert to SongListItem array
          setSongs(parsed);
        }
      } catch {}
    }
  }, [searchParams, queueItems, setSongs]);

  useEffect(() => {
    const source = searchParams.get("source");
    if (source !== "queue") return;
    const currentItem = queueItems[currentSongIndex];
    if (!currentItem) return;
    setMode(currentItem.mode === "lyrics" ? "lyrics" : "sheet");
  }, [currentSongIndex, queueItems, searchParams, setMode]);

  useEffect(() => {
    const modeParam = searchParams.get("mode");
    if (modeParam === "lyrics" || modeParam === "sheet") {
      setMode(modeParam);
    }
  }, [searchParams, setMode]);

  // Keyboard navigation (翻页笔支持: PageDown/PageUp/ArrowRight/ArrowLeft/Space)
  const handleKey = useCallback((e: KeyboardEvent) => {
    switch (e.key) {
      case "PageDown":
      case "ArrowRight":
      case "ArrowDown":
      case " ":
        e.preventDefault();
        nextPage();
        break;
      case "PageUp":
      case "ArrowLeft":
      case "ArrowUp":
        e.preventDefault();
        prevPage();
        break;
      case "f":
      case "F":
        toggleFullscreen();
        break;
      case "Escape":
        setShowControls(true);
        break;
    }
  }, [nextPage, prevPage, setShowControls]);

  useEffect(() => {
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  // Hide cursor after inactivity
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const handleMouseMove = () => {
      setShowControls(true);
      clearTimeout(timer);
      timer = setTimeout(() => setShowControls(false), 4000);
    };
    document.addEventListener("mousemove", handleMouseMove);
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      clearTimeout(timer);
    };
  }, [setShowControls]);

  const currentSong = songs[currentSongIndex];

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden select-none"
         style={{ cursor: showControls ? "default" : "none" }}>

      {/* Main Display */}
      <div className="w-full h-full flex items-center justify-center">
        {!currentSong ? (
          <div className="text-white/50 text-lg">暂无歌曲</div>
        ) : (
          <SheetDisplay song={currentSong} />
        )}
      </div>
    </div>
  );
}

export default function PresentationPage() {
  return (
    <Suspense fallback={<div className="w-screen h-screen bg-black flex items-center justify-center text-white">加载中…</div>}>
      <PresentationContent />
    </Suspense>
  );
}
