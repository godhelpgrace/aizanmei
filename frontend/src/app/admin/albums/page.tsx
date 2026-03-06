"use client";

import useSWR from "swr";
import { fetcher, Album, api } from "@/lib/api";
import { useState } from "react";
import { Trash2, Edit, X } from "lucide-react";
import { SafeImage } from "@/components/ui/SafeImage";

export default function AdminAlbumsPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, mutate } = useSWR<{ items: Album[]; total: number }>(
    `/albums?page=${page}&limit=20`,
    fetcher
  );
  const albums = data?.items || [];

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(albums.map(a => a.id));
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

  const deleteAlbum = async (id: string) => {
    if (!confirm("确认删除该专辑？这将同时删除该专辑下的所有歌曲、歌谱和歌词文件！")) return;
    try {
      await api.delete(`/admin/albums/${id}`);
      mutate();
    } catch (e) {
      alert("删除失败: " + (e as Error).message);
    }
  };

  const updateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAlbum) return;
    try {
        await api.patch(`/admin/albums/${editingAlbum.id}`, {
            title: editingAlbum.title,
            description: editingAlbum.description,
            is_ep: editingAlbum.is_ep
        });
        await mutate();
        setEditingAlbum(null);
    } catch (err) {
        alert("更新失败: " + (err as Error).message);
    }
  };

  const handleBatchDelete = async () => {
    if (!confirm(`确认删除选中的 ${selectedIds.length} 张专辑？`)) return;
    try {
      await api.admin.batchDeleteAlbums(selectedIds);
      setSelectedIds([]);
      mutate();
    } catch (e) {
      alert("批量删除失败: " + (e as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold">专辑管理</h1>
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
        <span className="text-sm text-[var(--muted)]">共 {data?.total ?? 0} 张</span>
      </div>

      <div className="glass-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--border)] text-[var(--muted)]">
            <tr>
              <th className="w-10 p-3 text-center">
                <input 
                  type="checkbox"
                  className="rounded border-[var(--border)] bg-[var(--background)]"
                  checked={albums.length > 0 && selectedIds.length === albums.length}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                />
              </th>
              <th className="text-left p-3">封面</th>
              <th className="text-left p-3">专辑名</th>
              <th className="text-left p-3 hidden md:table-cell">歌手</th>
              <th className="text-left p-3 hidden md:table-cell">年份</th>
              <th className="text-right p-3">操作</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i} className="border-b border-[var(--border)] animate-pulse">
                  <td className="p-3"><div className="w-4 h-4 bg-[var(--card-bg)] rounded" /></td>
                  <td className="p-3"><div className="w-10 h-10 bg-[var(--card-bg)] rounded" /></td>
                  <td className="p-3"><div className="h-4 bg-[var(--card-bg)] rounded w-32" /></td>
                  <td className="p-3 hidden md:table-cell"><div className="h-4 bg-[var(--card-bg)] rounded w-24" /></td>
                  <td className="p-3 hidden md:table-cell"><div className="h-4 bg-[var(--card-bg)] rounded w-12" /></td>
                  <td className="p-3" />
                </tr>
              ))
            ) : albums.map((album) => (
              <tr key={album.id} className="border-b border-[var(--border)] hover:bg-[var(--card-bg)]/50 transition">
                <td className="p-3 text-center">
                  <input 
                    type="checkbox"
                    className="rounded border-[var(--border)] bg-[var(--background)]"
                    checked={selectedIds.includes(album.id)}
                    onChange={(e) => handleSelectOne(album.id, e.target.checked)}
                  />
                </td>
                <td className="p-3">
                  <SafeImage
                    src={album.cover_url || "/defaults/album-cover.svg"}
                    alt={album.title}
                    width={40} height={40}
                    className="w-10 h-10 rounded object-cover"
                    fallback="/defaults/album-cover.svg"
                  />
                </td>
                <td className="p-3 font-medium">{album.title}</td>
                <td className="p-3 hidden md:table-cell text-[var(--muted)]">{album.artist?.name || "—"}</td>
                <td className="p-3 hidden md:table-cell text-[var(--muted)]">{album.release_year || "—"}</td>
                <td className="p-3 text-right">
                  <div className="flex justify-end gap-2">
                    <button onClick={() => setEditingAlbum(album)} className="p-1.5 rounded text-[var(--brand)] hover:bg-[var(--brand)]/10 transition">
                      <Edit size={14} />
                    </button>
                    <button onClick={() => deleteAlbum(album.id)} className="p-1.5 rounded text-red-500 hover:bg-red-500/10 transition">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-center gap-2">
        <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 rounded border border-[var(--border)] disabled:opacity-50">
          上一页
        </button>
        <span className="px-3 py-1 text-[var(--muted)]">第 {page} 页</span>
        <button onClick={() => setPage(p => p + 1)} disabled={albums.length < 20} className="px-3 py-1 rounded border border-[var(--border)] disabled:opacity-50">
          下一页
        </button>
      </div>

      {editingAlbum && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4">
            <div className="bg-[var(--card-bg)] p-6 rounded-xl w-full max-w-md space-y-4 border border-[var(--border)] shadow-2xl animate-in fade-in zoom-in-95 duration-200">
                <div className="flex justify-between items-center">
                    <h2 className="text-xl font-bold">编辑专辑</h2>
                    <button onClick={() => setEditingAlbum(null)} className="text-[var(--muted)] hover:text-[var(--foreground)]">
                        <X size={20} />
                    </button>
                </div>
                
                <form onSubmit={updateAlbum} className="space-y-4">
                    <div>
                        <label className="block text-sm text-[var(--muted)] mb-1">专辑名称</label>
                        <input 
                            value={editingAlbum.title}
                            onChange={e => setEditingAlbum({...editingAlbum, title: e.target.value})}
                            className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] focus:border-[var(--brand)] outline-none transition"
                            required
                        />
                    </div>
                    
                    <div>
                        <label className="block text-sm text-[var(--muted)] mb-1">简介</label>
                        <textarea 
                            value={editingAlbum.description || ""}
                            onChange={e => setEditingAlbum({...editingAlbum, description: e.target.value})}
                            className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] focus:border-[var(--brand)] outline-none transition min-h-[100px]"
                            rows={3}
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <input 
                            type="checkbox"
                            id="is_ep"
                            checked={editingAlbum.is_ep || false}
                            onChange={e => setEditingAlbum({...editingAlbum, is_ep: e.target.checked})}
                            className="rounded border-[var(--border)] bg-[var(--background)] text-[var(--brand)] focus:ring-[var(--brand)]"
                        />
                        <label htmlFor="is_ep" className="text-sm">这是 EP (迷你专辑)</label>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                        <button type="button" onClick={() => setEditingAlbum(null)} className="px-4 py-2 rounded-lg hover:bg-[var(--hover-bg)] transition text-sm">取消</button>
                        <button type="submit" className="px-4 py-2 rounded-lg bg-[var(--brand)] text-white hover:bg-[var(--brand)]/90 transition text-sm font-medium">保存更改</button>
                    </div>
                </form>
            </div>
        </div>
      )}
    </div>
  );
}
