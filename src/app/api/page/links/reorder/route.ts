import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ensureDbUser, getUserPrimaryPage } from "@/lib/auth";
import { fsPatchDoc } from "@/lib/firestore";

const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});

export async function PUT(request: Request) {
  const dbUser = await ensureDbUser();
  if (!dbUser) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const page = await getUserPrimaryPage(dbUser.id, dbUser.idToken);
  if (!page) {
    return NextResponse.json({ error: "Halaman tidak ditemukan." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = reorderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Urutan tidak valid." }, { status: 400 });
  }

  await Promise.all(
    parsed.data.orderedIds.map((linkId, index) =>
      fsPatchDoc("page_links", linkId, { position: index }, dbUser.idToken)
    )
  );

  revalidatePath(`/${page.slug}`);

  return NextResponse.json({ ok: true });
}
