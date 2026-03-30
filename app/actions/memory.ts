"use server";

import {
  getAllLessons,
  getLessonsByDomain,
  addLesson,
  clearLessons,
  incrementLessonApplied,
  getStats,
} from "@/lib/db";
import type { Lesson } from "@/lib/types";

export async function fetchAllLessons(): Promise<Lesson[]> {
  return getAllLessons();
}

export async function fetchLessonsByDomain(domain: string): Promise<Lesson[]> {
  return getLessonsByDomain(domain);
}

export async function createLesson(
  domain: string,
  pattern: string,
  rule: string,
  problemId: string
): Promise<Lesson> {
  return addLesson(domain, pattern, rule, problemId);
}

export async function clearAllLessons(): Promise<void> {
  clearLessons();
}

export async function updateLessonEffectiveness(
  id: number,
  helped: boolean
): Promise<void> {
  incrementLessonApplied(id, helped);
}

export async function fetchStats() {
  return getStats();
}
