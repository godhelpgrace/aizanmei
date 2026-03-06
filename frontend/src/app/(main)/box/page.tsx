"use client";

import useSWR from "swr";
import { fetcher, Playlist, api } from "@/lib/api";
import { PlaylistCard } from "@/components/ui/Cards";
import { Plus } from "lucide-react";

export default function PlaylistListPage() {
  const { data, isLoading, mutate } = useSWR<{ items: Playlist[] }>("/playlists?limit=40", fetcher);
  const playlists = data?.items || [];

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
        <button
          onClick={handleCreate}
          className="btn-brand flex items-center gap-1.5 text-sm px-3 py-1.5"
        >
          <Plus size={16} /> 新建歌单
        </button>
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
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {playlists.map((pl) => <PlaylistCard key={pl.id} playlist={pl} />)}
        </div>
      )}
    </div>
  );
}
