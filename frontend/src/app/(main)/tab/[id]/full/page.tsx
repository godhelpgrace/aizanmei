"use client";

import useSWR from "swr";
import { fetcher, Sheet } from "@/lib/api";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeftIcon, MaximizeIcon, MinimizeIcon } from "lucide-react";
import { useState } from "react";

export default function SheetFullPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "";
  const { data: sheet, isLoading } = useSWR<Sheet>(id ? `/sheets/${id}` : null, fetcher);
  const [fullscreen, setFullscreen] = useState(false);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
      setFullscreen(true);
    } else {
      await document.exitFullscreen();
      setFullscreen(false);
    }
  };

  if (isLoading) {
    return <div className="min-h-screen bg-black text-white flex items-center justify-center">加载中...</div>;
  }

  if (!sheet) {
    return <div className="min-h-screen bg-black text-white flex items-center justify-center">歌谱不存在</div>;
  }

  const pageUrls = sheet.file_urls?.map((f) => f.url) || (sheet.file_url ? [sheet.file_url] : []);

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="sticky top-0 z-20 backdrop-blur bg-black/60 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href={`/tab/${sheet.id}`} className="p-2 rounded-lg hover:bg-white/10" title="返回详情">
              <ArrowLeftIcon size={18} />
            </Link>
            <div>
              <p className="font-semibold">{sheet.title}</p>
              <p className="text-xs text-white/60">全屏看谱 · {sheet.category}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="px-3 py-1.5 rounded-lg border border-white/20 hover:bg-white/10 text-sm flex items-center gap-1.5"
          >
            {fullscreen ? <MinimizeIcon size={16} /> : <MaximizeIcon size={16} />}
            {fullscreen ? "退出全屏" : "全屏"}
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-5 space-y-4">
        {pageUrls.length === 0 ? (
          <div className="text-center text-white/70 py-24">暂无歌谱图片</div>
        ) : (
          pageUrls.map((url, index) => (
            <div key={url + index} className="bg-white rounded-lg overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`${sheet.title}-${index + 1}`} className="w-full h-auto" />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
