import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, sp, r } from '../theme';

// ─── Evaluator (BODMAS, no eval) ─────────────────────────────────────────────

function calcEval(raw: string): number | null {
  const expr = raw.replace(/×/g, '*').replace(/÷/g, '/');
  if (!expr.trim()) return null;
  try {
    const tokens = tokenize(expr);
    if (!tokens) return null;
    const result = parseExpr(tokens);
    return isFinite(result) && !isNaN(result) ? result : null;
  } catch {
    return null;
  }
}

type Token = { type: 'num'; val: number } | { type: 'op'; val: string } | { type: 'lparen' } | { type: 'rparen' };

function tokenize(expr: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (ch === ' ') { i++; continue; }
    if (/\d|\./.test(ch)) {
      let num = '';
      while (i < expr.length && /[\d.]/.test(expr[i])) num += expr[i++];
      tokens.push({ type: 'num', val: parseFloat(num) });
    } else if ('+-*/'.includes(ch)) {
      tokens.push({ type: 'op', val: ch });
      i++;
    } else if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
    } else if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
    } else {
      return null;
    }
  }
  return tokens;
}

// Recursive descent: expr = term ((+|-) term)*
//                   term = factor ((*|/) factor)*
//                   factor = num | ( expr ) | -factor

function parseExpr(tokens: Token[], pos = { i: 0 }): number {
  let left = parseTerm(tokens, pos);
  while (pos.i < tokens.length) {
    const t = tokens[pos.i];
    if (t.type === 'op' && (t.val === '+' || t.val === '-')) {
      pos.i++;
      const right = parseTerm(tokens, pos);
      left = t.val === '+' ? left + right : left - right;
    } else break;
  }
  return left;
}

function parseTerm(tokens: Token[], pos: { i: number }): number {
  let left = parseFactor(tokens, pos);
  while (pos.i < tokens.length) {
    const t = tokens[pos.i];
    if (t.type === 'op' && (t.val === '*' || t.val === '/')) {
      pos.i++;
      const right = parseFactor(tokens, pos);
      left = t.val === '*' ? left * right : left / right;
    } else break;
  }
  return left;
}

function parseFactor(tokens: Token[], pos: { i: number }): number {
  if (pos.i >= tokens.length) throw new Error('unexpected end');
  const t = tokens[pos.i];
  if (t.type === 'num') { pos.i++; return t.val; }
  if (t.type === 'lparen') {
    pos.i++;
    const val = parseExpr(tokens, pos);
    if (pos.i < tokens.length && tokens[pos.i].type === 'rparen') pos.i++;
    return val;
  }
  if (t.type === 'op' && t.val === '-') {
    pos.i++;
    return -parseFactor(tokens, pos);
  }
  throw new Error('unexpected token');
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function getCalcResult(expr: string): number | null {
  return calcEval(expr);
}

function fmt(n: number): string {
  // Show up to 2 decimal places, strip trailing zeros
  return n % 1 === 0 ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');
}

function isOperator(ch: string) {
  return '+-×÷'.includes(ch);
}

function hasOpenBrackets(expr: string) {
  let depth = 0;
  for (const ch of expr) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
  }
  return depth > 0;
}

// ─── Keypad ───────────────────────────────────────────────────────────────────

const KEYS: (string | null)[][] = [
  ['C', '(', ')', '⌫'],
  ['7', '8', '9', '÷'],
  ['4', '5', '6', '×'],
  ['1', '2', '3', '−'],
  ['.', '0', '00', '+'],
];

interface Props {
  expr: string;
  onChange: (expr: string) => void;
}

export function CalcInput({ expr, onChange }: Props) {
  const result = calcEval(expr);
  const isComplex = expr.includes('+') || expr.includes('−') || expr.includes('×') || expr.includes('÷') || expr.includes('(');
  const displayResult = result !== null && isComplex ? fmt(result) : null;

  function press(key: string) {
    if (key === 'C') { onChange(''); return; }
    if (key === '⌫') { onChange(expr.slice(0, -1)); return; }

    const last = expr.slice(-1);

    // Prevent double operators
    if (isOperator(key) && isOperator(last)) {
      onChange(expr.slice(0, -1) + key);
      return;
    }

    // Auto-close bracket if all open ones are closed
    if (key === ')' && !hasOpenBrackets(expr)) return;

    // Replace display minus with actual minus for input
    const mapped = key === '−' ? '−' : key;

    onChange(expr + mapped);
  }

  function keyStyle(key: string) {
    if (key === 'C') return [styles.key, styles.keyAction];
    if (key === '⌫') return [styles.key, styles.keyAction];
    if (isOperator(key)) return [styles.key, styles.keyOp];
    if (key === '(' || key === ')') return [styles.key, styles.keyBracket];
    return [styles.key, styles.keyNum];
  }

  function keyTextStyle(key: string) {
    if (isOperator(key)) return [styles.keyText, styles.keyTextOp];
    if (key === 'C') return [styles.keyText, styles.keyTextAction];
    if (key === '⌫') return [styles.keyText, styles.keyTextAction];
    return [styles.keyText];
  }

  return (
    <View style={styles.wrap}>
      {/* Expression display */}
      <View style={styles.display}>
        <Text style={styles.exprText} numberOfLines={2} adjustsFontSizeToFit>
          {expr || <Text style={styles.placeholder}>0</Text>}
        </Text>
        {displayResult !== null && (
          <Text style={styles.resultText}>= ₹{displayResult}</Text>
        )}
      </View>

      {/* Keypad */}
      <View style={styles.pad}>
        {KEYS.map((row, ri) => (
          <View key={ri} style={styles.row}>
            {row.map((key) =>
              key === null ? (
                <View key="empty" style={[styles.key, styles.keyEmpty]} />
              ) : (
                <TouchableOpacity
                  key={key}
                  style={keyStyle(key)}
                  onPress={() => press(key)}
                  activeOpacity={0.65}
                >
                  <Text style={keyTextStyle(key)}>{key}</Text>
                </TouchableOpacity>
              )
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: sp.sm },

  display: {
    backgroundColor: colors.surface,
    borderRadius: r.lg,
    padding: sp.md,
    paddingHorizontal: sp.lg,
    minHeight: 80,
    justifyContent: 'center',
    alignItems: 'flex-end',
    borderWidth: 1,
    borderColor: colors.border,
  },
  exprText: {
    fontSize: 36,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'right',
    letterSpacing: -0.5,
  },
  placeholder: { color: colors.textTer },
  resultText: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 4,
  },

  pad: { gap: 6 },
  row: { flexDirection: 'row', gap: 6 },
  key: {
    flex: 1,
    height: 56,
    borderRadius: r.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyNum: { backgroundColor: colors.surface },
  keyOp: { backgroundColor: colors.primary + '22' },
  keyAction: { backgroundColor: colors.surfaceHigh },
  keyBracket: { backgroundColor: colors.surfaceHigh },
  keyEmpty: { backgroundColor: 'transparent' },
  keyText: { fontSize: 20, fontWeight: '600', color: colors.text },
  keyTextOp: { color: colors.primary, fontSize: 22 },
  keyTextAction: { color: colors.textSec },
});
