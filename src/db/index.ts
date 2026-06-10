import * as SQLite from 'expo-sqlite';

let _db: SQLite.SQLiteDatabase | null = null;

export function getDb(): SQLite.SQLiteDatabase {
  if (!_db) _db = SQLite.openDatabaseSync('creditlens.db');
  return _db;
}

export function initDb() {
  const db = getDb();
  db.execSync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cards (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT '#6C63FF',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      card_id TEXT NOT NULL,
      amount REAL NOT NULL,
      merchant TEXT NOT NULL,
      note TEXT,
      transacted_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      is_counted INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (card_id) REFERENCES cards(id)
    );
  `);

  // Seed default settings if first launch
  const count = db.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM settings')?.c ?? 0;
  if (count === 0) {
    db.runSync("INSERT INTO settings VALUES ('budget_amount', '0')");
    db.runSync("INSERT INTO settings VALUES ('cycle_start_day', '2')");
  }
}
