import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors, font } from '../theme';
import { fmtMoney } from '../utils/cycle';

const SIZE = 230;
const STROKE = 14;
const R = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * R;

// Gold spend gauge. Shows what's LEFT TO SPEND as the hero number.
function SpendRingBase({ percent, remaining, budget }: { percent: number; remaining: number; budget: number }) {
  const pct = Math.max(0, Math.min(percent, 100));
  const offset = CIRC - (pct / 100) * CIRC;
  const ringColor = percent >= 100 ? colors.danger : percent >= 85 ? colors.amber : colors.primary;
  const over = remaining < 0;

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
        <Text style={styles.caption}>{over ? 'OVER BUDGET' : 'LEFT TO SPEND'}</Text>
        <Text style={[styles.amount, over && { color: colors.danger }]}>{fmtMoney(Math.abs(remaining))}</Text>
        <Text style={styles.sub}>{Math.round(percent)}% of {fmtMoney(budget)} used</Text>
      </View>
    </View>
  );
}

export const SpendRing = React.memo(SpendRingBase);

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  center: { position: 'absolute', alignItems: 'center' },
  caption: { fontSize: 11, fontFamily: font.medium, color: colors.textSec, letterSpacing: 1.5 },
  amount: { fontSize: 40, fontFamily: font.monoBold, color: colors.text, marginTop: 6, letterSpacing: -1 },
  sub: { fontSize: 12, fontFamily: font.regular, color: colors.textSec, marginTop: 6 },
});
