export interface HelpArticle {
  slug: string;
  category: string;
  title: string;
  summary: string;
  content: string[];
}

export const helpArticles: HelpArticle[] = [
  {
    slug: "search-and-filter",
    category: "新手入门",
    title: "如何搜索歌曲与歌谱",
    summary: "使用顶部搜索、歌曲筛选和歌谱分类快速定位需要的资源。",
    content: [
      "顶部导航支持统一搜索，输入歌曲名、歌手名、专辑名后会返回多类型结果。",
      "歌曲页支持语种、风格、节奏、首字母和排序组合筛选，适合聚会前快速选曲。",
      "歌谱页支持分类、首字母和关键字筛选，同一首歌可从歌谱详情页进入全屏或演示模式。",
    ],
  },
  {
    slug: "playlist-and-songbook",
    category: "功能说明",
    title: "如何创建歌单与加入歌本",
    summary: "歌单用于聚会前整理曲目，歌谱详情页可直接加入歌本。",
    content: [
      "歌单页右上角支持新建歌单，歌曲详情页和列表悬浮操作中都可以加入歌单。",
      "歌谱详情页的“加入歌本”会把所属歌曲加入到你选择的歌单中，用作歌本归集。",
      "歌单详情页支持播放全部、批量选择、批量加入播放列表，适合礼拜前排练。",
    ],
  },
  {
    slug: "presentation-mode",
    category: "客户端与演示",
    title: "如何进入演示模式",
    summary: "支持歌词/歌谱切换、全屏、背景和透明度设置。",
    content: [
      "可从歌曲详情、歌谱详情或演示列表面板进入演示模式。",
      "演示设置支持切换歌谱模式和歌词模式，并持久化保存背景图片、窗口透明度和歌词样式。",
      "歌谱模式支持上移、下移、复位、缩放和锁定，适合现场投影修正页面位置。",
    ],
  },
  {
    slug: "account-and-code-login",
    category: "会员与账号",
    title: "验证码登录与忘记密码",
    summary: "支持账号密码和邮箱验证码两种登录方式。",
    content: [
      "登录页支持密码登录与验证码登录，验证码按登录、注册、重置三种用途区分。",
      "忘记密码页面可通过邮箱验证码重设密码。",
      "如果验证码未收到，建议先检查垃圾邮件，再确认邮箱地址是否填写正确。",
    ],
  },
  {
    slug: "sheet-and-lyric-issues",
    category: "常见问题",
    title: "歌谱加载失败或歌词不正确怎么办",
    summary: "先排查资源状态，再通过反馈页提交纠错信息。",
    content: [
      "如果歌谱为空白，请先确认资源是否已经审核通过，并刷新页面重试。",
      "歌词区支持下载 LRC、字号调整和歌词纠错；歌谱详情页支持收藏、全屏和手机看谱。",
      "遇到资源错误时，可在反馈页提交目标类型、目标 ID 和修正内容，便于后台快速处理。",
    ],
  },
];

export const helpCategories = Array.from(new Set(helpArticles.map((article) => article.category)));
