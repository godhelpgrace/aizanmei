import Link from "next/link";
import { Album, Artist, Playlist } from "@/lib/api";
import { SafeImage } from "@/components/ui/SafeImage";

// ─── AlbumCard ──────────────────────────────────────────────────────────────
export function AlbumCard({ album }: { album: Album }) {
  return (
    <Link href={`/album/${album.id}`} className="group block">
      <div className="relative aspect-square rounded-xl overflow-hidden mb-2
                      shadow-md group-hover:shadow-xl transition-shadow duration-300">
        <SafeImage
          src={album.cover_url || ""} fallback="/defaults/album-cover.svg"
          fill alt={album.title} className="object-cover group-hover:scale-105 transition-transform duration-300"
        />
        {album.is_ep && (
          <span className="absolute top-2 right-2 text-[10px] px-1.5 py-0.5 rounded
                           bg-black/60 text-white font-semibold">EP</span>
        )}
      </div>
      <p className="text-sm font-medium truncate">{album.title}</p>
      <p className="text-xs text-[var(--muted)] truncate">{album.artist?.name}</p>
    </Link>
  );
}

// ─── ArtistCard ─────────────────────────────────────────────────────────────
export function ArtistCard({ artist }: { artist: Artist }) {
  return (
    <Link href={`/artist/${artist.id}`} className="group flex flex-col items-center text-center">
      <div className="relative w-20 h-20 rounded-full overflow-hidden mb-2
                      shadow-md group-hover:shadow-xl transition-shadow duration-300 ring-2 ring-transparent group-hover:ring-[var(--brand)]">
        <SafeImage
          src={artist.avatar_url || ""} fallback="/defaults/artist-avatar.svg"
          fill alt={artist.name} className="object-cover"
        />
      </div>
      <p className="text-sm font-medium truncate max-w-[80px]">{artist.name}</p>
      <p className="text-xs text-[var(--muted)]">{artist.song_count} 首</p>
    </Link>
  );
}

// ─── PlaylistCard ────────────────────────────────────────────────────────────
export function PlaylistCard({ playlist }: { playlist: Playlist }) {
  return (
    <Link href={`/box/${playlist.id}`} className="group block">
      <div className="relative aspect-square rounded-xl overflow-hidden mb-2
                      shadow-md group-hover:shadow-xl transition-shadow duration-300">
        <SafeImage
          src={playlist.cover_url || ""} fallback="/defaults/playlist-cover.svg"
          fill alt={playlist.title} className="object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </div>
      <p className="text-sm font-medium truncate">{playlist.title}</p>
      <p className="text-xs text-[var(--muted)]">{playlist.song_count} 首歌曲</p>
    </Link>
  );
}
