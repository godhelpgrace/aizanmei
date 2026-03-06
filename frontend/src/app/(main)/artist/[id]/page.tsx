"use client";

import useSWR from "swr";
import { Album, Artist, fetcher, SongListItem } from "@/lib/api";
import { SafeImage } from "@/components/ui/SafeImage";
import { SongList } from "@/components/songs/SongList";
import { AlbumCard } from "@/components/ui/Cards";
import { useParams } from "next/navigation";

type ArtistDetail = Artist & {
  albums?: Album[];
  top_songs?: SongListItem[];
};

export default function ArtistDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "";
  const { data: artist, isLoading } = useSWR<ArtistDetail>(id ? `/artists/${id}` : null, fetcher);

  if (isLoading) return (
    <div className="animate-pulse space-y-6">
      <div className="h-40 bg-[var(--card-bg)] rounded-2xl" />
    </div>
  );

  if (!id || !artist) return <p className="text-center py-20 text-[var(--muted)]">歌手不存在</p>;
  const albums = artist.albums ?? [];
  const topSongs = artist.top_songs ?? [];

  return (
    <div className="animate-fade-in space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row gap-6 items-center md:items-end">
        <div className="relative w-32 h-32 md:w-40 md:h-40 rounded-full overflow-hidden shadow-2xl shrink-0 ring-4 ring-[var(--brand)]/20">
          <SafeImage
            src={artist.avatar_url || ""} fallback="/defaults/artist-avatar.svg"
            fill alt={artist.name} className="object-cover"
          />
        </div>
        <div>
          <p className="text-xs text-[var(--muted)] uppercase tracking-wider mb-1">歌手</p>
          <h1 className="text-3xl font-bold mb-2">{artist.name}</h1>
          <div className="flex gap-4 text-sm text-[var(--muted)]">
            {artist.region && <span>{artist.region}</span>}
            <span>{artist.song_count} 首歌曲</span>
          </div>
          {artist.bio && <p className="text-sm text-[var(--muted)] max-w-lg mt-3 leading-relaxed">{artist.bio}</p>}
        </div>
      </div>

      {/* Albums */}
      {albums.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold mb-4">专辑</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {albums.map((album) => <AlbumCard key={album.id} album={album} />)}
          </div>
        </section>
      )}

      {/* Top songs */}
      {topSongs.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold mb-4">热门歌曲</h2>
          <SongList songs={topSongs} showAlbum />
        </section>
      )}
    </div>
  );
}
