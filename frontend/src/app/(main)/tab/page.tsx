"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import Link from "next/link";
import { fetcher, PaginatedResponse, Sheet } from "@/lib/api";
import { CheckIcon, PlusIcon } from "lucide-react";
import { usePresentationQueueStore } from "@/stores/presentationQueueStore";
import { PresentationPanel } from "@/components/presentation/PresentationPanel";

const LETTERS = ["#", ...Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i))];
const CATEGORIES = ["五线谱", "和弦谱", "吉他谱", "贝斯谱", "鼓谱", "简谱"];

export default function SheetListPage() {
  const [letter, setLetter] = useState("");
  const [category, setCategory] = useState("");
  const [draftQ, setDraftQ] = useState("");
  const [q, setQ] = useState("");
  const { addItem, removeItem, items: presentationItems } = usePresentationQueueStore();

  const { data, isLoading } = useSWR<PaginatedResponse<Sheet>>(
    `/sheets?${new URLSearchParams({
      limit: "500",
      ...(q ? { q } : {}),
      ...(category ? { category } : {}),
      ...(letter ? { letter } : {}),
    })}`,
    fetcher
  );
  
  // Deduplicate sheets by ID
  const sheets = useMemo(() => {
    if (!data?.items) return [];
    const seen = new Set();
    return data.items.filter(sheet => {
      if (seen.has(sheet.id)) return false;
      seen.add(sheet.id);
      return true;
    });
  }, [data?.items]);

  const filteredSheets = useMemo(() => {
    return sheets || [];
  }, [sheets]);

  const groupedSheets = useMemo(() => {
    const map = new Map<string, Sheet[]>();
    const sorted = [...filteredSheets].sort((a, b) => a.title.localeCompare(b.title, "zh-Hans"));
    for (const sheet of sorted) {
      const group = sheet.initial || "#";
      if (!map.has(group)) map.set(group, []);
      map.get(group)?.push(sheet);
    }
    
    // Sort keys: A-Z first, then #
    const keys = Array.from(map.keys()).sort((a, b) => {
        if (a === "#") return 1;
        if (b === "#") return -1;
        return a.localeCompare(b);
    });

    return keys
      .filter(l => !letter || l === letter)
      .map((l) => ({ letter: l, items: map.get(l) || [] }));
  }, [filteredSheets, letter]);

  const toggleSelect = (sheet: Sheet) => {
    // Construct a SongListItem from Sheet
    // We use sheet.song if available, otherwise fallback
    const songId = sheet.song_id || sheet.song?.id || sheet.id;
    const isSelected = presentationItems.some((s) => s.id === songId);
    
    if (isSelected) {
      removeItem(songId);
    } else {
      // Try to parse artist from title if song.artist_name is missing/unknown
      let artistName = sheet.song?.artist_name;
      if (!artistName || artistName === "未知歌手") {
         // Check if title has "Artist - Title" format
         if (sheet.title.includes(" - ")) {
             artistName = sheet.title.split(" - ")[0].trim();
         } else {
             artistName = "未知歌手";
         }
      }

      const songData = sheet.song || {
        id: songId,
        title: sheet.title,
        artist_name: artistName,
        play_count: 0,
        like_count: 0,
        share_count: 0,
        has_audio: false,
        has_sheet: true,
        has_lrc: false,
        has_lyrics_text: false,
      };
      addItem(songData);
    }
  };

  return (
    <div className="min-h-screen pb-28">
      <div className="max-w-7xl mx-auto pt-0 pb-4">
        <div className="bg-[var(--card-bg)] rounded-xl border border-[var(--border)] p-5 mb-5 space-y-4">
          <div className="flex gap-3">
            <input
              value={draftQ}
              onChange={(e) => setDraftQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") setQ(draftQ.trim());
              }}
              placeholder="搜索歌名/歌手..."
              className="flex-1 rounded-xl border border-[var(--border)] bg-transparent px-4 py-2.5 text-sm outline-none focus:border-[var(--brand)]"
            />
            <button type="button" onClick={() => setQ(draftQ.trim())} className="btn-brand px-5 text-sm">
              搜索
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-[var(--muted)]">分类：</span>
            <button
              onClick={() => setCategory("")}
              className={`px-3 py-1 text-sm rounded-full transition-colors ${
                category === "" ? "bg-[var(--brand)] text-white" : "text-[var(--muted)] hover:bg-[var(--border)]"
              }`}
            >
              全部
            </button>
            {CATEGORIES.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(category === item ? "" : item)}
                className={`px-3 py-1 text-sm rounded-full transition-colors ${
                  category === item ? "bg-[var(--brand)] text-white" : "text-[var(--muted)] hover:bg-[var(--border)]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-[var(--muted)]">首字母：</span>
            <button
              onClick={() => setLetter("")}
              className={`px-3 py-1 text-sm rounded-full transition-colors ${
                letter === "" ? "bg-[var(--brand)] text-white" : "text-[var(--muted)] hover:bg-[var(--border)]"
              }`}
            >
              全部
            </button>
            {LETTERS.map((l) => (
              <button
                key={l}
                onClick={() => setLetter(letter === l ? "" : l)}
                className={`px-3 py-1 text-sm rounded-full transition-colors ${
                  letter === l ? "bg-[var(--brand)] text-white" : "text-[var(--muted)] hover:bg-[var(--border)]"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-20 bg-[var(--card-bg)] rounded-2xl" />
            ))}
          </div>
        ) : groupedSheets.length === 0 ? (
          <div className="text-center py-20 bg-[var(--card-bg)] rounded-2xl border border-[var(--border)]">
            <div className="text-6xl mb-4">🎵</div>
            <h3 className="text-xl font-bold">没有找到相关歌谱</h3>
            <p className="text-[var(--muted)]">试试其他筛选条件或上传新歌谱</p>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedSheets.map((group) => {
              let displayIndex = 1;
              return (
                <div key={group.letter} className="mb-8">
                  <div className="flex items-baseline gap-3 mb-3 px-2">
                    <h2 className="text-2xl font-bold text-[var(--foreground)]">{group.letter}</h2>
                    <span className="text-[var(--muted)] text-sm">{group.items.length} 首歌谱</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-1">
                    {group.items.map((sheet) => {
                      const songId = sheet.song_id || sheet.song?.id || sheet.id;
                      const isSelected = presentationItems.some((s) => s.id === songId);
                      const indexLabel = String(displayIndex++);
                      // Display filename directly as requested
                      const displayName = sheet.title; 
                      let artistName = sheet.song?.artist_name || "未知歌手";
                      if (artistName === "未知歌手" && displayName.includes(" - ")) {
                        artistName = displayName.split(" - ")[0].trim();
                      }

                      return (
                        <div key={sheet.id} className="group relative flex items-center justify-between py-1.5 px-2 hover:bg-[var(--hover-bg)] rounded-lg transition-colors">
                          <div className="flex items-center min-w-0 flex-1 gap-2">
                            <span className="text-sm text-[var(--muted)] w-6 flex-shrink-0">{indexLabel}.</span>
                            <Link href={`/tab/${sheet.id}`} className="text-sm font-medium text-[var(--foreground)] truncate hover:text-[var(--brand)] transition-colors" title={displayName}>
                              {displayName}
                            </Link>
                            <span className="text-xs text-[var(--muted)] border border-[var(--border)] px-1 rounded truncate max-w-[80px]" title={artistName}>
                              {artistName}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleSelect(sheet);
                              }}
                              className={`w-5 h-5 rounded-full flex items-center justify-center transition-colors border ${
                                isSelected 
                                  ? "border-[var(--brand)] text-[var(--brand)] bg-[var(--brand)]/10" 
                                  : "border-[var(--muted)] text-[var(--muted)] hover:border-[var(--brand)] hover:text-[var(--brand)]"
                              }`}
                              title={isSelected ? "已加入演示列表" : "加入演示列表"}
                            >
                              {isSelected ? <CheckIcon size={10} /> : <PlusIcon size={10} />}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <PresentationPanel />
    </div>
  );
}
