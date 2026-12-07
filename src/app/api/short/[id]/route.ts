import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ensureDbUser } from "@/lib/auth";
import { fsDeleteDoc, fsGetDoc, fsPatchDoc } from "@/lib/firestore";
import { checkGoogleSafeBrowsing, validateTargetUrl } from "@/lib/security";
import type { FsShortLink } from "../route";

const patchShortSchema = z.object({
  targetUrl: z.string().min(1).max(2000).optional(),
  isActive: z.boolean().optional(),
  password: z.string().max(100).nullable().optional(),
  expiresAt: z.string().nullable().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const dbUser = await ensureDbUser();
  if (!dbUser) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const existing = await fsGetDoc<Omit<FsShortLink, "id">>(
    "short_links",
    id,
    dbUser.idToken
  );

  if (!existing || existing.userId !== dbUser.id) {
    return NextResponse.json({ error: "Short link tidak ditemukan." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = patchShortSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data tidak valid." },
      { status: 400 }
    );
  }

  let nextUrl = existing.targetUrl;
  if (parsed.data.targetUrl !== undefined) {
    const check = validateTargetUrl(parsed.data.targetUrl);
    if (!check.valid || !check.url) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
    const safeCheck = await checkGoogleSafeBrowsing(check.url);
    if (!safeCheck.safe) {
      return NextResponse.json({ error: safeCheck.error }, { status: 400 });
    }
    nextUrl = check.url;
  }

  let nextPasswordHash = existing.passwordHash;
  if (parsed.data.password !== undefined) {
    if (parsed.data.password === null || parsed.data.password.trim() === "") {
      nextPasswordHash = null;
    } else {
      nextPasswordHash = await bcrypt.hash(parsed.data.password.trim(), 10);
    }
  }

  let nextExpiresAt = existing.expiresAt;
  if (parsed.data.expiresAt !== undefined) {
    if (parsed.data.expiresAt === null || parsed.data.expiresAt === "") {
      nextExpiresAt = null;
    } else {
      const dt = new Date(parsed.data.expiresAt);
      if (!Number.isNaN(dt.getTime())) {
        nextExpiresAt = dt.toISOString();
      }
    }
  }

  const updated = await fsPatchDoc<Omit<FsShortLink, "id">>(
    "short_links",
    id,
    {
      targetUrl: nextUrl,
      isActive:
        parsed.data.isActive !== undefined ? parsed.data.isActive : existing.isActive,
      passwordHash: nextPasswordHash,
      expiresAt: nextExpiresAt,
    },
    dbUser.idToken
  );

  return NextResponse.json({
    link: {
      ...updated,
      hasPassword: Boolean(nextPasswordHash),
    },
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const dbUser = await ensureDbUser();
  if (!dbUser) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const existing = await fsGetDoc<Omit<FsShortLink, "id">>(
    "short_links",
    id,
    dbUser.idToken
  );
  if (existing && existing.userId === dbUser.id) {
    await fsDeleteDoc("short_links", id, dbUser.idToken);
  }

  return NextResponse.json({ ok: true });
}
