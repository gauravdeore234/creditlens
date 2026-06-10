import { create } from 'zustand';
import {
  getAllSettings, setSetting,
  getCards, insertCard, updateCard, deleteCard, CardRow,
  getTransactionsInRange, insertTransaction, toggleTransaction, deleteTransaction, TxRow,
} from './db/queries';
import { getCurrentCycle, Cycle, uuid, fmtMoney } from './utils/cycle';
import { CARD_COLORS } from './theme';

export type { CardRow, TxRow };

export interface Summary {
  cycle: Cycle;
  budget: number;
  spent: number;
  remaining: number;
  percent: number;
  byCard: { card_id: string; card_name: string; card_color: string; spent: number }[];
}

interface Store {
  // Settings
  budgetAmount: number;
  salaryMonth: number; // 1-12
  loadSettings: () => void;
  saveSettings: (budget: number, salaryMonth: number) => void;

  // Cards
  cards: CardRow[];
  loadCards: () => void;
  addCard: (name: string) => void;
  editCard: (id: string, name: string, color: string) => void;
  removeCard: (id: string) => void;

  // Transactions + summary
  transactions: TxRow[];
  summary: Summary | null;
  loadTransactions: () => void;
  addTransaction: (cardId: string, amount: number, merchant: string, note: string | null, date: Date) => void;
  toggleTx: (id: string, current: number) => void;
  deleteTx: (id: string) => void;

  // Remember last used card for quick re-entry
  lastCardId: string | null;
  setLastCardId: (id: string) => void;
}

export const useStore = create<Store>((set, get) => ({
  budgetAmount: 0,
  salaryMonth: new Date().getMonth() + 2 > 12 ? 1 : new Date().getMonth() + 2,
  cards: [],
  transactions: [],
  summary: null,
  lastCardId: null,

  loadSettings: () => {
    const s = getAllSettings();
    set({ budgetAmount: s.budget_amount, salaryMonth: s.salary_month });
  },

  saveSettings: (budget, salaryMonth) => {
    setSetting('budget_amount', String(budget));
    setSetting('salary_month', String(salaryMonth));
    set({ budgetAmount: budget, salaryMonth });
    get().loadTransactions();
  },

  loadCards: () => set({ cards: getCards() }),

  addCard: (name) => {
    const cards = getCards();
    const color = CARD_COLORS[cards.length % CARD_COLORS.length];
    insertCard(uuid(), name, color);
    set({ cards: getCards() });
  },

  editCard: (id, name, color) => {
    updateCard(id, name, color);
    set({ cards: getCards() });
    get().loadTransactions();
  },

  removeCard: (id) => {
    deleteCard(id);
    set({ cards: getCards() });
    get().loadTransactions();
  },

  loadTransactions: () => {
    const { budgetAmount } = get();
    const cycle = getCurrentCycle();
    const txs = getTransactionsInRange(cycle.startISO, cycle.endISO);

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

    set({
      transactions: txs,
      summary: { cycle, budget: budgetAmount, spent, remaining, percent, byCard },
    });
  },

  addTransaction: (cardId, amount, merchant, note, date) => {
    insertTransaction(uuid(), cardId, amount, merchant, note, date.toISOString());
    get().loadTransactions();
  },

  toggleTx: (id, current) => {
    toggleTransaction(id, current ? 0 : 1);
    get().loadTransactions();
  },

  deleteTx: (id) => {
    deleteTransaction(id);
    get().loadTransactions();
  },

  setLastCardId: (id) => set({ lastCardId: id }),
}));
