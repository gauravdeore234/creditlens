import { useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, KeyboardAvoidingView, Platform, Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStore, UNBUCKETED } from '../store';
import { getCalcResult } from './CalcInput';
import { MonthPickerModal } from './MonthPickerModal';
import { monthKeyLabel } from '../utils/cycle';
import { colors, sp, r, font } from '../theme';

export interface TransactionFormValues {
  cardId: string;
  amount: number;
  expenseType: string;
  note: string | null;
  payableMonth: string;
  amountExpr: string | null;
}

export interface TransactionFormInitial {
  expr: string;
  expenseType: string;
  cardId: string;
  payableMonth: string;
  note: string;
}

interface Props {
  title: string;
  submitLabel: string;
  initial: TransactionFormInitial;
  onSubmit: (values: TransactionFormValues) => void;
  onClose: () => void;
  // Edit-mode extras
  onDelete?: () => void;
  onToggleCounted?: (next: boolean) => void;
  isCounted?: boolean;
}

// Shared add/edit transaction form: amount (BODMAS) + operator bar, a searchable
// expense-type picker with inline add, the bucket it maps to, card, payable month
// and note. Used by both app/add-transaction.tsx and app/transaction/[id].tsx.
export function TransactionForm({
  title, submitLabel, initial, onSubmit, onClose, onDelete, onToggleCounted, isCounted,
}: Props) {
  const cards = useStore((s) => s.cards);
  const expenseTypes = useStore((s) => s.expenseTypes);
  const buckets = useStore((s) => s.buckets);
  const addExpenseType = useStore((s) => s.addExpenseType);

  const [expr, setExpr] = useState(initial.expr);
  const [expenseType, setExpenseType] = useState(initial.expenseType);
  const [typeQuery, setTypeQuery] = useState('');
  const [note, setNote] = useState(initial.note);
  const [cardId, setCardId] = useState(initial.cardId);
  const [payableMonth, setPayableMonth] = useState(initial.payableMonth);
  const [showPicker, setShowPicker] = useState(false);
  const [sel, setSel] = useState({ start: 0, end: 0 });

  function insertOp(op: string) {
    const start = sel.start, end = sel.end;
    const next = expr.slice(0, start) + op + expr.slice(end);
    setExpr(next);
    const caret = start + op.length;
    setSel({ start: caret, end: caret });
  }

  const resolvedAmount = getCalcResult(expr);
  const isExpression = /[+\-*/×÷()]/.test(expr.trim().slice(1));
  const canSave = resolvedAmount !== null && resolvedAmount > 0 && expenseType.trim().length > 0 && !!cardId;

  const q = typeQuery.trim().toLowerCase();
  const filtered = useMemo(
    () => (q ? expenseTypes.filter((e) => e.name.toLowerCase().includes(q)) : expenseTypes),
    [expenseTypes, q],
  );
  const exactMatch = expenseTypes.some((e) => e.name.toLowerCase() === q);

  // Bucket the selected expense type maps to (for the caption line).
  const selectedBucketName = useMemo(() => {
    const et = expenseTypes.find((e) => e.name === expenseType);
    if (!et || !et.bucket_id) return UNBUCKETED.name;
    return buckets.find((b) => b.id === et.bucket_id)?.name ?? UNBUCKETED.name;
  }, [expenseTypes, buckets, expenseType]);

  async function handleAddType() {
    const name = typeQuery.trim();
    if (!name) return;
    const created = await addExpenseType(name);
    setExpenseType(created?.name ?? name);
    setTypeQuery('');
  }

  function handleSubmit() {
    if (!resolvedAmount || resolvedAmount <= 0) { Alert.alert('Invalid amount', 'Enter a valid amount.'); return; }
    if (!expenseType.trim()) { Alert.alert('Select an expense type', 'Pick or add an expense type.'); return; }
    if (!cardId) { Alert.alert('Select a card', 'Choose which card was used.'); return; }
    onSubmit({
      cardId,
      amount: resolvedAmount,
      expenseType: expenseType.trim(),
      note: note.trim() || null,
      payableMonth,
      amountExpr: expr.trim() || null,
    });
  }

  if (cards.length === 0) {
    return (
      <View style={styles.root}>
        <TopBar onClose={onClose} title={title} submitLabel={submitLabel} canSave={false} onSubmit={handleSubmit} />
        <View style={styles.noCards}>
          <Text style={styles.noCardsText}>Add a card in Settings first.</Text>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TopBar onClose={onClose} title={title} submitLabel={submitLabel} canSave={canSave} onSubmit={handleSubmit} />

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {/* Amount */}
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
            autoFocus={submitLabel !== 'Save'}
            returnKeyType="next"
          />
        </View>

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

        {/* Expense type — searchable */}
        <Field label="Expense type">
          {expenseType.trim().length > 0 && (
            <View style={styles.selectedRow}>
              <Ionicons name="pricetag" size={14} color={colors.primary} />
              <Text style={styles.selectedText}>{expenseType}</Text>
              <Text style={styles.selectedBucket}>Bucket · {selectedBucketName}</Text>
            </View>
          )}
          <TextInput
            style={styles.input}
            value={typeQuery}
            onChangeText={setTypeQuery}
            placeholder="Search or add an expense type…"
            placeholderTextColor={colors.textTer}
            selectionColor={colors.primary}
            returnKeyType="done"
            onSubmitEditing={() => { if (!exactMatch) handleAddType(); }}
          />
          <View style={styles.typeList}>
            <ScrollView
              style={{ maxHeight: 220 }}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {filtered.map((e, i) => {
                const on = e.name === expenseType;
                return (
                  <TouchableOpacity
                    key={e.id}
                    style={[styles.typeRow, i > 0 && styles.typeRowBorder]}
                    onPress={() => { setExpenseType(e.name); setTypeQuery(''); }}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.typeName, on && styles.typeNameOn]}>{e.name}</Text>
                    {on && <Ionicons name="checkmark" size={16} color={colors.primary} />}
                  </TouchableOpacity>
                );
              })}
              {q.length > 0 && !exactMatch && (
                <TouchableOpacity style={[styles.typeRow, filtered.length > 0 && styles.typeRowBorder]} onPress={handleAddType} activeOpacity={0.7}>
                  <Ionicons name="add" size={16} color={colors.primary} />
                  <Text style={[styles.typeName, { color: colors.primary, marginLeft: 6 }]}>Add "{typeQuery.trim()}"</Text>
                </TouchableOpacity>
              )}
              {filtered.length === 0 && q.length === 0 && (
                <Text style={styles.typeEmpty}>No expense types yet — type above to add one.</Text>
              )}
            </ScrollView>
          </View>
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

        {/* Edit-mode: count toggle + delete */}
        {onToggleCounted && (
          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.toggleLabel}>Count toward budget</Text>
              <Text style={styles.dateFmt}>Turn off to exclude this spend from totals</Text>
            </View>
            <Switch
              value={!!isCounted}
              onValueChange={onToggleCounted}
              trackColor={{ false: colors.surfaceHigh, true: colors.primarySoft }}
              thumbColor={isCounted ? colors.primary : colors.textTer}
              ios_backgroundColor={colors.surfaceHigh}
            />
          </View>
        )}
        {onDelete && (
          <TouchableOpacity style={styles.deleteBtn} onPress={onDelete} activeOpacity={0.7}>
            <Ionicons name="trash-outline" size={18} color={colors.danger} />
            <Text style={styles.deleteText}>Delete transaction</Text>
          </TouchableOpacity>
        )}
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

