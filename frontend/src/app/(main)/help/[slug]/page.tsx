import Link from "next/link";
import { notFound } from "next/navigation";
import { helpArticles } from "@/lib/helpArticles";

export default function HelpArticlePage({ params }: { params: { slug: string } }) {
  const article = helpArticles.find((item) => item.slug === params.slug);
  if (!article) notFound();

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <Link href="/help" className="text-sm text-[var(--muted)] hover:text-[var(--brand)]">
        返回帮助中心
      </Link>
      <article className="card-bg rounded-2xl border border-[var(--border)] p-6">
        <p className="text-sm text-[var(--brand)] mb-3">{article.category}</p>
        <h1 className="text-3xl font-bold">{article.title}</h1>
        <p className="text-[var(--muted)] mt-3">{article.summary}</p>
        <div className="mt-6 space-y-4 text-sm leading-7 text-[var(--foreground)]">
          {article.content.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </article>
    </div>
  );
}
