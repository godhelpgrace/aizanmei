"use client";

import { useEffect, useRef, useState } from "react";
import useSWR from "swr";
import { usePlayerStore } from "@/stores/playerStore";
import { parseLrc, getActiveLrcIndex, LrcLine } from "@/lib/parseLrc";
import Link from "next/link";
import { MinusIcon, PlusIcon } from "lucide-react";

interface LyricsViewerProps {
  lrcUrl?: string;
  lyricsLrc?: string;
  lyricsText?: string;
  songId: string;
  songTitle?: string;
  className?: string;
}

export function LyricsViewer({ lrcUrl, lyricsLrc, lyricsText, songId, songTitle = "", className = "" }: LyricsViewerProps) {
  const { currentTime, currentSong } = usePlayerStore();
  const isCurrent = currentSong()?.id === songId;
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLDivElement>(null);
  const [generatedLrcUrl, setGeneratedLrcUrl] = useState("");

  // Fetch LRC file
  const { data: lrcContent } = useSWR<string>(
    lrcUrl ? lrcUrl : null,
    async (url: string) => {
      const res = await fetch(url);
      return res.text();
    }
  );

  const [lines, setLines] = useState<LrcLine[]>([]);
  const [viewMode, setViewMode] = useState<"lrc" | "text">("lrc");
  const [fontScale, setFontScale] = useState(1);
  const effectiveLrcContent = lrcContent || lyricsLrc || "";
  const effectiveLrcUrl = lrcUrl || generatedLrcUrl;

  useEffect(() => {
    if (!lyricsLrc || lrcUrl || typeof window === "undefined") {
      setGeneratedLrcUrl("");
      return;
    }
    const blob = new Blob([lyricsLrc], { type: "text/plain;charset=utf-8" });
    const objectUrl = window.URL.createObjectURL(blob);
    setGeneratedLrcUrl(objectUrl);
    return () => window.URL.revokeObjectURL(objectUrl);
  }, [lrcUrl, lyricsLrc]);

  useEffect(() => {
    if (effectiveLrcContent) {
      setLines(parseLrc(effectiveLrcContent));
    }
  }, [effectiveLrcContent]);

  const activeIdx = isCurrent && lines.length > 0 ? getActiveLrcIndex(lines, currentTime) : -1;

  // Auto-scroll to active line
  useEffect(() => {
    if (activeRef.current && containerRef.current) {
      activeRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeIdx]);

  if (!effectiveLrcUrl && !lyricsText && !lyricsLrc) {
    return (
      <div className="text-center py-12 text-[var(--muted)]">
        暂无歌词
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Mode switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {effectiveLrcUrl && lyricsText && (
          <>
            <button onClick={() => setViewMode("lrc")}
              className={`px-3 py-1 rounded-full text-sm ${viewMode === "lrc" ? "bg-[var(--brand)] text-white" : "text-[var(--muted)]"}`}>
              逐行歌词
            </button>
            <button onClick={() => setViewMode("text")}
              className={`px-3 py-1 rounded-full text-sm ${viewMode === "text" ? "bg-[var(--brand)] text-white" : "text-[var(--muted)]"}`}>
              段落文本
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => setFontScale((s) => Math.max(0.8, Number((s - 0.1).toFixed(2))))}
          className="px-2.5 py-1 rounded-full text-xs border border-[var(--border)] hover:border-[var(--brand)]"
          title="缩小歌词"
        >
          <MinusIcon size={14} className="inline mr-1" /> A-
        </button>
        <button
          type="button"
          onClick={() => setFontScale((s) => Math.min(1.6, Number((s + 0.1).toFixed(2))))}
          className="px-2.5 py-1 rounded-full text-xs border border-[var(--border)] hover:border-[var(--brand)]"
          title="放大歌词"
        >
          <PlusIcon size={14} className="inline mr-1" /> A+
        </button>
        {effectiveLrcUrl && (
          <a
            href={effectiveLrcUrl}
            download={`${songTitle || songId}.lrc`}
            className="px-2.5 py-1 rounded-full text-xs border border-[var(--border)] hover:border-[var(--brand)]"
          >
            下载LRC
          </a>
        )}
        <Link
          href={`/presentation?mode=lyrics&songs=${encodeURIComponent(JSON.stringify([{ id: songId }]))}`}
          className="px-2.5 py-1 rounded-full text-xs border border-[var(--border)] hover:border-[var(--brand)]"
        >
          全屏歌词
        </Link>
        <Link
          href={`/feedback?type=lyrics_error&target_type=song&target_id=${songId}`}
          className="px-2.5 py-1 rounded-full text-xs border border-[var(--border)] hover:border-[var(--brand)]"
        >
          歌词纠错
        </Link>
        <span className="text-xs text-[var(--muted)]">字号 {Math.round(fontScale * 100)}%</span>
      </div>
      <div ref={containerRef} className="max-h-[500px] overflow-y-auto py-4">
        {viewMode === "lrc" && lines.length > 0 ? (
          <div className="space-y-1 text-center">
            {lines.map((line, i) => (
              <div
                key={i}
                ref={i === activeIdx ? activeRef : undefined}
                className={`py-1.5 px-4 rounded-lg transition-all duration-300 ${
                  i === activeIdx
                    ? "text-[var(--brand)] font-semibold scale-105 origin-center"
                    : i === activeIdx - 1 || i === activeIdx + 1
                    ? "text-[var(--foreground)] opacity-70"
                    : "text-[var(--muted)] opacity-50"
                }`}
                style={{ fontSize: `${Math.round(16 * fontScale)}px` }}
              >
                {line.text}
              </div>
            ))}
          </div>
        ) : (
          <div className="prose prose-sm dark:prose-invert max-w-none">
            {lyricsText ? (
              lyricsText.split("\n\n").map((para, i) => (
                <p
                  key={i}
                  className="text-[var(--foreground)] leading-relaxed whitespace-pre-line"
                  style={{ fontSize: `${Math.round(16 * fontScale)}px` }}
                >
                  {para}
                </p>
              ))
            ) : (
              <p className="text-center text-[var(--muted)]">暂无文本歌词</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
