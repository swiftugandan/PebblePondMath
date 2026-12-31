import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';

export interface ActiveDragState<TPayload> {
  payload: TPayload;
  x: number;
  y: number;
  hoveredZoneId: string | null;
}

interface UsePointerDragOptions<TPayload> {
  /** Called once a pointer travels past the drag threshold and is released. */
  onDrop: (payload: TPayload, dropZoneId: string | null) => void;
  /** Optional callback fired the moment movement crosses the drag threshold. */
  onDragStart?: (payload: TPayload) => void;
  /** Distance in px before a press turns into a drag (default 6px so taps never misfire). */
  thresholdPx?: number;
}

interface InternalDragSession<TPayload> {
  pointerId: number;
  payload: TPayload;
  startX: number;
  startY: number;
  activated: boolean;
}

function findDropZoneAtPoint(x: number, y: number): string | null {
  if (typeof document === 'undefined' || !document.elementsFromPoint) return null;
  const elements = document.elementsFromPoint(x, y);
  for (const el of elements) {
    if (el instanceof HTMLElement && el.closest('[data-drag-ghost="true"]')) {
      continue;
    }
    const zoneEl = el.closest?.('[data-drop-zone]');
    if (zoneEl instanceof HTMLElement) {
      const zoneId = zoneEl.dataset.dropZone;
      if (zoneId) return zoneId;
    }
  }
  return null;
}

/**
 * Lightweight unified Pointer Events drag-and-drop hook supporting desktop mice,
 * trackpads, iPads, and phones while preserving crisp click/tap handlers.
 */
export function usePointerDrag<TPayload>({
  onDrop,
  onDragStart,
  thresholdPx = 6,
}: UsePointerDragOptions<TPayload>) {
  const [dragState, setDragState] = useState<ActiveDragState<TPayload> | null>(null);

  const sessionRef = useRef<InternalDragSession<TPayload> | null>(null);
  const suppressClickRef = useRef<boolean>(false);
  const suppressTimerRef = useRef<number | null>(null);
  const prevUserSelectRef = useRef<string | null>(null);

  // Keep latest callbacks in refs so window listeners never hold stale closures
  const onDropRef = useRef(onDrop);
  onDropRef.current = onDrop;
  const onDragStartRef = useRef(onDragStart);
  onDragStartRef.current = onDragStart;

  const restoreUserSelect = useCallback(() => {
    if (typeof document !== 'undefined' && prevUserSelectRef.current !== null) {
      document.body.style.userSelect = prevUserSelectRef.current;
      prevUserSelectRef.current = null;
    }
  }, []);

  const clearSession = useCallback(() => {
    sessionRef.current = null;
    setDragState(null);
    restoreUserSelect();
  }, [restoreUserSelect]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const session = sessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;

      if (!session.activated) {
        const dist = Math.hypot(e.clientX - session.startX, e.clientY - session.startY);
        if (dist < thresholdPx) return;
        session.activated = true;
        if (typeof document !== 'undefined' && prevUserSelectRef.current === null) {
          prevUserSelectRef.current = document.body.style.userSelect;
          document.body.style.userSelect = 'none';
        }
        onDragStartRef.current?.(session.payload);
      }

      const hoveredZoneId = findDropZoneAtPoint(e.clientX, e.clientY);
      setDragState({
        payload: session.payload,
        x: e.clientX,
        y: e.clientY,
        hoveredZoneId,
      });
    };

    const handlePointerUp = (e: PointerEvent) => {
      const session = sessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;

      const wasActivated = session.activated;
      const payload = session.payload;
      clearSession();

      if (wasActivated) {
        suppressClickRef.current = true;
        if (suppressTimerRef.current !== null) {
          window.clearTimeout(suppressTimerRef.current);
        }
        suppressTimerRef.current = window.setTimeout(() => {
          suppressClickRef.current = false;
          suppressTimerRef.current = null;
        }, 120);

        const zoneId = findDropZoneAtPoint(e.clientX, e.clientY);
        onDropRef.current(payload, zoneId);
      }
    };

    const handlePointerCancel = (e: PointerEvent) => {
      const session = sessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;
      clearSession();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && sessionRef.current) {
        clearSession();
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
      window.removeEventListener('keydown', handleKeyDown);
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
      restoreUserSelect();
    };
  }, [clearSession, restoreUserSelect, thresholdPx]);

  const startPointerDrag = useCallback(
    (e: React.PointerEvent, payload: TPayload) => {
      // Ignore secondary/right mouse buttons
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      sessionRef.current = {
        pointerId: e.pointerId,
        payload,
        startX: e.clientX,
        startY: e.clientY,
        activated: false,
      };
    },
    [],
  );

  /**
   * Call at the top of click handlers on draggable elements so releasing a drag
   * never also triggers a click/tap action.
   */
  const shouldIgnoreClick = useCallback(() => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return true;
    }
    return false;
  }, []);

  return {
    dragState,
    isDragging: dragState !== null,
    startPointerDrag,
    shouldIgnoreClick,
    cancelDrag: clearSession,
  };
}
