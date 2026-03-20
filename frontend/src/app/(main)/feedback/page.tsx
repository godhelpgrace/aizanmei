"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";

const FEEDBACK_TYPES = [
  { value: "bug", label: "问题反馈" },
  { value: "suggestion", label: "功能建议" },
  { value: "lyrics_error", label: "歌词纠错" },
  { value: "other", label: "其他" },
];

export default function FeedbackPage() {
  const searchParams = useSearchParams();

  const initialType = useMemo(() => searchParams.get("type") || "bug", [searchParams]);
  const initialTargetType = useMemo(() => searchParams.get("target_type") || "", [searchParams]);
  const initialTargetId = useMemo(() => searchParams.get("target_id") || "", [searchParams]);

  const [feedbackType, setFeedbackType] = useState(initialType);
  const [content, setContent] = useState("");
  const [contact, setContact] = useState("");
  const [targetType, setTargetType] = useState(initialTargetType);
  const [targetId, setTargetId] = useState(initialTargetId);
  const [originalText, setOriginalText] = useState("");
  const [correctedText, setCorrectedText] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg("");
    setError("");
    try {
      await api.post("/feedback", {
        feedback_type: feedbackType,
        content,
        contact: contact || undefined,
        target_type: targetType || undefined,
        target_id: targetId || undefined,
        original_text: feedbackType === "lyrics_error" ? originalText || undefined : undefined,
        corrected_text: feedbackType === "lyrics_error" ? correctedText || undefined : undefined,
      });
      setMsg("反馈提交成功，感谢你的帮助。");
      setContent("");
      setOriginalText("");
      setCorrectedText("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "提交失败，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <h1 className="text-3xl font-bold">意见反馈</h1>
      <p className="text-[var(--muted)]">欢迎提交功能建议、问题反馈或歌词纠错，我们会尽快处理。</p>

      <form onSubmit={submit} className="card-bg rounded-xl border border-[var(--border)] p-5 space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="space-y-1 text-sm">
            <span className="text-[var(--muted)]">反馈类型</span>
            <select
              value={feedbackType}
              onChange={(e) => setFeedbackType(e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2"
            >
              {FEEDBACK_TYPES.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-sm">
            <span className="text-[var(--muted)]">联系方式（可选）</span>
            <input
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="邮箱 / 微信"
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2"
            />
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <label className="space-y-1 text-sm">
            <span className="text-[var(--muted)]">目标类型（可选）</span>
            <input
              value={targetType}
              onChange={(e) => setTargetType(e.target.value)}
              placeholder="song / sheet / playlist"
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2"
            />
          </label>

          <label className="space-y-1 text-sm">
            <span className="text-[var(--muted)]">目标 ID（可选）</span>
            <input
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              placeholder="资源 ID"
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2"
            />
          </label>
        </div>

        <label className="space-y-1 text-sm block">
          <span className="text-[var(--muted)]">反馈内容</span>
          <textarea
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={5}
            placeholder="请尽量描述复现步骤或场景"
            className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2"
          />
        </label>

        {feedbackType === "lyrics_error" && (
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-sm block">
              <span className="text-[var(--muted)]">原歌词（可选）</span>
              <textarea
                value={originalText}
                onChange={(e) => setOriginalText(e.target.value)}
                rows={4}
                className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2"
              />
            </label>
            <label className="space-y-1 text-sm block">
              <span className="text-[var(--muted)]">修正歌词（可选）</span>
              <textarea
                value={correctedText}
                onChange={(e) => setCorrectedText(e.target.value)}
                rows={4}
                className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2"
              />
            </label>
          </div>
        )}

        {error && <p className="text-red-500 text-sm">{error}</p>}
        {msg && <p className="text-emerald-600 text-sm">{msg}</p>}

        <button
          type="submit"
          disabled={loading}
          className="btn-brand px-5 py-2 text-sm disabled:opacity-60"
        >
          {loading ? "提交中..." : "提交反馈"}
        </button>
      </form>
    </div>
  );
}
