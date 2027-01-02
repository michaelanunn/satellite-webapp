import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ person: {} as Record<string, unknown> }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@tanstack/react-router", () => ({ useMatches: () => "/relationships" }));
vi.mock("@/features/relationships/thoughts", () => ({ PersonThoughts: () => null }));
vi.mock("@/lib/api/people", () => ({
  getPerson: vi.fn(async () => ({ ...db.person })),
  updatePerson: vi.fn(async (_db: unknown, _id: string, patch: object) => {
    db.person = { ...db.person, ...patch };
    return { ...db.person };
  }),
}));

import { RedactProvider } from "@/hooks/use-redact";
import { ImageryPage } from "@/features/imagery/page";
import { PersonPanelProvider, useOpenPerson } from "@/features/relationships/person-panel";
import { createMemoryGroup, readImageryBoard } from "@/lib/imagery/imagery-local";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function Opener() {
  const open = useOpenPerson();
  return <button onClick={() => open("p1")}>open</button>;
}

it("dates a person's notes after midnight while the page is open, and only once", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date("2027-01-01T04:59:30Z")); // 23:59:30 in New York
  db.person = { id: "p1", name: "Ada", notes: "" };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RedactProvider>
        <PersonPanelProvider>
          <Opener />
        </PersonPanelProvider>
      </RedactProvider>
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByText("open"));
  const box = await screen.findByLabelText<HTMLTextAreaElement>("Notes");
  fireEvent.change(box, { target: { value: "Very thoughtful" } });
  await act(() => vi.advanceTimersByTimeAsync(5_000));
  expect(db.person["notes"]).toBe("Very thoughtful");
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  await waitFor(() => expect(box.value).toBe(`31 Dec '26 "Very thoughtful"`));
  expect(db.person["notes"]).toBe(`31 Dec '26 "Very thoughtful"`);
  await act(() => vi.advanceTimersByTimeAsync(24 * 3600_000));
  expect(box.value).toBe(`31 Dec '26 "Very thoughtful"`);
});

it("renames a group from the panel opened by clicking its name", () => {
  createMemoryGroup("Travel", 0);
  render(<ImageryPage />, { wrapper: RedactProvider });
  fireEvent.click(screen.getByRole("button", { name: "Travel" }));
  const input = screen.getByLabelText("Group name");
  expect(input).toHaveFocus();
  fireEvent.change(input, { target: { value: "Journeys" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(readImageryBoard().groups[0]?.name).toBe("Journeys");
  expect(screen.queryByLabelText("Group name")).toBeNull();
  expect(screen.getByRole("button", { name: "Journeys" })).toBeInTheDocument();
});
