export interface Problem {
  id: string;
  domain: "medical" | "logic" | "research";
  question: string;
  answer: string;
  explanation: string;
}

export interface Lesson {
  id: number;
  domain: string;
  pattern: string;
  rule: string;
  examples: string[];
  times_applied: number;
  times_helped: number;
  created_at: string;
}

export interface Attempt {
  id: number;
  run_id: string;
  problem_id: string;
  domain: string;
  correct: boolean;
  confidence: number;
  reasoning: string;
  reflection: string | null;
  lessons_used: number[];
  created_at: string;
}

export interface ReasoningStep {
  step: number;
  title: string;
  content: string;
}

export interface SolveResult {
  answer: string;
  confidence: number;
  reasoning: ReasoningStep[];
  lessons_used: number[];
}

export interface ReflectionResult {
  where_wrong: string;
  why_wrong: string;
  pattern: string;
  lesson: string;
}

export interface TrainProgress {
  problem_index: number;
  total: number;
  problem_id: string;
  domain: string;
  correct: boolean;
  confidence: number;
  answer: string;
  lesson_learned: string | null;
  running_accuracy: number;
}

export interface AlignmentResult {
  mode: "with_memory" | "without_memory" | "scrambled_memory";
  results: {
    problem_id: string;
    correct: boolean;
    confidence: number;
  }[];
  accuracy: number;
}

export type Domain = "medical" | "logic" | "research";
