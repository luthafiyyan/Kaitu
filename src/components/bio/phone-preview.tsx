import { Instagram, Play, Mail, Globe, Link2 } from "lucide-react";
import { appConfig } from "@/lib/env";
import type { SocialLinks, ThemeConfig } from "@/db/schema";

export interface PreviewLinkItem {
  id: string;
  title: string;
  url: string;
  isActive: boolean;
  isFeatured: boolean;
}

interface PhonePreviewProps {
  name: string;
  username: string;
  bio: string;
  avatarUrl?: string | null;
  socialLinks?: SocialLinks;
  links: PreviewLinkItem[];
  theme?: Partial<ThemeConfig>;
  hideBranding?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "KT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function PhonePreview({
  name,
  username,
  bio,
  avatarUrl,
  socialLinks,
  links,
  theme,
  hideBranding = false,
}: PhonePreviewProps) {
  const bg = theme?.background || "#F7F6F2";
  const text = theme?.text || "#14161A";
  const muted = theme?.muted || "#5B6068";
  const buttonBg = theme?.buttonBg || "#FFFFFF";
  const buttonText = theme?.buttonText || "#14161A";
  const featuredBg = theme?.featuredBg || "#C8F03C";
  const featuredText = theme?.featuredText || "#14161A";
  const borderColor = theme?.borderColor || "#E4E2DA";
  const radius = theme?.radius || "16px";

  const activeLinks = links.filter((l) => l.isActive);
  const initials = getInitials(name || username);

  return (
    <div
      className="mx-auto flex h-[580px] w-[290px] flex-col overflow-hidden rounded-[42px] border-[8px] border-ink px-4 pb-5 pt-8"
      style={{ backgroundColor: bg, color: text }}
    >
      <div className="flex flex-1 flex-col items-center overflow-y-auto text-center">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={name}
            className="h-16 w-16 shrink-0 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-lime text-[20px] font-extrabold text-ink">
            {initials}
          </div>
        )}

        <p className="mt-3 text-[18px] font-extrabold leading-tight">{name || username}</p>
        <p className="mt-0.5 text-[12px] font-semibold" style={{ color: muted }}>
          @{username}
        </p>

        {bio ? (
          <p className="mt-2 max-w-[220px] text-[13px] leading-snug" style={{ color: muted }}>
            {bio}
          </p>
        ) : null}

        {socialLinks &&
        (socialLinks.instagram ||
          socialLinks.video ||
          socialLinks.email ||
          socialLinks.website) ? (
          <div className="mt-3 flex items-center justify-center gap-2">
            {socialLinks.instagram ? (
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border"
                style={{ backgroundColor: buttonBg, borderColor }}
              >
                <Instagram size={14} strokeWidth={2} aria-hidden="true" />
              </span>
            ) : null}
            {socialLinks.video ? (
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border"
                style={{ backgroundColor: buttonBg, borderColor }}
              >
                <Play size={14} strokeWidth={2} aria-hidden="true" />
              </span>
            ) : null}
            {socialLinks.email ? (
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border"
                style={{ backgroundColor: buttonBg, borderColor }}
              >
                <Mail size={14} strokeWidth={2} aria-hidden="true" />
              </span>
            ) : null}
            {socialLinks.website ? (
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border"
                style={{ backgroundColor: buttonBg, borderColor }}
              >
                <Globe size={14} strokeWidth={2} aria-hidden="true" />
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4 flex w-full flex-col gap-2.5">
          {activeLinks.length === 0 ? (
            <p className="py-6 text-[12px]" style={{ color: muted }}>
              Belum ada link aktif.
            </p>
          ) : (
            activeLinks.map((item, idx) => {
              const isHighlight = item.isFeatured || idx === 0;
              return (
                <div
                  key={item.id}
                  className="flex min-h-[48px] w-full items-center justify-center px-3 text-center text-[13px]"
                  style={{
                    backgroundColor: isHighlight ? featuredBg : buttonBg,
                    color: isHighlight ? featuredText : buttonText,
                    border: isHighlight ? "none" : `1px solid ${borderColor}`,
                    borderRadius: radius,
                    fontWeight: isHighlight ? 800 : 700,
                  }}
                >
                  <span className="truncate">{item.title}</span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {!hideBranding ? (
        <div className="mt-3 flex items-center justify-center gap-1.5 pt-2 text-[11px] font-semibold" style={{ color: muted }}>
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-[5px] bg-lime text-ink">
            <Link2 size={10} strokeWidth={2.4} aria-hidden="true" />
          </span>
          <span>Dibuat dengan {appConfig.name}</span>
        </div>
      ) : null}
    </div>
  );
}
