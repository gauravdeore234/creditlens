import { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../src/store';
import { CalcInput, getCalcResult } from '../src/components/CalcInput';
import { colors, sp, r } from '../src/theme';

export default function AddTransaction() {
  const { cards, addTransaction, lastCardId, setLastCardId } = useStore();
  const router = useRouter();

  const defaultCard = lastCardId && cards.find((c) => c.id === lastCardId)
    ? lastCardId
    : cards[0]?.id ?? '';

  const [expr, setExpr] = useState('');
  const [merchant, setMerchant] = useState('');
  const [note, setNote] = useState('');
  const [cardId, setCardId] = useState(defaultCard);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  const resolvedAmount = getCalcResult(expr);
  const canSave = resolvedAmount !== null && resolvedAmount > 0 && merchant.trim().length > 0 && !!cardId;

  function handleSave() {
    if (!resolvedAmount || resolvedAmount <= 0) { Alert.alert('Invalid amount', 'Enter a valid amount.'); return; }
    if (!cardId) { Alert.alert('Select a card', 'Choose which card was used.'); return; }

    const txDate = new Date(date + 'T12:00:00');
    addTransaction(cardId, resolvedAmount, merchant.trim(), note.trim() || null, txDate);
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
        {/* Amount — custom calculator, no system keyboard */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Amount (₹)</Text>
          <CalcInput expr={expr} onChange={setExpr} />
        </View>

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

        {/* Date — numeric keyboard */}
        <Field label="Date">
          <TextInput
            style={styles.input}
            value={date}
            onChangeText={setDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textTer}
            selectionColor={colors.primary}
            keyboardType="numbers-and-punctuation"
          />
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
    </KeyboardAvoidingView>
  );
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
  section: { gap: sp.sm },
  sectionLabel: { fontSize: 13, fontWeight: '500', color: colors.textSec },
  field: { gap: sp.sm },
  fieldLabel: { fontSize: 13, fontWeight: '500', color: colors.textSec },
  input: {
    height: 48, backgroundColor: colors.surface, borderRadius: r.md,
    paddingHorizontal: sp.md, fontSize: 16, color: colors.text,
    borderWidth: 1, borderColor: colors.border,
  },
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
  noCards: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: sp.xl },
  noCardsText: { fontSize: 15, color: colors.textSec, textAlign: 'center', lineHeight: 22 },
});
