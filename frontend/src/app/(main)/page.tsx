"use client";

import useSWR from "swr";
import { Album, Artist, fetcher, Playlist, SongListItem, Video as VideoItem } from "@/lib/api";
import { AlbumCard, ArtistCard, PlaylistCard } from "@/components/ui/Cards";
import { SongList } from "@/components/songs/SongList";
import { SafeImage } from "@/components/ui/SafeImage";
import Link from "next/link";
import { ChevronRight, Music2, BookOpen, ListMusic, TrendingUp, Video as VideoIcon, Play } from "lucide-react";
import { usePlayerStore } from "@/stores/playerStore";

interface HomeData {
  new_songs: SongListItem[];
  featured_albums: Album[];
  featured_artists: Artist[];
  featured_playlists: Playlist[];
  recommended_songs: SongListItem[];
  ep_releases: Album[];
  hot_new_songs: SongListItem[];
  featured_videos: VideoItem[];
}

/* ── 分区标题 ── */
function SectionHeader({ title, href }: { title: string; href?: string }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="text-base font-bold tracking-wide">{title}</h2>
      {href && (
        <Link href={href} className="text-xs text-[var(--muted)] hover:text-[var(--brand)] flex items-center gap-0.5 transition-colors">
          查看全部 <ChevronRight size={13} />
        </Link>
      )}
    </div>
  );
}

/* ── 分类导航卡 ── */
const NAV_ENTRIES = [
  { href: "/song",   icon: Music2,     label: "歌曲",   color: "from-amber-500/20 to-amber-600/10" },
  { href: "/tab",    icon: BookOpen,   label: "歌谱",   color: "from-emerald-500/20 to-emerald-600/10" },
  { href: "/box",    icon: ListMusic,  label: "歌单",   color: "from-purple-500/20 to-purple-600/10" },
  { href: "/top",    icon: TrendingUp, label: "排行榜", color: "from-rose-500/20 to-rose-600/10" },
  { href: "/video",  icon: VideoIcon,  label: "视频",   color: "from-sky-500/20 to-sky-600/10" },
];

/* ── 排行榜条目 ── */
function RankItem({ song, rank }: { song: SongListItem; rank: number }) {
  const setQueue = usePlayerStore((s) => s.setQueue);
  return (
    <div
      className="flex items-center gap-3 py-2.5 px-3 rounded-xl hover:bg-[var(--card-bg)] transition group cursor-pointer"
      onClick={() => setQueue([song], 0)}
    >
      <span className={`w-6 text-center text-sm font-bold flex-shrink-0 ${
        rank === 1 ? "text-[var(--brand)]" : rank === 2 ? "text-slate-400" : rank === 3 ? "text-amber-700" : "text-[var(--muted)]"
      }`}>
        {rank}
      </span>
      <div className="relative w-9 h-9 flex-shrink-0 rounded-lg overflow-hidden">
        <SafeImage
          src={song.cover_url || "/defaults/album-cover.svg"}
          alt={song.title}
          fill
          className="object-cover"
          fallback="/defaults/album-cover.svg"
        />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
          <Play size={12} fill="white" className="text-white" />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{song.title}</p>
        <p className="text-xs text-[var(--muted)] truncate">{song.artist_name || "未知歌手"}</p>
      </div>
    </div>
  );
}

function VideoCard({ video }: { video: VideoItem }) {
  return (
    <Link href={`/video/${video.id}`} className="group block">
      <div className="relative aspect-video rounded-2xl overflow-hidden shadow-md">
        <SafeImage
          src={video.thumbnail_url || "/defaults/album-cover.svg"}
          alt={video.title}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-300"
          fallback="/defaults/album-cover.svg"
        />
        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-black/60 flex items-center justify-center">
            <Play size={18} fill="white" className="text-white ml-0.5" />
          </div>
        </div>
      </div>
      <p className="mt-2 text-sm font-medium line-clamp-2">{video.title}</p>
      <p className="text-xs text-[var(--muted)] mt-1">{video.category || "精选视频"}</p>
    </Link>
  );
}

