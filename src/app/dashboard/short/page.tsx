import { redirect } from "next/navigation";
import { ensureDbUser } from "@/lib/auth";
import { fsQuery } from "@/lib/firestore";
import type { FsShortLink } from "@/app/api/short/route";
import {
  ShortUrlManager,
  type ShortLinkItem,
} from "@/components/dashboard/short-manager";

export default async function DashboardShortPage() {
  const dbUser = await ensureDbUser();
  if (!dbUser) {
    redirect("/login");
  }

  const rows = await fsQuery<Omit<FsShortLink, "id">>(
    "short_links",
    [{ field: "userId", op: "EQUAL", value: dbUser.id }],
    { idToken: dbUser.idToken }
  );

  rows.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const initialLinks: ShortLinkItem[] = await Promise.all(
    rows.map(async (r) => {
      const clickDocs = await fsQuery(
        "clicks",
        [
          { field: "linkType", op: "EQUAL", value: "short_link" },
          { field: "linkId", op: "EQUAL", value: r.id },
        ],
        { idToken: dbUser.idToken }
      );
      return {
        id: r.id,
        slug: r.slug,
        targetUrl: r.targetUrl,
        hasPassword: Boolean(r.passwordHash),
        expiresAt: r.expiresAt || null,
        isActive: r.isActive,
        createdAt: r.createdAt,
        clickCount: clickDocs.length,
      };
    })
  );

  return <ShortUrlManager initialLinks={initialLinks} />;
}
