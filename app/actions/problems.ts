"use server";

import type { Problem, Domain } from "@/lib/types";
import medicalData from "@/data/medical.json";
import logicData from "@/data/logic.json";
import researchData from "@/data/research.json";

const datasets: Record<Domain, Problem[]> = {
  medical: medicalData as Problem[],
  logic: logicData as Problem[],
  research: researchData as Problem[],
};

export async function getProblems(domain: Domain): Promise<Problem[]> {
  return datasets[domain] || [];
}

export async function getProblem(id: string): Promise<Problem | undefined> {
  for (const problems of Object.values(datasets)) {
    const found = problems.find((p) => p.id === id);
    if (found) return found;
  }
  return undefined;
}

export async function getRandomProblems(
  domain: Domain,
  count: number
): Promise<Problem[]> {
  const all = datasets[domain] || [];
  const shuffled = [...all].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
