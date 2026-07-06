import { useRouter } from 'expo-router';
import { useStore } from '../src/store';
import { TransactionForm } from '../src/components/TransactionForm';
import { currentMonthKey } from '../src/utils/cycle';

export default function AddTransaction() {
  const { cards, addTransaction, lastCardId, setLastCardId, selectedMonth } = useStore();
  const router = useRouter();

  const defaultCard = lastCardId && cards.find((c) => c.id === lastCardId)
    ? lastCardId
    : cards[0]?.id ?? '';

  return (
    <TransactionForm
      title="Add transaction"
      submitLabel="Add"
      initial={{ expr: '', expenseType: '', cardId: defaultCard, payableMonth: selectedMonth || currentMonthKey(), note: '' }}
      onClose={() => router.back()}
      onSubmit={(v) => {
        addTransaction(v.cardId, v.amount, v.expenseType, v.note, v.payableMonth, v.amountExpr);
        setLastCardId(v.cardId);
        router.back();
      }}
    />
  );
}
