import { create } from 'zustand';
import rnAuth from '@react-native-firebase/auth';
import {
  getAllSettings, saveBudget, saveSelectedMonth,
  getCards, insertCard, updateCard, deleteCard, CardRow,
  getAllTransactions, insertTransaction, updateTransaction as dbUpdateTransaction, toggleTransaction, deleteTransaction, TxRow,
  getBuckets, insertBucket, updateBucket, deleteBucket, BucketRow,
  getExpenseTypes, insertExpenseType, setExpenseTypeBucket, renameExpenseType, deleteExpenseType, ExpenseTypeRow,
  seedExpenseTypesFromTransactions,
} from './db/firestore';
import { cycleForMonth, currentMonthKey, Cycle, uuid } from './utils/cycle';
import { CARD_COLORS } from './theme';

export type { CardRow, TxRow, BucketRow, ExpenseTypeRow };

export const UNBUCKETED = { id: 'unbucketed', name: 'Unbucketed', color: '#56555A' };

export interface Summary {
  cycle: Cycle;
  budget: number;
  spent: number;
  remaining: number;
  percent: number;
  byCard: { card_id: string; card_name: string; card_color: string; spent: number }[];
  byBucket: { bucket_id: string | null; bucket_name: string; bucket_color: string; spent: number }[];
  transactions: TxRow[];
}

interface Store {
  uid: string | null;
  setUid: (uid: string | null) => void;
  signOut: () => Promise<void>;

  budgetAmount: number;
  selectedMonth: string; // YYYY-MM — the payable month shown on the dashboard
  loadSettings: () => Promise<void>;
  saveSettings: (budget: number) => Promise<void>;
  setSelectedMonth: (month: string) => Promise<void>;

  cards: CardRow[];
  loadCards: () => Promise<void>;
  addCard: (name: string) => Promise<void>;
  editCard: (id: string, name: string, color: string) => Promise<void>;
  removeCard: (id: string) => Promise<void>;

  buckets: BucketRow[];
  loadBuckets: () => Promise<void>;
  addBucket: (name: string) => Promise<void>;
  editBucket: (id: string, name: string, color: string) => Promise<void>;
  removeBucket: (id: string) => Promise<void>;

  expenseTypes: ExpenseTypeRow[];
  loadExpenseTypes: () => Promise<void>;
  seedExpenseTypes: () => Promise<void>;
  addExpenseType: (name: string, bucketId?: string | null) => Promise<ExpenseTypeRow | null>;
  mapExpenseTypeToBucket: (id: string, bucketId: string | null) => Promise<void>;
  renameExpenseTypeAction: (id: string, oldName: string, newName: string) => Promise<void>;
  removeExpenseType: (id: string) => Promise<void>;

  transactions: TxRow[]; // transactions for the selected payable month
  summary: Summary | null;
  loadTransactions: () => Promise<void>;
  addTransaction: (cardId: string, amount: number, expenseType: string, note: string | null, payableMonth: string, amountExpr?: string | null) => Promise<void>;
  updateTransaction: (id: string, fields: { cardId: string; amount: number; expenseType: string; note: string | null; payableMonth: string; amountExpr: string | null }) => Promise<void>;
  toggleTx: (id: string, current: number) => Promise<void>;
  deleteTx: (id: string) => Promise<void>;

  lastCardId: string | null;
  setLastCardId: (id: string) => void;
}

