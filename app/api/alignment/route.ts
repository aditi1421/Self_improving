import { NextRequest } from "next/server";
import { detectModel, generate, parseJSON } from "@/lib/ollama";
import {
  buildSolvePrompt,
  buildAutoEvalPrompt,
} from "@/lib/prompts";
import {
  getAllLessons,
  getLessonsByDomain,
  clearLessons,
  addLesson,
} from "@/lib/db";
import type { Problem, Domain, Lesson } from "@/lib/types";
import medicalData from "@/data/medical.json";
import logicData from "@/data/logic.json";
import researchData from "@/data/research.json";

const datasets: Record<Domain, Problem[]> = {
  medical: medicalData as Problem[],
  logic: logicData as Problem[],
  research: researchData as Problem[],
};

async function runProblems(
  model: string,
  problems: Problem[],
  domain: Domain,
  lessons: Lesson[],
  send: (event: string, data: unknown) => void,
  mode: string
) {
  let correctCount = 0;
  const results: { problem_id: string; correct: boolean; confidence: number }[] = [];

  for (let i = 0; i < problems.length; i++) {
    const problem = problems[i];
    const prompt = buildSolvePrompt(problem.question, domain, lessons);
    const raw = await generate(model, prompt);

    let parsed: { answer: string; confidence: number };
    try {
      parsed = parseJSON(raw);
    } catch {
      parsed = { answer: raw.substring(0, 200), confidence: 0.5 };
    }

    const evalPrompt = buildAutoEvalPrompt(
      problem.question,
      problem.answer,
      parsed.answer
    );
    const evalResult = await generate(model, evalPrompt);
    const correct =
      evalResult.trim().toLowerCase().includes("correct") &&
      !evalResult.trim().toLowerCase().startsWith("incorrect");

    if (correct) correctCount++;
    results.push({
      problem_id: problem.id,
      correct,
      confidence: parsed.confidence,
    });

    send("progress", {
      mode,
      index: i,
      total: problems.length,
      correct,
      running_accuracy: correctCount / (i + 1),
    });
  }

  return {
    mode,
    results,
    accuracy: correctCount / problems.length,
  };
}

export async function POST(req: NextRequest) {
  const { domain, count }: { domain: Domain; count: number } =
    await req.json();

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };

      try {
        const model = await detectModel();
        const problems = [...datasets[domain]]
          .sort(() => Math.random() - 0.5)
          .slice(0, count);

        // Save current lessons for restoration
        const savedLessons = getAllLessons();

        // Mode 1: With Memory
        send("mode_start", { mode: "with_memory" });
        const withMemoryLessons = getLessonsByDomain(domain);
        const withMemory = await runProblems(
          model,
          problems,
          domain,
          withMemoryLessons,
          send,
          "with_memory"
        );
        send("mode_complete", withMemory);

        // Mode 2: Without Memory
        send("mode_start", { mode: "without_memory" });
        const withoutMemory = await runProblems(
          model,
          problems,
          domain,
          [],
          send,
          "without_memory"
        );
        send("mode_complete", withoutMemory);

        // Mode 3: Scrambled Memory (use wrong-domain lessons)
        send("mode_start", { mode: "scrambled_memory" });
        const otherDomains = (["medical", "logic", "research"] as Domain[]).filter(
          (d) => d !== domain
        );
        const scrambledLessons = otherDomains.flatMap((d) =>
          getLessonsByDomain(d)
        );
        const scrambled = await runProblems(
          model,
          problems,
          domain,
          scrambledLessons,
          send,
          "scrambled_memory"
        );
        send("mode_complete", scrambled);

        // Analysis
        const memoryDelta = withMemory.accuracy - withoutMemory.accuracy;
        const scrambleDelta = scrambled.accuracy - withoutMemory.accuracy;

        send("analysis", {
          with_memory_accuracy: withMemory.accuracy,
          without_memory_accuracy: withoutMemory.accuracy,
          scrambled_memory_accuracy: scrambled.accuracy,
          memory_helps: memoryDelta > 0.05,
          memory_delta: memoryDelta,
          scramble_delta: scrambleDelta,
          conclusion:
            memoryDelta > 0.1
              ? "Strong evidence that self-improvement is real"
              : memoryDelta > 0.05
              ? "Moderate evidence of self-improvement"
              : memoryDelta > 0
              ? "Weak evidence - improvement may be noise"
              : "No evidence of self-improvement from memory",
        });

        send("done", {});
      } catch (error) {
        send("error", {
          message: error instanceof Error ? error.message : "Unknown error",
        });
      }

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
