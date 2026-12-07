import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ensureDbUser, getUserPrimaryPage } from "@/lib/auth";
import { fsDeleteDoc, fsGetDoc, fsPatchDoc } from "@/lib/firestore";
import {
  checkGoogleSafeBrowsing,
  sanitizeText,
  validateTargetUrl,
} from "@/lib/security";
import type { FsPageLink } from "../route";

const patchLinkSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  url: z.string().min(1).max(2000).optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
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

  const page = await getUserPrimaryPage(dbUser.id, dbUser.idToken);
  if (!page) {
    return NextResponse.json({ error: "Halaman tidak ditemukan." }, { status: 404 });
  }

  const existing = await fsGetDoc<Omit<FsPageLink, "id">>(
    "page_links",
    id,
    dbUser.idToken
  );

  if (!existing || existing.pageId !== page.id) {
    return NextResponse.json({ error: "Link tidak ditemukan." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = patchLinkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data tidak valid." },
      { status: 400 }
    );
  }

  let validatedUrl = existing.url;
  if (parsed.data.url !== undefined) {
    const urlCheck = validateTargetUrl(parsed.data.url);
    if (!urlCheck.valid || !urlCheck.url) {
      return NextResponse.json({ error: urlCheck.error }, { status: 400 });
    }
    const safeCheck = await checkGoogleSafeBrowsing(urlCheck.url);
    if (!safeCheck.safe) {
      return NextResponse.json({ error: safeCheck.error }, { status: 400 });
    }
    validatedUrl = urlCheck.url;
  }

  const updated = await fsPatchDoc(
    "page_links",
    id,
    {
      title:
        parsed.data.title !== undefined
          ? sanitizeText(parsed.data.title, 100)
          : existing.title,
      url: validatedUrl,
      isActive:
        parsed.data.isActive !== undefined
          ? parsed.data.isActive
          : existing.isActive,
      isFeatured:
        parsed.data.isFeatured !== undefined
          ? parsed.data.isFeatured
          : existing.isFeatured,
    },
    dbUser.idToken
  );

  revalidatePath(`/${page.slug}`);

  return NextResponse.json({ link: updated });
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

  const page = await getUserPrimaryPage(dbUser.id, dbUser.idToken);
  if (!page) {
    return NextResponse.json({ error: "Halaman tidak ditemukan." }, { status: 404 });
  }

  const existing = await fsGetDoc<Omit<FsPageLink, "id">>(
    "page_links",
    id,
    dbUser.idToken
  );
  if (existing && existing.pageId === page.id) {
    await fsDeleteDoc("page_links", id, dbUser.idToken);
    revalidatePath(`/${page.slug}`);
  }

  return NextResponse.json({ ok: true });
}
