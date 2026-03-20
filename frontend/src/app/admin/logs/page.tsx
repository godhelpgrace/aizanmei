"use client";

import useSWR from "swr";
import { fetcher } from "@/lib/api";

interface AdminLog {
  id: string;
  created_at: string;
  action: string;
  target_type?: string;
  target_id?: string;
  detail?: string;
}

export default function AdminLogsPage() {
  const { data, isLoading } = useSWR<AdminLog[]>("/admin/logs", fetcher);
  const logs = Array.isArray(data) ? data : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">操作日志</h1>

      {isLoading ? (
        <div className="space-y-2 animate-pulse">
          {[...Array(10)].map((_, i) => <div key={i} className="h-12 bg-[var(--card-bg)] rounded-xl" />)}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[var(--muted)] border-b border-[var(--border)]">
                <th className="pb-3 pr-4">时间</th>
                <th className="pb-3 pr-4">操作</th>
                <th className="pb-3 pr-4">对象类型</th>
                <th className="pb-3 pr-4">对象 ID</th>
                <th className="pb-3">备注</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-[var(--card-bg)] transition-colors">
                  <td className="py-2.5 pr-4 text-[var(--muted)] whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString("zh-CN")}
                  </td>
                  <td className="py-2.5 pr-4">
                    <span className="px-2 py-0.5 rounded-full text-xs bg-[var(--card-bg)]">{log.action}</span>
                  </td>
                  <td className="py-2.5 pr-4 text-[var(--muted)]">{log.target_type}</td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-[var(--muted)]">{log.target_id?.slice(0, 8)}</td>
                  <td className="py-2.5 text-[var(--muted)]">{log.detail || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {logs.length === 0 && (
            <p className="text-center py-12 text-[var(--muted)]">暂无日志</p>
          )}
        </div>
      )}
    </div>
  );
}
