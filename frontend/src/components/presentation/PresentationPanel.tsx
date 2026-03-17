"use client";

import { useEffect, useRef, useState } from "react";
import { usePresentationQueueStore } from "@/stores/presentationQueueStore";
import { useRouter } from "next/navigation";
import { GripVerticalIcon, MinusIcon, PlayIcon, SettingsIcon, XIcon, ListVideo } from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";

export function PresentationPanel() {
  const {
    items,
    isOpen,
    removeItem,
    clear,
    setMode,
    setPanelOpen,
    moveItem,
    defaultMode,
    setDefaultMode,
  } = usePresentationQueueStore();
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement | null>(null);
  const settingsBtnRef = useRef<HTMLButtonElement | null>(null);
  const dragIndexRef = useRef<number | null>(null);

  const hasItems = items.length > 0;

  const handleStart = () => {
    if (!hasItems) return;
    router.push(`/presentation?source=queue`);
  };

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (!settingsOpen) return;
      const target = event.target as Node;
      if (settingsRef.current?.contains(target)) return;
      if (settingsBtnRef.current?.contains(target)) return;
      setSettingsOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [settingsOpen]);

  const onDragStart = (index: number) => {
    dragIndexRef.current = index;
  };

  const onDragOver = (overIndex: number) => {
    const fromIndex = dragIndexRef.current;
    if (fromIndex === null || fromIndex === overIndex) return;
    moveItem(fromIndex, overIndex);
    dragIndexRef.current = overIndex;
  };

  const onDragEnd = () => {
    dragIndexRef.current = null;
  };

  const buildContent = (item: (typeof items)[number]) => {
    const hasLyrics = item.data.has_lrc || item.data.has_lyrics_text;
    const hasSheet = item.data.has_sheet;
    if (item.mode === "lyrics") {
      if (!hasLyrics) return <span className="text-slate-400">暂无歌词</span>;
      return (
        <Link href={`/song/${item.id}`} className="text-violet-700 font-semibold hover:text-violet-800">
          查看歌词
        </Link>
      );
    }
    if (!hasSheet) return <span className="text-slate-400">暂无歌谱</span>;
    return (
      <Link href={`/song/${item.id}`} className="text-violet-700 font-semibold hover:text-violet-800">
        查看歌谱
      </Link>
    );
  };

  if (!hasItems) return null;

  if (!isOpen) {
    return (
      <motion.button
        drag
        dragMomentum={false}
        onClick={() => setPanelOpen(true)}
        className="fixed z-50 px-5 py-2.5 rounded-full bg-violet-600 text-white shadow-lg hover:bg-violet-700 cursor-grab active:cursor-grabbing flex items-center gap-2"
        style={{ bottom: "100px", right: "24px" }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <ListVideo size={18} />
        <span>演示列表</span>
      </motion.button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 w-80 bg-white/95 text-gray-800 rounded-[14px] border border-black/10 shadow-2xl backdrop-blur-md flex flex-col overflow-visible">

      <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-200 rounded-t-[14px]">
        <span className="font-semibold text-sm">
          演示列表 <span className="text-slate-400 font-normal">({items.length})</span>
        </span>
        <div className="flex items-center gap-1">
          <button
            ref={settingsBtnRef}
            onClick={() => setSettingsOpen((v) => !v)}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-black/5 rounded"
            title="设置"
          >
            <SettingsIcon size={16} />
          </button>
          <button
            onClick={() => setIsCollapsed((v) => !v)}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-black/5 rounded"
            title="最小化"
          >
            <MinusIcon size={16} />
          </button>
          <button
            onClick={() => setPanelOpen(false)}
            className="p-1.5 text-slate-500 hover:text-rose-500 hover:bg-rose-50 rounded"
            title="关闭"
          >
            <XIcon size={16} />
          </button>
        </div>
      </div>

      {settingsOpen && (
        <div
          ref={settingsRef}
          className="absolute top-12 right-3 bg-white border border-slate-200 rounded-lg p-3 shadow-lg w-40 z-50"
        >
          <div className="text-xs font-bold text-slate-500 mb-2">默认演示模式</div>
          <div className="flex bg-slate-100 rounded p-1 gap-1">
            <button
              onClick={() => {
                setDefaultMode("sheet");
                setSettingsOpen(false);
              }}
              className={`flex-1 text-xs py-1.5 px-3 rounded transition-all ${
                defaultMode === "sheet" ? "bg-white text-violet-600 shadow-sm font-semibold" : "text-slate-500 hover:bg-black/5"
              }`}
            >
              歌谱
            </button>
            <button
              onClick={() => {
                setDefaultMode("lyrics");
                setSettingsOpen(false);
              }}
              className={`flex-1 text-xs py-1.5 px-3 rounded transition-all ${
                defaultMode === "lyrics" ? "bg-white text-violet-600 shadow-sm font-semibold" : "text-slate-500 hover:bg-black/5"
              }`}
            >
              歌词
            </button>
          </div>
        </div>
      )}

      {!isCollapsed && (
        <>
          <div className="p-3 overflow-y-auto flex-1">
            <ul className="space-y-2">
              {items.map((item, index) => (
                <li
                  key={item.id}
                  draggable
                  onDragStart={() => onDragStart(index)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    onDragOver(index);
                  }}
                  onDragEnd={onDragEnd}
                  className="bg-white border border-slate-200 rounded-lg shadow-sm px-2.5 py-2 text-sm flex gap-2"
                >
                  <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-slate-300 flex items-center">
                        <GripVerticalIcon size={14} />
                      </span>
                      <span className="flex-1 truncate text-slate-800">{index + 1}. {item.data.title}</span>
                    </div>
                    <div className="bg-slate-50 border border-dashed border-slate-200 rounded px-2 py-1 text-xs text-slate-600 flex items-center gap-2">
                      {buildContent(item)}
                    </div>
                  </div>
                  <div className="flex flex-col items-end justify-between gap-2">
                    <div className="flex bg-slate-100 rounded-md p-0.5 gap-1">
                      <button
                        onClick={() => setMode(item.id, "sheet")}
                        className={`px-2 py-0.5 text-[11px] rounded ${
                          item.mode === "sheet" ? "bg-white text-violet-600 shadow-sm font-semibold" : "text-slate-500 hover:bg-black/5"
                        }`}
                      >
                        歌谱
                      </button>
                      <button
                        onClick={() => setMode(item.id, "lyrics")}
                        className={`px-2 py-0.5 text-[11px] rounded ${
                          item.mode === "lyrics" ? "bg-white text-violet-600 shadow-sm font-semibold" : "text-slate-500 hover:bg-black/5"
                        }`}
                      >
                        歌词
                      </button>
                    </div>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-rose-500 text-xs px-2 py-0.5 rounded hover:bg-rose-50"
                    >
                      删除
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 rounded-b-[14px] flex justify-end gap-2">
            <button
              onClick={clear}
              className="px-3 py-1.5 text-xs text-slate-600 border border-slate-200 rounded-md bg-white hover:bg-slate-50"
            >
              清空
            </button>
            <button
              onClick={handleStart}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-md shadow-sm flex items-center gap-1.5"
            >
              <PlayIcon size={12} /> 开始演示
            </button>
          </div>
        </>
      )}
    </div>
  );
}
