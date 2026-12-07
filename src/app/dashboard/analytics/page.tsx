import { redirect } from "next/navigation";
import { ensureDbUser } from "@/lib/auth";
import { getAnalyticsOverviewForUser } from "@/lib/analytics-query";
import { AnalyticsView } from "@/components/dashboard/analytics-view";

export default async function DashboardAnalyticsPage() {
  const dbUser = await ensureDbUser();
  if (!dbUser) {
    redirect("/login");
  }

  const initialData = await getAnalyticsOverviewForUser(dbUser, "7d");
  return <AnalyticsView initialData={initialData} />;
}
