"use client";

import useSWR from "swr";
import { fetcher, Song, API_BASE, api } from "@/lib/api";
import { usePlayerStore } from "@/stores/playerStore";
import { SafeImage } from "@/components/ui/SafeImage";
import { LyricsViewer } from "@/components/lyrics/LyricsViewer";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  PlayIcon, PauseIcon, HeartIcon, DownloadIcon,
  MusicIcon, FileTextIcon, VideoIcon, ListMusicIcon, Share2Icon, StarIcon,
} from "lucide-react";
import { useState } from "react";
import { AddToPlaylistModal } from "@/components/songs/AddToPlaylistModal";
import { toast } from "react-hot-toast";

export default function SongDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "";
  const { data: song, isLoading } = useSWR<Song>(id ? `/songs/${id}` : null, fetcher);
  const { currentSong, isPlaying, setQueue, togglePlay } = usePlayerStore();
  const [activeTab, setActiveTab] = useState<"lyrics" | "sheets" | "videos">("lyrics");
  const [playlistOpen, setPlaylistOpen] = useState(false);

  const isCurrent = currentSong()?.id === id;

  if (isLoading) return (
    <div className="animate-pulse space-y-6">
      <div className="flex gap-6">
        <div className="w-48 h-48 bg-[var(--card-bg)] rounded-2xl" />
        <div className="flex-1 space-y-3">
          <div className="h-8 w-64 bg-[var(--card-bg)] rounded" />
          <div className="h-4 w-32 bg-[var(--card-bg)] rounded" />
        </div>
      </div>
    </div>
  );

  if (!id || !song) return <p className="text-center py-20 text-[var(--muted)]">歌曲不存在</p>;
  const coverUrl = song.cover_url || song.album?.cover_url || "";

  const handlePlay = () => {
    if (isCurrent) togglePlay();
    else setQueue([song], 0);
  };

  const handleFavorite = async () => {
    try {
      await api.post(`/actions/favorite/song/${song.id}`);
      toast.success("已收藏");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "收藏失败");
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("链接已复制");
    } catch {
      toast.error("复制链接失败");
    }
  };

  const TABS = [
    { key: "lyrics", label: "歌词", icon: MusicIcon, disabled: !song.has_lrc && !song.has_lyrics_text },
    { key: "sheets", label: "歌谱", icon: FileTextIcon, disabled: !song.has_sheet },
    { key: "videos", label: "视频", icon: VideoIcon, disabled: !(song.videos?.length || song.related_videos?.length) },
  ] as const;

  const presentationUrl = song.has_sheet || song.has_lyrics_text
    ? `/presentation?songs=${encodeURIComponent(JSON.stringify([{ id: song.id }]))}`
    : null;

  return (
    <div className="animate-fade-in space-y-8">
      {/* Hero */}
      <div className="flex flex-col md:flex-row gap-6">
        <div className="relative w-48 h-48 md:w-56 md:h-56 rounded-2xl overflow-hidden shadow-2xl shrink-0">
          <SafeImage
            src={coverUrl} fallback="/defaults/album-cover.svg"
            fill alt={song.title} className="object-cover"
          />
        </div>
        <div className="flex flex-col justify-end gap-3">
          <div>
            <p className="text-xs text-[var(--muted)] uppercase tracking-wider mb-1">歌曲</p>
            <h1 className="text-3xl font-bold mb-2">{song.title}</h1>
            <div className="flex items-center gap-3 text-sm text-[var(--muted)]">
              {song.artist && (
                <Link href={`/artist/${song.artist.id}`} className="hover:text-[var(--brand)] transition-colors">
                  {song.artist.name}
                </Link>
              )}
              {song.album && (
                <>
                  <span>·</span>
                  <Link href={`/album/${song.album.id}`} className="hover:text-[var(--brand)] transition-colors">
                    {song.album.title}
                  </Link>
                </>
              )}
              {song.release_year && <><span>·</span><span>{song.release_year}</span></>}
            </div>
          </div>

          <div className="flex items-center gap-3 mt-2">
            <button onClick={handlePlay}
              className="btn-brand flex items-center gap-2 text-sm">
              {isCurrent && isPlaying ? <PauseIcon size={16} fill="white" /> : <PlayIcon size={16} fill="white" />}
              {isCurrent && isPlaying ? "暂停" : "播放"}
            </button>

            {presentationUrl && (
              <Link href={presentationUrl}
                className="btn-ghost flex items-center gap-2 text-sm border border-[var(--border)]">
                <ListMusicIcon size={16} />
                演示
              </Link>
            )}

            <button
              type="button"
              onClick={() => setPlaylistOpen(true)}
              className="btn-ghost flex items-center gap-2 px-4 py-2.5 rounded-full border border-[var(--border)]"
            >
              <ListMusicIcon size={16} />
              加入歌单
            </button>

            <button
              type="button"
              onClick={() => void handleFavorite()}
              className="btn-ghost p-2.5 rounded-full border border-[var(--border)]"
            >
              <HeartIcon size={18} />
            </button>

            {(song.download_allowed || song.allow_download) && (
              <a href={`${API_BASE}/songs/${song.id}/download`}
                className="btn-ghost p-2.5 rounded-full border border-[var(--border)]">
                <DownloadIcon size={18} />
              </a>
            )}

            <button
              type="button"
              onClick={() => void handleShare()}
              className="btn-ghost p-2.5 rounded-full border border-[var(--border)]"
            >
              <Share2Icon size={18} />
            </button>

            <Link
              href={`/feedback?type=suggestion&target_type=song&target_id=${song.id}`}
              className="btn-ghost p-2.5 rounded-full border border-[var(--border)]"
            >
              <StarIcon size={18} />
            </Link>
          </div>

          <div className="flex gap-2 flex-wrap">
            {song.genre && <span className="text-xs px-2 py-1 rounded-full bg-[var(--card-bg)] text-[var(--muted)]">{song.genre}</span>}
            {song.language && <span className="text-xs px-2 py-1 rounded-full bg-[var(--card-bg)] text-[var(--muted)]">{song.language}</span>}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-[var(--border)]">
        <div className="flex gap-6">
          {TABS.map(({ key, label, icon: Icon, disabled }) => (
            <button
              key={key}
              disabled={disabled}
              onClick={() => setActiveTab(key)}
              className={`pb-3 text-sm font-medium flex items-center gap-1.5 border-b-2 transition-colors ${
                activeTab === key
                  ? "border-[var(--brand)] text-[var(--brand)]"
                  : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)] disabled:opacity-30 disabled:cursor-not-allowed"
              }`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      {activeTab === "lyrics" && (
        <LyricsViewer
          lrcUrl={song.lrc_url}
          lyricsLrc={song.lyrics_lrc}
          lyricsText={song.lyrics_text}
          songId={song.id}
          songTitle={song.title}
        />
      )}

      {activeTab === "sheets" && song.sheets && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {song.sheets.map((sheet) => (
            <div key={sheet.id} className="group relative rounded-xl overflow-hidden border border-[var(--border)] hover:border-[var(--brand)] transition-all hover:shadow-lg">
              <Link href={`/tab/${sheet.id}`} className="block">
                <div className="relative aspect-[3/4] bg-[var(--card-bg)]">
                  {sheet.thumbnail_url ? (
                    <SafeImage src={sheet.thumbnail_url} fill alt={sheet.title} className="object-cover" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-[var(--muted)]">
                      <FileTextIcon size={40} />
                    </div>
                  )}
                  {/* Hover overlay */}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                    <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity text-sm font-medium px-4 py-2 rounded-full bg-black/60">
                      查看详情
                    </span>
                  </div>
                </div>
                <div className="p-3">
                  <p className="font-medium text-sm mb-1 truncate">{sheet.title}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--card-bg)] text-[var(--muted)]">{sheet.category}</span>
                    <span className="text-xs text-[var(--muted)]">{sheet.page_count} 页</span>
                  </div>
                </div>
              </Link>
              {/* Demo button */}
              <Link
                href={`/presentation?songs=${encodeURIComponent(JSON.stringify([{ id: song.id, sheetId: sheet.id }]))}`}
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-[var(--brand)] text-white text-xs px-2 py-1 rounded-full"
                onClick={(e) => e.stopPropagation()}
              >
                演示
              </Link>
            </div>
          ))}
        </div>
      )}

      {activeTab === "videos" && (song.videos || song.related_videos) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(song.videos || song.related_videos || []).map((video) => (
            <Link key={video.id} href={`/video/${video.id}`}
              className="block rounded-xl overflow-hidden card-bg border border-[var(--border)] hover:border-[var(--brand)] transition-colors">
              <div className="relative aspect-video bg-black">
                {video.thumbnail_url && (
                  <SafeImage src={video.thumbnail_url} fill alt={video.title} className="object-cover" />
                )}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-black/60 flex items-center justify-center">
                    <PlayIcon size={20} fill="white" className="text-white ml-1" />
                  </div>
                </div>
              </div>
              <div className="p-3">
                <p className="text-sm font-medium">{video.title}</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <section className="card-bg rounded-2xl border border-[var(--border)] p-5">
          <h2 className="text-base font-semibold mb-3">相关歌单</h2>
          <div className="space-y-2">
            {(song.related_playlists || []).length > 0 ? (
              song.related_playlists?.map((playlist) => (
                <Link key={playlist.id} href={`/box/${playlist.id}`} className="block text-sm hover:text-[var(--brand)]">
                  {playlist.title}
                </Link>
              ))
            ) : (
              <p className="text-sm text-[var(--muted)]">暂无相关歌单</p>
            )}
          </div>
        </section>

        <section className="card-bg rounded-2xl border border-[var(--border)] p-5">
          <h2 className="text-base font-semibold mb-3">相关歌谱</h2>
          <div className="space-y-2">
            {(song.related_sheets || []).length > 0 ? (
              song.related_sheets?.map((sheet) => (
                <Link key={sheet.id} href={`/tab/${sheet.id}`} className="block text-sm hover:text-[var(--brand)]">
                  {sheet.title}
                </Link>
              ))
            ) : (
              <p className="text-sm text-[var(--muted)]">暂无相关歌谱</p>
            )}
          </div>
        </section>

        <section className="card-bg rounded-2xl border border-[var(--border)] p-5">
          <h2 className="text-base font-semibold mb-3">相关视频</h2>
          <div className="space-y-2">
            {(song.related_videos || []).length > 0 ? (
              song.related_videos?.map((video) => (
                <Link key={video.id} href={`/video/${video.id}`} className="block text-sm hover:text-[var(--brand)]">
                  {video.title}
                </Link>
              ))
            ) : (
              <p className="text-sm text-[var(--muted)]">暂无相关视频</p>
            )}
          </div>
        </section>
      </div>

      <AddToPlaylistModal song={song} isOpen={playlistOpen} onClose={() => setPlaylistOpen(false)} />
    </div>
  );
}
