/* eslint-disable @next/next/no-img-element */
"use client";

import useSWR, { mutate } from "swr";
import { fetcher, User, SongListItem, API_BASE, getToken, api } from "@/lib/api";
import { SongList } from "@/components/songs/SongList";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircleIcon, EditIcon, KeyIcon, ListMusicIcon, FileTextIcon, DiscIcon, UploadCloud } from "lucide-react";
import { toast } from "react-hot-toast";
import { CreatePlaylistModal } from "@/components/playlists/CreatePlaylistModal";

const tabs = ["个人资料", "收藏歌曲", "播放历史", "我的歌单", "我的歌谱"] as const;
const tabMap = {
  profile: "个人资料",
  favorites: "收藏歌曲",
  history: "播放历史",
  playlists: "我的歌单",
  sheets: "我的歌谱",
} as const;
const reverseTabMap = {
  个人资料: "profile",
  收藏歌曲: "favorites",
  播放历史: "history",
  我的歌单: "playlists",
  我的歌谱: "sheets",
} as const;

interface UserPlaylist {
  id: string;
  title: string;
  description?: string;
  cover_url?: string;
  status?: string;
}

interface UserSheet {
  id: string;
  title: string;
  song_title?: string;
  status: "approved" | "rejected" | "pending" | string;
  category?: string;
}

interface AdminStats {
  total_users: number;
  total_songs: number;
  pending_sheets: number;
}

export default function UserPage() {
  return (
    <Suspense fallback={<div className="animate-pulse h-60 bg-[var(--card-bg)] rounded-xl" />}>
      <UserPageContent />
    </Suspense>
  );
}

function UserPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: user, isLoading } = useSWR<User>("/users/me", fetcher, {
    onError: () => router.push("/login"),
  });
  const [tab, setTab] = useState<typeof tabs[number]>("个人资料");
  const { data: favData } = useSWR<{ items: SongListItem[] }>(
    tab === "收藏歌曲" ? "/users/me/favorites" : null,
    fetcher
  );
  const { data: histData } = useSWR<{ items: SongListItem[] }>(
    tab === "播放历史" ? "/users/me/history" : null,
    fetcher
  );
  const { data: playlistsData } = useSWR<UserPlaylist[]>(
    tab === "我的歌单" ? "/users/me/playlists" : null,
    fetcher
  );
  const { data: sheetsData } = useSWR<UserSheet[]>(
    tab === "我的歌谱" ? "/users/me/sheets" : null,
    fetcher
  );
  const { data: adminStats } = useSWR<AdminStats>(
    user?.role === "admin" ? "/admin/stats" : null,
    fetcher
  );
  
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  useEffect(() => {
    const queryTab = searchParams.get("tab") as keyof typeof tabMap | null;
    if (!queryTab || !tabMap[queryTab]) {
      setTab("个人资料");
      return;
    }
    setTab(tabMap[queryTab]);
  }, [searchParams]);

  const switchTab = (nextTab: typeof tabs[number]) => {
    setTab(nextTab);
    const key = reverseTabMap[nextTab];
    router.replace(`/user?tab=${key}`, { scroll: false });
  };

  if (isLoading) return <div className="animate-pulse h-60 bg-[var(--card-bg)] rounded-xl" />;
  if (!user) return null;

  const displayName = user.nickname || user.username || user.email;

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
      {/* Avatar + name */}
      <div className="flex items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-[var(--brand)]/20 flex items-center justify-center text-2xl font-bold text-[var(--brand)]">
          {displayName[0]?.toUpperCase()}
        </div>
        <div>
          <p className="text-xl font-bold">{displayName}</p>
          <p className="text-sm text-[var(--muted)]">{user.email}</p>
          <p className="text-xs text-[var(--muted)] mt-0.5 capitalize">{user.role}</p>
        </div>
      </div>

      {user.role === "admin" && (
        <div className="glass-card p-4 rounded-xl border border-[var(--brand)]/30">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-sm text-[var(--muted)]">管理员个人中心</p>
              <p className="text-lg font-semibold">欢迎回来，{displayName}</p>
              <p className="text-xs text-[var(--muted)] mt-1">
                系统概览：用户 {adminStats?.total_users || 0} · 歌曲 {adminStats?.total_songs || 0} · 待审歌谱 {adminStats?.pending_sheets || 0}
              </p>
            </div>
            <Link href="/admin" className="btn-brand text-sm whitespace-nowrap">进入管理控制台</Link>
          </div>
        </div>
      )}

      {/* Tab bar */}
      <div className="flex gap-2 border-b border-[var(--border)] overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => switchTab(t)}
            className={`pb-2 px-1 text-sm font-medium transition border-b-2 -mb-px whitespace-nowrap ${
              tab === t
                ? "border-[var(--brand)] text-[var(--brand)]"
                : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "个人资料" && <ProfileTab user={user} />}

      {tab === "收藏歌曲" && (
        favData?.items?.length
          ? <SongList songs={favData.items} />
          : <EmptyState icon={<ListMusicIcon size={32} />} text="暂无收藏歌曲" />
      )}

      {tab === "播放历史" && (
        histData?.items?.length
          ? <SongList songs={histData.items} />
          : <EmptyState icon={<ListMusicIcon size={32} />} text="暂无播放历史" />
      )}

      {tab === "我的歌单" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="btn-brand text-sm px-3 py-1.5"
            >
              新建歌单
            </button>
          </div>
          {playlistsData?.length
            ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {playlistsData.map((pl) => (
                  <div key={pl.id} className="relative group cursor-pointer" onClick={() => router.push(`/box/${pl.id}`)}>
                  <div
                    className="block rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--card-bg)] hover:border-[var(--brand)]/50 transition-colors">
                    <div className="aspect-square bg-[var(--input-bg)] flex items-center justify-center relative">
                      {pl.cover_url
                        ? <img src={pl.cover_url} alt={pl.title} className="w-full h-full object-cover" />
                        : <DiscIcon size={36} className="text-[var(--muted)]" />
                      }
                      
                      {/* Status Badge */}
                      <div className="absolute top-2 right-2">
                        {pl.status === "approved" && (
                            <span className="bg-green-500/90 text-white text-[10px] px-1.5 py-0.5 rounded shadow-sm">已发布</span>
                        )}
                        {pl.status === "pending" && (
                            <span className="bg-yellow-500/90 text-white text-[10px] px-1.5 py-0.5 rounded shadow-sm">审核中</span>
                        )}
                      </div>
                    </div>
                    <div className="p-3">
                      <div className="flex justify-between items-start gap-2">
                          <p className="text-sm font-medium truncate flex-1">{pl.title}</p>
                          {!pl.status && (
                            <button
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    if(confirm("确定要提交发布吗？提交后需管理员审核才能公开可见。")) {
                                        api.post(`/playlists/${pl.id}/submit`).then(() => {
                                            toast.success("已提交审核");
                                            mutate("/users/me/playlists");
                                        }).catch(() => toast.error("提交失败"));
                                    }
                                }}
                                className="text-[var(--muted)] hover:text-[var(--brand)] transition-colors"
                                title="提交发布"
                            >
                                <UploadCloud size={14} />
                            </button>
                          )}
                      </div>
                      {pl.description && (
                        <p className="text-xs text-[var(--muted)] truncate mt-0.5">{pl.description}</p>
                      )}
                    </div>
                  </div>
                  </div>
                ))}
              </div>
            )
            : <EmptyState icon={<DiscIcon size={32} />} text="还没有歌单" />
          }
        </div>
      )}

      {tab === "我的歌谱" && (
        sheetsData?.length
          ? (
            <div className="space-y-2">
              {sheetsData.map((sheet) => (
                <div key={sheet.id}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[var(--card-bg)] border border-[var(--border)]">
                  <FileTextIcon size={18} className="text-[var(--muted)] shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{sheet.title}</p>
                    {sheet.song_title && (
                      <p className="text-xs text-[var(--muted)]">{sheet.song_title}</p>
                    )}
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded-full shrink-0" style={{
                    background: sheet.status === "approved" ? "rgba(34,197,94,0.15)" : sheet.status === "rejected" ? "rgba(239,68,68,0.15)" : "rgba(234,179,8,0.15)",
                    color: sheet.status === "approved" ? "#16a34a" : sheet.status === "rejected" ? "#dc2626" : "#ca8a04",
                  }}>
                    {sheet.status === "approved" ? "已通过" : sheet.status === "rejected" ? "已拒绝" : "待审核"}
                  </span>
                  <span className="text-xs text-[var(--muted)] shrink-0">{sheet.category}</span>
                </div>
              ))}
            </div>
          )
          : <EmptyState icon={<FileTextIcon size={32} />} text="还没有提交过歌谱" action={{ href: "/upload?tab=single", label: "上传歌谱" }} />
      )}
      
      <CreatePlaylistModal 
        isOpen={isCreateModalOpen} 
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => mutate("/users/me/playlists")}
      />
    </div>
  );
}

/* ─────── Profile edit tab ────────────────────────────── */
function ProfileTab({ user }: { user: User }) {
  const [nickname, setNickname] = useState(user.nickname || "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showPwdForm, setShowPwdForm] = useState(false);
  const [oldPwd, setOldPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [pwdMsg, setPwdMsg] = useState("");

  const saveProfile = async () => {
    setSaving(true); setSaved(false);
    try {
      const res = await fetch(`${API_BASE}/users/me`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}) },
        body: JSON.stringify({ nickname }),
        credentials: "include",
      });
      if (res.ok) {
        mutate("/users/me");
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } finally { setSaving(false); }
  };

  const changePwd = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg("");
    try {
      const res = await fetch(`${API_BASE}/users/me/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}) },
        body: JSON.stringify({ old_password: oldPwd, new_password: newPwd }),
        credentials: "include",
      });
      const data = await res.json();
      if (res.ok) { setPwdMsg("密码已修改"); setOldPwd(""); setNewPwd(""); }
      else setPwdMsg(data.detail || "修改失败");
    } catch { setPwdMsg("网络错误"); }
  };

  return (
    <div className="space-y-4">
      {/* Basic info */}
      <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl p-5 space-y-4">
        <h3 className="font-semibold flex items-center gap-2"><EditIcon size={16} /> 编辑资料</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="text-[var(--muted)] text-xs block mb-1">用户名（不可改）</label>
            <p className="px-3 py-2 rounded-lg bg-[var(--input-bg)] border border-[var(--border)] text-[var(--muted)]">
              {user.username || user.email}
            </p>
          </div>
          <div>
            <label className="text-[var(--muted)] text-xs block mb-1">邮箱（不可改）</label>
            <p className="px-3 py-2 rounded-lg bg-[var(--input-bg)] border border-[var(--border)] text-[var(--muted)]">
              {user.email}
            </p>
          </div>
          <div className="sm:col-span-2">
            <label className="text-[var(--muted)] text-xs block mb-1">昵称</label>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="设置一个昵称"
              className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--card-bg)] text-sm outline-none focus:border-[var(--brand)]"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={saveProfile} disabled={saving}
            className="btn-brand py-2 px-6 text-sm disabled:opacity-60">
            {saving ? "保存中…" : "保存"}
          </button>
          {saved && (
            <span className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400">
              <CheckCircleIcon size={16} /> 已保存
            </span>
          )}
        </div>
      </div>

      {/* Password change */}
      <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl p-5 space-y-3">
        <button onClick={() => setShowPwdForm(!showPwdForm)}
          className="font-semibold flex items-center gap-2 w-full">
          <KeyIcon size={16} /> 修改密码
          <span className="ml-auto text-xs text-[var(--muted)]">{showPwdForm ? "收起" : "展开"}</span>
        </button>
        {showPwdForm && (
          <form onSubmit={changePwd} className="space-y-3">
            <input type="password" value={oldPwd} onChange={(e) => setOldPwd(e.target.value)}
              placeholder="原密码" required
              className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--card-bg)] text-sm outline-none focus:border-[var(--brand)]" />
            <input type="password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)}
              placeholder="新密码（至少8位）" required minLength={8}
              className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--card-bg)] text-sm outline-none focus:border-[var(--brand)]" />
            {pwdMsg && (
              <p className={`text-xs ${pwdMsg === "密码已修改" ? "text-green-600 dark:text-green-400" : "text-red-500"}`}>{pwdMsg}</p>
            )}
            <button type="submit" className="btn-brand py-2 px-6 text-sm">确认修改</button>
          </form>
        )}
      </div>

      {/* Account info */}
      <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl p-5 text-sm space-y-2">
        <h3 className="font-semibold mb-2">账号信息</h3>
        <div className="flex justify-between">
          <span className="text-[var(--muted)]">账号角色</span>
          <span className="capitalize font-medium">{user.role}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[var(--muted)]">注册时间</span>
          <span>{user.created_at ? new Date(user.created_at).toLocaleDateString("zh-CN") : "—"}</span>
        </div>
      </div>
    </div>
  );
}

/* ─────── Empty state helper ──────────────────────────── */
function EmptyState({ icon, text, action }: { icon: React.ReactNode; text: string; action?: { href: string; label: string } }) {
  return (
    <div className="text-center py-16 text-[var(--muted)]">
      <div className="mx-auto mb-3 opacity-40">{icon}</div>
      <p className="text-sm">{text}</p>
      {action && (
        <Link href={action.href} className="mt-4 inline-block text-sm text-[var(--brand)] hover:underline">
          {action.label}
        </Link>
      )}
    </div>
  );
}
