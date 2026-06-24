import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, sp, r, font } from '../theme';
import { fmtMoney } from '../utils/cycle';

// One "by card" row on the dashboard: name, spent (mono), and a colored fill bar.
function CardBarBase({ name, color, spent, budget }: { name: string; color: string; spent: number; budget: number }) {
  const pct = budget > 0 ? Math.min((spent / budget) * 100, 100) : 0;
  return (
    <View style={styles.row}>
      <View style={styles.top}>
        <Text style={styles.name} numberOfLines={1}>{name}</Text>
        <Text style={styles.amt}>{fmtMoney(spent)}</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%` as any, backgroundColor: color }]} />
      </View>
    </View>
  );
}

export const CardBar = React.memo(CardBarBase);

const styles = StyleSheet.create({
  row: { marginBottom: sp.md },
  top: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  name: { fontSize: 14, color: colors.text, fontFamily: font.medium, flex: 1, marginRight: sp.sm },
  amt: { fontSize: 14, color: colors.text, fontFamily: font.mono },
  track: { height: 5, backgroundColor: colors.surfaceHigh, borderRadius: r.full, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: r.full },
});
