"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import useSWR from "swr";
import { SearchIcon, MenuIcon, XIcon, UserIcon, UploadIcon, ShieldIcon, LogOutIcon, HeartIcon, ListMusicIcon, BookOpenIcon, SettingsIcon } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { API_BASE, User } from "@/lib/api";

const NAV_LINKS = [
  { href: "/",          label: "发现" },
  { href: "/song",      label: "歌曲" },
  { href: "/album",     label: "专辑" },
  { href: "/artist",    label: "歌手" },
  { href: "/tab",       label: "歌谱" },
  { href: "/video",     label: "视频" },
  { href: "/top",       label: "排行" },
  { href: "/box",       label: "歌单" },
  { href: "/download",  label: "客户端" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [searchType, setSearchType] = useState("song");
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const { data: currentUser } = useSWR<User | null>(
    `${API_BASE}/users/me`,
    async (url: string) => {
      const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
      const res = await fetch(url, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) return null;
      return res.json();
    },
    { revalidateOnFocus: false }
  );
  const isAdmin = currentUser?.role === "admin";

  useEffect(() => {
    const onDocClick = (event: MouseEvent) => {
      if (!userMenuRef.current) return;
      if (!userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      const params = new URLSearchParams({ q: query.trim(), tab: searchType });
      router.push(`/search?${params.toString()}`);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      import("@/lib/api").then(({ clearToken }) => clearToken());
      setUserMenuOpen(false);
      router.push("/login");
      router.refresh();
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-nav backdrop-blur border-b border-theme">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <span className="text-xl font-bold" style={{ color: "var(--brand)" }}>
            爱赞美
          </span>
        </Link>

        {/* Nav links — desktop */}
        <nav className="hidden md:flex items-center gap-1 ml-4">
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                pathname === href || (href !== "/" && pathname.startsWith(href))
                  ? "bg-brand/10 text-[var(--brand)]"
                  : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex-1" />

        {/* Search */}
        <form onSubmit={handleSearch} className="hidden md:flex items-center">
          <div className="relative flex items-center bg-[var(--card-bg)] border border-[var(--border)] rounded-full focus-within:border-[var(--brand)] transition-all duration-200 w-64 focus-within:w-72">
            <SearchIcon size={14} className="ml-3 text-[var(--muted)]" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索..."
              className="flex-1 px-2 py-1.5 text-sm bg-transparent outline-none w-full"
            />
            <div className="border-l border-[var(--border)] h-5 mx-1" />
            <select
              value={searchType}
              onChange={(e) => setSearchType(e.target.value)}
              className="bg-transparent text-xs text-[var(--muted)] outline-none cursor-pointer py-1.5 pr-3 pl-1 rounded-r-full hover:text-[var(--foreground)] appearance-none"
              style={{ textAlignLast: "center" }}
            >
              <option value="song">歌曲</option>
              <option value="artist">音乐人</option>
              <option value="album">专辑</option>
              <option value="video">MV</option>
              <option value="sheet">歌谱</option>
              <option value="playlist">歌单</option>
            </select>
          </div>
        </form>

        <ThemeToggle />

        {isAdmin && (
          <>
            <Link href="/upload" className="btn-ghost rounded-full p-2" title="上传资源">
              <UploadIcon size={18} />
            </Link>
            <Link href="/admin" className="btn-ghost rounded-lg px-3 py-1.5 flex items-center gap-1.5 text-sm font-medium" title="管理控制台">
              <ShieldIcon size={15} />
              <span className="hidden sm:inline">管理控制台</span>
            </Link>
          </>
        )}

        {/* User dropdown */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            className="btn-ghost rounded-full p-2"
            onClick={() => setUserMenuOpen((v) => !v)}
            title="个人中心"
          >
            {currentUser ? (
              <span className="w-[18px] h-[18px] rounded-full bg-[var(--brand)]/20 text-[var(--brand)] text-[11px] font-bold inline-flex items-center justify-center">
                {(currentUser.nickname?.[0] || currentUser.email?.[0] || "U").toUpperCase()}
              </span>
            ) : (
              <UserIcon size={18} />
            )}
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-xl border border-[var(--border)] bg-[var(--card-bg)] shadow-xl p-1.5 z-50">
              {currentUser ? (
                <>
                  <Link href="/user" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-black/5 dark:hover:bg-white/10" onClick={() => setUserMenuOpen(false)}>
                    <UserIcon size={15} /> 会员中心
                  </Link>
                  <Link href="/user?tab=profile" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-black/5 dark:hover:bg-white/10" onClick={() => setUserMenuOpen(false)}>
                    <SettingsIcon size={15} /> 账号设置
                  </Link>
                  <Link href="/user?tab=favorites" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-black/5 dark:hover:bg-white/10" onClick={() => setUserMenuOpen(false)}>
                    <HeartIcon size={15} /> 我的收藏
                  </Link>
                  <Link href="/user?tab=playlists" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-black/5 dark:hover:bg-white/10" onClick={() => setUserMenuOpen(false)}>
                    <ListMusicIcon size={15} /> 我的歌单
                  </Link>
                  <Link href="/user?tab=sheets" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-black/5 dark:hover:bg-white/10" onClick={() => setUserMenuOpen(false)}>
                    <BookOpenIcon size={15} /> 我的歌谱
                  </Link>
                  {isAdmin && (
                    <Link href="/admin" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-black/5 dark:hover:bg-white/10" onClick={() => setUserMenuOpen(false)}>
                      <ShieldIcon size={15} /> 管理控制台
                    </Link>
                  )}
                  <button type="button" className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={handleLogout}>
                    <LogOutIcon size={15} /> 退出登录
                  </button>
                </>
              ) : (
                <Link href="/login" className="block px-3 py-2 rounded-lg text-sm hover:bg-black/5 dark:hover:bg-white/10" onClick={() => setUserMenuOpen(false)}>
                  登录 / 注册
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button className="md:hidden btn-ghost p-2" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <XIcon size={20} /> : <MenuIcon size={20} />}
        </button>
      </div>

      {/* Mobile nav */}
      {menuOpen && (
        <div className="md:hidden border-t border-[var(--border)] bg-[var(--background)] px-4 py-3 space-y-1">
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="block px-3 py-2 rounded-lg text-sm"
              onClick={() => setMenuOpen(false)}
            >
              {label}
            </Link>
          ))}
          {isAdmin && (
            <Link href="/admin" className="block px-3 py-2 rounded-lg text-sm" onClick={() => setMenuOpen(false)}>
              管理控制台
            </Link>
          )}
          <form onSubmit={handleSearch} className="pt-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索…"
              className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--card-bg)]
                         border border-[var(--border)] outline-none"
            />
          </form>
        </div>
      )}
    </header>
  );
}
