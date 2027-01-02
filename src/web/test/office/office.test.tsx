import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Office } from "@/features/office/page";
import { RedactProvider } from "@/hooks/use-redact";
import {
  DESKS,
  ELEVATOR,
  addTask,
  approve,
  findPath,
  freeDesk,
  moveActor,
  placeActor,
  sampleWorkers,
  spotFor,
  tickWorker,
  type WorkerStatus,
} from "@/lib/core/office";

describe("office floor", () => {
  it("has a way from the elevator to every spot, without walking through walls", () => {
    for (const status of ["planning", "working", "review", "break"] as WorkerStatus[])
      DESKS.forEach((_, desk) => {
        const to = spotFor({ ...sampleWorkers()[0]!, status, desk });
        const path = findPath(ELEVATOR, to);
        expect(path.length).toBeGreaterThan(3);
        // Every step is a neighbouring square; only the last one leaves the grid for the seat.
        for (let i = 1; i < path.length - 1; i++)
          expect(
            Math.abs(path[i]!.x - path[i - 1]!.x) + Math.abs(path[i]!.y - path[i - 1]!.y),
          ).toBe(8);
        const last = path.at(-2)!;
        expect(Math.hypot(last.x - to.x, last.y - to.y)).toBeLessThan(24);
      });
  });

  it("walks someone to their seat and sits them down", () => {
    const actor = placeActor(ELEVATOR);
    for (let i = 0; i < 400; i++) moveActor(actor, DESKS[0]!, 0.05);
    expect(actor).toMatchObject({ x: DESKS[0]!.x, y: DESKS[0]!.y, sitting: true, walking: false });
  });

  it("moves a task from planning to needing you, and approval starts the next one", () => {
    let worker = { ...sampleWorkers()[3]!, progress: 0 };
    worker = tickWorker(worker, 20);
    expect(worker.status).toBe("working");
    worker = tickWorker(worker, 90);
    expect(worker.status).toBe("review");
    expect(tickWorker(worker, 50)).toBe(worker);
    const next = approve(worker);
    expect(next).toMatchObject({ status: "planning", progress: 0 });
    expect(next.task).not.toBe(worker.task);
  });

  it("picks up queued work before anything else", () => {
    const worker = addTask(addTask(sampleWorkers()[2]!, "First"), "Second");
    const next = approve(worker);
    expect(next).toMatchObject({ task: "First", queue: ["Second"], done: [worker.task] });
  });

  it("finds the first empty desk", () => {
    expect(freeDesk(sampleWorkers())).toBe(4);
  });
});

describe("office page", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    });
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("lets you approve whoever needs you, and hire someone who is still there next time", () => {
    const view = render(<Office workspaceId="w" />, { wrapper: RedactProvider });
    fireEvent.click(screen.getByRole("button", { name: "1 needs you" }));
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect(screen.queryByRole("button", { name: /needs? you$/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Hire" }));
    fireEvent.click(screen.getByRole("button", { name: "Hire Lyra" }));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Nova" } });
    fireEvent.change(screen.getByLabelText("Project"), { target: { value: "Shop" } });
    fireEvent.click(screen.getByRole("button", { name: "Hire" }));
    expect(screen.getByRole("heading", { name: "Nova" })).toBeInTheDocument();
    view.unmount();
    render(<Office workspaceId="w" />, { wrapper: RedactProvider });
    expect(screen.getByText("Nova")).toBeInTheDocument();
  });

  it("queues a task from the board and shows who works together", () => {
    render(<Office workspaceId="w" />, { wrapper: RedactProvider });
    const open = (name: string) =>
      fireEvent.mouseDown(screen.getByRole("tab", { name }), { button: 0 });
    open("Tasks");
    fireEvent.change(screen.getByLabelText("New task"), { target: { value: "Fix the footer" } });
    fireEvent.click(screen.getByRole("button", { name: "Add task" }));
    expect(
      within(screen.getByRole("region", { name: "To do" })).getByText("Fix the footer"),
    ).toBeInTheDocument();
    open("Employees");
    fireEvent.click(screen.getByRole("button", { name: /^Juno/, pressed: false }));
    expect(screen.getByRole("heading", { name: "Juno" })).toBeInTheDocument();
    expect(screen.getByText("Fix the footer")).toBeInTheDocument();
    open("Who talks to whom");
    expect(screen.getByText("Juno and Vega, Website")).toBeInTheDocument();
  });
});
