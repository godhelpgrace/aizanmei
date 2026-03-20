"use client";

import useSWR from "swr";
import { fetcher, Video } from "@/lib/api";
import { SafeImage } from "@/components/ui/SafeImage";
import Link from "next/link";
import { Play, UploadIcon } from "lucide-react";

function VideoCard({ video }: { video: Video }) {
  return (
    <Link href={`/video/${video.id}`} className="group block space-y-2">
      <div className="relative aspect-video bg-[var(--card-bg)] rounded-xl overflow-hidden">
        <SafeImage
          src={video.thumbnail_url || "/defaults/album-cover.svg"}
          alt={video.title}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-300"
          fallback="/defaults/album-cover.svg"
        />
        <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition">
          <div className="w-12 h-12 rounded-full bg-[var(--brand)] flex items-center justify-center">
            <Play size={20} fill="white" className="text-white ml-1" />
          </div>
        </div>
      </div>
      <p className="text-sm font-medium line-clamp-2">{video.title}</p>
      {video.view_count != null && (
        <p className="text-xs text-[var(--muted)]">{video.view_count.toLocaleString()} 次播放</p>
      )}
    </Link>
  );
}

export default function VideoListPage() {
  const { data, isLoading } = useSWR<{ items: Video[] }>("/videos?limit=40", fetcher);
  const videos = data?.items || [];
  const grouped = videos.reduce<Record<string, Video[]>>((acc, item) => {
    const key = item.category || "推荐";
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});
  const categories = Object.keys(grouped);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">视频</h1>
        <Link href="/upload" className="btn-ghost text-sm flex items-center gap-1.5 border border-[var(--border)]">
          <UploadIcon size={16} />
          上传视频
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-pulse">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="aspect-video bg-[var(--card-bg)] rounded-xl" />
              <div className="h-3 w-3/4 bg-[var(--card-bg)] rounded" />
            </div>
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="text-center py-20 text-[var(--muted)]">暂无视频</div>
      ) : (
        <div className="space-y-8">
          {categories.map((category) => (
            <section key={category} className="space-y-3">
              <h2 className="text-lg font-semibold">{category}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {grouped[category].map((v) => <VideoCard key={v.id} video={v} />)}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
