import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, SectionList, StyleSheet, Switch, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore, TxRow } from '../../src/store';
import { colors, sp, r, font } from '../../src/theme';
import { fmtMoney } from '../../src/utils/cycle';

interface Section { id: string; title: string; color: string; cardTotal: number; collapsed: boolean; data: TxRow[] }

// Memoized row — only re-renders when its own transaction changes, which keeps
// long lists smooth on low-RAM devices (toggling one row won't re-render the rest).
const Row = React.memo(function Row({
  item, onToggle, onDelete, onOpen,
}: { item: TxRow; onToggle: (id: string, cur: number) => void; onDelete: (id: string) => void; onOpen: (id: string) => void }) {
  const date = new Date(item.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onOpen(item.id)}
      onLongPress={() => onDelete(item.id)}
      style={[styles.row, !item.is_counted && styles.rowDim]}
    >
      <View style={styles.rowLeft}>
        <Text style={styles.merchant} numberOfLines={1}>{item.merchant}</Text>
        <Text style={styles.meta} numberOfLines={1}>{date}{item.note ? ` · ${item.note}` : ''}</Text>
      </View>
      <Text style={styles.amount}>{fmtMoney(item.amount)}</Text>
      <Switch
        value={!!item.is_counted}
        onValueChange={() => onToggle(item.id, item.is_counted)}
        trackColor={{ false: colors.surfaceHigh, true: colors.primarySoft }}
        thumbColor={item.is_counted ? colors.primary : colors.textTer}
        ios_backgroundColor={colors.surfaceHigh}
      />
    </TouchableOpacity>
  );
});

export default function Transactions() {
  const transactions = useStore((s) => s.transactions);
  const cards = useStore((s) => s.cards);
  const loadTransactions = useStore((s) => s.loadTransactions);
  const toggleTx = useStore((s) => s.toggleTx);
  const deleteTx = useStore((s) => s.deleteTx);
  const router = useRouter();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  useFocusEffect(useCallback(() => { loadTransactions(); }, []));

  const toggleCollapse = useCallback((id: string) =>
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] })), []);

  const confirmDelete = useCallback((id: string) => {
    Alert.alert('Delete transaction', 'Remove this transaction?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteTx(id) },
    ]);
  }, [deleteTx]);

  // Recompute sections only when inputs change — not on every render.
  const sections: Section[] = useMemo(() => cards
    .filter((c) => transactions.some((t) => t.card_id === c.id))
    .map((c) => {
      const data = transactions.filter((t) => t.card_id === c.id);
      const cardTotal = data.filter((t) => t.is_counted).reduce((sum, t) => sum + t.amount, 0);
      const isCollapsed = !!collapsed[c.id];
      return { id: c.id, title: c.name, color: c.color, cardTotal, collapsed: isCollapsed, data: isCollapsed ? [] : data };
    })
    .sort((a, b) => b.cardTotal - a.cardTotal), [cards, transactions, collapsed]);

  const openDetail = useCallback((id: string) =>
    router.push({ pathname: '/transaction/[id]', params: { id } }), [router]);

  const renderItem = useCallback(({ item }: { item: TxRow }) => (
    <Row item={item} onToggle={toggleTx} onDelete={confirmDelete} onOpen={openDetail} />
  ), [toggleTx, confirmDelete, openDetail]);

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.heading}>Spends</Text>
          <Text style={styles.hint}>Toggle off to exclude from budget</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/add-transaction')} activeOpacity={0.8}>
          <Ionicons name="add" size={22} color={colors.onPrimary} />
        </TouchableOpacity>
      </View>

      {sections.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No transactions yet</Text>
          <Text style={styles.emptySub}>Tap + to add your first spend</Text>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(t) => t.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          initialNumToRender={12}
          maxToRenderPerBatch={10}
          windowSize={7}
          removeClippedSubviews
          refreshControl={<RefreshControl refreshing={false} onRefresh={loadTransactions} tintColor={colors.primary} />}
          renderSectionHeader={({ section }) => (
            <TouchableOpacity style={styles.sectionHead} activeOpacity={0.7} onPress={() => toggleCollapse(section.id)}>
              <View style={[styles.dot, { backgroundColor: section.color }]} />
              <Text style={styles.sectionTitle}>{section.title}</Text>
              <Text style={styles.sectionTotal}>{fmtMoney(section.cardTotal)}</Text>
              <Ionicons name={section.collapsed ? 'chevron-down' : 'chevron-up'} size={16} color={colors.textTer} />
            </TouchableOpacity>
          )}
          renderItem={renderItem}
          SectionSeparatorComponent={() => <View style={{ height: sp.md }} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: sp.lg, paddingTop: 64, paddingBottom: sp.md },
  heading: { fontSize: 28, fontFamily: font.bold, color: colors.text },
  addBtn: { backgroundColor: colors.primary, width: 44, height: 44, borderRadius: r.full, alignItems: 'center', justifyContent: 'center' },
  hint: { fontSize: 12, fontFamily: font.regular, color: colors.textSec, marginTop: 2 },
  list: { paddingHorizontal: sp.lg, paddingBottom: 40 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: sp.sm, backgroundColor: colors.surface, borderRadius: r.md, paddingHorizontal: sp.md, height: 48 },
  dot: { width: 9, height: 9, borderRadius: r.full },
  sectionTitle: { flex: 1, fontSize: 14, fontFamily: font.semibold, color: colors.text },
  sectionTotal: { fontSize: 14, fontFamily: font.mono, color: colors.primary },
  row: { flexDirection: 'row', alignItems: 'center', gap: sp.md, paddingVertical: 12, paddingHorizontal: sp.md },
  rowDim: { opacity: 0.4 },
  rowLeft: { flex: 1 },
  merchant: { fontSize: 15, fontFamily: font.semibold, color: colors.text },
  meta: { fontSize: 12, fontFamily: font.regular, color: colors.textSec, marginTop: 3 },
  amount: { fontSize: 15, fontFamily: font.mono, color: colors.text },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: sp.sm },
  emptyTitle: { fontSize: 17, fontFamily: font.semibold, color: colors.textSec },
  emptySub: { fontSize: 13, fontFamily: font.regular, color: colors.textTer },
});
