import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import { DEFAULT_THEMES } from "@/db/constants";
import type { ThemeConfig } from "@/db/schema";
import type { DbPage, DbUser } from "@/lib/auth";
import { recordClick } from "@/lib/analytics";
import { appConfig } from "@/lib/env";
import { fsGetDoc, fsQuery } from "@/lib/firestore";
import { validateTargetUrl } from "@/lib/security";
import type { FsPageLink } from "@/app/api/page/links/route";
import type { FsShortLink } from "@/app/api/short/route";
import { PublicBioView } from "@/components/bio/public-bio-view";
import { PasswordGate } from "@/components/short/password-gate";

export const revalidate = 60;

async function findBioPage(slug: string) {
  const pageList = await fsQuery<Omit<DbPage, "id">>(
    "pages",
    [
      { field: "slug", op: "EQUAL", value: slug },
      { field: "isPublished", op: "EQUAL", value: true },
    ],
    { limit: 1 }
  );

  const page = pageList[0];
  if (!page) return null;

  const user = await fsGetDoc<Omit<DbUser, "id" | "idToken">>("users", page.userId);
  if (!user) return null;

  const rawLinks = await fsQuery<Omit<FsPageLink, "id">>(
    "page_links",
    [
      { field: "pageId", op: "EQUAL", value: page.id },
      { field: "isActive", op: "EQUAL", value: true },
    ]
  );
  rawLinks.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

  const links = rawLinks.map((l) => ({
    id: l.id,
    title: l.title,
    url: l.url,
    isFeatured: l.isFeatured,
  }));

  const presetIdx = page.themeId?.startsWith("preset-")
    ? Number(page.themeId.replace("preset-", ""))
    : 0;
  const baseTheme: ThemeConfig =
    DEFAULT_THEMES[presetIdx]?.config || DEFAULT_THEMES[0].config;

  const mergedTheme: ThemeConfig = {
    ...baseTheme,
    ...(page.customCss || {}),
  };

  return { page, user, links, theme: mergedTheme };
}

export async function generateMetadata(context: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await context.params;
  const normalized = slug.toLowerCase();

  const bioData = await findBioPage(normalized);
  if (!bioData) {
    return {
      title: appConfig.name,
    };
  }

  const title = bioData.user.name || `@${normalized}`;
  const description =
    bioData.user.bio || `Kumpulan link resmi ${title} di ${appConfig.name}.`;

  return {
    title,
    description,
    openGraph: {
      title: `${title} | ${appConfig.name}`,
      description,
      url: `${appConfig.url}/${normalized}`,
      type: "profile",
    },
  };
}

export default async function SlugPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  const normalized = slug.toLowerCase();

  // 1. Cek short link terlebih dahulu
  const shortRows = await fsQuery<Omit<FsShortLink, "id">>(
    "short_links",
    [
      { field: "slug", op: "EQUAL", value: normalized },
      { field: "isActive", op: "EQUAL", value: true },
    ],
    { limit: 1 }
  );

  const shortLink = shortRows[0];
  if (shortLink) {
    const isExpired =
      shortLink.expiresAt && new Date(shortLink.expiresAt).getTime() < Date.now();
    if (isExpired) {
      notFound();
    }

    if (shortLink.passwordHash) {
      return <PasswordGate slug={shortLink.slug} />;
    }

    const urlCheck = validateTargetUrl(shortLink.targetUrl);
    if (!urlCheck.valid || !urlCheck.url) {
      notFound();
    }

    const reqHeaders = new Headers(await headers());
    after(async () => {
      await recordClick({
        linkType: "short_link",
        linkId: shortLink.id,
        headersList: reqHeaders,
      });
    });

    redirect(urlCheck.url);
  }

  // 2. Cek halaman bio publik
  const bioData = await findBioPage(normalized);
  if (!bioData) {
    notFound();
  }

  return (
    <PublicBioView
      name={bioData.user.name}
      username={bioData.page.slug}
      bio={bioData.user.bio || ""}
      avatarUrl={bioData.user.avatarUrl}
      socialLinks={bioData.user.socialLinks}
      links={bioData.links}
      theme={bioData.theme}
      hideBranding={Boolean(bioData.user.hideBranding)}
    />
  );
}
