import { afterEach, beforeEach, expect, it, vi } from "vitest";

const remote = vi.hoisted(() => ({
  user: { id: "u1", email: "a@example.com", user_metadata: {} as Record<string, unknown> },
  row: null as Record<string, unknown> | null,
  files: new Map<string, Blob>(),
}));
vi.mock("@/lib/shared/image", () => ({ squareImage: async (file: File) => file }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getUser: async () => ({ data: { user: remote.user }, error: null }),
      updateUser: async ({ data }: { data: object }) => {
        remote.user.user_metadata = { ...remote.user.user_metadata, ...data };
        return { data: { user: remote.user }, error: null };
      },
    },
    from: () => ({
      select: () => ({ maybeSingle: async () => ({ data: remote.row, error: null }) }),
      upsert: async (row: Record<string, unknown>) => {
        remote.row = row;
        return { error: null };
      },
    }),
    storage: {
      from: () => ({
        upload: async (path: string, file: Blob) => {
          remote.files.set(path, file);
          return { error: null };
        },
        download: async (path: string) => ({ data: remote.files.get(path) ?? null, error: null }),
        remove: async (paths: string[]) => {
          for (const path of paths) remote.files.delete(path);
          return { error: null };
        },
      }),
    },
  },
}));

import { loadAccountPhoto, saveAccountPhoto } from "@/lib/account/profile-photo";
import { loadAccountProfile, saveAccountProfile } from "@/lib/account/profile-store";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  remote.user = { id: "u1", email: "a@example.com", user_metadata: {} };
  remote.row = null;
  remote.files.clear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  });
});
afterEach(() => vi.unstubAllGlobals());

const png = (text: string) => new File([text], "me.png", { type: "image/png" });

it("shows the same photo in a new browser and keeps only the latest file", async () => {
  await saveAccountPhoto(png("one"));
  await new Promise((resolve) => setTimeout(resolve, 2));
  const saved = await saveAccountPhoto(png("two"));
  expect(remote.files.size).toBe(1);
  store.clear();
  expect(await loadAccountPhoto()).toBe(saved);
});

it("does not hand one account's details to another in the same browser", async () => {
  await saveAccountProfile({ fullName: "Ada", phone: "123" });
  await saveAccountPhoto(png("ada"));
  remote.user = { id: "u2", email: "b@example.com", user_metadata: {} };
  remote.row = null;
  expect(await loadAccountProfile()).toMatchObject({ fullName: "", phone: "" });
  expect(await loadAccountPhoto()).toBeNull();
});

it("keeps an emptied phone number empty", async () => {
  await saveAccountProfile({ fullName: "Ada", phone: "123" });
  await saveAccountProfile({ fullName: "Ada", phone: "" });
  expect((await loadAccountProfile()).phone).toBe("");
});
