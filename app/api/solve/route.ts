import { NextRequest } from "next/server";
import { detectModel, generate, parseJSON } from "@/lib/ollama";
import { buildSolvePrompt, buildAutoEvalPrompt } from "@/lib/prompts";
import { getLessonsByDomain, incrementLessonApplied, addAttempt } from "@/lib/db";
import type { Problem } from "@/lib/types";

export async function POST(req: NextRequest) {
  const { problem, runId = "manual" }: { problem: Problem; runId?: string } =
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
        send("status", { message: "Model detected: " + model });

        // Get relevant lessons
        const lessons = getLessonsByDomain(problem.domain);
        if (lessons.length > 0) {
          send("lessons_used", {
            ids: lessons.map((l) => l.id),
            count: lessons.length,
          });
        }

        // Build prompt and generate
        const prompt = buildSolvePrompt(
          problem.question,
          problem.domain,
          lessons
        );
        send("status", { message: "Reasoning..." });

        const raw = await generate(model, prompt);

        let parsed: {
          steps: { step: number; title: string; content: string }[];
          answer: string;
          confidence: number;
          lessons_applied?: number[];
        };

        try {
          parsed = parseJSON(raw);
        } catch {
          // If parsing fails, create a simple response
          parsed = {
            steps: [
              { step: 1, title: "Raw Response", content: raw },
            ],
            answer: raw.substring(0, 200),
            confidence: 0.5,
            lessons_applied: [],
          };
        }

        // Stream each step
        for (const step of parsed.steps) {
          send("step", step);
        }

        // Auto-evaluate
        send("status", { message: "Evaluating answer..." });
        const evalPrompt = buildAutoEvalPrompt(
          problem.question,
          problem.answer,
          parsed.answer
        );
        const evalResult = await generate(model, evalPrompt);
        const correct = evalResult.trim().toLowerCase().includes("correct")
          && !evalResult.trim().toLowerCase().startsWith("incorrect");

        // Update lesson effectiveness
        const lessonsApplied = parsed.lessons_applied || [];
        for (const lessonId of lessonsApplied) {
          incrementLessonApplied(lessonId, correct);
        }

        // Save attempt
        const attempt = addAttempt({
          run_id: runId,
          problem_id: problem.id,
          domain: problem.domain,
          correct,
          confidence: parsed.confidence,
          reasoning: JSON.stringify(parsed.steps),
          reflection: null,
          lessons_used: lessonsApplied,
        });

        send("result", {
          answer: parsed.answer,
          confidence: parsed.confidence,
          correct,
          correctAnswer: problem.answer,
          attemptId: attempt.id,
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
