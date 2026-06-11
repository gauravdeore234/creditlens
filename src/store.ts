import { create } from 'zustand';
import rnAuth from '@react-native-firebase/auth';
import {
  getAllSettings, saveAllSettings,
  getCards, insertCard, updateCard, deleteCard, CardRow,
  getTransactionsInRange, insertTransaction, toggleTransaction, deleteTransaction, TxRow,
} from './db/firestore';
import { getCurrentCycle, Cycle, uuid } from './utils/cycle';
import { CARD_COLORS } from './theme';

export type { CardRow, TxRow };

export interface Summary {
  cycle: Cycle;
  budget: number;
  spent: number;
  remaining: number;
  percent: number;
  byCard: { card_id: string; card_name: string; card_color: string; spent: number }[];
  transactions: TxRow[];
}

interface Store {
  uid: string | null;
  setUid: (uid: string | null) => void;
  signOut: () => Promise<void>;

  budgetAmount: number;
  salaryMonth: number;
  loadSettings: () => Promise<void>;
  saveSettings: (budget: number, salaryMonth: number) => Promise<void>;

  cards: CardRow[];
  loadCards: () => Promise<void>;
  addCard: (name: string) => Promise<void>;
  editCard: (id: string, name: string, color: string) => Promise<void>;
  removeCard: (id: string) => Promise<void>;

  transactions: TxRow[];
  summary: Summary | null;
  loadTransactions: () => Promise<void>;
  addTransaction: (cardId: string, amount: number, merchant: string, note: string | null, date: Date) => Promise<void>;
  toggleTx: (id: string, current: number) => Promise<void>;
  deleteTx: (id: string) => Promise<void>;

  lastCardId: string | null;
  setLastCardId: (id: string) => void;
}

const nextDefaultMonth = () => {
  const n = new Date().getMonth() + 2;
  return n > 12 ? 1 : n;
};

export const useStore = create<Store>((set, get) => ({
  uid: null,
  budgetAmount: 0,
  salaryMonth: nextDefaultMonth(),
  cards: [],
  transactions: [],
  summary: null,
  lastCardId: null,

  setUid: (uid) => {
    set({ uid, cards: [], transactions: [], summary: null, budgetAmount: 0, salaryMonth: nextDefaultMonth() });
  },

  signOut: async () => {
    await rnAuth().signOut();
    set({ uid: null, cards: [], transactions: [], summary: null, budgetAmount: 0, salaryMonth: nextDefaultMonth() });
  },

  loadSettings: async () => {
    const { uid } = get();
    if (!uid) return;
    const s = await getAllSettings(uid);
    set({ budgetAmount: s.budget_amount, salaryMonth: s.salary_month });
  },

  saveSettings: async (budget, salaryMonth) => {
    const { uid } = get();
    if (!uid) return;
    await saveAllSettings(uid, budget, salaryMonth);
    set({ budgetAmount: budget, salaryMonth });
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

  loadTransactions: async () => {
    const { uid, budgetAmount } = get();
    if (!uid) return;

    const cycle = getCurrentCycle();
    const txs = await getTransactionsInRange(uid, cycle.startISO, cycle.endISO);

    const counted = txs.filter((t) => t.is_counted);
    const spent = counted.reduce((s, t) => s + t.amount, 0);
    const remaining = budgetAmount - spent;
    const percent = budgetAmount > 0 ? Math.min(Math.round((spent / budgetAmount) * 100), 100) : 0;

    const byCardMap: Record<string, { card_name: string; card_color: string; spent: number }> = {};
    for (const t of counted) {
      if (!byCardMap[t.card_id]) byCardMap[t.card_id] = { card_name: t.card_name, card_color: t.card_color, spent: 0 };
      byCardMap[t.card_id].spent += t.amount;
    }
    const byCard = Object.entries(byCardMap).map(([card_id, v]) => ({ card_id, ...v }));

    set({ transactions: txs, summary: { cycle, budget: budgetAmount, spent, remaining, percent, byCard, transactions: txs } });
  },

  addTransaction: async (cardId, amount, merchant, note, date) => {
    const { uid } = get();
    if (!uid) return;
    await insertTransaction(uid, uuid(), cardId, amount, merchant, note, date.toISOString());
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
