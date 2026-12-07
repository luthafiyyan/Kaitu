"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { Logo } from "@/components/ui/logo";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

function ReportFormContent() {
  const searchParams = useSearchParams();
  const [slug, setSlug] = React.useState(searchParams.get("slug") || "");
  const [linkType, setLinkType] = React.useState<"short_link" | "page">(
    searchParams.get("type") === "page" ? "page" : "short_link"
  );
  const [reason, setReason] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, linkType, reason }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal mengirim laporan.");
        return;
      }
      setSent(true);
      setReason("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-[480px]">
      <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-ink">
        Laporkan link berbahaya
      </h1>
      <p className="mt-1.5 text-[15px] text-muted">
        Bantu kami menjaga keamanan pengguna dari phishing, spam, atau konten berbahaya.
      </p>

      {sent ? (
        <div className="mt-6 rounded-btn bg-success-bg p-4 text-[14px] font-bold text-success">
          Terima kasih. Laporan kamu sudah kami terima dan akan segera ditinjau.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="report-type" className="text-[13px] font-bold text-text-2">
              Jenis link
            </label>
            <select
              id="report-type"
              value={linkType}
              onChange={(e) =>
                setLinkType(e.target.value === "page" ? "page" : "short_link")
              }
              className="min-h-[48px] rounded-btn border border-input-border bg-card px-3.5 text-[15px] text-ink focus:border-ink focus:outline-none"
            >
              <option value="short_link">Short URL</option>
              <option value="page">Halaman Bio</option>
            </select>
          </div>

          <Input
            label="Slug atau URL yang dilaporkan"
            placeholder="Contoh: promo-palsu atau https://kaitu.id/..."
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            required
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="report-reason" className="text-[13px] font-bold text-text-2">
              Alasan laporan
            </label>
            <textarea
              id="report-reason"
              rows={4}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Jelaskan indikasi phishing, penipuan, atau malware..."
              required
              className="w-full rounded-btn border border-input-border bg-card p-3.5 text-[15px] text-ink focus:border-ink focus:outline-none"
            />
          </div>

          {error ? (
            <p
              className="rounded-btn bg-danger-bg px-3.5 py-2.5 text-[13px] font-semibold text-danger"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <Button type="submit" variant="ink" size="lg" isLoading={loading}>
            Kirim laporan
          </Button>
        </form>
      )}
    </Card>
  );
}

export default function ReportPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 py-12">
      <div className="mb-8">
        <Logo />
      </div>
      <React.Suspense fallback={<div className="text-muted">Memuat...</div>}>
        <ReportFormContent />
      </React.Suspense>
    </main>
  );
}
