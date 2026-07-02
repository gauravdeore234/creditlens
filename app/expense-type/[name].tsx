import React, { useMemo } from 'react';
import { View, Text, SectionList, StyleSheet, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore, TxRow } from '../../src/store';
import { colors, sp, r, font } from '../../src/theme';
import { fmtMoney, monthKeyLabel } from '../../src/utils/cycle';

interface Section { id: string; title: string; color: string; cardTotal: number; data: TxRow[] }

const Row = React.memo(function Row({ item }: { item: TxRow }) {
  const date = new Date(item.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <Text style={styles.merchant} numberOfLines={1}>{item.merchant || item.expense_type}</Text>
        <Text style={styles.meta} numberOfLines={1}>{date}{item.note ? ` · ${item.note}` : ''}</Text>
      </View>
      <Text style={styles.amount}>{fmtMoney(item.amount)}</Text>
    </View>
  );
});

// Expense-type detail: this month's counted spends for one expense type, grouped
// by card and sorted by amount descending. Read-only.
export default function ExpenseTypeDetail() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const router = useRouter();
  const transactions = useStore((s) => s.transactions);
  const cards = useStore((s) => s.cards);
  const selectedMonth = useStore((s) => s.selectedMonth);

  const { sections, total } = useMemo(() => {
    const mine = transactions.filter((t) => t.is_counted && t.expense_type === name);
    const secs: Section[] = cards
      .filter((c) => mine.some((t) => t.card_id === c.id))
      .map((c) => {
        const data = mine
          .filter((t) => t.card_id === c.id)
          .sort((a, b) => b.amount - a.amount);
        const cardTotal = data.reduce((s, t) => s + t.amount, 0);
        return { id: c.id, title: c.name, color: c.color, cardTotal, data };
      })
      .sort((a, b) => b.cardTotal - a.cardTotal);
    return { sections: secs, total: mine.reduce((s, t) => s + t.amount, 0) };
  }, [transactions, cards, name]);

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>{name}</Text>
        <View style={styles.backBtn} />
      </View>

      <View style={styles.summary}>
        <Text style={styles.sub}>{monthKeyLabel(selectedMonth)}</Text>
        <Text style={styles.total}>{fmtMoney(total)}</Text>
      </View>

      {sections.length === 0 ? (
        <Text style={styles.hint}>No spends for this expense type this month.</Text>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(t) => t.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHead}>
              <View style={[styles.dot, { backgroundColor: section.color }]} />
              <Text style={styles.sectionTitle}>{section.title}</Text>
              <Text style={styles.sectionTotal}>{fmtMoney(section.cardTotal)}</Text>
            </View>
          )}
          renderItem={({ item }) => <Row item={item} />}
          SectionSeparatorComponent={() => <View style={{ height: sp.md }} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: sp.md, paddingTop: 56, paddingBottom: sp.sm },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, textAlign: 'center', fontSize: 17, fontFamily: font.semibold, color: colors.text },
  summary: { paddingHorizontal: sp.lg, paddingBottom: sp.md },
  sub: { fontSize: 12, fontFamily: font.medium, color: colors.textSec, letterSpacing: 1 },
  total: { fontSize: 34, fontFamily: font.monoBold, color: colors.text, marginTop: 4 },
  list: { paddingHorizontal: sp.lg, paddingBottom: 40 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: sp.sm, backgroundColor: colors.surface, borderRadius: r.md, paddingHorizontal: sp.md, height: 48 },
  dot: { width: 9, height: 9, borderRadius: r.full },
  sectionTitle: { flex: 1, fontSize: 14, fontFamily: font.semibold, color: colors.text },
  sectionTotal: { fontSize: 14, fontFamily: font.mono, color: colors.primary },
  row: { flexDirection: 'row', alignItems: 'center', gap: sp.md, paddingVertical: 12, paddingHorizontal: sp.md },
  rowLeft: { flex: 1 },
  merchant: { fontSize: 15, fontFamily: font.semibold, color: colors.text },
  meta: { fontSize: 12, fontFamily: font.regular, color: colors.textSec, marginTop: 3 },
  amount: { fontSize: 15, fontFamily: font.mono, color: colors.text },
  hint: { textAlign: 'center', color: colors.textTer, fontFamily: font.regular, fontSize: 13, marginTop: sp.xl },
});
