"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

type NavbarProps = {
  userName?: string;
};

export function Navbar({ userName }: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  const isSettings = pathname?.startsWith("/settings");

  return (
    <header className="nav-armor">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/timers" className="flex items-center gap-3">
          <span className="icon-plate h-11 w-11 text-lg font-bold">⏱</span>
          <div>
            <p className="heading-mecha text-sm tracking-[0.12em] sm:text-base">
              PulseTimers
            </p>
            <p className="hidden text-[0.65rem] uppercase tracking-[0.16em] text-muted sm:block">
              Unidad de combate crono
            </p>
          </div>
        </Link>

        {userName ? (
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-bold uppercase tracking-wide text-foreground">
                {userName}
              </p>
              <p className="text-[0.65rem] uppercase tracking-[0.14em] text-muted">
                Operador en línea
              </p>
            </div>
            <Link
              href="/settings"
              className={`btn px-3 py-2 text-xs sm:text-sm ${
                isSettings ? "btn-secondary" : "btn-ghost"
              }`}
            >
              Sistemas
            </Link>
            <button
              type="button"
              className="btn btn-ghost px-3 py-2 text-xs sm:text-sm"
              onClick={handleLogout}
              disabled={loading}
            >
              {loading ? "…" : "Desconectar"}
            </button>
          </div>
        ) : null}
      </div>
    </header>
  );
}
