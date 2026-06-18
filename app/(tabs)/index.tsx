import { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../src/store';
import { SpendRing } from '../../src/components/SpendRing';
import { CardBar } from '../../src/components/CardBar';
import { MonthPickerModal } from '../../src/components/MonthPickerModal';
import { colors, sp, r } from '../../src/theme';
import { fmtMoney, monthKeyLabel } from '../../src/utils/cycle';

export default function Dashboard() {
  const { summary, loadTransactions, budgetAmount, selectedMonth, setSelectedMonth } = useStore();
  const router = useRouter();
  const [showPicker, setShowPicker] = useState(false);

  useFocusEffect(useCallback(() => { loadTransactions(); }, []));

  const noBudget = budgetAmount === 0;
  const s = summary;

  const remainColor = !s || s.remaining >= 0
    ? (s?.percent ?? 0) >= 80 ? colors.warning : colors.success
    : colors.danger;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={false} onRefresh={loadTransactions} tintColor={colors.primary} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.heading}>Dashboard</Text>
          <TouchableOpacity style={styles.monthDropdown} onPress={() => setShowPicker(true)}>
            <Text style={styles.monthDropdownText}>Payable in {monthKeyLabel(selectedMonth)}</Text>
            <Ionicons name="chevron-down" size={16} color={colors.primary} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/add-transaction')}>
          <Ionicons name="add" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      <MonthPickerModal
        visible={showPicker}
        value={selectedMonth}
        onSelect={setSelectedMonth}
        onClose={() => setShowPicker(false)}
      />

      {noBudget ? (
        <View style={styles.nudge}>
          <Text style={styles.nudgeText}>Set your monthly budget in Settings to start tracking.</Text>
        </View>
      ) : (
        <>
          <View style={styles.ringWrap}>
            <SpendRing percent={s?.percent ?? 0} spent={s?.spent ?? 0} budget={s?.budget ?? 0} />
          </View>

          <View style={styles.statsCard}>
            <StatCell label="Remaining" value={s ? fmtMoney(s.remaining) : '—'} sub={s && s.remaining < 0 ? 'over budget' : 'left'} color={remainColor} />
            <View style={styles.sep} />
            <StatCell label="Days left" value={s ? String(s.cycle.daysLeft) : '—'} sub="until due" />
            <View style={styles.sep} />
            <StatCell
              label="Per day"
              value={s && s.cycle.daysLeft > 0 ? fmtMoney(s.remaining / s.cycle.daysLeft) : '—'}
              sub="remaining"
              color={s && s.remaining < 0 ? colors.danger : colors.text}
            />
          </View>

          {s && s.byCard.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>By card</Text>
              {s.byCard.map((c) => (
                <CardBar key={c.card_id} name={c.card_name} color={c.card_color} spent={c.spent} budget={s.budget} />
              ))}
            </View>
          )}

          {s && s.transactions?.length === 0 && (
            <Text style={styles.hint}>No transactions this month yet. Tap + to add one.</Text>
          )}
        </>
      )}
    </ScrollView>
  );
}

function StatCell({ label, value, sub, color = colors.text }: { label: string; value: string; sub: string; color?: string }) {
  return (
    <View style={styles.statCell}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statSub}>{sub}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingHorizontal: sp.lg, paddingTop: 56, paddingBottom: sp.md },
  heading: { fontSize: 24, fontWeight: '800', color: colors.text },
  monthDropdown: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  monthDropdownText: { fontSize: 13, color: colors.primary, fontWeight: '600' },
  addBtn: { backgroundColor: colors.primary, width: 40, height: 40, borderRadius: r.full, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  nudge: { margin: sp.lg, backgroundColor: colors.surface, borderRadius: r.lg, padding: sp.lg },
  nudgeText: { color: colors.textSec, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  ringWrap: { alignItems: 'center', paddingVertical: sp.xl },
  statsCard: { flexDirection: 'row', marginHorizontal: sp.lg, backgroundColor: colors.surface, borderRadius: r.lg, paddingVertical: sp.md + 4 },
  statCell: { flex: 1, alignItems: 'center', gap: 2 },
  statLabel: { fontSize: 10, color: colors.textSec, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
  statValue: { fontSize: 19, fontWeight: '800' },
  statSub: { fontSize: 10, color: colors.textTer },
  sep: { width: 1, backgroundColor: colors.border },
  section: { margin: sp.lg, backgroundColor: colors.surface, borderRadius: r.lg, padding: sp.md },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: colors.textSec, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: sp.md },
  hint: { textAlign: 'center', color: colors.textTer, fontSize: 13, marginTop: sp.xl },
});
