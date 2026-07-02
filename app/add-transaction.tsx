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
import { colors, sp, r, font } from '../src/theme';

export default function AddTransaction() {
  const { cards, expenseTypes, addExpenseType, addTransaction, lastCardId, setLastCardId, selectedMonth } = useStore();
  const router = useRouter();

  const defaultCard = lastCardId && cards.find((c) => c.id === lastCardId)
    ? lastCardId
    : cards[0]?.id ?? '';

  const [expr, setExpr] = useState('');
  const [expenseType, setExpenseType] = useState('');
  const [addingType, setAddingType] = useState(false);
  const [newType, setNewType] = useState('');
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
  const canSave = resolvedAmount !== null && resolvedAmount > 0 && expenseType.trim().length > 0 && !!cardId;

  async function handleAddType() {
    const name = newType.trim();
    if (!name) return;
    const created = await addExpenseType(name);
    setExpenseType(created?.name ?? name);
    setNewType('');
    setAddingType(false);
  }

  function handleSave() {
    if (!resolvedAmount || resolvedAmount <= 0) { Alert.alert('Invalid amount', 'Enter a valid amount.'); return; }
    if (!expenseType.trim()) { Alert.alert('Select an expense type', 'Pick or add an expense type.'); return; }
    if (!cardId) { Alert.alert('Select a card', 'Choose which card was used.'); return; }

    addTransaction(cardId, resolvedAmount, expenseType.trim(), note.trim() || null, payableMonth);
    setLastCardId(cardId);
    router.back();
  }

  if (cards.length === 0) {
    return (
      <View style={styles.root}>
        <TopBar onClose={() => router.back()} canSave={false} onSave={handleSave} />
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
      <TopBar onClose={() => router.back()} canSave={canSave} onSave={handleSave} />

      <ScrollView
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Amount — big mono display, system keyboard, BODMAS expressions */}
        <Text style={styles.label}>Amount</Text>
        <View style={styles.amountCard}>
          <Text style={styles.amountRupee}>₹</Text>
          <TextInput
            style={styles.amountInput}
            value={expr}
            onChangeText={(t) => setExpr(sanitizeExpr(t))}
            selection={sel}
            onSelectionChange={(e) => setSel(e.nativeEvent.selection)}
            placeholder="0"
            placeholderTextColor={colors.textTer}
            selectionColor={colors.primary}
            keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric'}
            autoFocus
            returnKeyType="next"
          />
        </View>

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

        {/* Expense type */}
        <Field label="Expense type">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cardScroll} keyboardShouldPersistTaps="handled">
            {expenseTypes.map((e) => {
              const on = e.name === expenseType;
              return (
                <TouchableOpacity
                  key={e.id}
                  style={[styles.cardChip, on && { borderColor: colors.primary }]}
                  onPress={() => setExpenseType(e.name)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{e.name}</Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              style={[styles.cardChip, styles.addChip]}
              onPress={() => setAddingType(true)}
              activeOpacity={0.7}
            >
              <Ionicons name="add" size={16} color={colors.primary} />
              <Text style={[styles.chipText, { color: colors.primary }]}>New</Text>
            </TouchableOpacity>
          </ScrollView>
          {addingType && (
            <View style={styles.addTypeRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={newType}
                onChangeText={setNewType}
                placeholder="e.g. groceries, dates, movie snacks"
                placeholderTextColor={colors.textTer}
                selectionColor={colors.primary}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={handleAddType}
              />
              <TouchableOpacity
                style={[styles.addTypeBtn, !newType.trim() && styles.saveBtnDis]}
                onPress={handleAddType}
                disabled={!newType.trim()}
                activeOpacity={0.85}
              >
                <Text style={styles.saveBtnText}>Add</Text>
              </TouchableOpacity>
            </View>
          )}
        </Field>

        {/* Card selector */}
        <Field label="Card used">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cardScroll} keyboardShouldPersistTaps="handled">
            {cards.map((c) => {
              const on = c.id === cardId;
              return (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.cardChip, on && { borderColor: c.color }]}
                  onPress={() => setCardId(c.id)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.chipDot, { backgroundColor: c.color }]} />
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{c.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </Field>

        {/* Payable month */}
        <Field label="Payable month">
          <TouchableOpacity style={styles.monthSelect} onPress={() => setShowPicker(true)} activeOpacity={0.7}>
            <Text style={styles.monthSelectText}>{monthKeyLabel(payableMonth)}</Text>
            <Ionicons name="chevron-down" size={18} color={colors.textSec} />
          </TouchableOpacity>
          <Text style={styles.dateFmt}>Which month's salary this spend comes out of</Text>
        </Field>

        {/* Note */}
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

function TopBar({ onClose, canSave, onSave }: { onClose: () => void; canSave: boolean; onSave: () => void }) {
  return (
    <View style={styles.topBar}>
      <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
        <Ionicons name="close" size={22} color={colors.text} />
      </TouchableOpacity>
      <Text style={styles.title}>Add transaction</Text>
      <TouchableOpacity onPress={onSave} disabled={!canSave} style={[styles.saveBtn, !canSave && styles.saveBtnDis]} activeOpacity={0.85}>
        <Text style={styles.saveBtnText}>Save</Text>
      </TouchableOpacity>
    </View>
  );
}

// Allow only digits, decimal point, operators and brackets — strip everything
// else (letters, etc.) so the field can never hold non-numeric text.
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
      <Text style={styles.label}>{label}</Text>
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
  closeBtn: { width: 40, height: 40, borderRadius: r.full, backgroundColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontFamily: font.semibold, color: colors.text },
  saveBtn: { backgroundColor: colors.primary, paddingHorizontal: sp.md, height: 38, borderRadius: r.full, alignItems: 'center', justifyContent: 'center' },
  saveBtnDis: { opacity: 0.35 },
  saveBtnText: { color: colors.onPrimary, fontFamily: font.semibold, fontSize: 14 },
  body: { padding: sp.lg, paddingBottom: 60 },
  field: { marginTop: sp.lg },
  label: { fontSize: 12, fontFamily: font.medium, color: colors.textSec, marginBottom: sp.sm, letterSpacing: 0.5 },
  amountCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: r.lg, paddingHorizontal: sp.lg, height: 84, gap: sp.sm },
  amountRupee: { fontSize: 30, fontFamily: font.mono, color: colors.textSec },
  amountInput: { flex: 1, fontSize: 38, fontFamily: font.monoBold, color: colors.text, height: '100%' },
  opBar: { flexDirection: 'row', gap: 6, marginTop: sp.sm },
  opKey: { flex: 1, height: 46, borderRadius: r.md, backgroundColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
  opKeyText: { fontSize: 20, fontFamily: font.mono, color: colors.primary },
  calcResult: { fontSize: 14, fontFamily: font.mono, color: colors.primary, marginTop: sp.sm },
  calcError: { fontSize: 13, fontFamily: font.regular, color: colors.textTer, marginTop: sp.sm },
  input: {
    height: 52, backgroundColor: colors.surface, borderRadius: r.md,
    paddingHorizontal: sp.md, fontSize: 16, fontFamily: font.regular, color: colors.text,
  },
  cardScroll: { marginHorizontal: -sp.xs },
  cardChip: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    paddingHorizontal: sp.md, height: 42, borderRadius: r.full,
    backgroundColor: colors.surface, marginRight: sp.sm,
    borderWidth: 1.5, borderColor: 'transparent',
  },
  chipDot: { width: 8, height: 8, borderRadius: r.full },
  chipText: { fontSize: 14, fontFamily: font.medium, color: colors.textSec },
  chipTextOn: { color: colors.text, fontFamily: font.semibold },
  addChip: { gap: 3, borderColor: colors.border },
  addTypeRow: { flexDirection: 'row', alignItems: 'center', gap: sp.sm, marginTop: sp.sm },
  addTypeBtn: { backgroundColor: colors.primary, paddingHorizontal: sp.md, height: 52, borderRadius: r.md, alignItems: 'center', justifyContent: 'center' },
  dateFmt: { fontSize: 11, fontFamily: font.regular, color: colors.textTer, marginTop: 6 },
  monthSelect: {
    height: 52, backgroundColor: colors.surface, borderRadius: r.md,
    paddingHorizontal: sp.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  monthSelectText: { fontSize: 16, fontFamily: font.medium, color: colors.text },
  noCards: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: sp.xl },
  noCardsText: { fontSize: 15, fontFamily: font.regular, color: colors.textSec, textAlign: 'center', lineHeight: 22 },
});
