import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { DEFAULT_TAGS } from '@rumbo/core';
import * as schema from './schema.js';

export type RumboDatabase = BetterSQLite3Database<typeof schema>;

export function createSqliteDatabase(dbPath = 'rumbo.db'): {
  sqlite: Database.Database;
  db: RumboDatabase;
} {
  const sqlite = new Database(dbPath);
  sqlite.pragma('foreign_keys = ON');
  sqlite.pragma('journal_mode = WAL');

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS tags (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      color TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      module TEXT,
      status TEXT NOT NULL,
      cadence TEXT,
      target_count INTEGER,
      tag_ids_json TEXT NOT NULL DEFAULT '[]',
      sub_goals_json TEXT NOT NULL DEFAULT '[]',
      plan_json TEXT,
      clarity TEXT,
      commitment_why TEXT,
      if_then_plan TEXT,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS relations (
      id TEXT PRIMARY KEY,
      from_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
      to_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
      kind TEXT NOT NULL,
      shared_resource TEXT,
      note TEXT
    );

    CREATE TABLE IF NOT EXISTS cycle_logs (
      id TEXT PRIMARY KEY,
      goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
      period TEXT NOT NULL,
      outcome TEXT NOT NULL,
      progress_count INTEGER,
      diagnosis_json TEXT
    );

    CREATE TABLE IF NOT EXISTS cycle_plan_states (
      goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
      period TEXT NOT NULL,
      template_id_override TEXT,
      custom_active_days_json TEXT,
      custom_blocks_json TEXT,
      completed_block_ids_json TEXT NOT NULL DEFAULT '[]',
      PRIMARY KEY (goal_id, period)
    );

    CREATE TABLE IF NOT EXISTS progress_entries (
      id TEXT PRIMARY KEY,
      goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      weight_kg REAL,
      note TEXT,
      photo_url TEXT,
      photo_storage_path TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS goal_benchmarks (
      id TEXT PRIMARY KEY,
      goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      unit TEXT NOT NULL DEFAULT 'kg',
      entries_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS goal_resources (
      id TEXT PRIMARY KEY,
      goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
      block_id TEXT,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT,
      url TEXT,
      storage_path TEXT,
      mime_type TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS focus_sessions (
      id TEXT PRIMARY KEY,
      goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
      sub_goal_id TEXT,
      task_title TEXT NOT NULL,
      mode TEXT NOT NULL,
      planned_duration_sec INTEGER NOT NULL,
      actual_duration_sec INTEGER NOT NULL,
      estimated_blocks INTEGER,
      outcome TEXT NOT NULL,
      annul_reason TEXT,
      interruptions_json TEXT NOT NULL DEFAULT '[]',
      started_at TEXT NOT NULL,
      ended_at TEXT NOT NULL
    );
  `);

  // Safe additive migrations for existing SQLite databases
  const goalColumns = sqlite.prepare('PRAGMA table_info(goals)').all() as Array<{
    name: string;
  }>;
  if (!goalColumns.some((col) => col.name === 'sub_goals_json')) {
    sqlite.exec(
      "ALTER TABLE goals ADD COLUMN sub_goals_json TEXT NOT NULL DEFAULT '[]';",
    );
  }
  if (!goalColumns.some((col) => col.name === 'plan_json')) {
    sqlite.exec('ALTER TABLE goals ADD COLUMN plan_json TEXT;');
  }
  if (!goalColumns.some((col) => col.name === 'module')) {
    sqlite.exec('ALTER TABLE goals ADD COLUMN module TEXT;');
  }

  const db = drizzle(sqlite, { schema });

  const existingTags = db.select().from(schema.tagsTable).all();
  if (existingTags.length === 0) {
    db.insert(schema.tagsTable).values([...DEFAULT_TAGS]).run();
  }

  return { sqlite, db };
}
