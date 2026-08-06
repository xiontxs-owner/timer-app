"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDurationLabel } from "@/lib/validations";

export type TimerListItem = {
  id: string;
  name: string;
  repetitions: number;
  steps: {
    id: string;
    name: string;
    duration: number;
    order: number;
  }[];
};

type TimerCardProps = {
  timer: TimerListItem;
};

export function TimerCard({ timer }: TimerCardProps) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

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
    <article className="card flex h-full flex-col p-5 transition hover:brightness-110">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="heading-mecha text-lg tracking-[0.06em] sm:text-xl">
            {timer.name}
          </h2>
          <p className="mt-1 text-xs uppercase tracking-[0.12em] text-muted">
            {timer.steps.length} fase{timer.steps.length === 1 ? "" : "s"} ·{" "}
            {timer.repetitions} ciclo{timer.repetitions === 1 ? "" : "s"}
          </p>
        </div>
        <span className="badge">{formatDurationLabel(totalSeconds)}</span>
      </div>

      <ul className="mb-5 space-y-2">
        {timer.steps.slice(0, 4).map((step) => (
          <li
            key={step.id}
            className="card-inset flex items-center justify-between px-3 py-2 text-sm"
          >
            <span className="font-semibold text-foreground">{step.name}</span>
            <span className="tabular-nums text-metal">
              {formatDurationLabel(step.duration)}
            </span>
          </li>
        ))}
        {timer.steps.length > 4 ? (
          <li className="px-1 text-xs uppercase tracking-wider text-muted">
            +{timer.steps.length - 4} fase
            {timer.steps.length - 4 === 1 ? "" : "s"} en reserva
          </li>
        ) : null}
      </ul>

      <div className="mt-auto grid grid-cols-2 gap-2 sm:grid-cols-3">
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
