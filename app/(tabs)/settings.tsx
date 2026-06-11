import { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, Modal, TextInput,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../src/store';
import { colors, sp, r, CARD_COLORS } from '../../src/theme';
import { getMonthName } from '../../src/utils/cycle';

const MONTHS = Array.from({ length: 12 }, (_, i) => ({ num: i + 1, name: getMonthName(i + 1).slice(0, 3) }));

export default function Settings() {
  const { budgetAmount, salaryMonth, cards, saveSettings, addCard, editCard, removeCard, signOut } = useStore();

  const [budget, setBudget] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(1);

  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');

  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');

  useFocusEffect(useCallback(() => {
    setBudget(budgetAmount > 0 ? String(budgetAmount) : '');
    setSelectedMonth(salaryMonth);
  }, [budgetAmount, salaryMonth]));

  async function handleSave() {
    const amount = parseFloat(budget.replace(/,/g, '').trim());
    if (!budget || isNaN(amount) || amount <= 0) {
      Alert.alert('Invalid budget', 'Enter a valid amount greater than 0.');
      return;
    }
    await saveSettings(amount, selectedMonth);
    Alert.alert('Saved', 'Your settings have been updated.');
  }

  function confirmSignOut() {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: signOut },
    ]);
  }

  function handleAddCard() {
    if (!newName.trim()) return;
    addCard(newName.trim());
    setNewName('');
    setShowAdd(false);
  }

  function openEdit(card: { id: string; name: string; color: string }) {
    setEditId(card.id);
    setEditName(card.name);
    setEditColor(card.color);
  }

  function handleEditSave() {
    if (!editId || !editName.trim()) return;
    editCard(editId, editName.trim(), editColor);
    setEditId(null);
  }

  function confirmRemove(id: string, name: string) {
    Alert.alert('Remove card', `Remove "${name}" and all its transactions?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeCard(id) },
    ]);
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Settings</Text>

      {/* Budget */}
      <Block title="Budget">
        <Field label="Monthly budget (₹)">
          <TextInput
            style={styles.input}
            value={budget}
            onChangeText={setBudget}
            keyboardType="numeric"
            placeholder="50000"
            placeholderTextColor={colors.textTer}
            selectionColor={colors.primary}
          />
        </Field>

        <Field label="Salary month — expenses this month are payable from">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.monthScroll}>
            {MONTHS.map((m) => (
              <TouchableOpacity
                key={m.num}
                style={[styles.monthChip, m.num === selectedMonth && styles.monthChipOn]}
                onPress={() => setSelectedMonth(m.num)}
              >
                <Text style={[styles.monthText, m.num === selectedMonth && styles.monthTextOn]}>{m.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Text style={styles.monthHint}>
            Dashboard will show: "Payable in {getMonthName(selectedMonth)}'s salary"
          </Text>
        </Field>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>Save changes</Text>
        </TouchableOpacity>
      </Block>

      {/* Cards */}
      <Block title="Cards">
        {cards.length === 0 && (
          <Text style={styles.noCards}>No cards yet. Add one below.</Text>
        )}
        {cards.map((card) => (
          <View key={card.id} style={styles.cardRow}>
            <View style={[styles.colorDot, { backgroundColor: card.color }]} />
            <Text style={styles.cardName}>{card.name}</Text>
            <TouchableOpacity onPress={() => openEdit(card)} style={styles.iconBtn}>
              <Ionicons name="pencil-outline" size={16} color={colors.textSec} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => confirmRemove(card.id, card.name)} style={styles.iconBtn}>
              <Ionicons name="trash-outline" size={16} color={colors.danger} />
            </TouchableOpacity>
          </View>
        ))}
        <TouchableOpacity style={styles.addCardBtn} onPress={() => setShowAdd(true)}>
          <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
          <Text style={styles.addCardText}>Add card</Text>
        </TouchableOpacity>
      </Block>

      {/* Add card modal */}
      <Modal visible={showAdd} transparent animationType="slide">
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Add card</Text>
            <TextInput
              style={styles.sheetInput}
              placeholder="Card name (e.g. Scapia, ICICI Coral)"
              placeholderTextColor={colors.textTer}
              value={newName}
              onChangeText={setNewName}
              autoFocus
              selectionColor={colors.primary}
            />
            <View style={styles.sheetRow}>
              <TouchableOpacity style={[styles.sheetBtn, styles.sheetCancel]} onPress={() => { setShowAdd(false); setNewName(''); }}>
                <Text style={styles.sheetCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.sheetBtn, styles.sheetConfirm, !newName.trim() && styles.sheetBtnDis]} onPress={handleAddCard} disabled={!newName.trim()}>
                <Text style={styles.sheetConfirmText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Sign out */}
      <TouchableOpacity style={styles.signOutBtn} onPress={confirmSignOut}>
        <Text style={styles.signOutText}>Sign out</Text>
      </TouchableOpacity>

      {/* Edit card modal */}
      <Modal visible={!!editId} transparent animationType="slide">
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Edit card</Text>
            <TextInput
              style={styles.sheetInput}
              value={editName}
              onChangeText={setEditName}
              autoFocus
              selectionColor={colors.primary}
              placeholderTextColor={colors.textTer}
            />
            <Text style={styles.colorLabel}>Color</Text>
            <View style={styles.colorRow}>
              {CARD_COLORS.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[styles.colorChip, { backgroundColor: c }, c === editColor && styles.colorChipOn]}
                  onPress={() => setEditColor(c)}
                />
              ))}
            </View>
            <View style={styles.sheetRow}>
              <TouchableOpacity style={[styles.sheetBtn, styles.sheetCancel]} onPress={() => setEditId(null)}>
                <Text style={styles.sheetCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.sheetBtn, styles.sheetConfirm]} onPress={handleEditSave}>
                <Text style={styles.sheetConfirmText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={bs.wrap}>
      <Text style={bs.title}>{title}</Text>
      <View style={bs.body}>{children}</View>
    </View>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={bs.field}>
      <Text style={bs.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

const bs = StyleSheet.create({
  wrap: { marginBottom: sp.xl },
  title: { fontSize: 11, fontWeight: '700', color: colors.textSec, letterSpacing: 1, textTransform: 'uppercase', marginBottom: sp.sm },
  body: { backgroundColor: colors.surface, borderRadius: r.lg, padding: sp.md, gap: sp.md },
  field: { gap: sp.sm },
  fieldLabel: { fontSize: 13, color: colors.textSec, fontWeight: '500' },
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: sp.lg, paddingTop: 56, paddingBottom: 40 },
  heading: { fontSize: 24, fontWeight: '800', color: colors.text, marginBottom: sp.lg },
  input: { height: 48, backgroundColor: colors.surfaceHigh, borderRadius: r.md, paddingHorizontal: sp.md, fontSize: 16, color: colors.text, borderWidth: 1, borderColor: colors.border },
  monthScroll: { marginHorizontal: -sp.xs },
  monthChip: { paddingHorizontal: sp.md, height: 38, borderRadius: r.full, backgroundColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center', marginRight: 6 },
  monthChipOn: { backgroundColor: colors.primary },
  monthText: { fontSize: 13, color: colors.textSec, fontWeight: '500' },
  monthTextOn: { color: colors.text, fontWeight: '700' },
  monthHint: { fontSize: 11, color: colors.textTer, marginTop: 2 },
  saveBtn: { backgroundColor: colors.primary, height: 48, borderRadius: r.md, alignItems: 'center', justifyContent: 'center' },
  saveBtnText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  noCards: { fontSize: 13, color: colors.textTer, textAlign: 'center', paddingVertical: sp.sm },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: sp.sm },
  colorDot: { width: 12, height: 12, borderRadius: r.full },
  cardName: { flex: 1, fontSize: 15, fontWeight: '500', color: colors.text },
  iconBtn: { padding: sp.xs },
  addCardBtn: { flexDirection: 'row', alignItems: 'center', gap: sp.xs, paddingVertical: sp.xs },
  addCardText: { fontSize: 14, color: colors.primary, fontWeight: '500' },
  overlay: { flex: 1, backgroundColor: '#000000AA', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: r.xl, borderTopRightRadius: r.xl, padding: sp.lg, paddingBottom: 40, gap: sp.md },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  sheetInput: { height: 48, backgroundColor: colors.surfaceHigh, borderRadius: r.md, paddingHorizontal: sp.md, fontSize: 16, color: colors.text },
  sheetRow: { flexDirection: 'row', gap: sp.sm },
  sheetBtn: { flex: 1, height: 48, borderRadius: r.md, alignItems: 'center', justifyContent: 'center' },
  sheetCancel: { backgroundColor: colors.surfaceHigh },
  sheetConfirm: { backgroundColor: colors.primary },
  sheetBtnDis: { opacity: 0.4 },
  sheetCancelText: { color: colors.text, fontWeight: '600' },
  sheetConfirmText: { color: colors.text, fontWeight: '600' },
  colorLabel: { fontSize: 13, color: colors.textSec, fontWeight: '500' },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: sp.sm },
  colorChip: { width: 32, height: 32, borderRadius: r.full },
  colorChipOn: { borderWidth: 3, borderColor: colors.text },
  signOutBtn: { height: 48, borderRadius: r.md, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.danger, marginTop: sp.xs },
  signOutText: { color: colors.danger, fontWeight: '600', fontSize: 15 },
});
