import { Building2 } from "lucide-react";
import { useSyncExternalStore } from "react";
import { readWorkspacePhoto, subscribeWorkspacePhotos } from "@/lib/projects/workspace-photo";

/** Fills its box with the workspace's picture, or the usual icon when it has none. */
export function WorkspaceIcon({ workspaceId }: { workspaceId: string | null }) {
  const photo = useSyncExternalStore(
    subscribeWorkspacePhotos,
    () => readWorkspacePhoto(workspaceId),
    () => null,
  );
  if (photo) return <img src={photo} alt="" className="size-full object-cover" />;
  if (workspaceId) return <Building2 className="size-1/2 shrink-0" />;
  return (
    <img src="/satellite_logo_0.0.4.png" alt="" className="size-full scale-[1.75] object-cover" />
  );
}
