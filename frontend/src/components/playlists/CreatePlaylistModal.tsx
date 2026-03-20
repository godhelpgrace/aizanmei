"use client";

import { useState, useRef, useEffect } from "react";
import { X, Upload, Search, Check, Music } from "lucide-react";
import { api, SongListItem } from "@/lib/api";
import { toast } from "react-hot-toast";
import { SafeImage } from "@/components/ui/SafeImage";

interface CreatePlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialSelectedSongs?: SongListItem[];
}

export function CreatePlaylistModal({ isOpen, onClose, onSuccess, initialSelectedSongs = [] }: CreatePlaylistModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [isPrivate, setIsPrivate] = useState("true"); // "true" -> Private (status=null), "false" -> Public (status=pending)
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SongListItem[]>([]);
  const [selectedSongs, setSelectedSongs] = useState<SongListItem[]>(initialSelectedSongs);

  useEffect(() => {
    if (isOpen) {
      setSelectedSongs(initialSelectedSongs);
    }
  }, [isOpen, initialSelectedSongs]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      // Use search API
      const res = await api.get<{ songs: SongListItem[] }>(`/search?q=${encodeURIComponent(query)}&type=song&limit=5`);
      setSearchResults(res.songs || []);
    } catch (e) {
      console.error(e);
    } finally {
      setSearching(false);
    }
  };

  const toggleSelectSong = (song: SongListItem) => {
    if (selectedSongs.some((s) => s.id === song.id)) {
      setSelectedSongs(selectedSongs.filter((s) => s.id !== song.id));
    } else {
      setSelectedSongs([...selectedSongs, song]);
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast.error("请输入歌单标题");
      return;
    }

    setLoading(true);
    try {
      let coverUrl = null;
      if (coverFile) {
        const formData = new FormData();
        formData.append("file", coverFile);
        const uploadRes = await api.upload<{ url: string }>("/upload", formData);
        coverUrl = uploadRes.url;
      }

      const status = isPrivate === "true" ? null : "pending"; // null for private, pending for public review

      await api.post("/playlists", {
        title,
        description,
        cover_url: coverUrl,
        status, // Custom field we added to schema
        songs: selectedSongs.map((s) => s.id), // Custom field we added to schema
      });

      toast.success("歌单创建成功");
      onSuccess();
      onClose();
      // Reset form
      setTitle("");
      setDescription("");
      setCoverFile(null);
      setCoverPreview(null);
      setSelectedSongs([]);
      setSearchResults([]);
      setSearchQuery("");
    } catch (e) {
      console.error(e);
      toast.error("创建失败");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-[var(--card-bg)] w-full max-w-2xl rounded-xl shadow-2xl border border-[var(--border)] flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[var(--border)]">
          <h2 className="text-xl font-bold">创建新歌单</h2>
          <button onClick={onClose} className="p-2 hover:bg-[var(--hover-bg)] rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Title */}
          <div className="space-y-2">
            <label className="text-sm font-medium">歌单标题 *</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="给歌单起个好听的名字"
              className="w-full px-4 py-2.5 rounded-lg bg-[var(--input-bg)] border border-[var(--border)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)] transition-all"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label className="text-sm font-medium">描述</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="介绍一下这个歌单..."
              rows={3}
              className="w-full px-4 py-2.5 rounded-lg bg-[var(--input-bg)] border border-[var(--border)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)] transition-all resize-none"
            />
          </div>

          {/* Cover */}
          <div className="space-y-2">
            <label className="text-sm font-medium">歌单封面</label>
            <div className="flex items-center gap-4">
              <div 
                className="w-24 h-24 rounded-lg bg-[var(--input-bg)] border border-dashed border-[var(--border)] flex items-center justify-center cursor-pointer hover:bg-[var(--hover-bg)] overflow-hidden relative group"
                onClick={() => fileInputRef.current?.click()}
              >
                {coverPreview ? (
                  <div className="relative w-full h-full">
                    <SafeImage src={coverPreview} alt="Cover Preview" fill className="object-cover" />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Upload className="text-white" size={20} />
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-[var(--muted)]">
                    <Upload size={24} className="mx-auto mb-1" />
                    <span className="text-xs">选择文件</span>
                  </div>
                )}
              </div>
              <div className="text-xs text-[var(--muted)] flex-1">
                <p>支持 JPG, PNG, GIF 格式</p>
                <p>建议尺寸 500x500 像素</p>
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-2 px-3 py-1.5 bg-[var(--input-bg)] border border-[var(--border)] rounded hover:bg-[var(--hover-bg)] transition-colors"
                >
                    {coverFile ? "更换封面" : "选择文件"}
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          </div>

          {/* Add Songs */}
          <div className="space-y-2">
            <label className="text-sm font-medium">添加歌曲</label>
            <div className="relative">
              <Search className="absolute left-3 top-3 text-[var(--muted)]" size={18} />
              <input
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="搜索歌曲..."
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[var(--input-bg)] border border-[var(--border)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)] transition-all"
              />
            </div>
            
            {/* Search Results */}
            {searchQuery && (
                <div className="border border-[var(--border)] rounded-lg overflow-hidden mt-2 max-h-48 overflow-y-auto">
                    {searching ? (
                        <div className="p-4 text-center text-[var(--muted)] text-sm">搜索中...</div>
                    ) : searchResults.length > 0 ? (
                        <div className="divide-y divide-[var(--border)]">
                            {searchResults.map(song => {
                                const isSelected = selectedSongs.some(s => s.id === song.id);
                                return (
                                    <div key={song.id} 
                                        className="flex items-center justify-between p-3 hover:bg-[var(--hover-bg)] cursor-pointer"
                                        onClick={() => toggleSelectSong(song)}
                                    >
                                        <div className="flex items-center gap-3 overflow-hidden">
                                            <div className="w-8 h-8 bg-[var(--input-bg)] rounded flex items-center justify-center shrink-0 relative">
                                                {song.cover_url ? (
                                                    <SafeImage 
                                                        src={song.cover_url} 
                                                        alt={song.title} 
                                                        fill 
                                                        sizes="32px"
                                                        className="object-cover rounded" 
                                                    />
                                                ) : (
                                                    <Music size={14} />
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium truncate">{song.title}</p>
                                                <p className="text-xs text-[var(--muted)] truncate">{song.artist_name}</p>
                                            </div>
                                        </div>
                                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${isSelected ? "bg-[var(--brand)] border-[var(--brand)] text-white" : "border-[var(--muted)]"}`}>
                                            {isSelected && <Check size={12} />}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="p-4 text-center text-[var(--muted)] text-sm">未找到相关歌曲</div>
                    )}
                </div>
            )}

            {/* Selected Songs */}
            <div className="mt-2">
                <p className="text-sm text-[var(--muted)] mb-2">已选歌曲 ({selectedSongs.length})</p>
                <div className="flex flex-wrap gap-2">
                    {selectedSongs.map(song => (
                        <div key={song.id} className="flex items-center gap-1 bg-[var(--input-bg)] border border-[var(--border)] pl-2 pr-1 py-1 rounded-full text-xs">
                            <span className="max-w-[100px] truncate">{song.title}</span>
                            <button onClick={() => toggleSelectSong(song)} className="p-0.5 hover:bg-[var(--border)] rounded-full">
                                <X size={12} />
                            </button>
                        </div>
                    ))}
                </div>
            </div>
          </div>

          {/* Privacy */}
          <div className="space-y-2">
            <label className="text-sm font-medium">隐私设置</label>
            <select
              value={isPrivate}
              onChange={(e) => setIsPrivate(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg bg-[var(--input-bg)] border border-[var(--border)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)] transition-all appearance-none"
            >
              <option value="true">私密 (仅自己可见)</option>
              <option value="false">公开 (需管理员审核)</option>
            </select>
            <p className="text-xs text-[var(--muted)]">
                {isPrivate === "true" ? "创建后可在“我的歌单”中查看，随时可以提交审核转为公开。" : "创建后将直接提交审核，审核通过后所有人可见。"}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-[var(--border)] flex justify-end gap-3 bg-[var(--card-bg)] rounded-b-xl">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-lg hover:bg-[var(--hover-bg)] transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-8 py-2.5 rounded-lg bg-[var(--brand)] text-white hover:bg-[var(--brand)]/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {loading ? "创建中..." : "创建"}
          </button>
        </div>
      </div>
    </div>
  );
}
