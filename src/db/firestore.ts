import firestore from '@react-native-firebase/firestore';
import { currentMonthKey } from '../utils/cycle';

export interface CardRow {
  id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface TxRow {
  id: string;
  card_id: string;
  card_name: string;
  card_color: string;
  amount: number;
  amount_expr: string | null; // original BODMAS expression typed; null for legacy rows
  merchant: string;
  expense_type: string; // sub-category; falls back to merchant for legacy rows
  note: string | null;
  payable_month: string; // YYYY-MM
  created_at: string;
  is_counted: number;
}

export interface BucketRow {
  id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface ExpenseTypeRow {
  id: string;
  name: string;
  bucket_id: string | null; // null ⇒ Unbucketed
  created_at: string;
}

const db = () => firestore();

// ─── Settings ────────────────────────────────────────────────────────────────

export async function getAllSettings(uid: string): Promise<{ budget_amount: number; selected_month: string }> {
  const snap = await db().collection('users').doc(uid).collection('meta').doc('settings').get();
  if (!snap.exists) return { budget_amount: 0, selected_month: currentMonthKey() };
  const data = snap.data()!;
  return {
    budget_amount: data.budget_amount ?? 0,
    selected_month: data.selected_month ?? currentMonthKey(),
  };
}

export async function saveBudget(uid: string, budget_amount: number) {
  await db().collection('users').doc(uid).collection('meta').doc('settings')
    .set({ budget_amount }, { merge: true });
}

export async function saveSelectedMonth(uid: string, selected_month: string) {
  await db().collection('users').doc(uid).collection('meta').doc('settings')
    .set({ selected_month }, { merge: true });
}

// ─── Cards ───────────────────────────────────────────────────────────────────

export async function getCards(uid: string): Promise<CardRow[]> {
  const snap = await db().collection('users').doc(uid).collection('cards')
    .orderBy('created_at', 'asc').get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as CardRow));
}

export async function insertCard(uid: string, id: string, name: string, color: string) {
  await db().collection('users').doc(uid).collection('cards').doc(id)
    .set({ name, color, created_at: new Date().toISOString() });
}

export async function updateCard(uid: string, id: string, name: string, color: string) {
  await db().collection('users').doc(uid).collection('cards').doc(id).update({ name, color });
}

export async function deleteCard(uid: string, id: string) {
  const txSnap = await db().collection('users').doc(uid).collection('transactions')
    .where('card_id', '==', id).get();
  await Promise.all(txSnap.docs.map(d => d.ref.delete()));
  await db().collection('users').doc(uid).collection('cards').doc(id).delete();
}

// ─── Transactions ─────────────────────────────────────────────────────────────

// Fetch every transaction for the user, with card name/color joined in.
// Filtering by payable month is done client-side (personal-scale data), which
// avoids composite-index setup and gracefully handles legacy rows.
export async function getAllTransactions(uid: string): Promise<TxRow[]> {
  const [txSnap, cardSnap] = await Promise.all([
    db().collection('users').doc(uid).collection('transactions')
      .orderBy('created_at', 'desc').get(),
    db().collection('users').doc(uid).collection('cards').get(),
  ]);

  const cardMap: Record<string, { name: string; color: string }> = {};
  cardSnap.docs.forEach(d => { cardMap[d.id] = { name: d.data().name, color: d.data().color }; });

  return txSnap.docs.map(d => {
    const data = d.data();
    const card = cardMap[data.card_id] ?? { name: 'Unknown', color: '#888888' };
    // Legacy rows stored an exact transacted_at instead of a payable_month.
    const payable = data.payable_month
      ?? (typeof data.transacted_at === 'string' ? data.transacted_at.slice(0, 7) : null)
      ?? (typeof data.created_at === 'string' ? data.created_at.slice(0, 7) : '');
    // Legacy rows only have a free-text merchant; treat it as the expense type.
    const expenseType = data.expense_type ?? data.merchant ?? '';
    return {
      id: d.id,
      card_id: data.card_id,
      card_name: card.name,
      card_color: card.color,
      amount: data.amount,
      amount_expr: data.amount_expr ?? null,
      merchant: data.merchant ?? '',
      expense_type: expenseType,
      note: data.note ?? null,
      payable_month: payable,
      created_at: data.created_at,
      is_counted: data.is_counted,
    };
  });
}

export async function insertTransaction(
  uid: string, id: string, cardId: string, amount: number,
  expenseType: string, note: string | null, payableMonth: string,
  amountExpr: string | null = null,
) {
  await db().collection('users').doc(uid).collection('transactions').doc(id).set({
    card_id: cardId, amount,
    amount_expr: amountExpr ?? null,
    expense_type: expenseType,
    merchant: expenseType, // mirror for back-compat with legacy merchant reads
    note: note ?? null,
    payable_month: payableMonth,
    created_at: new Date().toISOString(),
    is_counted: 1,
  });
}

