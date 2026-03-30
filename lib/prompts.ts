import type { Lesson } from "./types";

export function buildSolvePrompt(
  question: string,
  domain: string,
  lessons: Lesson[]
): string {
  const lessonContext =
    lessons.length > 0
      ? `\n\nYou have learned these lessons from past mistakes. Apply them carefully:\n${lessons
          .map(
            (l, i) =>
              `${i + 1}. [${l.domain}] Pattern: "${l.pattern}" -> Rule: "${l.rule}" (helped ${l.times_helped}/${l.times_applied} times)`
          )
          .join("\n")}\n`
      : "";

  return `You are a reasoning agent solving a ${domain} problem. Think step by step.
${lessonContext}
PROBLEM: ${question}

You MUST respond in EXACTLY this JSON format (no markdown, no code fences):
{
  "steps": [
    {"step": 1, "title": "Understanding the problem", "content": "..."},
    {"step": 2, "title": "Key information", "content": "..."},
    {"step": 3, "title": "Reasoning", "content": "..."},
    {"step": 4, "title": "Confidence and failure points", "content": "..."},
    {"step": 5, "title": "Final answer", "content": "..."}
  ],
  "answer": "your concise final answer",
  "confidence": 0.85,
  "lessons_applied": [list of lesson IDs you used, or empty array]
}

Be precise. State your confidence honestly (0.0-1.0). Identify where you might be wrong.`;
}

export function buildReflectPrompt(
  question: string,
  domain: string,
  agentAnswer: string,
  correctAnswer: string,
  reasoning: string
): string {
  return `You are a self-reflective reasoning agent. You just answered a ${domain} problem INCORRECTLY. Analyze your failure.

PROBLEM: ${question}

YOUR ANSWER: ${agentAnswer}
CORRECT ANSWER: ${correctAnswer}

YOUR REASONING WAS:
${reasoning}

Reflect deeply on where and why your reasoning went wrong. Extract a generalizable lesson.

You MUST respond in EXACTLY this JSON format (no markdown, no code fences):
{
  "where_wrong": "Identify the exact step or assumption where your reasoning diverged from the correct path",
  "why_wrong": "Explain the cognitive bias, knowledge gap, or logical error that caused the mistake",
  "pattern": "A short label for this type of error (e.g., 'confirmation bias in diagnosis', 'overlooked negation')",
  "lesson": "A clear, actionable rule to avoid this mistake in the future"
}`;
}

export function buildAutoEvalPrompt(
  question: string,
  correctAnswer: string,
  agentAnswer: string
): string {
  return `Compare these two answers to determine if they are semantically equivalent.

QUESTION: ${question}
CORRECT ANSWER: ${correctAnswer}
AGENT'S ANSWER: ${agentAnswer}

Respond with ONLY "correct" or "incorrect". Nothing else.`;
}
