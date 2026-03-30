"use client";

import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";

interface CalibrationPoint {
  confidence: number;
  actual: number;
  count: number;
}

export function ConfidencePlot({
  data,
}: {
  data: { confidence: number; correct: boolean }[];
}) {
  if (data.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
        No data yet
      </div>
    );
  }

  // Bin by confidence ranges
  const bins: Record<number, { total: number; correct: number }> = {};
  for (const d of data) {
    const bin = Math.round(d.confidence * 10) / 10;
    if (!bins[bin]) bins[bin] = { total: 0, correct: 0 };
    bins[bin].total++;
    if (d.correct) bins[bin].correct++;
  }

  const points: CalibrationPoint[] = Object.entries(bins).map(
    ([conf, { total, correct }]) => ({
      confidence: parseFloat(conf),
      actual: correct / total,
      count: total,
    })
  );

  return (
    <ResponsiveContainer width="100%" height={192}>
      <ScatterChart margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis
          dataKey="confidence"
          domain={[0, 1]}
          stroke="hsl(var(--muted-foreground))"
          fontSize={11}
          tickFormatter={(v: number) => `${Math.round(v * 100)}%`}
          label={{ value: "Stated Confidence", position: "insideBottom", offset: -2, fontSize: 11 }}
        />
        <YAxis
          dataKey="actual"
          domain={[0, 1]}
          stroke="hsl(var(--muted-foreground))"
          fontSize={11}
          tickFormatter={(v: number) => `${Math.round(v * 100)}%`}
          label={{ value: "Actual Accuracy", angle: -90, position: "insideLeft", fontSize: 11 }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px",
            fontSize: "12px",
          }}
          formatter={(value, name) => [
            `${Math.round(Number(value) * 100)}%`,
            name === "actual" ? "Actual Accuracy" : String(name),
          ]}
        />
        <ReferenceLine
          segment={[
            { x: 0, y: 0 },
            { x: 1, y: 1 },
          ]}
          stroke="hsl(var(--muted-foreground))"
          strokeDasharray="3 3"
          opacity={0.5}
        />
        <Scatter data={points} fill="hsl(var(--chart-2))" />
      </ScatterChart>
    </ResponsiveContainer>
  );
}
