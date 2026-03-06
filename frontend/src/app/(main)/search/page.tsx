"use client";

import { useSearchParams } from "next/navigation";
import useSWR from "swr";
import Link from "next/link";
import { Album, Artist, Playlist, Sheet, SongListItem, Video, fetcher } from "@/lib/api";
import { SongList } from "@/components/songs/SongList";
import { AlbumCard, ArtistCard, PlaylistCard } from "@/components/ui/Cards";
import { SearchIcon } from "lucide-react";
import { Suspense, useState } from "react";

type TabKey = "song" | "album" | "artist" | "sheet" | "video" | "playlist";
const TABS: { key: TabKey; label: string }[] = [
  { key: "song",   label: "歌曲" },
  { key: "album",  label: "专辑" },
  { key: "artist", label: "歌手" },
  { key: "sheet",  label: "歌谱" },
  { key: "video",  label: "视频" },
  { key: "playlist", label: "歌单" },
];

interface SearchResultData {
  songs: SongListItem[];
  albums: Album[];
  artists: Artist[];
  sheets: Sheet[];
  videos: Video[];
  playlists: Playlist[];
}

function SearchResults() {
  const searchParams = useSearchParams();
  const q = searchParams.get("q") || "";
  const [tab, setTab] = useState<TabKey>("song");

  const { data, isLoading } = useSWR<SearchResultData>(
    q ? `/search?q=${encodeURIComponent(q)}` : null,
    fetcher
  );

  if (!q) return (
    <div className="text-center py-20">
      <SearchIcon size={48} className="mx-auto text-[var(--muted)] mb-4" />
      <p className="text-[var(--muted)]">输入关键词开始搜索</p>
    </div>
  );

  const songs = data?.songs || [];
  const albums = data?.albums || [];
  const artists = data?.artists || [];
  const sheets = data?.sheets || [];
  const videos = data?.videos || [];
  const playlists = data?.playlists || [];

  const counts: Record<TabKey, number> = {
    song: songs.length,
    album: albums.length,
    artist: artists.length,
    sheet: sheets.length,
    video: videos.length,
    playlist: playlists.length,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-2">
        <SearchIcon size={20} className="text-[var(--muted)]" />
        <h1 className="text-xl font-semibold">&quot;{q}&quot; 的搜索结果</h1>
      </div>

      <div className="flex gap-2 border-b border-[var(--border)]">
        {TABS.map(({ key, label }) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-4 py-2 text-sm font-medium transition-colors -mb-px ${
              tab === key
                ? "border-b-2 border-[var(--brand)] text-[var(--brand)]"
                : "text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}>
            {label} {counts[key] > 0 && <span className="ml-1 text-xs opacity-60">({counts[key]})</span>}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-2 animate-pulse">
          {[...Array(5)].map((_, i) => <div key={i} className="h-12 bg-[var(--card-bg)] rounded-lg" />)}
        </div>
      ) : (
        <>
          {tab === "song" && (songs.length > 0 ? <SongList songs={songs} /> : <p className="text-center py-8 text-[var(--muted)]">未找到歌曲</p>)}

          {tab === "album" && (albums.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {albums.map((a) => <AlbumCard key={a.id} album={a} />)}
            </div>
          ) : <p className="text-center py-8 text-[var(--muted)]">未找到专辑</p>)}

          {tab === "artist" && (artists.length > 0 ? (
            <div className="flex flex-wrap gap-6">
              {artists.map((a) => <ArtistCard key={a.id} artist={a} />)}
            </div>
          ) : <p className="text-center py-8 text-[var(--muted)]">未找到歌手</p>)}

          {tab === "sheet" && (sheets.length > 0 ? (
            <ul className="space-y-2">
              {sheets.map((s) => (
                <li key={s.id} className="p-4 rounded-xl card-bg border border-[var(--border)]">
                  <Link href={`/tab/${s.id}`} className="font-medium text-sm hover:text-[var(--brand)]">{s.title}</Link>
                  <p className="text-xs text-[var(--muted)] mt-1">{s.category}</p>
                </li>
              ))}
            </ul>
          ) : <p className="text-center py-8 text-[var(--muted)]">未找到歌谱</p>)}

          {tab === "video" && (videos.length > 0 ? (
            <ul className="space-y-2">
              {videos.map((video) => (
                <li key={video.id} className="p-4 rounded-xl card-bg border border-[var(--border)]">
                  <Link href={`/video/${video.id}`} className="font-medium text-sm hover:text-[var(--brand)]">{video.title}</Link>
                  <p className="text-xs text-[var(--muted)] mt-1">{video.category || "未分类"}</p>
                </li>
              ))}
            </ul>
          ) : <p className="text-center py-8 text-[var(--muted)]">未找到视频</p>)}

          {tab === "playlist" && (playlists.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {playlists.map((playlist) => <PlaylistCard key={playlist.id} playlist={playlist} />)}
            </div>
          ) : <p className="text-center py-8 text-[var(--muted)]">未找到歌单</p>)}
        </>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense>
      <SearchResults />
    </Suspense>
  );
}
