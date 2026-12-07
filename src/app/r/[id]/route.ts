import { after, NextResponse } from "next/server";
import { recordClick } from "@/lib/analytics";
import { fsGetDoc } from "@/lib/firestore";
import { validateTargetUrl } from "@/lib/security";
import type { FsPageLink } from "@/app/api/page/links/route";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  const link = await fsGetDoc<Omit<FsPageLink, "id">>("page_links", id);
  if (!link || !link.isActive) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const check = validateTargetUrl(link.url);
  if (!check.valid || !check.url) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const headersCopy = new Headers(request.headers);
  after(async () => {
    await recordClick({
      linkType: "page_link",
      linkId: link.id,
      headersList: headersCopy,
    });
  });

  return NextResponse.redirect(check.url, 302);
}
