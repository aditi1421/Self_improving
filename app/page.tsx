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
import { ReasoningStream } from "@/components/reasoning-stream";
import { ReflectionPanel } from "@/components/reflection-panel";
import { MemorySidebar } from "@/components/memory-sidebar";
import { StatsBar } from "@/components/stats-bar";
import { createSSEConnection } from "@/lib/sse";
import type { Domain, Problem, ReflectionResult } from "@/lib/types";

import medicalData from "@/data/medical.json";
import logicData from "@/data/logic.json";
import researchData from "@/data/research.json";

const datasets: Record<Domain, Problem[]> = {
  medical: medicalData as Problem[],
  logic: logicData as Problem[],
  research: researchData as Problem[],
};

export default function WorkspacePage() {
  const [domain, setDomain] = useState<Domain>("logic");
  const [selectedProblem, setSelectedProblem] = useState<Problem | null>(null);
  const [customProblem, setCustomProblem] = useState("");
  const [steps, setSteps] = useState<
    { step: number; title: string; content: string }[]
  >([]);
  const [isSolving, setIsSolving] = useState(false);
  const [isReflecting, setIsReflecting] = useState(false);
  const [result, setResult] = useState<{
    answer: string;
    confidence: number;
    correct: boolean;
    correctAnswer: string;
    attemptId: number;
  } | null>(null);
  const [reflection, setReflection] = useState<ReflectionResult | null>(null);
  const [activeLessonIds, setActiveLessonIds] = useState<number[]>([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("");

  const handleSolve = useCallback(() => {
    const problem: Problem = selectedProblem || {
      id: `custom-${Date.now()}`,
      domain,
      question: customProblem,
      answer: "unknown",
      explanation: "",
    };

    setSteps([]);
    setResult(null);
    setReflection(null);
    setError(null);
    setIsSolving(true);
    setActiveLessonIds([]);

    createSSEConnection("/api/solve", { problem }, {
      status: (data: unknown) => setStatus((data as { message: string }).message),
      step: (data: unknown) =>
        setSteps((prev) => [
          ...prev,
          data as { step: number; title: string; content: string },
        ]),
      lessons_used: (data: unknown) =>
        setActiveLessonIds((data as { ids: number[] }).ids),
      result: (data: unknown) => {
        setResult(
          data as {
            answer: string;
            confidence: number;
            correct: boolean;
            correctAnswer: string;
            attemptId: number;
          }
        );
        setRefreshTrigger((p) => p + 1);
      },
      error: (data: unknown) => setError((data as { message: string }).message),
      done: () => {
        setIsSolving(false);
        setStatus("");
      },
    });
  }, [selectedProblem, domain, customProblem]);

  const handleReflect = useCallback(() => {
    if (!result || !selectedProblem) return;
    setIsReflecting(true);
    setReflection(null);

    const reasoning = steps.map((s) => `${s.title}: ${s.content}`).join("\n");

    createSSEConnection("/api/reflect", {
      problemId: selectedProblem.id,
      domain: selectedProblem.domain,
      question: selectedProblem.question,
      agentAnswer: result.answer,
      correctAnswer: result.correctAnswer,
      reasoning,
    }, {
      status: (data: unknown) => setStatus((data as { message: string }).message),
      reflection: (data: unknown) => setReflection(data as ReflectionResult),
      lesson_saved: () => setRefreshTrigger((p) => p + 1),
      error: (data: unknown) => setError((data as { message: string }).message),
      done: () => {
        setIsReflecting(false);
        setStatus("");
      },
    });
  }, [result, selectedProblem, steps]);

  const handleRandomProblem = () => {
    const problems = datasets[domain];
    const random = problems[Math.floor(Math.random() * problems.length)];
    setSelectedProblem(random);
    setCustomProblem("");
    setSteps([]);
    setResult(null);
    setReflection(null);
  };

  return (
    <div className="flex flex-col flex-1">
      <div className="flex-1 flex">
        {/* Left: Problem + Reasoning */}
        <div className="flex-1 border-r border-border/50 flex flex-col">
          <div className="p-6 border-b border-border/50 space-y-4">
            <div className="flex items-center gap-3">
              <Select
                value={domain}
                onValueChange={(v) => {
                  setDomain(v as Domain);
                  setSelectedProblem(null);
                }}
              >
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="medical">Medical</SelectItem>
                  <SelectItem value="logic">Logic</SelectItem>
                  <SelectItem value="research">Research</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={handleRandomProblem}>
                Random Problem
              </Button>
              <Button
                onClick={handleSolve}
                disabled={isSolving || (!selectedProblem && !customProblem)}
                size="sm"
              >
                {isSolving ? "Solving..." : "Solve"}
              </Button>
            </div>

            {selectedProblem ? (
              <Card className="bg-card/50 border-border/50">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline">{selectedProblem.domain}</Badge>
                    <span className="text-xs text-muted-foreground font-mono">
                      {selectedProblem.id}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed">
                    {selectedProblem.question}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <textarea
                value={customProblem}
                onChange={(e) => setCustomProblem(e.target.value)}
                placeholder="Or type a custom problem..."
                className="w-full h-24 rounded-md border border-border/50 bg-card/30 px-4 py-3 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-ring"
              />
            )}
          </div>

          <ScrollArea className="flex-1 p-6">
            <div className="space-y-4">
              {status && (
                <p className="text-xs text-muted-foreground">{status}</p>
              )}
              {error && (
                <Card className="border-red-500/30 bg-red-500/5">
                  <CardContent className="p-4">
                    <p className="text-sm text-red-400">{error}</p>
                  </CardContent>
                </Card>
              )}

              <ReasoningStream steps={steps} isStreaming={isSolving} />

              {result && (
                <Card
                  className={`${
                    result.correct
                      ? "border-green-500/30 bg-green-500/5"
                      : "border-red-500/30 bg-red-500/5"
                  }`}
                >
                  <CardHeader className="pb-2 pt-3 px-4">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Badge
                        className={
                          result.correct
                            ? "bg-green-500/20 text-green-400"
                            : "bg-red-500/20 text-red-400"
                        }
                      >
                        {result.correct ? "Correct" : "Incorrect"}
                      </Badge>
                      <span className="text-muted-foreground font-mono text-xs">
                        Confidence: {Math.round(result.confidence * 100)}%
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-3 space-y-2">
                    <div>
                      <p className="text-xs text-muted-foreground">Agent&apos;s Answer:</p>
                      <p className="text-sm">{result.answer}</p>
                    </div>
                    {!result.correct && (
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Correct Answer:
                        </p>
                        <p className="text-sm text-green-400">
                          {result.correctAnswer}
                        </p>
                      </div>
                    )}
                    {!result.correct && !reflection && !isReflecting && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleReflect}
                        className="mt-2"
                      >
                        Reflect on Mistake
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}

              <ReflectionPanel
                reflection={reflection}
                isStreaming={isReflecting}
              />
            </div>
          </ScrollArea>
        </div>

        {/* Right: Memory Sidebar */}
        <div className="w-80 p-4 flex flex-col">
          <MemorySidebar
            activeLessonIds={activeLessonIds}
            refreshTrigger={refreshTrigger}
          />
        </div>
      </div>

      <StatsBar refreshTrigger={refreshTrigger} />
    </div>
  );
}
