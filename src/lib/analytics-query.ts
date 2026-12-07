import { getUserPrimaryPage, type DbUser } from "@/lib/auth";
import { fsQuery } from "@/lib/firestore";
import type { FsPageLink } from "@/app/api/page/links/route";
import type { FsShortLink } from "@/app/api/short/route";
import type { AnalyticsOverviewData } from "@/components/dashboard/analytics-view";

interface FsClick {
  id: string;
  linkType: string;
  linkId: string;
  ipHash: string;
  country: string;
  device: string;
  referrer: string;
  createdAt: string;
}

export async function getAnalyticsOverviewForUser(
  dbUser: DbUser,
  rangeParam: string
): Promise<AnalyticsOverviewData> {
  const days = rangeParam === "90d" ? 90 : rangeParam === "30d" ? 30 : 7;
  const since = new Date();
  since.setDate(since.getDate() - (days - 1));
  since.setHours(0, 0, 0, 0);

  const page = await getUserPrimaryPage(dbUser.id, dbUser.idToken);
  const userPageLinks = page
    ? await fsQuery<Omit<FsPageLink, "id">>(
        "page_links",
        [{ field: "pageId", op: "EQUAL", value: page.id }],
        { idToken: dbUser.idToken }
      )
    : [];

  const userShortLinks = await fsQuery<Omit<FsShortLink, "id">>(
    "short_links",
    [{ field: "userId", op: "EQUAL", value: dbUser.id }],
    { idToken: dbUser.idToken }
  );

  const linkLabelMap = new Map<string, string>();
  for (const pl of userPageLinks) linkLabelMap.set(pl.id, pl.title);
  for (const sl of userShortLinks) linkLabelMap.set(sl.id, sl.slug);

  const allLinkIds = Array.from(linkLabelMap.keys());
  if (allLinkIds.length === 0) {
    return {
      range: rangeParam,
      totalClicks: 0,
      uniqueVisitors: 0,
      deviceBreakdown: { mobilePct: 0, desktopPct: 0, tabletPct: 0 },
      busiestDay: { label: "-", clicks: 0 },
      dailySeries: [],
      topLinks: [],
      countries: [],
      referrers: [],
    };
  }

  const clickBatches = await Promise.all(
    allLinkIds.map((linkId) =>
      fsQuery<Omit<FsClick, "id">>(
        "clicks",
        [{ field: "linkId", op: "EQUAL", value: linkId }],
        { idToken: dbUser.idToken }
      )
    )
  );

  const rows = clickBatches
    .flat()
    .filter((r) => new Date(r.createdAt).getTime() >= since.getTime());

  const totalClicks = rows.length;
  const uniqueVisitors = new Set(rows.map((r) => r.ipHash)).size;

  let mobile = 0;
  let desktop = 0;
  let tablet = 0;
  const dayCounts = new Map<string, number>();
  const linkCounts = new Map<string, number>();
  const countryCounts = new Map<string, number>();
  const referrerCounts = new Map<string, number>();

  for (let i = 0; i < days; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    dayCounts.set(d.toISOString().slice(0, 10), 0);
  }

  for (const row of rows) {
    if (row.device === "mobile") mobile += 1;
    else if (row.device === "tablet") tablet += 1;
    else desktop += 1;

    const dateKey = new Date(row.createdAt).toISOString().slice(0, 10);
    dayCounts.set(dateKey, (dayCounts.get(dateKey) || 0) + 1);
    linkCounts.set(row.linkId, (linkCounts.get(row.linkId) || 0) + 1);
    countryCounts.set(row.country, (countryCounts.get(row.country) || 0) + 1);
    referrerCounts.set(row.referrer, (referrerCounts.get(row.referrer) || 0) + 1);
  }

  const mobilePct = totalClicks ? Math.round((mobile / totalClicks) * 100) : 0;
  const desktopPct = totalClicks ? Math.round((desktop / totalClicks) * 100) : 0;
  const tabletPct = totalClicks ? Math.max(0, 100 - mobilePct - desktopPct) : 0;

  const weekdayFormatter = new Intl.DateTimeFormat("id-ID", { weekday: "short" });
  const fullDayFormatter = new Intl.DateTimeFormat("id-ID", { weekday: "long" });

  let busiest = { label: "-", clicks: 0 };
  const dailySeries = Array.from(dayCounts.entries()).map(([dateStr, count]) => {
    const dt = new Date(`${dateStr}T00:00:00Z`);
    const label =
      days <= 7
        ? weekdayFormatter.format(dt)
        : `${dt.getUTCDate()}/${dt.getUTCMonth() + 1}`;
    if (count > busiest.clicks) {
      busiest = { label: fullDayFormatter.format(dt), clicks: count };
    }
    return { date: dateStr, label, clicks: count };
  });

  const topLinks = Array.from(linkCounts.entries())
    .map(([id, count]) => ({
      id,
      label: linkLabelMap.get(id) || "Link",
      clicks: count,
    }))
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 5);

  const countries = Array.from(countryCounts.entries())
    .map(([label, count]) => ({
      label,
      count,
      pct: totalClicks ? Math.round((count / totalClicks) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const referrers = Array.from(referrerCounts.entries())
    .map(([label, count]) => ({
      label,
      count,
      pct: totalClicks ? Math.round((count / totalClicks) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return {
    range: rangeParam,
    totalClicks,
    uniqueVisitors,
    deviceBreakdown: { mobilePct, desktopPct, tabletPct },
    busiestDay: busiest,
    dailySeries,
    topLinks,
    countries,
    referrers,
  };
}
