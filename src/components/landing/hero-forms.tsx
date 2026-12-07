"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, X } from "lucide-react";
import { appConfig, getDisplayHost, getShortUrlDisplay } from "@/lib/env";
import { Button } from "@/components/ui/button";
import { TurnstileWidget } from "@/components/ui/turnstile-widget";

export function HeroForms() {
  const router = useRouter();
  const displayHost = getDisplayHost();

  // Form 1: Guest shortener
  const [longUrl, setLongUrl] = React.useState("");
  const [turnstileToken, setTurnstileToken] = React.useState("");
  const [shortening, setShortening] = React.useState(false);
  const [shortResult, setShortResult] = React.useState<string | null>(null);
  const [shortError, setShortError] = React.useState("");
  const [copied, setCopied] = React.useState(false);

  // Form 2: Claim username
  const [username, setUsername] = React.useState("");
  const [slugStatus, setSlugStatus] = React.useState<{
    checking: boolean;
    available?: boolean;
    reason?: string;
  }>({ checking: false });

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

  const handleShorten = async (e: React.FormEvent) => {
    e.preventDefault();
    setShortError("");
    setShortResult(null);

    if (appConfig.turnstileSiteKey && !turnstileToken) {
      setShortError("Selesaikan verifikasi keamanan terlebih dahulu.");
      return;
    }

    setShortening(true);
    try {
      const res = await fetch("/api/short", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUrl: longUrl.trim(),
          turnstileToken: turnstileToken || undefined,
        }),
      });
      const data = (await res.json()) as {
        link?: { slug: string };
        error?: string;
      };
      if (!res.ok || !data.link) {
        setShortError(data.error || "Gagal memendekkan URL.");
        return;
      }
      setShortResult(data.link.slug);
      setLongUrl("");
    } catch {
      setShortError("Terjadi kesalahan. Coba lagi.");
    } finally {
      setShortening(false);
    }
  };

  const handleCopyShort = async () => {
    if (!shortResult) return;
    await navigator.clipboard.writeText(`${window.location.origin}/${shortResult}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClaimUsername = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = username.trim().toLowerCase();
    if (!clean) {
      router.push("/register");
      return;
    }
    router.push(`/register?username=${encodeURIComponent(clean)}`);
  };

  return (
    <div className="mt-8 flex max-w-[540px] flex-col gap-3.5">
      {/* Kartu 1: Pendekkan URL */}
      <form
        onSubmit={handleShorten}
        className="flex flex-col gap-2 rounded-card border border-line bg-card p-2 sm:flex-row sm:items-center"
      >
        <label htmlFor="landing-long-url" className="sr-only">
          Tempel URL panjang
        </label>
        <input
          id="landing-long-url"
          type="url"
          placeholder="Tempel URL panjang di sini"
          value={longUrl}
          onChange={(e) => setLongUrl(e.target.value)}
          required
          className="min-h-[48px] flex-1 bg-transparent px-3.5 text-[16px] text-ink placeholder:text-muted/80 focus:outline-none"
        />
        <Button type="submit" variant="lime" size="lg" isLoading={shortening}>
          Pendekkan
        </Button>
      </form>

      <TurnstileWidget
        onVerify={(token) => setTurnstileToken(token)}
        onExpire={() => setTurnstileToken("")}
      />

      {shortError ? (
        <p
          className="rounded-btn bg-danger-bg px-3.5 py-2 text-[13px] font-semibold text-danger"
          role="alert"
        >
          {shortError}
        </p>
      ) : null}

      {shortResult ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-btn-lg bg-lime-soft py-2 pl-4 pr-2">
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-semibold text-text-2">Hasil:</span>
            <span className="text-[15px] font-extrabold text-ink">
              {getShortUrlDisplay(shortResult)}
            </span>
          </div>
          <Button type="button" variant="ink" onClick={handleCopyShort}>
            {copied ? (
              <Check size={15} strokeWidth={2.2} aria-hidden="true" />
            ) : (
              <Copy size={15} strokeWidth={2} aria-hidden="true" />
            )}
            {copied ? "Tersalin" : "Salin"}
          </Button>
        </div>
      ) : null}

      {/* Kartu 2: Klaim username */}
      <div>
        <form
          onSubmit={handleClaimUsername}
          className="flex flex-col gap-2 rounded-card border border-line bg-card p-2 sm:flex-row sm:items-center"
        >
          <div className="flex min-h-[48px] flex-1 items-center px-3.5">
            <label
              htmlFor="landing-username"
              className="select-none text-[15px] font-bold text-muted"
            >
              {displayHost}/
            </label>
            <input
              id="landing-username"
              type="text"
              placeholder="namamu"
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
              className="min-h-[48px] w-full bg-transparent pl-1 text-[16px] text-ink placeholder:text-muted/80 focus:outline-none"
            />
          </div>
          <Button type="submit" variant="ink" size="lg">
            Klaim username
          </Button>
        </form>

        {slugStatus.checking ? (
          <p className="mt-1.5 pl-2 text-[13px] font-semibold text-muted">
            Memeriksa ketersediaan...
          </p>
        ) : slugStatus.available === true ? (
          <p className="mt-1.5 inline-flex items-center gap-1.5 pl-2 text-[13px] font-bold text-success">
            <Check size={14} strokeWidth={2.5} aria-hidden="true" />
            Username tersedia
          </p>
        ) : slugStatus.available === false ? (
          <p className="mt-1.5 inline-flex items-center gap-1.5 pl-2 text-[13px] font-bold text-danger">
            <X size={14} strokeWidth={2.5} aria-hidden="true" />
            {slugStatus.reason || "Username sudah dipakai"}
          </p>
        ) : null}
      </div>
    </div>
  );
}
