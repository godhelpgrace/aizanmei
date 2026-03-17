"use client";

import { useState } from "react";
import useSWR from "swr";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FileTextIcon, PlayIcon } from "lucide-react";
import { Album, Artist, fetcher, Sheet, SongListItem, Video } from "@/lib/api";
import { SafeImage } from "@/components/ui/SafeImage";
import { SongList } from "@/components/songs/SongList";
import { AlbumCard } from "@/components/ui/Cards";

type ArtistDetail = Artist & {
  albums?: Album[];
  top_songs?: SongListItem[];
  videos?: Video[];
  sheets?: Sheet[];
  album_count?: number;
  video_count?: number;
  sheet_count?: number;
};

export default function ArtistDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "";
  const { data: artist, isLoading } = useSWR<ArtistDetail>(id ? `/artists/${id}` : null, fetcher);
  const [activeTab, setActiveTab] = useState<"home" | "detail" | "albums" | "songs" | "videos" | "sheets">("home");

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-40 bg-[var(--card-bg)] rounded-2xl" />
      </div>
    );
  }

  if (!id || !artist) return <p className="text-center py-20 text-[var(--muted)]">歌手不存在</p>;

  const albums = artist.albums ?? [];
  const topSongs = artist.top_songs ?? [];
  const videos = artist.videos ?? [];
  const sheets = artist.sheets ?? [];

  return (
    <div className="animate-fade-in max-w-7xl mx-auto flex flex-col lg:flex-row gap-8">
      <aside className="lg:w-72 shrink-0">
        <div className="card-bg rounded-2xl border border-[var(--border)] overflow-hidden">
          <div className="aspect-square relative">
            <SafeImage
              src={artist.cover_url || artist.avatar_url || ""}
              fallback="/defaults/artist-avatar.svg"
              fill
              alt={artist.name}
              className="object-cover"
            />
          </div>
          <div className="p-5 space-y-4">
            <div className="text-center">
              <h1 className="text-2xl font-bold">{artist.name}</h1>
              <p className="text-sm text-[var(--muted)] mt-2">
                {artist.region || "未知地区"} · {artist.song_count || 0} 首歌曲
              </p>
            </div>
            <nav className="space-y-1">
              {[
                ["home", "音乐人主页"],
                ["detail", "详细资料"],
                ["albums", `专辑列表 ${artist.album_count || albums.length}`],
                ["songs", `歌曲列表 ${artist.song_count || topSongs.length}`],
                ["videos", `视频列表 ${artist.video_count || videos.length}`],
                ["sheets", `歌谱列表 ${artist.sheet_count || sheets.length}`],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key as typeof activeTab)}
                  className={`w-full text-left px-4 py-2.5 rounded-xl text-sm transition-colors ${
                    activeTab === key ? "bg-[var(--brand)] text-white" : "hover:bg-[var(--hover-bg)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 space-y-6">
        {activeTab === "home" && (
          <>
            <section className="card-bg rounded-2xl border border-[var(--border)] p-6">
              <h2 className="text-xl font-semibold mb-3">音乐人主页</h2>
              <p className="text-sm leading-7 text-[var(--muted)]">
                {artist.bio || "暂未录入音乐人简介。"}
              </p>
            </section>
            {albums.length > 0 && (
              <section>
                <h2 className="text-xl font-semibold mb-4">精选专辑</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {albums.slice(0, 10).map((album) => <AlbumCard key={album.id} album={album} />)}
                </div>
              </section>
            )}
            {topSongs.length > 0 && (
              <section>
                <h2 className="text-xl font-semibold mb-4">热门歌曲</h2>
                <SongList songs={topSongs} showAlbum />
              </section>
            )}
          </>
        )}

        {activeTab === "detail" && (
          <section className="card-bg rounded-2xl border border-[var(--border)] p-6">
            <h2 className="text-xl font-semibold mb-4">详细资料</h2>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <InfoItem label="歌手名称" value={artist.name} />
              <InfoItem label="地区" value={artist.region || "未设置"} />
              <InfoItem label="类型" value={artist.gender || "未设置"} />
              <InfoItem label="歌曲数" value={`${artist.song_count || 0} 首`} />
              <InfoItem label="专辑数" value={`${artist.album_count || albums.length} 张`} />
              <InfoItem label="视频数" value={`${artist.video_count || videos.length} 个`} />
              <InfoItem label="歌谱数" value={`${artist.sheet_count || sheets.length} 份`} />
            </div>
          </section>
        )}

        {activeTab === "albums" && (
          <section>
            <h2 className="text-xl font-semibold mb-4">专辑列表</h2>
            {albums.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {albums.map((album) => <AlbumCard key={album.id} album={album} />)}
              </div>
            ) : (
              <p className="text-sm text-[var(--muted)]">暂无专辑</p>
            )}
          </section>
        )}

        {activeTab === "songs" && (
          <section>
            <h2 className="text-xl font-semibold mb-4">歌曲列表</h2>
            {topSongs.length > 0 ? <SongList songs={topSongs} showAlbum /> : <p className="text-sm text-[var(--muted)]">暂无歌曲</p>}
          </section>
        )}

        {activeTab === "videos" && (
          <section>
            <h2 className="text-xl font-semibold mb-4">视频列表</h2>
            {videos.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {videos.map((video) => (
                  <Link key={video.id} href={`/video/${video.id}`} className="card-bg rounded-2xl border border-[var(--border)] overflow-hidden">
                    <div className="relative aspect-video bg-black/10">
                      {video.thumbnail_url ? (
                        <SafeImage src={video.thumbnail_url} alt={video.title} fill className="object-cover" fallback="/defaults/album-cover.svg" />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-[var(--muted)]">
                          <PlayIcon size={28} />
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <p className="font-medium line-clamp-2">{video.title}</p>
                      <p className="text-xs text-[var(--muted)] mt-2">{video.category || "未分类"}</p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--muted)]">暂无视频</p>
            )}
          </section>
        )}

        {activeTab === "sheets" && (
          <section>
            <h2 className="text-xl font-semibold mb-4">歌谱列表</h2>
            {sheets.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sheets.map((sheet) => (
                  <Link key={sheet.id} href={`/tab/${sheet.id}`} className="card-bg rounded-2xl border border-[var(--border)] p-4 flex items-center gap-4 hover:border-[var(--brand)] transition-colors">
                    <div className="relative w-20 h-24 rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--background)] shrink-0">
                      {sheet.file_url || sheet.file_urls?.[0]?.url ? (
                        <SafeImage
                          src={sheet.file_url || sheet.file_urls?.[0]?.url || ""}
                          alt={sheet.title}
                          fill
                          className="object-cover"
                          fallback="/defaults/album-cover.svg"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <FileTextIcon size={24} className="text-[var(--muted)]" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{sheet.title}</p>
                      <p className="text-xs text-[var(--muted)] mt-1">{sheet.category}</p>
                      <p className="text-xs text-[var(--brand)] mt-3">查看歌谱</p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--muted)]">暂无歌谱</p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3">
      <p className="text-xs text-[var(--muted)]">{label}</p>
      <p className="mt-1 font-medium">{value}</p>
    </div>
  );
}
