"use client";

import * as React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PhonePreview, type PreviewLinkItem } from "@/components/bio/phone-preview";
import type { SocialLinks, ThemeConfig } from "@/db/schema";

interface ThemePreset {
  id: string;
  name: string;
  config: ThemeConfig;
}

interface AppearanceEditorProps {
  themes: ThemePreset[];
  initialThemeId: string | null;
  initialCustomCss: Partial<ThemeConfig>;
  user: {
    name: string;
    username: string;
    bio: string;
    avatarUrl: string | null;
    socialLinks: SocialLinks;
    hideBranding: boolean;
  };
  links: PreviewLinkItem[];
}

const RADIUS_OPTIONS = [
  { label: "Kotak (12px)", value: "12px" },
  { label: "Bulat Sedang (16px)", value: "16px" },
  { label: "Pil (999px)", value: "999px" },
];

export function AppearanceEditor({
  themes,
  initialThemeId,
  initialCustomCss,
  user,
  links,
}: AppearanceEditorProps) {
  const [selectedThemeId, setSelectedThemeId] = React.useState<string | null>(
    initialThemeId || themes[0]?.id || null
  );
  const [customCss, setCustomCss] = React.useState<Partial<ThemeConfig>>(
    initialCustomCss || {}
  );
  const [saving, setSaving] = React.useState(false);
  const [savedMsg, setSavedMsg] = React.useState("");

  const activePreset =
    themes.find((t) => t.id === selectedThemeId)?.config || themes[0]?.config;

  const mergedTheme: Partial<ThemeConfig> = {
    ...activePreset,
    ...customCss,
  };

  const handleSelectTheme = (preset: ThemePreset) => {
    setSelectedThemeId(preset.id);
    setCustomCss({});
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedMsg("");
    try {
      const res = await fetch("/api/page", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          themeId: selectedThemeId,
          customCss,
        }),
      });
      if (res.ok) {
        setSavedMsg("Tampilan berhasil disimpan.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
      <div className="flex min-w-0 flex-1 flex-col gap-6">
        <h1 className="text-[32px] font-extrabold tracking-[-0.03em] text-ink">
          Tampilan
        </h1>

        <Card className="flex flex-col gap-4">
          <h2 className="text-[18px] font-extrabold text-ink">Pilih Tema</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {themes.map((t) => {
              const active = t.id === selectedThemeId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTheme(t)}
                  className={`flex min-h-[68px] items-center justify-between rounded-card border-2 p-4 text-left transition-colors ${
                    active ? "border-ink bg-paper" : "border-line bg-card hover:bg-paper"
                  }`}
                >
                  <div>
                    <p className="text-[15px] font-bold text-ink">{t.name}</p>
                    <p className="text-[13px] text-muted">{t.config.font}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-6 w-6 rounded-full border border-line"
                      style={{ backgroundColor: t.config.background }}
                    />
                    <span
                      className="h-6 w-6 rounded-full border border-line"
                      style={{ backgroundColor: t.config.featuredBg }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="text-[18px] font-extrabold text-ink">Kustomisasi Warna & Tombol</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex items-center justify-between rounded-btn border border-input-border px-3.5 py-2.5">
              <span className="text-[14px] font-bold text-text-2">Warna latar</span>
              <input
                type="color"
                value={mergedTheme.background || "#F7F6F2"}
                onChange={(e) =>
                  setCustomCss((prev) => ({ ...prev, background: e.target.value }))
                }
                className="h-8 w-10 cursor-pointer border-0 bg-transparent"
              />
            </label>

            <label className="flex items-center justify-between rounded-btn border border-input-border px-3.5 py-2.5">
              <span className="text-[14px] font-bold text-text-2">Warna teks</span>
              <input
                type="color"
                value={mergedTheme.text || "#14161A"}
                onChange={(e) =>
                  setCustomCss((prev) => ({ ...prev, text: e.target.value }))
                }
                className="h-8 w-10 cursor-pointer border-0 bg-transparent"
              />
            </label>

            <label className="flex items-center justify-between rounded-btn border border-input-border px-3.5 py-2.5">
              <span className="text-[14px] font-bold text-text-2">Tombol utama</span>
              <input
                type="color"
                value={mergedTheme.featuredBg || "#C8F03C"}
                onChange={(e) =>
                  setCustomCss((prev) => ({ ...prev, featuredBg: e.target.value }))
                }
                className="h-8 w-10 cursor-pointer border-0 bg-transparent"
              />
            </label>

            <label className="flex items-center justify-between rounded-btn border border-input-border px-3.5 py-2.5">
              <span className="text-[14px] font-bold text-text-2">Tombol biasa</span>
              <input
                type="color"
                value={mergedTheme.buttonBg || "#FFFFFF"}
                onChange={(e) =>
                  setCustomCss((prev) => ({ ...prev, buttonBg: e.target.value }))
                }
                className="h-8 w-10 cursor-pointer border-0 bg-transparent"
              />
            </label>
          </div>

          <div className="mt-2">
            <p className="mb-2 text-[13px] font-bold text-text-2">Sudut tombol</p>
            <div className="flex flex-wrap gap-2">
              {RADIUS_OPTIONS.map((opt) => {
                const active = (mergedTheme.radius || "16px") === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setCustomCss((prev) => ({ ...prev, radius: opt.value }))
                    }
                    className={`min-h-[44px] rounded-btn border px-4 text-[14px] font-bold ${
                      active
                        ? "border-ink bg-ink text-white"
                        : "border-input-border bg-card text-ink hover:bg-paper"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Button type="button" variant="lime" size="lg" isLoading={saving} onClick={handleSave}>
              Simpan tampilan
            </Button>
            {savedMsg ? (
              <span className="text-[14px] font-bold text-success">{savedMsg}</span>
            ) : null}
          </div>
        </Card>
      </div>

      <aside className="flex w-full shrink-0 flex-col items-center gap-3 lg:w-[300px]">
        <p className="text-[13px] font-bold uppercase tracking-[0.06em] text-muted">
          Pratinjau Langsung
        </p>
        <PhonePreview
          name={user.name}
          username={user.username}
          bio={user.bio}
          avatarUrl={user.avatarUrl}
          socialLinks={user.socialLinks}
          links={links}
          theme={mergedTheme}
          hideBranding={user.hideBranding}
        />
      </aside>
    </div>
  );
}
