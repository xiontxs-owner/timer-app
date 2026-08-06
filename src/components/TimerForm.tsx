"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import {
  durationToParts,
  formatDurationLabel,
  type TimerFormInput,
} from "@/lib/validations";

type StepState = {
  key: string;
  name: string;
  minutes: string;
  seconds: string;
};

type TimerFormProps = {
  mode: "create" | "edit";
  timerId?: string;
  initial?: {
    name: string;
    repetitions: number;
    steps: { name: string; duration: number }[];
  };
};

function createStep(partial?: Partial<StepState>): StepState {
  return {
    key: crypto.randomUUID(),
    name: partial?.name ?? "",
    minutes: partial?.minutes ?? "0",
    seconds: partial?.seconds ?? "30",
  };
}

export function TimerForm({ mode, timerId, initial }: TimerFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [repetitions, setRepetitions] = useState(
    String(initial?.repetitions ?? 1)
  );
  const [steps, setSteps] = useState<StepState[]>(() => {
    if (initial?.steps?.length) {
      return initial.steps.map((step) => {
        const parts = durationToParts(step.duration);
        return createStep({
          name: step.name,
          minutes: String(parts.minutes),
          seconds: String(parts.seconds),
        });
      });
    }
    return [
      createStep({ name: "Asalto", minutes: "0", seconds: "40" }),
      createStep({ name: "Recuperación", minutes: "0", seconds: "20" }),
    ];
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const totalSeconds = useMemo(() => {
    const perRound = steps.reduce((sum, step) => {
      const minutes = Number(step.minutes) || 0;
      const seconds = Number(step.seconds) || 0;
      return sum + minutes * 60 + seconds;
    }, 0);
    const rounds = Number(repetitions) || 0;
    return perRound * rounds;
  }, [steps, repetitions]);

  function updateStep(key: string, patch: Partial<StepState>) {
    setSteps((current) =>
      current.map((step) => (step.key === key ? { ...step, ...patch } : step))
    );
  }

  function addStep() {
    setSteps((current) => [
      ...current,
      createStep({
        name: `Fase ${current.length + 1}`,
        minutes: "0",
        seconds: "30",
      }),
    ]);
  }

  function removeStep(key: string) {
    setSteps((current) =>
      current.length <= 1 ? current : current.filter((step) => step.key !== key)
    );
  }

  function moveStep(key: string, direction: -1 | 1) {
    setSteps((current) => {
      const index = current.findIndex((step) => step.key === key);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const payload: TimerFormInput = {
      name,
      repetitions: Number(repetitions),
      steps: steps.map((step) => ({
        name: step.name,
        minutes: Number(step.minutes) || 0,
        seconds: Number(step.seconds) || 0,
      })),
    };

    try {
      const response = await fetch(
        mode === "create" ? "/api/timers" : `/api/timers/${timerId}`,
        {
          method: mode === "create" ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "No se pudo desplegar el protocolo");
        return;
      }

      router.push("/timers");
      router.refresh();
    } catch {
      setError("Sin enlace al centro de mando");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto w-full max-w-3xl fade-in">
      <div className="card p-5 sm:p-8">
        <div className="mb-6">
          <p className="eyebrow">
            {mode === "create" ? "Forja de protocolos" : "Reconfiguración"}
          </p>
          <h1 className="heading-mecha mt-2 text-2xl sm:text-3xl">
            {mode === "create" ? "Crear protocolo" : "Modificar protocolo"}
          </h1>
          <p className="mt-2 text-sm text-muted sm:text-base">
            Configura el nombre de misión, las fases de combate y cuántas veces
            se repetirá el asalto completo.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="field sm:col-span-2">
            <label className="label" htmlFor="timer-name">
              Nombre de misión
            </label>
            <input
              id="timer-name"
              className="input text-lg"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Tabata, Asalto Pulse…"
              required
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="repetitions">
              Ciclos de asalto
            </label>
            <input
              id="repetitions"
              type="number"
              min={1}
              max={999}
              className="input"
              value={repetitions}
              onChange={(e) => setRepetitions(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label className="label">Tiempo total de misión</label>
            <div className="card-inset flex h-[3.05rem] items-center px-4 font-semibold tracking-wide text-foreground">
              {formatDurationLabel(totalSeconds)}
            </div>
          </div>
        </div>

        <div className="mt-2">
          <h2 className="heading-mecha mb-3 text-base tracking-[0.1em]">
            Fases del protocolo
          </h2>

          <div className="space-y-3">
            {steps.map((step, index) => (
              <div key={step.key} className="card-inset p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="badge">Fase {index + 1}</span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-ghost px-3 py-1.5 text-sm"
                      onClick={() => moveStep(step.key, -1)}
                      disabled={index === 0}
                      aria-label="Subir fase"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost px-3 py-1.5 text-sm"
                      onClick={() => moveStep(step.key, 1)}
                      disabled={index === steps.length - 1}
                      aria-label="Bajar fase"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger px-3 py-1.5 text-sm"
                      onClick={() => removeStep(step.key)}
                      disabled={steps.length <= 1}
                    >
                      Descartar
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-[1.4fr_0.7fr_0.7fr]">
                  <div>
                    <label className="label" htmlFor={`step-name-${step.key}`}>
                      Designación de fase
                    </label>
                    <input
                      id={`step-name-${step.key}`}
                      className="input"
                      value={step.name}
                      onChange={(e) =>
                        updateStep(step.key, { name: e.target.value })
                      }
                      placeholder="Ej: Asalto, Recuperación…"
                      required
                    />
                  </div>
                  <div>
                    <label
                      className="label"
                      htmlFor={`step-minutes-${step.key}`}
                    >
                      Minutos
                    </label>
                    <input
                      id={`step-minutes-${step.key}`}
                      type="number"
                      min={0}
                      max={999}
                      className="input"
                      value={step.minutes}
                      onChange={(e) =>
                        updateStep(step.key, { minutes: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label
                      className="label"
                      htmlFor={`step-seconds-${step.key}`}
                    >
                      Segundos
                    </label>
                    <input
                      id={`step-seconds-${step.key}`}
                      type="number"
                      min={0}
                      max={59}
                      className="input"
                      value={step.seconds}
                      onChange={(e) =>
                        updateStep(step.key, { seconds: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-secondary mt-3 w-full sm:w-auto"
            onClick={addStep}
          >
            + Añadir fase
          </button>
        </div>

        {error ? <div className="alert-error mt-5">{error}</div> : null}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => router.push("/timers")}
            disabled={loading}
          >
            Abortar
          </button>
          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={loading}
          >
            {loading
              ? "Desplegando…"
              : mode === "create"
                ? "Desplegar protocolo"
                : "Confirmar cambios"}
          </button>
        </div>
      </div>
    </form>
  );
}
