import { after, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { recordClick } from "@/lib/analytics";
import { fsQuery } from "@/lib/firestore";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, validateTargetUrl } from "@/lib/security";
import type { FsShortLink } from "../route";

const unlockSchema = z.object({
  slug: z.string().min(1),
  password: z.string().min(1, "Password wajib diisi"),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = await checkRateLimit(ip, "short_unlock", 15, 300);
  if (!rl.success) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan. Tunggu beberapa menit." },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = unlockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Password wajib diisi." }, { status: 400 });
  }

  const rows = await fsQuery<Omit<FsShortLink, "id">>(
    "short_links",
    [
      { field: "slug", op: "EQUAL", value: parsed.data.slug.toLowerCase() },
      { field: "isActive", op: "EQUAL", value: true },
    ],
    { limit: 1 }
  );

  const link = rows[0];
  if (!link || !link.passwordHash) {
    return NextResponse.json({ error: "Link tidak ditemukan." }, { status: 404 });
  }

  if (link.expiresAt && new Date(link.expiresAt).getTime() < Date.now()) {
    return NextResponse.json({ error: "Link sudah kedaluwarsa." }, { status: 410 });
  }

  const ok = await bcrypt.compare(parsed.data.password, link.passwordHash);
  if (!ok) {
    return NextResponse.json({ error: "Password salah." }, { status: 401 });
  }

  const urlCheck = validateTargetUrl(link.targetUrl);
  if (!urlCheck.valid || !urlCheck.url) {
    return NextResponse.json({ error: "URL tujuan tidak valid." }, { status: 400 });
  }

  const headersCopy = new Headers(request.headers);
  after(async () => {
    await recordClick({
      linkType: "short_link",
      linkId: link.id,
      headersList: headersCopy,
    });
  });

  return NextResponse.json({ targetUrl: urlCheck.url });
}
