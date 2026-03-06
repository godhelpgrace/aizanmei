"use client";

import useSWR, { mutate } from "swr";
import { useState } from "react";
import { TrashIcon } from "lucide-react";
import { api, fetcher } from "@/lib/api";

const ROLES = ["user", "editor", "admin"] as const;
type UserRole = (typeof ROLES)[number];

interface AdminUser {
  id: string;
  email: string;
  nickname?: string;
  role: UserRole;
  created_at: string;
}

interface AdminUsersResponse {
  items: AdminUser[];
}

const ROLE_LABELS: Record<string, string> = { user: "用户", editor: "编辑", admin: "管理员" };
const ROLE_COLORS: Record<string, string> = {
  user: "bg-gray-100 text-gray-600 dark:bg-gray-800",
  editor: "bg-blue-100 text-blue-600 dark:bg-blue-900/40",
  admin: "bg-red-100 text-red-600 dark:bg-red-900/40",
};

export default function AdminUsersPage() {
  const [q, setQ] = useState("");
  const { data, isLoading } = useSWR<AdminUsersResponse>(
    `/admin/users?${new URLSearchParams({ q, limit: "30" })}`,
    fetcher
  );
  const users = data?.items || [];

  const setRole = async (userId: string, role: UserRole) => {
    await api.patch(`/admin/users/${userId}/role`, { role });
    mutate(`/admin/users?${new URLSearchParams({ q, limit: "30" })}`);
  };

  const deleteUser = async (userId: string) => {
    if (!confirm("确定要删除该用户吗？")) return;
    await api.delete(`/admin/users/${userId}`);
    mutate(`/admin/users?${new URLSearchParams({ q, limit: "30" })}`);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">用户管理</h1>

      <input value={q} onChange={(e) => setQ(e.target.value)}
        placeholder="搜索用户邮箱或昵称…"
        className="w-full max-w-sm px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--card-bg)] text-sm outline-none focus:border-[var(--brand)]" />

      {isLoading ? (
        <div className="space-y-2 animate-pulse">
          {[...Array(5)].map((_, i) => <div key={i} className="h-14 bg-[var(--card-bg)] rounded-xl" />)}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[var(--muted)] border-b border-[var(--border)]">
                <th className="pb-3 pr-4">用户</th>
                <th className="pb-3 pr-4">角色</th>
                <th className="pb-3 pr-4">注册时间</th>
                <th className="pb-3">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-[var(--card-bg)] transition-colors">
                  <td className="py-3 pr-4">
                    <div>
                      <p className="font-medium">{user.nickname || user.email}</p>
                      <p className="text-xs text-[var(--muted)]">{user.email}</p>
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <select value={user.role} onChange={(e) => setRole(user.id, e.target.value as UserRole)}
                      className={`text-xs px-2 py-1 rounded-full ${ROLE_COLORS[user.role] || ""} border-0 outline-none cursor-pointer`}>
                      {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                    </select>
                  </td>
                  <td className="py-3 pr-4 text-[var(--muted)]">
                    {new Date(user.created_at).toLocaleDateString("zh-CN")}
                  </td>
                  <td className="py-3">
                    <button onClick={() => deleteUser(user.id)}
                      className="p-1.5 text-[var(--muted)] hover:text-red-500 transition-colors">
                      <TrashIcon size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
