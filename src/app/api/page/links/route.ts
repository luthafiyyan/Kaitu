import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ensureDbUser, getUserPrimaryPage } from "@/lib/auth";
import { fsCreateDoc, fsQuery } from "@/lib/firestore";
import {
  checkGoogleSafeBrowsing,
  sanitizeText,
  validateTargetUrl,
} from "@/lib/security";

export interface FsPageLink {
  id: string;
  pageId: string;
  userId: string;
  title: string;
  url: string;
  icon: string | null;
  position: number;
  isActive: boolean;
  isFeatured: boolean;
  createdAt: string;
}

const createLinkSchema = z.object({
  title: z.string().min(1, "Judul wajib diisi").max(100),
  url: z.string().min(1, "URL wajib diisi").max(2000),
  icon: z.string().max(40).nullable().optional(),
  isFeatured: z.boolean().optional(),
});

export async function GET() {
  const dbUser = await ensureDbUser();
  if (!dbUser) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const page = await getUserPrimaryPage(dbUser.id, dbUser.idToken);
  if (!page) {
    return NextResponse.json({ links: [] });
  }

  const rawLinks = await fsQuery<Omit<FsPageLink, "id">>(
    "page_links",
    [{ field: "pageId", op: "EQUAL", value: page.id }],
    { idToken: dbUser.idToken }
  );

  rawLinks.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

  const links = await Promise.all(
    rawLinks.map(async (link) => {
      const clickDocs = await fsQuery(
        "clicks",
        [
          { field: "linkType", op: "EQUAL", value: "page_link" },
          { field: "linkId", op: "EQUAL", value: link.id },
        ],
        { idToken: dbUser.idToken }
      );
      return { ...link, clickCount: clickDocs.length };
    })
  );

  return NextResponse.json({ links });
}

export async function POST(request: Request) {
  const dbUser = await ensureDbUser();
  if (!dbUser) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const page = await getUserPrimaryPage(dbUser.id, dbUser.idToken);
  if (!page) {
    return NextResponse.json({ error: "Halaman belum tersedia." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createLinkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data tidak valid." },
      { status: 400 }
    );
  }

  const urlCheck = validateTargetUrl(parsed.data.url);
  if (!urlCheck.valid || !urlCheck.url) {
    return NextResponse.json({ error: urlCheck.error }, { status: 400 });
  }

  const safeCheck = await checkGoogleSafeBrowsing(urlCheck.url);
  if (!safeCheck.safe) {
    return NextResponse.json({ error: safeCheck.error }, { status: 400 });
  }

  const existing = await fsQuery<Omit<FsPageLink, "id">>(
    "page_links",
    [{ field: "pageId", op: "EQUAL", value: page.id }],
    { idToken: dbUser.idToken }
  );

  const maxPos = existing.reduce((max, item) => Math.max(max, item.position ?? 0), -1);

  const created = await fsCreateDoc<Omit<FsPageLink, "id">>(
    "page_links",
    {
      pageId: page.id,
      userId: dbUser.id,
      title: sanitizeText(parsed.data.title, 100),
      url: urlCheck.url,
      icon: parsed.data.icon ? sanitizeText(parsed.data.icon, 40) : null,
      position: maxPos + 1,
      isActive: true,
      isFeatured: Boolean(parsed.data.isFeatured),
      createdAt: new Date().toISOString(),
    },
    dbUser.idToken
  );

  revalidatePath(`/${page.slug}`);

  return NextResponse.json({ link: { ...created, clickCount: 0 } }, { status: 201 });
}
