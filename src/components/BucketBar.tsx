import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, sp, r, font } from '../theme';
import { fmtMoney } from '../utils/cycle';

// A drill-down spend row: name, spent (mono), a colored fill bar and a chevron.
// Used for buckets (dashboard) and expense types (bucket detail). `total` scales
// the fill (usually the largest sibling's spend, so the top row reads as full).
function BucketBarBase({
  name, color, spent, total, onPress,
}: { name: string; color: string; spent: number; total: number; onPress?: () => void }) {
  const pct = total > 0 ? Math.min((spent / total) * 100, 100) : 0;
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={onPress ? 0.7 : 1} disabled={!onPress}>
      <View style={styles.top}>
        <View style={styles.nameWrap}>
          <View style={[styles.dot, { backgroundColor: color }]} />
          <Text style={styles.name} numberOfLines={1}>{name}</Text>
        </View>
        <View style={styles.right}>
          <Text style={styles.amt}>{fmtMoney(spent)}</Text>
          {onPress && <Ionicons name="chevron-forward" size={14} color={colors.textTer} />}
        </View>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%` as any, backgroundColor: color }]} />
      </View>
    </TouchableOpacity>
  );
}

export const BucketBar = React.memo(BucketBarBase);

const styles = StyleSheet.create({
  row: { marginBottom: sp.md },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  nameWrap: { flexDirection: 'row', alignItems: 'center', gap: sp.sm, flex: 1, marginRight: sp.sm },
  dot: { width: 9, height: 9, borderRadius: r.full },
  name: { fontSize: 14, color: colors.text, fontFamily: font.medium, flexShrink: 1 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  amt: { fontSize: 14, color: colors.text, fontFamily: font.mono },
  track: { height: 5, backgroundColor: colors.surfaceHigh, borderRadius: r.full, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: r.full },
});
