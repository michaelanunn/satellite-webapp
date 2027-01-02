import { useEffect, useRef, useState } from "react";
import { ART_H, ART_W, DETAIL, paintBackdrop, paintFloor, type Pen } from "@/features/office/paint";
import {
  ELEVATOR,
  FLOOR_H,
  FLOOR_W,
  STATUS_LABEL,
  moveActor,
  placeActor,
  spotFor,
  type Actor,
  type Worker,
} from "@/lib/core/office";
import { cn } from "@/lib/utils";

/** The name cards are white in every theme, so their dots are fixed colours too. */
const TAG_DOT: Record<Worker["status"], string> = {
  planning: "bg-violet-500",
  working: "bg-blue-500",
  review: "bg-amber-500",
  break: "bg-slate-400",
};

function penFor(ctx: CanvasRenderingContext2D): Pen {
  return (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
}

/** The office itself: a small canvas blown up in hard pixels, with a name tag over each person. */
export function OfficeFloor({
  workers,
  selectedId,
  onSelect,
  show,
}: {
  workers: readonly Worker[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** Hides project and task names in the private view. */
  show: (text: string) => string;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tags = useRef(new Map<string, HTMLButtonElement>());
  const actors = useRef(new Map<string, Actor>());
  const [scale, setScale] = useState(2);
  const latest = useRef({ workers, selectedId, scale });
  latest.current = { workers, selectedId, scale };
  // Drawn a whole number of times larger than needed, then eased down to fit: every pixel stays
  // the same size without leaving gaps round the office.
  const ratio = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const grain = Math.min(4, Math.max(1, Math.ceil((scale * ratio) / DETAIL)));

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const fit = () =>
      setScale(Math.max(0.5, Math.min(el.clientWidth / FLOOR_W, el.clientHeight / FLOOR_H)));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const backdrop = document.createElement("canvas");
    backdrop.width = ART_W;
    backdrop.height = ART_H;
    const backdropCtx = backdrop.getContext("2d");
    if (!backdropCtx) return;
    paintBackdrop(penFor(backdropCtx));
    const pen = penFor(ctx);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Whoever is here when the page opens is already in place; later arrivals take the elevator.
    let opening = actors.current.size === 0;
    let before = performance.now();
    let frame = 0;

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const seconds = Math.min(0.1, (now - before) / 1000);
      if (seconds < 1 / 40) return;
      before = now;
      // Another tab is open; everyone carries on from here when this one comes back.
      if (!canvas.current?.offsetParent) return;
      const { workers: staff, selectedId: chosen, scale: zoom } = latest.current;
      const present = new Set(staff.map((worker) => worker.id));
      for (const id of actors.current.keys()) if (!present.has(id)) actors.current.delete(id);
      const people = staff.map((worker) => {
        const target = spotFor(worker);
        let actor = actors.current.get(worker.id);
        if (!actor || (calm.matches && actor.target !== target)) {
          actor = placeActor(opening || calm.matches ? target : ELEVATOR);
          actors.current.set(worker.id, actor);
        }
        moveActor(actor, target, seconds);
        const tag = tags.current.get(worker.id);
        if (tag) {
          // Clear of the monitors at a desk, and of the "!" over anyone waiting.
          const settled = !actor.walking;
          const lift = !settled
            ? 29
            : worker.status === "working"
              ? 37
              : worker.status === "review"
                ? 43
                : 29;
          tag.style.transform = `translate(${Math.round(actor.x * zoom)}px, ${Math.round((actor.y - lift) * zoom)}px) translate(-50%, -100%)`;
          tag.style.zIndex = worker.id === chosen ? "999" : String(Math.round(actor.y));
          tag.style.visibility = "visible";
        }
        return {
          actor,
          look: worker.look,
          desk: worker.desk,
          status: worker.status,
          selected: worker.id === chosen,
        };
      });
      opening = false;
      ctx.setTransform(grain, 0, 0, grain, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(backdrop, 0, 0);
      paintFloor(pen, people, calm.matches ? 0 : now / 1000);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [grain]);

  return (
    <div
      ref={stage}
      className="flex size-full items-center justify-center overflow-hidden"
      onClick={() => onSelect(null)}
    >
      <div
        className="relative shrink-0"
        style={{ width: FLOOR_W * scale, height: FLOOR_H * scale }}
      >
        <canvas
          ref={canvas}
          width={ART_W * grain}
          height={ART_H * grain}
          role="img"
          aria-label="Pixel office with your desk, a build floor, a meeting room and a lounge"
          className="size-full"
        />
        {workers.map((worker) => {
          const selected = worker.id === selectedId;
          return (
            <button
              key={worker.id}
              type="button"
              ref={(el) => {
                if (el) tags.current.set(worker.id, el);
                else tags.current.delete(worker.id);
              }}
              aria-pressed={selected}
              aria-label={`${worker.name}, ${worker.role}, ${STATUS_LABEL[worker.status]}`}
              onClick={(event) => {
                event.stopPropagation();
                onSelect(selected ? null : worker.id);
              }}
              style={{ maxWidth: 54 * scale, visibility: "hidden" }}
              className={cn(
                "absolute top-0 left-0 flex items-center gap-2 rounded-lg border border-slate-300 bg-white/95 px-2 py-1 text-left text-[11px] leading-tight text-slate-900 shadow-md hover:bg-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                worker.status === "review" && "border-amber-400 bg-amber-50",
                selected && "border-amber-400 ring-2 ring-amber-400",
              )}
            >
              <span className={cn("size-2 shrink-0 rounded-full", TAG_DOT[worker.status])} />
              <span className="min-w-0">
                <span className="block truncate font-semibold">
                  {worker.name}
                  <span className="hidden lg:inline"> · {worker.role}</span>
                </span>
                <span className="hidden truncate text-slate-500 lg:block">
                  {show(worker.project)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
