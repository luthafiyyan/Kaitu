"use client";

import * as React from "react";
import QRCode from "qrcode";
import { Check, X, Copy, QrCode, Trash2, Edit2, Power } from "lucide-react";
import { getDisplayHost, getShortUrlDisplay } from "@/lib/env";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface ShortLinkItem {
  id: string;
  slug: string;
  targetUrl: string;
  hasPassword: boolean;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
  clickCount: number;
}

function formatDateId(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "-";
  }
}

export function ShortUrlManager({ initialLinks }: { initialLinks: ShortLinkItem[] }) {
  const [links, setLinks] = React.useState<ShortLinkItem[]>(initialLinks);
  const [targetUrl, setTargetUrl] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [expiresAt, setExpiresAt] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [slugStatus, setSlugStatus] = React.useState<{
    checking: boolean;
    available?: boolean;
    reason?: string;
  }>({ checking: false });
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");
  const [createdSlug, setCreatedSlug] = React.useState<string | null>(
    initialLinks[0]?.slug || null
  );
  const [copied, setCopied] = React.useState(false);

  const [qrSlug, setQrSlug] = React.useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = React.useState<string>("");

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editUrl, setEditUrl] = React.useState("");

  const displayHost = getDisplayHost();

  React.useEffect(() => {
    const clean = slug.trim().toLowerCase();
    if (!clean) {
      setSlugStatus({ checking: false });
      return;
    }
    if (clean.length < 3) {
      setSlugStatus({ checking: false, available: false, reason: "Minimal 3 karakter" });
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
  }, [slug]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (slug.trim() && slugStatus.available === false) {
      setError(slugStatus.reason || "Slug sudah dipakai.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/short", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUrl: targetUrl.trim(),
          slug: slug.trim() || undefined,
          password: password.trim() || undefined,
          expiresAt: expiresAt || undefined,
        }),
      });
      const data = (await res.json()) as { link?: ShortLinkItem; error?: string };
      if (!res.ok || !data.link) {
        setError(data.error || "Gagal membuat link pendek.");
        return;
      }
      setLinks((prev) => [data.link!, ...prev]);
      setCreatedSlug(data.link.slug);
      setTargetUrl("");
      setSlug("");
      setPassword("");
      setExpiresAt("");
    } catch {
      setError("Terjadi kesalahan saat membuat link.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async (s: string) => {
    await navigator.clipboard.writeText(`${window.location.origin}/${s}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenQr = async (s: string) => {
    const fullUrl = `${window.location.origin}/${s}`;
    const url = await QRCode.toDataURL(fullUrl, {
      width: 320,
      margin: 2,
      color: { dark: "#14161A", light: "#FFFFFF" },
    });
    setQrDataUrl(url);
    setQrSlug(s);
  };

  const handleToggleActive = async (item: ShortLinkItem) => {
    const next = !item.isActive;
    setLinks((prev) =>
      prev.map((l) => (l.id === item.id ? { ...l, isActive: next } : l))
    );
    const res = await fetch(`/api/short/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: next }),
    });
    if (!res.ok) {
      setLinks((prev) =>
        prev.map((l) => (l.id === item.id ? { ...l, isActive: !next } : l))
      );
    }
  };

  const handleSaveEdit = async (id: string) => {
    const res = await fetch(`/api/short/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetUrl: editUrl }),
    });
    const data = (await res.json()) as { link?: ShortLinkItem; error?: string };
    if (!res.ok || !data.link) {
      setError(data.error || "Gagal memperbarui URL tujuan.");
      return;
    }
    setLinks((prev) =>
      prev.map((l) => (l.id === id ? { ...l, targetUrl: data.link!.targetUrl } : l))
    );
    setEditingId(null);
  };

  const handleDelete = async (id: string) => {
    const backup = links;
    setLinks((prev) => prev.filter((l) => l.id !== id));
    const res = await fetch(`/api/short/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setLinks(backup);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[32px] font-extrabold tracking-[-0.03em] text-ink">
        Short URL
      </h1>

      {/* Kartu form */}
      <Card>
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <Input
            label="URL tujuan"
            type="url"
            placeholder="https://tokorani.com/katalog-desember-2026?utm_source=ig"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            className="min-h-[52px]"
            required
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <Input
                label="Slug (opsional)"
                prefixText={`${displayHost}/`}
                placeholder="promo-desember"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
              />
              {slugStatus.checking ? (
                <p className="mt-1.5 text-[13px] font-semibold text-muted">
                  Memeriksa slug...
                </p>
              ) : slugStatus.available === true ? (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-bold text-success">
                  <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                  Slug tersedia
                </p>
              ) : slugStatus.available === false ? (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-bold text-danger">
                  <X size={14} strokeWidth={2.5} aria-hidden="true" />
                  {slugStatus.reason || "Slug sudah dipakai"}
                </p>
              ) : null}
            </div>

            <Input
              label="Kedaluwarsa (opsional)"
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />

            <Input
              label="Password (opsional)"
              type="password"
              placeholder="Tanpa password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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

          <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
            {createdSlug ? (
              <div className="flex flex-wrap items-center gap-2 rounded-btn-lg bg-lime-soft py-1.5 pl-4 pr-1.5">
                <span className="text-[13px] font-semibold text-text-2">Hasil:</span>
                <span className="text-[16px] font-extrabold text-ink">
                  {getShortUrlDisplay(createdSlug)}
                </span>
                <Button
                  type="button"
                  variant="ink"
                  onClick={() => handleCopy(createdSlug)}
                >
                  <Copy size={15} strokeWidth={2} aria-hidden="true" />
                  {copied ? "Tersalin" : "Salin"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleOpenQr(createdSlug)}
                  className="border-ink"
                >
                  <QrCode size={15} strokeWidth={2} aria-hidden="true" />
                  QR code
                </Button>
              </div>
            ) : (
              <div />
            )}

            <Button
              type="submit"
              variant="lime"
              size="lg"
              isLoading={submitting}
              className="px-7"
            >
              Buat link pendek
            </Button>
          </div>
        </form>
      </Card>

      {/* Tabel Short URL */}
      <Card className="overflow-x-auto p-0 sm:p-0">
        <div className="min-w-[760px]">
          <div className="grid grid-cols-[2.1fr_2.8fr_0.8fr_1.1fr_1.1fr_1.2fr] gap-4 border-b border-line-soft px-6 py-4 text-[13px] font-bold uppercase tracking-[0.04em] text-muted">
            <span>Link pendek</span>
            <span>Tujuan</span>
            <span>Klik</span>
            <span>Dibuat</span>
            <span>Status</span>
            <span className="text-right">Aksi</span>
          </div>

          {links.length === 0 ? (
            <div className="px-6 py-10 text-center text-[15px] text-muted">
              Belum ada short link. Buat link pertamamu di atas.
            </div>
          ) : (
            links.map((item) => {
              const isExpired =
                Boolean(item.expiresAt) &&
                new Date(item.expiresAt!).getTime() < Date.now();
              const dimmed = isExpired || !item.isActive;

              return (
                <div
                  key={item.id}
                  className={`grid min-h-[64px] grid-cols-[2.1fr_2.8fr_0.8fr_1.1fr_1.1fr_1.2fr] items-center gap-4 border-b border-line-soft px-6 py-3 last:border-b-0 ${
                    dimmed ? "opacity-60" : ""
                  }`}
                >
                  <span className="truncate text-[15px] font-extrabold text-ink">
                    {getShortUrlDisplay(item.slug)}
                  </span>

                  {editingId === item.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        value={editUrl}
                        onChange={(e) => setEditUrl(e.target.value)}
                        aria-label="Edit URL tujuan"
                        className="min-h-[44px] w-full rounded-btn border border-ink px-2.5 text-[14px]"
                      />
                      <Button
                        type="button"
                        variant="ink"
                        onClick={() => handleSaveEdit(item.id)}
                      >
                        Simpan
                      </Button>
                    </div>
                  ) : (
                    <span className="truncate text-[14px] text-muted">
                      {item.targetUrl}
                    </span>
                  )}

                  <span className="text-[14px] font-bold text-ink">
                    {item.clickCount.toLocaleString("id-ID")}
                  </span>

                  <span className="text-[14px] text-muted">
                    {formatDateId(item.createdAt)}
                  </span>

                  <div>
                    {isExpired ? (
                      <Badge variant="expired">Kedaluwarsa</Badge>
                    ) : !item.isActive ? (
                      <Badge variant="expired">Nonaktif</Badge>
                    ) : item.hasPassword ? (
                      <Badge variant="password">Password</Badge>
                    ) : (
                      <Badge variant="active">Aktif</Badge>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenQr(item.slug)}
                      aria-label={`QR code ${item.slug}`}
                      className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-btn text-text-2 hover:bg-paper"
                    >
                      <QrCode size={17} strokeWidth={2} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(item.id);
                        setEditUrl(item.targetUrl);
                      }}
                      aria-label={`Edit ${item.slug}`}
                      className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-btn text-text-2 hover:bg-paper"
                    >
                      <Edit2 size={17} strokeWidth={2} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(item)}
                      aria-label={
                        item.isActive ? `Nonaktifkan ${item.slug}` : `Aktifkan ${item.slug}`
                      }
                      className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-btn text-text-2 hover:bg-paper"
                    >
                      <Power size={17} strokeWidth={2} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label={`Hapus ${item.slug}`}
                      className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-btn text-muted hover:bg-danger-bg hover:text-danger"
                    >
                      <Trash2 size={17} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Card>

      {/* Modal QR Code */}
      {qrSlug ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="QR Code Short URL"
        >
          <Card className="flex w-full max-w-[360px] flex-col items-center text-center">
            <h2 className="text-[20px] font-extrabold text-ink">QR Code</h2>
            <p className="mt-1 text-[14px] font-semibold text-muted">
              {getShortUrlDisplay(qrSlug)}
            </p>
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR Code untuk ${qrSlug}`}
                className="my-5 h-56 w-56 rounded-card border border-line p-2"
              />
            ) : null}
            <div className="flex w-full gap-2.5">
              <a
                href={qrDataUrl}
                download={`kaitu-${qrSlug}.png`}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-btn bg-lime px-4 text-[14px] font-extrabold text-ink"
              >
                Unduh PNG
              </a>
              <Button
                type="button"
                variant="outline"
                onClick={() => setQrSlug(null)}
                className="flex-1"
              >
                Tutup
              </Button>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
