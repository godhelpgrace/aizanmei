"use client";

import useSWR from "swr";
import { fetcher, api } from "@/lib/api";
import { useState } from "react";
import { Trash2, Search, Edit, Loader2, Mic2 } from "lucide-react";
import { SafeImage } from "@/components/ui/SafeImage";

interface Artist {
  id: string;
  name: string;
  region?: string;
  gender?: string;
  bio?: string;
  avatar_url?: string;
  song_count?: number;
  recommend_weight?: number;
  created_at: string;
}

export default function AdminArtistsPage() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading, mutate: refresh } = useSWR<{ items: Artist[]; total: number }>(
    `/admin/artists?q=${q}&page=${page}&limit=20`,
    fetcher
  );
  const artists = data?.items || [];
  
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editingArtist, setEditingArtist] = useState<Artist | null>(null);

  // Batch Selection
  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const toggleAll = () => {
    if (selectedIds.size === artists.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(artists.map(s => s.id)));
  };

  const batchDelete = async () => {
    if (!selectedIds.size) return;
    if (!confirm(`确认删除选中的 ${selectedIds.size} 位歌手？关联的专辑和歌曲也会被删除！`)) return;
    try {
      await api.delete("/admin/artists/batch", { artist_ids: Array.from(selectedIds) });
      setSelectedIds(new Set());
      refresh();
    } catch (e) {
      alert("删除失败: " + (e as Error).message);
    }
  };

  const deleteArtist = async (id: string) => {
    if (!confirm("确认删除该歌手？关联的专辑和歌曲也会被删除！")) return;
    try {
      await api.delete(`/admin/artists/${id}`);
      refresh();
    } catch (e) {
      alert("删除失败: " + (e as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Mic2 className="text-[var(--brand)]" />
          歌手管理
        </h1>
        {selectedIds.size > 0 && (
          <button onClick={batchDelete} className="bg-red-500 text-white hover:bg-red-600 transition px-3 py-1.5 rounded text-sm flex items-center gap-2">
            <Trash2 size={16} /> 批量删除 ({selectedIds.size})
          </button>
        )}
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="搜索歌手…"
            className="w-full pl-9 pr-3 py-2 text-sm bg-[var(--card-bg)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 ring-[var(--brand)]"
          />
        </div>
        <span className="text-sm text-[var(--muted)] self-center">共 {data?.total ?? 0} 位</span>
      </div>

      <div className="glass-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--border)] text-[var(--muted)]">
            <tr>
              <th className="w-10 p-3">
                <input type="checkbox" checked={selectedIds.size === artists.length && artists.length > 0} onChange={toggleAll} />
              </th>
              <th className="text-left p-3">姓名</th>
              <th className="text-left p-3 hidden md:table-cell">地区</th>
              <th className="text-left p-3 hidden md:table-cell">性别</th>
              <th className="text-left p-3">权重</th>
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
                  <td className="p-3 hidden md:table-cell"><div className="h-4 bg-[var(--card-bg)] rounded w-24" /></td>
                  <td className="p-3"><div className="h-4 bg-[var(--card-bg)] rounded w-16" /></td>
                  <td className="p-3" />
                </tr>
              ))
            ) : artists.map((artist) => (
              <tr key={artist.id} className="border-b border-[var(--border)] hover:bg-[var(--card-bg)]/50 transition">
                <td className="p-3">
                    <input type="checkbox" checked={selectedIds.has(artist.id)} onChange={() => toggleSelect(artist.id)} />
                </td>
                <td className="p-3 font-medium flex items-center gap-2">
                    {artist.avatar_url && (
                        <SafeImage src={artist.avatar_url} className="w-6 h-6 rounded-full object-cover" alt={artist.name} width={24} height={24} />
                    )}
                    {artist.name}
                </td>
                <td className="p-3 hidden md:table-cell text-[var(--muted)]">{artist.region || "—"}</td>
                <td className="p-3 hidden md:table-cell text-[var(--muted)]">{artist.gender || "—"}</td>
                <td className="p-3">{artist.recommend_weight}</td>
                <td className="p-3 text-right flex items-center justify-end gap-2">
                  <button 
                    onClick={() => setEditingArtist(artist)} 
                    className="p-1.5 rounded text-[var(--brand)] hover:bg-[var(--brand)]/10 transition" 
                    title="编辑"
                  >
                    <Edit size={14} />
                  </button>
                  <button onClick={() => deleteArtist(artist.id)} className="p-1.5 rounded text-red-500 hover:bg-red-500/10 transition" title="删除">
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
        <button disabled={artists.length < 20} onClick={() => setPage(p => p + 1)} className="btn-ghost px-3 py-1 text-sm disabled:opacity-40">下一页</button>
      </div>

      {/* Edit Modal */}
      {editingArtist && (
        <ArtistEditModal artist={editingArtist} onClose={() => setEditingArtist(null)} onUpdate={refresh} />
      )}
    </div>
  );
}

function ArtistEditModal({ artist, onClose, onUpdate }: { artist: Artist; onClose: () => void; onUpdate: () => void }) {
    const [name, setName] = useState(artist.name);
    const [region, setRegion] = useState(artist.region || "");
    const [gender, setGender] = useState(artist.gender || "");
    const [weight, setWeight] = useState(artist.recommend_weight || 0);
    const [bio, setBio] = useState(artist.bio || "");
    const [saving, setSaving] = useState(false);

    const handleSave = async () => {
        setSaving(true);
        try {
            await api.patch(`/admin/artists/${artist.id}`, {
                name, region, gender, bio, recommend_weight: weight
            });
            onUpdate();
            onClose();
        } catch (e) {
            alert("更新失败: " + (e as Error).message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-[var(--card-bg)] rounded-xl w-full max-w-md p-6 space-y-4 shadow-xl border border-[var(--border)]">
                <h2 className="text-lg font-bold">编辑歌手</h2>
                
                <div className="space-y-3">
                    <div>
                        <label className="text-xs text-[var(--muted)]">姓名</label>
                        <input value={name} onChange={e => setName(e.target.value)} className="w-full p-2 rounded bg-[var(--background)] border border-[var(--border)] text-sm" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-xs text-[var(--muted)]">地区</label>
                            <input value={region} onChange={e => setRegion(e.target.value)} className="w-full p-2 rounded bg-[var(--background)] border border-[var(--border)] text-sm" placeholder="内地/欧美/..." />
                        </div>
                        <div>
                            <label className="text-xs text-[var(--muted)]">性别/类型</label>
                            <input value={gender} onChange={e => setGender(e.target.value)} className="w-full p-2 rounded bg-[var(--background)] border border-[var(--border)] text-sm" placeholder="男/女/乐队" />
                        </div>
                    </div>
                    <div>
                        <label className="text-xs text-[var(--muted)]">推荐权重 (越大越靠前)</label>
                        <input type="number" value={weight} onChange={e => setWeight(parseInt(e.target.value) || 0)} className="w-full p-2 rounded bg-[var(--background)] border border-[var(--border)] text-sm" />
                    </div>
                    <div>
                        <label className="text-xs text-[var(--muted)]">简介</label>
                        <textarea value={bio} onChange={e => setBio(e.target.value)} rows={3} className="w-full p-2 rounded bg-[var(--background)] border border-[var(--border)] text-sm" />
                    </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                    <button onClick={onClose} className="btn-ghost px-4 py-2 text-sm rounded-lg">取消</button>
                    <button onClick={handleSave} disabled={saving} className="btn-brand px-4 py-2 text-sm rounded-lg flex items-center gap-2">
                        {saving && <Loader2 size={14} className="animate-spin" />}
                        保存
                    </button>
                </div>
            </div>
        </div>
    );
}
