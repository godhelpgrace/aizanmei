"use client";

import { usePresentationStore } from "@/stores/presentationStore";
import useSWR from "swr";
import { useEffect, useState } from "react";
import { SongListItem, API_BASE } from "@/lib/api";

const FONT_CLASSES = {
  sm:  "text-2xl leading-loose",
  md:  "text-4xl leading-relaxed",
  lg:  "text-5xl leading-relaxed",
  xl:  "text-6xl leading-relaxed",
};

interface LyricsDisplayProps {
  song: SongListItem;
}

export function LyricsDisplay({ song }: LyricsDisplayProps) {
  const { currentPage, setTotalPages, fontSize } = usePresentationStore();
  const [paragraphs, setParagraphs] = useState<string[][]>([]);

  // Fetch lyrics text from backend
  const { data } = useSWR<{ slides: { type: string, content: string }[] }>(
    `/songs/${song.id}/presentation`,
    async (url: string) => {
      const res = await fetch(`${API_BASE}${url}`, { credentials: "include" });
      if (!res.ok) return { slides: [] };
      return res.json();
    }
  );

  useEffect(() => {
    if (!data?.slides || data.slides.length === 0) {
        setParagraphs([["(暂无歌词)"]]);
        setTotalPages(1);
        return;
    }
    // Convert slides to paragraphs format for display
    // Each slide content is one page
    const pages = data.slides.map(s => {
        if (s.type === 'title') return [s.content];
        return s.content.split('\n');
    });
    setParagraphs(pages);
    setTotalPages(pages.length);
  }, [data, setTotalPages]);

  const currentLines = paragraphs[currentPage] || [];
  const currentSlide = data?.slides?.[currentPage];
  const isTitleSlide = currentSlide?.type === 'title';

  return (
    <div className="w-full h-full flex flex-col items-center justify-center px-16 text-center transition-colors duration-500"
         style={{ background: "linear-gradient(180deg, #0a0a0a 0%, #1a1200 100%)" }}>
      {/* Song title (only show if not title slide) */}
      {!isTitleSlide && (
        <p className="text-white/40 text-sm mb-8 tracking-widest uppercase animate-fade-in">{song.title}</p>
      )}

      {/* Lyrics lines */}
      <div className="space-y-6">
        {currentLines.map((line, i) => (
          <p key={i}
             className={`font-medium text-white transition-all duration-300 ${
                 isTitleSlide ? "text-7xl font-bold text-[#C9A84C]" : FONT_CLASSES[fontSize]
             }`}
             style={{ 
                 textShadow: isTitleSlide 
                    ? "0 4px 30px rgba(201,168,76,0.6)" 
                    : "0 2px 20px rgba(0,0,0,0.5)" 
             }}>
            {line}
          </p>
        ))}
      </div>

      {/* Page indicator */}
      <div className="absolute bottom-20 flex gap-1.5">
        {paragraphs.map((_, i) => (
          <div key={i}
               className={`rounded-full transition-all ${
                 i === currentPage ? "w-6 h-1.5 bg-[#C9A84C]" : "w-1.5 h-1.5 bg-white/20"
               }`} />
        ))}
      </div>
    </div>
  );
}
