/* eslint-disable @next/next/no-img-element */
"use client";

import { usePresentationStore } from "@/stores/presentationStore";
import { isFullscreen, toggleFullscreen } from "@/lib/fullscreen";
import { SongListItem, fetcher } from "@/lib/api";
import useSWR from "swr";
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { LyricsEditor } from "./LyricsEditor";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FileTextIcon,
  LockIcon,
  MaximizeIcon,
  MinimizeIcon,
  RefreshCwIcon,
  SettingsIcon,
  UnlockIcon,
  XIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";

interface SheetDisplayProps {
  song: SongListItem;
}

interface SheetPage {
  url: string;
  type: string;
}

interface SheetFile {
  url: string;
  type: string;
}

interface ApprovedSheet {
  file_url?: string;
  file_urls?: SheetFile[];
}

interface ApprovedSheetResponse {
  items: ApprovedSheet[];
}

interface PresentationResponse {
  title?: string;
  artist?: string;
  slides?: LyricSlide[];
  lrc?: string | null;
}

interface LyricSlide {
  type: "title" | "lyric" | string;
  content: string;
}

type HalfKey = "top" | "bottom";
type PresentationMode = "sheet" | "lyrics";

interface SheetTransform {
  offsetVh: number;
  zoom: number;
}

interface SheetTransformState {
  top: SheetTransform;
  bottom: SheetTransform;
}

interface LyricSettings {
  fontFamily: string;
  fontSize: number;
  fontColor: string;
  textAlign: "left" | "center" | "right";
  isHollow: boolean;
  isBold: boolean;
}

const DEFAULT_BG = "/backgrounds/bj9.jpg";
const STEP_VH = 0.5;
const ZOOM_STEP = 0.02;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2;

const STORAGE_TRANSFORMS = "presentation_sheet_transforms";
const STORAGE_LOCKS = "presentation_sheet_locks";
const STORAGE_BG = "presentation_bg";
const STORAGE_GLASS_OPACITY = "glass_opacity";
const STORAGE_GLOBAL_MODE = "presentation_global_mode";
const STORAGE_GLOBAL_LYRIC_SETTINGS = "presentation_global_lyric_settings";

const SHEET_BASE_FILTER = "contrast(1.1) brightness(1.05) saturate(1.1)";

const BACKGROUND_OPTIONS = [
  "/backgrounds/bj1.jpg",
  "/backgrounds/bj2.jpg",
  "/backgrounds/bj4.jpg",
  "/backgrounds/bj9.jpg",
  "/backgrounds/default1.jpg",
];

const DEFAULT_LYRIC_SETTINGS: LyricSettings = {
  fontFamily: "Microsoft YaHei",
  fontSize: 50,
  fontColor: "#ffffff",
  textAlign: "center",
  isHollow: false,
  isBold: true,
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function defaultTransformState(): SheetTransformState {
  return {
    top: { offsetVh: 0, zoom: 1 },
    bottom: { offsetVh: 0, zoom: 1 },
  };
}

function parseStoredTransforms(raw: string | null): Record<string, SheetTransformState> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, SheetTransformState>;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed;
  } catch {
    return {};
  }
}

function parseStoredLocks(raw: string | null): Record<string, boolean> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed;
  } catch {
    return {};
  }
}

function parseStoredBackground(raw: string | null): string {
  if (!raw) return DEFAULT_BG;
  try {
    const parsed = JSON.parse(raw) as { type?: string; value?: string };
    if (parsed?.type === "image" && typeof parsed.value === "string" && parsed.value.trim()) {
      return parsed.value;
    }
  } catch {
    return DEFAULT_BG;
  }
  return DEFAULT_BG;
}

