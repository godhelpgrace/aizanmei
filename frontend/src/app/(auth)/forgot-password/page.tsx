"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MailIcon, LockIcon } from "lucide-react";
import { api } from "@/lib/api";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

  const sendCode = async () => {
    if (!email) {
      setError("请输入邮箱");
      return;
    }
    setError("");
    setMsg("");
    try {
      await api.post("/auth/send-code", { email, purpose: "reset" });
      setCountdown(60);
      const t = setInterval(() =>
        setCountdown((p) => {
          if (p <= 1) {
            clearInterval(t);
            return 0;
          }
          return p - 1;
        }), 1000);
      setMsg("验证码已发送，请查收邮箱");
    } catch (e: unknown) {
      setError(getErrorMessage(e, "验证码发送失败"));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMsg("");
    try {
      await api.post("/auth/forgot-password", {
        email,
        code,
        new_password: newPassword,
      });
      setMsg("密码已重置，正在跳转登录页...");
      setTimeout(() => router.push("/login"), 900);
    } catch (e: unknown) {
      setError(getErrorMessage(e, "重置失败"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[404px]">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-1 text-brand">爱赞美</h1>
        <p className="text-sm text-black/50 dark:text-white/50">重置登录密码</p>
      </div>

      <div
        className="rounded-2xl p-8 shadow-2xl
                   bg-white/80 dark:bg-black/40
                   border border-black/10 dark:border-white/10
                   backdrop-blur-xl"
      >
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">忘记密码</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <MailIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-white/40" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="邮箱地址"
              className="w-full pl-9 pr-4 py-3 rounded-xl
                         bg-black/5 dark:bg-white/5
                         border border-black/10 dark:border-white/10
                         text-gray-900 dark:text-white
                         placeholder-gray-400 dark:placeholder-white/30
                         outline-none focus:border-brand text-sm"
            />
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="邮箱验证码"
              className="flex-1 px-4 py-3 rounded-xl
                         bg-black/5 dark:bg-white/5
                         border border-black/10 dark:border-white/10
                         text-gray-900 dark:text-white
                         placeholder-gray-400 dark:placeholder-white/30
                         outline-none focus:border-brand text-sm"
            />
            <button
              type="button"
              onClick={sendCode}
              disabled={countdown > 0}
              className={`px-4 py-3 rounded-xl text-sm font-medium transition-colors shrink-0
                          border border-black/10 dark:border-white/10 ${
                countdown > 0
                  ? "opacity-50 cursor-not-allowed text-gray-400 dark:text-white/40 bg-black/5 dark:bg-white/5"
                  : "text-brand bg-brand/20 hover:bg-brand/30"
              }`}
            >
              {countdown > 0 ? `${countdown}s` : "发送验证码"}
            </button>
          </div>

          <div className="relative">
            <LockIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-white/40" />
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="新密码（至少6位）"
              className="w-full pl-9 pr-4 py-3 rounded-xl
                         bg-black/5 dark:bg-white/5
                         border border-black/10 dark:border-white/10
                         text-gray-900 dark:text-white
                         placeholder-gray-400 dark:placeholder-white/30
                         outline-none focus:border-brand text-sm"
            />
          </div>

          {error && <p className="text-red-500 text-xs">{error}</p>}
          {msg && <p className="text-emerald-600 text-xs">{msg}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl font-semibold text-sm text-white
                       bg-gradient-to-br from-brand to-brand-dark
                       shadow-lg shadow-brand/20
                       transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
          >
            {loading ? "提交中..." : "重置密码"}
          </button>
        </form>

        <div className="mt-5 text-center text-xs text-gray-400 dark:text-white/40">
          记起密码了？
          <Link href="/login" className="ml-1 text-brand hover:underline">返回登录</Link>
        </div>
      </div>
    </div>
  );
}
