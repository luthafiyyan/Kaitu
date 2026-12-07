export const appConfig = {
  name: process.env.NEXT_PUBLIC_APP_NAME || "Kaitu",
  url: (process.env.NEXT_PUBLIC_APP_URL || "https://kaitu.id").replace(/\/+$/, ""),
  turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "",
} as const;

export function getDisplayHost(): string {
  try {
    return new URL(appConfig.url).host;
  } catch {
    return appConfig.url.replace(/^https?:\/\//, "");
  }
}

export function getShortUrlDisplay(slug: string): string {
  return `${getDisplayHost()}/${slug}`;
}

export function getShortUrlFull(slug: string): string {
  return `${appConfig.url}/${slug}`;
}
