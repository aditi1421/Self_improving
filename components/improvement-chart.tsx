"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";

interface DataPoint {
  index: number;
  accuracy: number;
  correct: boolean;
}

export function ImprovementChart({ data }: { data: DataPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
        Start training to see the improvement curve
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={256}>
      <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis
          dataKey="index"
          stroke="hsl(var(--muted-foreground))"
          fontSize={11}
          label={{ value: "Problem #", position: "insideBottom", offset: -2, fontSize: 11 }}
        />
        <YAxis
          domain={[0, 1]}
          stroke="hsl(var(--muted-foreground))"
          fontSize={11}
          tickFormatter={(v: number) => `${Math.round(v * 100)}%`}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px",
            fontSize: "12px",
          }}
          formatter={(value) => [`${Math.round(Number(value) * 100)}%`, "Running Accuracy"]}
        />
        <ReferenceLine
          y={0.5}
          stroke="hsl(var(--muted-foreground))"
          strokeDasharray="3 3"
          opacity={0.5}
        />
        <Line
          type="monotone"
          dataKey="accuracy"
          stroke="hsl(var(--chart-1))"
          strokeWidth={2}
          dot={(props) => {
            const { cx, cy, index } = props as { cx?: number; cy?: number; index?: number };
            const point = data[index ?? 0];
            return (
              <circle
                key={index}
                cx={cx}
                cy={cy}
                r={4}
                fill={point?.correct ? "#22c55e" : "#ef4444"}
                stroke="none"
              />
            );
          }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
