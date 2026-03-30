import { NextRequest } from "next/server";
import { detectModel, generate, parseJSON } from "@/lib/ollama";
import {
  buildSolvePrompt,
  buildAutoEvalPrompt,
  buildReflectPrompt,
} from "@/lib/prompts";
import {
  getLessonsByDomain,
  incrementLessonApplied,
  addLesson,
  addAttempt,
} from "@/lib/db";
import type { Problem, Domain } from "@/lib/types";
import medicalData from "@/data/medical.json";
import logicData from "@/data/logic.json";
import researchData from "@/data/research.json";

const datasets: Record<Domain, Problem[]> = {
  medical: medicalData as Problem[],
  logic: logicData as Problem[],
  research: researchData as Problem[],
};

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

        const runId = `train-${Date.now()}`;
        let correctCount = 0;

        send("start", { runId, total: problems.length, domain });

        for (let i = 0; i < problems.length; i++) {
          const problem = problems[i];
          send("problem_start", {
            index: i,
            total: problems.length,
            problem_id: problem.id,
          });

          // Get lessons and solve
          const lessons = getLessonsByDomain(domain);
          const solvePrompt = buildSolvePrompt(
            problem.question,
            domain,
            lessons
          );
          const solveRaw = await generate(model, solvePrompt);

          let parsed: {
            steps?: { step: number; title: string; content: string }[];
            answer: string;
            confidence: number;
            lessons_applied?: number[];
          };

          try {
            parsed = parseJSON(solveRaw);
          } catch {
            parsed = { answer: solveRaw.substring(0, 200), confidence: 0.5 };
          }

          // Evaluate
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

          // Update lessons
          for (const lid of parsed.lessons_applied || []) {
            incrementLessonApplied(lid, correct);
          }

          // If incorrect, reflect and learn
          let lessonLearned: string | null = null;
          if (!correct) {
            const reflectPrompt = buildReflectPrompt(
              problem.question,
              domain,
              parsed.answer,
              problem.answer,
              JSON.stringify(parsed.steps || [])
            );
            const reflectRaw = await generate(model, reflectPrompt);
            try {
              const reflection = parseJSON<{
                pattern: string;
                lesson: string;
              }>(reflectRaw);
              addLesson(domain, reflection.pattern, reflection.lesson, problem.id);
              lessonLearned = reflection.lesson;
            } catch {
              // Skip if reflection parsing fails
            }
          }

          // Save attempt
          addAttempt({
            run_id: runId,
            problem_id: problem.id,
            domain: problem.domain,
            correct,
            confidence: parsed.confidence,
            reasoning: JSON.stringify(parsed.steps || []),
            reflection: null,
            lessons_used: parsed.lessons_applied || [],
          });

          const runningAccuracy = correctCount / (i + 1);

          send("problem_result", {
            index: i,
            total: problems.length,
            problem_id: problem.id,
            domain,
            question: problem.question.substring(0, 100) + "...",
            correct,
            confidence: parsed.confidence,
            answer: parsed.answer,
            correctAnswer: problem.answer,
            lesson_learned: lessonLearned,
            running_accuracy: runningAccuracy,
          });
        }

        send("complete", {
          runId,
          total: problems.length,
          correct: correctCount,
          accuracy: correctCount / problems.length,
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
