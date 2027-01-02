/** Encrypts Plaid access tokens before they are stored. Server-only. */

function bytesFrom(base64: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

function toBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

async function tokenKey(): Promise<CryptoKey> {
  let raw: Uint8Array<ArrayBuffer>;
  try {
    raw = bytesFrom(process.env["PLAID_TOKEN_KEY"]?.trim() ?? "");
  } catch {
    raw = new Uint8Array();
  }
  if (raw.length !== 32) {
    throw new Error("PLAID_TOKEN_KEY must be 32 random bytes in base64 (openssl rand -base64 32).");
  }
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

// Ties each token to its owner and Item, so a copied row cannot be used by anyone else.
function boundTo(userId: string, itemId: string): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(`${userId}:${itemId}`);
}

export async function encryptToken(token: string, userId: string, itemId: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: boundTo(userId, itemId) },
    await tokenKey(),
    new TextEncoder().encode(token),
  );
  return `v1.${toBase64(iv)}.${toBase64(new Uint8Array(sealed))}`;
}

export async function decryptToken(
  stored: string,
  userId: string,
  itemId: string,
): Promise<string> {
  const key = await tokenKey();
  const [version, iv, sealed] = stored.split(".");
  try {
    if (version !== "v1" || !iv || !sealed) throw new Error("Unknown format");
    const opened = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytesFrom(iv), additionalData: boundTo(userId, itemId) },
      key,
      bytesFrom(sealed),
    );
    return new TextDecoder().decode(opened);
  } catch {
    throw new Error(
      "Could not read this bank's saved connection. Check that PLAID_TOKEN_KEY has not changed.",
    );
  }
}
