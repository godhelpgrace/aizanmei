/* eslint-disable @next/next/no-img-element */
"use client";

import { useState, useCallback, useRef } from "react";
import {
  UploadCloudIcon, FileAudioIcon, FileTextIcon, ImageIcon, XIcon,
  CheckCircleIcon, LoaderIcon, AlertCircleIcon,
  MusicIcon, DiscIcon, InfoIcon, SkipForwardIcon, FileVideoIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { api } from "@/lib/api";

const DATE_REGEX = /(\d{4})[./-](\d{1,2})[./-](\d{1,2})/;

function parseTxtMetadata(text: string): { artist?: string; album?: string; date?: string } {
  const lines = text.split('\n');
  let artist, album, date;

  for (const line of lines) {
    const lower = line.toLowerCase();
    
    // Artist detection
    if (!artist && (lower.startsWith("artist:") || lower.startsWith("歌手:"))) {
      artist = line.split(/[:：]/)[1]?.trim();
    }
    
    // Album detection
    if (!album && (lower.startsWith("album:") || lower.startsWith("专辑:"))) {
      album = line.split(/[:：]/)[1]?.trim();
    }

    // Date detection
    if (!date) {
      if (lower.startsWith("date:") || lower.startsWith("released:") || lower.startsWith("发行:") || lower.startsWith("时间:")) {
         const part = line.split(/[:：]/)[1]?.trim();
         const match = part.match(DATE_REGEX);
         if (match) date = match[0].replace(/\//g, "-");
      } else {
         const match = line.match(DATE_REGEX);
         if (match) date = match[0].replace(/\//g, "-");
      }
    }
  }
  return { artist, album, date };
}

type FileStatus = "pending" | "uploading" | "done" | "error";

interface BatchFile {
  id: string;
  file: File;
  name: string;
  status: FileStatus;
  error?: string;
}

interface Track {
  id: string;
  file: File;
  filenameBase: string;
  title: string;
  lrcFile: File | null;
  txtFile: File | null;
  sheetFiles: File[];
  status: "pending" | "uploading" | "done" | "error" | "skipped";
  trackNumber?: number;
}

interface AlbumInfo {
  title: string;
  artist: string;
  date: string;
  cover: File | null;
  coverPreview: string | null;
}

interface UploadSongMetadata {
  title: string;
  artist: string;
  album: string;
  release_date?: string;
  album_cover_url?: string;
  track_number: number;
}

interface UploadSongResult {
  title: string;
  status: "success" | "skipped" | "error";
  reason?: string;
}

interface UploadBatchResponse {
  detail?: string;
  results?: UploadSongResult[];
}

const ACCEPT_BATCH = ".mp3,.flac,.wav,.aac,.ogg,.pdf,.png,.jpg,.jpeg,.lrc,.txt";
const AUDIO_EXTS = new Set(["mp3", "flac", "wav", "m4a", "aac", "ogg"]);
const IMAGE_EXTS = new Set(["jpg", "jpeg", "png", "webp"]);
const COVER_KEYWORDS = ["cover", "front", "folder", "封面", "专辑", "album"];

function ext(name: string) { return (name.split(".").pop() || "").toLowerCase(); }
function stemOf(name: string) { return name.substring(0, name.lastIndexOf(".")); }
function cleanTrackTitle(stem: string) {
  return stem.replace(/^\d+[\.\s\-_]+/, "").trim();
}

/** Parse [ar:...] [al:...] from LRC text, and scan lines for "歌手:", "专辑:" etc. */
async function parseLrcTags(file: File): Promise<{ artist?: string; album?: string; title?: string }> {
  try {
    const text = await file.text();
    const tags: { artist?: string; album?: string; title?: string } = {};

    // Standard tags
    const ar = text.match(/\[ar:([^\]]+)\]/i)?.[1]?.trim();
    const al = text.match(/\[al:([^\]]+)\]/i)?.[1]?.trim();
    const ti = text.match(/\[ti:([^\]]+)\]/i)?.[1]?.trim();
    
    if (ar) tags.artist = ar;
    if (al) tags.album = al;
    if (ti) tags.title = ti;

    // Line scanning (extended logic)
    const lines = text.split('\n');
    for (const line of lines) {
        const cleanLine = line.replace(/\[\d{2}:\d{2}(\.\d{2,3})?\]/g, '').trim();
        
        if (!tags.artist) {
            const artistPatterns = [
                /^词曲唱[:：]\s*(.*)/i,
                /^演唱[:：]\s*(.*)/i,
                /^歌手[:：]\s*(.*)/i,
                /^Artist[:：]\s*(.*)/i,
                /^词\/曲[:：]\s*(.*)/i
            ];
            for (const pattern of artistPatterns) {
                const match = cleanLine.match(pattern);
                if (match) {
                    tags.artist = match[1].trim();
                    break;
                }
            }
        }
        
        if (!tags.album) {
            const albumPatterns = [
                /^专辑[:：]\s*(.*)/i,
                /^Album[:：]\s*(.*)/i
            ];
            for (const pattern of albumPatterns) {
                const match = cleanLine.match(pattern);
                if (match) {
                    tags.album = match[1].trim();
                    break;
                }
            }
        }
    }
    return tags;
  } catch { return {}; }
}

