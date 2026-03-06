"use client";

import { useState } from "react";
import useSWR from "swr";
import { fetcher, PaginatedResponse, SongListItem } from "@/lib/api";
import { SongList } from "@/components/songs/SongList";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { PresentationPanel } from "@/components/presentation/PresentationPanel";

export default function SongListPage() {
  const [page, setPage] = useState(0);
  const limit = 20;

  const qstr = new URLSearchParams({ sort: "newest", skip: String(page * limit), limit: String(limit) });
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
        <SongList songs={songs} />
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

      <PresentationPanel />
    </div>
  );
}
