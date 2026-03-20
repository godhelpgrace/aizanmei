"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboardIcon, UsersIcon, MusicIcon, AlbumIcon,
  FileTextIcon, VideoIcon, ListIcon, MessageSquareIcon,
  DatabaseIcon, ScrollTextIcon, LogOutIcon, Loader2Icon,
  Mic2
} from "lucide-react";
import useSWR from "swr";
import { fetcher, User } from "@/lib/api";
import { useEffect } from "react";

const NAV = [
  { href: "/admin",           label: "概览",     icon: LayoutDashboardIcon },
  { href: "/admin/users",     label: "用户管理", icon: UsersIcon },
  { href: "/admin/songs",     label: "歌曲管理", icon: MusicIcon },
  { href: "/admin/albums",    label: "专辑管理", icon: AlbumIcon },
  { href: "/admin/artists",   label: "歌手管理", icon: Mic2 },
  { href: "/admin/sheets",    label: "歌谱审核", icon: FileTextIcon },
  { href: "/admin/videos",    label: "视频管理", icon: VideoIcon },
  { href: "/admin/playlists", label: "歌单管理", icon: ListIcon },
  { href: "/admin/feedbacks", label: "用户反馈", icon: MessageSquareIcon },
  { href: "/admin/logs",      label: "操作日志", icon: ScrollTextIcon },
  { href: "/admin/database",  label: "数据库",   icon: DatabaseIcon },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: user, error, isLoading } = useSWR<User>("/users/me", fetcher);

  useEffect(() => {
    if (error) {
      router.push("/login?redirect=" + pathname);
    }
  }, [error, router, pathname]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background)]">
        <Loader2Icon className="animate-spin text-[var(--muted)]" size={32} />
      </div>
    );
  }

  if (!user || (user.role !== "admin" && user.role !== "editor")) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background)]">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-bold text-red-500">无权访问</h1>
          <p className="text-[var(--muted)]">您没有权限访问管理控制台</p>
          <Link href="/" className="btn-brand inline-block">返回首页</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[var(--background)]">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 border-r border-[var(--border)] flex flex-col">
        <div className="p-4 border-b border-[var(--border)]">
          <Link href="/" className="text-lg font-bold" style={{ color: "var(--brand)" }}>
            爱赞美
          </Link>
          <p className="text-xs text-[var(--muted)] mt-0.5">管理控制台</p>
        </div>

        <nav className="flex-1 p-2 space-y-0.5">
          {NAV.filter(item => {
            if (user?.role === "admin") return true;
            // Editor sees everything EXCEPT users, logs, database
            const adminOnly = ["/admin/users", "/admin/logs", "/admin/database"];
            return !adminOnly.includes(item.href);
          }).map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                pathname === href
                  ? "bg-[var(--brand)]/10 text-[var(--brand)] font-medium"
                  : "text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-bg)]"
              }`}
            >
              <Icon size={16} />
              {label}
            </Link>
          ))}
        </nav>

        <div className="p-2 border-t border-[var(--border)] space-y-1">
          <Link href="/" className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm
                      text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-bg)] transition-colors">
            <LogOutIcon size={16} className="rotate-180" />
            退出控制台
          </Link>
          <Link href="/api/v1/auth/logout" className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm
                      text-[var(--muted)] hover:text-red-500 transition-colors">
            <LogOutIcon size={16} />
            退出系统
          </Link>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto px-6 py-6">
          {children}
        </div>
      </main>
    </div>
  );
}
