import { View, Text, StyleSheet, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store';
import { TransactionForm } from '../../src/components/TransactionForm';
import { colors, sp, font } from '../../src/theme';

export default function EditTransaction() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const tx = useStore((s) => s.transactions.find((t) => t.id === id));
  const updateTransaction = useStore((s) => s.updateTransaction);
  const toggleTx = useStore((s) => s.toggleTx);
  const deleteTx = useStore((s) => s.deleteTx);

  if (!tx) {
    return (
      <View style={styles.missing}>
        <Text style={styles.missingText}>This transaction is no longer available.</Text>
      </View>
    );
  }

  function confirmDelete() {
    Alert.alert('Delete transaction', 'Remove this transaction?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { deleteTx(tx!.id); router.back(); } },
    ]);
  }

  return (
    <TransactionForm
      title="Edit transaction"
      submitLabel="Save"
      initial={{
        expr: tx.amount_expr ?? String(tx.amount),
        expenseType: tx.expense_type,
        cardId: tx.card_id,
        payableMonth: tx.payable_month,
        note: tx.note ?? '',
      }}
      onClose={() => router.back()}
      onSubmit={(v) => {
        updateTransaction(tx.id, {
          cardId: v.cardId,
          amount: v.amount,
          expenseType: v.expenseType,
          note: v.note,
          payableMonth: v.payableMonth,
          amountExpr: v.amountExpr,
        });
        router.back();
      }}
      isCounted={!!tx.is_counted}
      onToggleCounted={() => toggleTx(tx.id, tx.is_counted)}
      onDelete={confirmDelete}
    />
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: sp.xl },
  missingText: { fontSize: 15, fontFamily: font.regular, color: colors.textSec, textAlign: 'center' },
});
