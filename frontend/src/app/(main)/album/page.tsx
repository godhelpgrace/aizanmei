"use client";

import useSWR from "swr";
import { fetcher, PaginatedResponse, Album } from "@/lib/api";
import { AlbumCard } from "@/components/ui/Cards";
import { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

const FILTERS = [{ v: "", l: "全部" }, { v: "EP", l: "EP" }];

export default function AlbumListPage() {
  const [isEP, setIsEP] = useState<string>("");
  const [page, setPage] = useState(0);
  const limit = 24;

  const qstr = new URLSearchParams({ skip: String(page * limit), limit: String(limit) });
  if (isEP === "EP") qstr.set("is_ep", "true");

  const { data, isLoading } = useSWR<PaginatedResponse<Album>>(`/albums?${qstr}`, fetcher);
  const albums = data?.items || [];
  const total = data?.meta.total || 0;
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold">专辑</h1>

      <div className="flex gap-2">
        {FILTERS.map(({ v, l }) => (
          <button key={v} onClick={() => { setIsEP(v); setPage(0); }}
            className={`px-4 py-1.5 rounded-full text-sm transition-colors ${
              isEP === v ? "bg-[var(--brand)] text-white" : "bg-[var(--card-bg)] text-[var(--muted)] hover:bg-[var(--border)]"
            }`}>
            {l}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="space-y-2 animate-pulse">
              <div className="aspect-square bg-[var(--card-bg)] rounded-xl" />
              <div className="h-3 bg-[var(--card-bg)] rounded w-3/4" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {albums.map((album) => <AlbumCard key={album.id} album={album} />)}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
            className="btn-ghost p-2 disabled:opacity-30"><ChevronLeftIcon size={18} /></button>
          <span className="text-sm text-[var(--muted)]">{page + 1} / {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}
            className="btn-ghost p-2 disabled:opacity-30"><ChevronRightIcon size={18} /></button>
        </div>
      )}
    </div>
  );
}
