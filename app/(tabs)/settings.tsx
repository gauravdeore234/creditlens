import { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, Modal, TextInput,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../src/store';
import { colors, sp, r, font, CARD_COLORS } from '../../src/theme';

export default function Settings() {
  const { budgetAmount, cards, saveSettings, addCard, editCard, removeCard, signOut } = useStore();

  const [budget, setBudget] = useState('');

  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');

  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');

  useFocusEffect(useCallback(() => {
    setBudget(budgetAmount > 0 ? String(budgetAmount) : '');
  }, [budgetAmount]));

  async function handleSave() {
    const amount = parseFloat(budget.replace(/,/g, '').trim());
    if (!budget || isNaN(amount) || amount <= 0) {
      Alert.alert('Invalid budget', 'Enter a valid amount greater than 0.');
      return;
    }
    await saveSettings(amount);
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
    <ScrollView style={styles.root} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.heading}>Settings</Text>

      {/* Monthly budget */}
      <Text style={styles.sectionLabel}>MONTHLY BUDGET</Text>
      <View style={styles.budgetCard}>
        <Text style={styles.rupee}>₹</Text>
        <TextInput
          style={styles.budgetInput}
          value={budget}
          onChangeText={setBudget}
          keyboardType="numeric"
          placeholder="80,000"
          placeholderTextColor={colors.textTer}
          selectionColor={colors.primary}
        />
      </View>
      <Text style={styles.budgetHint}>
        Applies to each payable month. Pick a transaction's payable month when you add it.
      </Text>
      <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.85}>
        <Text style={styles.saveBtnText}>Save changes</Text>
      </TouchableOpacity>

      {/* Cards */}
      <Text style={[styles.sectionLabel, { marginTop: sp.xl }]}>CARDS</Text>
      <View style={styles.cardsCard}>
        {cards.length === 0 && <Text style={styles.noCards}>No cards yet. Add one below.</Text>}
        {cards.map((card, i) => (
          <TouchableOpacity
            key={card.id}
            style={[styles.cardRow, i > 0 && styles.cardRowBorder]}
            activeOpacity={0.7}
            onPress={() => openEdit(card)}
            onLongPress={() => confirmRemove(card.id, card.name)}
          >
            <View style={[styles.colorDot, { backgroundColor: card.color }]} />
            <Text style={styles.cardName}>{card.name}</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.textTer} />
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={styles.addCardBtn} onPress={() => setShowAdd(true)} activeOpacity={0.7}>
          <Ionicons name="add" size={18} color={colors.primary} />
          <Text style={styles.addCardText}>Add card</Text>
        </TouchableOpacity>
      </View>

      {/* Sign out */}
      <TouchableOpacity style={styles.signOutBtn} onPress={confirmSignOut} activeOpacity={0.7}>
        <Text style={styles.signOutText}>Sign out</Text>
      </TouchableOpacity>

      {/* Add card modal */}
      <Modal visible={showAdd} transparent animationType="slide" onRequestClose={() => setShowAdd(false)}>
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

      {/* Edit card modal */}
      <Modal visible={!!editId} transparent animationType="slide" onRequestClose={() => setEditId(null)}>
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

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: sp.lg, paddingTop: 64, paddingBottom: 40 },
  heading: { fontSize: 28, fontFamily: font.bold, color: colors.text, marginBottom: sp.xl },
  sectionLabel: { fontSize: 11, fontFamily: font.medium, color: colors.textSec, letterSpacing: 1.5, marginBottom: sp.sm },
  budgetCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: r.lg, paddingHorizontal: sp.lg, height: 72, gap: sp.sm },
  rupee: { fontSize: 28, fontFamily: font.mono, color: colors.textSec },
  budgetInput: { flex: 1, fontSize: 32, fontFamily: font.mono, color: colors.text, height: '100%' },
  budgetHint: { fontSize: 12, fontFamily: font.regular, color: colors.textTer, lineHeight: 18, marginTop: sp.sm },
  saveBtn: { backgroundColor: colors.primary, height: 52, borderRadius: r.md, alignItems: 'center', justifyContent: 'center', marginTop: sp.md },
  saveBtnText: { color: colors.onPrimary, fontSize: 15, fontFamily: font.semibold },
  cardsCard: { backgroundColor: colors.surface, borderRadius: r.lg, paddingHorizontal: sp.lg },
  noCards: { fontSize: 13, fontFamily: font.regular, color: colors.textTer, textAlign: 'center', paddingVertical: sp.md },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: sp.md, height: 56 },
  cardRowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  colorDot: { width: 11, height: 11, borderRadius: r.full },
  cardName: { flex: 1, fontSize: 15, fontFamily: font.medium, color: colors.text },
  addCardBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 56, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  addCardText: { fontSize: 14, fontFamily: font.semibold, color: colors.primary },
  signOutBtn: { height: 52, borderRadius: r.md, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.danger, marginTop: sp.xl },
  signOutText: { color: colors.danger, fontFamily: font.semibold, fontSize: 15 },
  overlay: { flex: 1, backgroundColor: '#000000AA', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: r.xl, borderTopRightRadius: r.xl, padding: sp.lg, paddingBottom: 40, gap: sp.md },
  sheetTitle: { fontSize: 18, fontFamily: font.bold, color: colors.text },
  sheetInput: { height: 52, backgroundColor: colors.surfaceHigh, borderRadius: r.md, paddingHorizontal: sp.md, fontSize: 16, fontFamily: font.regular, color: colors.text },
  sheetRow: { flexDirection: 'row', gap: sp.sm },
  sheetBtn: { flex: 1, height: 52, borderRadius: r.md, alignItems: 'center', justifyContent: 'center' },
  sheetCancel: { backgroundColor: colors.surfaceHigh },
  sheetConfirm: { backgroundColor: colors.primary },
  sheetBtnDis: { opacity: 0.4 },
  sheetCancelText: { color: colors.text, fontFamily: font.semibold },
  sheetConfirmText: { color: colors.onPrimary, fontFamily: font.semibold },
  colorLabel: { fontSize: 13, fontFamily: font.medium, color: colors.textSec },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: sp.sm },
  colorChip: { width: 34, height: 34, borderRadius: r.full },
  colorChipOn: { borderWidth: 3, borderColor: colors.text },
});
