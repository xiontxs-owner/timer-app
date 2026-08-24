"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type NavbarProps = {
  userName?: string;
};

export function Navbar({ userName }: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  async function handleLogout() {
    setLoading(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoading(false);
      setMenuOpen(false);
    }
  }

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const isSettings = pathname?.startsWith("/settings");
  const displayName = (userName || "Operador").trim();

  function handleSystemsClick() {
    if (isSettings) {
      router.push("/timers");
    } else {
      router.push("/settings");
    }
  }

  return (
    <header className="nav-armor">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href={userName ? "/timers" : "/login"}
          className="flex min-w-0 items-center gap-3"
        >
          <span className="icon-plate h-11 w-11 shrink-0 text-lg font-bold">
            ⏱
          </span>
          <div className="min-w-0">
            <p className="heading-mecha text-sm tracking-[0.08em] sm:text-base">
              Tactikl_Timers
            </p>
            <p className="hidden text-[0.65rem] uppercase tracking-[0.16em] text-muted sm:block">
              Unidad de combate crono
            </p>
          </div>
        </Link>

        {userName ? (
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              className={`btn px-3 py-2 text-xs sm:text-sm ${
                isSettings ? "btn-primary" : "btn-ghost"
              }`}
              onClick={handleSystemsClick}
            >
              Sistemas
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                className="btn btn-ghost max-w-[min(16rem,52vw)] px-3 py-2 text-left sm:max-w-xs"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                <span className="block truncate text-xs uppercase tracking-[0.06em] sm:text-sm">
                  <span className="font-bold text-foreground">{displayName}</span>
                  <span className="text-muted">, Operador en línea</span>
                </span>
              </button>

              {menuOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 z-50 mt-2 min-w-[11rem] overflow-hidden border border-border bg-card shadow-xl"
                  style={{
                    clipPath:
                      "polygon(8px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 6px 100%, 0 calc(100% - 6px), 0 8px)",
                  }}
                >
                  <button
                    type="button"
                    role="menuitem"
                    className="btn btn-ghost w-full justify-start rounded-none border-0 px-4 py-3 text-left text-xs"
                    onClick={handleLogout}
                    disabled={loading}
                  >
                    {loading ? "Cerrando…" : "Cerrar sesión"}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}