/* ── 骨架屏 ── */
function SkeletonSection({ rows = 4 }: { rows?: number }) {
  return (
    <div className="animate-pulse space-y-3">
      {[...Array(rows)].map((_, i) => (
        <div key={i} className="flex gap-3 items-center px-3 py-2.5">
          <div className="w-6 h-4 bg-[var(--card-bg)] rounded" />
          <div className="w-9 h-9 bg-[var(--card-bg)] rounded-lg" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3 bg-[var(--card-bg)] rounded w-3/4" />
            <div className="h-2 bg-[var(--card-bg)] rounded w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ══════════════════════════════════════════════ */
export default function DiscoverPage() {
  const { data: homeData, isLoading: homeLoading } = useSWR<HomeData>("/home", fetcher);
  const { data: rankData, isLoading: rankLoading } = useSWR<SongListItem[]>("/rankings/songs/today?limit=10", fetcher);

  const {
    new_songs = [],
    featured_albums = [],
    featured_artists = [],
    featured_playlists = [],
    recommended_songs = [],
    ep_releases = [],
    hot_new_songs = [],
    featured_videos = [],
  } = homeData || {};
  const rankSongs: SongListItem[] = rankData || [];

  return (
    <div className="space-y-10 animate-fade-in">

      {/* ── Hero Banner ── */}
      <div
        className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100 dark:from-[#0f0b00] dark:via-[#2a1e00] dark:to-[#0f0b00]"
        style={{ minHeight: 200 }}
      >
        <div className="absolute top-0 right-0 w-72 h-72 rounded-full opacity-20 dark:opacity-10 blur-3xl"
             style={{ background: "radial-gradient(circle, #C9A84C 0%, transparent 70%)" }} />
        <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full opacity-10 dark:opacity-5 blur-2xl"
             style={{ background: "radial-gradient(circle, #C9A84C 0%, transparent 70%)" }} />

        <div className="relative flex flex-col sm:flex-row items-center justify-between px-8 py-10 gap-6">
          <div className="text-center sm:text-left">
            <p className="text-xs tracking-[0.3em] uppercase mb-2 text-amber-800/60 dark:text-white/50">Praise · Worship · Sacred Music</p>
            <h1 className="text-3xl md:text-4xl font-bold mb-3 leading-tight text-amber-900 dark:text-[#C9A84C]">
              赞美与敬拜
            </h1>
            <p className="text-sm text-amber-800/70 dark:text-white/50 mb-6 max-w-sm">
              汇聚诗歌、歌谱与敬拜资源，随时随地一起赞美神
            </p>
            <div className="flex gap-3 justify-center sm:justify-start">
              <Link href="/song" className="btn-brand text-sm">浏览歌曲</Link>
              <Link href="/tab"
                className="px-5 py-2.5 rounded-full text-sm font-semibold border
                           text-amber-900/70 border-amber-900/20 hover:border-amber-900 hover:text-amber-900
                           dark:text-white/70 dark:border-white/20 dark:hover:border-[#C9A84C] dark:hover:text-[#C9A84C] transition-colors">
                查看歌谱
              </Link>
            </div>
          </div>
          <div className="flex-shrink-0 hidden sm:block">
            <div className="w-32 h-32 rounded-full border-4 border-amber-900/10 dark:border-[#C9A84C]/20 flex items-center justify-center bg-gradient-to-br from-amber-100 to-orange-100 dark:from-[#2a1e00] dark:to-[#1a1200]">
              <Music2 size={48} className="text-amber-900/30 dark:text-[#C9A84C]/40" />
            </div>
          </div>
        </div>
      </div>

      {/* ── 分类导航 ── */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
        {NAV_ENTRIES.map(({ href, icon: Icon, label, color }) => (
          <Link key={href} href={href}
            className={`glass-card flex flex-col items-center gap-2 py-4 rounded-2xl
                        bg-gradient-to-br ${color} hover:scale-105 transition-transform`}>
            <Icon size={22} style={{ color: "var(--brand)" }} />
            <span className="text-xs font-medium">{label}</span>
          </Link>
        ))}
      </div>

      {/* ── 最新歌曲 + 今日排行 ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* 最新歌曲 */}
        <div className="lg:col-span-2 space-y-2">
          <SectionHeader title="最新上架" href="/song?sort=newest" />
          <div className="glass-card rounded-2xl overflow-hidden">
            {homeLoading ? (
              <SkeletonSection rows={8} />
            ) : new_songs.length === 0 ? (
              <p className="text-center text-[var(--muted)] py-10 text-sm">暂无歌曲</p>
            ) : (
              <SongList songs={new_songs.slice(0, 8)} showAlbum={false} />
            )}
          </div>
        </div>

        {/* 今日排行 */}
        <div className="space-y-2">
          <SectionHeader title="今日热歌" href="/top" />
          <div className="glass-card rounded-2xl overflow-hidden py-2">
            {rankLoading ? (
              <SkeletonSection rows={8} />
            ) : rankSongs.length === 0 ? (
              <p className="text-center text-[var(--muted)] py-10 text-sm">暂无排行数据</p>
            ) : (
              rankSongs.map((song, i) => (
                <RankItem key={song.id} song={song} rank={i + 1} />
              ))
            )}
          </div>
        </div>
      </div>

      {/* ── 精选专辑 ── */}
      {(homeLoading || featured_albums.length > 0) && (
        <section>
          <SectionHeader title="精选专辑" href="/album" />
          {homeLoading ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4 animate-pulse">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="aspect-square bg-[var(--card-bg)] rounded-xl" />
                  <div className="h-3 bg-[var(--card-bg)] rounded w-3/4" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
              {featured_albums.slice(0, 6).map((album) => (
                <AlbumCard key={album.id} album={album} />
              ))}
            </div>
          )}
        </section>
      )}

      {(homeLoading || ep_releases.length > 0) && (
        <section>
          <SectionHeader title="EP 首发" href="/album" />
          {homeLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 animate-pulse">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="aspect-square bg-[var(--card-bg)] rounded-xl" />
                  <div className="h-3 bg-[var(--card-bg)] rounded w-3/4" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {ep_releases.slice(0, 6).map((album) => (
                <AlbumCard key={album.id} album={album} />
              ))}
            </div>
          )}
        </section>
      )}

      {(homeLoading || recommended_songs.length > 0 || hot_new_songs.length > 0) && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <SectionHeader title="推荐歌曲" href="/song?sort=popular" />
            <div className="glass-card rounded-2xl overflow-hidden">
              {homeLoading ? <SkeletonSection rows={6} /> : <SongList songs={recommended_songs.slice(0, 6)} showAlbum={false} />}
            </div>
          </div>
          <div>
            <SectionHeader title="热门新歌" href="/song?sort=newest" />
            <div className="glass-card rounded-2xl overflow-hidden">
              {homeLoading ? <SkeletonSection rows={6} /> : <SongList songs={hot_new_songs.slice(0, 6)} showAlbum={false} />}
            </div>
          </div>
        </section>
      )}

      {/* ── 热门歌手 ── */}
      {(homeLoading || featured_artists.length > 0) && (
        <section>
          <SectionHeader title="热门歌手" href="/artist" />
          {homeLoading ? (
            <div className="flex gap-6 overflow-hidden animate-pulse">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="flex flex-col items-center gap-2 flex-shrink-0">
                  <div className="w-16 h-16 bg-[var(--card-bg)] rounded-full" />
                  <div className="h-2.5 w-12 bg-[var(--card-bg)] rounded" />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-4">
              {featured_artists.slice(0, 12).map((artist) => (
                <ArtistCard key={artist.id} artist={artist} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* ── 精选歌单 ── */}
      {(homeLoading || featured_playlists.length > 0) && (
        <section>
          <SectionHeader title="精选歌单" href="/box" />
          {homeLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 animate-pulse">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="aspect-square bg-[var(--card-bg)] rounded-xl" />
                  <div className="h-3 bg-[var(--card-bg)] rounded w-3/4" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {featured_playlists.slice(0, 5).map((pl) => (
                <PlaylistCard key={pl.id} playlist={pl} />
              ))}
            </div>
          )}
        </section>
      )}

      {(homeLoading || featured_videos.length > 0) && (
        <section>
          <SectionHeader title="精选视频" href="/video" />
          {homeLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="aspect-video bg-[var(--card-bg)] rounded-xl" />
                  <div className="h-3 bg-[var(--card-bg)] rounded w-3/4" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {featured_videos.slice(0, 4).map((video) => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>
          )}
        </section>
      )}

    </div>
  );
}
