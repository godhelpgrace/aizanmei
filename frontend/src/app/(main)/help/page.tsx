import Link from "next/link";
import { helpArticles, helpCategories } from "@/lib/helpArticles";

export default function HelpPage() {
  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <h1 className="text-3xl font-bold">帮助中心</h1>
      <p className="text-[var(--muted)]">按分类查看常见使用问题，若仍未解决请前往“反馈”页面提交问题。</p>
      <div className="grid md:grid-cols-2 gap-4">
        {helpCategories.map((category) => (
          <section key={category} className="card-bg rounded-xl border border-[var(--border)] p-5">
            <h2 className="text-lg font-semibold mb-3">{category}</h2>
            <div className="space-y-3">
              {helpArticles
                .filter((article) => article.category === category)
                .map((article) => (
                  <Link key={article.slug} href={`/help/${article.slug}`} className="block rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 hover:border-[var(--brand)] transition-colors">
                    <p className="font-medium">{article.title}</p>
                    <p className="text-sm text-[var(--muted)] mt-1">{article.summary}</p>
                  </Link>
                ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
