import { redirect } from "next/navigation";
import { DEFAULT_THEMES } from "@/db/constants";
import { ensureDbUser, getUserPrimaryPage } from "@/lib/auth";
import { fsQuery } from "@/lib/firestore";
import type { FsPageLink } from "@/app/api/page/links/route";
import { AppearanceEditor } from "@/components/dashboard/appearance-editor";

export default async function DashboardAppearancePage() {
  const dbUser = await ensureDbUser();
  if (!dbUser || !dbUser.username) {
    redirect("/login");
  }

  const page = await getUserPrimaryPage(dbUser.id, dbUser.idToken);
  const presetThemes = DEFAULT_THEMES.map((t, idx) => ({
    id: `preset-${idx}`,
    name: t.name,
    config: t.config,
  }));

  const rawLinks = page
    ? await fsQuery<Omit<FsPageLink, "id">>(
        "page_links",
        [{ field: "pageId", op: "EQUAL", value: page.id }],
        { idToken: dbUser.idToken }
      )
    : [];
  rawLinks.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

  const links = rawLinks.map((l) => ({
    id: l.id,
    title: l.title,
    url: l.url,
    isActive: l.isActive,
    isFeatured: l.isFeatured,
  }));

  return (
    <AppearanceEditor
      themes={presetThemes}
      initialThemeId={page?.themeId ?? "preset-0"}
      initialCustomCss={page?.customCss ?? {}}
      user={{
        name: dbUser.name,
        username: dbUser.username,
        bio: dbUser.bio,
        avatarUrl: dbUser.avatarUrl,
        socialLinks: dbUser.socialLinks,
        hideBranding: dbUser.hideBranding,
      }}
      links={links}
    />
  );
}
