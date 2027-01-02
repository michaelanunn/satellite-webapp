import { useEffect, useRef } from "react";
import { DETAIL, LOOKS, YOU, paintPerson } from "@/features/office/paint";
import { cn } from "@/lib/utils";

const SIZE = 64;

/** A still of one character, for panels and the hiring screen. */
export function Portrait({ look, className }: { look: number | "you"; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, SIZE, SIZE);
    paintPerson(
      (x, y, w, h, color) => {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
      },
      look === "you" ? YOU : LOOKS[look % LOOKS.length]!,
      {
        x: SIZE / 2 / DETAIL,
        y: (SIZE - 3) / DETAIL,
        facing: "down",
        sitting: false,
        walking: false,
      },
      0.5,
    );
  }, [look]);
  return (
    <canvas
      ref={canvas}
      width={SIZE}
      height={SIZE}
      aria-hidden="true"
      className={cn("size-16 shrink-0 rounded-md bg-muted [image-rendering:pixelated]", className)}
    />
  );
}
