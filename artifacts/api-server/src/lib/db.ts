import Database from "better-sqlite3";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.resolve(__dirname, "../../../../blueprint.db");

export const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS auth (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    password_hash TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS finance_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    description TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT NOT NULL DEFAULT 'Uncategorized',
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS weekly_reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    week_of TEXT NOT NULL,
    wins TEXT,
    challenges TEXT,
    priorities TEXT,
    energy_level INTEGER CHECK (energy_level BETWEEN 1 AND 10),
    overall_score INTEGER CHECK (overall_score BETWEEN 1 AND 10),
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS shares (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company TEXT NOT NULL,
    ticker TEXT NOT NULL DEFAULT '',
    shares_count REAL NOT NULL DEFAULT 0,
    avg_cost REAL NOT NULL DEFAULT 0,
    current_price REAL,
    sector TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS decisions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    context TEXT,
    options TEXT DEFAULT '[]',
    chosen_option TEXT,
    rationale TEXT,
    expected_outcome TEXT,
    actual_outcome TEXT,
    tags TEXT DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'decided', 'revisited')),
    date TEXT NOT NULL DEFAULT (date('now')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    date TEXT NOT NULL,
    time TEXT,
    description TEXT,
    category TEXT NOT NULL DEFAULT 'general',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Safe migrations — each wrapped in try/catch so re-runs are idempotent
const migrations = [
  // CEO Review fields
  "ALTER TABLE weekly_reviews ADD COLUMN biggest_win TEXT",
  "ALTER TABLE weekly_reviews ADD COLUMN biggest_mistake TEXT",
  "ALTER TABLE weekly_reviews ADD COLUMN biggest_lesson TEXT",
  "ALTER TABLE weekly_reviews ADD COLUMN biggest_opportunity TEXT",
  "ALTER TABLE weekly_reviews ADD COLUMN biggest_risk TEXT",
  "ALTER TABLE weekly_reviews ADD COLUMN one_priority TEXT",
  "ALTER TABLE weekly_reviews ADD COLUMN ceo_notes TEXT",
  // Ownership journey fields
  "ALTER TABLE shares ADD COLUMN ownership_pct REAL",
  "ALTER TABLE shares ADD COLUMN target_ownership_pct REAL",
  "ALTER TABLE shares ADD COLUMN company_valuation REAL",
  "ALTER TABLE shares ADD COLUMN purchase_price REAL",
  "ALTER TABLE shares ADD COLUMN installment_plan TEXT",
  "ALTER TABLE shares ADD COLUMN monthly_payment REAL",
  "ALTER TABLE shares ADD COLUMN timeline_months INTEGER",
  "ALTER TABLE shares ADD COLUMN meetings TEXT",
  "ALTER TABLE shares ADD COLUMN documents TEXT",
  // Decisions
  "ALTER TABLE decisions ADD COLUMN lessons_learned TEXT",
];

for (const sql of migrations) {
  try { db.exec(sql); } catch { /* column already exists */ }
}

export default db;
