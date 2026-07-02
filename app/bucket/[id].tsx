import { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../src/store';
import { BucketBar } from '../../src/components/BucketBar';
import { colors, sp, r, font } from '../../src/theme';
import { fmtMoney, monthKeyLabel } from '../../src/utils/cycle';

// Bucket detail: expense-type-wise spend within a single bucket, for the month
// currently selected on the dashboard. Read-only; derives from store state.
export default function BucketDetail() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const router = useRouter();
  const transactions = useStore((s) => s.transactions);
  const expenseTypes = useStore((s) => s.expenseTypes);
  const buckets = useStore((s) => s.buckets);
  const selectedMonth = useStore((s) => s.selectedMonth);

  const bucket = buckets.find((b) => b.id === id);
  const title = bucket?.name ?? name ?? 'Unbucketed';
  const color = bucket?.color ?? colors.textTer;

  const rows = useMemo(() => {
    const typeToBucket: Record<string, string | null> = {};
    for (const e of expenseTypes) typeToBucket[e.name] = e.bucket_id;

    const byType: Record<string, number> = {};
    for (const t of transactions) {
      if (!t.is_counted) continue;
      const bid = typeToBucket[t.expense_type] ?? null;
      const inThisBucket = id === 'unbucketed' ? bid === null : bid === id;
      if (!inThisBucket) continue;
      byType[t.expense_type] = (byType[t.expense_type] ?? 0) + t.amount;
    }
    return Object.entries(byType)
      .map(([expense_type, spent]) => ({ expense_type, spent }))
      .sort((a, b) => b.spent - a.spent);
  }, [transactions, expenseTypes, id]);

  const total = rows.reduce((s, r) => s + r.spent, 0);

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.titleWrap}>
          <View style={[styles.dot, { backgroundColor: color }]} />
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
        </View>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={styles.sub}>{monthKeyLabel(selectedMonth)}</Text>
        <Text style={styles.total}>{fmtMoney(total)}</Text>

        {rows.length === 0 ? (
          <Text style={styles.hint}>No spends in this bucket this month.</Text>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>BY EXPENSE TYPE</Text>
            {rows.map((row) => (
              <BucketBar
                key={row.expense_type}
                name={row.expense_type}
                color={color}
                spent={row.spent}
                total={rows[0].spent}
                onPress={() => router.push({
                  pathname: '/expense-type/[name]',
                  params: { name: row.expense_type },
                })}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: sp.md, paddingTop: 56, paddingBottom: sp.sm },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  titleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: sp.sm },
  dot: { width: 10, height: 10, borderRadius: r.full },
  title: { fontSize: 17, fontFamily: font.semibold, color: colors.text },
  body: { padding: sp.lg, paddingBottom: 40 },
  sub: { fontSize: 12, fontFamily: font.medium, color: colors.textSec, letterSpacing: 1 },
  total: { fontSize: 34, fontFamily: font.monoBold, color: colors.text, marginTop: 4, marginBottom: sp.lg },
  section: { backgroundColor: colors.surface, borderRadius: r.lg, padding: sp.lg, paddingBottom: sp.md },
  sectionLabel: { fontSize: 11, fontFamily: font.medium, color: colors.textSec, letterSpacing: 1.5, marginBottom: sp.md },
  hint: { textAlign: 'center', color: colors.textTer, fontFamily: font.regular, fontSize: 13, marginTop: sp.xl },
});
