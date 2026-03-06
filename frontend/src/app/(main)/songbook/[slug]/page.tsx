import Link from "next/link";

export default function SongbookDetailPage({ params }: { params: { slug: string } }) {
  return (
    <div className="max-w-4xl mx-auto space-y-4 animate-fade-in">
      <h1 className="text-3xl font-bold">歌本：{params.slug}</h1>
      <p className="text-[var(--muted)] leading-8">
        歌本功能用于按聚会主题集中管理歌曲与歌谱。本版本先提供入口兼容，
        你可以先在歌单中组织曲目，再进入演示模式使用。
      </p>
      <Link href="/box" className="btn-brand inline-flex px-4 py-2 text-sm">前往歌单</Link>
    </div>
  );
}
