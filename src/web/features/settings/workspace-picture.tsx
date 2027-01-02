import { Camera } from "lucide-react";
import { useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { WorkspaceIcon } from "@/components/shared/workspace-icon";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { dataWorkspaceId, subscribeActiveSpace } from "@/lib/projects/space-local";
import {
  readWorkspacePhoto,
  subscribeWorkspacePhotos,
  writeWorkspacePhoto,
} from "@/lib/projects/workspace-photo";
import { squareImage } from "@/lib/shared/image";

const PHOTO_MAX = 2 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("That picture could not be read."));
    reader.readAsDataURL(blob);
  });
}

export function WorkspacePicture() {
  const workspaceId = useSyncExternalStore(
    subscribeActiveSpace,
    () => dataWorkspaceId(),
    () => null,
  );
  const hasPhoto = useSyncExternalStore(
    subscribeWorkspacePhotos,
    () => readWorkspacePhoto(workspaceId) !== null,
    () => false,
  );
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const save = async (file: File | undefined) => {
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) {
      toast.error("Use a JPG, PNG or WEBP picture.");
      return;
    }
    if (file.size > PHOTO_MAX) {
      toast.error("That picture is larger than 2MB.");
      return;
    }
    setBusy(true);
    try {
      writeWorkspacePhoto(workspaceId, await toDataUrl(await squareImage(file, 256)));
      toast.success("Workspace picture saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save that picture.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Workspace picture</CardTitle>
        <CardDescription>
          Shown at the top left of the sidebar. JPG, PNG or WEBP. Max 2MB.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-6">
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border">
          <WorkspaceIcon workspaceId={workspaceId} />
        </div>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Workspace picture file"
          tabIndex={-1}
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Cleared so that choosing the same file again still counts as a change.
            event.target.value = "";
            void save(file);
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          <Camera />
          {busy ? "Saving…" : hasPhoto ? "Change picture" : "Add picture"}
        </Button>
        {hasPhoto && (
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={() => writeWorkspacePhoto(workspaceId, null)}
          >
            Remove
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