function TopBar({ onClose, title, submitLabel, canSave, onSubmit }: { onClose: () => void; title: string; submitLabel: string; canSave: boolean; onSubmit: () => void }) {
  return (
    <View style={styles.topBar}>
      <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
        <Ionicons name="close" size={22} color={colors.text} />
      </TouchableOpacity>
      <Text style={styles.title}>{title}</Text>
      <TouchableOpacity onPress={onSubmit} disabled={!canSave} style={[styles.saveBtn, !canSave && styles.saveBtnDis]} activeOpacity={0.85}>
        <Text style={styles.saveBtnText}>{submitLabel}</Text>
      </TouchableOpacity>
    </View>
  );
}

// Allow only digits, decimal point, operators and brackets.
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
  selectedRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: sp.sm },
  selectedText: { fontSize: 15, fontFamily: font.semibold, color: colors.text },
  selectedBucket: { flex: 1, textAlign: 'right', fontSize: 12, fontFamily: font.regular, color: colors.textSec },
  typeList: { marginTop: sp.sm, backgroundColor: colors.surface, borderRadius: r.md, overflow: 'hidden' },
  typeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: sp.md, height: 46 },
  typeRowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  typeName: { fontSize: 15, fontFamily: font.medium, color: colors.textSec },
  typeNameOn: { color: colors.text, fontFamily: font.semibold },
  typeEmpty: { fontSize: 13, fontFamily: font.regular, color: colors.textTer, padding: sp.md },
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
  dateFmt: { fontSize: 11, fontFamily: font.regular, color: colors.textTer, marginTop: 6 },
  monthSelect: {
    height: 52, backgroundColor: colors.surface, borderRadius: r.md,
    paddingHorizontal: sp.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  monthSelectText: { fontSize: 16, fontFamily: font.medium, color: colors.text },
  toggleRow: { flexDirection: 'row', alignItems: 'center', marginTop: sp.xl, backgroundColor: colors.surface, borderRadius: r.md, padding: sp.md },
  toggleLabel: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: r.md, borderWidth: 1, borderColor: colors.danger, marginTop: sp.lg },
  deleteText: { color: colors.danger, fontFamily: font.semibold, fontSize: 15 },
  noCards: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: sp.xl },
  noCardsText: { fontSize: 15, fontFamily: font.regular, color: colors.textSec, textAlign: 'center', lineHeight: 22 },
});