function normalizeLyricSettings(value: Partial<LyricSettings> | null | undefined): LyricSettings {
  const merged: LyricSettings = {
    ...DEFAULT_LYRIC_SETTINGS,
    ...(value || {}),
  } as LyricSettings;

  if (typeof merged.fontFamily !== "string" || !merged.fontFamily.trim()) {
    merged.fontFamily = DEFAULT_LYRIC_SETTINGS.fontFamily;
  }
  if (!Number.isFinite(merged.fontSize) || merged.fontSize <= 0) {
    merged.fontSize = DEFAULT_LYRIC_SETTINGS.fontSize;
  }
  if (typeof merged.fontColor !== "string" || !merged.fontColor.trim()) {
    merged.fontColor = DEFAULT_LYRIC_SETTINGS.fontColor;
  }
  if (merged.fontColor.toLowerCase() === "#000000") {
    merged.fontColor = DEFAULT_LYRIC_SETTINGS.fontColor;
  }
  if (!["left", "center", "right"].includes(merged.textAlign)) {
    merged.textAlign = DEFAULT_LYRIC_SETTINGS.textAlign;
  }

  merged.fontSize = clamp(Math.round(merged.fontSize), 12, 120);
  merged.isHollow = merged.isHollow === true;
  merged.isBold = merged.isBold !== false;

  return merged;
}

function parseLrcToSlides(title: string, lrcText: string): LyricSlide[] {
  const lines = lrcText
    .split("\n")
    .map((line) => line.replace(/\[.*?\]/g, "").trim())
    .filter(Boolean);

  const displayTitle = title.startsWith("《") ? title : `《${title}》`;

  if (!lines.length) {
    return [{ type: "title", content: displayTitle }, { type: "lyric", content: "纯音乐 / 无歌词文本" }];
  }

  const slides: LyricSlide[] = [{ type: "title", content: displayTitle }];
  const linesPerSlide = 4;

  for (let i = 0; i < lines.length; i += linesPerSlide) {
    slides.push({ type: "lyric", content: lines.slice(i, i + linesPerSlide).join("\n") });
  }

  return slides;
}

