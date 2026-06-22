import { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../src/store';
import { getCalcResult } from '../src/components/CalcInput';
import { MonthPickerModal } from '../src/components/MonthPickerModal';
import { monthKeyLabel, currentMonthKey } from '../src/utils/cycle';
import { colors, sp, r } from '../src/theme';

export default function AddTransaction() {
  const { cards, addTransaction, lastCardId, setLastCardId, selectedMonth } = useStore();
  const router = useRouter();

  const defaultCard = lastCardId && cards.find((c) => c.id === lastCardId)
    ? lastCardId
    : cards[0]?.id ?? '';

  const [expr, setExpr] = useState('');
  const [merchant, setMerchant] = useState('');
  const [note, setNote] = useState('');
  const [cardId, setCardId] = useState(defaultCard);
  // Default the payable month to whatever month the dashboard is currently viewing.
  const [payableMonth, setPayableMonth] = useState(selectedMonth || currentMonthKey());
  const [showPicker, setShowPicker] = useState(false);
  const [sel, setSel] = useState({ start: 0, end: 0 });

  // Insert an operator/bracket at the cursor (numeric keyboards lack these keys).
  function insertOp(op: string) {
    const start = sel.start, end = sel.end;
    const next = expr.slice(0, start) + op + expr.slice(end);
    setExpr(next);
    const caret = start + op.length;
    setSel({ start: caret, end: caret });
  }

  const resolvedAmount = getCalcResult(expr);
  const isExpression = /[+\-*/×÷()]/.test(expr.trim().slice(1)); // operator after first char
  const canSave = resolvedAmount !== null && resolvedAmount > 0 && merchant.trim().length > 0 && !!cardId;

  function handleSave() {
    if (!resolvedAmount || resolvedAmount <= 0) { Alert.alert('Invalid amount', 'Enter a valid amount.'); return; }
    if (!cardId) { Alert.alert('Select a card', 'Choose which card was used.'); return; }

    addTransaction(cardId, resolvedAmount, merchant.trim(), note.trim() || null, payableMonth);
    setLastCardId(cardId);
    router.back();
  }

  if (cards.length === 0) {
    return (
      <View style={styles.root}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.title}>Add transaction</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.noCards}>
          <Text style={styles.noCardsText}>Add a card in Settings first.</Text>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Add transaction</Text>
        <TouchableOpacity
          onPress={handleSave}
          disabled={!canSave}
          style={[styles.saveBtn, !canSave && styles.saveBtnDis]}
        >
          <Text style={styles.saveBtnText}>Save</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Amount — system keyboard, supports + - × ÷ ( ) with BODMAS */}
        <Field label="Amount (₹)">
          <TextInput
            style={styles.input}
            value={expr}
            onChangeText={(t) => setExpr(sanitizeExpr(t))}
            selection={sel}
            onSelectionChange={(e) => setSel(e.nativeEvent.selection)}
            placeholder="e.g. 1200 or (500+250)*2"
            placeholderTextColor={colors.textTer}
            selectionColor={colors.primary}
            keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric'}
            autoFocus
            returnKeyType="next"
          />
          {/* Operator bar — numeric keyboard has no + × ÷ ( ) keys */}
          <View style={styles.opBar}>
            {['+', '-', '*', '/', '(', ')'].map((op) => (
              <TouchableOpacity key={op} style={styles.opKey} onPress={() => insertOp(op)} activeOpacity={0.6}>
                <Text style={styles.opKeyText}>{op === '*' ? '×' : op === '/' ? '÷' : op === '-' ? '−' : op}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {isExpression && resolvedAmount !== null && (
            <Text style={styles.calcResult}>= ₹{formatAmount(resolvedAmount)}</Text>
          )}
          {expr.trim().length > 0 && resolvedAmount === null && (
            <Text style={styles.calcError}>Invalid expression</Text>
          )}
        </Field>

        {/* Merchant — text keyboard */}
        <Field label="Merchant / paid to">
          <TextInput
            style={styles.input}
            value={merchant}
            onChangeText={setMerchant}
            placeholder="Swiggy, Amazon, Metro…"
            placeholderTextColor={colors.textTer}
            selectionColor={colors.primary}
            keyboardType="default"
            returnKeyType="next"
          />
        </Field>

        {/* Card selector */}
        <Field label="Card used">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cardScroll}>
            {cards.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[
                  styles.cardChip,
                  c.id === cardId && { borderColor: c.color, borderWidth: 1.5 },
                ]}
                onPress={() => setCardId(c.id)}
              >
                <View style={[styles.chipDot, { backgroundColor: c.color }]} />
                <Text style={[styles.chipText, c.id === cardId && styles.chipTextOn]}>
                  {c.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Field>

        {/* Payable month */}
        <Field label="Payable month">
          <TouchableOpacity style={styles.monthSelect} onPress={() => setShowPicker(true)}>
            <Text style={styles.monthSelectText}>{monthKeyLabel(payableMonth)}</Text>
            <Ionicons name="chevron-down" size={18} color={colors.textSec} />
          </TouchableOpacity>
          <Text style={styles.dateFmt}>Which month's salary this spend comes out of</Text>
        </Field>

        {/* Note — text keyboard */}
        <Field label="Note (optional)">
          <TextInput
            style={styles.input}
            value={note}
            onChangeText={setNote}
            placeholder="e.g. annual fee, one-off…"
            placeholderTextColor={colors.textTer}
            selectionColor={colors.primary}
            keyboardType="default"
          />
        </Field>
      </ScrollView>

      <MonthPickerModal
        visible={showPicker}
        value={payableMonth}
        onSelect={(m) => { setPayableMonth(m); setShowPicker(false); }}
        onClose={() => setShowPicker(false)}
      />
    </KeyboardAvoidingView>
  );
}

// Allow only digits, decimal point, operators and brackets — strip everything
// else (letters, etc.) so the field can never hold non-numeric text. Normalize
// the common typed variants to the operators the evaluator understands.
function sanitizeExpr(input: string): string {
  return input
    .replace(/x/gi, '*')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/[^0-9.+\-*/()]/g, '');
}

function formatAmount(n: number): string {
  return n % 1 === 0 ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: sp.lg, paddingTop: 56, paddingBottom: sp.md,
  },
  closeBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  saveBtn: {
    backgroundColor: colors.primary, paddingHorizontal: sp.md,
    height: 36, borderRadius: r.full, alignItems: 'center', justifyContent: 'center',
  },
  saveBtnDis: { opacity: 0.35 },
  saveBtnText: { color: colors.text, fontWeight: '700', fontSize: 14 },
  body: { padding: sp.lg, gap: sp.lg, paddingBottom: 60 },
  field: { gap: sp.sm },
  fieldLabel: { fontSize: 13, fontWeight: '500', color: colors.textSec },
  input: {
    height: 48, backgroundColor: colors.surface, borderRadius: r.md,
    paddingHorizontal: sp.md, fontSize: 16, color: colors.text,
    borderWidth: 1, borderColor: colors.border,
  },
  opBar: { flexDirection: 'row', gap: 6, marginTop: 2 },
  opKey: {
    flex: 1, height: 44, borderRadius: r.md,
    backgroundColor: colors.primary + '22',
    alignItems: 'center', justifyContent: 'center',
  },
  opKeyText: { fontSize: 20, fontWeight: '700', color: colors.primary },
  calcResult: { fontSize: 14, color: colors.primary, fontWeight: '600', paddingHorizontal: sp.xs },
  calcError: { fontSize: 13, color: colors.textTer, paddingHorizontal: sp.xs },
  cardScroll: { marginHorizontal: -sp.xs },
  cardChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: sp.md, height: 40, borderRadius: r.full,
    backgroundColor: colors.surface, marginRight: sp.sm,
    borderWidth: 1.5, borderColor: 'transparent',
  },
  chipDot: { width: 8, height: 8, borderRadius: r.full },
  chipText: { fontSize: 14, color: colors.textSec, fontWeight: '500' },
  chipTextOn: { color: colors.text, fontWeight: '700' },
  dateFmt: { fontSize: 11, color: colors.textTer },
  monthSelect: {
    height: 48, backgroundColor: colors.surface, borderRadius: r.md,
    paddingHorizontal: sp.md, borderWidth: 1, borderColor: colors.border,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  monthSelectText: { fontSize: 16, color: colors.text, fontWeight: '500' },
  noCards: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: sp.xl },
  noCardsText: { fontSize: 15, color: colors.textSec, textAlign: 'center', lineHeight: 22 },
});
