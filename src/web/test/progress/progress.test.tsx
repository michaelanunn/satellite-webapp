import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MilestonesPage, ProgressPage } from "@/features/progress/page";
import { createCompany } from "@/lib/projects/companies-local";
import { setActiveWorkspaceId } from "@/lib/projects/space-local";

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  });
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 31, 12));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("shows today beside tomorrow, turns two days at a time, and keeps each day's entry", () => {
  setActiveWorkspaceId(createCompany("Acme").workspace.id);
  render(<ProgressPage />);
  const dates = () => screen.getAllByRole("heading").map((heading) => heading.textContent);
  expect(dates()).toEqual(["31 December '26", "1 January '27"]);
  fireEvent.change(screen.getByLabelText("Progress for 1 January '27"), {
    target: { value: "Plan" },
  });
  fireEvent.click(screen.getByLabelText("Next two days"));
  expect(dates()).toEqual(["2 January '27", "3 January '27"]);
  fireEvent.click(screen.getByLabelText("Previous two days"));
  expect(screen.getByLabelText("Progress for 1 January '27")).toHaveValue("Plan");
  expect(screen.getByLabelText("Progress for 31 December '26")).toHaveValue("");
});

it("gives each company one milestones page, keeping words typed in the older editor", () => {
  const acme = createCompany("Acme").workspace.id;
  const other = createCompany("Other").workspace.id;
  const text = (words: string) => [{ type: "text", text: words }];
  const rich = {
    type: "doc",
    content: [
      { type: "heading", attrs: { level: 2 }, content: text("Year one") },
      {
        type: "bulletList",
        content: [
          { type: "listItem", content: [{ type: "paragraph", content: text("First sale") }] },
        ],
      },
      { type: "paragraph" },
      { type: "paragraph", content: text("Done") },
    ],
  };
  localStorage.setItem(`satellite-enterprise-milestones-v1:${acme}`, JSON.stringify(rich));
  setActiveWorkspaceId(acme);
  render(<MilestonesPage />);
  expect(screen.getByRole("heading", { name: "Milestones" })).toBeInTheDocument();
  const box = () => screen.getByRole("textbox");
  expect(box()).toHaveValue("Year one\nFirst sale\n\nDone");
  fireEvent.change(box(), { target: { value: "New plan" } });
  act(() => setActiveWorkspaceId(other));
  expect(box()).toHaveValue("");
  act(() => setActiveWorkspaceId(acme));
  expect(box()).toHaveValue("New plan");
});
