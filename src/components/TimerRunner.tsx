"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playLongBeep, playShortBeep, unlockAudio } from "@/lib/beep";
import {
  DEFAULT_SOUND_STYLE,
  DEFAULT_START_BEEP,
  normalizeStartBeep,
  type SoundId,
  type StartBeepType,
} from "@/lib/sounds";
import { formatTime } from "@/lib/validations";

export type RunnableTimer = {
  id: string;
  name: string;
  repetitions: number;
  steps: {
    id: string;
    name: string;
    duration: number;
    position?: number;
    order?: number;
    startBeep?: StartBeepType | string;
  }[];
};

export type TimerSoundPrefs = {
  /** Global sound style (classic, soft, …) for short + long beeps */
  soundStyle: SoundId;
  /** @deprecated kept for callers that still pass dual fields */
  shortBeepSound?: SoundId;
  longBeepSound?: SoundId;
};

type TimerRunnerProps = {
  timer: RunnableTimer;
  soundPrefs?: TimerSoundPrefs;
};

type Phase = "ready" | "running" | "paused" | "completed";

function resolveStyle(prefs: TimerSoundPrefs): SoundId {
  return prefs.soundStyle ?? prefs.shortBeepSound ?? DEFAULT_SOUND_STYLE;
}

export function TimerRunner({
  timer,
  soundPrefs = { soundStyle: DEFAULT_SOUND_STYLE },
}: TimerRunnerProps) {
  const steps = useMemo(
    () =>
      [...timer.steps]
        .sort(
          (a, b) =>
            (a.position ?? a.order ?? 0) - (b.position ?? b.order ?? 0)
        )
        .map((s) => ({
          ...s,
          startBeep: normalizeStartBeep(s.startBeep, DEFAULT_START_BEEP),
        })),
    [timer.steps]
  );

  const roundDurationSec = useMemo(
    () => steps.reduce((sum, step) => sum + step.duration, 0),
    [steps]
  );
  const totalDurationSec = roundDurationSec * timer.repetitions;

  const [phase, setPhase] = useState<Phase>("ready");
  const [round, setRound] = useState(1);
  const [stepIndex, setStepIndex] = useState(0);
  /** Sub-second remaining for current step (ms) */
  const [msLeft, setMsLeft] = useState((steps[0]?.duration ?? 0) * 1000);
  /** Continuous elapsed for the whole mission (ms) — used for smooth progress */
  const [elapsedMs, setElapsedMs] = useState(0);

  const phaseRef = useRef(phase);
  const roundRef = useRef(round);
  const stepIndexRef = useRef(stepIndex);
  const msLeftRef = useRef(msLeft);
  const elapsedBaseRef = useRef(0); // elapsed at start of current step segment
  const stepEndsAtRef = useRef<number | null>(null);
  const lastShortBeepAtRef = useRef<number | null>(null);
  const soundStyleRef = useRef(resolveStyle(soundPrefs));
  const sequenceListRef = useRef<HTMLDivElement>(null);
  const activeChipRef = useRef<HTMLButtonElement | null>(null);
  const displayAnchorRef = useRef<HTMLDivElement>(null);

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
    msLeftRef.current = msLeft;
  }, [msLeft]);

  useEffect(() => {
    soundStyleRef.current = resolveStyle(soundPrefs);
  }, [soundPrefs]);

  const cueShortIfNeeded = useCallback((seconds: number) => {
    if (seconds < 1 || seconds > 3) return;
    if (lastShortBeepAtRef.current === seconds) return;
    lastShortBeepAtRef.current = seconds;
    playShortBeep(soundStyleRef.current);
  }, []);

  /** Long beep for the phase that is about to run (by step index) */
  const cuePhaseStart = useCallback(
    (stepIdx?: number) => {
      lastShortBeepAtRef.current = null;
      const idx = stepIdx ?? stepIndexRef.current;
      const contour = steps[idx]?.startBeep ?? DEFAULT_START_BEEP;
      playLongBeep(soundStyleRef.current, contour);
    },
    [steps]
  );

  const cueMissionComplete = useCallback(() => {
    lastShortBeepAtRef.current = null;
    playLongBeep(soundStyleRef.current, "ascending");
  }, []);

  const currentStep = steps[stepIndex];
  const totalRounds = timer.repetitions;
  const secondsLeft = Math.max(0, Math.ceil(msLeft / 1000));

  const completedBeforeStepMs = useMemo(() => {
    let ms = 0;
    for (let r = 1; r < round; r++) {
      ms += roundDurationSec * 1000;
    }
    for (let i = 0; i < stepIndex; i++) {
      ms += steps[i].duration * 1000;
    }
    return ms;
  }, [round, roundDurationSec, stepIndex, steps]);

  const goToPosition = useCallback(
    (nextRound: number, nextStepIndex: number) => {
      const durationSec = steps[nextStepIndex]?.duration ?? 0;
      const durationMs = durationSec * 1000;

      let base = 0;
      for (let r = 1; r < nextRound; r++) base += roundDurationSec * 1000;
      for (let i = 0; i < nextStepIndex; i++) base += steps[i].duration * 1000;

      roundRef.current = nextRound;
      stepIndexRef.current = nextStepIndex;
      msLeftRef.current = durationMs;
      elapsedBaseRef.current = base;
      setRound(nextRound);
      setStepIndex(nextStepIndex);
      setMsLeft(durationMs);
      setElapsedMs(base);

      if (phaseRef.current === "running") {
        stepEndsAtRef.current = performance.now() + durationMs;
      } else {
        stepEndsAtRef.current = null;
      }
    },
    [roundDurationSec, steps]
  );

  const completeTimer = useCallback(() => {
    phaseRef.current = "completed";
    msLeftRef.current = 0;
    stepEndsAtRef.current = null;
    setPhase("completed");
    setMsLeft(0);
    setElapsedMs(totalDurationSec * 1000);
    cueMissionComplete();
  }, [cueMissionComplete, totalDurationSec]);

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

      let nextRound = currentRound;
      let nextStep = currentStepIndex + 1;
      if (isLastStep) {
        nextRound = currentRound + 1;
        nextStep = 0;
      }

      goToPosition(nextRound, nextStep);
      cuePhaseStart(nextStep);

      if (!auto && phaseRef.current === "ready") {
        setPhase("paused");
      }
    },
    [completeTimer, cuePhaseStart, goToPosition, steps.length, totalRounds]
  );

  // Smooth rAF clock while running
  useEffect(() => {
    if (phase !== "running") return;

    if (stepEndsAtRef.current === null) {
      stepEndsAtRef.current = performance.now() + msLeftRef.current;
    }

    let frame = 0;
    const tick = (now: number) => {
      if (phaseRef.current !== "running") return;

      const endsAt = stepEndsAtRef.current ?? now;
      const remaining = Math.max(0, endsAt - now);
      msLeftRef.current = remaining;
      setMsLeft(remaining);

      const stepDur =
        (steps[stepIndexRef.current]?.duration ?? 0) * 1000;
      const intoStep = Math.min(stepDur, stepDur - remaining);
      setElapsedMs(elapsedBaseRef.current + intoStep);

      const sec = Math.ceil(remaining / 1000);
      if (remaining > 0) {
        cueShortIfNeeded(sec);
      }

      if (remaining <= 0) {
        moveNext(true);
        frame = requestAnimationFrame(tick);
        return;
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, moveNext, cueShortIfNeeded, steps]);

  // Keep active phase chip aligned with the main countdown height
  useEffect(() => {
    const list = sequenceListRef.current;
    const chip = activeChipRef.current;
    if (!list || !chip) return;

    const listRect = list.getBoundingClientRect();
    const chipRect = chip.getBoundingClientRect();
    const anchor = displayAnchorRef.current?.getBoundingClientRect();
    const targetCenterY = anchor
      ? anchor.top + anchor.height * 0.45
      : listRect.top + listRect.height / 2;
    const chipCenterY = chipRect.top + chipRect.height / 2;
    const delta = chipCenterY - targetCenterY;
    if (Math.abs(delta) > 4) {
      list.scrollBy({ top: delta, behavior: "smooth" });
    }
  }, [stepIndex, phase]);

  async function handleStart() {
    if (phase === "completed") return;
    await unlockAudio();
    const fullMs = (currentStep?.duration ?? 0) * 1000;
    const startingFresh =
      phase === "ready" ||
      (fullMs > 0 && Math.abs(msLeftRef.current - fullMs) < 40);

    if (msLeft <= 0 && currentStep) {
      const durationMs = currentStep.duration * 1000;
      setMsLeft(durationMs);
      msLeftRef.current = durationMs;
      lastShortBeepAtRef.current = null;
      stepEndsAtRef.current = performance.now() + durationMs;
    } else {
      if (secondsLeft >= 1 && secondsLeft <= 3) {
        lastShortBeepAtRef.current = null;
      }
      stepEndsAtRef.current = performance.now() + msLeftRef.current;
    }

    if (startingFresh) {
      cuePhaseStart(stepIndexRef.current);
    }
    setPhase("running");
  }

  function handlePause() {
    if (phase === "running") {
      // freeze remaining
      if (stepEndsAtRef.current !== null) {
        const remaining = Math.max(0, stepEndsAtRef.current - performance.now());
        setMsLeft(remaining);
        msLeftRef.current = remaining;
      }
      stepEndsAtRef.current = null;
      setPhase("paused");
    }
  }

  function handleReset() {
    lastShortBeepAtRef.current = null;
    stepEndsAtRef.current = null;
    elapsedBaseRef.current = 0;
    setPhase("ready");
    goToPosition(1, 0);
    setElapsedMs(0);
  }

  async function handleNext() {
    await unlockAudio();
    // Advance elapsed base as if the current phase finished fully
    let base = 0;
    for (let r = 1; r < roundRef.current; r++) {
      base += roundDurationSec * 1000;
    }
    for (let i = 0; i <= stepIndexRef.current; i++) {
      base += (steps[i]?.duration ?? 0) * 1000;
    }
    elapsedBaseRef.current = base;
    moveNext(false);
  }

  async function handlePrevious() {
    await unlockAudio();
    if (phaseRef.current === "completed") return;

    const currentStepIndex = stepIndexRef.current;
    const currentRound = roundRef.current;

    if (currentStepIndex > 0) {
      const next = currentStepIndex - 1;
      goToPosition(currentRound, next);
      cuePhaseStart(next);
      return;
    }

    if (currentRound > 1) {
      const next = steps.length - 1;
      goToPosition(currentRound - 1, next);
      cuePhaseStart(next);
      return;
    }

    // Already at first phase of first cycle: restart current phase
    goToPosition(1, 0);
    setElapsedMs(0);
    cuePhaseStart(0);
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
  const totalMs = Math.max(1, totalDurationSec * 1000);
  const progressPct = Math.min(100, Math.max(0, (elapsedMs / totalMs) * 100));
  const elapsedSec = Math.floor(elapsedMs / 1000);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col fade-in px-4 pb-10 pt-4 sm:px-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="eyebrow">En combate</p>
          <h1 className="heading-mecha mt-1 text-xl tracking-[0.08em] sm:text-2xl">
            {timer.name}
          </h1>
        </div>
        <Link href="/timers" className="btn btn-abort btn-lg">
          Abortar
        </Link>
      </div>

      <div className="card timer-hud p-5 sm:p-8">
        <div className="mission-progress mb-6">
          <div className="mission-progress-row">
            <div className="mission-progress-track-wrap">
              <div className="progress-track mission-progress-track">
                <div
                  className="progress-fill mission-progress-fill"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div
                className="mission-elapsed-label"
                style={{
                  left: `clamp(0%, calc(${progressPct}% - 0.5rem), calc(100% - 3.5rem))`,
                }}
              >
                {formatTime(elapsedSec)}
              </div>
            </div>
            <div className="mission-total-label" title="Duración total">
              {formatTime(totalDurationSec)}
            </div>
          </div>
        </div>

        <div className="run-layout">
          <div className="run-main" ref={displayAnchorRef}>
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

            <div className="run-controls mt-8">
              <button
                type="button"
                className="btn btn-warning btn-lg"
                onClick={handleReset}
              >
                Reiniciar
              </button>

              {phase === "running" ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-lg"
                  onClick={handlePause}
                >
                  Detener
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={handleStart}
                >
                  Lanzar
                </button>
              )}

              <button
                type="button"
                className="btn btn-phase-prev btn-lg"
                onClick={handlePrevious}
                aria-label="Fase anterior"
                title="Fase anterior"
              >
                <span className="btn-phase-arrow" aria-hidden="true">
                  ◂
                </span>
                <span className="btn-phase-label">Fase anterior</span>
              </button>

              <button
                type="button"
                className="btn btn-phase-next btn-lg"
                onClick={handleNext}
                aria-label="Fase siguiente"
                title="Fase siguiente"
              >
                <span className="btn-phase-label">Fase siguiente</span>
                <span className="btn-phase-arrow" aria-hidden="true">
                  ▸
                </span>
              </button>
            </div>
          </div>

          <aside className="run-sequence" aria-label="Fases">
            <p className="eyebrow mb-2">Ciclos</p>
            <div className="run-cycles-row mb-4" aria-label="Indicadores de ciclo">
              {Array.from({ length: totalRounds }, (_, i) => {
                const cycleNum = i + 1;
                const done = cycleNum < round;
                const active = cycleNum === round;
                return (
                  <span
                    key={cycleNum}
                    className={`chip run-cycle-chip ${
                      active
                        ? "chip-active"
                        : done
                          ? "chip-done"
                          : "chip-idle"
                    }`}
                  >
                    Ciclo {cycleNum}/{totalRounds}
                  </span>
                );
              })}
            </div>

            <p className="eyebrow mb-3">Fases</p>
            <div className="run-sequence-list" ref={sequenceListRef}>
              {steps.map((step, index) => {
                const active = index === stepIndex;
                const done = index < stepIndex;
                return (
                  <button
                    key={step.id}
                    type="button"
                    ref={active ? activeChipRef : undefined}
                    className={`chip run-sequence-chip ${
                      active
                        ? "chip-active"
                        : done
                          ? "chip-done"
                          : "chip-idle"
                    }`}
                    tabIndex={-1}
                  >
                    <span className="run-sequence-index">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="run-sequence-name">{step.name}</span>
                    <span className="run-sequence-time">
                      {formatTime(step.duration)}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
