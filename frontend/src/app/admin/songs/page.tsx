"use client";

import useSWR from "swr";
import { fetcher, SongListItem, api, Song } from "@/lib/api";
import { useState } from "react";
import { Trash2, Search, Edit, FileText, Music, X, Loader2 } from "lucide-react";

const LANGUAGES = ["", "国语", "粤语", "英语", "闽南语", "韩语", "日语"];
const STYLES = ["赞美", "敬拜", "祷告", "复兴", "圣诞", "福音", "安静", "宣告"];
const RHYTHMS = ["抒情", "中板", "快板", "摇滚", "民谣", "进行曲"];

export default function AdminSongsPage() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading, mutate: refresh } = useSWR<{ items: SongListItem[]; total: number }>(
    `/songs?q=${q}&page=${page}&limit=20`,
    fetcher
  );
  const songs = data?.items || [];
  
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [detailsSong, setDetailsSong] = useState<Song | null>(null);
  const [loadingDetailsId, setLoadingDetailsId] = useState<string | null>(null);

  // Batch Selection
  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const toggleAll = () => {
    if (selectedIds.size === songs.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(songs.map(s => s.id)));
  };

  const batchDelete = async () => {
    if (!selectedIds.size) return;
    if (!confirm(`确认删除选中的 ${selectedIds.size} 首歌曲？关联的歌谱也会被删除！`)) return;
    try {
      await api.admin.batchDeleteSongs(Array.from(selectedIds));
      setSelectedIds(new Set());
      refresh();
    } catch (e) {
      alert("删除失败: " + (e as Error).message);
    }
  };

  const deleteSong = async (id: string) => {
    if (!confirm("确认删除该歌曲？关联的歌谱也会被删除！")) return;
    try {
      await api.delete(`/admin/songs/${id}`);
      refresh();
    } catch (e) {
      alert("删除失败: " + (e as Error).message);
    }
  };

  const openDetails = async (id: string) => {
    setLoadingDetailsId(id);
    try {
      const details = await api.admin.getSongDetails(id);
      setDetailsSong(details);
    } catch {
      alert("获取详情失败");
    } finally {
      setLoadingDetailsId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">歌曲管理</h1>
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
            placeholder="搜索歌曲…"
            className="w-full pl-9 pr-3 py-2 text-sm bg-[var(--card-bg)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 ring-[var(--brand)]"
          />
        </div>
        <span className="text-sm text-[var(--muted)] self-center">共 {data?.total ?? 0} 首</span>
      </div>

      <div className="glass-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--border)] text-[var(--muted)]">
            <tr>
              <th className="w-10 p-3">
                <input type="checkbox" checked={selectedIds.size === songs.length && songs.length > 0} onChange={toggleAll} />
              </th>
              <th className="text-left p-3">标题</th>
              <th className="text-left p-3 hidden md:table-cell">歌手</th>
              <th className="text-left p-3 hidden md:table-cell">专辑</th>
              <th className="text-left p-3">资源</th>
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
            ) : songs.map((song) => (
              <tr key={song.id} className="border-b border-[var(--border)] hover:bg-[var(--card-bg)]/50 transition">
                <td className="p-3">
                    <input type="checkbox" checked={selectedIds.has(song.id)} onChange={() => toggleSelect(song.id)} />
                </td>
                <td className="p-3 font-medium">{song.title}</td>
                <td className="p-3 hidden md:table-cell text-[var(--muted)]">{song.artist?.name || song.artist_name || "—"}</td>
                <td className="p-3 hidden md:table-cell text-[var(--muted)]">{song.album?.title || song.album_title || "—"}</td>
                <td className="p-3">
                  <div className="flex gap-1 flex-wrap">
                    {song.has_audio && <span className="badge-complete px-1.5 py-0.5 rounded text-xs">音频</span>}
                    {song.has_sheet && <span className="badge-basic px-1.5 py-0.5 rounded text-xs">谱</span>}
                    {(song.has_lrc || song.has_lyrics_text) && <span className="badge-complete px-1.5 py-0.5 rounded text-xs">词</span>}
                  </div>
                </td>
                <td className="p-3 text-right flex items-center justify-end gap-2">
                  <button 
                    onClick={() => openDetails(song.id)} 
                    disabled={loadingDetailsId === song.id}
                    className="p-1.5 rounded text-[var(--brand)] hover:bg-[var(--brand)]/10 transition disabled:opacity-50" 
                    title="详情/关联"
                  >
                    {loadingDetailsId === song.id ? <Loader2 size={14} className="animate-spin" /> : <Edit size={14} />}
                  </button>
                  <button onClick={() => deleteSong(song.id)} className="p-1.5 rounded text-red-500 hover:bg-red-500/10 transition" title="删除">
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
        <button disabled={songs.length < 20} onClick={() => setPage(p => p + 1)} className="btn-ghost px-3 py-1 text-sm disabled:opacity-40">下一页</button>
      </div>

      {/* Details Modal */}
      {detailsSong && (
        <SongDetailsModal song={detailsSong} onClose={() => setDetailsSong(null)} onUpdate={() => { openDetails(detailsSong.id); refresh(); }} />
      )}
    </div>
  );
}

// Sub-component for Details Modal
function SongDetailsModal({ song, onClose, onUpdate }: { song: Song; onClose: () => void; onUpdate: () => void }) {
    const [lrc, setLrc] = useState(song.lyrics_lrc || "");
    const [txt, setTxt] = useState(song.lyrics_text || "");
    const [savingLyrics, setSavingLyrics] = useState(false);
    const [savingMeta, setSavingMeta] = useState(false);
    const [language, setLanguage] = useState(song.language || "");
    const [style, setStyle] = useState((song.tags || []).find((tag) => STYLES.includes(tag)) || "");
    const [rhythm, setRhythm] = useState((song.tags || []).find((tag) => RHYTHMS.includes(tag)) || "");
    const [otherTags, setOtherTags] = useState((song.tags || []).filter((tag) => !STYLES.includes(tag) && !RHYTHMS.includes(tag)).join("、"));
    const [sheetId, setSheetId] = useState("");
    const [associating, setAssociating] = useState(false);

    const saveLyrics = async () => {
        setSavingLyrics(true);
        try {
            await api.admin.updateLyrics(song.id, lrc, txt);
            onUpdate();
            alert("歌词已更新");
        } catch {
            alert("更新失败");
        } finally {
            setSavingLyrics(false);
        }
    };

    const saveMeta = async () => {
        setSavingMeta(true);
        try {
            const mergedTags = [
                style,
                rhythm,
                ...otherTags
                    .split(/[、,，\s]+/)
                    .map((tag) => tag.trim())
                    .filter(Boolean),
            ];
            await api.admin.updateSongMeta(song.id, {
                language: language || undefined,
                tags: Array.from(new Set(mergedTags)),
            });
            onUpdate();
            alert("分类已更新");
        } catch (e) {
            alert("分类保存失败: " + (e as Error).message);
        } finally {
            setSavingMeta(false);
        }
    };

    const [searchResults, setSearchResults] = useState<{ id: string; title: string; category: string }[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const searchSheets = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      // Use api.get with query parameters
      const res = await api.get<{ items: { id: string; title: string; category: string }[] }>(`/sheets?q=${encodeURIComponent(query)}&limit=10`);
      setSearchResults(res.items);
    } catch {
      // ignore
    } finally {
      setIsSearching(false);
    }
  };

  const associateSheet = async (id: string) => {
    if (!id) return;
    // Prevent duplicate association
    if (song.sheets?.some(s => s.id === id)) {
      alert("关联的歌谱不能重复");
      return;
    }

    setAssociating(true);
    try {
      await api.admin.associateSheet(id, song.id);
      setSheetId("");
      setSearchResults([]);
      onUpdate();
    } catch (e) {
      alert("关联失败: " + (e as Error).message);
    } finally {
      setAssociating(false);
    }
  };

  const deleteSheet = async (id: string) => {
        if(!confirm("确定解除此歌谱的关联？注意：这将同时删除该歌谱及其文件！")) return;
        try {
            await api.admin.batchDeleteSheets([id]);
            onUpdate();
        } catch (e) {
            alert("删除失败: " + (e as Error).message);
        }
    }

    return (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
            <div className="w-full max-w-2xl bg-[var(--card-bg)] border border-[var(--border)] rounded-xl shadow-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                <div className="p-5 border-b border-[var(--border)] flex justify-between items-center sticky top-0 bg-[var(--card-bg)] z-10">
                    <h3 className="text-lg font-bold">歌曲详情: {song.title}</h3>
                    <button onClick={onClose}><X size={20} /></button>
                </div>
                
                <div className="p-5 space-y-6">
                    {/* Basic Info */}
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div><span className="text-[var(--muted)]">歌手:</span> {song.artist?.name || "—"}</div>
                        <div><span className="text-[var(--muted)]">专辑:</span> {song.album?.title || "—"}</div>
                        <div><span className="text-[var(--muted)]">ID:</span> <code className="text-xs bg-[var(--input-bg)] px-1 rounded">{song.id}</code></div>
                    </div>

                    <div className="space-y-3">
                        <h4 className="font-semibold">歌曲分类</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <label className="text-xs text-[var(--muted)]">语种</label>
                                <select
                                    value={language}
                                    onChange={(e) => setLanguage(e.target.value)}
                                    className="w-full h-10 px-3 rounded border border-[var(--border)] bg-[var(--input-bg)]"
                                >
                                    {LANGUAGES.map((item) => (
                                        <option key={item || "empty"} value={item}>
                                            {item || "未设置"}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs text-[var(--muted)]">风格</label>
                                <select
                                    value={style}
                                    onChange={(e) => setStyle(e.target.value)}
                                    className="w-full h-10 px-3 rounded border border-[var(--border)] bg-[var(--input-bg)]"
                                >
                                    <option value="">未设置</option>
                                    {STYLES.map((item) => (
                                        <option key={item} value={item}>{item}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs text-[var(--muted)]">节奏</label>
                                <select
                                    value={rhythm}
                                    onChange={(e) => setRhythm(e.target.value)}
                                    className="w-full h-10 px-3 rounded border border-[var(--border)] bg-[var(--input-bg)]"
                                >
                                    <option value="">未设置</option>
                                    {RHYTHMS.map((item) => (
                                        <option key={item} value={item}>{item}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs text-[var(--muted)]">其它标签</label>
                            <input
                                value={otherTags}
                                onChange={(e) => setOtherTags(e.target.value)}
                                placeholder="多个标签用 顿号 / 逗号 / 空格 分隔"
                                className="w-full h-10 px-3 rounded border border-[var(--border)] bg-[var(--input-bg)]"
                            />
                        </div>
                        <button onClick={saveMeta} disabled={savingMeta} className="btn-brand text-xs px-3 py-1.5">
                            {savingMeta ? "保存中..." : "保存分类"}
                        </button>
                    </div>

                    <div className="space-y-3">
                        <h4 className="font-semibold flex items-center gap-2"><FileText size={16} /> 歌词管理</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <label className="text-xs text-[var(--muted)]">LRC 歌词</label>
                                </div>
                                <textarea 
                                    value={lrc || ""} 
                                    onChange={e => setLrc(e.target.value)}
                                    className="w-full h-32 p-2 text-xs font-mono bg-[var(--input-bg)] border border-[var(--border)] rounded"
                                    placeholder="[00:00.00] ..."
                                />
                            </div>
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <label className="text-xs text-[var(--muted)]">纯文本歌词</label>
                                </div>
                                <textarea 
                                    value={txt || ""} 
                                    onChange={e => setTxt(e.target.value)}
                                    className="w-full h-32 p-2 text-xs bg-[var(--input-bg)] border border-[var(--border)] rounded"
                                    placeholder="歌词文本..."
                                />
                            </div>
                        </div>
                        <button onClick={saveLyrics} disabled={savingLyrics} className="btn-brand text-xs px-3 py-1.5">
                            {savingLyrics ? "保存中..." : "保存歌词"}
                        </button>
                    </div>

                    {/* Sheets */}
                    <div className="space-y-3">
                        <h4 className="font-semibold flex items-center gap-2"><Music size={16} /> 关联歌谱</h4>
                        
                        {/* List */}
                        <div className="space-y-2">
                            {song.sheets && song.sheets.length > 0 ? (
                                song.sheets.map(sheet => (
                                    <div key={sheet.id} className="flex items-center justify-between p-2 rounded bg-[var(--input-bg)] border border-[var(--border)]">
                                        <div className="flex items-center gap-2 overflow-hidden">
                                            <FileText size={14} className="text-[var(--muted)]" />
                                            <span className="text-sm truncate">{sheet.title}</span>
                                            <span className="text-xs text-[var(--muted)]">({sheet.category})</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <a href={sheet.file_url || sheet.file_urls?.[0]?.url} target="_blank" className="text-blue-500 hover:underline text-xs">查看</a>
                                            <button onClick={() => deleteSheet(sheet.id)} className="text-red-500 hover:text-red-600">
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <p className="text-sm text-[var(--muted)]">暂无关联歌谱</p>
                            )}
                        </div>

                        {/* Add */}
                        <div className="relative pt-2">
                            <div className="flex gap-2 items-center">
                                <Search size={16} className="absolute left-3 top-1/2 mt-1 -translate-y-1/2 text-[var(--muted)]" />
                                <input 
                                    value={sheetId}
                                    onChange={e => {
                                        setSheetId(e.target.value);
                                        searchSheets(e.target.value);
                                    }}
                                    placeholder="使用歌谱名称来搜索，关联"
                                    className="w-full pl-9 pr-3 py-2 text-sm rounded border border-[var(--border)] bg-[var(--input-bg)] focus:outline-none focus:ring-2 ring-[var(--brand)]"
                                />
                            </div>
                            
                            {/* Search Results Dropdown */}
                            {sheetId && searchResults.length > 0 && (
                                <div className="absolute left-0 right-0 bottom-full mb-1 bg-[var(--card-bg)] border border-[var(--border)] rounded-lg shadow-lg max-h-48 overflow-y-auto z-20">
                                    {searchResults.map(result => (
                                        <button
                                            key={result.id}
                                            onClick={() => associateSheet(result.id)}
                                            className="w-full text-left px-3 py-2 text-sm hover:bg-[var(--input-bg)] flex justify-between items-center"
                                            disabled={associating}
                                        >
                                            <span className="truncate">{result.title}</span>
                                            <span className="text-xs text-[var(--muted)] ml-2 shrink-0">{result.category}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                            {sheetId && !isSearching && searchResults.length === 0 && (
                                <div className="absolute left-0 right-0 bottom-full mb-1 bg-[var(--card-bg)] border border-[var(--border)] rounded-lg shadow-lg p-3 text-center text-sm text-[var(--muted)] z-20">
                                    无搜索结果
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
