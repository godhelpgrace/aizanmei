"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MailIcon, LockIcon, UserIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import { api } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", nickname: "", password: "", code: "" });
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(0);

  const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

  const update = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const sendCode = async () => {
    if (!form.email) { setError("请输入邮箱"); return; }
    try {
      await api.post("/auth/send-code", { email: form.email, purpose: "register" });
      setCountdown(60);
      const t = setInterval(() => setCountdown(p => { if (p <= 1) { clearInterval(t); return 0; } return p - 1; }), 1000);
    } catch (e: unknown) { setError(getErrorMessage(e, "验证码发送失败")); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const data = await api.post<{ access_token: string }>("/auth/register", form);
      if (data?.access_token) {
        const { setToken } = await import("@/lib/api");
        setToken(data.access_token);
      }
      router.push("/login?registered=1");
    } catch (e: unknown) {
      setError(getErrorMessage(e, "注册失败"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[404px]">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-1 text-brand">爱赞美</h1>
        <p className="text-sm text-black/50 dark:text-white/50">创建新账号</p>
      </div>

      <div className="rounded-2xl p-8 shadow-2xl
                      bg-white/80 dark:bg-black/40
                      border border-black/10 dark:border-white/10
                      backdrop-blur-xl">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">注册账号</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <MailIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-white/40" />
            <input type="email" required value={form.email} onChange={update("email")}
              placeholder="邮箱地址"
              className="w-full pl-9 pr-4 py-3 rounded-xl
                         bg-black/5 dark:bg-white/5
                         border border-black/10 dark:border-white/10
                         text-gray-900 dark:text-white
                         placeholder-gray-400 dark:placeholder-white/30
                         outline-none focus:border-brand text-sm" />
          </div>

          <div className="flex gap-2">
            <input type="text" required value={form.code} onChange={update("code")}
              placeholder="邮箱验证码"
              className="flex-1 px-4 py-3 rounded-xl
                         bg-black/5 dark:bg-white/5
                         border border-black/10 dark:border-white/10
                         text-gray-900 dark:text-white
                         placeholder-gray-400 dark:placeholder-white/30
                         outline-none focus:border-brand text-sm" />
            <button type="button" onClick={sendCode} disabled={countdown > 0}
              className={`px-4 py-3 rounded-xl text-sm font-medium transition-colors shrink-0
                          border border-black/10 dark:border-white/10 ${
                countdown > 0
                  ? "opacity-50 cursor-not-allowed text-gray-400 dark:text-white/40 bg-black/5 dark:bg-white/5"
                  : "text-brand bg-brand/20 hover:bg-brand/30"
              }`}>
              {countdown > 0 ? `${countdown}s` : "发送验证码"}
            </button>
          </div>

          <div className="relative">
            <UserIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-white/40" />
            <input type="text" value={form.nickname} onChange={update("nickname")}
              placeholder="昵称（可选）"
              className="w-full pl-9 pr-4 py-3 rounded-xl
                         bg-black/5 dark:bg-white/5
                         border border-black/10 dark:border-white/10
                         text-gray-900 dark:text-white
                         placeholder-gray-400 dark:placeholder-white/30
                         outline-none focus:border-brand text-sm" />
          </div>

          <div className="relative">
            <LockIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-white/40" />
            <input type={showPwd ? "text" : "password"} required value={form.password} onChange={update("password")}
              placeholder="密码（至少8位）"
              className="w-full pl-9 pr-10 py-3 rounded-xl
                         bg-black/5 dark:bg-white/5
                         border border-black/10 dark:border-white/10
                         text-gray-900 dark:text-white
                         placeholder-gray-400 dark:placeholder-white/30
                         outline-none focus:border-brand text-sm" />
            <button type="button" onClick={() => setShowPwd(!showPwd)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-white/40">
              {showPwd ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
            </button>
          </div>

          {error && <p className="text-red-500 text-xs">{error}</p>}

          <button type="submit" disabled={loading}
            className="w-full py-3 rounded-xl font-semibold text-sm text-white
                       bg-gradient-to-br from-brand to-brand-dark
                       shadow-lg shadow-brand/20
                       transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-60">
            {loading ? "注册中…" : "注册"}
          </button>
        </form>

        <div className="mt-5 text-center text-xs text-gray-400 dark:text-white/40">
          已有账号？
          <Link href="/login" className="ml-1 text-brand hover:underline">立即登录</Link>
        </div>
      </div>
    </div>
  );
}
