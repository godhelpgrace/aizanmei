import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <h1 className="text-3xl font-bold">关于爱赞美</h1>
      <p className="text-[var(--muted)] leading-8">
        爱赞美是面向教会与敬拜团队的诗歌平台，提供歌曲、歌谱、歌单、视频与演示功能，帮助同工在主日与团契中快速组织敬拜内容。
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/help" className="card-bg rounded-xl border border-[var(--border)] p-4 hover:border-[var(--brand)] transition-colors">
          <h2 className="font-semibold mb-2">帮助中心</h2>
          <p className="text-sm text-[var(--muted)]">查看新手指南、功能说明和常见问题。</p>
        </Link>
        <Link href="/release" className="card-bg rounded-xl border border-[var(--border)] p-4 hover:border-[var(--brand)] transition-colors">
          <h2 className="font-semibold mb-2">投稿上架</h2>
          <p className="text-sm text-[var(--muted)]">提交音频、歌谱、视频资源至平台审核。</p>
        </Link>
        <Link href="/service" className="card-bg rounded-xl border border-[var(--border)] p-4 hover:border-[var(--brand)] transition-colors">
          <h2 className="font-semibold mb-2">服务协议</h2>
          <p className="text-sm text-[var(--muted)]">阅读平台服务条款与使用规范。</p>
        </Link>
        <Link href="/privacy" className="card-bg rounded-xl border border-[var(--border)] p-4 hover:border-[var(--brand)] transition-colors">
          <h2 className="font-semibold mb-2">隐私声明</h2>
          <p className="text-sm text-[var(--muted)]">了解个人信息收集、使用和保护策略。</p>
        </Link>
      </div>
    </div>
  );
}