/** Extract album title from cover filename (smarter logic) */
function albumFromCoverName(name: string): string {
  const nameBase = stemOf(name);
  const keywords = ['cover', 'front', 'folder', '封面', '专辑', 'album'];
  let cleanName = nameBase;

  // If contains hyphen, split and find the non-keyword part
  if (cleanName.includes('-')) {
      const parts = cleanName.split('-');
      const nonKeywordPart = parts.find(p => !keywords.some(k => p.toLowerCase().includes(k)));
      if (nonKeywordPart) {
          cleanName = nonKeywordPart.trim();
      } else {
          cleanName = parts[0].trim();
      }
  } else if (cleanName.includes('_')) {
      const parts = cleanName.split('_');
      const nonKeywordPart = parts.find(p => !keywords.some(k => p.toLowerCase().includes(k)));
      if (nonKeywordPart) {
          cleanName = nonKeywordPart.trim();
      } else {
          cleanName = parts[0].trim();
      }
  } else {
      // Just remove keywords if present
      keywords.forEach(k => {
          const reg = new RegExp(k, 'i');
          cleanName = cleanName.replace(reg, '');
      });
      cleanName = cleanName.trim();
  }
  
  return cleanName;
}

function getFileType(name: string): string {
  const e = ext(name);
  if (AUDIO_EXTS.has(e)) return "audio";
  if (e === "pdf") return "pdf";
  if (IMAGE_EXTS.has(e)) return "image";
  if (e === "lrc") return "lrc";
  if (e === "txt") return "text";
  return "other";
}

