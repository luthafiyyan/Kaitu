"use client";

import * as React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Card } from "@/components/ui/card";

export interface AnalyticsOverviewData {
  range: string;
  totalClicks: number;
  uniqueVisitors: number;
  deviceBreakdown: { mobilePct: number; desktopPct: number; tabletPct: number };
  busiestDay: { label: string; clicks: number };
  dailySeries: Array<{ date: string; label: string; clicks: number }>;
  topLinks: Array<{ id: string; label: string; clicks: number }>;
  countries: Array<{ label: string; count: number; pct: number }>;
  referrers: Array<{ label: string; count: number; pct: number }>;
}

const RANGES = [
  { key: "7d", label: "7 hari" },
  { key: "30d", label: "30 hari" },
  { key: "90d", label: "90 hari" },
];

function HorizontalBarList({
  title,
  items,
  isPct = false,
}: {
  title: string;
  items: Array<{ label: string; value: number; display: string }>;
  isPct?: boolean;
}) {
  const maxVal = isPct
    ? 100
    : Math.max(1, ...items.map((item) => item.value));

  return (
    <Card className="flex flex-col gap-4">
      <h2 className="text-[18px] font-extrabold text-ink">{title}</h2>
      {items.length === 0 ? (
        <p className="text-[14px] text-muted">Belum ada data klik pada rentang ini.</p>
      ) : (
        <div className="flex flex-col gap-3.5">
          {items.map((item) => {
            const widthPct = Math.min(100, Math.round((item.value / maxVal) * 100));
            return (
              <div key={item.label} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 text-[14px]">
                  <span className="truncate font-semibold text-ink">{item.label}</span>
                  <span className="shrink-0 font-extrabold text-ink">
                    {item.display}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-[4px] bg-line-soft">
                  <div
                    className="h-full rounded-[4px] bg-ink"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

export function AnalyticsView({
  initialData,
}: {
  initialData: AnalyticsOverviewData;
}) {
  const [range, setRange] = React.useState(initialData.range || "7d");
  const [data, setData] = React.useState<AnalyticsOverviewData>(initialData);
  const [loading, setLoading] = React.useState(false);

  const handleRangeChange = async (nextRange: string) => {
    setRange(nextRange);
    setLoading(true);
    try {
      const res = await fetch(`/api/analytics/overview?range=${nextRange}`);
      if (res.ok) {
        const json = (await res.json()) as AnalyticsOverviewData;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[32px] font-extrabold tracking-[-0.03em] text-ink">
          Statistik
        </h1>

        <div
          className="inline-flex rounded-btn-lg border border-line bg-card p-1"
          role="group"
          aria-label="Rentang waktu statistik"
        >
          {RANGES.map((r) => {
            const active = range === r.key;
            return (
              <button
                key={r.key}
                type="button"
                onClick={() => handleRangeChange(r.key)}
                aria-pressed={active}
                className={`min-h-[44px] rounded-[10px] px-4 text-[14px] font-bold transition-colors ${
                  active ? "bg-ink text-white" : "text-text-2 hover:bg-paper"
                }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 Kartu ringkasan */}
      <div
        className={`grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 ${
          loading ? "opacity-60" : ""
        }`}
      >
        <Card size="md" className="rounded-[20px]">
          <p className="text-[14px] font-semibold text-muted">Total klik</p>
          <p className="mt-2 text-[36px] font-extrabold leading-none text-ink">
            {data.totalClicks.toLocaleString("id-ID")}
          </p>
          <p className="mt-2 text-[13px] font-semibold text-success">
            Periode {range === "90d" ? "90 hari" : range === "30d" ? "30 hari" : "7 hari"}
          </p>
        </Card>

        <Card size="md" className="rounded-[20px]">
          <p className="text-[14px] font-semibold text-muted">Pengunjung unik</p>
          <p className="mt-2 text-[36px] font-extrabold leading-none text-ink">
            {data.uniqueVisitors.toLocaleString("id-ID")}
          </p>
          <p className="mt-2 text-[13px] font-semibold text-muted">
            Berdasarkan IP anonim
          </p>
        </Card>

        <Card size="md" className="rounded-[20px]">
          <p className="text-[14px] font-semibold text-muted">Perangkat mobile</p>
          <p className="mt-2 text-[36px] font-extrabold leading-none text-ink">
            {data.deviceBreakdown.mobilePct}%
          </p>
          <p className="mt-2 text-[13px] text-muted">
            Desktop {data.deviceBreakdown.desktopPct}%, tablet{" "}
            {data.deviceBreakdown.tabletPct}%
          </p>
        </Card>

        <Card size="md" className="rounded-[20px] border-0 bg-lime text-lime-ink">
          <p className="text-[14px] font-bold">Hari tersibuk</p>
          <p className="mt-2 text-[36px] font-extrabold capitalize leading-none">
            {data.busiestDay.label}
          </p>
          <p className="mt-2 text-[13px] font-bold">
            {data.busiestDay.clicks.toLocaleString("id-ID")} klik
          </p>
        </Card>
      </div>

      {/* Grafik area Klik per hari */}
      <Card>
        <h2 className="mb-4 text-[18px] font-extrabold text-ink">Klik per hari</h2>
        <div
          className="h-[240px] w-full"
          role="img"
          aria-label={`Grafik klik per hari dengan total ${data.totalClicks} klik`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data.dailySeries}
              margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
            >
              <CartesianGrid stroke="#EFEDE6" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: "#5B6068", fontSize: 12, fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "#5B6068", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #E4E2DA",
                  borderRadius: "12px",
                  fontSize: "13px",
                }}
              />
              <Area
                type="monotone"
                dataKey="clicks"
                name="Klik"
                stroke="#14161A"
                strokeWidth={2.5}
                fill="#C8F03C"
                fillOpacity={0.5}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Tiga kartu rincian */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.3fr_1fr_1fr]">
        <HorizontalBarList
          title="Link teratas"
          items={data.topLinks.map((item) => ({
            label: item.label,
            value: item.clicks,
            display: item.clicks.toLocaleString("id-ID"),
          }))}
        />
        <HorizontalBarList
          title="Negara"
          isPct
          items={data.countries.map((item) => ({
            label: item.label,
            value: item.pct,
            display: `${item.pct}%`,
          }))}
        />
        <HorizontalBarList
          title="Sumber klik"
          isPct
          items={data.referrers.map((item) => ({
            label: item.label,
            value: item.pct,
            display: `${item.pct}%`,
          }))}
        />
      </div>
    </div>
  );
}
