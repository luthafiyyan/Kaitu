"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { updatePassword } from "firebase/auth";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { getFirebaseAuth, getFirebaseStorage } from "@/lib/firebase/client";
import { getDisplayHost } from "@/lib/env";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import type { SocialLinks } from "@/db/schema";

interface SettingsFormProps {
  user: {
    id: string;
    email: string;
    name: string;
    username: string;
    bio: string;
    avatarUrl: string | null;
    plan: string;
    hideBranding: boolean;
    socialLinks: SocialLinks;
  };
}

export function SettingsForm({ user }: SettingsFormProps) {
  const router = useRouter();
  const [name, setName] = React.useState(user.name);
  const [username, setUsername] = React.useState(user.username);
  const [bio, setBio] = React.useState(user.bio);
  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(user.avatarUrl);
  const [instagram, setInstagram] = React.useState(user.socialLinks.instagram || "");
  const [video, setVideo] = React.useState(user.socialLinks.video || "");
  const [socialEmail, setSocialEmail] = React.useState(user.socialLinks.email || "");
  const [website, setWebsite] = React.useState(user.socialLinks.website || "");
  const [hideBranding, setHideBranding] = React.useState(user.hideBranding);

  const [saving, setSaving] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [msg, setMsg] = React.useState("");
  const [err, setErr] = React.useState("");

  const [newPassword, setNewPassword] = React.useState("");
  const [pwMsg, setPwMsg] = React.useState("");

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setErr("Ukuran foto maksimal 2MB.");
      return;
    }

    setUploading(true);
    setErr("");
    try {
      const ext = file.name.split(".").pop() || "png";
      const storageRef = ref(
        getFirebaseStorage(),
        `avatars/${user.id}/avatar-${Date.now()}.${ext}`
      );
      await uploadBytes(storageRef, file);
      const publicUrl = await getDownloadURL(storageRef);
      setAvatarUrl(publicUrl);
    } catch {
      setErr("Gagal mengunggah foto ke Firebase Storage.");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    setErr("");
    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          username,
          bio,
          avatarUrl,
          hideBranding,
          socialLinks: {
            instagram,
            video,
            email: socialEmail,
            website,
          },
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErr(data.error || "Gagal menyimpan perubahan.");
        return;
      }
      setMsg("Profil berhasil diperbarui.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg("");
    if (newPassword.length < 6) {
      setPwMsg("Password minimal 6 karakter.");
      return;
    }
    try {
      const auth = getFirebaseAuth();
      if (!auth.currentUser) {
        setPwMsg("Sesi login tidak ditemukan. Silakan masuk ulang.");
        return;
      }
      await updatePassword(auth.currentUser, newPassword);
      setNewPassword("");
      setPwMsg("Password berhasil diperbarui.");
    } catch {
      setPwMsg("Gagal memperbarui password. Coba masuk ulang lalu ulangi.");
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      "Yakin ingin menghapus akun? Semua halaman bio dan short link kamu akan terhapus permanen."
    );
    if (!confirmed) return;

    const res = await fetch("/api/me", { method: "DELETE" });
    if (res.ok) {
      router.push("/");
      router.refresh();
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[32px] font-extrabold tracking-[-0.03em] text-ink">
        Pengaturan
      </h1>

      <Card>
        <h2 className="text-[18px] font-extrabold text-ink">Profil & Halaman Bio</h2>

        <form onSubmit={handleSaveProfile} className="mt-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-4">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={name}
                className="h-20 w-20 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-lime text-[24px] font-extrabold text-ink">
                {(name || username).slice(0, 2).toUpperCase()}
              </div>
            )}
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-btn border border-input-border bg-card px-4 text-[14px] font-bold text-ink hover:bg-paper">
              <Upload size={16} strokeWidth={2} aria-hidden="true" />
              <span>{uploading ? "Mengunggah..." : "Unggah foto"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarUpload}
                className="sr-only"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Nama tampilan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="Username"
              prefixText={`${getDisplayHost()}/`}
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="bio-input" className="text-[13px] font-bold text-text-2">
              Bio singkat
            </label>
            <textarea
              id="bio-input"
              rows={3}
              maxLength={240}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Ceritakan singkat tentang dirimu atau usahamu"
              className="w-full rounded-btn border border-input-border bg-card p-3.5 text-[15px] text-ink focus:border-ink focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Instagram"
              placeholder="@raniputri"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
            />
            <Input
              label="YouTube / Video"
              placeholder="https://youtube.com/@..."
              value={video}
              onChange={(e) => setVideo(e.target.value)}
            />
            <Input
              label="Email kontak"
              placeholder="halo@tokorani.com"
              value={socialEmail}
              onChange={(e) => setSocialEmail(e.target.value)}
            />
            <Input
              label="Website"
              placeholder="https://tokorani.com"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between rounded-btn border border-line bg-paper px-4 py-3">
            <div>
              <p className="text-[14px] font-bold text-ink">
                Sembunyikan footer branding
              </p>
              <p className="text-[13px] text-muted">
                {user.plan === "free"
                  ? "Tersedia di paket Pro."
                  : "Hilangkan tulisan Dibuat dengan Kaitu di halaman bio."}
              </p>
            </div>
            <Switch
              checked={hideBranding}
              onCheckedChange={setHideBranding}
              disabled={user.plan === "free"}
              label="Sembunyikan footer branding"
            />
          </div>

          {err ? (
            <p
              className="rounded-btn bg-danger-bg px-3.5 py-2.5 text-[13px] font-semibold text-danger"
              role="alert"
            >
              {err}
            </p>
          ) : null}
          {msg ? (
            <p className="rounded-btn bg-success-bg px-3.5 py-2.5 text-[13px] font-bold text-success">
              {msg}
            </p>
          ) : null}

          <div>
            <Button type="submit" variant="lime" size="lg" isLoading={saving}>
              Simpan pengaturan
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <h2 className="text-[18px] font-extrabold text-ink">Keamanan Akun</h2>
        <form onSubmit={handlePasswordChange} className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[240px] flex-1">
            <Input
              label="Password baru"
              type="password"
              placeholder="Minimal 6 karakter"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <Button type="submit" variant="ink">
            Ganti password
          </Button>
        </form>
        {pwMsg ? (
          <p className="mt-2 text-[13px] font-semibold text-text-2">{pwMsg}</p>
        ) : null}
      </Card>

      <Card className="border-danger/30">
        <h2 className="text-[18px] font-extrabold text-danger">Hapus Akun</h2>
        <p className="mt-1 text-[14px] text-muted">
          Tindakan ini permanen dan akan menghapus semua link bio serta short URL milikmu.
        </p>
        <div className="mt-4">
          <Button type="button" variant="danger" onClick={handleDeleteAccount}>
            Hapus akun saya
          </Button>
        </div>
      </Card>
    </div>
  );
}
