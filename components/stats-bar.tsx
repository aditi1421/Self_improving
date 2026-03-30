"use client";

import { useEffect, useState } from "react";
import { fetchStats } from "@/app/actions/memory";

export function StatsBar({ refreshTrigger = 0 }: { refreshTrigger?: number }) {
  const [stats, setStats] = useState({
    total: 0,
    correct: 0,
    accuracy: 0,
    lessons: 0,
    recentAccuracy: 0,
  });

  useEffect(() => {
    fetchStats().then(setStats);
  }, [refreshTrigger]);

  const items = [
    { label: "Problems Solved", value: stats.total },
    {
      label: "Overall Accuracy",
      value: stats.total > 0 ? `${Math.round(stats.accuracy * 100)}%` : "--",
    },
    {
      label: "Last 10 Accuracy",
      value:
        stats.total > 0
          ? `${Math.round(stats.recentAccuracy * 100)}%`
          : "--",
    },
    { label: "Lessons Learned", value: stats.lessons },
  ];

  return (
    <div className="border-t border-border/50 bg-card/30 px-6 py-3">
      <div className="flex items-center justify-between max-w-4xl mx-auto">
        {items.map((item) => (
          <div key={item.label} className="text-center">
            <p className="text-lg font-semibold font-mono">{item.value}</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
              {item.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
