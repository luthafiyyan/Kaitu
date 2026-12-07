"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { getDisplayHost } from "@/lib/env";
import { Logo } from "@/components/ui/logo";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function OnboardingPage() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [slugStatus, setSlugStatus] = React.useState<{
    checking: boolean;
    available?: boolean;
    reason?: string;
  }>({ checking: false });
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const displayHost = getDisplayHost();

  React.useEffect(() => {
    const clean = username.trim().toLowerCase();
    if (clean.length < 3) {
      setSlugStatus({ checking: false });
      return;
    }

    const timer = setTimeout(async () => {
      setSlugStatus({ checking: true });
      try {
        const res = await fetch(`/api/short/check?slug=${encodeURIComponent(clean)}`);
        const data = (await res.json()) as { available: boolean; reason?: string };
        setSlugStatus({
          checking: false,
          available: data.available,
          reason: data.reason,
        });
      } catch {
        setSlugStatus({ checking: false });
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [username]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (slugStatus.available === false) {
      setError(slugStatus.reason || "Username tidak tersedia.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim().toLowerCase(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan profil.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 py-12">
      <div className="mb-8">
        <Logo />
      </div>

      <Card className="w-full max-w-[440px]">
        <h1 className="text-[28px] font-extrabold tracking-[-0.03em] text-ink">
          Klaim username kamu
        </h1>
        <p className="mt-1.5 text-[15px] text-muted">
          Pilih alamat unik untuk halaman bio publikmu.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <Input
            label="Nama tampilan"
            type="text"
            placeholder="Rani Putri"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <div>
            <Input
              label="Username"
              type="text"
              prefixText={`${displayHost}/`}
              placeholder="raniputri"
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
              required
            />
            {slugStatus.checking ? (
              <p className="mt-1.5 text-[13px] font-semibold text-muted">
                Memeriksa ketersediaan...
              </p>
            ) : slugStatus.available === true ? (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-bold text-success">
                <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                Username tersedia
              </p>
            ) : slugStatus.available === false ? (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-bold text-danger">
                <X size={14} strokeWidth={2.5} aria-hidden="true" />
                {slugStatus.reason || "Username sudah dipakai"}
              </p>
            ) : null}
          </div>

          {error ? (
            <p
              className="rounded-btn bg-danger-bg px-3.5 py-2.5 text-[13px] font-semibold text-danger"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <Button type="submit" variant="lime" size="lg" isLoading={loading} className="mt-1 w-full">
            Lanjut ke Dashboard
          </Button>
        </form>
      </Card>
    </main>
  );
}