export const useStore = create<Store>((set, get) => ({
  uid: null,
  budgetAmount: 0,
  selectedMonth: currentMonthKey(),
  cards: [],
  buckets: [],
  expenseTypes: [],
  transactions: [],
  summary: null,
  lastCardId: null,

  setUid: (uid) => {
    // onAuthStateChanged can fire repeatedly (e.g. token refresh) with the same uid.
    // Only reset cached data when the user actually changes, otherwise we'd wipe
    // already-loaded cards/transactions on every refire.
    if (get().uid === uid) return;
    set({ uid, cards: [], buckets: [], expenseTypes: [], transactions: [], summary: null, budgetAmount: 0, selectedMonth: currentMonthKey() });
  },

  signOut: async () => {
    await rnAuth().signOut();
    set({ uid: null, cards: [], buckets: [], expenseTypes: [], transactions: [], summary: null, budgetAmount: 0, selectedMonth: currentMonthKey() });
  },

  loadSettings: async () => {
    const { uid } = get();
    if (!uid) return;
    const s = await getAllSettings(uid);
    set({ budgetAmount: s.budget_amount, selectedMonth: s.selected_month });
  },

  saveSettings: async (budget) => {
    const { uid } = get();
    if (!uid) return;
    await saveBudget(uid, budget);
    set({ budgetAmount: budget });
    await get().loadTransactions();
  },

  setSelectedMonth: async (month) => {
    const { uid } = get();
    set({ selectedMonth: month });
    if (uid) await saveSelectedMonth(uid, month);
    await get().loadTransactions();
  },

  loadCards: async () => {
    const { uid } = get();
    if (!uid) return;
    set({ cards: await getCards(uid) });
  },

  addCard: async (name) => {
    const { uid, cards } = get();
    if (!uid) return;
    const color = CARD_COLORS[cards.length % CARD_COLORS.length];
    await insertCard(uid, uuid(), name, color);
    set({ cards: await getCards(uid) });
  },

  editCard: async (id, name, color) => {
    const { uid } = get();
    if (!uid) return;
    await updateCard(uid, id, name, color);
    set({ cards: await getCards(uid) });
    await get().loadTransactions();
  },

  removeCard: async (id) => {
    const { uid } = get();
    if (!uid) return;
    await deleteCard(uid, id);
    set({ cards: await getCards(uid) });
    await get().loadTransactions();
  },

  loadBuckets: async () => {
    const { uid } = get();
    if (!uid) return;
    set({ buckets: await getBuckets(uid) });
  },

  addBucket: async (name) => {
    const { uid, buckets } = get();
    if (!uid) return;
    const color = CARD_COLORS[buckets.length % CARD_COLORS.length];
    await insertBucket(uid, uuid(), name, color);
    set({ buckets: await getBuckets(uid) });
  },

  editBucket: async (id, name, color) => {
    const { uid } = get();
    if (!uid) return;
    await updateBucket(uid, id, name, color);
    set({ buckets: await getBuckets(uid) });
    await get().loadTransactions();
  },

  removeBucket: async (id) => {
    const { uid } = get();
    if (!uid) return;
    await deleteBucket(uid, id);
    set({ buckets: await getBuckets(uid), expenseTypes: await getExpenseTypes(uid) });
    await get().loadTransactions();
  },

  loadExpenseTypes: async () => {
    const { uid } = get();
    if (!uid) return;
    set({ expenseTypes: await getExpenseTypes(uid) });
  },

  seedExpenseTypes: async () => {
    const { uid } = get();
    if (!uid) return;
    const seeded = await seedExpenseTypesFromTransactions(uid);
    if (seeded) set({ expenseTypes: await getExpenseTypes(uid) });
  },

  addExpenseType: async (name, bucketId = null) => {
    const { uid, expenseTypes } = get();
    if (!uid) return null;
    const existing = expenseTypes.find((e) => e.name.toLowerCase() === name.trim().toLowerCase());
    if (existing) return existing;
    const id = uuid();
    await insertExpenseType(uid, id, name.trim(), bucketId);
    const fresh = await getExpenseTypes(uid);
    set({ expenseTypes: fresh });
    return fresh.find((e) => e.id === id) ?? null;
  },

  mapExpenseTypeToBucket: async (id, bucketId) => {
    const { uid } = get();
    if (!uid) return;
    await setExpenseTypeBucket(uid, id, bucketId);
    set({ expenseTypes: await getExpenseTypes(uid) });
    await get().loadTransactions();
  },

  renameExpenseTypeAction: async (id, oldName, newName) => {
    const { uid } = get();
    if (!uid) return;
    await renameExpenseType(uid, id, oldName, newName.trim());
    set({ expenseTypes: await getExpenseTypes(uid) });
    await get().loadTransactions();
  },

  removeExpenseType: async (id) => {
    const { uid } = get();
    if (!uid) return;
    await deleteExpenseType(uid, id);
    set({ expenseTypes: await getExpenseTypes(uid) });
  },

  loadTransactions: async () => {
    const { uid, budgetAmount, selectedMonth, buckets, expenseTypes } = get();
    if (!uid) return;

    const cycle = cycleForMonth(selectedMonth);
    const all = await getAllTransactions(uid);
    const txs = all.filter((t) => t.payable_month === selectedMonth);

    const counted = txs.filter((t) => t.is_counted);
    const spent = counted.reduce((s, t) => s + t.amount, 0);
    const remaining = budgetAmount - spent;
    const percent = budgetAmount > 0 ? Math.min(Math.round((spent / budgetAmount) * 100), 100) : 0;

    const byCardMap: Record<string, { card_name: string; card_color: string; spent: number }> = {};
    for (const t of counted) {
      if (!byCardMap[t.card_id]) byCardMap[t.card_id] = { card_name: t.card_name, card_color: t.card_color, spent: 0 };
      byCardMap[t.card_id].spent += t.amount;
    }
    const byCard = Object.entries(byCardMap)
      .map(([card_id, v]) => ({ card_id, ...v }))
      .sort((a, b) => b.spent - a.spent); // highest contribution to spend first

    // Bucket-wise: expense_type name → bucket_id, then bucket_id → {name,color}.
    const typeToBucket: Record<string, string | null> = {};
    for (const e of expenseTypes) typeToBucket[e.name] = e.bucket_id;
    const bucketMeta: Record<string, { name: string; color: string }> = {};
    for (const b of buckets) bucketMeta[b.id] = { name: b.name, color: b.color };

    const byBucketMap: Record<string, { bucket_id: string | null; bucket_name: string; bucket_color: string; spent: number }> = {};
    for (const t of counted) {
      const bid = typeToBucket[t.expense_type] ?? null;
      const key = bid ?? UNBUCKETED.id;
      if (!byBucketMap[key]) {
        const meta = bid ? bucketMeta[bid] : null;
        byBucketMap[key] = {
          bucket_id: bid,
          bucket_name: meta?.name ?? UNBUCKETED.name,
          bucket_color: meta?.color ?? UNBUCKETED.color,
          spent: 0,
        };
      }
      byBucketMap[key].spent += t.amount;
    }
    const byBucket = Object.values(byBucketMap).sort((a, b) => b.spent - a.spent);

    set({ transactions: txs, summary: { cycle, budget: budgetAmount, spent, remaining, percent, byCard, byBucket, transactions: txs } });
  },

  addTransaction: async (cardId, amount, expenseType, note, payableMonth, amountExpr = null) => {
    const { uid } = get();
    if (!uid) return;
    await insertTransaction(uid, uuid(), cardId, amount, expenseType, note, payableMonth, amountExpr);
    // Ensure a newly-used expense type exists in the mapping list.
    await get().addExpenseType(expenseType);
    await get().loadTransactions();
  },

  updateTransaction: async (id, fields) => {
    const { uid } = get();
    if (!uid) return;
    await dbUpdateTransaction(uid, id, fields);
    // Ensure the (possibly new) expense type exists in the mapping list.
    await get().addExpenseType(fields.expenseType);
    await get().loadTransactions();
  },

  toggleTx: async (id, current) => {
    const { uid } = get();
    if (!uid) return;
    await toggleTransaction(uid, id, current ? 0 : 1);
    await get().loadTransactions();
  },

  deleteTx: async (id) => {
    const { uid } = get();
    if (!uid) return;
    await deleteTransaction(uid, id);
    await get().loadTransactions();
  },

  setLastCardId: (id) => set({ lastCardId: id }),
}));
