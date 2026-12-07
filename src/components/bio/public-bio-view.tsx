import Link from "next/link";
import { Instagram, Play, Mail, Globe, Link2 } from "lucide-react";
import { appConfig } from "@/lib/env";
import type { SocialLinks, ThemeConfig } from "@/db/schema";

interface PublicBioViewProps {
  name: string;
  username: string;
  bio: string;
  avatarUrl?: string | null;
  socialLinks?: SocialLinks;
  links: Array<{
    id: string;
    title: string;
    url: string;
    isFeatured: boolean;
  }>;
  theme: ThemeConfig;
  hideBranding: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "KT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatSocialHref(type: "instagram" | "video" | "email" | "website", val: string): string {
  const trimmed = val.trim();
  if (type === "email") {
    return trimmed.startsWith("mailto:") ? trimmed : `mailto:${trimmed}`;
  }
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  if (type === "instagram") {
    const handle = trimmed.replace(/^@/, "");
    return `https://instagram.com/${handle}`;
  }
  return `https://${trimmed}`;
}

export function PublicBioView({
  name,
  username,
  bio,
  avatarUrl,
  socialLinks,
  links,
  theme,
  hideBranding,
}: PublicBioViewProps) {
  const initials = getInitials(name || username);

  const cssVars = {
    "--bio-bg": theme.background,
    "--bio-surface": theme.surface,
    "--bio-text": theme.text,
    "--bio-muted": theme.muted,
    "--bio-btn-bg": theme.buttonBg,
    "--bio-btn-text": theme.buttonText,
    "--bio-feat-bg": theme.featuredBg,
    "--bio-feat-text": theme.featuredText,
    "--bio-border": theme.borderColor,
    "--bio-radius": theme.radius,
  } as React.CSSProperties;

  return (
    <div
      className="flex min-h-screen w-full flex-col items-center px-6 pb-8 pt-10"
      style={{
        ...cssVars,
        backgroundColor: "var(--bio-bg)",
        color: "var(--bio-text)",
      }}
    >
      <main className="flex w-full max-w-[480px] flex-1 flex-col items-center text-center">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={name || username}
            className="h-24 w-24 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-lime text-[32px] font-extrabold text-ink">
            {initials}
          </div>
        )}

        <h1 className="mt-4 text-[24px] font-extrabold tracking-[-0.02em]">
          {name || username}
        </h1>
        <p className="mt-1 text-[15px] font-semibold" style={{ color: "var(--bio-muted)" }}>
          @{username}
        </p>

        {bio ? (
          <p
            className="mt-3 max-w-[300px] text-[15px] leading-[1.5]"
            style={{ color: "var(--bio-muted)" }}
          >
            {bio}
          </p>
        ) : null}

        {socialLinks &&
        (socialLinks.instagram ||
          socialLinks.video ||
          socialLinks.email ||
          socialLinks.website) ? (
          <div className="mt-5 flex items-center justify-center gap-3">
            {socialLinks.instagram ? (
              <a
                href={formatSocialHref("instagram", socialLinks.instagram)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full transition-transform hover:scale-105"
                style={{
                  backgroundColor: "var(--bio-btn-bg)",
                  color: "var(--bio-btn-text)",
                  border: "1px solid var(--bio-border)",
                }}
              >
                <Instagram size={20} strokeWidth={2} aria-hidden="true" />
              </a>
            ) : null}
            {socialLinks.video ? (
              <a
                href={formatSocialHref("video", socialLinks.video)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Video"
                className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full transition-transform hover:scale-105"
                style={{
                  backgroundColor: "var(--bio-btn-bg)",
                  color: "var(--bio-btn-text)",
                  border: "1px solid var(--bio-border)",
                }}
              >
                <Play size={20} strokeWidth={2} aria-hidden="true" />
              </a>
            ) : null}
            {socialLinks.email ? (
              <a
                href={formatSocialHref("email", socialLinks.email)}
                aria-label="Email"
                className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full transition-transform hover:scale-105"
                style={{
                  backgroundColor: "var(--bio-btn-bg)",
                  color: "var(--bio-btn-text)",
                  border: "1px solid var(--bio-border)",
                }}
              >
                <Mail size={20} strokeWidth={2} aria-hidden="true" />
              </a>
            ) : null}
            {socialLinks.website ? (
              <a
                href={formatSocialHref("website", socialLinks.website)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Website"
                className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full transition-transform hover:scale-105"
                style={{
                  backgroundColor: "var(--bio-btn-bg)",
                  color: "var(--bio-btn-text)",
                  border: "1px solid var(--bio-border)",
                }}
              >
                <Globe size={20} strokeWidth={2} aria-hidden="true" />
              </a>
            ) : null}
          </div>
        ) : null}

        <div className="mt-7 flex w-full flex-col gap-3">
          {links.map((item, idx) => {
            const isHighlight = item.isFeatured || idx === 0;
            return (
              <a
                key={item.id}
                href={`/r/${item.id}`}
                rel="noopener noreferrer"
                className="flex min-h-[56px] w-full items-center justify-center px-5 text-center text-[16px] transition-transform hover:-translate-y-0.5"
                style={{
                  backgroundColor: isHighlight
                    ? "var(--bio-feat-bg)"
                    : "var(--bio-btn-bg)",
                  color: isHighlight
                    ? "var(--bio-feat-text)"
                    : "var(--bio-btn-text)",
                  border: isHighlight ? "none" : "1px solid var(--bio-border)",
                  borderRadius: "var(--bio-radius)",
                  fontWeight: isHighlight ? 800 : 700,
                }}
              >
                {item.title}
              </a>
            );
          })}
        </div>
      </main>

      <footer className="mt-10 flex flex-col items-center gap-2 pt-4">
        {!hideBranding ? (
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 text-[13px] font-semibold"
            style={{ color: "var(--bio-muted)" }}
          >
            <span
              className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-[6px] bg-lime text-ink"
              aria-hidden="true"
            >
              <Link2 size={11} strokeWidth={2.4} />
            </span>
            <span>Dibuat dengan {appConfig.name}</span>
          </Link>
        ) : null}
        <Link
          href={`/report?slug=${encodeURIComponent(username)}&type=page`}
          className="text-[12px] underline-offset-2 hover:underline"
          style={{ color: "var(--bio-muted)" }}
        >
          Laporkan halaman ini
        </Link>
      </footer>
    </div>
  );
}
