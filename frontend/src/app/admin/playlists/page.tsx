"use client";

import useSWR from "swr";
import { fetcher, Playlist, api } from "@/lib/api";
import { useState } from "react";
import { Trash2 } from "lucide-react";

export default function AdminPlaylistsPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, mutate } = useSWR<{ items: Playlist[]; total: number }>(
    `/playlists?page=${page}&limit=20`,
    fetcher
  );
  const playlists = data?.items || [];

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(playlists.map(p => p.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds(prev => [...prev, id]);
    } else {
      setSelectedIds(prev => prev.filter(i => i !== id));
    }
  };

  const handleBatchDelete = async () => {
    if (!selectedIds.length) return;
    if (!confirm(`确认删除选中的 ${selectedIds.length} 个歌单？`)) return;
    
    try {
      await api.admin.batchDeletePlaylists(selectedIds);
      setSelectedIds([]);
      mutate();
    } catch (e) {
      alert("批量删除失败: " + (e as Error).message);
    }
  };

  const deletePlaylist = async (id: string) => {
    if (!confirm("确认删除该歌单？")) return;
    try {
      await api.delete(`/admin/playlists/${id}`);
      mutate();
    } catch (e) {
      alert("删除失败: " + (e as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold">歌单管理</h1>
          {selectedIds.length > 0 && (
            <button 
              onClick={handleBatchDelete}
              className="flex items-center gap-2 px-3 py-1.5 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20 transition text-sm"
            >
              <Trash2 size={14} />
              批量删除 ({selectedIds.length})
            </button>
          )}
        </div>
        <span className="text-sm text-[var(--muted)]">共 {data?.total ?? 0} 个</span>
      </div>

      <div className="glass-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--border)] text-[var(--muted)]">
            <tr>
              <th className="w-10 p-3 text-center">
                <input 
                  type="checkbox"
                  className="rounded border-[var(--border)] bg-[var(--background)]"
                  checked={playlists.length > 0 && selectedIds.length === playlists.length}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                />
              </th>
              <th className="text-left p-3">歌单名</th>
              <th className="text-left p-3 hidden md:table-cell">描述</th>
              <th className="text-left p-3 hidden md:table-cell">公开</th>
              <th className="text-right p-3">操作</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i} className="border-b border-[var(--border)] animate-pulse">
                  <td className="p-3"><div className="w-4 h-4 bg-[var(--card-bg)] rounded" /></td>
                  <td className="p-3"><div className="h-4 bg-[var(--card-bg)] rounded w-40" /></td>
                  <td className="p-3 hidden md:table-cell"><div className="h-4 bg-[var(--card-bg)] rounded w-24" /></td>
                  <td className="p-3 hidden md:table-cell"><div className="h-4 bg-[var(--card-bg)] rounded w-12" /></td>
                  <td className="p-3" />
                </tr>
              ))
            ) : playlists.map((pl) => (
              <tr key={pl.id} className="border-b border-[var(--border)] hover:bg-[var(--card-bg)]/50 transition">
                <td className="p-3 text-center">
                  <input 
                    type="checkbox"
                    className="rounded border-[var(--border)] bg-[var(--background)]"
                    checked={selectedIds.includes(pl.id)}
                    onChange={(e) => handleSelectOne(pl.id, e.target.checked)}
                  />
                </td>
                <td className="p-3 font-medium">{pl.title}</td>
                <td className="p-3 hidden md:table-cell text-[var(--muted)]">{pl.description?.slice(0, 20) || "—"}</td>
                <td className="p-3 hidden md:table-cell">
                  <span className={`px-2 py-0.5 rounded text-xs ${pl.is_official ? "badge-complete" : "badge-partial"}`}>
                    {pl.is_official ? "官方" : "用户"}
                  </span>
                </td>
                <td className="p-3 text-right">
                  <button onClick={() => deletePlaylist(pl.id)} className="p-1.5 rounded text-red-500 hover:bg-red-500/10 transition">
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
        <button disabled={playlists.length < 20} onClick={() => setPage(p => p + 1)} className="btn-ghost px-3 py-1 text-sm disabled:opacity-40">下一页</button>
      </div>
    </div>
  );
}
