const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8002";

export const API_BASE = `${BASE_URL}/api/v1`;

// ─── Token helpers ────────────────────────────────────────────────────────────
const TOKEN_KEY = "access_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string): void {
  if (typeof window !== "undefined") localStorage.setItem(TOKEN_KEY, token);
}
export function clearToken(): void {
  if (typeof window !== "undefined") localStorage.removeItem(TOKEN_KEY);
}

function authHeaders(extra: HeadersInit = {}): HeadersInit {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}`, ...extra } : extra;
}

// Generic SWR fetcher
export async function fetcher<T = unknown>(url: string): Promise<T> {
  const res = await fetch(url.startsWith("http") ? url : `${API_BASE}${url}`, {
    credentials: "include",
    headers: authHeaders(),
  });
  if (!res.ok) {
    const err = new Error(`API Error: ${res.status}`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return res.json();
}

// Typed API helper
export async function apiRequest<T = unknown>(
  path: string,
  method: string = "GET",
  body?: unknown,
  isForm?: boolean
): Promise<T> {
  const headers: HeadersInit = authHeaders();
  let bodyData: BodyInit | undefined;

  if (isForm && body instanceof FormData) {
    bodyData = body;
  } else if (body) {
    (headers as Record<string, string>)["Content-Type"] = "application/json";
    bodyData = JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: bodyData,
    credentials: "include",
  });

  if (!res.ok) {
    let detail = `Error ${res.status}`;
    try {
      const json = await res.json();
      detail = json.detail || detail;
    } catch {}
    throw new Error(detail);
  }
  return res.json();
}

// Convenience shortcuts
export const api = {
  get: <T>(path: string) => apiRequest<T>(path, "GET"),
  post: <T>(path: string, body?: unknown) => apiRequest<T>(path, "POST", body),
  patch: <T>(path: string, body?: unknown) => apiRequest<T>(path, "PATCH", body),
  delete: <T>(path: string, body?: unknown) => apiRequest<T>(path, "DELETE", body),
  upload: <T>(path: string, form: FormData) => apiRequest<T>(path, "POST", form, true),
  
  uploadVideos: <T>(form: FormData) => apiRequest<T>("/upload/videos/batch", "POST", form, true),

  // Admin specialized
  admin: {
    batchDeleteSongs: (ids: string[]) => apiRequest("/admin/songs/batch", "DELETE", { song_ids: ids }),
    batchDeleteSheets: (ids: string[]) => apiRequest("/admin/sheets/batch", "DELETE", { sheet_ids: ids }),
    associateSheet: (sheetId: string, songId: string) => apiRequest(`/admin/sheets/${sheetId}/associate`, "POST", { song_id: songId }),
    updateLyrics: (songId: string, lrc?: string, text?: string) => apiRequest(`/admin/songs/${songId}/lyrics`, "PATCH", { lyrics_lrc: lrc, lyrics_text: text }),
    updateSongMeta: (songId: string, payload: { language?: string; tags?: string[] }) => apiRequest(`/admin/songs/${songId}`, "PATCH", payload),
    getSongDetails: (songId: string) => apiRequest<Song>(`/admin/songs/${songId}/details`, "GET"),
    
    batchDeleteAlbums: (ids: string[]) => apiRequest("/admin/albums/batch", "DELETE", { album_ids: ids }),
    batchDeleteVideos: (ids: string[]) => apiRequest("/admin/videos/batch", "DELETE", { video_ids: ids }),
    batchDeletePlaylists: (ids: string[]) => apiRequest("/admin/playlists/batch", "DELETE", { playlist_ids: ids }),
  }
};

// Types matching backend schemas
export interface Artist {
  id: string;
  name: string;
  name_pinyin?: string;
  avatar_url?: string;
  cover_url?: string;
  bio?: string;
  song_count: number;
  album_count?: number;
  video_count?: number;
  sheet_count?: number;
  gender?: string;
  region?: string;
  albums?: Album[];
  top_songs?: SongListItem[];
  videos?: Video[];
  sheets?: Sheet[];
}

export interface Album {
  id: string;
  title: string;
  cover_url?: string;
  release_year?: number;
  artist?: Artist;
  song_count?: number;
  description?: string;
  is_ep?: boolean;
  songs?: SongListItem[];
}

export interface SongListItem {
  id: string;
  title: string;
  cover_url?: string;
  duration?: number;
  play_count: number;
  like_count: number;
  share_count: number;
  has_audio: boolean;
  has_sheet: boolean;
  has_lrc: boolean;
  has_lyrics_text: boolean;
  artist?: Artist;
  album?: Album;
  language?: string;
  // flat fields returned directly from the API list endpoint
  artist_name?: string;
  album_title?: string;
  artist_id?: string;
  album_id?: string;
  audio_url?: string;
  allow_download?: boolean;
  is_liked?: boolean;
  is_favorited?: boolean;
  tags?: string[];
}

export interface Song extends SongListItem {
  lrc_url?: string;
  lyrics_lrc?: string;
  lyrics_text?: string;
  cover_url?: string;
  download_allowed: boolean;
  genre?: string;
  release_year?: number;
  sheets?: Sheet[];
  videos?: Video[];
  related_playlists?: Playlist[];
  related_sheets?: Sheet[];
  related_videos?: Video[];
}

export interface Sheet {
  id: string;
  title: string;
  category: string;
  file_url?: string;
  file_urls?: { url: string; type: string }[];
  thumbnail_url?: string;
  page_count?: number;
  view_count: number;
  song?: SongListItem;
  song_id?: string;
  created_at: string;
  initial?: string;
}

export interface Video {
  id: string;
  title: string;
  video_url?: string;
  embed_url?: string;
  thumbnail_url?: string;
  duration?: number;
  category?: string;
  view_count: number;
  description?: string;
  artist?: Artist;
  song?: SongListItem;
}

export interface Playlist {
  id: string;
  title: string;
  cover_url?: string;
  description?: string;
  song_count: number;
  play_count: number;
  like_count: number;
  is_official: boolean;
  status: "pending" | "approved" | "rejected";
  songs?: SongListItem[];
  creator_id?: string;
  creator_name?: string;
  date_label?: string;
  created_at?: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  nickname?: string;
  avatar_url?: string;
  created_at?: string;
  role: "user" | "editor" | "admin";
}

export interface PaginationMeta {
  total: number;
  skip: number;
  limit: number;
  has_more: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

// Helpers
export function getResourceStatus(song: SongListItem): "完整" | "基础" | "待补全" {
  const score = [song.has_audio, song.has_sheet, song.has_lrc, song.has_lyrics_text].filter(Boolean).length;
  if (score >= 3) return "完整";
  if (song.has_audio) return "基础";
  return "待补全";
}

export function formatDuration(seconds?: number): string {
  if (!seconds) return "--:--";
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}
