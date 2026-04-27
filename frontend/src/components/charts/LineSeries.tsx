"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { CHART_PALETTE, type ChartSeries } from "./palette";

export function LineSeries<T extends Record<string, unknown>>({
  data,
  series,
  xKey,
  height = 260
}: {
  data: T[];
  series: ChartSeries[];
  xKey: string;
  height?: number;
}) {
  if (!data || data.length === 0) {
    return <div className="empty-chart">Aucune donnee.</div>;
  }
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey={xKey} />
        <YAxis />
        <Tooltip />
        {series.map((entry, idx) => (
          <Line
            key={entry.key}
            type="monotone"
            dataKey={entry.key}
            stroke={entry.color || CHART_PALETTE[idx % CHART_PALETTE.length]}
            dot={false}
            name={entry.label || entry.key}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
