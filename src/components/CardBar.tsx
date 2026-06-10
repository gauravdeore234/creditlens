import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, sp, r } from '../theme';
import { fmtMoney } from '../utils/cycle';

export function CardBar({ name, color, spent, budget }: { name: string; color: string; spent: number; budget: number }) {
  const pct = budget > 0 ? Math.min((spent / budget) * 100, 100) : 0;
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <View style={styles.info}>
        <View style={styles.top}>
          <Text style={styles.name} numberOfLines={1}>{name}</Text>
          <Text style={styles.amt}>{fmtMoney(spent)}</Text>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${pct}%` as any, backgroundColor: color }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: sp.sm, marginBottom: sp.md },
  dot: { width: 10, height: 10, borderRadius: r.full, marginTop: 1 },
  info: { flex: 1 },
  top: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  name: { fontSize: 14, color: colors.text, fontWeight: '500', flex: 1, marginRight: sp.sm },
  amt: { fontSize: 14, color: colors.text, fontWeight: '600' },
  track: { height: 4, backgroundColor: colors.surfaceHigh, borderRadius: r.full, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: r.full },
});
