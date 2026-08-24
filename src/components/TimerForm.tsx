"use client";

import { useRouter } from "next/navigation";
import {
  FormEvent,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from "react";
import {
  DEFAULT_START_BEEP,
  START_BEEP_OPTIONS,
  type StartBeepType,
} from "@/lib/sounds";
import {
  PROTOCOL_THEME_DEFAULT,
  THEME_OPTIONS,
  normalizeProtocolTheme,
  type ProtocolTheme,
} from "@/lib/theme";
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
  startBeep: StartBeepType;
};

type TimerFormProps = {
  mode: "create" | "edit";
  timerId?: string;
  initial?: {
    name: string;
    repetitions: number;
    theme?: string | null;
    steps: {
      name: string;
      duration: number;
      startBeep?: StartBeepType | string;
    }[];
  };
};

function createStep(partial?: Partial<StepState>): StepState {
  return {
    key: crypto.randomUUID(),
    name: partial?.name ?? "",
    minutes: partial?.minutes ?? "0",
    seconds: partial?.seconds ?? "30",
    startBeep: partial?.startBeep ?? DEFAULT_START_BEEP,
  };
}

function normalizeStartBeep(value: unknown): StartBeepType {
  return value === "descending" ? "descending" : "ascending";
}

export function TimerForm({ mode, timerId, initial }: TimerFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [repetitions, setRepetitions] = useState(
    String(initial?.repetitions ?? 1)
  );
  const [theme, setTheme] = useState<ProtocolTheme>(() =>
    normalizeProtocolTheme(initial?.theme)
  );
  const [steps, setSteps] = useState<StepState[]>(() => {
    if (initial?.steps?.length) {
      return initial.steps.map((step) => {
        const parts = durationToParts(step.duration);
        return createStep({
          name: step.name,
          minutes: String(parts.minutes),
          seconds: String(parts.seconds),
          startBeep: normalizeStartBeep(step.startBeep),
        });
      });
    }
    return [
      createStep({
        name: "Asalto",
        minutes: "0",
        seconds: "40",
        startBeep: "ascending",
      }),
      createStep({
        name: "Recuperación",
        minutes: "0",
        seconds: "20",
        startBeep: "descending",
      }),
    ];
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);
  const dragKeyRef = useRef<string | null>(null);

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
        startBeep: DEFAULT_START_BEEP,
      }),
    ]);
  }

  function removeStep(key: string) {
    setSteps((current) =>
      current.length <= 1 ? current : current.filter((step) => step.key !== key)
    );
  }

  function reorder(fromKey: string, toKey: string) {
    if (fromKey === toKey) return;
    setSteps((current) => {
      const from = current.findIndex((s) => s.key === fromKey);
      const to = current.findIndex((s) => s.key === toKey);
      if (from < 0 || to < 0) return current;
      const next = [...current];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  }

  function handleDragStart(key: string, event: DragEvent) {
    dragKeyRef.current = key;
    setDragKey(key);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", key);
    const row = (event.currentTarget as HTMLElement).closest("tr");
    if (row) {
      try {
        event.dataTransfer.setDragImage(row, 24, 20);
      } catch {
        // some browsers may reject custom drag images
      }
    }
  }

  function handleDragEnd() {
    dragKeyRef.current = null;
    setDragKey(null);
    setOverKey(null);
  }

  function handleDragOver(key: string, event: DragEvent) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (overKey !== key) setOverKey(key);
  }

  function handleDrop(key: string, event: DragEvent) {
    event.preventDefault();
    const from =
      dragKeyRef.current || event.dataTransfer.getData("text/plain");
    if (from) reorder(from, key);
    setDragKey(null);
    setOverKey(null);
    dragKeyRef.current = null;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const payload: TimerFormInput = {
      name,
      repetitions: Number(repetitions),
      theme,
      steps: steps.map((step) => ({
        name: step.name,
        minutes: Number(step.minutes) || 0,
        seconds: Number(step.seconds) || 0,
        startBeep: step.startBeep,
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
    <form onSubmit={handleSubmit} className="mx-auto w-full max-w-5xl fade-in">
      <div className="card p-5 sm:p-8">
        <div className="mb-6">
          <p className="eyebrow">
            {mode === "create" ? "Forja de protocolos" : "Reconfiguración"}
          </p>
          <h1 className="heading-mecha mt-2 text-2xl sm:text-3xl">
            {mode === "create" ? "Crear protocolo" : "Modificar protocolo"}
          </h1>
          <p className="mt-2 text-sm text-muted sm:text-base">
            Nombre, tema visual, ciclos y fases. Arrastra las filas para
            reordenar.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="field sm:col-span-2 lg:col-span-1">
            <label className="label" htmlFor="timer-name">
              Nombre del protocolo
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
            <label className="label" htmlFor="protocol-theme">
              Tema del protocolo
            </label>
            <select
              id="protocol-theme"
              className="input phases-select"
              value={theme}
              onChange={(e) =>
                setTheme(normalizeProtocolTheme(e.target.value))
              }
            >
              <option value={PROTOCOL_THEME_DEFAULT}>
                Tema de la interfaz (general)
              </option>
              {THEME_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.title}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[0.7rem] leading-snug text-muted">
              Solo aplica al desplegar esta misión. No cambia el tema de SISTEMAS.
            </p>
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
            <label className="label" htmlFor="total-protocol">
              Tiempo total de protocolo
            </label>
            <div
              id="total-protocol"
              className="card-inset flex h-[3.05rem] items-center px-4 font-semibold tracking-wide text-foreground"
            >
              {formatDurationLabel(totalSeconds)}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 className="heading-mecha text-base tracking-[0.1em]">
              Fases del protocolo
            </h2>
            <p className="text-xs text-muted">
              Arrastra ⋮⋮ para reordenar
            </p>
          </div>

          <div className="phases-table-wrap">
            <table className="phases-table">
              <thead>
                <tr>
                  <th className="phases-col-handle" aria-label="Reordenar" />
                  <th className="phases-col-name">Designación de fase</th>
                  <th className="phases-col-num">Minutos</th>
                  <th className="phases-col-num">Segundos</th>
                  <th className="phases-col-beep">Pitido de inicio</th>
                  <th className="phases-col-actions" aria-label="Eliminar" />
                </tr>
              </thead>
              <tbody>
                {steps.map((step, index) => {
                  const isDragging = dragKey === step.key;
                  const isOver = overKey === step.key && dragKey !== step.key;
                  return (
                    <tr
                      key={step.key}
                      className={`phases-row ${isDragging ? "is-dragging" : ""} ${
                        isOver ? "is-drop-target" : ""
                      }`}
                      onDragOver={(e) => handleDragOver(step.key, e)}
                      onDrop={(e) => handleDrop(step.key, e)}
                      onDragLeave={() => {
                        if (overKey === step.key) setOverKey(null);
                      }}
                    >
                      <td className="phases-col-handle">
                        <span
                          className="phases-handle"
                          role="button"
                          tabIndex={0}
                          draggable
                          onDragStart={(e) => handleDragStart(step.key, e)}
                          onDragEnd={handleDragEnd}
                          title="Arrastrar para reordenar"
                          aria-label={`Reordenar fase ${index + 1}`}
                        >
                          ⋮⋮
                        </span>
                      </td>
                      <td className="phases-col-name">
                        <input
                          id={`step-name-${step.key}`}
                          className="input phases-input"
                          value={step.name}
                          onChange={(e) =>
                            updateStep(step.key, { name: e.target.value })
                          }
                          placeholder="Ej: Asalto…"
                          required
                          aria-label={`Designación de fase ${index + 1}`}
                        />
                      </td>
                      <td className="phases-col-num">
                        <input
                          id={`step-minutes-${step.key}`}
                          type="number"
                          min={0}
                          max={999}
                          className="input phases-input phases-input-num"
                          value={step.minutes}
                          onChange={(e) =>
                            updateStep(step.key, {
                              minutes: e.target.value,
                            })
                          }
                          aria-label={`Minutos fase ${index + 1}`}
                        />
                      </td>
                      <td className="phases-col-num">
                        <input
                          id={`step-seconds-${step.key}`}
                          type="number"
                          min={0}
                          max={59}
                          className="input phases-input phases-input-num"
                          value={step.seconds}
                          onChange={(e) =>
                            updateStep(step.key, {
                              seconds: e.target.value,
                            })
                          }
                          aria-label={`Segundos fase ${index + 1}`}
                        />
                      </td>
                      <td className="phases-col-beep">
                        <select
                          className="input phases-input phases-select"
                          value={step.startBeep}
                          onChange={(e) =>
                            updateStep(step.key, {
                              startBeep: normalizeStartBeep(e.target.value),
                            })
                          }
                          aria-label={`Pitido de inicio fase ${index + 1}`}
                        >
                          {START_BEEP_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.title}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="phases-col-actions">
                        <button
                          type="button"
                          className="btn-icon-danger"
                          onClick={() => removeStep(step.key)}
                          disabled={steps.length <= 1}
                          aria-label={`Eliminar fase ${index + 1}`}
                          title="Eliminar fase"
                        >
                          <TrashIcon />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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

function TrashIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden
    >
      <path d="M4 7h16" />
      <path d="M9 7V5h6v2" />
      <path d="M7 7l1 14h8l1-14" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}
