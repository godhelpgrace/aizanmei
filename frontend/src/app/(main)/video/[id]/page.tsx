"use client";

import useSWR from "swr";
import { fetcher, Video } from "@/lib/api";

export default function VideoDetailPage({ params }: { params: { id: string } }) {
  const { data: video, isLoading } = useSWR<Video>(`/videos/${params.id}`, fetcher);

  if (isLoading) return <div className="animate-pulse h-96 bg-[var(--card-bg)] rounded-xl" />;
  if (!video) return <div className="text-center py-20 text-[var(--muted)]">视频不存在</div>;

  const sourceUrl = video.video_url || video.embed_url || "";
  const isYoutube = sourceUrl.includes("youtube.com") || sourceUrl.includes("youtu.be");
  const getYoutubeId = (url: string) => {
    const m = url.match(/(?:v=|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  };
  const ytId = isYoutube ? getYoutubeId(sourceUrl) : null;

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      {/* Video */}
      <div className="aspect-video bg-black rounded-2xl overflow-hidden">
        {ytId ? (
          <iframe
            src={`https://www.youtube.com/embed/${ytId}?autoplay=0`}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : sourceUrl ? (
          <video
            src={sourceUrl}
            controls
            className="w-full h-full"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[var(--muted)]">暂无视频源</div>
        )}
      </div>

      {/* Info */}
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">{video.title}</h1>
        {video.view_count != null && (
          <p className="text-sm text-[var(--muted)]">{video.view_count.toLocaleString()} 次播放</p>
        )}
        {video.description && (
          <p className="text-[var(--muted)] mt-4 whitespace-pre-wrap">{video.description}</p>
        )}
      </div>
    </div>
  );
}
