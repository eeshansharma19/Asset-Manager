"use client";

import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PortfolioAnalysis } from "@/lib/types";

const COLORS = ["#1d4ed8", "#0f766e", "#7c3aed", "#c2410c", "#475569", "#16a34a"];
const valueFormatter = (value: number | string | readonly (number | string)[] | undefined) => {
  if (typeof value === "number") return value.toLocaleString();
  if (Array.isArray(value)) return value.join(", ");
  return String(value ?? "");
};

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-4 text-sm font-semibold text-slate-700">{title}</h3>
      <div className="h-64 w-full">{children}</div>
    </div>
  );
}

export function PortfolioCharts({ analysis }: { analysis: PortfolioAnalysis }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard title="Asset Allocation">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={analysis.allocations.by_asset_class} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90}>
              {analysis.allocations.by_asset_class.map((entry, index) => (
                <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={valueFormatter} />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Sector Allocation">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={analysis.allocations.by_sector.slice(0, 8)}>
            <XAxis dataKey="name" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip formatter={valueFormatter} />
            <Bar dataKey="value" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Source Allocation">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={analysis.allocations.by_source} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90}>
              {analysis.allocations.by_source.map((entry, index) => (
                <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={valueFormatter} />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Top Holdings">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={analysis.top_holdings.slice(0, 8)} layout="vertical" margin={{ left: 35, right: 8 }}>
            <XAxis type="number" tick={{ fontSize: 10 }} />
            <YAxis type="category" dataKey="label" tick={{ fontSize: 10 }} width={130} />
            <Tooltip formatter={valueFormatter} />
            <Bar dataKey="value" fill="#0f766e" radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
