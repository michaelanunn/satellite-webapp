/** Combines edits made on two devices since they last agreed. No DOM or React here. */

type Plain = Record<string, unknown>;

function isPlain(value: unknown): value is Plain {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** JSON with sorted keys, because the database does not keep key order. */
export function stableJson(value: unknown): string {
  return (
    JSON.stringify(value, (_key, inner: unknown) =>
      isPlain(inner)
        ? Object.fromEntries(Object.entries(inner).sort(([a], [b]) => (a < b ? -1 : 1)))
        : inner,
    ) ?? "undefined"
  );
}

function keyed(list: unknown[]): Map<string, unknown> {
  return new Map(
    list.map((item) => [
      isPlain(item) && typeof item["id"] === "string" ? item["id"] : stableJson(item),
      item,
    ]),
  );
}

/**
 * `base` is what both sides last agreed on, and undefined means missing or deleted.
 * An edit beats a deletion. When both sides changed the same field, `local` wins.
 */
export function mergeEdits(base: unknown, local: unknown, remote: unknown): unknown {
  const ours = stableJson(local);
  const theirs = stableJson(remote);
  if (ours === theirs) return local;
  const before = stableJson(base);
  if (ours === before) return remote;
  if (theirs === before) return local;
  if (local === undefined) return remote;
  if (remote === undefined) return local;

  if (Array.isArray(local) && Array.isArray(remote)) {
    const old = keyed(Array.isArray(base) ? base : []);
    const mine = keyed(local);
    const other = keyed(remote);
    return [...new Set([...mine.keys(), ...other.keys()])].flatMap((key) => {
      const item = mergeEdits(old.get(key), mine.get(key), other.get(key));
      return item === undefined ? [] : [item];
    });
  }
  if (isPlain(local) && isPlain(remote)) {
    const old = isPlain(base) ? base : {};
    return Object.fromEntries(
      [...new Set([...Object.keys(local), ...Object.keys(remote)])].flatMap((key) => {
        const value = mergeEdits(old[key], local[key], remote[key]);
        return value === undefined ? [] : [[key, value]];
      }),
    );
  }
  return local;
}
