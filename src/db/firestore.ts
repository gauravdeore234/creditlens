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
  merchant: string;
  note: string | null;
  payable_month: string; // YYYY-MM
  created_at: string;
  is_counted: number;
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
    return {
      id: d.id,
      card_id: data.card_id,
      card_name: card.name,
      card_color: card.color,
      amount: data.amount,
      merchant: data.merchant,
      note: data.note ?? null,
      payable_month: payable,
      created_at: data.created_at,
      is_counted: data.is_counted,
    };
  });
}

export async function insertTransaction(
  uid: string, id: string, cardId: string, amount: number,
  merchant: string, note: string | null, payableMonth: string,
) {
  await db().collection('users').doc(uid).collection('transactions').doc(id).set({
    card_id: cardId, amount, merchant,
    note: note ?? null,
    payable_month: payableMonth,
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
