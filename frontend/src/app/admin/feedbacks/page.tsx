"use client";

import useSWR from "swr";
import { fetcher, api } from "@/lib/api";
import { useState } from "react";
import { Trash2, CheckCircle } from "lucide-react";

interface Feedback {
  id: string;
  user_id?: string;
  content: string;
  status: string;
  created_at: string;
}

export default function AdminFeedbacksPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, mutate } = useSWR<{ items: Feedback[]; total: number }>(
    `/admin/feedbacks?page=${page}&limit=20`,
    fetcher
  );
  const feedbacks = data?.items || [];

  const deleteFeedback = async (id: string) => {
    if (!confirm("确认删除该反馈？")) return;
    await api.delete(`/admin/feedbacks/${id}`);
    mutate();
  };

  const markRead = async (id: string) => {
    await api.patch(`/admin/feedbacks/${id}`, { status: "read" });
    mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">用户反馈</h1>
        <span className="text-sm text-[var(--muted)]">共 {data?.total ?? 0} 条</span>
      </div>

      <div className="space-y-3">
        {isLoading ? (
          [...Array(4)].map((_, i) => (
            <div key={i} className="glass-card p-4 animate-pulse space-y-2">
              <div className="h-3 bg-[var(--card-bg)] rounded w-3/4" />
              <div className="h-3 bg-[var(--card-bg)] rounded w-1/3" />
            </div>
          ))
        ) : feedbacks.length === 0 ? (
          <div className="text-center py-20 text-[var(--muted)]">暂无反馈</div>
        ) : feedbacks.map((fb) => (
          <div key={fb.id} className={`glass-card p-4 flex gap-4 items-start ${fb.status === "unread" ? "border-l-2 border-[var(--brand)]" : ""}`}>
            <div className="flex-1">
              <p className="text-sm">{fb.content}</p>
              <p className="text-xs text-[var(--muted)] mt-1">
                {new Date(fb.created_at).toLocaleString()} · 用户 {fb.user_id || "匿名"}
              </p>
            </div>
            <div className="flex gap-2 flex-shrink-0">
              {fb.status === "unread" && (
                <button onClick={() => markRead(fb.id)} className="p-1.5 rounded text-green-500 hover:bg-green-500/10 transition" title="标为已读">
                  <CheckCircle size={14} />
                </button>
              )}
              <button onClick={() => deleteFeedback(fb.id)} className="p-1.5 rounded text-red-500 hover:bg-red-500/10 transition">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-center gap-2">
        <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn-ghost px-3 py-1 text-sm disabled:opacity-40">上一页</button>
        <span className="text-sm self-center">第 {page} 页</span>
        <button disabled={feedbacks.length < 20} onClick={() => setPage(p => p + 1)} className="btn-ghost px-3 py-1 text-sm disabled:opacity-40">下一页</button>
      </div>
    </div>
  );
}
