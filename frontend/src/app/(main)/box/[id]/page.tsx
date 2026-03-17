"use client";

import useSWR from "swr";
import { fetcher, Playlist, api } from "@/lib/api";
import { SafeImage } from "@/components/ui/SafeImage";
import { SongList } from "@/components/songs/SongList";
import { usePlayerStore } from "@/stores/playerStore";
import { Play, HeartIcon, Share2Icon, SmartphoneIcon, StarIcon } from "lucide-react";
import { toast } from "react-hot-toast";

export default function PlaylistDetailPage({ params }: { params: { id: string } }) {
  const { data: playlist, isLoading } = useSWR<Playlist>(`/playlists/${params.id}`, fetcher);
  const songs = playlist?.songs || [];
  const setQueue = usePlayerStore((s) => s.setQueue);

  if (isLoading) return <div className="animate-pulse h-60 bg-[var(--card-bg)] rounded-xl" />;
  if (!playlist) return <div className="text-center py-20 text-[var(--muted)]">歌单不存在</div>;

  const favoritePlaylist = async () => {
    try {
      await api.post(`/actions/favorite/playlist/${playlist.id}`);
      toast.success("已收藏歌单");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "收藏失败");
    }
  };

  const sharePlaylist = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("歌单链接已复制");
    } catch {
      toast.error("复制失败");
    }
  };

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
          <div className="flex flex-wrap items-center gap-3">
            {songs.length > 0 && (
              <button
                onClick={() => setQueue(songs)}
                className="btn-brand flex items-center gap-2 w-fit"
              >
                <Play size={16} fill="currentColor" /> 播放全部
              </button>
            )}
            <button
              type="button"
              onClick={() => void favoritePlaylist()}
              className="btn-ghost flex items-center gap-2 border border-[var(--border)]"
            >
              <HeartIcon size={16} />
              收藏
            </button>
            <button
              type="button"
              onClick={() => void sharePlaylist()}
              className="btn-ghost flex items-center gap-2 border border-[var(--border)]"
            >
              <Share2Icon size={16} />
              分享
            </button>
            <button
              type="button"
              onClick={() => void sharePlaylist()}
              className="btn-ghost flex items-center gap-2 border border-[var(--border)]"
            >
              <SmartphoneIcon size={16} />
              手机听歌
            </button>
            <a
              href={`/feedback?type=suggestion&target_type=playlist&target_id=${playlist.id}`}
              className="btn-ghost flex items-center gap-2 border border-[var(--border)]"
            >
              <StarIcon size={16} />
              推荐
            </a>
          </div>
        </div>
      </div>

      {/* Song List */}
      <SongList songs={songs} enableBulkActions />
    </div>
  );
}
