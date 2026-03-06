import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] mt-12 py-8 text-sm text-[var(--muted)]">
      <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <p className="font-semibold" style={{ color: "var(--brand)" }}>爱赞美</p>
        <div className="flex gap-6">
          <Link href="/about" className="hover:text-[var(--foreground)] transition-colors">关于</Link>
          <Link href="/help" className="hover:text-[var(--foreground)] transition-colors">帮助</Link>
          <Link href="/feedback" className="hover:text-[var(--foreground)] transition-colors">反馈</Link>
          <Link href="/upload" className="hover:text-[var(--foreground)] transition-colors">上传</Link>
          <Link href="/release" className="hover:text-[var(--foreground)] transition-colors">上架</Link>
          <Link href="/service" className="hover:text-[var(--foreground)] transition-colors">协议</Link>
          <Link href="/privacy" className="hover:text-[var(--foreground)] transition-colors">隐私</Link>
        </div>
        <p>© {new Date().getFullYear()} 爱赞美. 保留所有权利.</p>
      </div>
    </footer>
  );
}
