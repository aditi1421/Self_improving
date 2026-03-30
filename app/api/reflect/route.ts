import { NextRequest } from "next/server";
import { detectModel, generate, parseJSON } from "@/lib/ollama";
import { buildReflectPrompt } from "@/lib/prompts";
import { addLesson } from "@/lib/db";
import type { ReflectionResult } from "@/lib/types";

export async function POST(req: NextRequest) {
  const {
    problemId,
    domain,
    question,
    agentAnswer,
    correctAnswer,
    reasoning,
  } = await req.json();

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
        send("status", { message: "Reflecting on mistake..." });

        const prompt = buildReflectPrompt(
          question,
          domain,
          agentAnswer,
          correctAnswer,
          reasoning
        );

        const raw = await generate(model, prompt);

        let reflection: ReflectionResult;
        try {
          reflection = parseJSON(raw);
        } catch {
          reflection = {
            where_wrong: raw,
            why_wrong: "Could not parse structured reflection",
            pattern: "unknown",
            lesson: "Review reasoning more carefully",
          };
        }

        send("reflection", reflection);

        // Save lesson
        const lesson = addLesson(
          domain,
          reflection.pattern,
          reflection.lesson,
          problemId
        );
        send("lesson_saved", lesson);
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
