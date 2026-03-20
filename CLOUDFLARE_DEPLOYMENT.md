# 爱赞美项目 Cloudflare 部署指南

很多开发者误以为 Cloudflare Pages 只支持纯静态网页（HTML/CSS/JS）。但实际上，**Cloudflare 已经原生支持 Next.js 的全栈特性（包括动态路由、SSR、API 重写等）**。

因此，你有两种部署方案。**强烈推荐方案一**，可以做到**零功能妥协、几乎零代码修改**。

---

## 方案一：使用 Cloudflare Edge Runtime（🌟 推荐：不改动任何功能）

借助 `@cloudflare/next-on-pages`，你的 Next.js 项目（包含 `[id]` 动态路由和 `rewrites`）可以被编译为 Cloudflare Worker 运行在边缘节点上。**你不需要阉割任何现有功能。**

### 部署步骤：

1. **准备工作**：确保你的 FastAPI 后端已经部署在某个公网服务器上（如 `https://api.yourdomain.com`）。
2. **在 Cloudflare Dashboard 创建项目**：
   - 选择 **Pages** -> **Connect to Git**，绑定你的 GitHub/GitLab 仓库。
3. **配置构建设置（Build Settings）**：
   - **Framework preset**: 选择 `Next.js`
   - **Build command**: `npx @cloudflare/next-on-pages@1`
   - **Build output directory**: `.vercel/output/static`
4. **配置环境变量（Environment Variables）**：
   - 添加 `NODE_VERSION` = `20`（非常重要，确保兼容性）。
   - 添加 `NEXT_PUBLIC_API_URL` = `你的真实后端 API 地址`。
5. **点击部署**即可！Cloudflare 会自动处理 Next.js 的动态路由和中间件。

---

## 方案二：纯静态改造方案（如果强行要求纯静态输出）

如果你出于某些原因（如完全脱离 Serverless 运行，或想托管在普通的静态 OSS/S3 上），必须使用 Next.js 的 `output: "export"`，那么你需要对项目进行以下改造，以**保持用户体验不变，但改变底层实现**：

### 1. 修改 Next.js 配置文件
纯静态导出不支持 Next.js 的自带图片优化和 API 重写（Rewrites）。
在 `frontend/next.config.mjs` 中修改：
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export", // 强制纯静态导出
  images: {
    unoptimized: true, // 禁用自带图片优化（必须）
    remotePatterns: [/* 保持原样 */],
  },
  // 必须删除 rewrites() 块，纯静态不支持该功能
};
export default nextConfig;
```

### 2. 改造动态路由 (`[id]` 目录)
**这是最大的改造点**。Next.js 的静态导出在遇到 `/app/(main)/artist/[id]/page.tsx` 这种动态路由时，会要求你在编译时提供所有可能的 ID（`generateStaticParams`）。如果 ID 是数据库动态生成的，这行不通。

**不改功能的平替改造方案**：
将**路径参数**改为**查询参数（Query Parameters）**。
- **改动前**：`/artist/12345` -> 对应 `/artist/[id]/page.tsx`
- **改动后**：`/artist?id=12345` -> 对应 `/artist/page.tsx`

在代码中，使用 `useSearchParams()` 获取 ID 并在客户端（Client-side）发起请求加载数据：
```tsx
"use client";
import { useSearchParams } from 'next/navigation';

export default function ArtistPage() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  
  // 使用 SWR 或 useEffect 根据 id 获取数据...
}
```
*(需要对项目中所有的 `[id]` 文件夹进行此重构：包括 `album/[id]`, `artist/[id]`, `song/[id]`, `tab/[id]` 等)*

### 3. API 跨域与直连配置 (CORS)
由于去掉了 `rewrites` 代理，前端将直接向 FastAPI 后端发起跨域请求。
- **前端**：`src/lib/api.ts` 已经做得很好了，它会直接使用 `NEXT_PUBLIC_API_URL` 作为基础路径。
- **后端**：检查 `backend/app/main.py`。目前的 CORS 配置是：
  ```python
  app.add_middleware(
      CORSMiddleware,
      allow_origins=[settings.FRONTEND_URL, "http://localhost:3000", ...],
      # ...
  )
  ```
  在生产环境的 `.env` 中，将 `FRONTEND_URL` 设置为你部署后的 Cloudflare Pages 域名（例如 `https://your-project.pages.dev`）即可。

---

## 总结建议

如果你希望**“不改项目功能且最小化代码改动”**，请毫不犹豫地选择 **方案一（Next-on-Pages）**。你只需在 Cloudflare 控制台改一行构建命令，项目原封不动即可完美跑在 Cloudflare 上！

*(注：为了保障无论是哪种方案都能顺利打包，我已经顺手修复了你项目 `frontend/src/app/(main)/tab/[id]/page.tsx` 中遗留的一个 TypeScript 类型错误，现在项目可以正常 `npm run build` 了！)*
