import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("@/lib/shared/image", () => ({
  squareImage: async () => new Blob(["x"], { type: "image/png" }),
}));

import { WorkspaceIcon } from "@/components/shared/workspace-icon";
import { WorkspacePicture } from "@/features/settings/workspace-picture";
import { createCompany } from "@/lib/projects/companies-local";
import { setActiveWorkspaceId } from "@/lib/projects/space-local";
import { readWorkspacePhoto } from "@/lib/projects/workspace-photo";

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("gives only the current workspace the picture, shows it at once, and removes it", async () => {
  const { id } = createCompany("Acme").workspace;
  setActiveWorkspaceId(id);
  render(
    <>
      <div data-testid="sidebar">
        <WorkspaceIcon workspaceId={id} />
      </div>
      <WorkspacePicture />
    </>,
  );
  const shown = () => screen.getByTestId("sidebar").querySelector("img")?.getAttribute("src");
  expect(shown()).toBeUndefined();
  fireEvent.change(screen.getByLabelText("Workspace picture file"), {
    target: { files: [new File(["x"], "logo.png", { type: "image/png" })] },
  });
  await waitFor(() => expect(shown()).toMatch(/^data:image\/png/));
  expect(readWorkspacePhoto(null)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Remove" }));
  expect(shown()).toBeUndefined();
});