export function SheetDisplay({ song }: SheetDisplayProps) {
  const router = useRouter();
  const {
    currentPage,
    nextPage,
    prevPage,
    setPage,
    setTotalPages,
    showControls,
    mode,
    setMode,
  } = usePresentationStore();

  const { data: sheets } = useSWR<ApprovedSheetResponse>(
    `/sheets?song_id=${song.id}&status=approved`,
    fetcher
  );

  const { data: presentationData, mutate: refreshPresentation } = useSWR<PresentationResponse>(
    `/songs/${song.id}/presentation`,
    fetcher
  );

  const pages = useMemo(() => {
    if (!sheets?.items) return [] as SheetPage[];
    const allPages: SheetPage[] = [];
    for (const sheet of sheets.items) {
      if (sheet.file_urls?.length) {
        for (const file of sheet.file_urls) {
          allPages.push({ url: file.url, type: file.type });
          allPages.push({ url: file.url, type: file.type });
        }
      } else if (sheet.file_url) {
        allPages.push({ url: sheet.file_url, type: "image/png" });
        allPages.push({ url: sheet.file_url, type: "image/png" });
      }
    }
    return allPages;
  }, [sheets]);

  const lyricSlides = useMemo(() => {
    // Check if there are actual lyrics in slides (not just title)
    const fromApi = (presentationData?.slides || []).filter((slide) => typeof slide.content === "string");
    const hasLyricsContent = fromApi.some(s => s.type === "lyric");
    
    if (hasLyricsContent) return fromApi;

    if (presentationData?.lrc && presentationData.lrc.trim()) {
      return parseLrcToSlides(song.title || "", presentationData.lrc);
    }

    const title = song.title || "";
    const fallbackTitle = title.startsWith("《") ? title : `《${title}》`;
    return [
      { type: "title", content: fallbackTitle },
      { type: "lyric", content: "暂无歌词" },
    ];
  }, [presentationData?.lrc, presentationData?.slides, song.title]);

  const [transformsBySong, setTransformsBySong] = useState<Record<string, SheetTransformState>>({});
  const [lockedBySong, setLockedBySong] = useState<Record<string, boolean>>({});
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [glassOpacity, setGlassOpacity] = useState(65);
  const [fullscreen, setFullscreen] = useState(false);
  const [bgSource, setBgSource] = useState(DEFAULT_BG);
  const [bgVisible, setBgVisible] = useState(true);
  const [lyricSettings, setLyricSettings] = useState<LyricSettings>(DEFAULT_LYRIC_SETTINGS);

  const [draftMode, setDraftMode] = useState<PresentationMode>(mode);
  const [draftBgSource, setDraftBgSource] = useState(DEFAULT_BG);
  const [draftGlassOpacity, setDraftGlassOpacity] = useState(65);
  const [draftLyricSettings, setDraftLyricSettings] = useState<LyricSettings>(DEFAULT_LYRIC_SETTINGS);

  const [hydrated, setHydrated] = useState(false);
  const [editingLyrics, setEditingLyrics] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    setTransformsBySong(parseStoredTransforms(localStorage.getItem(STORAGE_TRANSFORMS)));
    setLockedBySong(parseStoredLocks(localStorage.getItem(STORAGE_LOCKS)));
    setBgSource(parseStoredBackground(localStorage.getItem(STORAGE_BG)));

    const storedOpacity = Number.parseInt(localStorage.getItem(STORAGE_GLASS_OPACITY) || "", 10);
    if (Number.isFinite(storedOpacity)) {
      setGlassOpacity(clamp(storedOpacity, 0, 100));
    }

    const storedMode = localStorage.getItem(STORAGE_GLOBAL_MODE);
    if (storedMode === "sheet" || storedMode === "lyrics") {
      setMode(storedMode);
    }

    const storedLyricSettings = localStorage.getItem(STORAGE_GLOBAL_LYRIC_SETTINGS);
    if (storedLyricSettings) {
      try {
        const parsed = JSON.parse(storedLyricSettings) as Partial<LyricSettings>;
        setLyricSettings(normalizeLyricSettings(parsed));
      } catch {
        setLyricSettings(DEFAULT_LYRIC_SETTINGS);
      }
    }

    setFullscreen(isFullscreen());
    setHydrated(true);
  }, [setMode]);

  const persistTransforms = useCallback((next: Record<string, SheetTransformState>) => {
    if (typeof window === "undefined") return;
    localStorage.setItem(STORAGE_TRANSFORMS, JSON.stringify(next));
  }, []);

  const persistLocks = useCallback((next: Record<string, boolean>) => {
    if (typeof window === "undefined") return;
    localStorage.setItem(STORAGE_LOCKS, JSON.stringify(next));
  }, []);

  useEffect(() => {
    const handleFullscreen = () => setFullscreen(isFullscreen());
    document.addEventListener("fullscreenchange", handleFullscreen);
    return () => document.removeEventListener("fullscreenchange", handleFullscreen);
  }, []);

  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    localStorage.setItem(STORAGE_BG, JSON.stringify({ type: "image", value: bgSource }));
  }, [bgSource, hydrated]);

  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    localStorage.setItem(STORAGE_GLASS_OPACITY, String(glassOpacity));
  }, [glassOpacity, hydrated]);

  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    localStorage.setItem(STORAGE_GLOBAL_MODE, mode);
  }, [mode, hydrated]);

  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    localStorage.setItem(STORAGE_GLOBAL_LYRIC_SETTINGS, JSON.stringify(lyricSettings));
  }, [lyricSettings, hydrated]);

  useEffect(() => {
    setTransformsBySong((prev) => {
      if (prev[song.id]) return prev;
      const next = { ...prev, [song.id]: defaultTransformState() };
      if (hydrated) persistTransforms(next);
      return next;
    });
  }, [hydrated, persistTransforms, song.id]);

  const effectiveMode: PresentationMode = settingsOpen ? draftMode : mode;
  const effectiveBgSource = settingsOpen ? draftBgSource : bgSource;
  const effectiveGlassOpacity = settingsOpen ? draftGlassOpacity : glassOpacity;
  const effectiveLyricSettings = settingsOpen ? draftLyricSettings : lyricSettings;

  const totalPagesForMode =
    effectiveMode === "lyrics"
      ? Math.max(1, lyricSlides.length)
      : Math.max(1, pages.length || 1);

  useEffect(() => {
    setTotalPages(totalPagesForMode);
    if (currentPage >= totalPagesForMode) {
      setPage(totalPagesForMode - 1);
    }
  }, [currentPage, setPage, setTotalPages, totalPagesForMode]);

  const currentFile = pages[currentPage];
  const activeHalf: HalfKey = currentPage % 2 === 0 ? "top" : "bottom";
  const transforms = transformsBySong[song.id] || defaultTransformState();
  const isLocked = Boolean(lockedBySong[song.id]);
  const activeTransform = transforms[activeHalf];
  const offset = activeTransform.offsetVh;
  const zoom = activeTransform.zoom;

  const updateActiveTransform = useCallback(
    (updater: (current: SheetTransform) => SheetTransform) => {
      if (isLocked || effectiveMode !== "sheet") return;
      setTransformsBySong((prev) => {
        const currentSong = prev[song.id] || defaultTransformState();
        const current = currentSong[activeHalf];
        const nextCurrent = updater(current);
        const nextSong = { ...currentSong, [activeHalf]: nextCurrent };
        const next = { ...prev, [song.id]: nextSong };
        if (hydrated) persistTransforms(next);
        return next;
      });
    },
    [activeHalf, effectiveMode, hydrated, isLocked, persistTransforms, song.id]
  );

  const resetActiveTransform = useCallback(() => {
    if (isLocked || effectiveMode !== "sheet") return;
    setTransformsBySong((prev) => {
      const currentSong = prev[song.id] || defaultTransformState();
      const nextSong = {
        ...currentSong,
        [activeHalf]: { offsetVh: 0, zoom: 1 },
      };
      const next = { ...prev, [song.id]: nextSong };
      if (hydrated) persistTransforms(next);
      return next;
    });
  }, [activeHalf, effectiveMode, hydrated, isLocked, persistTransforms, song.id]);

  const toggleSongLock = useCallback(() => {
    setLockedBySong((prev) => {
      const next = { ...prev, [song.id]: !prev[song.id] };
      if (hydrated) persistLocks(next);
      return next;
    });
  }, [hydrated, persistLocks, song.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen) return;
      switch (e.key) {
        case "w":
        case "W":
          if (mode !== "sheet") return;
          e.preventDefault();
          updateActiveTransform((current) => ({ ...current, offsetVh: current.offsetVh - STEP_VH }));
          break;
        case "s":
        case "S":
          if (mode !== "sheet") return;
          e.preventDefault();
          updateActiveTransform((current) => ({ ...current, offsetVh: current.offsetVh + STEP_VH }));
          break;
        case "r":
        case "R":
          if (mode !== "sheet") return;
          e.preventDefault();
          resetActiveTransform();
          break;
        case "+":
        case "=":
          if (mode !== "sheet") return;
          e.preventDefault();
          updateActiveTransform((current) => ({
            ...current,
            zoom: clamp(current.zoom + ZOOM_STEP, MIN_ZOOM, MAX_ZOOM),
          }));
          break;
        case "-":
        case "_":
          if (mode !== "sheet") return;
          e.preventDefault();
          updateActiveTransform((current) => ({
            ...current,
            zoom: clamp(current.zoom - ZOOM_STEP, MIN_ZOOM, MAX_ZOOM),
          }));
          break;
        case "Escape":
          if (isFullscreen()) {
            void toggleFullscreen();
          } else {
            setSettingsOpen(false);
          }
          break;
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mode, resetActiveTransform, settingsOpen, updateActiveTransform]);

  const openSettings = () => {
    setDraftMode(mode);
    setDraftBgSource(bgSource);
    setDraftGlassOpacity(glassOpacity);
    setDraftLyricSettings(lyricSettings);
    setSettingsOpen(true);
  };

  const closeSettings = (save: boolean) => {
    if (save) {
      setMode(draftMode);
      setBgSource(draftBgSource);
      setGlassOpacity(clamp(draftGlassOpacity, 0, 100));
      setLyricSettings(normalizeLyricSettings(draftLyricSettings));
    }
    setSettingsOpen(false);
  };

  const updateDraftLyric = <K extends keyof LyricSettings>(key: K, value: LyricSettings[K]) => {
    setDraftLyricSettings((prev) => normalizeLyricSettings({ ...prev, [key]: value }));
  };

  const glassAlpha = effectiveGlassOpacity / 100;
  const currentSheetPage = Math.floor(currentPage / 2) + 1;
  const totalSheetPages = Math.max(1, Math.ceil(pages.length / 2));
  const currentLyricPage = Math.min(currentPage + 1, Math.max(1, lyricSlides.length));

  const lyricSlide = lyricSlides[currentPage] || lyricSlides[0];
  const lyricContent = lyricSlide?.content || "暂无歌词";
  const lyricIsTitle = lyricSlide?.type === "title";

  const lyricContainerStyle: CSSProperties = {
    fontFamily: effectiveLyricSettings.fontFamily,
    fontSize: `${effectiveLyricSettings.fontSize}px`,
    textAlign: effectiveLyricSettings.textAlign,
    fontWeight: effectiveLyricSettings.isBold ? 900 : 400,
    color: effectiveLyricSettings.isHollow ? "transparent" : effectiveLyricSettings.fontColor,
    WebkitTextStroke: effectiveLyricSettings.isHollow ? `2px ${effectiveLyricSettings.fontColor}` : "0",
    textShadow: effectiveLyricSettings.isHollow
      ? "0 4px 6px rgba(0,0,0,0.3)"
      : "0 2px 4px rgba(0,0,0,0.35)",
  };

  const barOpacityClass = showControls ? "opacity-100" : "opacity-0";
  const glassClass = "bg-black/60 backdrop-blur-xl border border-white/15 shadow-lg";
  const buttonClass =
    "border border-white/20 bg-black/40 backdrop-blur-md text-white rounded-md px-3 py-1.5 cursor-pointer transition-all hover:bg-black/60 hover:border-white/50 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 text-xs font-medium shadow-sm";

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      style={{ background: bgVisible ? "transparent" : "#eee" }}
    >
      <img
        src={effectiveBgSource}
        alt="Background"
        className="absolute inset-0 w-full h-full object-cover opacity-85 pointer-events-none"
        onLoad={() => setBgVisible(true)}
        onError={() => setBgVisible(false)}
      />

      <div
        className="absolute z-0 pointer-events-none rounded-2xl border border-white/70"
        style={{
          top: "3vh",
          left: "3vw",
          right: "3vw",
          bottom: "3vh",
          background: `linear-gradient(135deg, rgba(255, 255, 255, ${glassAlpha}), rgba(255, 255, 255, ${glassAlpha * 0.7}))`,
          backdropFilter: "blur(5px)",
          boxShadow: "0 16px 48px -4px rgba(0, 0, 0, 0.1), inset 0 0 0 1px rgba(255, 255, 255, 0.5)",
        }}
      />

      <div
        className="absolute overflow-hidden rounded-2xl"
        style={{ top: "3vh", left: "3vw", right: "3vw", bottom: "3vh" }}
      >
        <div className={`${effectiveMode === "sheet" ? "block" : "hidden"} w-full h-full`}>
          {currentFile ? (
            <img
              src={currentFile.url}
              alt="Sheet"
              className="absolute left-1/2 origin-top mix-blend-multiply z-10 max-w-none"
              style={{
                height: "200vh",
                width: "auto",
                filter: SHEET_BASE_FILTER,
                transform: `translateX(-50%) scale(${zoom})`,
                top:
                  activeHalf === "top"
                    ? `calc(${offset}vh)`
                    : `calc(-100vh * ${zoom} + ${offset}vh)`,
                // transition: "transform 0.1s ease-out, top 0.1s ease-out",
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-600 text-lg">暂无歌谱</div>
          )}
        </div>

        <div
          className={`${effectiveMode === "lyrics" ? "flex" : "hidden"} w-full h-full items-center justify-center px-10`}
          style={lyricContainerStyle}
        >
          {lyricIsTitle ? (
            <div className="text-center" style={{ whiteSpace: "normal" }}>
              {(() => {
                const parts = lyricContent
                  .split("\n")
                  .map((line) => line.trim())
                  .filter(Boolean);
                const titleStr = song.title || "";
                const title = parts[0] || (titleStr.startsWith("《") ? titleStr : `《${titleStr}》`);
                const credits = parts.slice(1);
                const titleSize = Math.max(28, effectiveLyricSettings.fontSize * 1.5);
                const creditSize = Math.max(18, titleSize * 0.45);
                return (
                  <>
                    <div
                      style={{
                        fontSize: `${titleSize}px`,
                        padding: "8px 22px",
                        letterSpacing: 1,
                        display: "inline-block",
                        fontWeight: 900,
                      }}
                    >
                      {title}
                    </div>
                    {credits.length > 0 && (
                      <div
                        style={{
                          marginTop: 18,
                          fontSize: `${creditSize}px`,
                          opacity: 0.9,
                          textShadow: "0 2px 4px rgba(0,0,0,0.35)",
                        }}
                      >
                        {credits.map((credit) => (
                          <div key={credit}>{credit}</div>
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          ) : (
            <div
              className="leading-relaxed"
              style={{
                whiteSpace: "pre-wrap",
                width: "100%",
              }}
            >
              {lyricContent}
            </div>
          )}
        </div>
      </div>

      <button
        onClick={prevPage}
        className={`absolute left-4 top-1/2 -translate-y-1/2 z-30 rounded-full w-11 h-11 flex items-center justify-center text-white ${glassClass} transition-opacity duration-500 ${barOpacityClass}`}
        aria-label="上一页"
      >
        <ChevronLeftIcon size={22} />
      </button>
      <button
        onClick={nextPage}
        className={`absolute right-4 top-1/2 -translate-y-1/2 z-30 rounded-full w-11 h-11 flex items-center justify-center text-white ${glassClass} transition-opacity duration-500 ${barOpacityClass}`}
        aria-label="下一页"
      >
        <ChevronRightIcon size={22} />
      </button>

      <div
        className={`absolute top-5 right-5 z-40 flex items-center gap-2 transition-opacity duration-500 ${barOpacityClass}`}
      >
        {effectiveMode === "lyrics" && (
          <button className={buttonClass} onClick={() => setEditingLyrics(true)}>
            <FileTextIcon size={14} />
            编辑歌词
          </button>
        )}
        <button className={buttonClass} onClick={openSettings}>
          <SettingsIcon size={14} />
          设置
        </button>
        <button
          className={buttonClass}
          onClick={() => {
            if (isFullscreen()) void toggleFullscreen();
            if (window.history.length > 1) {
              router.back();
              return;
            }
            router.push("/tab");
          }}
        >
          <XIcon size={14} />
          退出演示
        </button>
        <button className={buttonClass} onClick={() => void toggleFullscreen()}>
          {fullscreen ? <MinimizeIcon size={14} /> : <MaximizeIcon size={14} />}
          {fullscreen ? "退出全屏" : "全屏"}
        </button>
      </div>

      {editingLyrics && (
        <LyricsEditor
          songId={song.id}
          initialLyrics={(() => {
            // Priority:
            // 1. Existing plain text lyrics (from slides, joined)
            // 2. Converted LRC (stripped timestamps)
            // 3. Empty string
            
            const fromSlides = presentationData?.slides?.filter(s => s.type === "lyric").map(s => s.content).join("\n\n");
            if (fromSlides && fromSlides.trim()) return fromSlides;

            if (presentationData?.lrc && presentationData.lrc.trim()) {
              // Strip LRC tags [00:00.00]
              return presentationData.lrc
                .split("\n")
                .map(line => line.replace(/\[.*?\]/g, "").trim())
                .filter(Boolean)
                .join("\n");
            }
            
            return "";
          })()}
          onClose={() => setEditingLyrics(false)}
          onSuccess={() => refreshPresentation()}
        />
      )}

      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => closeSettings(false)}
        >
          <div
            className="w-full max-w-[520px] max-h-[85vh] overflow-y-auto rounded-xl border border-white/10 bg-slate-800 text-white p-5 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">演示设置</h2>
              <button
                type="button"
                className="text-xl text-white/60 hover:text-white"
                onClick={() => closeSettings(false)}
              >
                ×
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-white/65">显示模式</h3>
              <div className="flex gap-2 bg-slate-700 rounded-lg p-1">
                <button
                  type="button"
                  onClick={() => setDraftMode("sheet")}
                  className={`flex-1 py-2 rounded-md text-sm ${
                    draftMode === "sheet" ? "bg-violet-600 font-semibold" : "text-white/70"
                  }`}
                >
                  歌谱模式
                </button>
                <button
                  type="button"
                  onClick={() => setDraftMode("lyrics")}
                  className={`flex-1 py-2 rounded-md text-sm ${
                    draftMode === "lyrics" ? "bg-violet-600 font-semibold" : "text-white/70"
                  }`}
                >
                  歌词模式
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-white/65">背景图片</h3>
              <div className="grid grid-cols-3 gap-2">
                {BACKGROUND_OPTIONS.map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    className={`relative aspect-video overflow-hidden rounded-md border-2 transition-colors ${
                      draftBgSource === bg ? "border-violet-600" : "border-transparent hover:border-white/50"
                    }`}
                    onClick={() => setDraftBgSource(bg)}
                  >
                    <img src={bg} alt="背景" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-white/65">窗口透明度</h3>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={draftGlassOpacity}
                  onChange={(e) => setDraftGlassOpacity(Number(e.target.value))}
                  className="flex-1 accent-violet-600"
                />
                <span className="w-12 text-right text-sm">{draftGlassOpacity}%</span>
              </div>
            </div>

            {draftMode === "lyrics" && (
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-white/65">歌词样式</h3>

                <div className="flex items-center gap-3">
                  <label className="w-14 text-sm text-white/80">字体</label>
                  <select
                    value={draftLyricSettings.fontFamily}
                    onChange={(e) => updateDraftLyric("fontFamily", e.target.value)}
                    className="flex-1 rounded-md border border-white/20 bg-slate-700 px-2 py-1.5 text-sm"
                  >
                    <option value="Microsoft YaHei">微软雅黑</option>
                    <option value="sans-serif">默认黑体</option>
                    <option value="'Songti SC', serif">宋体</option>
                    <option value="'Kaiti SC', cursive">楷体</option>
                    <option value="system-ui">系统字体</option>
                  </select>
                </div>

                <div className="flex items-center gap-3">
                  <label className="w-14 text-sm text-white/80">大小</label>
                  <input
                    type="number"
                    min={12}
                    max={120}
                    value={draftLyricSettings.fontSize}
                    onChange={(e) => updateDraftLyric("fontSize", Number(e.target.value))}
                    className="flex-1 rounded-md border border-white/20 bg-slate-700 px-2 py-1.5 text-sm"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <label className="w-14 text-sm text-white/80">颜色</label>
                  <input
                    type="color"
                    value={draftLyricSettings.fontColor}
                    onChange={(e) => updateDraftLyric("fontColor", e.target.value)}
                    className="h-9 w-10 rounded-md border border-white/20 bg-transparent"
                  />
                </div>

                <div className="flex items-center gap-5 text-sm text-white/85">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftLyricSettings.isBold}
                      onChange={(e) => updateDraftLyric("isBold", e.target.checked)}
                    />
                    加粗
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftLyricSettings.isHollow}
                      onChange={(e) => updateDraftLyric("isHollow", e.target.checked)}
                    />
                    镂空效果
                  </label>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => closeSettings(false)}
                className="px-4 py-2 rounded-md text-sm border border-white/20 bg-white/10 hover:bg-white/20"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => closeSettings(true)}
                className="px-4 py-2 rounded-md text-sm bg-violet-600 hover:bg-violet-700"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}

      <div
        className={`absolute bottom-[calc(3vh+15px)] right-[calc(3vw+15px)] z-20 px-3 py-1.5 rounded-lg text-xs text-white transition-opacity duration-500 ${glassClass} ${barOpacityClass}`}
      >
        {effectiveMode === "sheet" ? (
          <>
            <span className="font-bold">{song.title}</span>
            <span className="opacity-80 mx-1">
              ({currentSheetPage}/{totalSheetPages})
            </span>
            <span className="opacity-60">· {activeHalf === "top" ? "上半" : "下半"}</span>
          </>
        ) : (
          <>
            <span className="font-bold">《{song.title}》</span>
            <span className="opacity-80 mx-1">
              {currentLyricPage}/{Math.max(1, lyricSlides.length)}
            </span>
          </>
        )}
      </div>

      {effectiveMode === "sheet" && (
        <div
          className={`absolute bottom-5 left-5 text-white flex items-center gap-2.5 z-20 p-2 rounded-xl transition-opacity duration-500 ${glassClass} ${barOpacityClass}`}
          title="快捷键: W/S 上下移, R 复位, +/- 缩放"
        >
          <button
            className={buttonClass}
            onClick={() =>
              updateActiveTransform((current) => ({ ...current, offsetVh: current.offsetVh - STEP_VH }))
            }
            disabled={isLocked}
          >
            <ArrowUpIcon size={14} /> 上移 (W)
          </button>
          <button
            className={buttonClass}
            onClick={() =>
              updateActiveTransform((current) => ({ ...current, offsetVh: current.offsetVh + STEP_VH }))
            }
            disabled={isLocked}
          >
            <ArrowDownIcon size={14} /> 下移 (S)
          </button>
          <button className={buttonClass} onClick={resetActiveTransform} disabled={isLocked}>
            <RefreshCwIcon size={14} /> 复位 (R)
          </button>

          <span className="min-w-[90px] text-center text-xs tabular-nums font-mono">
            偏移: {offset >= 0 ? "+" : ""}
            {offset.toFixed(1)}vh
          </span>

          <div className="w-px h-4 bg-white/20 mx-1" />

          <button
            className={buttonClass}
            onClick={() =>
              updateActiveTransform((current) => ({
                ...current,
                zoom: clamp(current.zoom + ZOOM_STEP, MIN_ZOOM, MAX_ZOOM),
              }))
            }
            disabled={isLocked}
          >
            <ZoomInIcon size={14} /> 放大 (+)
          </button>
          <button
            className={buttonClass}
            onClick={() =>
              updateActiveTransform((current) => ({
                ...current,
                zoom: clamp(current.zoom - ZOOM_STEP, MIN_ZOOM, MAX_ZOOM),
              }))
            }
            disabled={isLocked}
          >
            <ZoomOutIcon size={14} /> 缩小 (-)
          </button>

          <span className="min-w-[80px] text-center text-xs tabular-nums font-mono">缩放: {zoom.toFixed(2)}×</span>

          <div className="w-px h-4 bg-white/20 mx-1" />

          <button
            className={`${buttonClass} ${isLocked ? "bg-red-500/50 border-red-500/80 hover:bg-red-500/60" : ""}`}
            onClick={toggleSongLock}
            title="仅锁定当前歌曲的偏移和缩放"
          >
            {isLocked ? <LockIcon size={14} /> : <UnlockIcon size={14} />}
            {isLocked ? "已锁定" : "锁定"}
          </button>
        </div>
      )}
    </div>
  );
}
