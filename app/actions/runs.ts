"use server";

import { addAttempt, getAttemptsByRun, getRecentAttempts } from "@/lib/db";
import type { Attempt } from "@/lib/types";

export async function saveAttempt(
  attempt: Omit<Attempt, "id" | "created_at">
): Promise<Attempt> {
  return addAttempt(attempt);
}

export async function fetchAttemptsByRun(runId: string): Promise<Attempt[]> {
  return getAttemptsByRun(runId);
}

export async function fetchRecentAttempts(
  limit: number = 10
): Promise<Attempt[]> {
  return getRecentAttempts(limit);
}
