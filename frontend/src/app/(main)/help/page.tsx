const HELP_SECTIONS = [
  {
    title: "新手入门",
    items: ["如何搜索歌曲与歌谱", "如何创建与管理歌单", "如何进入演示模式"],
  },
  {
    title: "功能说明",
    items: ["歌谱模式支持上下偏移/缩放/锁定", "歌词模式支持字体与样式设置", "排行榜支持多维榜单切换"],
  },
  {
    title: "常见问题",
    items: ["登录验证码收不到怎么办", "歌谱加载失败如何排查", "演示页面全屏无法开启如何处理"],
  },
  {
    title: "客户端",
    items: ["移动端打开歌谱建议使用手机横屏", "iOS/Android 下载入口即将开放"],
  },
];

export default function HelpPage() {
  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <h1 className="text-3xl font-bold">帮助中心</h1>
      <p className="text-[var(--muted)]">按分类查看常见使用问题，若仍未解决请前往“反馈”页面提交问题。</p>
      <div className="grid md:grid-cols-2 gap-4">
        {HELP_SECTIONS.map((section) => (
          <section key={section.title} className="card-bg rounded-xl border border-[var(--border)] p-5">
            <h2 className="text-lg font-semibold mb-3">{section.title}</h2>
            <ul className="space-y-2 text-sm text-[var(--muted)]">
              {section.items.map((item) => (
                <li key={item}>- {item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
