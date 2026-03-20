"use client";

import useSWR from "swr";
import { UsersIcon, MusicIcon, AlbumIcon, FileTextIcon, ActivityIcon, UserPlusIcon, type LucideIcon } from "lucide-react";

interface Stats {
  total_users: number;
  total_songs: number;
  total_albums: number;
  total_artists: number;
  total_playlists: number;
  pending_sheets: number;
  today_play_count: number;
  week_play_count: number;
  storage_used_mb: number;
}

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: number;
  accent?: boolean;
}

function StatCard({ icon: Icon, label, value, accent }: StatCardProps) {
  return (
    <div className={`p-5 rounded-2xl card-bg border border-[var(--border)] ${accent ? "border-[var(--brand)]/30" : ""}`}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-[var(--muted)]">{label}</p>
        <div className={`p-2 rounded-lg ${accent ? "bg-[var(--brand)]/10" : "bg-[var(--card-bg)]"}`}>
          <Icon size={18} className={accent ? "text-[var(--brand)]" : "text-[var(--muted)]"} />
        </div>
      </div>
      <p className="text-3xl font-bold">{value?.toLocaleString() || 0}</p>
    </div>
  );
}

export default function AdminDashboard() {
  const { data: stats, isLoading } = useSWR<Stats>("/api/admin/stats",
    async (url: string) => {
      const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
      const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8002"}${url}`, { 
        credentials: "include",
        headers
      });
      return res.json();
    }
  );

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-pulse">
        {[...Array(7)].map((_, i) => (
          <div key={i} className="h-28 bg-[var(--card-bg)] rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">概览</h1>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        <StatCard icon={UsersIcon}    label="总用户数"   value={stats?.total_users || 0} />
        <StatCard icon={MusicIcon}    label="歌曲总数"   value={stats?.total_songs || 0} />
        <StatCard icon={AlbumIcon}    label="专辑总数"   value={stats?.total_albums || 0} />
        <StatCard icon={UsersIcon}    label="歌手总数"   value={stats?.total_artists || 0} />
        <StatCard icon={FileTextIcon} label="待审歌谱"   value={stats?.pending_sheets || 0} accent />
        <StatCard icon={UserPlusIcon} label="今日新增"   value={stats?.today_play_count || 0} accent />
        <StatCard icon={ActivityIcon} label="今日播放"   value={stats?.today_play_count || 0} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Quick actions */}
        <div className="p-5 rounded-2xl card-bg border border-[var(--border)]">
          <h2 className="text-base font-semibold mb-4">快捷操作</h2>
          <div className="space-y-2">
            <a href="/upload" className="flex items-center justify-between px-4 py-3 rounded-xl
                         bg-[var(--background)] border border-[var(--border)] hover:border-[var(--brand)] transition-colors">
              <span className="text-sm">上传新资源</span>
              <MusicIcon size={16} className="text-[var(--muted)]" />
            </a>
            <a href="/admin/sheets" className="flex items-center justify-between px-4 py-3 rounded-xl
                         bg-[var(--background)] border border-[var(--brand)]/30 hover:border-[var(--brand)] transition-colors">
              <span className="text-sm">审核歌谱 <span className="text-[var(--brand)] font-semibold">{stats?.pending_sheets || 0} 待审</span></span>
              <FileTextIcon size={16} className="text-[var(--brand)]" />
            </a>
            <a href="/admin/database" className="flex items-center justify-between px-4 py-3 rounded-xl
                         bg-[var(--background)] border border-[var(--border)] hover:border-[var(--brand)] transition-colors">
              <span className="text-sm">数据库管理 (Adminer)</span>
              <span className="text-xs text-[var(--muted)]">→</span>
            </a>
          </div>
        </div>

        {/* System info */}
        <div className="p-5 rounded-2xl card-bg border border-[var(--border)]">
          <h2 className="text-base font-semibold mb-4">系统信息</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-[var(--muted)]">Backend API</dt>
              <dd><span className="text-green-500">● 运行中</span></dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--muted)]">MinIO 存储</dt>
              <dd><span className="text-green-500">● 已连接</span></dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--muted)]">Redis 缓存</dt>
              <dd><span className="text-green-500">● 已连接</span></dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--muted)]">API 文档</dt>
              <dd><a href="/docs" className="text-[var(--brand)] hover:underline">Swagger</a></dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
