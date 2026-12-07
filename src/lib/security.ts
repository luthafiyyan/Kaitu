import crypto from "crypto";
import { appConfig } from "./env";

const BLOCKED_PROTOCOLS = new Set(["javascript:", "data:", "vbscript:", "file:", "ftp:"]);

export function sanitizeText(input: string, maxLength = 200): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLength);
}

export function validateTargetUrl(rawUrl: string): {
  valid: boolean;
  url?: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: "URL tujuan tidak boleh kosong." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: "Format URL tidak valid. Sertakan https:// atau http://." };
  }

  const protocol = parsed.protocol.toLowerCase();
  if (BLOCKED_PROTOCOLS.has(protocol) || (protocol !== "http:" && protocol !== "https:")) {
    return { valid: false, error: "Hanya URL http dan https yang diperbolehkan." };
  }

  try {
    const appHost = new URL(appConfig.url).hostname.toLowerCase();
    const targetHost = parsed.hostname.toLowerCase();
    if (
      targetHost === appHost ||
      targetHost === `www.${appHost}` ||
      appHost === `www.${targetHost}`
    ) {
      return {
        valid: false,
        error: "URL tujuan tidak boleh mengarah ke domain aplikasi ini.",
      };
    }
  } catch {
    // ignore malformed appConfig.url
  }

  return { valid: true, url: parsed.toString() };
}

export async function checkGoogleSafeBrowsing(url: string): Promise<{
  safe: boolean;
  error?: string;
}> {
  const apiKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY;
  if (!apiKey) {
    return { safe: true };
  }

  try {
    const res = await fetch(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client: { clientId: "kaitu", clientVersion: "1.0.0" },
          threatInfo: {
            threatTypes: [
              "MALWARE",
              "SOCIAL_ENGINEERING",
              "UNWANTED_SOFTWARE",
              "POTENTIALLY_HARMFUL_APPLICATION",
            ],
            platformTypes: ["ANY_PLATFORM"],
            threatEntryTypes: ["URL"],
            threatEntries: [{ url }],
          },
        }),
        signal: AbortSignal.timeout(4000),
      }
    );

    if (!res.ok) {
      return { safe: true };
    }

    const data = (await res.json()) as { matches?: unknown[] };
    if (Array.isArray(data.matches) && data.matches.length > 0) {
      return {
        safe: false,
        error: "URL terdeteksi berbahaya oleh Google Safe Browsing dan ditolak.",
      };
    }

    return { safe: true };
  } catch {
    return { safe: true };
  }
}

export async function verifyTurnstileToken(
  token: string | undefined,
  remoteIp?: string
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return true;
  }

  if (!token) {
    return false;
  }

  try {
    const formData = new URLSearchParams();
    formData.append("secret", secret);
    formData.append("response", token);
    if (remoteIp) formData.append("remoteip", remoteIp);

    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: formData,
      signal: AbortSignal.timeout(4000),
    });

    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}

export function hashIp(ip: string): string {
  const salt = process.env.IP_HASH_SALT || "kaitu-default-dev-salt";
  return crypto.createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "127.0.0.1";
  }
  return headers.get("x-real-ip") || "127.0.0.1";
}
