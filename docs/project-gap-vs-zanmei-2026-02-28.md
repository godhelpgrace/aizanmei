# 本项目 vs zanmei.ai 功能差异对照（2026-02-28）

## 1. 本轮已补齐（代码已落地）

| 对照项 | 状态 | 本项目实现 |
|---|---|---|
| 忘记密码链路 | 已补齐 | `/forgot-password` 页面 + `/api/v1/auth/forgot-password` |
| 登录双模式后端支撑 | 已补齐 | `/api/v1/auth/login` 支持 `login_type=code/password` |
| 验证码用途区分 | 已补齐 | `/api/v1/auth/send-code` 支持 `purpose=login/register/reset` |
| 歌词增强能力 | 已补齐 | 歌词区新增 `A-/A+`、`下载LRC`、`全屏歌词`、`歌词纠错` |
| 反馈提交能力 | 已补齐 | `/feedback` 页面 + `/api/v1/feedback` POST |
| 帮助中心页面 | 已补齐 | `/help` |
| 法务页面 | 已补齐 | `/service`、`/privacy`，并兼容 `/site/service`、`/site/privacy` |
| 上架说明页面 | 已补齐 | `/release`，并兼容 `/site/release` |
| 客户端入口 | 已补齐（基础） | 导航新增 `/download` 页面 |
| 歌谱详情动作 | 已补齐（主要） | 歌谱详情页新增 `全屏看谱/下载歌谱/收藏该谱/手机看谱` |
| 歌谱独立全屏页 | 已补齐 | `/tab/[id]/full` |
| 排行榜多维度 | 已补齐 | `/top` 支持 歌曲/专辑/歌手/歌谱 四榜单 |
| 歌曲榜时间维度 | 已补齐（增强） | 今日/昨日/周榜/总榜/新歌榜 |
| 歌谱榜接口 | 已补齐 | `/api/v1/rankings/sheets` |
| 歌曲筛选维度 | 已补齐（增强） | 新增风格/节奏筛选参数（基于 tags 匹配） |
| 搜索多类型统计 | 已补齐（增强） | 搜索新增 `video`、`playlist` 类型返回与前端展示 |
| 基线路径兼容 | 已补齐（部分） | `/top/[period]`、`/user/login`、`/user/register`、`/user/forgot` |

## 2. 仍有差异（建议下一轮补齐）

| 对照项 | 当前状态 | 说明 |
|---|---|---|
| 首页聚合模块完整度 | 部分实现 | 仍未完全对齐“EP首发/热门新歌/精选视频”等完整布局与排序逻辑 |
| 歌曲列表批量操作 | 缺失 | `全选/取消/列表/播放` 工具条未在歌曲列表页实现 |
| 歌曲详情“相关内容”联动 | 部分实现 | 相关歌单/相关歌谱/相关视频聚合推荐仍可增强 |
| 歌谱详情“加入歌本” | 缺失 | 目前已有收藏与演示链路，但歌本归集未落地 |
| 歌单列表多维筛选 | 缺失 | `/box` 当前主要是列表展示，语种/流派/节奏/场景未实现 |
| 会员子站 | 缺失 | 尚未实现 `user.zanmei.ai` 子域/独立站形态 |
| Android 客户端下载 | 部分实现 | 下载页已建，Android 安装包链接仍占位 |

## 3. 本轮新增/变更文件

### 后端
- `backend/app/api/v1/auth.py`
- `backend/app/api/v1/users.py`
- `backend/app/api/v1/rankings.py`
- `backend/app/api/v1/songs.py`
- `backend/app/api/v1/search.py`
- `backend/app/api/v1/feedback.py` (new)
- `backend/app/schemas/schemas.py`
- `backend/app/main.py`

### 前端
- `frontend/src/app/(auth)/login/page.tsx`
- `frontend/src/app/(auth)/register/page.tsx`
- `frontend/src/app/(auth)/forgot-password/page.tsx` (new)
- `frontend/src/app/(main)/song/page.tsx`
- `frontend/src/app/(main)/song/[id]/page.tsx`
- `frontend/src/components/lyrics/LyricsViewer.tsx`
- `frontend/src/app/(main)/tab/[id]/page.tsx`
- `frontend/src/app/(main)/tab/[id]/full/page.tsx` (new)
- `frontend/src/app/(main)/top/page.tsx`
- `frontend/src/app/(main)/top/[period]/page.tsx` (new)
- `frontend/src/app/(main)/video/page.tsx`
- `frontend/src/app/(main)/search/page.tsx`
- `frontend/src/app/presentation/page.tsx`
- `frontend/src/components/layout/Navbar.tsx`
- `frontend/src/components/layout/Footer.tsx`
- `frontend/src/app/(main)/about/page.tsx` (new)
- `frontend/src/app/(main)/feedback/page.tsx` (new)
- `frontend/src/app/(main)/help/page.tsx` (new)
- `frontend/src/app/(main)/service/page.tsx` (new)
- `frontend/src/app/(main)/privacy/page.tsx` (new)
- `frontend/src/app/(main)/release/page.tsx` (new)
- `frontend/src/app/(main)/download/page.tsx` (new)
- `frontend/src/app/(main)/site/service/page.tsx` (new)
- `frontend/src/app/(main)/site/privacy/page.tsx` (new)
- `frontend/src/app/(main)/site/release/page.tsx` (new)
- `frontend/src/app/(main)/user/login/page.tsx` (new)
- `frontend/src/app/(main)/user/register/page.tsx` (new)
- `frontend/src/app/(main)/user/forgot/page.tsx` (new)
- `frontend/src/app/(main)/songbook/[slug]/page.tsx` (new)

## 4. 校验结果

- 前端 lint: 通过（本轮变更文件无 ESLint 错误）
- 后端语法检查: 通过（`py_compile`）
- 服务状态: `http://localhost:3000` 与 `http://localhost:8002/docs` 均可访问

