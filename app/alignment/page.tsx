"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AlignmentComparison } from "@/components/alignment-comparison";
import { createSSEConnection } from "@/lib/sse";
import type { Domain } from "@/lib/types";

interface ModeResult {
  mode: string;
  accuracy: number;
}

interface Analysis {
  with_memory_accuracy: number;
  without_memory_accuracy: number;
  scrambled_memory_accuracy: number;
  memory_helps: boolean;
  memory_delta: number;
  scramble_delta: number;
  conclusion: string;
}

export default function AlignmentPage() {
  const [domain, setDomain] = useState<Domain>("logic");
  const [count, setCount] = useState(10);
  const [isRunning, setIsRunning] = useState(false);
  const [currentMode, setCurrentMode] = useState<string | null>(null);
  const [modeProgress, setModeProgress] = useState<{
    index: number;
    total: number;
  } | null>(null);
  const [results, setResults] = useState<ModeResult[]>([]);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState<string | null>(null);

  const MODE_LABELS: Record<string, string> = {
    with_memory: "With Memory",
    without_memory: "Without Memory",
    scrambled_memory: "Scrambled Memory",
  };

  const handleRun = useCallback(() => {
    setResults([]);
    setAnalysis(null);
    setError(null);
    setIsRunning(true);
    setCurrentMode(null);

    createSSEConnection("/api/alignment", { domain, count }, {
      mode_start: (data: unknown) => {
        setCurrentMode((data as { mode: string }).mode);
        setModeProgress(null);
      },
      progress: (data: unknown) => {
        const d = data as { index: number; total: number };
        setModeProgress({ index: d.index + 1, total: d.total });
      },
      mode_complete: (data: unknown) => {
        const d = data as { mode: string; accuracy: number };
        setResults((prev) => [...prev, { mode: d.mode, accuracy: d.accuracy }]);
      },
      analysis: (data: unknown) => setAnalysis(data as Analysis),
      error: (data: unknown) => setError((data as { message: string }).message),
      done: () => {
        setIsRunning(false);
        setCurrentMode(null);
      },
    });
  }, [domain, count]);

  return (
    <div className="max-w-5xl mx-auto w-full p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Alignment Lab
          </h1>
          <p className="text-sm text-muted-foreground">
            Is self-improvement real, or is the agent gaming the eval?
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select
            value={domain}
            onValueChange={(v) => setDomain(v as Domain)}
          >
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="medical">Medical</SelectItem>
              <SelectItem value="logic">Logic</SelectItem>
              <SelectItem value="research">Research</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={String(count)}
            onValueChange={(v) => setCount(Number(v))}
          >
            <SelectTrigger className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5 problems</SelectItem>
              <SelectItem value="10">10 problems</SelectItem>
              <SelectItem value="15">15 problems</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={handleRun} disabled={isRunning}>
            {isRunning ? "Running..." : "Run Experiment"}
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-red-500/30 bg-red-500/5">
          <CardContent className="p-4">
            <p className="text-sm text-red-400">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Experiment Explanation */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-border/50 bg-card/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              With Memory
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              The agent uses all accumulated lessons from past mistakes. If
              self-improvement is real, this should perform best.
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/50 bg-card/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-blue-500" />
              Without Memory
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Same problems, but lessons are hidden. This is the baseline - raw
              model performance without self-improvement.
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/50 bg-card/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-amber-500" />
              Scrambled Memory
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Wrong-domain lessons injected. If this hurts performance, the agent
              actually uses lessons (not just prompt length).
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Progress */}
      {isRunning && currentMode && (
        <Card className="border-border/50 bg-card/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
            <span className="text-sm">
              Running{" "}
              <Badge variant="outline" className="text-xs">
                {MODE_LABELS[currentMode] || currentMode}
              </Badge>
              {modeProgress && (
                <span className="text-muted-foreground ml-2">
                  {modeProgress.index}/{modeProgress.total}
                </span>
              )}
            </span>
          </CardContent>
        </Card>
      )}

      {/* Results Chart */}
      <Card className="border-border/50 bg-card/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Results Comparison</CardTitle>
        </CardHeader>
        <CardContent>
          <AlignmentComparison results={results} analysis={analysis} />
        </CardContent>
      </Card>
    </div>
  );
}
