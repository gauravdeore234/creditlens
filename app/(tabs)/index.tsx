import { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../src/store';
import { SpendRing } from '../../src/components/SpendRing';
import { CardBar } from '../../src/components/CardBar';
import { BucketBar } from '../../src/components/BucketBar';
import { MonthPickerModal } from '../../src/components/MonthPickerModal';
import { colors, sp, r, font } from '../../src/theme';
import { fmtMoney, monthKeyLabel } from '../../src/utils/cycle';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'GOOD MORNING';
  if (h < 17) return 'GOOD AFTERNOON';
  return 'GOOD EVENING';
}

export default function Dashboard() {
  const summary = useStore((s) => s.summary);
  const loadTransactions = useStore((s) => s.loadTransactions);
  const budgetAmount = useStore((s) => s.budgetAmount);
  const selectedMonth = useStore((s) => s.selectedMonth);
  const setSelectedMonth = useStore((s) => s.setSelectedMonth);
  const cardCount = useStore((s) => s.cards.length);
  const router = useRouter();
  const [showPicker, setShowPicker] = useState(false);

  useFocusEffect(useCallback(() => { loadTransactions(); }, []));

  const noBudget = budgetAmount === 0;
  const s = summary;
  const safePerDay = s && s.cycle.daysLeft > 0 ? s.remaining / s.cycle.daysLeft : 0;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={false} onRefresh={loadTransactions} tintColor={colors.primary} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>{greeting()}</Text>
          <TouchableOpacity style={styles.monthDropdown} onPress={() => setShowPicker(true)} activeOpacity={0.7}>
            <Text style={styles.monthDropdownText}>{monthKeyLabel(selectedMonth)}</Text>
            <Ionicons name="chevron-down" size={18} color={colors.primary} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.avatar} onPress={() => router.push('/add-transaction')} activeOpacity={0.8}>
          <Ionicons name="add" size={22} color={colors.onPrimary} />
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
            <SpendRing percent={s?.percent ?? 0} remaining={s?.remaining ?? budgetAmount} budget={s?.budget ?? budgetAmount} />
          </View>

          <View style={styles.statsCard}>
            <StatCell value={s ? String(s.cycle.daysLeft) : '—'} label="DAYS LEFT" accent />
            <View style={styles.sep} />
            <StatCell value={fmtMoney(Math.max(0, safePerDay))} label="SAFE / DAY" />
            <View style={styles.sep} />
            <StatCell value={String(cardCount)} label="CARDS" />
          </View>

          {s && s.byBucket.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>BY BUCKET</Text>
              {s.byBucket.map((b) => (
                <BucketBar
                  key={b.bucket_id ?? 'unbucketed'}
                  name={b.bucket_name}
                  color={b.bucket_color}
                  spent={b.spent}
                  total={s.byBucket[0].spent}
                  onPress={() => router.push({
                    pathname: '/bucket/[id]',
                    params: { id: b.bucket_id ?? 'unbucketed', name: b.bucket_name },
                  })}
                />
              ))}
            </View>
          )}

          {s && s.byCard.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>BY CARD</Text>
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

function StatCell({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
  return (
    <View style={styles.statCell}>
      <Text style={[styles.statValue, accent && { color: colors.primary }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: sp.lg, paddingTop: 64, paddingBottom: sp.md },
  greeting: { fontSize: 11, fontFamily: font.medium, color: colors.textSec, letterSpacing: 1.5 },
  monthDropdown: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  monthDropdownText: { fontSize: 24, fontFamily: font.bold, color: colors.text },
  avatar: { backgroundColor: colors.primary, width: 44, height: 44, borderRadius: r.full, alignItems: 'center', justifyContent: 'center' },
  nudge: { margin: sp.lg, backgroundColor: colors.surface, borderRadius: r.lg, padding: sp.lg },
  nudgeText: { color: colors.textSec, fontFamily: font.regular, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  ringWrap: { alignItems: 'center', paddingVertical: sp.xl },
  statsCard: { flexDirection: 'row', marginHorizontal: sp.lg, backgroundColor: colors.surface, borderRadius: r.lg, paddingVertical: sp.lg },
  statCell: { flex: 1, alignItems: 'center', gap: 4 },
  statValue: { fontSize: 20, fontFamily: font.mono, color: colors.text },
  statLabel: { fontSize: 10, fontFamily: font.medium, color: colors.textSec, letterSpacing: 1 },
  sep: { width: 1, backgroundColor: colors.border },
  section: { margin: sp.lg, backgroundColor: colors.surface, borderRadius: r.lg, padding: sp.lg, paddingBottom: sp.md },
  sectionLabel: { fontSize: 11, fontFamily: font.medium, color: colors.textSec, letterSpacing: 1.5, marginBottom: sp.md },
  hint: { textAlign: 'center', color: colors.textTer, fontFamily: font.regular, fontSize: 13, marginTop: sp.xl },
});
