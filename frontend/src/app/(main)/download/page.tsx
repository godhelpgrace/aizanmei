import Link from "next/link";

export default function DownloadPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <h1 className="text-3xl font-bold">客户端下载</h1>
      <p className="text-[var(--muted)]">移动端支持离线收藏、快速看谱与聚会演示跟随。</p>

      <div className="grid sm:grid-cols-2 gap-4">
        <a
          href="https://apps.apple.com/cn/app/%E8%B5%9E-%E8%B5%9E%E7%BE%8E%E8%AF%97%E7%BD%91-%E5%90%AC%E9%9F%B3%E4%B9%90-%E5%88%86%E4%BA%AB%E7%88%B1/id6746474515"
          target="_blank"
          rel="noreferrer"
          className="card-bg rounded-xl border border-[var(--border)] p-5 hover:border-[var(--brand)] transition-colors"
        >
          <h2 className="text-lg font-semibold mb-2">iOS 版本</h2>
          <p className="text-sm text-[var(--muted)] mb-3">通过 App Store 安装最新版本。</p>
          <span className="text-sm text-[var(--brand)]">前往 App Store</span>
        </a>

        <div className="card-bg rounded-xl border border-[var(--border)] p-5">
          <h2 className="text-lg font-semibold mb-2">Android 版本</h2>
          <p className="text-sm text-[var(--muted)] mb-3">Android 安装包即将开放下载。</p>
          <span className="text-sm text-[var(--muted)]">敬请期待</span>
        </div>
      </div>

      <p className="text-sm text-[var(--muted)]">
        如需教会内部部署版本，请联系平台同工：
        <Link href="/feedback" className="text-[var(--brand)] ml-1">提交需求</Link>
      </p>
    </div>
  );
}