const typeIconMap: Record<string, LucideIcon> = {
  audio: FileAudioIcon, lrc: FileTextIcon, text: FileTextIcon,
  image: ImageIcon, pdf: FileTextIcon, other: FileTextIcon,
};

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export default function UploadPage() {
  const [tab, setTab] = useState<"batch" | "album" | "video">("batch");

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold">上传资源</h1>

      {/* Tabs */}
      <div className="flex gap-4 border-b border-[var(--border)]">
        {(["batch", "album", "video"] as const).map((t) => {
          const labels = { batch: "批量上传（含单曲）", album: "专辑上传", video: "视频上传" };
          return (
            <button key={t} onClick={() => setTab(t)}
              className={`pb-2 text-sm font-medium -mb-px transition-colors ${
                tab === t
                  ? "border-b-2 border-[var(--brand)] text-[var(--brand)]"
                  : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}>
              {labels[t]}
            </button>
          );
        })}
      </div>

      {tab === "batch" && <BatchUploadTab />}
      {tab === "album" && <AlbumUploadTab />}
      {tab === "video" && <VideoUploadTab />}
    </div>
  );
}

/* ─────── 批量上传 ────────────────────────────────────── */
function BatchUploadTab() {
  const [files, setFiles] = useState<BatchFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [duplicateStrategy, setDuplicateStrategy] = useState<"skip" | "overwrite" | "rename">("skip");
  const dropRef = useRef<HTMLDivElement>(null);

  const addFiles = (newFiles: File[]) => {
    const mapped: BatchFile[] = newFiles.map((f) => ({
      id: `${f.name}-${Date.now()}-${Math.random()}`,
      file: f, name: f.name, status: "pending",
    }));
    setFiles((prev) => [...prev, ...mapped]);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    addFiles(Array.from(e.dataTransfer.files));
  }, []);

  const handleBatchUpload = async () => {
    if (!files.length) return;
    setUploading(true);
    setFiles((f) => f.map((x) => ({ ...x, status: "uploading" })));
    try {
      const form = new FormData();
      files.forEach((f) => form.append("files", f.file, f.name));
      form.append("duplicate_strategy", duplicateStrategy);
      const res = await api.upload<UploadBatchResponse>("/upload/songs/batch?duplicate_strategy=" + duplicateStrategy, form);
      if (!res.results) throw new Error("上传失败");
      setFiles((f) => f.map((x) => ({ ...x, status: "done" })));
    } catch (e: unknown) {
      const message = getErrorMessage(e, "上传失败");
      setFiles((f) => f.map((x) => ({ ...x, status: "error", error: message })));
    } finally { setUploading(false); }
  };

  const doneCount  = files.filter((f) => f.status === "done").length;
  const errCount   = files.filter((f) => f.status === "error").length;
  const pendingCount = files.filter((f) => f.status === "pending").length;

  const statusIcon = (s: FileStatus) => {
    if (s === "done")      return <CheckCircleIcon size={16} className="text-green-500" />;
    if (s === "error")     return <AlertCircleIcon size={16} className="text-red-500" />;
    if (s === "uploading") return <LoaderIcon size={16} className="text-[var(--brand)] animate-spin" />;
    return null;
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-[var(--card-bg)] border border-[var(--border)] text-sm text-[var(--muted)] space-y-1">
        <p className="font-semibold text-[var(--foreground)] mb-2">批量上传说明</p>
        <p>• 支持同时上传音频、歌词(.lrc)、歌词文本(.txt)、歌谱(PDF/PNG/JPG)</p>
        <p>• 系统自动按文件名归并：<code className="text-xs bg-[var(--border)] px-1 rounded">两件事.mp3 + 两件事.txt + 两件事（C调）.png</code> → 同一首歌</p>
        <p>• 歌谱文件名含&quot;鼓谱/钢琴谱/吉他谱&quot;等关键词会自动分类</p>
      </div>

      <div className="flex items-center gap-4">
        <span className="text-sm text-[var(--muted)]">重复处理：</span>
        {([["skip", "跳过"], ["overwrite", "覆盖"], ["rename", "重命名"]] as const).map(([v, l]) => (
          <label key={v} className="flex items-center gap-1.5 cursor-pointer">
            <input type="radio" name="dup" value={v} checked={duplicateStrategy === v}
              onChange={() => setDuplicateStrategy(v)} className="accent-[var(--brand)]" />
            <span className="text-sm">{l}</span>
          </label>
        ))}
      </div>

      <div ref={dropRef} onDrop={handleDrop} onDragOver={(e) => e.preventDefault()}
        className="border-2 border-dashed border-[var(--border)] rounded-2xl p-12 text-center
                   hover:border-[var(--brand)] transition-colors cursor-pointer group"
        onClick={() => document.getElementById("batch-file-upload")?.click()}>
        <UploadCloudIcon size={48} className="mx-auto mb-3 text-[var(--muted)] group-hover:text-[var(--brand)] transition-colors" />
        <p className="text-[var(--muted)] text-sm">拖放文件到这里，或点击选择文件</p>
        <p className="text-xs text-[var(--muted)] mt-1">支持多文件同时选择</p>
        <input id="batch-file-upload" type="file" multiple accept={ACCEPT_BATCH}
          className="hidden" onChange={(e) => { if (e.target.files) addFiles(Array.from(e.target.files)); }} />
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[var(--muted)]">
              共 {files.length} 个文件
              {doneCount > 0 && <span className="text-green-500 ml-2">✓ {doneCount}</span>}
              {errCount > 0 && <span className="text-red-500 ml-2">✗ {errCount}</span>}
            </p>
            <button onClick={() => setFiles([])} className="text-xs text-[var(--muted)] hover:text-red-500 transition-colors">清空</button>
          </div>
          <div className="max-h-72 overflow-y-auto space-y-1 pr-1">
            {files.map((f) => {
              const type = getFileType(f.name);
              const Icon = typeIconMap[type] || FileTextIcon;
              return (
                <div key={f.id}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg bg-[var(--card-bg)] border border-[var(--border)] ${
                    f.status === "error" ? "border-red-400/30" : f.status === "done" ? "border-green-400/30" : ""
                  }`}>
                  <Icon size={16} className="text-[var(--muted)] shrink-0" />
                  <span className="flex-1 text-sm truncate">{f.name}</span>
                  <span className="text-xs text-[var(--muted)] shrink-0">{(f.file.size / 1024 / 1024).toFixed(1)}MB</span>
                  {statusIcon(f.status)}
                  {f.status === "pending" && (
                    <button onClick={() => setFiles(fs => fs.filter(x => x.id !== f.id))} className="text-[var(--muted)] hover:text-red-500">
                      <XIcon size={14} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {pendingCount > 0 && (
        <button onClick={handleBatchUpload} disabled={uploading} className="btn-brand w-full py-3 text-sm disabled:opacity-60">
          {uploading ? "上传中…" : `上传 ${pendingCount} 个文件`}
        </button>
      )}
    </div>
  );
}

/* ─────── 视频上传 ────────────────────────────────────── */
function VideoUploadTab() {
  const [files, setFiles] = useState<BatchFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);
  
  const addFiles = (newFiles: File[]) => {
    // Filter videos
    const videoFiles = newFiles.filter(f => f.type.startsWith("video/") || f.name.match(/\.(mp4|mov|avi|mkv|webm)$/i));
    if (videoFiles.length !== newFiles.length) {
      alert("仅支持视频文件 (mp4, mov, avi, mkv, webm)");
    }
    
    const mapped: BatchFile[] = videoFiles.map((f) => ({
      id: `${f.name}-${Date.now()}-${Math.random()}`,
      file: f, name: f.name, status: "pending",
    }));
    setFiles((prev) => [...prev, ...mapped]);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    addFiles(Array.from(e.dataTransfer.files));
  }, []);

  const handleUpload = async () => {
    if (!files.length) return;
    setUploading(true);
    setFiles((f) => f.map((x) => ({ ...x, status: "uploading" })));
    try {
      const form = new FormData();
      files.forEach((f) => form.append("files", f.file, f.name));
      form.append("category", "赞美会"); 
      form.append("duplicate_strategy", "skip"); // Add required parameter
      
      const res = await api.uploadVideos<UploadBatchResponse>(form);
      if (!res.results) throw new Error("上传失败");
      
      // Update status
      setFiles((f) => f.map((x) => ({ ...x, status: "done" })));
    } catch (e: unknown) {
      const message = getErrorMessage(e, "上传失败");
      setFiles((f) => f.map((x) => ({ ...x, status: "error", error: message })));
    } finally { setUploading(false); }
  };
  
  const doneCount  = files.filter((f) => f.status === "done").length;
  const errCount   = files.filter((f) => f.status === "error").length;
  const pendingCount = files.filter((f) => f.status === "pending").length;

  const statusIcon = (s: FileStatus) => {
    if (s === "done")      return <CheckCircleIcon size={16} className="text-green-500" />;
    if (s === "error")     return <AlertCircleIcon size={16} className="text-red-500" />;
    if (s === "uploading") return <LoaderIcon size={16} className="text-[var(--brand)] animate-spin" />;
    return null;
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-[var(--card-bg)] border border-[var(--border)] text-sm text-[var(--muted)] space-y-1">
        <p className="font-semibold text-[var(--foreground)] mb-2">视频上传说明</p>
        <p>• 支持 mp4, mov, avi, mkv, webm 格式</p>
        <p>• 系统自动识别文件名格式：<code className="text-xs bg-[var(--border)] px-1 rounded">歌手 - 歌名.mp4</code></p>
      </div>

      <div ref={dropRef} onDrop={handleDrop} onDragOver={(e) => e.preventDefault()}
        className="border-2 border-dashed border-[var(--border)] rounded-2xl p-12 text-center
                   hover:border-[var(--brand)] transition-colors cursor-pointer group"
        onClick={() => document.getElementById("video-file-upload")?.click()}>
        <FileVideoIcon size={48} className="mx-auto mb-3 text-[var(--muted)] group-hover:text-[var(--brand)] transition-colors" />
        <p className="text-[var(--muted)] text-sm">拖放视频到这里，或点击选择文件</p>
        <p className="text-xs text-[var(--muted)] mt-1">支持多文件同时选择</p>
        <input id="video-file-upload" type="file" multiple accept=".mp4,.mov,.avi,.mkv,.webm"
          className="hidden" onChange={(e) => { if (e.target.files) addFiles(Array.from(e.target.files)); }} />
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[var(--muted)]">
              共 {files.length} 个文件
              {doneCount > 0 && <span className="text-green-500 ml-2">✓ {doneCount}</span>}
              {errCount > 0 && <span className="text-red-500 ml-2">✗ {errCount}</span>}
            </p>
            <button onClick={() => setFiles([])} className="text-xs text-[var(--muted)] hover:text-red-500 transition-colors">清空</button>
          </div>
          <div className="max-h-72 overflow-y-auto space-y-1 pr-1">
            {files.map((f) => (
                <div key={f.id}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg bg-[var(--card-bg)] border border-[var(--border)] ${
                    f.status === "error" ? "border-red-400/30" : f.status === "done" ? "border-green-400/30" : ""
                  }`}>
                  <FileVideoIcon size={16} className="text-[var(--muted)] shrink-0" />
                  <span className="flex-1 text-sm truncate">{f.name}</span>
                  <span className="text-xs text-[var(--muted)] shrink-0">{(f.file.size / 1024 / 1024).toFixed(1)}MB</span>
                  {statusIcon(f.status)}
                  {f.status === "pending" && (
                    <button onClick={() => setFiles(fs => fs.filter(x => x.id !== f.id))} className="text-[var(--muted)] hover:text-red-500">
                      <XIcon size={14} />
                    </button>
                  )}
                </div>
            ))}
          </div>
        </div>
      )}

      {pendingCount > 0 && (
        <button onClick={handleUpload} disabled={uploading} className="btn-brand w-full py-3 text-sm disabled:opacity-60">
          {uploading ? "上传中…" : `上传 ${pendingCount} 个视频`}
        </button>
      )}
    </div>
  );
}

/* ─────── 专辑上传 ────────────────────────────────────── */
function AlbumUploadTab() {
  const [album, setAlbum] = useState<AlbumInfo>({
    title: "", artist: "", date: "",
    cover: null, coverPreview: null,
  });
  const [tracks, setTracks] = useState<Track[]>([]);
  const [uploading, setUploading] = useState(false);
  const [conflictStrategy, setConflictStrategy] = useState<"skip" | "overwrite">("skip");
  const [dragOver, setDragOver] = useState(false);
  const [result, setResult] = useState<{ done: number; skipped: number; errors: string[] } | null>(null);

  const setCover = (file: File) => {
    const preview = URL.createObjectURL(file);
    setAlbum(a => ({
      ...a,
      cover: file,
      coverPreview: preview,
      title: a.title || albumFromCoverName(file.name),
    }));
  };

  const processFiles = async (newFiles: File[]) => {
    const pendingLrcs: File[] = [];
    const pendingTxts: File[] = [];
    const pendingSheets: File[] = [];
    const pendingTracks: Track[] = [];

    for (const file of newFiles) {
      const e = ext(file.name);
      const base = stemOf(file.name);

      if (AUDIO_EXTS.has(e)) {
        const title = cleanTrackTitle(base);
        const trackNum = parseInt(base.match(/^(\d+)/)?.[1] || "0") || undefined;
        pendingTracks.push({
          id: `${file.name}-${Math.random()}`,
          file, filenameBase: base, title,
          lrcFile: null, txtFile: null, sheetFiles: [],
          status: "pending",
          trackNumber: trackNum,
        });
      } else if (e === "lrc") {
        pendingLrcs.push(file);
      } else if (e === "txt") {
        pendingTxts.push(file);
        // Extract metadata from txt file
        try {
          const text = await file.text();
          const meta = parseTxtMetadata(text);
          if (meta.artist) setAlbum(a => ({ ...a, artist: a.artist || meta.artist! }));
          if (meta.album)  setAlbum(a => ({ ...a, title: a.title || meta.album! }));
          if (meta.date)   setAlbum(a => ({ ...a, date: a.date || meta.date! }));
        } catch { /* ignore */ }
      } else if ([...Array.from(IMAGE_EXTS), "pdf"].includes(e)) {
        // Cover detection
        const lower = file.name.toLowerCase();
        const isCover = COVER_KEYWORDS.some(k => lower.includes(k));
        if (isCover || IMAGE_EXTS.has(e) && !album.cover && pendingTracks.length === 0) {
          if (isCover) { setCover(file); continue; }
        }
        pendingSheets.push(file);
      }
    }

    // Try to guess artist from audio filenames (if no LRC tags)
    // Format: "Artist - Title.mp3"
    if (!album.artist && pendingTracks.length > 0) {
        for (const track of pendingTracks) {
            if (track.file.name.includes(" - ")) {
                const parts = track.file.name.split(" - ");
                if (parts.length >= 2) {
                    setAlbum(a => ({ ...a, artist: parts[0].trim() }));
                    break;
                }
            }
        }
    }

    // Match LRCs and extract album/artist from LRC tags
    for (const lrc of pendingLrcs) {
      const base = stemOf(lrc.name);
      const track = pendingTracks.find(t => t.filenameBase === base)
        || pendingTracks.find(t => t.title === cleanTrackTitle(base));
      if (track) track.lrcFile = lrc;

      const tags = await parseLrcTags(lrc);
      if (tags.artist) setAlbum(a => ({ ...a, artist: a.artist || tags.artist! }));
      if (tags.album)  setAlbum(a => ({ ...a, title: a.title || tags.album! }));
    }

    // Match TXTs
    for (const txt of pendingTxts) {
      const base = stemOf(txt.name);
      const track = pendingTracks.find(t => t.filenameBase === base)
        || pendingTracks.find(t => t.title === cleanTrackTitle(base))
        || (pendingTracks.length === 1 ? pendingTracks[0] : null);
      if (track) track.txtFile = txt;
    }

    // Match Sheets (fuzzy: strip chord/key suffixes like "两件事（C调）" → "两件事")
    for (const sheet of pendingSheets) {
      const raw = stemOf(sheet.name);
      const cleaned = raw.replace(/[（([][^）)\]]*[）)\]]/g, "").trim();
      const track = pendingTracks.find(t => t.filenameBase === raw)
        || pendingTracks.find(t => t.title === raw || t.title === cleaned);
      if (track) {
        track.sheetFiles.push(sheet);
      } else if (pendingTracks.length === 1) {
        pendingTracks[0].sheetFiles.push(sheet);
      }
    }

    setTracks(prev => [...prev, ...pendingTracks]);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    await processFiles(Array.from(e.dataTransfer.files));
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      await processFiles(Array.from(e.target.files));
      e.target.value = "";
    }
  };

  const removeTrack = (id: string) => setTracks(prev => prev.filter(t => t.id !== id));

  const uploadAlbum = async () => {
    if (!tracks.length) return;
    setUploading(true);

    let coverUrl: string | null = null;
    // 1. Upload cover if any
    if (album.cover) {
      try {
        const form = new FormData();
        form.append("file", album.cover);
        form.append("folder", "album-covers");
        const res = await api.upload<{url: string}>("/upload/image", form);
        if (res.url) {
          coverUrl = res.url;
        }
      } catch { /* cover upload failed, continue */ }
    }

    // 2. Build form: all files + metadata_json
    const form = new FormData();
    const metaList: UploadSongMetadata[] = [];

    tracks.forEach((track, idx) => {
      form.append("files", track.file, track.file.name);
      if (track.lrcFile)    form.append("files", track.lrcFile, track.lrcFile.name);
      if (track.txtFile)    form.append("files", track.txtFile, track.txtFile.name);
      track.sheetFiles.forEach(sf => form.append("files", sf, sf.name));

      metaList.push({
        title: track.title,
        artist: album.artist || "未知歌手",
        album: album.title || "未知专辑",
        release_date: album.date || undefined,
        album_cover_url: coverUrl || undefined,
        track_number: track.trackNumber || (idx + 1),
      });
    });

    form.append("metadata_json", JSON.stringify(metaList));
    form.append("duplicate_strategy", conflictStrategy);

    try {
      const data = await api.upload<UploadBatchResponse>("/upload/songs/batch", form);
      if (!data) throw new Error("上传失败");

      const results: UploadSongResult[] = data.results || [];
      const done    = results.filter(r => r.status === "success").length;
      const skipped = results.filter(r => r.status === "skipped").length;
      const errors  = results
        .filter((r) => r.status === "error")
        .map((r) => `${r.title}: ${r.reason || "未知错误"}`);

      setResult({ done, skipped, errors });

      setTracks(prev => prev.map(t => {
        const r = results.find((x) => x.title === t.title);
        return { ...t, status: r ? (r.status === "success" ? "done" : r.status === "skipped" ? "skipped" : "error") : "error" };
      }));
    } catch (e: unknown) {
      setTracks(prev => prev.map(t => ({ ...t, status: "error" })));
      setResult({ done: 0, skipped: 0, errors: [getErrorMessage(e, "上传失败")] });
    } finally {
      setUploading(false);
    }
  };

  const trackStatusIcon = (s: Track["status"]) => {
    if (s === "done")      return <CheckCircleIcon size={16} className="text-green-500" />;
    if (s === "error")     return <AlertCircleIcon size={16} className="text-red-500" />;
    if (s === "uploading") return <LoaderIcon size={16} className="text-[var(--brand)] animate-spin" />;
    if (s === "skipped")   return <SkipForwardIcon size={16} className="text-yellow-500" />;
    return null;
  };

  if (result) {
    return (
      <div className="text-center py-12 space-y-4">
        <CheckCircleIcon size={56} className="mx-auto text-green-500" />
        <h3 className="text-xl font-semibold">专辑发布完成</h3>
        <p className="text-[var(--muted)] text-sm">
          成功 {result.done} 首 · 已跳过 {result.skipped} 首
          {result.errors.length > 0 && <span className="text-red-500"> · 失败 {result.errors.length} 首</span>}
        </p>
        {result.errors.length > 0 && (
          <div className="text-left max-w-sm mx-auto text-xs text-red-500 space-y-1">
            {result.errors.map((e, i) => <p key={i}>{e}</p>)}
          </div>
        )}
        <button className="btn-brand" onClick={() => { setResult(null); setTracks([]); setAlbum({ title: "", artist: "", date: "", cover: null, coverPreview: null }); }}>
          继续上传
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onClick={() => document.getElementById("album-file-input")?.click()}
        className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-colors ${
          dragOver ? "border-[var(--brand)] bg-[var(--brand)]/5" : "border-[var(--border)] hover:border-[var(--brand)]"
        }`}
      >
        <UploadCloudIcon size={40} className="mx-auto mb-2 text-[var(--muted)]" />
        <p className="text-sm text-[var(--muted)]">拖放所有专辑文件到这里（音频、封面图片、歌词、歌谱）</p>
        <input id="album-file-input" type="file" multiple accept={ACCEPT_BATCH} className="hidden" onChange={handleFileSelect} />
      </div>

      {/* Album Info */}
      <div className="p-5 rounded-xl bg-[var(--card-bg)] border-2 border-[var(--brand)]/40 space-y-3">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-sm font-semibold">专辑信息</h3>
        </div>
        <div className="flex gap-4">
          {/* Cover preview */}
          <div
            className="w-20 h-20 rounded-lg border border-[var(--border)] overflow-hidden shrink-0 cursor-pointer relative group bg-[var(--input-bg)]"
            onClick={() => document.getElementById("cover-input")?.click()}
          >
            {album.coverPreview
              ? <img src={album.coverPreview} alt="封面" className="w-full h-full object-cover" />
              : <div className="w-full h-full flex flex-col items-center justify-center gap-1">
                  <DiscIcon size={24} className="text-[var(--muted)]" />
                  <span className="text-xs text-[var(--muted)]">封面</span>
                </div>
            }
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
              <ImageIcon size={18} className="text-white" />
            </div>
            <input id="cover-input" type="file" accept="image/*" className="hidden"
              onChange={(e) => { if (e.target.files?.[0]) setCover(e.target.files[0]); }} />
          </div>

          {/* Title / Artist / Date */}
          <div className="flex-1 grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[var(--muted)] block mb-1">专辑名称 *</label>
              <input value={album.title} onChange={(e) => setAlbum(a => ({ ...a, title: e.target.value }))}
                placeholder="专辑名称"
                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--input-bg)] text-sm outline-none focus:border-[var(--brand)]" />
            </div>
            <div>
              <label className="text-xs text-[var(--muted)] block mb-1">艺术家</label>
              <input value={album.artist} onChange={(e) => setAlbum(a => ({ ...a, artist: e.target.value }))}
                placeholder="歌手 / 乐队"
                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--input-bg)] text-sm outline-none focus:border-[var(--brand)]" />
            </div>
            <div className="col-span-2">
              <label className="text-xs text-[var(--muted)] block mb-1">发行日期</label>
              <input type="date" value={album.date} onChange={(e) => setAlbum(a => ({ ...a, date: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--input-bg)] text-sm outline-none focus:border-[var(--brand)]" />
            </div>
          </div>
        </div>
      </div>

      {/* Conflict strategy */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-sm text-[var(--muted)]">重复处理：</span>
          {([["skip", "跳过现有（默认）"], ["overwrite", "覆盖"]] as const).map(([v, l]) => (
            <label key={v} className="flex items-center gap-1.5 cursor-pointer">
              <input type="radio" name="conflict" value={v} checked={conflictStrategy === v}
                onChange={() => setConflictStrategy(v)} className="accent-[var(--brand)]" />
              <span className="text-sm">{l}</span>
            </label>
          ))}
        </div>
        {tracks.length > 0 && (
          <button onClick={() => setTracks([])} className="text-xs text-[var(--muted)] hover:text-red-500">清空列表</button>
        )}
      </div>

      {/* Track list */}
      {tracks.length > 0 ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">曲目列表 ({tracks.length})</p>
            <button onClick={() => document.getElementById("album-file-input")?.click()}
              className="text-xs text-[var(--brand)] hover:underline">添加更多</button>
          </div>
          <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
            {tracks.map((track, idx) => (
              <div key={track.id}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl bg-[var(--card-bg)] border transition-colors ${
                  track.status === "error"   ? "border-red-400/40" :
                  track.status === "done"    ? "border-green-400/40" :
                  track.status === "skipped" ? "border-yellow-400/40" :
                  "border-[var(--border)]"
                }`}>
                <span className="text-xs text-[var(--muted)] w-5 shrink-0">{idx + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{track.title}</p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {track.file && (
                      <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400">
                        <MusicIcon size={10} /> {track.file.name}
                      </span>
                    )}
                    {track.sheetFiles.length > 0 && (
                      <span className="badge-basic">歌谱({track.sheetFiles.length})</span>
                    )}
                    {track.lrcFile && <span className="badge-complete">歌词(LRC)</span>}
                    {track.txtFile && <span className="badge-basic">文本歌词</span>}
                  </div>
                </div>
                {trackStatusIcon(track.status)}
                {track.status === "pending" && (
                  <button onClick={() => removeTrack(track.id)} className="text-[var(--muted)] hover:text-red-500 shrink-0">
                    <XIcon size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-8 text-[var(--muted)] text-sm">
          <InfoIcon size={32} className="mx-auto mb-2 opacity-40" />
          <p>拖放专辑文件后，曲目列表将在这里显示</p>
        </div>
      )}

      {tracks.length > 0 && (
        <button onClick={uploadAlbum} disabled={uploading || !album.title}
          className="btn-brand w-full py-3 text-sm disabled:opacity-60">
          {uploading ? "上传中…" : `发布专辑《${album.title || "（未设置名称）"}》· ${tracks.length} 首`}
        </button>
      )}
    </div>
  );
}
