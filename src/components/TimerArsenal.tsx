"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { TimerCard, type TimerListItem } from "@/components/TimerCard";

const LONG_PRESS_MS = 1000;
const MOVE_CANCEL_PX = 12;

type TimerArsenalProps = {
  initialTimers: TimerListItem[];
};

export function TimerArsenal({ initialTimers }: TimerArsenalProps) {
  const [timers, setTimers] = useState(initialTimers);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [holdingId, setHoldingId] = useState<string | null>(null);
  const [holdProgress, setHoldProgress] = useState(0);

  const timersRef = useRef(timers);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdRafRef = useRef<number | null>(null);
  const holdStartedAtRef = useRef(0);
  const pointerOriginRef = useRef<{ x: number; y: number } | null>(null);
  const dragActiveRef = useRef(false);
  const draggingIdRef = useRef<string | null>(null);
  const overIdRef = useRef<string | null>(null);
  const suppressClickRef = useRef(false);
  const pointerIdRef = useRef<number | null>(null);

  useEffect(() => {
    setTimers(initialTimers);
  }, [initialTimers]);

  useEffect(() => {
    timersRef.current = timers;
  }, [timers]);

  const clearHold = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (holdRafRef.current != null) {
      cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    setHoldingId(null);
    setHoldProgress(0);
    holdStartedAtRef.current = 0;
  }, []);

  const persistOrder = useCallback(async (ordered: TimerListItem[]) => {
    const orderedIds = ordered.map((t) => t.id);
    try {
      const response = await fetch("/api/timers/reorder", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds }),
      });
      if (!response.ok) {
        console.error("reorder failed", await response.text());
      }
    } catch (error) {
      console.error("reorder network error", error);
    }
  }, []);

  const moveBefore = useCallback((fromId: string, toId: string) => {
    if (fromId === toId) return;
    setTimers((current) => {
      const from = current.findIndex((t) => t.id === fromId);
      const to = current.findIndex((t) => t.id === toId);
      if (from < 0 || to < 0 || from === to) return current;
      const next = [...current];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      timersRef.current = next;
      return next;
    });
  }, []);

  const endDrag = useCallback(() => {
    const wasDragging = dragActiveRef.current;
    dragActiveRef.current = false;
    draggingIdRef.current = null;
    overIdRef.current = null;
    setDraggingId(null);
    setOverId(null);
    clearHold();
    pointerOriginRef.current = null;
    pointerIdRef.current = null;

    if (wasDragging) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 250);
      void persistOrder(timersRef.current);
    }
  }, [clearHold, persistOrder]);

  const beginDrag = useCallback((id: string) => {
    dragActiveRef.current = true;
    draggingIdRef.current = id;
    overIdRef.current = id;
    setDraggingId(id);
    setOverId(id);
    setHoldingId(null);
    setHoldProgress(1);
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(18);
      } catch {
        // ignore
      }
    }
  }, []);

  const onCardPointerDown = useCallback(
    (id: string, event: ReactPointerEvent<HTMLDivElement>) => {
      // Only primary button / touch; ignore interactive controls
      if (event.button !== 0) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          "a, button, input, select, textarea, label, [data-no-drag]"
        )
      ) {
        return;
      }

      clearHold();
      pointerIdRef.current = event.pointerId;
      pointerOriginRef.current = { x: event.clientX, y: event.clientY };
      holdStartedAtRef.current = performance.now();
      setHoldingId(id);
      setHoldProgress(0);

      const tick = () => {
        if (!holdStartedAtRef.current) return;
        const elapsed = performance.now() - holdStartedAtRef.current;
        setHoldProgress(Math.min(1, elapsed / LONG_PRESS_MS));
        if (elapsed < LONG_PRESS_MS) {
          holdRafRef.current = requestAnimationFrame(tick);
        }
      };
      holdRafRef.current = requestAnimationFrame(tick);

      holdTimerRef.current = setTimeout(() => {
        beginDrag(id);
      }, LONG_PRESS_MS);

      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // ignore
      }
    },
    [beginDrag, clearHold]
  );

  const onCardPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const origin = pointerOriginRef.current;
      if (!origin) return;

      // Cancel long-press if the finger moves too much before activation
      if (!dragActiveRef.current) {
        const dx = event.clientX - origin.x;
        const dy = event.clientY - origin.y;
        if (Math.hypot(dx, dy) > MOVE_CANCEL_PX) {
          clearHold();
          pointerOriginRef.current = null;
        }
        return;
      }

      // While dragging, detect card under pointer and reorder
      const activeId = draggingIdRef.current;
      if (!activeId) return;

      const el = document.elementFromPoint(event.clientX, event.clientY);
      const card = el?.closest("[data-timer-id]") as HTMLElement | null;
      const targetId = card?.dataset.timerId;
      if (!targetId) return;
      if (targetId === overIdRef.current) return;
      overIdRef.current = targetId;
      setOverId(targetId);
      moveBefore(activeId, targetId);
    },
    [clearHold, moveBefore]
  );

  const onCardPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (
        pointerIdRef.current != null &&
        event.pointerId !== pointerIdRef.current
      ) {
        return;
      }
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // ignore
      }
      endDrag();
    },
    [endDrag]
  );

  const onCardPointerCancel = useCallback(() => {
    endDrag();
  }, [endDrag]);

  // Global safety: end drag if pointer is released outside
  useEffect(() => {
    if (!draggingId && !holdingId) return;
    const onUp = () => endDrag();
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [draggingId, holdingId, endDrag]);

  return (
    <div
      className="grid gap-4 sm:grid-cols-2"
      data-dragging={draggingId ? "true" : "false"}
    >
      <p className="sm:col-span-2 text-xs text-muted">
        Mantén pulsada una caja 1 s para reordenarla arrastrando.
      </p>
      {timers.map((timer) => {
        const isDragging = draggingId === timer.id;
        const isHolding = holdingId === timer.id && !isDragging;
        const isDropTarget =
          !!draggingId && overId === timer.id && draggingId !== timer.id;

        return (
          <div
            key={timer.id}
            data-timer-id={timer.id}
            className={[
              "protocol-drag-shell",
              isDragging ? "is-dragging" : "",
              isHolding ? "is-holding" : "",
              isDropTarget ? "is-drop-target" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            style={
              isHolding
                ? ({
                    ["--hold-progress"]: String(holdProgress),
                  } as CSSProperties)
                : undefined
            }
            onPointerDown={(e) => onCardPointerDown(timer.id, e)}
            onPointerMove={onCardPointerMove}
            onPointerUp={onCardPointerUp}
            onPointerCancel={onCardPointerCancel}
            onClickCapture={(e) => {
              if (suppressClickRef.current || dragActiveRef.current) {
                e.preventDefault();
                e.stopPropagation();
              }
            }}
          >
            <TimerCard timer={timer} />
          </div>
        );
      })}
    </div>
  );
}
