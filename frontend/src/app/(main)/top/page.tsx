"use client";

import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import Link from "next/link";
import { fetcher, SongListItem, Album, Artist, Sheet } from "@/lib/api";
import { SongList } from "@/components/songs/SongList";
import { TrophyIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";

const RANK_TYPES = [
  { key: "songs", label: "歌曲榜" },
  { key: "albums", label: "专辑榜" },
  { key: "artists", label: "歌手榜" },
  { key: "sheets", label: "歌谱榜" },
] as const;

const SONG_PERIODS = [
  { key: "today", label: "今日榜", endpoint: "/rankings/songs/today" },
  { key: "yesterday", label: "昨日榜", endpoint: "/rankings/songs/yesterday" },
  { key: "week", label: "周榜", endpoint: "/rankings/songs/week" },
  { key: "all", label: "总榜", endpoint: "/rankings/songs/all" },
  { key: "new", label: "新歌榜", endpoint: "/rankings/songs/new" },
] as const;

export default function RankingsPage() {
  const searchParams = useSearchParams();
  const [rankType, setRankType] = useState<(typeof RANK_TYPES)[number]["key"]>("songs");
  const [songPeriod, setSongPeriod] = useState<(typeof SONG_PERIODS)[number]>(SONG_PERIODS[0]);

  useEffect(() => {
    const period = (searchParams.get("period") || "").toLowerCase();
    const found = SONG_PERIODS.find((item) => item.key === period);
    if (found) setSongPeriod(found);
  }, [searchParams]);

  const endpoint = useMemo(() => {
    if (rankType === "songs") return songPeriod.endpoint;
    if (rankType === "albums") return "/rankings/albums";
    if (rankType === "artists") return "/rankings/artists";
    return "/rankings/sheets";
  }, [rankType, songPeriod.endpoint]);

  const { data, isLoading } = useSWR(endpoint, fetcher);

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="space-y-2 animate-pulse">
          {[...Array(10)].map((_, i) => <div key={i} className="h-12 bg-[var(--card-bg)] rounded-lg" />)}
        </div>
      );
    }

    if (!Array.isArray(data) || data.length === 0) {
      return <p className="text-center py-12 text-[var(--muted)]">暂无数据</p>;
    }

    if (rankType === "songs") {
      return <SongList songs={data as SongListItem[]} />;
    }

    if (rankType === "albums") {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(data as Album[]).map((album, idx) => (
            <Link
              href={`/album/${album.id}`}
              key={album.id}
              className="card-bg border border-[var(--border)] rounded-lg px-4 py-3 flex items-center justify-between hover:border-[var(--brand)]"
            >
              <div>
                <p className="font-semibold">{idx + 1}. {album.title}</p>
                <p className="text-sm text-[var(--muted)]">{album.artist?.name || "未知歌手"}</p>
              </div>
              <span className="text-xs text-[var(--muted)]">专辑</span>
            </Link>
          ))}
        </div>
      );
    }

    if (rankType === "artists") {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(data as Artist[]).map((artist, idx) => (
            <Link
              href={`/artist/${artist.id}`}
              key={artist.id}
              className="card-bg border border-[var(--border)] rounded-lg px-4 py-3 flex items-center justify-between hover:border-[var(--brand)]"
            >
              <div>
                <p className="font-semibold">{idx + 1}. {artist.name}</p>
                <p className="text-sm text-[var(--muted)]">{artist.song_count || 0} 首歌曲</p>
              </div>
              <span className="text-xs text-[var(--muted)]">歌手</span>
            </Link>
          ))}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {(data as Sheet[]).map((sheet, idx) => (
          <Link
            href={`/tab/${sheet.id}`}
            key={sheet.id}
            className="card-bg border border-[var(--border)] rounded-lg px-4 py-3 flex items-center justify-between hover:border-[var(--brand)]"
          >
            <div>
              <p className="font-semibold">{idx + 1}. {sheet.title}</p>
              <p className="text-sm text-[var(--muted)]">{sheet.category} · {sheet.view_count || 0} 浏览</p>
            </div>
            <span className="text-xs text-[var(--muted)]">歌谱</span>
          </Link>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <TrophyIcon size={24} className="text-[var(--brand)]" />
        <h1 className="text-2xl font-bold">排行榜</h1>
      </div>

      <div className="flex gap-2 border-b border-[var(--border)] pb-1">
        {RANK_TYPES.map((item) => (
          <button
            key={item.key}
            onClick={() => setRankType(item.key)}
            className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
              rankType === item.key
                ? "text-[var(--brand)] border-b-2 border-[var(--brand)] -mb-px"
                : "text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {rankType === "songs" && (
        <div className="flex flex-wrap gap-2">
          {SONG_PERIODS.map((period) => (
            <button
              key={period.key}
              onClick={() => setSongPeriod(period)}
              className={`px-3 py-1 rounded-full text-sm transition-colors ${
                songPeriod.key === period.key
                  ? "bg-[var(--brand)] text-white"
                  : "bg-[var(--card-bg)] text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {period.label}
            </button>
          ))}
        </div>
      )}

      {renderContent()}
    </div>
  );
}
