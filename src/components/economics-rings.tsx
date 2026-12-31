import { useEffect, useMemo, useRef, useState, type DragEvent, type PointerEvent } from "react";
import {
  MONTH_LABELS,
  monthKey,
  monthSlot,
  monthTurns,
  spanCovers,
  spanKey,
  type EconomySpan,
} from "@/lib/core/economics";
import { cn } from "@/lib/utils";

const PROJECT_SPAN = [
  "var(--blob-0)",
  "var(--blob-1)",
  "var(--blob-2)",
  "var(--blob-3)",
  "var(--blob-4)",
  "var(--blob-5)",
  "var(--blob-12)",
  "var(--blob-13)",
  "var(--blob-14)",
  "var(--blob-15)",
  "var(--blob-16)",
  "var(--blob-17)",
];

const NOTE_SPAN = [
  "var(--note-0)",
  "var(--note-1)",
  "var(--note-2)",
  "var(--note-3)",
  "var(--note-4)",
  "var(--note-5)",
  "var(--note-6)",
  "var(--note-7)",
  "var(--note-8)",
  "var(--note-9)",
  "var(--note-10)",
  "var(--note-11)",
  "var(--note-12)",
  "var(--note-13)",
  "var(--note-14)",
  "var(--note-15)",
  "var(--note-16)",
  "var(--note-17)",
];

const CX = 430;
const CY = 118;
const RX_OUT = 328;
const RY_OUT = 100;
const RX_IN = 214;
const RY_IN = 60;
const THICK = 12;

export type RingDrag = { kind: "project" | "goal" | "person"; id: string };

function polar(cx: number, cy: number, rx: number, ry: number, turn: number) {
  const a = turn * Math.PI * 2 - Math.PI / 2;
  return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) };
}

function sectorPath(
  cx: number,
  cy: number,
  rxOut: number,
  ryOut: number,
  rxIn: number,
  ryIn: number,
  startTurn: number,
  endTurn: number,
) {
  const large = endTurn - startTurn > 0.5 ? 1 : 0;
  const o0 = polar(cx, cy, rxOut, ryOut, startTurn);
  const o1 = polar(cx, cy, rxOut, ryOut, endTurn);
  const i1 = polar(cx, cy, rxIn, ryIn, endTurn);
  const i0 = polar(cx, cy, rxIn, ryIn, startTurn);
  return [
    `M ${o0.x} ${o0.y}`,
    `A ${rxOut} ${ryOut} 0 ${large} 1 ${o1.x} ${o1.y}`,
    `L ${i1.x} ${i1.y}`,
    `A ${rxIn} ${ryIn} 0 ${large} 0 ${i0.x} ${i0.y}`,
    "Z",
  ].join(" ");
}

function ringBand(
  cx: number,
  cy: number,
  rxOut: number,
  ryOut: number,
  rxIn: number,
  ryIn: number,
) {
  return [
    `M ${cx} ${cy - ryOut}`,
    `A ${rxOut} ${ryOut} 0 1 1 ${cx} ${cy + ryOut}`,
    `A ${rxOut} ${ryOut} 0 1 1 ${cx} ${cy - ryOut}`,
    `M ${cx} ${cy - ryIn}`,
    `A ${rxIn} ${ryIn} 0 1 0 ${cx} ${cy + ryIn}`,
    `A ${rxIn} ${ryIn} 0 1 0 ${cx} ${cy - ryIn}`,
  ].join(" ");
}

function monthFromPoint(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  return target.closest("[data-month]")?.getAttribute("data-month") ?? null;
}

function monthFromClient(x: number, y: number): string | null {
  for (const el of document.elementsFromPoint(x, y)) {
    const month = el.closest("[data-month]")?.getAttribute("data-month");
    if (month) return month;
  }
  return null;
}

function spanSweep(span: EconomySpan, year: number) {
  const indexes: number[] = [];
  for (let index = 0; index < 12; index++) {
    if (spanCovers(span, monthKey(year, index))) indexes.push(index);
  }
  if (indexes.length === 0) return null;
  const slot = monthSlot(indexes[0]!);
  return {
    startTurn: slot / 12,
    sweep: indexes.length / 12,
    months: indexes.map((index) => monthKey(year, index)),
  };
}

function spanHandlePath(turn: number, dir: -1 | 1) {
  const tip = polar(CX, CY, (RX_OUT + RX_IN) / 2, (RY_OUT + RY_IN) / 2, turn + dir * 0.018);
  const outer = polar(CX, CY, RX_OUT - 6, RY_OUT - 2, turn);
  const inner = polar(CX, CY, RX_IN + 8, RY_IN + 3, turn);
  return `M ${tip.x} ${tip.y} L ${outer.x} ${outer.y} L ${inner.x} ${inner.y} Z`;
}

