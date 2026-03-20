# zanmei.ai 全功能测试报告（用于本项目功能缺失对照）

- 测试对象: https://www.zanmei.ai
- 测试日期: 2026-02-27
- 测试方式: 页面级功能走查 + 链路点击验证 + 内容能力清点
- 测试目标: 提炼 `zanmei.ai` 的功能基线，供本项目逐项比对

---

## 1. 测试范围与限制

### 1.1 本次已覆盖
- 公共站点核心页面: 首页、乐库、音乐人、专辑、歌曲、视频、歌单、歌谱、排行榜、帮助、关于/联系/上架
- 典型详情页: 歌曲详情、歌谱详情、歌谱全屏页、歌本页、音乐人页、歌单页
- 用户入口: 登录页、`user.zanmei.ai` 会员入口
- 搜索能力: 搜索结果页（含“无结果”场景）
- 外链能力: App Store、客户端下载入口

### 1.2 受限项（需你在真实浏览器复验）
以下 URL 在抓取环境中多次返回 `Cache miss / UnexpectedStatusCode`，不等于 100% 站点故障：
- `https://www.zanmei.ai/top/artist`
- `https://www.zanmei.ai/user/register`
- `https://www.zanmei.ai/user/forgot`
- `https://www.zanmei.ai/site/service.html`
- `https://www.zanmei.ai/site/privacy.html`

> 说明: 搜索引擎快照显示其中部分页面存在内容，因此更可能是抓取防护或反爬策略，需要你用本地浏览器最终确认。

---

## 2. 功能基线清单（建议直接对照本项目）

> 状态定义:
- `PASS`: 已验证可达且结构/功能明确
- `PARTIAL`: 页面可达，但关键动作未能在当前环境完整验证
- `BLOCKED`: 受登录/抓取限制，需人工复验

| ID | 模块 | 基线功能（zanmei.ai） | 结果 | 证据 URL |
|---|---|---|---|---|
| F-001 | 全局导航 | 顶部统一导航（发现/乐库/歌单/歌谱/客户端） | PASS | https://www.zanmei.ai/ |
| F-002 | 全局搜索 | 站内搜索入口 + 搜索历史/清空 | PASS | https://www.zanmei.ai/ |
| F-003 | 首页聚合 | 精选歌单/推荐专辑/EP首发/推荐歌曲/热门新歌/精选视频 | PASS | https://www.zanmei.ai/ |
| F-004 | 乐库入口 | 二级导航（音乐人/专辑/视频/歌曲/排行榜） | PASS | https://www.zanmei.ai/music/ |
| F-005 | 音乐人列表 | 推荐音乐人、TOP榜、歌曲计数 | PASS | https://www.zanmei.ai/artist/ |
| F-006 | 音乐人详情 | 主页/详细资料/专辑列表/歌曲列表/视频列表/歌谱列表 | PASS | https://www.zanmei.ai/artist/jia-nan-shi-ge.html |
| F-007 | 专辑列表筛选 | 类型/流派/语言/首字母筛选 | PASS | https://www.zanmei.ai/album/ |
| F-008 | 歌曲列表筛选 | 语言/风格/节奏/首字母筛选 | PASS | https://www.zanmei.ai/song/ |
| F-009 | 歌曲列表批量操作 | 全选/取消/列表/播放 | PASS | https://www.zanmei.ai/song/ |
| F-010 | 歌曲详情播放器 | 歌曲主页+歌词区+歌词字号/全屏歌词入口 | PASS | https://www.zanmei.ai/song/53708.html |
| F-011 | 歌词能力 | LRC下载、歌词纠错入口、文本歌词+LRC并存 | PASS | https://www.zanmei.ai/song/53708.html |
| F-012 | 歌曲关联内容 | 相关歌单/相关歌谱/相关视频入口 | PARTIAL | https://www.zanmei.ai/song/53708.html |
| F-013 | 歌曲相关歌谱页 | 支持排序（默认/人气/下载/收藏/推荐） | PASS | https://www.zanmei.ai/song/53708/tab.html |
| F-014 | 视频列表页 | 视频分类（专题/MV&现场/歌词字幕/舞蹈/访谈/故事/赞美会） | PASS | https://www.zanmei.ai/video/ |
| F-015 | 视频上传入口 | 页面有“上传视频”入口 | PARTIAL | https://www.zanmei.ai/video/ |
| F-016 | 歌单列表页 | 多维筛选（语种/流派/节奏/场景） | PASS | https://www.zanmei.ai/box/ |
| F-017 | 歌单详情页 | 播放全部/收藏/点赞/分享/手机听歌 + 曲目列表 | PASS | https://www.zanmei.ai/box/770358.html |
| F-018 | 歌谱列表页 | 调号/拍号/格式/首字母筛选 | PASS | https://www.zanmei.ai/tab/ |
| F-019 | 歌谱详情页 | 打包下载/全屏看谱/收藏/加入歌本/手机看谱 | PASS | https://www.zanmei.ai/tab/2040.html |
| F-020 | 歌谱全屏页 | 独立全屏页面 + 滚屏/节拍相关控件 | PASS | https://www.zanmei.ai/tab/2040/full.html |
| F-021 | 歌本页 | 歌本维度浏览与曲目清单 | PASS | https://www.zanmei.ai/songbook/canaan-hymns.html |
| F-022 | 排行榜-歌曲 | 今日/昨日/上周/本周 + TOP列表 | PASS | https://www.zanmei.ai/top/today |
| F-023 | 排行榜-专辑 | 专辑人气TOP20 | PASS | https://www.zanmei.ai/top/album |
| F-024 | 排行榜-歌谱 | 歌谱人气TOP20 + 维度标签（调号/拍号/类型/乐器） | PASS | https://www.zanmei.ai/top/tab |
| F-025 | 排行榜-音乐人 | 音乐人排行入口可见（页面抓取异常） | BLOCKED | https://www.zanmei.ai/top/artist |
| F-026 | 登录页 | 双模式登录（账号密码 / 邮箱验证码） | PASS | https://www.zanmei.ai/user/login |
| F-027 | 忘记密码 | 登录页有“忘记密码了”入口 | BLOCKED | https://www.zanmei.ai/user/forgot |
| F-028 | 注册 | 登录页/首页有“注册”入口，注册页内容可见于快照 | BLOCKED | https://www.zanmei.ai/user/register |
| F-029 | 会员子站 | `user.zanmei.ai` 可达并与主站导航互通 | PASS | https://user.zanmei.ai/ |
| F-030 | 帮助中心 | 帮助分类（新手/功能/会员/常见问题/客户端） | PASS | https://www.zanmei.ai/help/ |
| F-031 | 帮助文章详情 | 帮助详情可打开 | PASS | https://www.zanmei.ai/help/388.html |
| F-032 | 法务页面 | 服务协议、隐私声明入口存在 | PARTIAL | https://www.zanmei.ai/user/login |
| F-033 | 关于/联系/上架 | 静态信息页完整（邮箱、上架要求） | PASS | https://www.zanmei.ai/site/release.html |
| F-034 | 客户端分发 | Android/iOS 下载入口 + App Store 详情页 | PASS | https://apps.apple.com/cn/app/%E8%B5%9E-%E8%B5%9E%E7%BE%8E%E8%AF%97%E7%BD%91-%E5%90%AC%E9%9F%B3%E4%B9%90-%E5%88%86%E4%BA%AB%E7%88%B1/id6746474515 |
| F-035 | 搜索结果页 | 统一多类型统计（歌曲/音乐人/专辑/MV/歌词/歌谱/歌单） | PASS | https://www.zanmei.ai/search/song |

