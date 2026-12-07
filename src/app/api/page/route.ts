import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { DEFAULT_THEMES } from "@/db/constants";
import { ensureDbUser, getUserPrimaryPage } from "@/lib/auth";
import { fsPatchDoc } from "@/lib/firestore";
import { sanitizeText } from "@/lib/security";

const patchPageSchema = z.object({
  title: z.string().max(100).optional(),
  themeId: z.string().max(80).nullable().optional(),
  customCss: z
    .object({
      background: z.string().max(20).optional(),
      surface: z.string().max(20).optional(),
      text: z.string().max(20).optional(),
      muted: z.string().max(20).optional(),
      buttonBg: z.string().max(20).optional(),
      buttonText: z.string().max(20).optional(),
      featuredBg: z.string().max(20).optional(),
      featuredText: z.string().max(20).optional(),
      borderColor: z.string().max(20).optional(),
      radius: z.string().max(20).optional(),
      font: z.string().max(60).optional(),
    })
    .optional(),
  isPublished: z.boolean().optional(),
});

export async function GET() {
  const dbUser = await ensureDbUser();
  if (!dbUser) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const page = await getUserPrimaryPage(dbUser.id, dbUser.idToken);
  const themesList = DEFAULT_THEMES.map((t, idx) => ({
    id: `preset-${idx}`,
    name: t.name,
    config: t.config,
  }));

  return NextResponse.json({ page, themes: themesList });
}

export async function PATCH(request: Request) {
  const dbUser = await ensureDbUser();
  if (!dbUser) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const page = await getUserPrimaryPage(dbUser.id, dbUser.idToken);
  if (!page) {
    return NextResponse.json({ error: "Halaman belum dibuat." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = patchPageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data tidak valid." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const updated = await fsPatchDoc(
    "pages",
    page.id,
    {
      title: data.title !== undefined ? sanitizeText(data.title, 100) : page.title,
      themeId: data.themeId !== undefined ? data.themeId : page.themeId,
      customCss: data.customCss !== undefined ? data.customCss : page.customCss,
      isPublished:
        data.isPublished !== undefined ? data.isPublished : page.isPublished,
    },
    dbUser.idToken
  );

  revalidatePath(`/${page.slug}`);

  return NextResponse.json({ page: updated });
}
