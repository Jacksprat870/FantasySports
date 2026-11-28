import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

const ACTIVATION_DISTANCE = 7;
const EDGE_ZONE = 88;
// Deliberately gentle: at most ~240px/sec on a 60Hz screen.
const MAX_SCROLL_SPEED = 4;

interface DragState {
  playerId: string;
  overId: string | null;
  offsetY: number;
}

interface ActiveDrag {
  pointerId: number;
  playerId: string;
  startX: number;
  startY: number;
  startScrollTop: number;
  clientY: number;
  dragging: boolean;
  overId: string | null;
}

export function useLineupDrag(onSwap: (sourceId: string, targetId: string) => void) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const active = useRef<ActiveDrag | null>(null);
  const frame = useRef<number | null>(null);
  const suppressClick = useRef(false);
  const onSwapRef = useRef(onSwap);
  const updatePositionRef = useRef<(clientY: number) => void>(() => undefined);
  onSwapRef.current = onSwap;

  const scroller = () => document.getElementById("app-scroll");

  const targetAt = (clientY: number, sourceId: string) => {
    const rows = scroller()?.querySelectorAll<HTMLElement>("[data-lineup-player]") ?? [];
    for (const row of rows) {
      const id = row.dataset["lineupPlayer"];
      if (!id || id === sourceId) continue;
      const rect = row.getBoundingClientRect();
      if (clientY >= rect.top && clientY <= rect.bottom) return id;
    }
    return null;
  };

  const updatePosition = (clientY: number) => {
    const current = active.current;
    if (!current?.dragging) return;
    const overId = targetAt(clientY, current.playerId);
    current.overId = overId;
    setDrag({
      playerId: current.playerId,
      overId,
      offsetY: clientY - current.startY + (scroller()?.scrollTop ?? 0) - current.startScrollTop,
    });
  };
  updatePositionRef.current = updatePosition;

  const stopScrollLoop = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  };

  const scrollLoop = () => {
    const current = active.current;
    const pane = scroller();
    if (!current?.dragging || !pane) return;

    const rect = pane.getBoundingClientRect();
    let speed = 0;
    if (current.clientY > rect.bottom - EDGE_ZONE) {
      const proximity = (EDGE_ZONE - (rect.bottom - current.clientY)) / EDGE_ZONE;
      speed = MAX_SCROLL_SPEED * Math.min(1, Math.max(0.15, proximity));
    } else if (current.clientY < rect.top + EDGE_ZONE) {
      const proximity = (EDGE_ZONE - (current.clientY - rect.top)) / EDGE_ZONE;
      speed = -MAX_SCROLL_SPEED * Math.min(1, Math.max(0.15, proximity));
    }

    if (speed !== 0) {
      const before = pane.scrollTop;
      const max = pane.scrollHeight - pane.clientHeight;
      pane.scrollTop = Math.max(0, Math.min(max, before + speed));
      if (pane.scrollTop !== before) updatePositionRef.current(current.clientY);
    }
    frame.current = requestAnimationFrame(scrollLoop);
  };

  const finish = (event: ReactPointerEvent<HTMLElement>, cancelled = false) => {
    const current = active.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const wasDragging = current.dragging;
    const targetId = current.overId;
    active.current = null;
    stopScrollLoop();
    setDrag(null);
    document.body.style.userSelect = "";

    if (wasDragging) {
      event.preventDefault();
      suppressClick.current = true;
      window.setTimeout(() => {
        suppressClick.current = false;
      }, 0);
      if (!cancelled && targetId && targetId !== current.playerId) {
        onSwapRef.current(current.playerId, targetId);
      }
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  useEffect(
    () => () => {
      stopScrollLoop();
      document.body.style.userSelect = "";
    },
    [],
  );

  const dragHandleProps = (playerId: string) => ({
    style: { touchAction: "none" as const },
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
      active.current = {
        pointerId: event.pointerId,
        playerId,
        startX: event.clientX,
        startY: event.clientY,
        startScrollTop: scroller()?.scrollTop ?? 0,
        clientY: event.clientY,
        dragging: false,
        overId: null,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event: ReactPointerEvent<HTMLElement>) => {
      const current = active.current;
      if (!current || current.pointerId !== event.pointerId || current.playerId !== playerId)
        return;
      current.clientY = event.clientY;
      if (
        !current.dragging &&
        Math.hypot(event.clientX - current.startX, event.clientY - current.startY) <
          ACTIVATION_DISTANCE
      ) {
        return;
      }
      event.preventDefault();
      if (!current.dragging) {
        current.dragging = true;
        document.body.style.userSelect = "none";
        frame.current = requestAnimationFrame(scrollLoop);
      }
      updatePosition(event.clientY);
    },
    onPointerUp: (event: ReactPointerEvent<HTMLElement>) => finish(event),
    onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => finish(event, true),
    onLostPointerCapture: (event: ReactPointerEvent<HTMLElement>) => {
      if (active.current?.pointerId === event.pointerId) finish(event, true);
    },
    onClickCapture: (event: ReactMouseEvent<HTMLElement>) => {
      if (!suppressClick.current) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClick.current = false;
    },
  });

  return {
    draggingId: drag?.playerId ?? null,
    overId: drag?.overId ?? null,
    offsetY: drag?.offsetY ?? 0,
    dragHandleProps,
  };
}
