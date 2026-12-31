import type { PersonInput } from "@/lib/core/types";

export function emptyPerson(name = ""): PersonInput {
  return { name, handle: "", city: "", lane: "social", status: "prospect", tags: [] };
}
