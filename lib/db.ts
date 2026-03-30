import Database from "better-sqlite3";
import path from "path";
import type { Lesson, Attempt } from "./types";

const DB_PATH = path.join(process.cwd(), "data", "agent.db");

let _db: Database.Database | null = null;

function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(DB_PATH);
    _db.pragma("journal_mode = WAL");
    _db.exec(`
      CREATE TABLE IF NOT EXISTS lessons (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        domain TEXT NOT NULL,
        pattern TEXT NOT NULL,
        rule TEXT NOT NULL,
        examples TEXT DEFAULT '[]',
        times_applied INTEGER DEFAULT 0,
        times_helped INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS attempts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        run_id TEXT NOT NULL,
        problem_id TEXT NOT NULL,
        domain TEXT NOT NULL,
        correct INTEGER NOT NULL DEFAULT 0,
        confidence REAL NOT NULL DEFAULT 0,
        reasoning TEXT DEFAULT '',
        reflection TEXT,
        lessons_used TEXT DEFAULT '[]',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
  }
  return _db;
}

// Lessons
export function getAllLessons(): Lesson[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM lessons ORDER BY created_at DESC").all() as Array<Record<string, unknown>>;
  return rows.map(parseLesson);
}

export function getLessonsByDomain(domain: string): Lesson[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM lessons WHERE domain = ? ORDER BY times_helped DESC").all(domain) as Array<Record<string, unknown>>;
  return rows.map(parseLesson);
}

export function addLesson(domain: string, pattern: string, rule: string, problemId: string): Lesson {
  const db = getDb();
  const result = db.prepare(
    "INSERT INTO lessons (domain, pattern, rule, examples) VALUES (?, ?, ?, ?)"
  ).run(domain, pattern, rule, JSON.stringify([problemId]));
  return getLesson(Number(result.lastInsertRowid))!;
}

export function getLesson(id: number): Lesson | undefined {
  const db = getDb();
  const row = db.prepare("SELECT * FROM lessons WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  return row ? parseLesson(row) : undefined;
}

export function incrementLessonApplied(id: number, helped: boolean) {
  const db = getDb();
  if (helped) {
    db.prepare("UPDATE lessons SET times_applied = times_applied + 1, times_helped = times_helped + 1 WHERE id = ?").run(id);
  } else {
    db.prepare("UPDATE lessons SET times_applied = times_applied + 1 WHERE id = ?").run(id);
  }
}

export function clearLessons() {
  const db = getDb();
  db.prepare("DELETE FROM lessons").run();
}

// Attempts
export function addAttempt(attempt: Omit<Attempt, "id" | "created_at">): Attempt {
  const db = getDb();
  const result = db.prepare(
    "INSERT INTO attempts (run_id, problem_id, domain, correct, confidence, reasoning, reflection, lessons_used) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(
    attempt.run_id,
    attempt.problem_id,
    attempt.domain,
    attempt.correct ? 1 : 0,
    attempt.confidence,
    attempt.reasoning,
    attempt.reflection,
    JSON.stringify(attempt.lessons_used)
  );
  return getAttempt(Number(result.lastInsertRowid))!;
}

export function getAttempt(id: number): Attempt | undefined {
  const db = getDb();
  const row = db.prepare("SELECT * FROM attempts WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  return row ? parseAttempt(row) : undefined;
}

export function getAttemptsByRun(runId: string): Attempt[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM attempts WHERE run_id = ? ORDER BY created_at ASC").all(runId) as Array<Record<string, unknown>>;
  return rows.map(parseAttempt);
}

export function getRecentAttempts(limit: number = 10): Attempt[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM attempts ORDER BY created_at DESC LIMIT ?").all(limit) as Array<Record<string, unknown>>;
  return rows.map(parseAttempt);
}

export function getStats() {
  const db = getDb();
  const total = (db.prepare("SELECT COUNT(*) as count FROM attempts").get() as { count: number }).count;
  const correct = (db.prepare("SELECT COUNT(*) as count FROM attempts WHERE correct = 1").get() as { count: number }).count;
  const lessons = (db.prepare("SELECT COUNT(*) as count FROM lessons").get() as { count: number }).count;
  const recent = db.prepare("SELECT correct FROM attempts ORDER BY created_at DESC LIMIT 10").all() as Array<{ correct: number }>;
  const recentCorrect = recent.filter(r => r.correct === 1).length;
  return {
    total,
    correct,
    accuracy: total > 0 ? correct / total : 0,
    lessons,
    recentAccuracy: recent.length > 0 ? recentCorrect / recent.length : 0,
  };
}

function parseLesson(row: Record<string, unknown>): Lesson {
  return {
    id: row.id as number,
    domain: row.domain as string,
    pattern: row.pattern as string,
    rule: row.rule as string,
    examples: JSON.parse((row.examples as string) || "[]"),
    times_applied: row.times_applied as number,
    times_helped: row.times_helped as number,
    created_at: row.created_at as string,
  };
}

function parseAttempt(row: Record<string, unknown>): Attempt {
  return {
    id: row.id as number,
    run_id: row.run_id as string,
    problem_id: row.problem_id as string,
    domain: row.domain as string,
    correct: Boolean(row.correct),
    confidence: row.confidence as number,
    reasoning: row.reasoning as string,
    reflection: (row.reflection as string) || null,
    lessons_used: JSON.parse((row.lessons_used as string) || "[]"),
    created_at: row.created_at as string,
  };
}
