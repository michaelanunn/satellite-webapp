import { listCompanies } from "@/lib/projects/companies-local";

/** Browser-only, like the companies themselves. One small picture per workspace. */
export const WORKSPACE_PHOTOS_KEY = "satellite-workspace-photos-v1";
const EVENT = "satellite-workspace-photos";
const PERSONAL = "personal";

function readAll(): Record<string, string> {
  if (typeof localStorage === "undefined") return {};
  try {
    const parsed = JSON.parse(localStorage.getItem(WORKSPACE_PHOTOS_KEY) ?? "{}") as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

/** A workspace's picture as a data URL; null is the personal workspace. */
export function readWorkspacePhoto(workspaceId: string | null): string | null {
  const photo = readAll()[workspaceId ?? PERSONAL];
  return typeof photo === "string" && photo.startsWith("data:image/") ? photo : null;
}

export function writeWorkspacePhoto(workspaceId: string | null, dataUrl: string | null): void {
  const key = workspaceId ?? PERSONAL;
  // Pictures of companies that have since been deleted are dropped here.
  const known = new Set([PERSONAL, ...listCompanies().map((company) => company.workspace.id)]);
  const next = Object.fromEntries(
    Object.entries(readAll()).filter(([id]) => id !== key && known.has(id)),
  );
  if (dataUrl) next[key] = dataUrl;
  try {
    localStorage.setItem(WORKSPACE_PHOTOS_KEY, JSON.stringify(next));
  } catch {
    throw new Error("This browser has no room left to keep that picture.");
  }
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeWorkspacePhotos(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