export async function updateTransaction(
  uid: string, id: string,
  fields: { cardId: string; amount: number; expenseType: string; note: string | null; payableMonth: string; amountExpr: string | null },
) {
  await db().collection('users').doc(uid).collection('transactions').doc(id).update({
    card_id: fields.cardId,
    amount: fields.amount,
    amount_expr: fields.amountExpr ?? null,
    expense_type: fields.expenseType,
    merchant: fields.expenseType, // mirror for back-compat with legacy merchant reads
    note: fields.note ?? null,
    payable_month: fields.payableMonth,
  });
}

export async function toggleTransaction(uid: string, id: string, isCounted: number) {
  await db().collection('users').doc(uid).collection('transactions').doc(id)
    .update({ is_counted: isCounted });
}

export async function deleteTransaction(uid: string, id: string) {
  await db().collection('users').doc(uid).collection('transactions').doc(id).delete();
}

// ─── Buckets ──────────────────────────────────────────────────────────────────

export async function getBuckets(uid: string): Promise<BucketRow[]> {
  const snap = await db().collection('users').doc(uid).collection('buckets')
    .orderBy('created_at', 'asc').get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as BucketRow));
}

export async function insertBucket(uid: string, id: string, name: string, color: string) {
  await db().collection('users').doc(uid).collection('buckets').doc(id)
    .set({ name, color, created_at: new Date().toISOString() });
}

export async function updateBucket(uid: string, id: string, name: string, color: string) {
  await db().collection('users').doc(uid).collection('buckets').doc(id).update({ name, color });
}

// Deleting a bucket unmaps (does not delete) its expense types.
export async function deleteBucket(uid: string, id: string) {
  const typeSnap = await db().collection('users').doc(uid).collection('expense_types')
    .where('bucket_id', '==', id).get();
  await Promise.all(typeSnap.docs.map(d => d.ref.update({ bucket_id: null })));
  await db().collection('users').doc(uid).collection('buckets').doc(id).delete();
}

// ─── Expense types ────────────────────────────────────────────────────────────

export async function getExpenseTypes(uid: string): Promise<ExpenseTypeRow[]> {
  const snap = await db().collection('users').doc(uid).collection('expense_types')
    .orderBy('created_at', 'asc').get();
  return snap.docs.map(d => ({ id: d.id, ...d.data(), bucket_id: d.data().bucket_id ?? null } as ExpenseTypeRow));
}

export async function insertExpenseType(uid: string, id: string, name: string, bucketId: string | null) {
  await db().collection('users').doc(uid).collection('expense_types').doc(id)
    .set({ name, bucket_id: bucketId ?? null, created_at: new Date().toISOString() });
}

export async function setExpenseTypeBucket(uid: string, id: string, bucketId: string | null) {
  await db().collection('users').doc(uid).collection('expense_types').doc(id)
    .update({ bucket_id: bucketId ?? null });
}

// Rename an expense type and rewrite matching transactions (name is the join key).
export async function renameExpenseType(uid: string, id: string, oldName: string, newName: string) {
  await db().collection('users').doc(uid).collection('expense_types').doc(id).update({ name: newName });
  const txSnap = await db().collection('users').doc(uid).collection('transactions')
    .where('expense_type', '==', oldName).get();
  await Promise.all(txSnap.docs.map(d => d.ref.update({ expense_type: newName, merchant: newName })));
}

export async function deleteExpenseType(uid: string, id: string) {
  await db().collection('users').doc(uid).collection('expense_types').doc(id).delete();
}

// One-time (idempotent) seed: turn distinct transaction expense types (merchant
// fallback) into expense_type docs so legacy spends show up in the picker / mapping.
export async function seedExpenseTypesFromTransactions(uid: string): Promise<boolean> {
  const [txs, existing] = await Promise.all([getAllTransactions(uid), getExpenseTypes(uid)]);
  const known = new Set(existing.map(e => e.name));
  const missing = new Set<string>();
  for (const t of txs) {
    const name = (t.expense_type ?? '').trim();
    if (name && !known.has(name)) missing.add(name);
  }
  if (missing.size === 0) return false;
  const batch = db().batch();
  for (const name of missing) {
    const ref = db().collection('users').doc(uid).collection('expense_types').doc();
    batch.set(ref, { name, bucket_id: null, created_at: new Date().toISOString() });
  }
  await batch.commit();
  return true;
}
