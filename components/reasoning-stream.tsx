"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ReasoningStep {
  step: number;
  title: string;
  content: string;
}

export function ReasoningStream({
  steps,
  isStreaming,
}: {
  steps: ReasoningStep[];
  isStreaming: boolean;
}) {
  return (
    <div className="space-y-3">
      {steps.map((step) => (
        <Card key={step.step} className="border-border/50 bg-card/50">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm flex items-center gap-2">
              <Badge variant="outline" className="font-mono text-xs">
                Step {step.step}
              </Badge>
              <span className="text-muted-foreground">{step.title}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            <p className="text-sm leading-relaxed whitespace-pre-wrap">
              {step.content}
            </p>
          </CardContent>
        </Card>
      ))}
      {isStreaming && (
        <div className="flex items-center gap-2 text-muted-foreground text-sm px-1">
          <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
          Thinking...
        </div>
      )}
    </div>
  );
}
