"use client";

import useSWR from "swr";
import { fetcher, Sheet, api } from "@/lib/api";
import Link from "next/link";
import { ArrowLeftIcon, DownloadIcon, HeartIcon, ListMusicIcon, SmartphoneIcon, MonitorIcon, CheckIcon, BookOpenIcon } from "lucide-react";
import { useState } from "react";
import { AddToPlaylistModal } from "@/components/songs/AddToPlaylistModal";
import { toast } from "react-hot-toast";
import { PresentationPanel } from "@/components/presentation/PresentationPanel";

export default function SheetDetailPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const { data: sheet, isLoading } = useSWR<Sheet>(`/sheets/${id}`, fetcher);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [favoriteDone, setFavoriteDone] = useState(false);
  const [favoriteError, setFavoriteError] = useState("");
  const [songbookOpen, setSongbookOpen] = useState(false);

  if (isLoading) return (
    <div className="animate-pulse space-y-6">
      <div className="h-8 w-64 bg-[var(--card-bg)] rounded" />
      <div className="aspect-[3/4] max-w-3xl mx-auto bg-[var(--card-bg)] rounded-2xl" />
    </div>
  );

  if (!sheet) return <p className="text-center py-20 text-[var(--muted)]">歌谱不存在</p>;

  const songId = sheet.song_id || sheet.song?.id || sheet.id;
  const pageUrls = sheet.file_urls?.map((f) => f.url) || (sheet.file_url ? [sheet.file_url] : []);
  const firstFile = pageUrls[0];
  const presentationUrl = `/presentation?songs=${encodeURIComponent(JSON.stringify([{ id: songId }]))}`;
  const songForSongbook = sheet.song || {
    id: songId,
    title: sheet.title,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    artist_name: (sheet.song as any)?.artist_name || "未知歌手",
    play_count: 0,
    like_count: 0,
    share_count: 0,
    has_audio: false,
    has_sheet: true,
    has_lrc: false,
    has_lyrics_text: false,
  };

  const addFavorite = async () => {
    setFavoriteLoading(true);
    setFavoriteError("");
    try {
      await api.post(`/users/me/favorites/sheet/${sheet.id}`);
      setFavoriteDone(true);
    } catch (err: unknown) {
      setFavoriteError(err instanceof Error ? err.message : "收藏失败，请先登录");
    } finally {
      setFavoriteLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/tab" className="p-2 rounded-full hover:bg-[var(--card-bg)] transition-colors">
            <ArrowLeftIcon size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold">{sheet.title}</h1>
            <p className="text-sm text-[var(--muted)] mt-1">
              {sheet.category} · {sheet.view_count} 次浏览
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href={`/tab/${sheet.id}/full`} className="btn-brand text-sm flex items-center gap-2">
            <MonitorIcon size={16} />
            全屏看谱
          </Link>
          <Link href={presentationUrl} className="btn-ghost text-sm flex items-center gap-2 border border-[var(--border)]">
            <ListMusicIcon size={16} />
            演示模式
          </Link>
          {firstFile && (
            <a
              href={firstFile}
              download={`${sheet.title}.png`}
              className="btn-ghost text-sm flex items-center gap-2 border border-[var(--border)]"
            >
              <DownloadIcon size={16} />
              下载歌谱
            </a>
          )}
          <button
            type="button"
            className="btn-ghost text-sm flex items-center gap-2 border border-[var(--border)]"
            onClick={() => void addFavorite()}
            disabled={favoriteLoading || favoriteDone}
          >
            {favoriteDone ? <CheckIcon size={16} /> : <HeartIcon size={16} />}
            {favoriteDone ? "已收藏" : favoriteLoading ? "收藏中..." : "收藏该谱"}
          </button>
          <button
            type="button"
            className="btn-ghost text-sm flex items-center gap-2 border border-[var(--border)]"
            onClick={() => {
              if (!navigator.clipboard) return;
              void navigator.clipboard.writeText(window.location.href);
              toast.success("链接已复制，可在手机打开");
            }}
          >
            <SmartphoneIcon size={16} />
            手机看谱
          </button>
          <button
            type="button"
            className="btn-ghost text-sm flex items-center gap-2 border border-[var(--border)]"
            onClick={() => setSongbookOpen(true)}
          >
            <BookOpenIcon size={16} />
            加入歌本
          </button>
        </div>
      </div>

      {favoriteError && <p className="text-sm text-red-500">{favoriteError}</p>}

      <div className="space-y-4">
        {pageUrls.map((url, index) => (
          <div key={url + index} className="relative w-full bg-white rounded-xl overflow-hidden border border-[var(--border)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={`${sheet.title} - 第 ${index + 1} 页`}
              className="w-full h-auto"
            />
          </div>
        ))}

        {!pageUrls.length && (
          <div className="text-center py-20 text-[var(--muted)]">暂无歌谱图片</div>
        )}
      </div>

      <AddToPlaylistModal song={songForSongbook} isOpen={songbookOpen} onClose={() => setSongbookOpen(false)} />
      <PresentationPanel />
    </div>
  );
}
