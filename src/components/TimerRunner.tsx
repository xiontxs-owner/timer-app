"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playLongBeep, playShortBeep, unlockAudio } from "@/lib/beep";
import { formatTime } from "@/lib/validations";

export type RunnableTimer = {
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

type TimerRunnerProps = {
  timer: RunnableTimer;
};

type Phase = "ready" | "running" | "paused" | "completed";

export function TimerRunner({ timer }: TimerRunnerProps) {
  const steps = useMemo(
    () => [...timer.steps].sort((a, b) => a.order - b.order),
    [timer.steps]
  );

  const [phase, setPhase] = useState<Phase>("ready");
  const [round, setRound] = useState(1);
  const [stepIndex, setStepIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(steps[0]?.duration ?? 0);

  const phaseRef = useRef(phase);
  const roundRef = useRef(round);
  const stepIndexRef = useRef(stepIndex);
  const secondsLeftRef = useRef(secondsLeft);
  const lastShortBeepAtRef = useRef<number | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    roundRef.current = round;
  }, [round]);

  useEffect(() => {
    stepIndexRef.current = stepIndex;
  }, [stepIndex]);

  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
  }, [secondsLeft]);

  const cueShortIfNeeded = useCallback((seconds: number) => {
    if (seconds < 1 || seconds > 3) return;
    if (lastShortBeepAtRef.current === seconds) return;
    lastShortBeepAtRef.current = seconds;
    playShortBeep();
  }, []);

  const cueStepChange = useCallback(() => {
    lastShortBeepAtRef.current = null;
    playLongBeep();
  }, []);

  const currentStep = steps[stepIndex];
  const totalRounds = timer.repetitions;

  const progress = useMemo(() => {
    if (steps.length === 0 || !currentStep) return 0;
    const completedSteps = (round - 1) * steps.length + stepIndex;
    const totalSteps = totalRounds * steps.length;
    const stepProgress =
      currentStep.duration > 0
        ? (currentStep.duration - secondsLeft) / currentStep.duration
        : 0;
    return (completedSteps + stepProgress) / totalSteps;
  }, [currentStep, round, secondsLeft, stepIndex, steps.length, totalRounds]);

  const goToPosition = useCallback(
    (nextRound: number, nextStepIndex: number) => {
      const duration = steps[nextStepIndex]?.duration ?? 0;
      roundRef.current = nextRound;
      stepIndexRef.current = nextStepIndex;
      secondsLeftRef.current = duration;
      setRound(nextRound);
      setStepIndex(nextStepIndex);
      setSecondsLeft(duration);
    },
    [steps]
  );

  const completeTimer = useCallback(() => {
    phaseRef.current = "completed";
    secondsLeftRef.current = 0;
    setPhase("completed");
    setSecondsLeft(0);
    cueStepChange();
  }, [cueStepChange]);

  const moveNext = useCallback(
    (auto = false) => {
      if (phaseRef.current === "completed" || steps.length === 0) return;

      const currentStepIndex = stepIndexRef.current;
      const currentRound = roundRef.current;
      const isLastStep = currentStepIndex >= steps.length - 1;
      const isLastRound = currentRound >= totalRounds;

      if (isLastStep && isLastRound) {
        completeTimer();
        return;
      }

      if (isLastStep) {
        goToPosition(currentRound + 1, 0);
      } else {
        goToPosition(currentRound, currentStepIndex + 1);
      }

      cueStepChange();

      if (!auto && phaseRef.current === "ready") {
        setPhase("paused");
      }
    },
    [completeTimer, cueStepChange, goToPosition, steps.length, totalRounds]
  );

  useEffect(() => {
    if (phase !== "running") return;

    const id = window.setInterval(() => {
      if (phaseRef.current !== "running") return;

      const next = secondsLeftRef.current - 1;
      if (next <= 0) {
        setSecondsLeft(0);
        moveNext(true);
        return;
      }

      setSecondsLeft(next);
    }, 1000);

    return () => window.clearInterval(id);
  }, [phase, moveNext]);

  // Short beep on each of the last 3 seconds while running (3, 2, 1).
  useEffect(() => {
    if (phase !== "running") return;
    if (secondsLeft < 1 || secondsLeft > 3) return;
    cueShortIfNeeded(secondsLeft);
  }, [phase, secondsLeft, cueShortIfNeeded]);

  async function handleStart() {
    if (phase === "completed") return;
    await unlockAudio();
    if (secondsLeft <= 0 && currentStep) {
      setSecondsLeft(currentStep.duration);
      lastShortBeepAtRef.current = null;
    } else if (secondsLeft >= 1 && secondsLeft <= 3) {
      // Allow the countdown cue again when resuming inside the final 3s
      lastShortBeepAtRef.current = null;
    }
    setPhase("running");
  }

  function handlePause() {
    if (phase === "running") {
      setPhase("paused");
    }
  }

  function handleReset() {
    lastShortBeepAtRef.current = null;
    setPhase("ready");
    goToPosition(1, 0);
  }

  async function handleNext() {
    await unlockAudio();
    moveNext(false);
  }

  if (!currentStep) {
    return (
      <div className="card mx-auto max-w-2xl p-8 text-center">
        <p className="text-lg text-muted">
          Este protocolo no tiene fases de combate.
        </p>
        <Link href="/timers" className="btn btn-primary mt-4">
          Volver al arsenal
        </Link>
      </div>
    );
  }

  if (phase === "completed") {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center fade-in px-4 text-center">
        <div className="card w-full p-8 sm:p-12">
          <div className="icon-plate mx-auto mb-5 h-20 w-20 text-4xl">✓</div>
          <p className="eyebrow mb-2 justify-center">Objetivo cumplido</p>
          <h1 className="heading-mecha text-3xl sm:text-5xl">
            ¡Misión completada!
          </h1>
          <p className="mt-4 text-lg text-muted sm:text-xl">
            Dominaste{" "}
            <span className="font-bold text-foreground">{timer.name}</span>
            {" · "}
            {totalRounds} ciclo{totalRounds === 1 ? "" : "s"} de asalto
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={handleReset}
            >
              Repetir asalto
            </button>
            <Link href="/timers" className="btn btn-secondary btn-lg">
              Volver al arsenal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isLowTime = secondsLeft <= 5 && phase === "running";

  // Next step within the full run (across rounds when needed)
  const nextStepInfo = (() => {
    if (stepIndex < steps.length - 1) {
      return {
        name: steps[stepIndex + 1].name,
        indexLabel: `${stepIndex + 2}/${steps.length}`,
        hint: `Ciclo ${round}`,
      };
    }
    if (round < totalRounds) {
      return {
        name: steps[0].name,
        indexLabel: `1/${steps.length}`,
        hint: `Ciclo ${round + 1}`,
      };
    }
    return null;
  })();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col fade-in px-4 pb-10 pt-4 sm:px-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="eyebrow">En combate</p>
          <h1 className="heading-mecha mt-1 text-xl tracking-[0.08em] sm:text-2xl">
            {timer.name}
          </h1>
        </div>
        <Link href="/timers" className="btn btn-ghost">
          Abortar
        </Link>
      </div>

      <div className="card timer-hud p-5 sm:p-10">
        <div className="progress-track mb-6">
          <div
            className="progress-fill"
            style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }}
          />
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-center gap-3 md:justify-start">
          <span className="badge">
            Ciclo {round}/{totalRounds}
          </span>
          <span className="badge">
            Fase {stepIndex + 1}/{steps.length}
          </span>
          <span className={`badge ${phase === "running" ? "edge-live" : ""}`}>
            {phase === "running"
              ? "En marcha"
              : phase === "paused"
                ? "En espera"
                : "Listo"}
          </span>
        </div>

        <div className="hud-stage">
          <div className="text-center md:text-left">
            <p
              className={`heading-mecha mb-3 text-xl tracking-[0.12em] sm:text-3xl ${
                phase === "running" ? "animate-pulse-soft" : ""
              }`}
            >
              {currentStep.name}
            </p>

            <p
              className={`timer-display text-7xl sm:text-8xl lg:text-9xl ${
                isLowTime ? "is-critical" : "text-foreground"
              }`}
              aria-live="polite"
            >
              {formatTime(secondsLeft)}
            </p>

            <p className="mt-4 text-sm uppercase tracking-[0.18em] text-muted sm:text-base">
              Duración de fase · {formatTime(currentStep.duration)}
            </p>
          </div>

          <aside className="hud-rail" aria-label="Fases del protocolo">
            <div className="hud-telemetry is-current">
              <p className="hud-telemetry-label">Fase actual</p>
              <p className="hud-telemetry-value">{currentStep.name}</p>
              <p className="mt-2 text-xs uppercase tracking-[0.16em] text-metal">
                {stepIndex + 1}/{steps.length} · Ciclo {round}
              </p>
            </div>

            <div className="hud-telemetry is-next">
              <p className="hud-telemetry-label">Siguiente fase</p>
              {nextStepInfo ? (
                <>
                  <p className="hud-telemetry-value">{nextStepInfo.name}</p>
                  <p className="mt-2 text-xs uppercase tracking-[0.16em] text-muted">
                    {nextStepInfo.indexLabel} · {nextStepInfo.hint}
                  </p>
                </>
              ) : (
                <>
                  <p className="hud-telemetry-value">Fin de asalto</p>
                  <p className="mt-2 text-xs uppercase tracking-[0.16em] text-muted">
                    Última fase
                  </p>
                </>
              )}
            </div>
          </aside>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {phase === "running" ? (
            <button
              type="button"
              className="btn btn-secondary btn-lg col-span-2 sm:col-span-1"
              onClick={handlePause}
            >
              Detener
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-lg col-span-2 sm:col-span-1"
              onClick={handleStart}
            >
              Lanzar
            </button>
          )}

          <button
            type="button"
            className="btn btn-ghost btn-lg"
            onClick={handleReset}
          >
            Reiniciar
          </button>

          <button
            type="button"
            className="btn btn-success btn-lg col-span-2 sm:col-span-1"
            onClick={handleNext}
          >
            Siguiente fase
          </button>
        </div>

        <hr className="divider-mecha my-8" />

        <div>
          <p className="eyebrow mb-3">Secuencia del ciclo</p>
          <div className="flex flex-wrap gap-2">
            {steps.map((step, index) => {
              const active = index === stepIndex;
              return (
                <span
                  key={step.id}
                  className={`chip ${
                    active
                      ? "chip-active"
                      : index < stepIndex
                        ? "chip-done"
                        : "chip-idle"
                  }`}
                >
                  {step.name}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
