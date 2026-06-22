import { getDb } from './index';

// ─── Settings ────────────────────────────────────────────────────────────────

export function getSetting(key: string): string | null {
  return getDb().getFirstSync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key])?.value ?? null;
}

export function setSetting(key: string, value: string) {
  getDb().runSync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value]);
}

export function getAllSettings(): { budget_amount: number; salary_month: number } {
  const rows = getDb().getAllSync<{ key: string; value: string }>('SELECT key, value FROM settings');
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;

  const nextMonth = new Date().getMonth() + 2;
  const defaultSalaryMonth = nextMonth > 12 ? 1 : nextMonth;

  return {
    budget_amount: parseFloat(map.budget_amount ?? '0') || 0,
    salary_month: parseInt(map.salary_month ?? String(defaultSalaryMonth), 10),
  };
}

// ─── Cards ───────────────────────────────────────────────────────────────────

export interface CardRow {
  id: string;
  name: string;
  color: string;
  created_at: string;
}

export function getCards(): CardRow[] {
  return getDb().getAllSync<CardRow>('SELECT * FROM cards ORDER BY created_at ASC');
}

export function insertCard(id: string, name: string, color: string) {
  getDb().runSync('INSERT INTO cards (id, name, color) VALUES (?, ?, ?)', [id, name, color]);
}

export function updateCard(id: string, name: string, color: string) {
  getDb().runSync('UPDATE cards SET name = ?, color = ? WHERE id = ?', [name, color, id]);
}

export function deleteCard(id: string) {
  const db = getDb();
  db.runSync('DELETE FROM transactions WHERE card_id = ?', [id]);
  db.runSync('DELETE FROM cards WHERE id = ?', [id]);
}

// ─── Transactions ─────────────────────────────────────────────────────────────

export interface TxRow {
  id: string;
  card_id: string;
  card_name: string;
  card_color: string;
  amount: number;
  merchant: string;
  note: string | null;
  transacted_at: string;
  created_at: string;
  is_counted: number;
}

export function getTransactionsInRange(start: string, end: string): TxRow[] {
  return getDb().getAllSync<TxRow>(`
    SELECT t.*, c.name as card_name, c.color as card_color
    FROM transactions t JOIN cards c ON t.card_id = c.id
    WHERE t.transacted_at >= ? AND t.transacted_at <= ?
    ORDER BY t.transacted_at DESC
  `, [start, end]);
}

export function insertTransaction(
  id: string, cardId: string, amount: number,
  merchant: string, note: string | null, transactedAt: string
) {
  getDb().runSync(
    'INSERT INTO transactions (id, card_id, amount, merchant, note, transacted_at) VALUES (?, ?, ?, ?, ?, ?)',
    [id, cardId, amount, merchant, note ?? null, transactedAt]
  );
}

export function toggleTransaction(id: string, isCounted: number) {
  getDb().runSync('UPDATE transactions SET is_counted = ? WHERE id = ?', [isCounted, id]);
}

export function deleteTransaction(id: string) {
  getDb().runSync('DELETE FROM transactions WHERE id = ?', [id]);
}
