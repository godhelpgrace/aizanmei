"use client";

import useSWR from "swr";
import { Album, fetcher, SongListItem } from "@/lib/api";
import { SafeImage } from "@/components/ui/SafeImage";
import { SongList } from "@/components/songs/SongList";
import { usePlayerStore } from "@/stores/playerStore";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PlayIcon, CalendarIcon } from "lucide-react";

export default function AlbumDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "";
  const { data: album, isLoading } = useSWR<Album & { songs?: SongListItem[] }>(id ? `/albums/${id}` : null, fetcher);
  const { setQueue } = usePlayerStore();

  if (isLoading) return (
    <div className="animate-pulse space-y-6">
      <div className="flex gap-6">
        <div className="w-48 h-48 bg-[var(--card-bg)] rounded-2xl" />
        <div className="flex-1 space-y-3 pt-4">
          <div className="h-8 w-48 bg-[var(--card-bg)] rounded" />
          <div className="h-4 w-32 bg-[var(--card-bg)] rounded" />
        </div>
      </div>
    </div>
  );

  if (!id || !album) return <p className="text-center py-20 text-[var(--muted)]">专辑不存在</p>;

  const songs = album.songs || [];

  return (
    <div className="animate-fade-in space-y-8">
      <div className="flex flex-col md:flex-row gap-6">
        <div className="relative w-48 h-48 rounded-2xl overflow-hidden shadow-2xl shrink-0">
          <SafeImage
            src={album.cover_url || ""} fallback="/defaults/album-cover.svg"
            fill alt={album.title} className="object-cover"
          />
        </div>
        <div className="flex flex-col justify-end gap-3">
          <div>
            <p className="text-xs text-[var(--muted)] uppercase tracking-wider mb-1">
              {album.is_ep ? "EP" : "专辑"}
            </p>
            <h1 className="text-3xl font-bold mb-2">{album.title}</h1>
            <div className="flex items-center gap-3 text-sm text-[var(--muted)]">
              {album.artist && (
                <Link href={`/artist/${album.artist.id}`} className="hover:text-[var(--brand)]">
                  {album.artist.name}
                </Link>
              )}
              {album.release_year && (
                <span className="flex items-center gap-1">
                  <CalendarIcon size={13} /> {album.release_year}
                </span>
              )}
              <span>{songs.length} 首</span>
            </div>
          </div>
          {songs.length > 0 && (
            <button onClick={() => setQueue(songs, 0)} className="btn-brand flex items-center gap-2 w-fit text-sm">
              <PlayIcon size={16} fill="white" /> 播放全部
            </button>
          )}
        </div>
      </div>

      {album.description && (
        <p className="text-sm text-[var(--muted)] max-w-2xl">{album.description}</p>
      )}

      <SongList songs={songs} showAlbum={false} />
    </div>
  );
}
