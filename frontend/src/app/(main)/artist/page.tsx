"use client";

import useSWR from "swr";
import { fetcher, Artist } from "@/lib/api";
import { ArtistCard } from "@/components/ui/Cards";
import { useState } from "react";

const LETTERS = ["#", ...Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i))];

export default function ArtistListPage() {
  const [letter, setLetter] = useState("");
  const { data, isLoading } = useSWR<{ items: Artist[] }>(
    `/artists?${new URLSearchParams({ limit: "80", ...(letter ? { letter } : {}) })}`,
    fetcher
  );
  const artists = data?.items || [];

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold">歌手</h1>

      <div className="flex flex-wrap gap-1">
        <button
          onClick={() => setLetter("")}
          className={`px-3 h-8 text-xs rounded-lg transition-colors ${
            letter === "" ? "bg-[var(--brand)] text-white" : "bg-[var(--card-bg)] text-[var(--muted)] hover:bg-[var(--border)]"
          }`}
        >
          全部
        </button>
        {LETTERS.map((l) => (
          <button key={l} onClick={() => setLetter(letter === l ? "" : l)}
            className={`w-8 h-8 text-xs rounded-lg transition-colors ${
              letter === l ? "bg-[var(--brand)] text-white" : "bg-[var(--card-bg)] text-[var(--muted)] hover:bg-[var(--border)]"
            }`}>
            {l}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex flex-wrap gap-6 animate-pulse">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <div className="w-20 h-20 rounded-full bg-[var(--card-bg)]" />
              <div className="h-3 w-16 bg-[var(--card-bg)] rounded" />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-6">
          {artists.map((artist) => <ArtistCard key={artist.id} artist={artist} />)}
        </div>
      )}
    </div>
  );
}
