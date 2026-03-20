"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EyeIcon, EyeOffIcon, MailIcon, LockIcon } from "lucide-react";
import { api } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"password" | "code">("password");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(0);

  const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

  const sendCode = async () => {
    if (!username) { setError("请输入邮箱地址"); return; }
    if (!username.includes("@")) { setError("验证码登录请输入邮箱地址"); return; }
    try {
      await api.post(`/auth/send-code`, { email: username, purpose: "login" });
      setCountdown(60);
      const t = setInterval(() => setCountdown(p => { if (p <= 1) { clearInterval(t); return 0; } return p - 1; }), 1000);
    } catch (e: unknown) { setError(getErrorMessage(e, "验证码发送失败")); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const data = await api.post<{ access_token: string }>("/auth/login", { username, password: tab === "password" ? password : code, login_type: tab });
      if (data?.access_token) {
        const { setToken } = await import("@/lib/api");
        setToken(data.access_token);
      }
      router.push("/");
    } catch (e: unknown) {
      setError(getErrorMessage(e, "登录失败，请检查账号密码"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[404px]">
      {/* Logo */}
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-1 text-brand">爱赞美</h1>
        <p className="text-sm text-black/50 dark:text-white/50">基督徒音乐与敬拜平台</p>
      </div>

      {/* Card */}
      <div className="rounded-2xl p-8 shadow-2xl
                      bg-white/80 dark:bg-black/40
                      border border-black/10 dark:border-white/10
                      backdrop-blur-xl">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">登录账号</h2>

        {/* Tabs */}
        <div className="flex rounded-lg overflow-hidden mb-6 border border-black/10 dark:border-white/10">
          {(["password", "code"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 text-sm font-medium transition-colors ${
                tab === t
                  ? "bg-brand text-white"
                  : "text-gray-500 dark:text-white/60 hover:text-gray-800 dark:hover:text-white"
              }`}
            >
              {t === "password" ? "密码登录" : "验证码登录"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email */}
          <div className="relative">
            <MailIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-white/40" />
            <input
              type="text" required
              value={username} onChange={(e) => setUsername(e.target.value)}
              placeholder="用户名 / 邮箱"
              className="w-full pl-9 pr-4 py-3 rounded-xl
                         bg-black/5 dark:bg-white/5
                         border border-black/10 dark:border-white/10
                         text-gray-900 dark:text-white
                         placeholder-gray-400 dark:placeholder-white/30
                         outline-none focus:border-brand
                         transition-colors text-sm"
            />
          </div>

          {/* Password or code */}
          {tab === "password" ? (
            <div className="relative">
              <LockIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-white/40" />
              <input
                type={showPwd ? "text" : "password"} required
                value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="密码"
                className="w-full pl-9 pr-10 py-3 rounded-xl
                           bg-black/5 dark:bg-white/5
                           border border-black/10 dark:border-white/10
                           text-gray-900 dark:text-white
                           placeholder-gray-400 dark:placeholder-white/30
                           outline-none focus:border-brand
                           transition-colors text-sm"
              />
              <button type="button" onClick={() => setShowPwd(!showPwd)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-white/40">
                {showPwd ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                type="text" required
                value={code} onChange={(e) => setCode(e.target.value)}
                placeholder="验证码"
                className="flex-1 px-4 py-3 rounded-xl
                           bg-black/5 dark:bg-white/5
                           border border-black/10 dark:border-white/10
                           text-gray-900 dark:text-white
                           placeholder-gray-400 dark:placeholder-white/30
                           outline-none focus:border-brand
                           transition-colors text-sm"
              />
              <button type="button" onClick={sendCode} disabled={countdown > 0}
                      className={`px-4 py-3 rounded-xl text-sm font-medium transition-colors shrink-0
                                  border border-black/10 dark:border-white/10 ${
                        countdown > 0
                          ? "opacity-50 cursor-not-allowed bg-black/5 dark:bg-white/5 text-gray-400 dark:text-white/40"
                          : "bg-brand/20 text-brand hover:bg-brand/30"
                      }`}>
                {countdown > 0 ? `${countdown}s` : "发送验证码"}
              </button>
            </div>
          )}

          {/* Error */}
          {error && <p className="text-red-500 text-xs">{error}</p>}

          {/* Submit */}
          <button type="submit" disabled={loading}
                  className="w-full py-3 rounded-xl font-semibold text-sm text-white
                             bg-gradient-to-br from-brand to-brand-dark
                             shadow-lg shadow-brand/20
                             transition-all duration-200 hover:opacity-90 active:scale-[0.98]
                             disabled:opacity-60">
            {loading ? "登录中…" : "登录"}
          </button>
        </form>

        {/* Footer links */}
        <div className="mt-5 flex justify-between text-xs text-gray-400 dark:text-white/40">
          <Link href="/register" className="hover:text-brand transition-colors">注册新账号</Link>
          <Link href="/forgot-password" className="hover:text-brand transition-colors">忘记密码?</Link>
        </div>
      </div>
    </div>
  );
}
