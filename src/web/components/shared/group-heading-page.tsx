import { useState } from "react";
import { SidePage } from "@/components/shared/side-page";
import { SheetTitle } from "@/components/ui/sheet";

/** A group's heading, opened by clicking its name: the top right quarter of the screen. */
export function GroupHeadingPage({
  target,
  maxLength,
  onRename,
  onClose,
}: {
  target: { key: string; name: string } | null;
  maxLength: number;
  onRename: (key: string, name: string) => void;
  onClose: () => void;
}) {
  return (
    <SidePage open={target !== null} quarter onClose={onClose}>
      {target && (
        <Heading
          key={target.key}
          name={target.name}
          maxLength={maxLength}
          onRename={(name) => onRename(target.key, name)}
          onClose={onClose}
        />
      )}
    </SidePage>
  );
}

function Heading({
  name,
  maxLength,
  onRename,
  onClose,
}: {
  name: string;
  maxLength: number;
  onRename: (name: string) => void;
  onClose: () => void;
}) {
  const [value, setValue] = useState(name);
  const save = () => {
    const next = value.trim();
    if (!next) setValue(name);
    else if (next !== name) onRename(next);
  };
  return (
    <div className="px-8 py-12 sm:px-14">
      <SheetTitle className="sr-only">{name}</SheetTitle>
      <input
        autoFocus
        aria-label="Group name"
        placeholder="Group name"
        value={value}
        maxLength={maxLength}
        autoComplete="off"
        onChange={(event) => setValue(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          save();
          onClose();
        }}
        className="w-full border-0 bg-transparent font-display text-4xl tracking-tight outline-hidden placeholder:text-muted-foreground/60"
      />
    </div>
  );
}
