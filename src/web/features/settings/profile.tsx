import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { toast } from "sonner";
import { SettingsField, SettingsHeading } from "@/features/settings/fields";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  RISK_PROFILES,
  initialsFrom,
  readAccountPhoto,
  readAccountPrefs,
  writeAccountPhoto,
  writeAccountPrefs,
} from "@/lib/account/account-prefs";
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
  const [riskProfile, setRiskProfile] = useState(prefs.riskProfile);
  const [photo, setPhoto] = useState<string | null>(() => readAccountPhoto());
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
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("That picture could not be read."));
      reader.readAsDataURL(file);
    });
    writeAccountPhoto(dataUrl);
    setPhoto(dataUrl);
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
        riskProfile,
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
      <SettingsHeading
        title="Profile"
        lead="Manage your personal details and investing preferences"
      />
      <SettingsField label="Photo" description="JPG, PNG or WEBP. Max 2MB.">
        <div className="flex items-center justify-end gap-4">
          <Avatar className="size-16">
            <AvatarImage src={photo ?? DEFAULT_AVATAR} alt={fullName} />
            <AvatarFallback>{initialsFrom(fullName, email)}</AvatarFallback>
          </Avatar>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => void onPhoto(e.target.files?.[0])}
          />
          <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
            <Camera />
            Change photo
          </Button>
        </div>
      </SettingsField>
      <Separator />
      <SettingsField label="Full name" htmlFor="settings-full-name">
        <Input
          id="settings-full-name"
          value={fullName}
          placeholder="Full name"
          maxLength={PROFILE_NAME_MAX}
          onChange={(e) => setFullName(e.target.value)}
        />
      </SettingsField>
      <SettingsField
        label="Email"
        description="Used for sign-in and account notifications"
        htmlFor="settings-email"
      >
        <Input id="settings-email" value={email} placeholder="Email" readOnly />
      </SettingsField>
      <SettingsField label="Phone" description="Optional" htmlFor="settings-phone">
        <Input
          id="settings-phone"
          type="tel"
          value={phone}
          placeholder="Phone"
          maxLength={PROFILE_PHONE_MAX}
          onChange={(e) => setPhone(e.target.value)}
        />
      </SettingsField>
      <Separator />
      <SettingsField
        label="Investor risk profile"
        description="Used to personalize investment suggestions across the app"
        htmlFor="settings-risk"
      >
        <Select value={riskProfile} onValueChange={setRiskProfile}>
          <SelectTrigger id="settings-risk">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RISK_PROFILES.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SettingsField>
      <div className="flex justify-end">
        <Button type="button" onClick={() => void save()} disabled={busy}>
          {busy ? "Saving…" : "Save Changes"}
        </Button>
      </div>
    </div>
  );
}
