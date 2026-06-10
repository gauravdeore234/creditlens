import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors, sp } from '../theme';
import { fmtMoney } from '../utils/cycle';

const SIZE = 196;
const STROKE = 18;
const R = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * R;

export function SpendRing({ percent, spent, budget }: { percent: number; spent: number; budget: number }) {
  const pct = Math.min(percent, 100);
  const offset = CIRC - (pct / 100) * CIRC;
  const ringColor = percent >= 100 ? colors.danger : percent >= 80 ? colors.warning : colors.primary;

  return (
    <View style={styles.wrap}>
      <Svg width={SIZE} height={SIZE}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={colors.surfaceHigh} strokeWidth={STROKE} fill="none" />
        <Circle
          cx={SIZE / 2} cy={SIZE / 2} r={R}
          stroke={ringColor} strokeWidth={STROKE} fill="none"
          strokeDasharray={CIRC} strokeDashoffset={offset}
          strokeLinecap="round" rotation="-90" origin={`${SIZE / 2},${SIZE / 2}`}
        />
      </Svg>
      <View style={styles.center}>
        <Text style={styles.pct}>{pct}%</Text>
        <Text style={styles.spent}>{fmtMoney(spent)}</Text>
        <Text style={styles.of}>of {fmtMoney(budget)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  center: { position: 'absolute', alignItems: 'center' },
  pct: { fontSize: 38, fontWeight: '800', color: colors.text },
  spent: { fontSize: 15, fontWeight: '600', color: colors.text, marginTop: 2 },
  of: { fontSize: 12, color: colors.textSec, marginTop: 1 },
});
