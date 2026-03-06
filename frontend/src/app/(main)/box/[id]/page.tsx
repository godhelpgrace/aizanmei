"use client";

import useSWR from "swr";
import { fetcher, Playlist } from "@/lib/api";
import { SafeImage } from "@/components/ui/SafeImage";
import { SongList } from "@/components/songs/SongList";
import { usePlayerStore } from "@/stores/playerStore";
import { Play } from "lucide-react";

export default function PlaylistDetailPage({ params }: { params: { id: string } }) {
  const { data: playlist, isLoading } = useSWR<Playlist>(`/playlists/${params.id}`, fetcher);
  const songs = playlist?.songs || [];
  const setQueue = usePlayerStore((s) => s.setQueue);

  if (isLoading) return <div className="animate-pulse h-60 bg-[var(--card-bg)] rounded-xl" />;
  if (!playlist) return <div className="text-center py-20 text-[var(--muted)]">歌单不存在</div>;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero */}
      <div className="flex flex-col sm:flex-row gap-6">
        <div className="w-40 h-40 flex-shrink-0">
          <SafeImage
            src={playlist.cover_url || "/defaults/playlist-cover.svg"}
            alt={playlist.title}
            width={160} height={160}
            className="w-full h-full object-cover rounded-2xl"
            fallback="/defaults/playlist-cover.svg"
          />
        </div>
        <div className="flex flex-col justify-end gap-3">
          <p className="text-sm text-[var(--muted)]">歌单</p>
          <h1 className="text-3xl font-bold">{playlist.title}</h1>
          {playlist.description && <p className="text-[var(--muted)] text-sm max-w-lg">{playlist.description}</p>}
          <div className="flex gap-3 items-center text-sm text-[var(--muted)]">
            <span>{songs.length} 首歌曲</span>
          </div>
          {songs.length > 0 && (
            <button
              onClick={() => setQueue(songs)}
              className="btn-brand flex items-center gap-2 w-fit"
            >
              <Play size={16} fill="currentColor" /> 播放全部
            </button>
          )}
        </div>
      </div>

      {/* Song List */}
      <SongList songs={songs} />
    </div>
  );
}
