"use client";

import useSWR, { mutate } from "swr";
import { CheckIcon, XIcon, EyeIcon, Trash2 } from "lucide-react";
import { useState } from "react";
import { api, fetcher } from "@/lib/api";

interface SheetFile {
  url: string;
  type?: string;
}

interface PendingSheet {
  id: string;
  title: string;
  category?: string;
  created_at: string;
  file_url?: string;
  file_urls?: SheetFile[];
}

export default function AdminSheetsPage() {
  const { data, isLoading } = useSWR<PendingSheet[]>("/admin/sheets/pending", fetcher);
  const sheets = data || [];
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const toggleAll = () => {
    if (selectedIds.size === sheets.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(sheets.map(s => s.id)));
  };

  const batchDelete = async () => {
      if (!selectedIds.size) return;
      if (!confirm(`确认删除选中的 ${selectedIds.size} 张歌谱？`)) return;
      try {
          await api.admin.batchDeleteSheets(Array.from(selectedIds));
          setSelectedIds(new Set());
          mutate("/admin/sheets/pending");
      } catch {
          alert("删除失败");
      }
  };

  const approve = async (id: string) => {
    await api.post(`/admin/sheets/${id}/approve`);
    mutate("/admin/sheets/pending");
  };

  const reject = async (id: string) => {
    await api.post(`/admin/sheets/${id}/reject`);
    mutate("/admin/sheets/pending");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">歌谱审核</h1>
        {selectedIds.size > 0 && (
            <button onClick={batchDelete} className="bg-red-500 text-white hover:bg-red-600 transition px-3 py-1.5 rounded text-sm flex items-center gap-2">
                <Trash2 size={16} /> 批量删除 ({selectedIds.size})
            </button>
        )}
      </div>
      <p className="text-sm text-[var(--muted)]">{sheets.length} 条待审</p>

      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-[var(--card-bg)] rounded-xl" />)}
        </div>
      ) : sheets.length === 0 ? (
        <div className="text-center py-20 text-[var(--muted)]">
          <CheckIcon size={48} className="mx-auto mb-3 text-green-500" />
          <p>暂无待审歌谱</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-2 px-4">
              <input type="checkbox" checked={selectedIds.size === sheets.length && sheets.length > 0} onChange={toggleAll} />
              <span className="text-sm text-[var(--muted)]">全选</span>
          </div>
          {sheets.map((sheet) => (
            <div key={sheet.id}
              className="flex items-center gap-4 p-4 rounded-xl card-bg border border-[var(--border)]">
              <input type="checkbox" checked={selectedIds.has(sheet.id)} onChange={() => toggleSelect(sheet.id)} className="shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{sheet.title}</p>
                <div className="flex gap-3 text-xs text-[var(--muted)] mt-0.5">
                  <span>{sheet.category}</span>
                  <span>{new Date(sheet.created_at).toLocaleDateString("zh-CN")}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a href={sheet.file_urls?.[0]?.url || sheet.file_url} target="_blank" rel="noreferrer"
                  className="p-2 rounded-lg bg-[var(--card-bg)] text-[var(--muted)] hover:text-[var(--brand)] transition-colors">
                  <EyeIcon size={16} />
                </a>
                <button onClick={() => approve(sheet.id)}
                  className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30 text-green-600 hover:bg-green-200 transition-colors">
                  <CheckIcon size={16} />
                </button>
                <button onClick={() => reject(sheet.id)}
                  className="p-2 rounded-lg bg-red-100 dark:bg-red-900/30 text-red-600 hover:bg-red-200 transition-colors">
                  <XIcon size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
