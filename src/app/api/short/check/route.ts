import { NextResponse } from "next/server";
import { isSlugAvailable, normalizeSlug } from "@/lib/slug";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawSlug = searchParams.get("slug") || "";
  const slug = normalizeSlug(rawSlug);

  if (!slug) {
    return NextResponse.json(
      { available: false, reason: "Slug tidak boleh kosong." },
      { status: 400 }
    );
  }

  const result = await isSlugAvailable(slug);
  return NextResponse.json({
    slug,
    available: result.available,
    reason: result.reason,
  });
}
