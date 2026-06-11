import { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../src/store';
import { MonthPickerModal } from '../src/components/MonthPickerModal';
import { colors, sp, r } from '../src/theme';
import { monthKeyLabel, currentMonthKey } from '../src/utils/cycle';

export default function AddTransaction() {
  const { cards, addTransaction, lastCardId, setLastCardId, selectedMonth } = useStore();
  const router = useRouter();

  // Default to last used card, then first card
  const defaultCard = lastCardId && cards.find((c) => c.id === lastCardId)
    ? lastCardId
    : cards[0]?.id ?? '';

  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('');
  const [note, setNote] = useState('');
  const [cardId, setCardId] = useState(defaultCard);
  // Default the payable month to whatever month the dashboard is currently viewing.
  const [payableMonth, setPayableMonth] = useState(selectedMonth || currentMonthKey());
  const [showPicker, setShowPicker] = useState(false);

  const canSave = amount.length > 0 && merchant.trim().length > 0 && cardId;

  function handleSave() {
    const amt = parseFloat(amount.replace(/,/g, '').trim());
    if (isNaN(amt) || amt <= 0) { Alert.alert('Invalid amount', 'Enter a valid amount.'); return; }
    if (!cardId) { Alert.alert('Select a card', 'Choose which card was used.'); return; }

    addTransaction(cardId, amt, merchant.trim(), note.trim() || null, payableMonth);
    setLastCardId(cardId); // remember for next time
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
          <Text style={styles.noCardsText}>Add a card in Settings first before logging a transaction.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Add transaction</Text>
        <TouchableOpacity onPress={handleSave} disabled={!canSave} style={[styles.saveBtn, !canSave && styles.saveBtnDis]}>
          <Text style={styles.saveBtnText}>Save</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {/* Amount */}
        <View style={styles.amountWrap}>
          <Text style={styles.rupee}>₹</Text>
          <TextInput
            style={styles.amountInput}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={colors.textTer}
            selectionColor={colors.primary}
            autoFocus
          />
        </View>

        {/* Merchant */}
        <Field label="Merchant / paid to">
          <TextInput
            style={styles.input}
            value={merchant}
            onChangeText={setMerchant}
            placeholder="Swiggy, Amazon, Petrol…"
            placeholderTextColor={colors.textTer}
            selectionColor={colors.primary}
          />
        </Field>

        {/* Card selector */}
        <Field label="Card used">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cardScroll}>
            {cards.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.cardChip, c.id === cardId && { borderColor: c.color, borderWidth: 1.5 }]}
                onPress={() => setCardId(c.id)}
              >
                <View style={[styles.chipDot, { backgroundColor: c.color }]} />
                <Text style={[styles.chipText, c.id === cardId && styles.chipTextOn]}>{c.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Field>

        {/* Payable month */}
        <Field label="Payable in">
          <TouchableOpacity style={styles.monthSelect} onPress={() => setShowPicker(true)}>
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
            placeholder="e.g. annual fee, one-off purchase…"
            placeholderTextColor={colors.textTer}
            selectionColor={colors.primary}
          />
        </Field>
      </ScrollView>

      <MonthPickerModal
        visible={showPicker}
        value={payableMonth}
        onSelect={setPayableMonth}
        onClose={() => setShowPicker(false)}
      />
    </View>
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
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: sp.lg, paddingTop: 56, paddingBottom: sp.md },
  closeBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  saveBtn: { backgroundColor: colors.primary, paddingHorizontal: sp.md, height: 36, borderRadius: r.full, alignItems: 'center', justifyContent: 'center' },
  saveBtnDis: { opacity: 0.35 },
  saveBtnText: { color: colors.text, fontWeight: '700', fontSize: 14 },
  body: { padding: sp.lg, gap: sp.xl, paddingBottom: 60 },
  amountWrap: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', paddingVertical: sp.lg },
  rupee: { fontSize: 36, color: colors.textSec, fontWeight: '700', marginBottom: 8, marginRight: 4 },
  amountInput: { fontSize: 64, fontWeight: '800', color: colors.text, minWidth: 80, textAlign: 'center' },
  field: { gap: sp.sm },
  fieldLabel: { fontSize: 13, fontWeight: '500', color: colors.textSec },
  input: { height: 48, backgroundColor: colors.surface, borderRadius: r.md, paddingHorizontal: sp.md, fontSize: 16, color: colors.text, borderWidth: 1, borderColor: colors.border },
  dateFmt: { fontSize: 11, color: colors.textTer },
  monthSelect: { height: 48, backgroundColor: colors.surface, borderRadius: r.md, paddingHorizontal: sp.md, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthSelectText: { fontSize: 16, color: colors.text, fontWeight: '500' },
  cardScroll: { marginHorizontal: -sp.xs },
  cardChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: sp.md, height: 40, borderRadius: r.full, backgroundColor: colors.surface, marginRight: sp.sm, borderWidth: 1.5, borderColor: 'transparent' },
  chipDot: { width: 8, height: 8, borderRadius: r.full },
  chipText: { fontSize: 14, color: colors.textSec, fontWeight: '500' },
  chipTextOn: { color: colors.text, fontWeight: '700' },
  noCards: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: sp.xl },
  noCardsText: { fontSize: 15, color: colors.textSec, textAlign: 'center', lineHeight: 22 },
});
