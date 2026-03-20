export default function AdminDatabasePage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">数据库管理</h1>
      <p className="text-sm text-[var(--muted)]">
        通过 Adminer 管理 PostgreSQL 数据库。默认运行在{" "}
        <a href="http://localhost:8080" target="_blank" rel="noreferrer"
           className="text-[var(--brand)] hover:underline">
          localhost:8080
        </a>
      </p>
      <div className="rounded-2xl overflow-hidden border border-[var(--border)]" style={{ height: "calc(100vh - 200px)" }}>
        <iframe
          src="http://localhost:8080"
          className="w-full h-full"
          title="Adminer Database Manager"
        />
      </div>
    </div>
  );
}
