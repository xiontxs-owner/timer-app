"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useTheme } from "@/components/ThemeProvider";
import { resolveProtocolTheme, themeClassName } from "@/lib/theme";
import { formatDurationLabel } from "@/lib/validations";

export type TimerListItem = {
  id: string;
  name: string;
  repetitions: number;
  theme?: string | null;
  sortOrder?: number;
  steps: {
    id: string;
    name: string;
    duration: number;
    position?: number;
    order?: number;
  }[];
};

type TimerCardProps = {
  timer: TimerListItem;
};

export function TimerCard({ timer }: TimerCardProps) {
  const router = useRouter();
  const { theme: interfaceTheme } = useTheme();
  const [deleting, setDeleting] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const resolvedTheme = useMemo(
    () => resolveProtocolTheme(timer.theme, interfaceTheme),
    [timer.theme, interfaceTheme]
  );

  const totalSeconds =
    timer.steps.reduce((sum, step) => sum + step.duration, 0) *
    timer.repetitions;

  async function handleDelete() {
    const confirmed = window.confirm(
      `¿Destruir el protocolo "${timer.name}"? Esta acción es irreversible.`
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      const response = await fetch(`/api/timers/${timer.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json();
        alert(data.error || "No se pudo destruir el protocolo");
        return;
      }
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <article
      className={`card protocol-theme-card flex h-full flex-col p-5 transition hover:brightness-110 ${themeClassName(resolvedTheme)}`}
      data-theme={resolvedTheme}
      data-protocol-theme={timer.theme ?? "default"}
    >
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          className="min-w-0 flex-1 text-left"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-label={
            expanded
              ? `Contraer fases de ${timer.name}`
              : `Expandir fases de ${timer.name}`
          }
        >
          <h2 className="heading-mecha text-lg tracking-[0.06em] sm:text-xl">
            {timer.name}
          </h2>
          <p className="mt-1 text-xs uppercase tracking-[0.12em] text-muted">
            {timer.steps.length} fase{timer.steps.length === 1 ? "" : "s"} ·{" "}
            {timer.repetitions} ciclo{timer.repetitions === 1 ? "" : "s"}
          </p>
        </button>

        <div className="flex shrink-0 items-center gap-2">
          <span className="badge duration-label shrink-0">
            {formatDurationLabel(totalSeconds)}
          </span>
          <button
            type="button"
            className="protocol-expand-btn"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-label={expanded ? "Contraer fases" : "Expandir fases"}
            title={expanded ? "Contraer" : "Expandir"}
          >
            <span className="protocol-expand-arrow" aria-hidden>
              {expanded ? "▲" : "▼"}
            </span>
          </button>
        </div>
      </div>

      {expanded ? (
        <ul className="mt-4 mb-5 space-y-2">
          {timer.steps.map((step) => (
            <li
              key={step.id}
              className="card-inset flex items-center justify-between px-3 py-2 text-sm"
            >
              <span className="font-semibold text-foreground">{step.name}</span>
              <span className="duration-label tabular-nums text-metal">
                {formatDurationLabel(step.duration)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-auto grid grid-cols-2 gap-2 pt-5 sm:grid-cols-3">
        <Link
          href={`/timers/${timer.id}/run`}
          className="btn btn-primary col-span-2 sm:col-span-1"
        >
          Desplegar
        </Link>
        <Link href={`/timers/${timer.id}`} className="btn btn-secondary">
          Ajustar
        </Link>
        <button
          type="button"
          className="btn btn-danger"
          onClick={handleDelete}
          disabled={deleting}
        >
          {deleting ? "…" : "Destruir"}
        </button>
      </div>
    </article>
  );
}
