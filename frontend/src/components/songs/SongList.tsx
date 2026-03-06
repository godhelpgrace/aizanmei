"use client";

import { SongListItem, api } from "@/lib/api";
import { usePlayerStore } from "@/stores/playerStore";
import { usePresentationQueueStore } from "@/stores/presentationQueueStore";
import { PlayIcon, PauseIcon, DownloadIcon, ListPlusIcon, CheckIcon, PlusIcon, Heart, Star, ListMusic } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "react-hot-toast";
import { AddToPlaylistModal } from "./AddToPlaylistModal";

interface SongListProps {
  songs: SongListItem[];
  showAlbum?: boolean;
}

export function SongList({ songs, showAlbum = true }: SongListProps) {
  const { currentSong, isPlaying, setQueue, togglePlay, appendToQueue } = usePlayerStore();
  const { addItem, items: presentationItems } = usePresentationQueueStore();
  const current = currentSong();
  
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSong, setSelectedSong] = useState<SongListItem | null>(null);

  // Local state for optimistic updates
  const [likedMap, setLikedMap] = useState<Record<string, boolean>>({});
  const [favMap, setFavMap] = useState<Record<string, boolean>>({});

  const handlePlay = (song: SongListItem, index: number) => {
    if (current?.id === song.id) {
      togglePlay();
    } else {
      setQueue(songs, index);
    }
  };

  const handleAdd = (e: React.MouseEvent, song: SongListItem) => {
    e.stopPropagation();
    appendToQueue(song);
    toast.success("已添加到播放队列");
  };
  
  const handleLike = async (e: React.MouseEvent, song: SongListItem) => {
    e.stopPropagation();
    const isLiked = likedMap[song.id] ?? song.is_liked ?? false;
    // Optimistic update
    setLikedMap(prev => ({ ...prev, [song.id]: !isLiked }));
    
    try {
        if (isLiked) {
            await api.delete(`/actions/like/song/${song.id}`);
            toast.success("已取消点赞");
        } else {
            await api.post(`/actions/like/song/${song.id}`);
            toast.success("已点赞");
        }
    } catch {
        // Revert on error
        setLikedMap(prev => ({ ...prev, [song.id]: isLiked }));
        toast.error("操作失败");
    }
  };

  const handleFavorite = async (e: React.MouseEvent, song: SongListItem) => {
    e.stopPropagation();
    const isFavorited = favMap[song.id] ?? song.is_favorited ?? false;
    // Optimistic update
    setFavMap(prev => ({ ...prev, [song.id]: !isFavorited }));
    
    try {
        if (isFavorited) {
            await api.delete(`/actions/favorite/song/${song.id}`);
            toast.success("已取消收藏");
        } else {
            await api.post(`/actions/favorite/song/${song.id}`);
            toast.success("已收藏");
        }
    } catch {
        // Revert on error
        setFavMap(prev => ({ ...prev, [song.id]: isFavorited }));
        toast.error("操作失败");
    }
  };
  
  const openAddToPlaylist = (e: React.MouseEvent, song: SongListItem) => {
    e.stopPropagation();
    setSelectedSong(song);
    setModalOpen(true);
  };

  const handleAddToPresentation = (e: React.MouseEvent, song: SongListItem) => {
    e.stopPropagation();
    addItem(song);
    toast.success("已加入演示列表");
  };

  return (
    <>
    <div className="bg-[var(--card-bg)] rounded-xl shadow-sm border border-[var(--border)] overflow-hidden">
      <table className="w-full text-left">
        <thead className="bg-[var(--background)] text-[var(--muted)] text-sm border-b border-[var(--border)]">
          <tr>
            <th className="py-3 px-4 font-normal w-12 text-center">#</th>
            <th className="py-3 px-4 font-normal w-1/2">歌曲标题</th>
            <th className="py-3 px-4 font-normal hidden sm:table-cell w-1/5">歌手</th>
            {showAlbum && <th className="py-3 px-4 font-normal hidden md:table-cell w-1/5">专辑</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">
          {songs.map((song, i) => {
            const isCurrent = current?.id === song.id;
            const isLiked = likedMap[song.id] ?? song.is_liked ?? false;
            const isFavorited = favMap[song.id] ?? song.is_favorited ?? false;
            
            // Resource counting for badges
            let resourceCount = 0;
            if (song.has_audio) resourceCount++;
            if (song.has_sheet) resourceCount++;
            if (song.has_lrc) resourceCount++;
            if (song.has_lyrics_text) resourceCount++;

            let badgeClass = "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30";
            let badgeText = "待补全";
            if (resourceCount >= 4) {
                badgeClass = "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/30";
                badgeText = "资源完整";
            } else if (resourceCount >= 2) {
                badgeClass = "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30";
                badgeText = "基础可用";
            }
            
            return (
              <tr key={song.id} 
                  className={`group hover:bg-[var(--background)] transition-colors duration-150 cursor-pointer ${isCurrent ? "bg-brand/5" : ""}`}
                  onDoubleClick={() => handlePlay(song, i)}>
                {/* Index / Play Button */}
                <td className="py-3 px-4 text-center">
                  <div className="w-8 h-8 flex items-center justify-center mx-auto text-sm text-[var(--muted)]">
                    <span className={`block group-hover:hidden ${isCurrent ? "hidden" : ""}`}>
                      {i + 1}
                    </span>
                    <button
                      className={`items-center justify-center ${isCurrent ? "flex text-[var(--brand)]" : "hidden group-hover:flex"}`}
                      onClick={(e) => { e.stopPropagation(); handlePlay(song, i); }}
                    >
                      {isCurrent && isPlaying ? <PauseIcon size={16} fill="currentColor" /> : <PlayIcon size={16} fill="currentColor" />}
                    </button>
                  </div>
                </td>

                {/* Title & Actions */}
                <td className="py-3 px-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <Link href={`/song/${song.id}`} 
                                  className={`text-sm font-medium hover:text-[var(--brand)] truncate block ${isCurrent ? "text-[var(--brand)]" : "text-[var(--foreground)]"}`}
                                  onClick={(e) => e.stopPropagation()}>
                                {song.title}
                            </Link>
                            
                            {/* Resource Badges */}
                            <span className={`text-[10px] px-1 py-0 rounded border shrink-0 leading-4 ${badgeClass}`}>
                                {badgeText}
                            </span>
                        </div>
                        {/* Mobile Artist */}
                        <div className="sm:hidden text-xs text-[var(--muted)] mt-0.5 truncate">
                            {song.artist_name || "未知歌手"}
                        </div>
                    </div>

                    {/* Hover Actions */}
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        {song.has_audio && (
                            <>
                                <button 
                                    onClick={(e) => { e.stopPropagation(); handlePlay(song, i); }}
                                    className="p-1.5 text-[var(--muted)] hover:text-[var(--brand)] hover:bg-[var(--hover-bg)] rounded-full transition-colors" 
                                    title="立即播放">
                                    <PlayIcon size={16} fill="currentColor" />
                                </button>
                                <button 
                                    onClick={(e) => handleAdd(e, song)}
                                    className="p-1.5 text-[var(--muted)] hover:text-[var(--brand)] hover:bg-[var(--hover-bg)] rounded-full transition-colors" 
                                    title="加入播放队列">
                                    <ListPlusIcon size={16} />
                                </button>
                                <button 
                                    onClick={(e) => openAddToPlaylist(e, song)}
                                    className="p-1.5 text-[var(--muted)] hover:text-[var(--brand)] hover:bg-[var(--hover-bg)] rounded-full transition-colors" 
                                    title="添加到歌单">
                                    <ListMusic size={16} />
                                </button>
                                <button 
                                    onClick={(e) => handleLike(e, song)}
                                    className={`p-1.5 rounded-full transition-colors ${isLiked ? "text-red-500 hover:text-red-600 bg-red-50" : "text-[var(--muted)] hover:text-[var(--brand)] hover:bg-[var(--hover-bg)]"}`}
                                    title={isLiked ? "取消点赞" : "点赞"}>
                                    <Heart size={16} fill={isLiked ? "currentColor" : "none"} />
                                </button>
                                <button 
                                    onClick={(e) => handleFavorite(e, song)}
                                    className={`p-1.5 rounded-full transition-colors ${isFavorited ? "text-amber-500 hover:text-amber-600 bg-amber-50" : "text-[var(--muted)] hover:text-[var(--brand)] hover:bg-[var(--hover-bg)]"}`}
                                    title={isFavorited ? "取消收藏" : "收藏"}>
                                    <Star size={16} fill={isFavorited ? "currentColor" : "none"} />
                                </button>
                                {song.allow_download && (
                                    <a 
                                        href={`${song.audio_url}`} 
                                        download 
                                        target="_blank"
                                        onClick={(e) => e.stopPropagation()}
                                        className="p-1.5 text-[var(--muted)] hover:text-[var(--brand)] hover:bg-[var(--hover-bg)] rounded-full transition-colors" 
                                        title="下载">
                                        <DownloadIcon size={16} />
                                    </a>
                                )}
                            </>
                        )}
                        {/* Add to Presentation */}
                        {presentationItems.some(item => item.id === song.id) ? (
                            <button
                                className="p-1.5 text-green-500 bg-green-50 dark:bg-green-900/20 rounded-full cursor-default"
                                title="已加入演示列表">
                                <CheckIcon size={16} />
                            </button>
                        ) : (
                            <button 
                                onClick={(e) => handleAddToPresentation(e, song)}
                                className="p-1.5 text-[var(--muted)] hover:text-[var(--brand)] hover:bg-[var(--hover-bg)] rounded-full transition-colors"
                                title="加入演示列表">
                                <PlusIcon size={16} />
                            </button>
                        )}
                    </div>
                  </div>
                </td>

                {/* Artist */}
                <td className="py-3 px-4 hidden sm:table-cell">
                  <Link href={`/artist/${song.artist_id}`} 
                        className="text-sm text-[var(--muted)] hover:text-[var(--brand)] truncate block"
                        onClick={(e) => e.stopPropagation()}>
                    {song.artist_name || "未知歌手"}
                  </Link>
                </td>

                {/* Album */}
                {showAlbum && (
                  <td className="py-3 px-4 hidden md:table-cell">
                    {song.album_id ? (
                      <Link href={`/album/${song.album_id}`} 
                            className="text-sm text-[var(--muted)] hover:text-[var(--brand)] truncate block"
                            onClick={(e) => e.stopPropagation()}>
                        {song.album_title || "未知专辑"}
                      </Link>
                    ) : (
                      <span className="text-sm text-[var(--muted)]">-</span>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    
    <AddToPlaylistModal 
        song={selectedSong} 
        isOpen={modalOpen} 
        onClose={() => setModalOpen(false)} 
      />
    </>
  );
}
