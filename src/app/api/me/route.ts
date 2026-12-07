import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ensureDbUser, getUserPrimaryPage } from "@/lib/auth";
import { SESSION_COOKIE_NAME } from "@/lib/firebase/server-auth";
import { fsCreateDoc, fsDeleteDoc, fsPatchDoc } from "@/lib/firestore";
import { sanitizeText } from "@/lib/security";
import { isSlugAvailable, normalizeSlug } from "@/lib/slug";

const updateMeSchema = z.object({
  name: z.string().min(1, "Nama wajib diisi").max(80).optional(),
  username: z.string().min(3).max(40).optional(),
  bio: z.string().max(240).optional(),
  avatarUrl: z.string().url().nullable().optional(),
  hideBranding: z.boolean().optional(),
  socialLinks: z
    .object({
      instagram: z.string().max(120).optional(),
      video: z.string().max(200).optional(),
      email: z.string().max(120).optional(),
      website: z.string().max(200).optional(),
    })
    .optional(),
});

export async function GET() {
  const dbUser = await ensureDbUser();
  if (!dbUser) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }
  const page = await getUserPrimaryPage(dbUser.id, dbUser.idToken);
  return NextResponse.json({ user: dbUser, page });
}

export async function PATCH(request: Request) {
  const dbUser = await ensureDbUser();
  if (!dbUser) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateMeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data tidak valid." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  let nextUsername = dbUser.username;

  if (data.username !== undefined) {
    const normalized = normalizeSlug(data.username);
    if (normalized !== dbUser.username) {
      const check = await isSlugAvailable(normalized);
      if (!check.available) {
        return NextResponse.json(
          { error: check.reason || "Username tidak tersedia." },
          { status: 409 }
        );
      }
      nextUsername = normalized;
    }
  }

  const nextName = data.name !== undefined ? sanitizeText(data.name, 80) : dbUser.name;
  const nextBio = data.bio !== undefined ? sanitizeText(data.bio, 240) : dbUser.bio;
  const nextHideBranding =
    data.hideBranding !== undefined
      ? dbUser.plan !== "free"
        ? data.hideBranding
        : false
      : dbUser.hideBranding;

  const updatedUser = await fsPatchDoc(
    "users",
    dbUser.id,
    {
      name: nextName,
      username: nextUsername,
      bio: nextBio,
      avatarUrl: data.avatarUrl !== undefined ? data.avatarUrl : dbUser.avatarUrl,
      hideBranding: nextHideBranding,
      socialLinks:
        data.socialLinks !== undefined
          ? {
              instagram: sanitizeText(data.socialLinks.instagram || "", 120),
              video: sanitizeText(data.socialLinks.video || "", 200),
              email: sanitizeText(data.socialLinks.email || "", 120),
              website: sanitizeText(data.socialLinks.website || "", 200),
            }
          : dbUser.socialLinks,
    },
    dbUser.idToken
  );

  let page = await getUserPrimaryPage(dbUser.id, dbUser.idToken);
  if (nextUsername) {
    if (!page) {
      page = await fsCreateDoc(
        "pages",
        {
          userId: dbUser.id,
          slug: nextUsername,
          title: nextName || nextUsername,
          themeId: "preset-0",
          customCss: {},
          isPublished: true,
          createdAt: new Date().toISOString(),
        },
        dbUser.idToken
      );
    } else if (page.slug !== nextUsername || page.title !== nextName) {
      const oldSlug = page.slug;
      page = await fsPatchDoc(
        "pages",
        page.id,
        {
          slug: nextUsername,
          title: nextName || nextUsername,
        },
        dbUser.idToken
      );
      revalidatePath(`/${oldSlug}`);
    }
    revalidatePath(`/${nextUsername}`);
  }

  return NextResponse.json({ user: updatedUser, page });
}

export async function DELETE() {
  const dbUser = await ensureDbUser();
  if (!dbUser) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const page = await getUserPrimaryPage(dbUser.id, dbUser.idToken);
  if (page) {
    await fsDeleteDoc("pages", page.id, dbUser.idToken);
    revalidatePath(`/${page.slug}`);
  }
  await fsDeleteDoc("users", dbUser.id, dbUser.idToken);

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    path: "/",
    maxAge: 0,
  });
  return res;
}
