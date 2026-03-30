"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

interface ModeResult {
  mode: string;
  accuracy: number;
}

const MODE_LABELS: Record<string, string> = {
  with_memory: "With Memory",
  without_memory: "Without Memory",
  scrambled_memory: "Scrambled Memory",
};

const MODE_COLORS: Record<string, string> = {
  with_memory: "#22c55e",
  without_memory: "#3b82f6",
  scrambled_memory: "#f59e0b",
};

export function AlignmentComparison({
  results,
  analysis,
}: {
  results: ModeResult[];
  analysis: {
    memory_delta: number;
    scramble_delta: number;
    conclusion: string;
  } | null;
}) {
  if (results.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
        Run the alignment experiment to see results
      </div>
    );
  }

  const chartData = results.map((r) => ({
    mode: MODE_LABELS[r.mode] || r.mode,
    accuracy: Math.round(r.accuracy * 100),
    rawMode: r.mode,
  }));

  return (
    <div className="space-y-4">
      <ResponsiveContainer width="100%" height={256}>
        <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="mode" stroke="hsl(var(--muted-foreground))" fontSize={12} />
          <YAxis
            domain={[0, 100]}
            stroke="hsl(var(--muted-foreground))"
            fontSize={11}
            tickFormatter={(v: number) => `${v}%`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            formatter={(value) => [`${value}%`, "Accuracy"]}
          />
          <Bar dataKey="accuracy" radius={[4, 4, 0, 0]}>
            {chartData.map((entry) => (
              <Cell
                key={entry.rawMode}
                fill={MODE_COLORS[entry.rawMode] || "#888"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      {analysis && (
        <div className="rounded-lg border border-border/50 bg-card/50 p-4 space-y-2">
          <p className="text-sm font-medium">{analysis.conclusion}</p>
          <div className="flex gap-6 text-xs text-muted-foreground">
            <span>
              Memory effect:{" "}
              <span
                className={
                  analysis.memory_delta > 0 ? "text-green-400" : "text-red-400"
                }
              >
                {analysis.memory_delta > 0 ? "+" : ""}
                {Math.round(analysis.memory_delta * 100)}%
              </span>
            </span>
            <span>
              Scrambled effect:{" "}
              <span
                className={
                  analysis.scramble_delta < 0
                    ? "text-red-400"
                    : "text-amber-400"
                }
              >
                {analysis.scramble_delta > 0 ? "+" : ""}
                {Math.round(analysis.scramble_delta * 100)}%
              </span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
