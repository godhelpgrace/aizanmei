# 本项目 vs zanmei.ai 差异追踪（2026-03-06）

## 本轮已补齐

- 演示列表浮层只保留在歌谱页：已从全站 layout 和歌曲列表页移除，改为仅在 `/tab` 与 `/tab/[id]` 显示。
- 歌曲行操作区收敛：移除了“加入演示列表”按钮，保留并修正 `播放 / 加入队列 / 添加到歌单 / 点赞 / 收藏 / 下载`。
- 非音频歌曲操作限制：`添加到歌单 / 点赞 / 收藏` 不再依赖 `has_audio`，避免无音频歌曲无法操作。
- 音乐人页歌谱卡片：增加首张歌谱预览图与“查看歌谱”入口，修复歌谱列表只能看到占位块的问题。
- 歌单弹窗：创建歌单后会立即追加歌曲，再落库；已有歌单追加逻辑保留并补强错误提示。
- 管理后台歌曲分类：歌曲管理详情弹窗新增 `语种 / 风格 / 节奏 / 其它标签` 编辑与保存，对应后端新增 `/api/v1/admin/songs/{song_id}` 更新接口。

## 当前已对齐的关键链路

- 首页聚合：发现页已补 `EP 首发 / 推荐歌曲 / 热门新歌 / 精选视频`。
- 歌曲列表：已具备 `搜索 / 语种 / 风格 / 节奏 / 首字母 / 排序 / 批量操作`。
- 歌曲详情：已具备 `歌词字号 / LRC 下载 / 歌词纠错 / 全屏歌词 / 相关歌单 / 相关歌谱 / 相关视频`。
- 歌单页：已具备 `搜索 / 官方精选 / 我的歌单 / 推荐/最新/热门`。
- 音乐人详情：已具备 `主页 / 详细资料 / 专辑 / 歌曲 / 视频 / 歌谱` 六个页签。
- 歌谱页：已具备 `分类 / 首字母 / 详情 / 全屏看谱 / 演示模式 / 收藏 / 加入歌本 / 手机看谱`。
- 帮助中心：已具备分类页与文章详情页。

## 仍未完全复刻的点

- 歌单列表高维筛选：当前尚未补齐 zanmei.ai 的 `语种 / 流派 / 节奏 / 场景` 四维结构化筛选，主要受限于现有 `Playlist` 数据模型字段不足。
- 视频页分区深度：已有分类聚合与上传入口，但还未完全复刻 zanmei.ai 的“专题推荐 + 更多分类区块”布局。
- 排行榜音乐人页：本项目已有多榜单，但还未单独细化音乐人榜页体验。
- 会员子站：`user.zanmei.ai` 形态仍未实现。

## 本轮修改文件

### 前端
- `frontend/src/app/(main)/layout.tsx`
- `frontend/src/app/(main)/song/page.tsx`
- `frontend/src/app/(main)/tab/page.tsx`
- `frontend/src/app/(main)/tab/[id]/page.tsx`
- `frontend/src/components/songs/SongList.tsx`
- `frontend/src/components/songs/AddToPlaylistModal.tsx`
- `frontend/src/app/(main)/artist/[id]/page.tsx`
- `frontend/src/app/admin/songs/page.tsx`
- `frontend/src/lib/api.ts`

### 后端
- `backend/app/api/admin/admin_main.py`

## 校验

- 前端 lint：通过
- 后端语法检查：通过
