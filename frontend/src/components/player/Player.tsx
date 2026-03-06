"use client";

import { useEffect, useRef, useState } from "react";
import { usePlayerStore } from "@/stores/playerStore";
import { formatDuration } from "@/lib/api";
import { SafeImage } from "@/components/ui/SafeImage";
import { QueueList } from "./QueueList";
import {
  PlayIcon, PauseIcon, SkipForwardIcon, SkipBackIcon,
  Volume2Icon, VolumeXIcon, ShuffleIcon, RepeatIcon, ListMusicIcon,
  MicIcon,
} from "lucide-react";

export function Player() {
  const {
    isPlaying, volume, muted, currentTime, duration,
    repeat, shuffle, showLyrics,
    playNext, playPrev, togglePlay, setPlaying, setVolume, toggleMute,
    setCurrentTime, setDuration, setRepeat, toggleShuffle, toggleLyrics,
    currentSong, audioUrl,
  } = usePlayerStore();

  const [showQueue, setShowQueue] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const song = currentSong();
  const url = audioUrl();

  // Sync audio src
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !url) return;
    
    audio.src = url;
    if (isPlaying) {
      audio.play().catch(() => setPlaying(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  // Sync play state
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    
    if (isPlaying) {
      audio.play().catch(() => setPlaying(false));
    } else {
      audio.pause();
    }
  }, [isPlaying, setPlaying]);

  // Sync volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (audio) setCurrentTime(audio.currentTime);
  };

  const handleLoadedMetadata = () => {
    const audio = audioRef.current;
    if (audio) setDuration(audio.duration);
  };

  const handleEnded = () => {
    if (repeat === "one") {
      audioRef.current!.currentTime = 0;
      audioRef.current!.play();
    } else {
      playNext();
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const t = parseFloat(e.target.value);
    setCurrentTime(t);
    if (audioRef.current) audioRef.current.currentTime = t;
  };

  if (!song) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-player border-t border-[var(--border)]
                    backdrop-blur-xl h-[72px] flex items-center px-4 gap-4">
      {showQueue && <QueueList onClose={() => setShowQueue(false)} />}
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
      />

      {/* Song info */}
      <div className="flex items-center gap-3 w-[220px] min-w-0">
        <div className="relative w-11 h-11 rounded-lg overflow-hidden shrink-0">
          <SafeImage
            src={song.cover_url || ""}
            fallback="/defaults/album-cover.svg"
            fill alt={song.title} className="object-cover"
          />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{song.title}</p>
          <p className="text-xs text-[var(--muted)] truncate">{song.artist?.name || "未知歌手"}</p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex-1 flex flex-col items-center gap-1">
        <div className="flex items-center gap-3">
          <button onClick={toggleShuffle} className={`p-1.5 rounded-full transition-colors ${shuffle ? "text-[var(--brand)]" : "text-[var(--muted)]"} hover:text-[var(--foreground)]`}>
            <ShuffleIcon size={16} />
          </button>
          <button onClick={playPrev} className="p-1.5 rounded-full text-[var(--foreground)] hover:text-[var(--brand)] transition-colors">
            <SkipBackIcon size={20} />
          </button>
          <button
            onClick={togglePlay}
            className="w-10 h-10 rounded-full bg-[var(--brand)] text-white shadow-lg flex items-center justify-center hover:scale-105 transition-all"
          >
            {isPlaying ? <PauseIcon size={20} fill="currentColor" /> : <PlayIcon size={20} fill="currentColor" />}
          </button>
          <button onClick={playNext} className="p-1.5 rounded-full text-[var(--foreground)] hover:text-[var(--brand)] transition-colors">
            <SkipForwardIcon size={20} />
          </button>
          <button
            onClick={() => setRepeat(repeat === "none" ? "all" : repeat === "all" ? "one" : "none")}
            className={`p-1.5 rounded-full transition-colors ${repeat !== "none" ? "text-[var(--brand)]" : "text-[var(--muted)]"} hover:text-[var(--foreground)]`}
          >
            <RepeatIcon size={16} />
            {repeat === "one" && <span className="absolute text-[9px] leading-none">1</span>}
          </button>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-2 w-full max-w-md">
          <span className="text-xs text-[var(--muted)] w-10 text-right">{formatDuration(currentTime)}</span>
          <input
            type="range"
            min={0} max={duration || 100} step={0.1}
            value={currentTime}
            onChange={handleSeek}
            className="flex-1 accent-[var(--brand)]"
          />
          <span className="text-xs text-[var(--muted)] w-10">{formatDuration(duration)}</span>
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-2 w-[220px] justify-end">
        <button onClick={toggleLyrics} className={`p-1.5 rounded-full transition-colors ${showLyrics ? "text-[var(--brand)]" : "text-[var(--muted)]"}`}>
          <MicIcon size={16} />
        </button>
        <button onClick={toggleMute} className="p-1.5 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors">
          {muted ? <VolumeXIcon size={18} /> : <Volume2Icon size={18} />}
        </button>
        <input
          type="range" min={0} max={1} step={0.01}
          value={volume}
          onChange={(e) => setVolume(parseFloat(e.target.value))}
          className="w-20 accent-[var(--brand)]"
        />
        <button 
          onClick={() => setShowQueue(!showQueue)}
          className={`p-1.5 transition-colors ${showQueue ? "text-[var(--brand)]" : "text-[var(--muted)]"} hover:text-[var(--foreground)]`}
        >
          <ListMusicIcon size={18} />
        </button>
      </div>
    </div>
  );
}
