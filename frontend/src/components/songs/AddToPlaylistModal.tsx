"use client";

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { api, Playlist, SongListItem } from '@/lib/api';
import { toast } from 'react-hot-toast';

interface AddToPlaylistModalProps {
  song: SongListItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export function AddToPlaylistModal({ song, isOpen, onClose }: AddToPlaylistModalProps) {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>("");
  const [newPlaylistTitle, setNewPlaylistTitle] = useState("");

  useEffect(() => {
    if (isOpen) {
      fetchPlaylists();
      // Reset state
      setSelectedPlaylistId("");
      setNewPlaylistTitle("");
    }
  }, [isOpen]);

  const fetchPlaylists = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ items?: Playlist[] } | Playlist[]>("/playlists/my");
      const items = Array.isArray(res) ? res : (res.items || []);
      setPlaylists(items);
    } catch (error) {
      console.error(error);
      toast.error("获取歌单失败，请先登录后再试");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!song) return;

    setLoading(true);

    if (newPlaylistTitle.trim()) {
      try {
        const created = await api.post<Playlist>("/playlists", { 
            title: newPlaylistTitle.trim(),
        });
        await api.post<{ message: string }>(`/playlists/${created.id}/songs/${song.id}`);
        toast.success("已创建歌单并添加歌曲");
        await fetchPlaylists();
        onClose();
      } catch (error) {
        console.error(error);
        toast.error(error instanceof Error ? error.message : "创建失败");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (selectedPlaylistId) {
      try {
        const res = await api.post<{ message: string }>(`/playlists/${selectedPlaylistId}/songs/${song.id}`);
        if (res.message === "已在歌单中") {
          toast("歌曲已在歌单中", { icon: "ℹ️" });
        } else {
          toast.success("已添加到歌单");
          onClose();
        }
      } catch (error) {
        console.error(error);
        toast.error(error instanceof Error ? error.message : "添加失败");
      } finally {
        setLoading(false);
      }
      return;
    }

    toast.error("请选择歌单或输入新歌单名称");
    setLoading(false);
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
        <div 
          className="bg-white dark:bg-zinc-900 w-full max-w-[500px] rounded-xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in duration-200"
          onClick={e => e.stopPropagation()}
        >
          {/* Close Button */}
          <div className="flex justify-end p-4 pb-0">
            <button 
                onClick={onClose} 
                className="p-1.5 bg-gray-100 dark:bg-white/10 rounded-full hover:bg-gray-200 dark:hover:bg-white/20 transition-colors"
            >
              <X size={16} className="text-gray-500 dark:text-gray-400" />
            </button>
          </div>

          <div className="px-8 pb-8 pt-2 space-y-6">
            {/* Song Info */}
            <div className="flex items-start gap-4">
                <label className="text-lg font-medium min-w-[60px] pt-1">歌曲：</label>
                <div className="text-lg">{song?.title}</div>
            </div>

            {/* Playlist Selection */}
            <div className="flex items-center gap-4">
                <label className="text-lg font-medium min-w-[60px]">歌单：</label>
                <div className="flex-1 relative">
                    <select
                        value={selectedPlaylistId}
                        onChange={(e) => {
                            setSelectedPlaylistId(e.target.value);
                            if (e.target.value) setNewPlaylistTitle(""); // Clear new title if selecting existing
                        }}
                        className="w-full appearance-none bg-white dark:bg-black/20 border border-gray-300 dark:border-white/10 rounded px-4 py-2.5 text-base focus:outline-none focus:border-[var(--brand)] transition-colors cursor-pointer"
                        disabled={loading}
                    >
                        <option value="">-- 选择已有歌单或新建 --</option>
                        {playlists.map(p => (
                            <option key={p.id} value={p.id}>{p.title}</option>
                        ))}
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                        <svg width="12" height="8" viewBox="0 0 12 8" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M1 1.5L6 6.5L11 1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                    </div>
                </div>
            </div>

            {/* New Playlist Input (Only show if no playlist selected) */}
            {!selectedPlaylistId && (
                <div className="flex items-center gap-4 animate-in fade-in slide-in-from-top-2 duration-200">
                    <label className="text-lg font-medium min-w-[60px]">歌单名称：</label>
                    <input
                        type="text"
                        value={newPlaylistTitle}
                        onChange={(e) => setNewPlaylistTitle(e.target.value)}
                        className="flex-1 border border-gray-300 dark:border-white/10 rounded px-4 py-2.5 text-base focus:outline-none focus:border-[var(--brand)] bg-transparent"
                        placeholder=""
                    />
                </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4">
                <button 
                    onClick={handleConfirm}
                    disabled={loading || (!selectedPlaylistId && !newPlaylistTitle.trim())}
                    className="px-8 py-2.5 bg-[#FF7A00] hover:bg-[#E66E00] text-white rounded-full text-base font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? "处理中..." : "添加到歌单"}
                </button>
                <button 
                    onClick={onClose}
                    className="px-8 py-2.5 bg-[#F5F5F5] dark:bg-white/10 hover:bg-[#E0E0E0] dark:hover:bg-white/15 text-gray-700 dark:text-gray-200 rounded-full text-base font-medium transition-colors"
                >
                    取消
                </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