---

## 3. 关键体验与可复刻细节（你最该比对）

### 3.1 歌曲详情页能力（高优先）
- 歌词区内建:
  - `下载LRC`
  - `歌词纠错`
  - `A- / A+`
  - `全屏歌词`
- 关联区:
  - 相关歌单
  - 相关歌谱
  - 相关视频
- 批量播放工具条（全选/取消/列表/播放）

参考页: `https://www.zanmei.ai/song/53708.html`

### 3.2 歌谱链路（高优先）
- 歌谱详情页具备:
  - `打包下载`
  - `全屏观看`
  - `收藏该谱`
  - `加入歌本`
  - `手机看谱`
- 全屏看谱是独立 URL（`/full.html`）
- 歌谱列表有高维筛选（调号/拍号/格式/首字母）

参考页:
- `https://www.zanmei.ai/tab/`
- `https://www.zanmei.ai/tab/2040.html`
- `https://www.zanmei.ai/tab/2040/full.html`

### 3.3 视频链路（高优先）
- 视频列表按分类分区展示（推荐 + “更多XX”）
- 有 `上传视频` 入口

参考页: `https://www.zanmei.ai/video/`

### 3.4 排行榜链路（中高优先）
- 歌曲排行支持时间维度切换（昨日/今日/上周/本周）
- 专辑排行、歌谱排行独立页

参考页:
- `https://www.zanmei.ai/top/today`
- `https://www.zanmei.ai/top/album`
- `https://www.zanmei.ai/top/tab`

---

## 4. 已观察到的风险/异常（用于你核对“差异”时参考）

> 以下是本次测试中“可观察到”的现象，未必是线上真实故障，需你浏览器复验。

1. `top/artist` 多次无法抓取（`Cache miss`）。
2. 注册/忘记密码页 URL 抓取失败，但搜索快照显示页面内容存在。
3. 服务协议/隐私页直开抓取失败，但搜索快照显示正文存在。
4. 某些详情页显示地区限制提示（例如歌曲/音乐人页提示当前地区不可用）。
5. 歌谱全屏页出现 Adobe Flash 兼容提示（历史实现痕迹，现代浏览器可用性需人工确认）。

---

## 5. 建议你在本项目做的“缺失对照”方法

按下面清单逐项打勾，最快找出缺口：

- [ ] 顶层信息架构是否一致（发现/乐库/歌单/歌谱/客户端）
- [ ] 歌曲页是否具备 4 类筛选（语言/风格/节奏/首字母）
- [ ] 歌曲详情是否具备歌词增强能力（LRC下载、纠错、字号、全屏）
- [ ] 歌谱详情是否具备完整操作（下载、全屏、收藏、加入歌本、手机看谱）
- [ ] 歌谱全屏页是否独立且可操作
- [ ] 视频页是否具备分类与“上传视频”入口
- [ ] 排行榜是否具备多维榜单与时间维度切换
- [ ] 用户系统是否具备双登录模式（密码 + 邮箱验证码）
- [ ] 帮助中心、法务页、投稿上架页是否完整
- [ ] 外链客户端分发是否可用（Android/iOS）

---

## 6. 本报告结论（给你直接用）

`zanmei.ai` 的公开功能基线已可用于你当前项目做“差异扫描”。

优先建议对照模块（从高到低）：
1. 歌谱链路（列表筛选 -> 详情 -> 全屏）
2. 歌曲详情链路（播放器 + 歌词增强 + 关联内容）
3. 视频链路（分类 + 上传入口 + 详情播放）
4. 排行榜链路（歌曲/专辑/歌谱/音乐人）
5. 用户与帮助链路（登录/注册/找回/协议/隐私/帮助）

