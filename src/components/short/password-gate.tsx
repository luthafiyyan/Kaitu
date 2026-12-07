"use client";

import * as React from "react";
import { Lock } from "lucide-react";
import { getShortUrlDisplay } from "@/lib/env";
import { Logo } from "@/components/ui/logo";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function PasswordGate({ slug }: { slug: string }) {
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/short/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, password }),
      });
      const data = (await res.json()) as { targetUrl?: string; error?: string };
      if (!res.ok || !data.targetUrl) {
        setError(data.error || "Password salah.");
        return;
      }
      window.location.href = data.targetUrl;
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

      <Card className="w-full max-w-[420px]">
        <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-password-bg text-password">
          <Lock size={20} strokeWidth={2} aria-hidden="true" />
        </div>
        <h1 className="text-[24px] font-extrabold tracking-[-0.02em] text-ink">
          Link dilindungi password
        </h1>
        <p className="mt-1.5 text-[15px] text-muted">
          Masukkan password untuk membuka{" "}
          <span className="font-bold text-ink">{getShortUrlDisplay(slug)}</span>.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <Input
            label="Password"
            type="password"
            placeholder="Masukkan password link"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error ? (
            <p
              className="rounded-btn bg-danger-bg px-3.5 py-2.5 text-[13px] font-semibold text-danger"
              role="alert"
            >
              {error}
            </p>
          ) : null}
          <Button type="submit" variant="lime" size="lg" isLoading={loading} className="w-full">
            Buka link
          </Button>
        </form>
      </Card>
    </main>
  );
}
