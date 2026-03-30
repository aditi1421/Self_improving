"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { fetchAllLessons, clearAllLessons } from "@/app/actions/memory";
import type { Lesson } from "@/lib/types";

export function MemorySidebar({
  activeLessonIds = [],
  refreshTrigger = 0,
}: {
  activeLessonIds?: number[];
  refreshTrigger?: number;
}) {
  const [lessons, setLessons] = useState<Lesson[]>([]);

  useEffect(() => {
    fetchAllLessons().then(setLessons);
  }, [refreshTrigger]);

  const handleClear = async () => {
    await clearAllLessons();
    setLessons([]);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-1 mb-3">
        <h3 className="text-sm font-semibold tracking-tight">
          Memory ({lessons.length} lessons)
        </h3>
        {lessons.length > 0 && (
          <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={handleClear}>
            Clear
          </Button>
        )}
      </div>
      <ScrollArea className="flex-1">
        <div className="space-y-2 pr-2">
          {lessons.length === 0 && (
            <p className="text-xs text-muted-foreground px-1">
              No lessons learned yet. The agent will accumulate lessons as it
              makes mistakes and reflects on them.
            </p>
          )}
          {lessons.map((lesson) => {
            const isActive = activeLessonIds.includes(lesson.id);
            const effectiveness =
              lesson.times_applied > 0
                ? Math.round(
                    (lesson.times_helped / lesson.times_applied) * 100
                  )
                : 0;

            return (
              <Card
                key={lesson.id}
                className={`border-border/50 ${
                  isActive
                    ? "ring-1 ring-blue-500/50 bg-blue-500/5"
                    : "bg-card/50"
                }`}
              >
                <CardContent className="p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge variant="outline" className="text-[10px]">
                      {lesson.domain}
                    </Badge>
                    {isActive && (
                      <Badge className="text-[10px] bg-blue-500/20 text-blue-400 border-blue-500/30">
                        active
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs font-mono text-muted-foreground">
                    {lesson.pattern}
                  </p>
                  <p className="text-xs">{lesson.rule}</p>
                  <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                    <span>
                      Used {lesson.times_applied}x
                    </span>
                    <span>
                      {effectiveness}% effective
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
