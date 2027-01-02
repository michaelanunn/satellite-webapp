import { NotebookPen } from "lucide-react";
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";

/** Milestones were briefly kept as rich text; those read back as their plain words. */
function readText(storageKey: string): string {
  if (typeof localStorage === "undefined") return "";
  const raw = localStorage.getItem(storageKey) ?? "";
  if (!raw.startsWith('{"type":"doc"')) return raw;
  interface Block {
    type?: string;
    text?: string;
    content?: Block[];
  }
  const lines = (block: Block): string[] => {
    const parts = block.content ?? [];
    if (!parts.some((part) => part.content || part.type === "paragraph"))
      return [parts.map((part) => (part.type === "hardBreak" ? "\n" : (part.text ?? ""))).join("")];
    return parts.flatMap(lines);
  };
  try {
    return lines(JSON.parse(raw) as Block).join("\n");
  } catch {
    return raw;
  }
}

/** The single wide page a company workspace writes on: Economics, and Milestones. */
export function WorkspaceDocument({
  companyName,
  title,
  lead,
  storageKey,
}: {
  companyName: string;
  title: string;
  lead: string;
  storageKey: string;
}) {
  const [content, setContent] = useState(() => readText(storageKey));
  return (
    <main className="mx-auto w-full max-w-[1600px]">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex size-9 items-center justify-center rounded-lg border bg-card text-muted-foreground">
          <NotebookPen className="size-4" />
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
            {companyName} · {title}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">Workspace document</p>
        </div>
      </div>
      <article className="min-h-[min(70vh,760px)] overflow-hidden rounded-xl border bg-card shadow-sm">
        <div className="border-b px-7 py-8 sm:px-12 sm:py-10">
          <h1 className="font-display text-3xl tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{lead}</p>
        </div>
        <Textarea
          aria-label={`${companyName} ${title.toLowerCase()} document`}
          value={content}
          onChange={(event) => {
            const next = event.target.value;
            setContent(next);
            localStorage.setItem(storageKey, next);
          }}
          className="min-h-[420px] resize-y rounded-none border-0 bg-transparent px-7 py-8 text-[17px] leading-8 shadow-none focus-visible:ring-0 sm:px-12 sm:py-10 md:text-[15px]"
        />
        <div className="border-t px-7 py-3 text-xs text-muted-foreground sm:px-12">
          Saved in this workspace
        </div>
      </article>
    </main>
  );
}
