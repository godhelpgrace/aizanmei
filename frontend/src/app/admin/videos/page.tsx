"use client";

import useSWR from "swr";
import { fetcher, Video, api } from "@/lib/api";
import { useState } from "react";
import { Trash2 } from "lucide-react";

export default function AdminVideosPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, mutate } = useSWR<{ items: Video[]; total: number }>(
    `/videos?page=${page}&limit=20`,
    fetcher
  );
  const videos = data?.items || [];

  const deleteVideo = async (id: string) => {
    if (!confirm("确认删除该视频？")) return;
    try {
      await api.delete(`/admin/videos/${id}`); // Assuming admin endpoint is preferred
      mutate();
    } catch (e) {
      alert("删除失败: " + (e as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">视频管理</h1>
        <span className="text-sm text-[var(--muted)]">共 {data?.total ?? 0} 个</span>
      </div>

      <div className="glass-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--border)] text-[var(--muted)]">
            <tr>
              <th className="text-left p-3">标题</th>
              <th className="text-left p-3 hidden md:table-cell">关联歌曲</th>
              <th className="text-left p-3 hidden md:table-cell">播放量</th>
              <th className="text-right p-3">操作</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i} className="border-b border-[var(--border)] animate-pulse">
                  <td className="p-3"><div className="h-4 bg-[var(--card-bg)] rounded w-48" /></td>
                  <td className="p-3 hidden md:table-cell"><div className="h-4 bg-[var(--card-bg)] rounded w-32" /></td>
                  <td className="p-3 hidden md:table-cell"><div className="h-4 bg-[var(--card-bg)] rounded w-16" /></td>
                  <td className="p-3" />
                </tr>
              ))
            ) : videos.map((video) => (
              <tr key={video.id} className="border-b border-[var(--border)] hover:bg-[var(--card-bg)]/50 transition">
                <td className="p-3 font-medium">{video.title}</td>
                <td className="p-3 hidden md:table-cell text-[var(--muted)]">{video.song?.id || "—"}</td>
                <td className="p-3 hidden md:table-cell text-[var(--muted)]">{(video.view_count ?? 0).toLocaleString()}</td>
                <td className="p-3 text-right">
                  <button onClick={() => deleteVideo(video.id)} className="p-1.5 rounded text-red-500 hover:bg-red-500/10 transition">
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-center gap-2">
        <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn-ghost px-3 py-1 text-sm disabled:opacity-40">上一页</button>
        <span className="text-sm self-center">第 {page} 页</span>
        <button disabled={videos.length < 20} onClick={() => setPage(p => p + 1)} className="btn-ghost px-3 py-1 text-sm disabled:opacity-40">下一页</button>
      </div>
    </div>
  );
}
