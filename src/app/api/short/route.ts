import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ensureDbUser } from "@/lib/auth";
import { fsCreateDoc, fsQuery } from "@/lib/firestore";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  checkGoogleSafeBrowsing,
  getClientIp,
  validateTargetUrl,
  verifyTurnstileToken,
} from "@/lib/security";
import {
  generateRandomSlug,
  isSlugAvailable,
  normalizeSlug,
} from "@/lib/slug";

export interface FsShortLink {
  id: string;
  userId: string | null;
  slug: string;
  targetUrl: string;
  passwordHash: string | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

const createShortSchema = z.object({
  targetUrl: z.string().min(1, "URL tujuan wajib diisi").max(2000),
  slug: z.string().max(40).optional(),
  password: z.string().max(100).optional(),
  expiresAt: z.string().optional(),
  turnstileToken: z.string().optional(),
});

export async function GET() {
  const dbUser = await ensureDbUser();
  if (!dbUser) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const rows = await fsQuery<Omit<FsShortLink, "id">>(
    "short_links",
    [{ field: "userId", op: "EQUAL", value: dbUser.id }],
    { idToken: dbUser.idToken }
  );

  rows.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const links = await Promise.all(
    rows.map(async (r) => {
      const clickDocs = await fsQuery(
        "clicks",
        [
          { field: "linkType", op: "EQUAL", value: "short_link" },
          { field: "linkId", op: "EQUAL", value: r.id },
        ],
        { idToken: dbUser.idToken }
      );
      return {
        id: r.id,
        slug: r.slug,
        targetUrl: r.targetUrl,
        hasPassword: Boolean(r.passwordHash),
        expiresAt: r.expiresAt || null,
        isActive: r.isActive,
        createdAt: r.createdAt,
        clickCount: clickDocs.length,
      };
    })
  );

  return NextResponse.json({ links });
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const dbUser = await ensureDbUser();

  const rl = await checkRateLimit(
    dbUser ? dbUser.id : ip,
    dbUser ? "short_user" : "short_guest",
    dbUser ? 30 : 5,
    600
  );

  if (!rl.success) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba lagi beberapa menit lagi." },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createShortSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data tidak valid." },
      { status: 400 }
    );
  }

  if (!dbUser) {
    const turnstileOk = await verifyTurnstileToken(parsed.data.turnstileToken, ip);
    if (!turnstileOk) {
      return NextResponse.json(
        { error: "Verifikasi anti-bot gagal. Muat ulang halaman dan coba lagi." },
        { status: 403 }
      );
    }
  }

  const urlCheck = validateTargetUrl(parsed.data.targetUrl);
  if (!urlCheck.valid || !urlCheck.url) {
    return NextResponse.json({ error: urlCheck.error }, { status: 400 });
  }

  const safeCheck = await checkGoogleSafeBrowsing(urlCheck.url);
  if (!safeCheck.safe) {
    return NextResponse.json({ error: safeCheck.error }, { status: 400 });
  }

  let finalSlug = parsed.data.slug ? normalizeSlug(parsed.data.slug) : "";

  if (finalSlug) {
    if (!dbUser) {
      return NextResponse.json(
        { error: "Silakan masuk untuk memakai slug kustom." },
        { status: 401 }
      );
    }
    const slugCheck = await isSlugAvailable(finalSlug);
    if (!slugCheck.available) {
      return NextResponse.json(
        { error: slugCheck.reason || "Slug tidak tersedia." },
        { status: 409 }
      );
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const candidate = generateRandomSlug(6);
      const check = await isSlugAvailable(candidate);
      if (check.available) {
        finalSlug = candidate;
        break;
      }
    }
    if (!finalSlug) {
      return NextResponse.json(
        { error: "Gagal membuat slug unik. Coba lagi." },
        { status: 500 }
      );
    }
  }

  let passwordHash: string | null = null;
  if (parsed.data.password && parsed.data.password.trim().length > 0) {
    if (!dbUser) {
      return NextResponse.json(
        { error: "Masuk untuk menggunakan fitur password." },
        { status: 401 }
      );
    }
    passwordHash = await bcrypt.hash(parsed.data.password.trim(), 10);
  }

  let expiresAt: string | null = null;
  if (parsed.data.expiresAt) {
    const dt = new Date(parsed.data.expiresAt);
    if (!Number.isNaN(dt.getTime())) {
      expiresAt = dt.toISOString();
    }
  }

  const created = await fsCreateDoc<Omit<FsShortLink, "id">>(
    "short_links",
    {
      userId: dbUser?.id ?? null,
      slug: finalSlug,
      targetUrl: urlCheck.url,
      passwordHash,
      expiresAt,
      isActive: true,
      createdAt: new Date().toISOString(),
    },
    dbUser?.idToken
  );

  if (!created) {
    return NextResponse.json(
      { error: "Gagal menyimpan short link ke Firestore." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      link: {
        id: created.id,
        slug: created.slug,
        targetUrl: created.targetUrl,
        hasPassword: Boolean(passwordHash),
        expiresAt: created.expiresAt,
        isActive: created.isActive,
        createdAt: created.createdAt,
        clickCount: 0,
      },
    },
    { status: 201 }
  );
}
