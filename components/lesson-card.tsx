"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { Lesson } from "@/lib/types";

export function LessonCard({
  lesson,
  onClick,
}: {
  lesson: Lesson;
  onClick?: () => void;
}) {
  const effectiveness =
    lesson.times_applied > 0
      ? Math.round((lesson.times_helped / lesson.times_applied) * 100)
      : 0;

  return (
    <Card
      className={`border-border/50 bg-card/50 ${onClick ? "cursor-pointer hover:bg-card/80 transition-colors" : ""}`}
      onClick={onClick}
    >
      <CardContent className="p-4 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {lesson.domain}
            </Badge>
            <span className="text-xs text-muted-foreground font-mono">
              #{lesson.id}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant="secondary"
              className={`text-xs ${
                effectiveness >= 70
                  ? "bg-green-500/10 text-green-400"
                  : effectiveness >= 40
                  ? "bg-amber-500/10 text-amber-400"
                  : "bg-red-500/10 text-red-400"
              }`}
            >
              {effectiveness}% effective
            </Badge>
            <span className="text-xs text-muted-foreground">
              {lesson.times_applied}x used
            </span>
          </div>
        </div>
        <p className="text-sm font-mono text-muted-foreground">
          Pattern: {lesson.pattern}
        </p>
        <p className="text-sm">{lesson.rule}</p>
        <p className="text-xs text-muted-foreground">
          {new Date(lesson.created_at).toLocaleString()}
        </p>
      </CardContent>
    </Card>
  );
}
