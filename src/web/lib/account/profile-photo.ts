import { supabase } from "@/integrations/supabase/client";
import { ACCOUNT_PHOTO_KEY, readAccountPhoto, readAccountPrefs } from "@/lib/account/account-prefs";
import { fail } from "@/lib/api/client";
import { squareImage } from "@/lib/shared/image";

/**
 * The profile photo belongs to the signed-in account, not to a workspace or a browser. The file
 * sits in the owner's folder of the private picture bucket; the auth user remembers its path.
 */
const BUCKET = "goal-images";
/** A copy for this browser, so the photo shows at once. */
const CACHE_KEY = "satellite-account-photo-v2";

interface Cached {
  path: string;
  dataUrl: string;
}

function readCache(): Cached | null {
  try {
    const row = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null") as Partial<Cached> | null;
    return typeof row?.path === "string" && row.dataUrl?.startsWith("data:image/")
      ? { path: row.path, dataUrl: row.dataUrl }
      : null;
  } catch {
    return null;
  }
}

function writeCache(next: Cached): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(next));
  } catch {
    // A full browser only means the photo is downloaded again next time.
  }
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("That picture could not be read."));
    reader.readAsDataURL(blob);
  });
}

async function currentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Sign in again to see your photo.");
  const path: unknown = data.user.user_metadata?.["photo_path"];
  return {
    id: data.user.id,
    email: data.user.email ?? "",
    path: typeof path === "string" && path ? path : null,
  };
}

async function upload(user: { id: string; path: string | null }, image: Blob): Promise<string> {
  const ext = { "image/png": "png", "image/jpeg": "jpg" }[image.type] ?? "webp";
  const path = `${user.id}/profile-${Date.now()}.${ext}`;
  const files = supabase.storage.from(BUCKET);
  const up = await files.upload(path, image, {
    contentType: image.type,
    cacheControl: "31536000",
  });
  if (up.error) fail("Could not upload your photo", up.error);
  const { error } = await supabase.auth.updateUser({ data: { photo_path: path } });
  if (error) {
    await files.remove([path]);
    fail("Could not save your photo", error);
  }
  if (user.path) await files.remove([user.path]);
  const dataUrl = await toDataUrl(image);
  writeCache({ path, dataUrl });
  localStorage.removeItem(ACCOUNT_PHOTO_KEY);
  return dataUrl;
}

/** The account's photo as a data URL, or null when it has none. */
export async function loadAccountPhoto(): Promise<string | null> {
  const user = await currentUser();
  if (user.path) {
    const cached = readCache();
    if (cached?.path === user.path) return cached.dataUrl;
    const { data, error } = await supabase.storage.from(BUCKET).download(user.path);
    if (error || !data) fail("Could not load your photo", error);
    const dataUrl = await toDataUrl(data);
    writeCache({ path: user.path, dataUrl });
    return dataUrl;
  }
  // A photo chosen before photos were synced moves to the account this browser knows.
  const old = readAccountPhoto();
  if (!old || !user.email || readAccountPrefs().email !== user.email) return null;
  const blob = await (await fetch(old)).blob();
  return upload(user, await squareImage(new File([blob], "photo", { type: blob.type })));
}

export async function saveAccountPhoto(file: File): Promise<string> {
  return upload(await currentUser(), await squareImage(file));
}

export async function removeAccountPhoto(): Promise<void> {
  const user = await currentUser();
  if (!user.path) return;
  const { error } = await supabase.storage.from(BUCKET).remove([user.path]);
  if (error) fail("Could not remove your photo", error);
  await supabase.auth.updateUser({ data: { photo_path: null } });
}
