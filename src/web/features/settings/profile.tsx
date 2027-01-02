import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { toast } from "sonner";
import { SettingsStack } from "@/features/settings/fields";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { initialsFrom, readAccountPrefs, writeAccountPrefs } from "@/lib/account/account-prefs";
import { loadAccountPhoto, saveAccountPhoto } from "@/lib/account/profile-photo";
import { PROFILE_NAME_MAX, PROFILE_PHONE_MAX } from "@/lib/core/profile";
import { loadAccountProfile, saveAccountProfile } from "@/lib/account/profile-store";

const PHOTO_MAX = 2 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const DEFAULT_AVATAR = "https://cdn.shadcnstudio.com/ss-assets/avatar/avatar-2.png";

export function ProfileSettings() {
  const fileRef = useRef<HTMLInputElement>(null);
  const prefs = readAccountPrefs();
  const [fullName, setFullName] = useState(prefs.fullName);
  const [email, setEmail] = useState(prefs.email);
  const [phone, setPhone] = useState(prefs.phone);
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void loadAccountProfile()
      .then((profile) => {
        if (cancelled) return;
        setFullName(profile.fullName);
        setEmail(profile.email);
        setPhone(profile.phone);
      })
      .catch((error: unknown) => {
        toast.error(error instanceof Error ? error.message : "Could not load your profile.");
      })
      // After the profile, which settles whose details this browser is holding.
      .then(() => loadAccountPhoto())
      .then((loaded) => {
        if (!cancelled) setPhoto((chosen) => chosen ?? loaded);
      })
      .catch((error: unknown) => {
        toast.error(error instanceof Error ? error.message : "Could not load your photo.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) {
      toast.error("Use a JPG, PNG or WEBP photo.");
      return;
    }
    if (file.size > PHOTO_MAX) {
      toast.error("That photo is larger than 2MB.");
      return;
    }
    setPhotoBusy(true);
    try {
      setPhoto(await saveAccountPhoto(file));
      toast.success("Photo saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save your photo.");
    } finally {
      setPhotoBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    try {
      const profile = await saveAccountProfile({ fullName, phone, onboardingDone: true });
      writeAccountPrefs({
        ...readAccountPrefs(),
        fullName: profile.fullName,
        email: profile.email,
        phone: profile.phone,
      });
      setFullName(profile.fullName);
      setEmail(profile.email);
      setPhone(profile.phone);
      toast.success("Profile saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save your profile.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Profile</h1>
        <p className="text-sm text-muted-foreground">
          Your details for this account, the same in every workspace.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Photo</CardTitle>
          <CardDescription>JPG, PNG or WEBP. Max 2MB.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-6">
          <Avatar className="size-20">
            <AvatarImage src={photo ?? DEFAULT_AVATAR} alt={fullName} />
            <AvatarFallback>{initialsFrom(fullName, email)}</AvatarFallback>
          </Avatar>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              void onPhoto(file);
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={photoBusy}
            onClick={() => fileRef.current?.click()}
          >
            <Camera />
            {photoBusy ? "Saving…" : "Change photo"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <CardHeader>
            <CardTitle>Personal information</CardTitle>
            <CardDescription>Your name and how to reach you.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-2">
            <div className="md:col-span-2">
              <SettingsStack label="Full name" htmlFor="settings-full-name">
                <Input
                  id="settings-full-name"
                  value={fullName}
                  placeholder="Full name"
                  maxLength={PROFILE_NAME_MAX}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </SettingsStack>
            </div>
            <div className="grid content-start gap-2">
              <SettingsStack label="Email" htmlFor="settings-email">
                <Input
                  id="settings-email"
                  value={email}
                  placeholder="Email"
                  readOnly
                  className="bg-muted"
                />
              </SettingsStack>
              <p className="text-sm text-muted-foreground">Used for sign-in.</p>
            </div>
            <div className="grid content-start gap-2">
              <SettingsStack label="Phone" htmlFor="settings-phone">
                <Input
                  id="settings-phone"
                  type="tel"
                  value={phone}
                  placeholder="Phone"
                  maxLength={PROFILE_PHONE_MAX}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </SettingsStack>
              <p className="text-sm text-muted-foreground">Optional.</p>
            </div>
          </CardContent>
          <CardFooter className="justify-end border-t pt-6">
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save changes"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