function spanBodyPath(startTurn: number, sweep: number, layer: number) {
  const inset = Math.min(layer, 4) * 3;
  return sectorPath(
    CX,
    CY,
    RX_OUT - 3 - inset,
    RY_OUT - 1 - inset * 0.35,
    RX_IN + 5 + inset,
    RY_IN + 2 + inset * 0.35,
    startTurn,
    startTurn + sweep,
  );
}

function spanFill(span: EconomySpan): string {
  if (span.person_id) return NOTE_SPAN[span.color % NOTE_SPAN.length] ?? "var(--note-0)";
  return PROJECT_SPAN[span.color % PROJECT_SPAN.length] ?? "var(--blob-0)";
}

export function EconomicsRings({
  years,
  focusYear,
  selectedMonth,
  spans,
  dragging,
  onSelectYear,
  onSelectMonth,
  onDropItem,
  onStretchItem,
  onResizeItem,
  onGrabItem,
  onDeleteItem,
  onOpenMonth,
  onOpenYear,
  onYearStep,
  onMonthStep,
  className,
}: {
  years: number[];
  focusYear: number;
  selectedMonth: string;
  spans: EconomySpan[];
  dragging: RingDrag | null;
  onSelectYear: (year: number) => void;
  onSelectMonth: (month: string) => void;
  onDropItem: (item: RingDrag, month: string) => void;
  onStretchItem: (item: RingDrag, month: string) => void;
  onResizeItem: (item: RingDrag, edge: "start" | "end", month: string) => void;
  onGrabItem: (item: RingDrag) => void;
  onDeleteItem: (item: RingDrag) => void;
  onOpenMonth: (month: string) => void;
  onOpenYear: (year: number) => void;
  onYearStep: (delta: number) => void;
  onMonthStep: (delta: number) => void;
  className?: string;
}) {
  const stack = useMemo(() => [...years].sort((a, b) => b - a), [years]);
  const stageRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const yearColRef = useRef<HTMLDivElement>(null);
  const pending = useRef(0);
  const wheelLock = useRef(0);
  const dragY = useRef<number | null>(null);
  const [glide, setGlide] = useState(0);
  const [stepPx, setStepPx] = useState(220);
  const [ringW, setRingW] = useState(784);
  const [pull, setPull] = useState(80);
  const focusIndex = Math.max(0, stack.indexOf(focusYear));

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => {
      const gutter = stage.clientWidth >= 640 ? 96 : 64;
      const width = Math.min(880 - gutter, Math.max(180, stage.clientWidth - 16 - gutter));
      const height = width * (390 / 860);
      const available = Math.max(0, stage.clientHeight - 16);
      const neededPull = Math.max(0, Math.ceil((height * 3 - available) / 2));
      const nextPull = Math.min(height - 180, Math.max(80, neededPull));
      setRingW(width);
      setPull(nextPull);
      setStepPx(height - nextPull);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(document.documentElement);
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", measure);
    window.visualViewport?.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("scroll", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
      window.visualViewport?.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("scroll", measure);
    };
  }, [years]);

  const requestStep = (delta: number) => {
    if (glide !== 0 || delta === 0) return;
    const next = focusYear + delta;
    if (!stack.includes(next) && !years.includes(next)) {
      const min = Math.min(...stack);
      const max = Math.max(...stack);
      if (next < min || next > max) return;
    }
    pending.current = delta;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onYearStep(delta);
      return;
    }
    setGlide(delta > 0 ? 1 : -1);
  };

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const onWheel = (event: globalThis.WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const now = Date.now();
      if (now < wheelLock.current) return;
      if (Math.abs(event.deltaY) < 1) return;
      wheelLock.current = now + 180;
      const delta = event.deltaY > 0 ? -1 : 1;
      if (monthFromClient(event.clientX, event.clientY)) {
        onMonthStep(delta);
        return;
      }
      requestStep(delta);
    };
    viewport.addEventListener("wheel", onWheel, { passive: false });
    return () => viewport.removeEventListener("wheel", onWheel);
  });

  const restY = (1 - focusIndex) * stepPx;
  const visualFocus = focusIndex - glide;

  return (
    <div
      ref={stageRef}
      className={cn(
        "pointer-events-none absolute inset-0 flex items-center justify-center px-2 pt-8",
        className,
      )}
    >
      <div
        ref={viewportRef}
        className="pointer-events-auto relative max-h-full w-full max-w-[880px] overflow-hidden"
        style={{ height: stepPx * 3 }}
      >
        <div
          ref={stackRef}
          className="relative flex w-full flex-col items-center"
          style={{
            transform: `translateY(${restY + glide * stepPx}px)`,
            transition: glide === 0 ? "none" : "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          onTransitionEnd={(event) => {
            if (event.target !== event.currentTarget || event.propertyName !== "transform") return;
            if (glide === 0) return;
            onYearStep(pending.current);
            setGlide(0);
          }}
        >
          {stack.map((year, index) => {
            const dist = index - visualFocus;
            const scale = Math.max(0.78, 1 - Math.abs(dist) * 0.1);
            const opacity = Math.max(0.28, 1 - Math.abs(dist) * 0.24);
            return (
              <div
                key={year}
                className="flex w-full justify-center"
                style={{
                  marginTop: index === 0 ? 0 : -pull,
                  transform: `scale(${scale})`,
                  opacity,
                  zIndex: 20 - Math.round(Math.abs(dist)),
                  transformOrigin: "center center",
                  transition: "transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease",
                }}
              >
                <div className="shrink-0" style={{ width: ringW }}>
                  <YearRing
                    year={year}
                    selectedMonth={selectedMonth}
                    spans={spans}
                    dragging={dragging}
                    onSelectYear={() => onSelectYear(year)}
                    onSelectMonth={onSelectMonth}
                    onDropItem={onDropItem}
                    onStretchItem={onStretchItem}
                    onResizeItem={onResizeItem}
                    onGrabItem={onGrabItem}
                    onDeleteItem={onDeleteItem}
                    {...(year === focusYear ? { onOpenMonth } : {})}
                  />
                </div>
              </div>
            );
          })}
          <div
            ref={yearColRef}
            className="absolute top-0 right-0 z-30 flex h-full w-16 cursor-ns-resize touch-none flex-col sm:w-28"
            aria-label="Year column"
            onPointerDown={(event: PointerEvent<HTMLDivElement>) => {
              dragY.current = event.clientY;
            }}
            onPointerMove={(event: PointerEvent<HTMLDivElement>) => {
              if (dragY.current == null) return;
              const dy = event.clientY - dragY.current;
              if (Math.abs(dy) < 36) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              dragY.current = event.clientY;
              requestStep(dy < 0 ? 1 : -1);
            }}
            onPointerUp={() => {
              dragY.current = null;
            }}
          >
            {stack.map((year, index) => {
              const dist = index - visualFocus;
              return (
                <button
                  key={year}
                  type="button"
                  aria-label={`Open ${year}`}
                  onClick={() => onOpenYear(year)}
                  className={cn(
                    "flex cursor-pointer items-center justify-center font-sans font-medium text-neutral-100 hover:text-white",
                    Math.abs(dist) < 0.5 ? "text-lg sm:text-[22px]" : "text-sm sm:text-base",
                  )}
                  style={{
                    height: stepPx,
                    opacity: Math.max(0.35, 1 - Math.abs(dist) * 0.32),
                    transform: `scale(${Math.max(0.82, 1 - Math.abs(dist) * 0.08)})`,
                    transition:
                      "transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease, font-size 240ms ease",
                  }}
                >
                  {year}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <span className="sr-only">{focusYear}</span>
    </div>
  );
}

function YearRing({
  year,
  selectedMonth,
  spans,
  dragging,
  onSelectYear,
  onSelectMonth,
  onDropItem,
  onStretchItem,
  onResizeItem,
  onGrabItem,
  onDeleteItem,
  onOpenMonth,
}: {
  year: number;
  selectedMonth: string;
  spans: EconomySpan[];
  dragging: RingDrag | null;
  onSelectYear: () => void;
  onSelectMonth: (month: string) => void;
  onDropItem: (item: RingDrag, month: string) => void;
  onStretchItem: (item: RingDrag, month: string) => void;
  onResizeItem: (item: RingDrag, edge: "start" | "end", month: string) => void;
  onGrabItem: (item: RingDrag) => void;
  onDeleteItem: (item: RingDrag) => void;
  onOpenMonth?: (month: string) => void;
}) {
  const resizing = useRef<{ item: RingDrag; edge: "start" | "end" } | null>(null);
  const spanFrom = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const move = (event: globalThis.PointerEvent) => {
      const current = resizing.current;
      if (!current) return;
      const month = monthFromClient(event.clientX, event.clientY);
      if (month) onResizeItem(current.item, current.edge, month);
    };
    const up = () => {
      resizing.current = null;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [onResizeItem]);
  const itemFromDrag = (event: DragEvent<SVGElement>): RingDrag | null => {
    const personId = event.dataTransfer.getData("text/person-id");
    if (personId) return { kind: "person", id: personId };
    const projectId = event.dataTransfer.getData("text/project-id");
    if (projectId) return { kind: "project", id: projectId };
    const goalId = event.dataTransfer.getData("text/goal-id");
    if (goalId) return { kind: "goal", id: goalId };
    return dragging;
  };

  const drop = (event: DragEvent<SVGElement>, month: string) => {
    event.preventDefault();
    const item = itemFromDrag(event);
    if (item) onDropItem(item, month);
  };

  const stretch = (month: string) => {
    if (dragging && !resizing.current) onStretchItem(dragging, month);
  };

  const finishDrop = (event: PointerEvent<SVGElement>) => {
    if (!dragging) return;
    const month = monthFromPoint(event.target);
    if (!month) return;
    const existing = spans.some((span) =>
      dragging.kind === "person" ? span.person_id === dragging.id : span.goal_id === dragging.id,
    );
    if (existing) onStretchItem(dragging, month);
    else onDropItem(dragging, month);
  };

  const itemFromSpan = (span: EconomySpan): RingDrag | null => {
    if (span.person_id) return { kind: "person", id: span.person_id };
    if (span.goal_id) return { kind: "project", id: span.goal_id };
    return null;
  };

  const selectedIndex = selectedMonth.startsWith(`${year}-`)
    ? Number(selectedMonth.slice(5)) - 1
    : -1;
  const selectedTurns = selectedIndex >= 0 && selectedIndex < 12 ? monthTurns(selectedIndex) : null;

  return (
    <div className="relative w-full" data-year-ring>
      <svg viewBox="0 0 860 390" className="h-auto w-full overflow-visible">
        <defs>
          <linearGradient id={`face-${year}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8d8d8d" />
            <stop offset="38%" stopColor="#6a6a6a" />
            <stop offset="100%" stopColor="#4e4e4e" />
          </linearGradient>
          <linearGradient id={`side-${year}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#b9b9b9" />
            <stop offset="18%" stopColor="#7a7a7a" />
            <stop offset="55%" stopColor="#3a3a3a" />
            <stop offset="100%" stopColor="#1a1a1a" />
          </linearGradient>
          <linearGradient id={`inner-${year}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2a2a2a" />
            <stop offset="100%" stopColor="#111111" />
          </linearGradient>
          <linearGradient id={`sheen-${year}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fff" stopOpacity="0" />
            <stop offset="28%" stopColor="#fff" stopOpacity="0.22" />
            <stop offset="46%" stopColor="#fff" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <filter id={`soft-${year}`} x="-20%" y="-20%" width="140%" height="160%">
            <feDropShadow dx="0" dy="14" stdDeviation="10" floodColor="#000" floodOpacity="0.45" />
          </filter>
        </defs>
        <g filter={`url(#soft-${year})`}>
          <path
            d={ringBand(CX, CY + THICK, RX_OUT, RY_OUT, RX_IN, RY_IN)}
            fill={`url(#side-${year})`}
            fillRule="evenodd"
          />
          <path
            d={ringBand(CX, CY + THICK, RX_IN + 1, RY_IN + 1, RX_IN - 7, RY_IN - 4)}
            fill={`url(#inner-${year})`}
            fillRule="evenodd"
          />
        </g>
        <path
          d={ringBand(CX, CY, RX_OUT, RY_OUT, RX_IN, RY_IN)}
          fill={`url(#face-${year})`}
          fillRule="evenodd"
        />
        <path
          d={ringBand(CX, CY, RX_OUT - 1.5, RY_OUT - 1.2, RX_OUT - 7, RY_OUT - 4.5)}
          fill={`url(#sheen-${year})`}
          fillRule="evenodd"
        />
        <ellipse
          cx={CX}
          cy={CY}
          rx={RX_OUT - 0.6}
          ry={RY_OUT - 0.4}
          fill="none"
          stroke="#d8d8d8"
          strokeOpacity="0.28"
          strokeWidth="1.1"
        />
        <ellipse
          cx={CX}
          cy={CY}
          rx={RX_IN + 0.4}
          ry={RY_IN + 0.3}
          fill="none"
          stroke="#1c1c1c"
          strokeOpacity="0.55"
          strokeWidth="1.4"
        />
        {MONTH_LABELS.map((_, index) => {
          const month = monthKey(year, index);
          const turns = monthTurns(index);
          return (
            <path
              key={month}
              d={sectorPath(CX, CY, RX_OUT, RY_OUT, RX_IN, RY_IN, turns.start, turns.end)}
              fill="transparent"
              fillOpacity={0}
              className="cursor-pointer"
              data-month={month}
              onPointerDown={() => {
                onSelectYear();
                onSelectMonth(month);
              }}
              onPointerUp={finishDrop}
              onClick={() => {
                onSelectYear();
                onSelectMonth(month);
                onOpenMonth?.(month);
              }}
              onPointerEnter={() => stretch(month)}
              onMouseEnter={() => stretch(month)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => drop(event, month)}
            />
          );
        })}
        {[...spans]
          .filter((span) => spanSweep(span, year))
          .sort((a, b) => a.layer - b.layer)
          .map((span) => {
            const sweep = spanSweep(span, year);
            if (!sweep) return null;
            const item = itemFromSpan(span);
            const fill = spanFill(span);
            const layer = Math.max(0, span.layer);
            const body = spanBodyPath(sweep.startTurn, sweep.sweep, layer);
            return (
              <g
                key={spanKey(span)}
                className="cursor-grab"
                onPointerDown={(event: PointerEvent<SVGGElement>) => {
                  if (!item || resizing.current) return;
                  spanFrom.current = { x: event.clientX, y: event.clientY };
                  event.currentTarget.setPointerCapture(event.pointerId);
                  onGrabItem(item);
                  const month = monthFromClient(event.clientX, event.clientY);
                  if (month) onStretchItem(item, month);
                }}
                onPointerMove={(event: PointerEvent<SVGGElement>) => {
                  if (!item || !dragging || resizing.current) return;
                  const over = monthFromClient(event.clientX, event.clientY);
                  if (over) onStretchItem(item, over);
                }}
                onPointerUp={(event: PointerEvent<SVGGElement>) => {
                  if (!item || resizing.current) return;
                  const from = spanFrom.current;
                  spanFrom.current = null;
                  const over = monthFromClient(event.clientX, event.clientY);
                  const clicked =
                    from != null && Math.hypot(event.clientX - from.x, event.clientY - from.y) < 6;
                  if (clicked && over) {
                    onSelectYear();
                    onSelectMonth(over);
                    onOpenMonth?.(over);
                    return;
                  }
                  if (!over) onDeleteItem(item);
                }}
              >
                <path d={body} fill={fill} fillOpacity={0.88} />
                {item && span.start_month.startsWith(String(year)) && (
                  <path
                    d={spanHandlePath(sweep.startTurn, -1)}
                    fill="#f4f4f4"
                    stroke="#1a1a1a"
                    strokeWidth="1"
                    className="cursor-ew-resize"
                    aria-label="Drag to stretch the start"
                    onPointerDown={(event) => {
                      event.stopPropagation();
                      event.currentTarget.setPointerCapture(event.pointerId);
                      resizing.current = { item, edge: "start" };
                    }}
                  />
                )}
                {item && span.end_month.startsWith(String(year)) && (
                  <path
                    d={spanHandlePath(sweep.startTurn + sweep.sweep, 1)}
                    fill="#f4f4f4"
                    stroke="#1a1a1a"
                    strokeWidth="1"
                    className="cursor-ew-resize"
                    aria-label="Drag to stretch the end"
                    onPointerDown={(event) => {
                      event.stopPropagation();
                      event.currentTarget.setPointerCapture(event.pointerId);
                      resizing.current = { item, edge: "end" };
                    }}
                  />
                )}
              </g>
            );
          })}
        {selectedTurns && (
          <path
            d={sectorPath(
              CX,
              CY,
              RX_OUT,
              RY_OUT,
              RX_IN,
              RY_IN,
              selectedTurns.start,
              selectedTurns.end,
            )}
            fill="#ffffff"
            fillOpacity={0.28}
            stroke="#ffffff"
            strokeWidth={2.4}
            strokeLinejoin="round"
            pointerEvents="none"
          />
        )}
        {MONTH_LABELS.map((label, index) => {
          const month = monthKey(year, index);
          const turns = monthTurns(index);
          const mid = polar(CX, CY, (RX_OUT + RX_IN) / 2, (RY_OUT + RY_IN) / 2, turns.mid);
          const active = selectedMonth === month;
          return (
            <text
              key={`label-${month}`}
              x={mid.x}
              y={mid.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className={
                active
                  ? "pointer-events-none fill-white text-[15px] font-semibold"
                  : "pointer-events-none fill-neutral-100 text-[14px] font-medium"
              }
            >
              {label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
