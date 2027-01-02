import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const navigate = vi.hoisted(() => vi.fn());
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));

import { useSpaceShortcuts } from "@/hooks/use-space-switcher";
import { createCompany } from "@/lib/projects/companies-local";
import { readActiveWorkspaceId } from "@/lib/projects/space-local";

function Shell() {
  useSpaceShortcuts();
  return <input aria-label="field" onKeyDown={(e) => e.stopPropagation()} />;
}

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  });
  navigate.mockClear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("switches between Personal and a company, even from inside a field", () => {
  const { id } = createCompany("Acme").workspace;
  render(<Shell />);
  const field = screen.getByLabelText("field");
  // fireEvent returns false when the browser's own action was prevented.
  expect(fireEvent.keyDown(field, { key: "2", metaKey: true })).toBe(false);
  expect(readActiveWorkspaceId()).toBe(id);
  expect(navigate).toHaveBeenLastCalledWith({
    to: "/workspaces/$workspaceId/people",
    params: { workspaceId: id },
  });
  expect(fireEvent.keyDown(field, { key: "&", code: "Digit1", metaKey: true })).toBe(false);
  expect(readActiveWorkspaceId()).toBeNull();
  expect(navigate).toHaveBeenLastCalledWith({ to: "/calendar" });
});

it("leaves a slot with no company to the browser", () => {
  render(<Shell />);
  expect(fireEvent.keyDown(window, { key: "2", metaKey: true })).toBe(true);
  expect(navigate).not.toHaveBeenCalled();
});
