import { fsCreateDoc } from "@/lib/firestore";
import { getClientIp, hashIp } from "@/lib/security";

export interface ClickEventInput {
  linkType: "page_link" | "short_link";
  linkId: string;
  headersList: Headers;
}

function parseDevice(ua: string): "mobile" | "tablet" | "desktop" {
  const lower = ua.toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(lower)) {
    return "tablet";
  }
  if (/mobile|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(lower)) {
    return "mobile";
  }
  return "desktop";
}

function parseBrowser(ua: string): string {
  if (/edg/i.test(ua)) return "Edge";
  if (/opr|opera/i.test(ua)) return "Opera";
  if (/chrome|crios/i.test(ua)) return "Chrome";
  if (/firefox|fxios/i.test(ua)) return "Firefox";
  if (/safari/i.test(ua)) return "Safari";
  return "Lainnya";
}

function parseOs(ua: string): string {
  if (/windows/i.test(ua)) return "Windows";
  if (/android/i.test(ua)) return "Android";
  if (/iphone|ipad|ipod/i.test(ua)) return "iOS";
  if (/mac os|macintosh/i.test(ua)) return "macOS";
  if (/linux/i.test(ua)) return "Linux";
  return "Lainnya";
}

function parseReferrer(rawRef: string | null): string {
  if (!rawRef) return "Langsung";
  try {
    const host = new URL(rawRef).hostname.toLowerCase();
    if (host.includes("instagram.com") || host.includes("l.instagram.com")) {
      return "Instagram";
    }
    if (host.includes("whatsapp.com") || host.includes("wa.me")) {
      return "WhatsApp";
    }
    if (host.includes("tiktok.com")) {
      return "TikTok";
    }
    if (host.includes("facebook.com") || host.includes("fb.com")) {
      return "Facebook";
    }
    if (host.includes("t.co") || host.includes("twitter.com") || host.includes("x.com")) {
      return "X / Twitter";
    }
    if (host.includes("youtube.com") || host.includes("youtu.be")) {
      return "YouTube";
    }
    if (host.includes("google.")) {
      return "Google";
    }
    return host.replace(/^www\./, "");
  } catch {
    return "Langsung";
  }
}

const COUNTRY_NAMES: Record<string, string> = {
  ID: "Indonesia",
  MY: "Malaysia",
  SG: "Singapura",
  US: "Amerika Serikat",
  AU: "Australia",
  JP: "Jepang",
};

export async function recordClick({
  linkType,
  linkId,
  headersList,
}: ClickEventInput): Promise<void> {
  try {
    const ip = getClientIp(headersList);
    const ipHash = hashIp(ip);
    const ua = headersList.get("user-agent") || "";
    const countryCode = (headersList.get("x-vercel-ip-country") || "").toUpperCase();
    const country = COUNTRY_NAMES[countryCode] || (countryCode ? countryCode : "Indonesia");
    const city = decodeURIComponent(headersList.get("x-vercel-ip-city") || "");
    const device = parseDevice(ua);
    const browser = parseBrowser(ua);
    const os = parseOs(ua);
    const referrer = parseReferrer(headersList.get("referer"));

    await fsCreateDoc("clicks", {
      linkType,
      linkId,
      ipHash,
      country,
      city,
      device,
      browser,
      os,
      referrer,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Gagal mencatat klik:", err);
  }
}
