import { describe, expect, it } from "vitest";
import { dayInZone, formatFossilDay, fossilize, trackDraft } from "@/lib/core/fossil";

const DAY = "2026-12-31";
const type = (before: string, ...steps: string[]) => {
  let text = before;
  let draft = null as ReturnType<typeof trackDraft> | null;
  for (const next of steps) {
    draft = trackDraft(draft, text, next, DAY);
    text = next;
  }
  return draft!;
};

describe("fossilized notes", () => {
  it("turns the day over in the chosen time zone", () => {
    const at = new Date("2027-01-01T04:30:00Z");
    expect(dayInZone(at, "America/New_York")).toBe("2026-12-31");
    expect(dayInZone(at, "Europe/London")).toBe("2027-01-01");
    // Daylight saving: midnight in New York is 04:00 UTC in July.
    expect(dayInZone(new Date("2026-07-02T04:30:00Z"), "America/New_York")).toBe("2026-07-02");
  });

  it("dates and quotes what was written", () => {
    expect(formatFossilDay("2026-12-31")).toBe("31 Dec '26");
    const text = "It was thoughtful,\nI felt inspired";
    expect(fossilize(text, type("", "It", text), 1000)).toBe(`31 Dec '26 "${text}"`);
  });

  it("leaves older text alone and puts the new entry on its own line", () => {
    expect(fossilize("Old. New", type("Old.", "Old. N", "Old. New"), 1000)).toBe(
      `Old.\n31 Dec '26 "New"`,
    );
    expect(fossilize("Old\n\nNew", type("Old", "Old\n\nNew"), 1000)).toBe(
      `Old\n\n31 Dec '26 "New"`,
    );
  });

  it("does not date a correction to older text", () => {
    const fixed = type("Met in Pariss", "Met in Paris");
    expect(fossilize("Met in Paris", fixed, 1000)).toBeNull();
    const both = type("teh start", "teh start\nnew", "the start\nnew");
    expect(fossilize("the start\nnew", both, 1000)).toBe(`the start\n31 Dec '26 "new"`);
  });

  it("does nothing when the stored notes differ or would be too long", () => {
    const draft = type("", "hello");
    expect(fossilize("something else", draft, 1000)).toBeNull();
    expect(fossilize("hello", draft, 10)).toBeNull();
  });
});
