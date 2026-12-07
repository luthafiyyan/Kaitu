import { NextResponse } from "next/server";
import { z } from "zod";
import { fsCreateDoc } from "@/lib/firestore";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, sanitizeText } from "@/lib/security";

const reportSchema = z.object({
  slug: z.string().min(1, "Slug atau URL wajib diisi").max(200),
  linkType: z.enum(["page_link", "short_link", "page"]).default("short_link"),
  reason: z.string().min(5, "Jelaskan alasan laporan minimal 5 karakter").max(500),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = await checkRateLimit(ip, "abuse_report", 5, 600);
  if (!rl.success) {
    return NextResponse.json(
      { error: "Terlalu banyak laporan dikirim. Coba lagi nanti." },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data laporan tidak valid." },
      { status: 400 }
    );
  }

  await fsCreateDoc("reports", {
    linkType: parsed.data.linkType,
    slug: sanitizeText(parsed.data.slug, 200),
    reason: sanitizeText(parsed.data.reason, 500),
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
