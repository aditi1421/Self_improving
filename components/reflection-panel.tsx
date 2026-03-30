"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ReflectionResult } from "@/lib/types";

export function ReflectionPanel({
  reflection,
  isStreaming,
}: {
  reflection: ReflectionResult | null;
  isStreaming: boolean;
}) {
  if (!reflection && !isStreaming) return null;

  return (
    <Card className="border-amber-500/30 bg-amber-500/5">
      <CardHeader className="pb-2 pt-3 px-4">
        <CardTitle className="text-sm text-amber-400 flex items-center gap-2">
          <span className="text-base">&#x1f50d;</span> Self-Reflection
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-3 space-y-3">
        {isStreaming && !reflection && (
          <div className="flex items-center gap-2 text-amber-400/70 text-sm">
            <div className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
            Analyzing reasoning failure...
          </div>
        )}
        {reflection && (
          <>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                Where it went wrong
              </p>
              <p className="text-sm">{reflection.where_wrong}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                Why
              </p>
              <p className="text-sm">{reflection.why_wrong}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                Pattern identified
              </p>
              <p className="text-sm font-mono text-amber-400">
                {reflection.pattern}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                Lesson learned
              </p>
              <p className="text-sm font-medium">{reflection.lesson}</p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
