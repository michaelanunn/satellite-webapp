import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";

/**
 * A page over the right half of the screen, like a Notion side page. The rest of the app is
 * neither dimmed nor blocked, so another name can be clicked while it is open.
 */
export function SidePage({
  open,
  onClose,
  closeOnOutside = false,
  quarter = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** Where a click on the rest of the screen should put the page away. */
  closeOnOutside?: boolean;
  /** Only the top right quarter of the screen, instead of the whole right half. */
  quarter?: boolean;
  children: ReactNode;
}) {
  return (
    <Sheet open={open} modal={false} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        side="right"
        aria-describedby={undefined}
        onInteractOutside={(e) => {
          if (!closeOnOutside) e.preventDefault();
        }}
        className={cn(
          "top-[var(--shell-top,0px)] right-0 bottom-0 z-20 flex h-auto w-full flex-col gap-0 overflow-y-auto p-0 shadow-none sm:max-w-none data-[state=open]:animate-none data-[state=closed]:animate-none transition-none",
          "sm:w-[calc((100vw-var(--shell-left,0px))/2)]",
          quarter && "bottom-auto h-[calc((100dvh-var(--shell-top,0px))/2)] border-b",
        )}
      >
        {children}
      </SheetContent>
    </Sheet>
  );
}
