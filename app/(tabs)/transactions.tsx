import { useCallback, useState } from 'react';
import { View, Text, SectionList, StyleSheet, Switch, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore, TxRow } from '../../src/store';
import { colors, sp, r } from '../../src/theme';
import { fmtMoney } from '../../src/utils/cycle';

interface Section { id: string; title: string; color: string; cardTotal: number; collapsed: boolean; data: TxRow[] }

export default function Transactions() {
  const { transactions, cards, loadTransactions, toggleTx, deleteTx } = useStore();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  useFocusEffect(useCallback(() => { loadTransactions(); }, []));

  const toggleCollapse = (id: string) =>
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));

  const sections: Section[] = cards
    .filter((c) => transactions.some((t) => t.card_id === c.id))
    .map((c) => {
      // transactions arrive ordered newest-first, so most recent stays on top
      const data = transactions.filter((t) => t.card_id === c.id);
      const cardTotal = data.filter((t) => t.is_counted).reduce((s, t) => s + t.amount, 0);
      const isCollapsed = !!collapsed[c.id];
      return { id: c.id, title: c.name, color: c.color, cardTotal, collapsed: isCollapsed, data: isCollapsed ? [] : data };
    })
    // highest contribution to spend first
    .sort((a, b) => b.cardTotal - a.cardTotal);

  function confirmDelete(id: string) {
    Alert.alert('Delete transaction', 'Remove this transaction?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteTx(id) },
    ]);
  }

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.heading}>Transactions</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/add-transaction')}>
          <Ionicons name="add" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>
      <Text style={styles.hint}>Toggle off to exclude from budget</Text>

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
          refreshControl={<RefreshControl refreshing={false} onRefresh={loadTransactions} tintColor={colors.primary} />}
          renderSectionHeader={({ section }) => (
            <TouchableOpacity style={styles.sectionHead} activeOpacity={0.7} onPress={() => toggleCollapse(section.id)}>
              <View style={[styles.dot, { backgroundColor: section.color }]} />
              <Text style={styles.sectionTitle}>{section.title}</Text>
              <Text style={styles.sectionTotal}>{fmtMoney(section.cardTotal)}</Text>
              <Ionicons
                name={section.collapsed ? 'chevron-down' : 'chevron-up'}
                size={16}
                color={colors.textTer}
              />
            </TouchableOpacity>
          )}
          renderItem={({ item }) => (
            <View style={[styles.row, !item.is_counted && styles.rowDim]}>
              <View style={styles.rowLeft}>
                <Text style={styles.merchant} numberOfLines={1}>{item.merchant}</Text>
                <Text style={styles.meta}>
                  {new Date(item.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  {item.note ? ` · ${item.note}` : ''}
                </Text>
              </View>
              <Text style={styles.amount}>{fmtMoney(item.amount)}</Text>
              <Switch
                value={!!item.is_counted}
                onValueChange={() => toggleTx(item.id, item.is_counted)}
                trackColor={{ false: colors.surfaceHigh, true: colors.primary + '55' }}
                thumbColor={item.is_counted ? colors.primary : colors.textTer}
              />
              <TouchableOpacity onPress={() => confirmDelete(item.id)} style={styles.del}>
                <Ionicons name="trash-outline" size={16} color={colors.textTer} />
              </TouchableOpacity>
            </View>
          )}
          SectionSeparatorComponent={() => <View style={{ height: sp.sm }} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: sp.lg, paddingTop: 56, paddingBottom: 4 },
  heading: { fontSize: 24, fontWeight: '800', color: colors.text },
  addBtn: { backgroundColor: colors.primary, width: 40, height: 40, borderRadius: r.full, alignItems: 'center', justifyContent: 'center' },
  hint: { fontSize: 12, color: colors.textTer, paddingHorizontal: sp.lg, marginBottom: sp.md },
  list: { paddingHorizontal: sp.lg, paddingBottom: 40 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: sp.sm, backgroundColor: colors.surface, borderRadius: r.md, padding: sp.md, marginBottom: 2 },
  dot: { width: 10, height: 10, borderRadius: r.full },
  sectionTitle: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.text },
  sectionTotal: { fontSize: 14, fontWeight: '700', color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: sp.sm, paddingVertical: 10, paddingHorizontal: sp.xs, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowDim: { opacity: 0.4 },
  rowLeft: { flex: 1 },
  merchant: { fontSize: 15, fontWeight: '500', color: colors.text },
  meta: { fontSize: 11, color: colors.textSec, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: '600', color: colors.text },
  del: { padding: 4 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: sp.sm },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: colors.textSec },
  emptySub: { fontSize: 13, color: colors.textTer },
});
