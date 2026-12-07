import { NextResponse } from "next/server";
import { ensureDbUser } from "@/lib/auth";
import { getAnalyticsOverviewForUser } from "@/lib/analytics-query";

export async function GET(request: Request) {
  const dbUser = await ensureDbUser();
  if (!dbUser) {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const rangeParam = searchParams.get("range") || "7d";
  const data = await getAnalyticsOverviewForUser(dbUser, rangeParam);

  return NextResponse.json(data);
}
