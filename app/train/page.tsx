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
import { ScrollArea } from "@/components/ui/scroll-area";
import { ImprovementChart } from "@/components/improvement-chart";
import { ConfidencePlot } from "@/components/confidence-plot";
import { createSSEConnection } from "@/lib/sse";
import type { Domain } from "@/lib/types";

interface ProblemResult {
  index: number;
  problem_id: string;
  domain: string;
  question: string;
  correct: boolean;
  confidence: number;
  answer: string;
  correctAnswer: string;
  lesson_learned: string | null;
  running_accuracy: number;
}

export default function TrainPage() {
  const [domain, setDomain] = useState<Domain>("logic");
  const [count, setCount] = useState(10);
  const [isTraining, setIsTraining] = useState(false);
  const [results, setResults] = useState<ProblemResult[]>([]);
  const [chartData, setChartData] = useState<
    { index: number; accuracy: number; correct: boolean }[]
  >([]);
  const [calibrationData, setCalibrationData] = useState<
    { confidence: number; correct: boolean }[]
  >([]);
  const [summary, setSummary] = useState<{
    total: number;
    correct: number;
    accuracy: number;
  } | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleTrain = useCallback(() => {
    setResults([]);
    setChartData([]);
    setCalibrationData([]);
    setSummary(null);
    setError(null);
    setIsTraining(true);
    setCurrentIndex(0);

    createSSEConnection("/api/train", { domain, count }, {
      problem_start: (data: unknown) =>
        setCurrentIndex((data as { index: number }).index + 1),
      problem_result: (data: unknown) => {
        const d = data as ProblemResult;
        setResults((prev) => [...prev, d]);
        setChartData((prev) => [
          ...prev,
          {
            index: d.index + 1,
            accuracy: d.running_accuracy,
            correct: d.correct,
          },
        ]);
        setCalibrationData((prev) => [
          ...prev,
          { confidence: d.confidence, correct: d.correct },
        ]);
      },
      complete: (data: unknown) =>
        setSummary(data as { total: number; correct: number; accuracy: number }),
      error: (data: unknown) => setError((data as { message: string }).message),
      done: () => setIsTraining(false),
    });
  }, [domain, count]);

  return (
    <div className="max-w-7xl mx-auto w-full p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Training Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Run the agent through batches of problems and watch it improve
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
              <SelectItem value="20">20 problems</SelectItem>
              <SelectItem value="30">30 problems</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={handleTrain} disabled={isTraining}>
            {isTraining
              ? `Training ${currentIndex}/${count}...`
              : "Start Training"}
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

      <div className="grid grid-cols-3 gap-6">
        {/* Improvement Chart */}
        <Card className="col-span-2 border-border/50 bg-card/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Improvement Curve</CardTitle>
          </CardHeader>
          <CardContent>
            <ImprovementChart data={chartData} />
          </CardContent>
        </Card>

        {/* Confidence Plot */}
        <Card className="border-border/50 bg-card/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Confidence Calibration</CardTitle>
          </CardHeader>
          <CardContent>
            <ConfidencePlot data={calibrationData} />
          </CardContent>
        </Card>
      </div>

      {summary && (
        <Card className="border-border/50 bg-card/50">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div>
                <p className="text-2xl font-semibold font-mono">
                  {Math.round(summary.accuracy * 100)}%
                </p>
                <p className="text-xs text-muted-foreground">Final Accuracy</p>
              </div>
              <div>
                <p className="text-2xl font-semibold font-mono">
                  {summary.correct}/{summary.total}
                </p>
                <p className="text-xs text-muted-foreground">Correct</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Live Problem Feed */}
      <Card className="border-border/50 bg-card/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Problem Feed</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-80">
            <div className="space-y-2">
              {results.length === 0 && !isTraining && (
                <p className="text-sm text-muted-foreground">
                  Start training to see results
                </p>
              )}
              {results.map((r, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 p-3 rounded-md border border-border/30 bg-background/50"
                >
                  <Badge
                    className={`mt-0.5 shrink-0 ${
                      r.correct
                        ? "bg-green-500/20 text-green-400"
                        : "bg-red-500/20 text-red-400"
                    }`}
                  >
                    {r.correct ? "+" : "-"}
                  </Badge>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground truncate">
                      {r.question}
                    </p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs font-mono text-muted-foreground">
                        Conf: {Math.round(r.confidence * 100)}%
                      </span>
                      <span className="text-xs font-mono text-muted-foreground">
                        Acc: {Math.round(r.running_accuracy * 100)}%
                      </span>
                      {r.lesson_learned && (
                        <span className="text-xs text-amber-400 truncate">
                          Learned: {r.lesson_learned.substring(0, 60)}...
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {isTraining && (
                <div className="flex items-center gap-2 text-muted-foreground text-sm p-3">
                  <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                  Processing problem {currentIndex}/{count}...
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
