import {
  doc, getDoc, setDoc, collection,
  getDocs, updateDoc, deleteDoc,
  query, where, orderBy,
} from 'firebase/firestore';
import { firestore } from '../firebase';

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

// ─── Settings ────────────────────────────────────────────────────────────────

export async function getAllSettings(uid: string): Promise<{ budget_amount: number; salary_month: number }> {
  const snap = await getDoc(doc(firestore, 'users', uid, 'meta', 'settings'));
  const nextMonth = new Date().getMonth() + 2;
  const defaultSalaryMonth = nextMonth > 12 ? 1 : nextMonth;

  if (!snap.exists()) return { budget_amount: 0, salary_month: defaultSalaryMonth };

  const data = snap.data();
  return {
    budget_amount: data.budget_amount ?? 0,
    salary_month: data.salary_month ?? defaultSalaryMonth,
  };
}

export async function saveAllSettings(uid: string, budget_amount: number, salary_month: number) {
  await setDoc(
    doc(firestore, 'users', uid, 'meta', 'settings'),
    { budget_amount, salary_month },
    { merge: true }
  );
}

// ─── Cards ───────────────────────────────────────────────────────────────────

export async function getCards(uid: string): Promise<CardRow[]> {
  const snap = await getDocs(
    query(collection(firestore, 'users', uid, 'cards'), orderBy('created_at', 'asc'))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as CardRow));
}

export async function insertCard(uid: string, id: string, name: string, color: string) {
  await setDoc(doc(firestore, 'users', uid, 'cards', id), {
    name, color, created_at: new Date().toISOString(),
  });
}

export async function updateCard(uid: string, id: string, name: string, color: string) {
  await updateDoc(doc(firestore, 'users', uid, 'cards', id), { name, color });
}

export async function deleteCard(uid: string, id: string) {
  const txSnap = await getDocs(
    query(collection(firestore, 'users', uid, 'transactions'), where('card_id', '==', id))
  );
  await Promise.all(txSnap.docs.map((d) => deleteDoc(d.ref)));
  await deleteDoc(doc(firestore, 'users', uid, 'cards', id));
}

// ─── Transactions ─────────────────────────────────────────────────────────────

export async function getTransactionsInRange(uid: string, start: string, end: string): Promise<TxRow[]> {
  const [txSnap, cardSnap] = await Promise.all([
    getDocs(query(
      collection(firestore, 'users', uid, 'transactions'),
      where('transacted_at', '>=', start),
      where('transacted_at', '<=', end),
      orderBy('transacted_at', 'desc'),
    )),
    getDocs(collection(firestore, 'users', uid, 'cards')),
  ]);

  const cardMap: Record<string, { name: string; color: string }> = {};
  cardSnap.docs.forEach((d) => {
    cardMap[d.id] = { name: d.data().name, color: d.data().color };
  });

  return txSnap.docs.map((d) => {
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
  await setDoc(doc(firestore, 'users', uid, 'transactions', id), {
    card_id: cardId, amount, merchant,
    note: note ?? null,
    transacted_at: transactedAt,
    created_at: new Date().toISOString(),
    is_counted: 1,
  });
}

export async function toggleTransaction(uid: string, id: string, isCounted: number) {
  await updateDoc(doc(firestore, 'users', uid, 'transactions', id), { is_counted: isCounted });
}

export async function deleteTransaction(uid: string, id: string) {
  await deleteDoc(doc(firestore, 'users', uid, 'transactions', id));
}
