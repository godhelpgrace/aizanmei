"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import { fetcher, Playlist, api } from "@/lib/api";
import { PlaylistCard } from "@/components/ui/Cards";
import { Plus, RefreshCw, SearchIcon } from "lucide-react";

const SOURCES = [
  { key: "all", label: "全部歌单" },
  { key: "official", label: "官方精选" },
  { key: "mine", label: "我的歌单" },
] as const;

const SORTS = [
  { key: "recommended", label: "推荐" },
  { key: "latest", label: "最新" },
  { key: "popular", label: "热门" },
] as const;

export default function PlaylistListPage() {
  const [source, setSource] = useState<(typeof SOURCES)[number]["key"]>("all");
  const [sort, setSort] = useState<(typeof SORTS)[number]["key"]>("recommended");
  const [draftQ, setDraftQ] = useState("");
  const [q, setQ] = useState("");

  const endpoint = source === "mine"
    ? "/playlists/my?limit=100"
    : `/playlists?${new URLSearchParams({
        limit: "100",
        sort,
        ...(source === "official" ? { is_official: "true" } : {}),
        ...(q ? { q } : {}),
      })}`;

  const { data, isLoading, mutate, error } = useSWR<{ items: Playlist[] }>(endpoint, fetcher);
  const playlists = useMemo(() => {
    const items = data?.items || [];
    if (source !== "mine") return items;

    const filtered = q
      ? items.filter((item) => item.title.includes(q) || item.description?.includes(q))
      : items;

    if (sort === "popular") return [...filtered].sort((a, b) => b.play_count - a.play_count);
    if (sort === "latest") {
      return [...filtered].sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
    }
    return filtered;
  }, [data?.items, q, sort, source]);

  const handleCreate = async () => {
    const title = prompt("请输入歌单名称：");
    if (!title) return;
    try {
      await api.post("/playlists", { title });
      mutate();
    } catch {
      alert("创建失败，请先登录");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">歌单</h1>
        <div className="flex gap-2">
          <button
            onClick={() => mutate()}
            className="p-2 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors rounded-full hover:bg-[var(--hover-bg)]"
            title="刷新"
          >
            <RefreshCw size={18} />
          </button>
          <button
            onClick={handleCreate}
            className="btn-brand flex items-center gap-1.5 text-sm px-3 py-1.5"
          >
            <Plus size={16} /> 新建歌单
          </button>
        </div>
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
              placeholder="搜索歌单名称..."
              className="w-full rounded-xl border border-[var(--border)] bg-transparent pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[var(--brand)]"
            />
          </div>
          <button type="button" onClick={() => setQ(draftQ.trim())} className="btn-brand px-5 text-sm">
            搜索
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-[var(--muted)]">分类：</span>
          {SOURCES.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setSource(item.key)}
              className={`px-3 py-1 rounded-full transition-colors ${
                source === item.key ? "bg-[var(--brand)] text-white" : "text-[var(--muted)] hover:bg-[var(--hover-bg)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 animate-pulse">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="aspect-square bg-[var(--card-bg)] rounded-xl" />
              <div className="h-3 w-3/4 bg-[var(--card-bg)] rounded" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="text-center py-20 text-[var(--muted)]">
          {source === "mine" ? "读取我的歌单失败，请先登录后重试" : "歌单加载失败"}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {playlists.map((pl) => <PlaylistCard key={pl.id} playlist={pl} />)}
        </div>
      )}
    </div>
  );
}
