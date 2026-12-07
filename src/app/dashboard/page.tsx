import { redirect } from "next/navigation";
import { DEFAULT_THEMES } from "@/db/constants";
import type { ThemeConfig } from "@/db/schema";
import { ensureDbUser, getUserPrimaryPage } from "@/lib/auth";
import { fsQuery } from "@/lib/firestore";
import type { FsPageLink } from "@/app/api/page/links/route";
import { LinksEditor, type DashboardLinkItem } from "@/components/dashboard/links-editor";

export default async function DashboardLinksPage() {
  const dbUser = await ensureDbUser();
  if (!dbUser || !dbUser.username) {
    redirect("/login");
  }

  const page = await getUserPrimaryPage(dbUser.id, dbUser.idToken);
  let initialLinks: DashboardLinkItem[] = [];
  let themeConfig: Partial<ThemeConfig> = {};

  if (page) {
    const rawLinks = await fsQuery<Omit<FsPageLink, "id">>(
      "page_links",
      [{ field: "pageId", op: "EQUAL", value: page.id }],
      { idToken: dbUser.idToken }
    );
    rawLinks.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

    initialLinks = await Promise.all(
      rawLinks.map(async (l) => {
        const clickDocs = await fsQuery(
          "clicks",
          [
            { field: "linkType", op: "EQUAL", value: "page_link" },
            { field: "linkId", op: "EQUAL", value: l.id },
          ],
          { idToken: dbUser.idToken }
        );
        return {
          id: l.id,
          title: l.title,
          url: l.url,
          isActive: l.isActive,
          isFeatured: l.isFeatured,
          position: l.position,
          clickCount: clickDocs.length,
        };
      })
    );

    const presetIdx = page.themeId?.startsWith("preset-")
      ? Number(page.themeId.replace("preset-", ""))
      : 0;
    const baseTheme = DEFAULT_THEMES[presetIdx]?.config || DEFAULT_THEMES[0].config;
    themeConfig = { ...baseTheme, ...(page.customCss || {}) };
  }

  return (
    <LinksEditor
      initialLinks={initialLinks}
      user={{
        name: dbUser.name,
        username: dbUser.username,
        bio: dbUser.bio,
        avatarUrl: dbUser.avatarUrl,
        socialLinks: dbUser.socialLinks,
        hideBranding: dbUser.hideBranding,
      }}
      theme={themeConfig}
    />
  );
}
