"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { fetcher, PaginatedResponse, SongListItem } from "@/lib/api";
import { SongList } from "@/components/songs/SongList";
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon } from "lucide-react";

const LANGUAGES = ["国语", "粤语", "英语", "闽南语", "韩语", "日语"];
const STYLES = ["赞美", "敬拜", "祷告", "复兴", "圣诞", "福音", "安静", "宣告"];
const RHYTHMS = ["抒情", "中板", "快板", "摇滚", "民谣", "进行曲"];
const LETTERS = ["", "#", ...Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i))];
const SORTS = [
  { key: "newest", label: "最新发布" },
  { key: "popular", label: "热门收录" },
  { key: "alpha", label: "字母排序" },
] as const;

export default function SongListPage() {
  const [page, setPage] = useState(0);
  const [q, setQ] = useState("");
  const [draftQ, setDraftQ] = useState("");
  const [language, setLanguage] = useState("");
  const [style, setStyle] = useState("");
  const [rhythm, setRhythm] = useState("");
  const [letter, setLetter] = useState("");
  const [sort, setSort] = useState<(typeof SORTS)[number]["key"]>("newest");
  const limit = 20;

  useEffect(() => {
    setPage(0);
  }, [language, style, rhythm, letter, sort, q]);

  const qstr = new URLSearchParams({ sort, skip: String(page * limit), limit: String(limit) });
  if (q) qstr.set("q", q);
  if (language) qstr.set("language", language);
  if (style) qstr.set("style", style);
  if (rhythm) qstr.set("rhythm", rhythm);
  if (letter) qstr.set("letter", letter);
  const { data, isLoading } = useSWR<PaginatedResponse<SongListItem>>(`/songs?${qstr}`, fetcher);

  const songs = data?.items || [];
  const total = data?.meta.total || 0;
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">歌曲</h1>
        <span className="text-sm text-[var(--muted)]">共 {total} 首</span>
      </div>

      <div className="card-bg rounded-2xl border border-[var(--border)] p-5 space-y-4">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <SearchIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input
              value={draftQ}
              onChange={(e) => setDraftQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") setQ(draftQ.trim());
              }}
              placeholder="搜索歌曲名/歌手..."
              className="w-full rounded-xl border border-[var(--border)] bg-transparent pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[var(--brand)]"
            />
          </div>
          <button type="button" onClick={() => setQ(draftQ.trim())} className="btn-brand px-5 text-sm">
            搜索
          </button>
        </div>

        <div className="space-y-3 text-sm">
          <FilterRow label="语种" value={language} onChange={setLanguage} options={LANGUAGES} />
          <FilterRow label="风格" value={style} onChange={setStyle} options={STYLES} />
          <FilterRow label="节奏" value={rhythm} onChange={setRhythm} options={RHYTHMS} />
          <FilterRow
            label="首字母"
            value={letter}
            onChange={setLetter}
            options={LETTERS.map((item) => item || "全部")}
            normalizeValue={(item) => (item === "全部" ? "" : item)}
          />
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-sm font-bold text-[var(--muted)]">排序：</span>
            {SORTS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setSort(item.key)}
                className={`px-3 py-1 rounded-full transition-colors ${
                  sort === item.key ? "bg-[var(--brand)] text-white" : "text-[var(--muted)] hover:bg-[var(--hover-bg)]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="space-y-2">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="h-12 bg-[var(--card-bg)] rounded-lg animate-pulse" />
          ))}
        </div>
      ) : songs.length === 0 ? (
        <p className="text-center py-12 text-[var(--muted)]">暂无歌曲</p>
      ) : (
        <SongList songs={songs} enableBulkActions />
      )}

      {/* Pagination */}
      {total > 0 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
            className="btn-ghost p-2 disabled:opacity-30"><ChevronLeftIcon size={18} /></button>
          <span className="text-sm text-[var(--muted)]">{page + 1} / {Math.max(1, totalPages)}</span>
          <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}
            className="btn-ghost p-2 disabled:opacity-30"><ChevronRightIcon size={18} /></button>
        </div>
      )}
    </div>
  );
}

function FilterRow({
  label,
  value,
  onChange,
  options,
  normalizeValue,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  normalizeValue?: (value: string) => string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-bold text-[var(--muted)]">{label}：</span>
      {options.map((item) => {
        const normalized = normalizeValue ? normalizeValue(item) : item;
        const isActive = value === normalized || (!value && normalized === "");
        return (
          <button
            key={item}
            type="button"
            onClick={() => onChange(isActive ? "" : normalized)}
            className={`px-3 py-1 rounded-full transition-colors ${
              isActive ? "bg-[var(--brand)] text-white" : "text-[var(--muted)] hover:bg-[var(--hover-bg)]"
            }`}
          >
            {item}
          </button>
        );
      })}
    </div>
  );
}
