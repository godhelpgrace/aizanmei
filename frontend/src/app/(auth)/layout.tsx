"use client";

import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isLight = mounted && resolvedTheme === "light";

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{
        background: isLight
          ? "linear-gradient(135deg, #faf8f3 0%, #f5eed8 50%, #faf8f3 100%)"
          : "linear-gradient(135deg, #0f0f0f 0%, #1a1505 50%, #0f0f0f 100%)",
      }}
    >
      {/* Theme toggle - top right */}
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      {/* Decorative blobs */}
      <div className="absolute top-1/4 -left-20 w-96 h-96 rounded-full opacity-20 blur-3xl"
           style={{ background: "radial-gradient(circle, var(--brand), transparent)" }} />
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 rounded-full opacity-15 blur-3xl"
           style={{ background: "radial-gradient(circle, var(--brand-hover), transparent)" }} />

      <div className="relative z-10 w-full px-4">
        {children}
      </div>
    </div>
  );
}
