import { fsGetDoc, fsQuery } from "@/lib/firestore";

const STATIC_RESERVED = new Set([
  "admin",
  "api",
  "login",
  "register",
  "dashboard",
  "onboarding",
  "r",
  "u",
  "settings",
  "appearance",
  "analytics",
  "short",
  "auth",
  "callback",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
  "terms",
  "privacy",
  "report",
  "about",
  "pricing",
  "help",
  "support",
]);

export const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-_]{1,38}[a-z0-9])?$/;

export function normalizeSlug(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateSlugFormat(slug: string): { valid: boolean; error?: string } {
  if (!slug) {
    return { valid: false, error: "Slug tidak boleh kosong." };
  }
  if (slug.length < 3 || slug.length > 40) {
    return { valid: false, error: "Slug harus 3 sampai 40 karakter." };
  }
  if (!SLUG_REGEX.test(slug)) {
    return {
      valid: false,
      error: "Slug hanya boleh berisi huruf kecil, angka, tanda hubung (-), atau garis bawah (_).",
    };
  }
  return { valid: true };
}

export async function isSlugAvailable(rawSlug: string): Promise<{
  available: boolean;
  reason?: string;
}> {
  const slug = normalizeSlug(rawSlug);
  const format = validateSlugFormat(slug);
  if (!format.valid) {
    return { available: false, reason: format.error };
  }

  if (STATIC_RESERVED.has(slug)) {
    return { available: false, reason: "Slug ini dicadangkan oleh sistem." };
  }

  const reserved = await fsGetDoc("reserved_slugs", slug);
  if (reserved) {
    return { available: false, reason: "Slug ini dicadangkan oleh sistem." };
  }

  const existingShort = await fsQuery(
    "short_links",
    [{ field: "slug", op: "EQUAL", value: slug }],
    { limit: 1 }
  );
  if (existingShort.length > 0) {
    return { available: false, reason: "Slug sudah dipakai." };
  }

  const existingPage = await fsQuery(
    "pages",
    [{ field: "slug", op: "EQUAL", value: slug }],
    { limit: 1 }
  );
  if (existingPage.length > 0) {
    return { available: false, reason: "Slug sudah dipakai." };
  }

  const existingUser = await fsQuery(
    "users",
    [{ field: "username", op: "EQUAL", value: slug }],
    { limit: 1 }
  );
  if (existingUser.length > 0) {
    return { available: false, reason: "Username sudah dipakai." };
  }

  return { available: true };
}

export function generateRandomSlug(length = 6): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
