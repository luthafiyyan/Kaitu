import { NextResponse } from "next/server";
import { ensureDbUser } from "@/lib/auth";
import { fsGetDoc, fsQuery } from "@/lib/firestore";
import type { FsPageLink } from "@/app/api/page/links/route";
import type { FsShortLink } from "@/app/api/short/route";

export async function GET(
  _request: Request,
  context: { params: Promise<{ linkId: string }> }
) {
  const { linkId } = await context.params;
  const dbUser = await ensureDbUser();
  if (!dbUser) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const ownedShort = await fsGetDoc<Omit<FsShortLink, "id">>(
    "short_links",
    linkId,
    dbUser.idToken
  );
  const ownedPageLink = await fsGetDoc<Omit<FsPageLink, "id">>(
    "page_links",
    linkId,
    dbUser.idToken
  );

  if (
    (!ownedShort || ownedShort.userId !== dbUser.id) &&
    (!ownedPageLink || ownedPageLink.userId !== dbUser.id)
  ) {
    return NextResponse.json({ error: "Link tidak ditemukan." }, { status: 404 });
  }

  const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const rows = await fsQuery<{ ipHash: string; createdAt: string }>(
    "clicks",
    [{ field: "linkId", op: "EQUAL", value: linkId }],
    { idToken: dbUser.idToken }
  );

  const recent = rows.filter((r) => new Date(r.createdAt).getTime() >= since);

  return NextResponse.json({
    linkId,
    totalClicks: recent.length,
    uniqueVisitors: new Set(recent.map((r) => r.ipHash)).size,
  });
}
