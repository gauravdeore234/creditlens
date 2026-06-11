import firestore from '@react-native-firebase/firestore';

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
  merchant: string;
  note: string | null;
  transacted_at: string;
  created_at: string;
  is_counted: number;
}

const db = () => firestore();

// ─── Settings ────────────────────────────────────────────────────────────────

export async function getAllSettings(uid: string): Promise<{ budget_amount: number; salary_month: number }> {
  const snap = await db().collection('users').doc(uid).collection('meta').doc('settings').get();
  const nextMonth = new Date().getMonth() + 2;
  const defaultSalaryMonth = nextMonth > 12 ? 1 : nextMonth;
  if (!snap.exists) return { budget_amount: 0, salary_month: defaultSalaryMonth };
  const data = snap.data()!;
  return {
    budget_amount: data.budget_amount ?? 0,
    salary_month: data.salary_month ?? defaultSalaryMonth,
  };
}

export async function saveAllSettings(uid: string, budget_amount: number, salary_month: number) {
  await db().collection('users').doc(uid).collection('meta').doc('settings')
    .set({ budget_amount, salary_month }, { merge: true });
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

export async function getTransactionsInRange(uid: string, start: string, end: string): Promise<TxRow[]> {
  const [txSnap, cardSnap] = await Promise.all([
    db().collection('users').doc(uid).collection('transactions')
      .where('transacted_at', '>=', start)
      .where('transacted_at', '<=', end)
      .orderBy('transacted_at', 'desc')
      .get(),
    db().collection('users').doc(uid).collection('cards').get(),
  ]);

  const cardMap: Record<string, { name: string; color: string }> = {};
  cardSnap.docs.forEach(d => { cardMap[d.id] = { name: d.data().name, color: d.data().color }; });

  return txSnap.docs.map(d => {
    const data = d.data();
    const card = cardMap[data.card_id] ?? { name: 'Unknown', color: '#888888' };
    return {
      id: d.id,
      card_id: data.card_id,
      card_name: card.name,
      card_color: card.color,
      amount: data.amount,
      merchant: data.merchant,
      note: data.note ?? null,
      transacted_at: data.transacted_at,
      created_at: data.created_at,
      is_counted: data.is_counted,
    };
  });
}

export async function insertTransaction(
  uid: string, id: string, cardId: string, amount: number,
  merchant: string, note: string | null, transactedAt: string,
) {
  await db().collection('users').doc(uid).collection('transactions').doc(id).set({
    card_id: cardId, amount, merchant,
    note: note ?? null,
    transacted_at: transactedAt,
    created_at: new Date().toISOString(),
    is_counted: 1,
  });
}

export async function toggleTransaction(uid: string, id: string, isCounted: number) {
  await db().collection('users').doc(uid).collection('transactions').doc(id)
    .update({ is_counted: isCounted });
}

export async function deleteTransaction(uid: string, id: string) {
  await db().collection('users').doc(uid).collection('transactions').doc(id).delete();
}
