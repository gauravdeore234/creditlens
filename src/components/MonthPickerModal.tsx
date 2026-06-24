import { useState, useEffect } from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, sp, r, font } from '../theme';
import { getMonthName, monthKey } from '../utils/cycle';

const MONTH_ABBR = Array.from({ length: 12 }, (_, i) => getMonthName(i + 1).slice(0, 3));

export function MonthPickerModal({
  visible, value, onSelect, onClose,
}: {
  visible: boolean;
  value: string;            // YYYY-MM
  onSelect: (key: string) => void;
  onClose: () => void;
}) {
  const [vy, vm] = value.split('-').map(Number);
  const [year, setYear] = useState(vy);

  // Keep the displayed year in sync whenever the picker is reopened.
  useEffect(() => { if (visible) setYear(vy); }, [visible, value]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity style={styles.sheet} activeOpacity={1}>
          <View style={styles.yearRow}>
            <TouchableOpacity onPress={() => setYear((y) => y - 1)} style={styles.yearBtn}>
              <Ionicons name="chevron-back" size={22} color={colors.text} />
            </TouchableOpacity>
            <Text style={styles.yearText}>{year}</Text>
            <TouchableOpacity onPress={() => setYear((y) => y + 1)} style={styles.yearBtn}>
              <Ionicons name="chevron-forward" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.grid}>
            {MONTH_ABBR.map((label, i) => {
              const key = monthKey(year, i + 1);
              const selected = key === value;
              return (
                <TouchableOpacity
                  key={key}
                  style={[styles.cell, selected && styles.cellOn]}
                  onPress={() => { onSelect(key); onClose(); }}
                >
                  <Text style={[styles.cellText, selected && styles.cellTextOn]}>{label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#000000AA', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: r.xl, borderTopRightRadius: r.xl, padding: sp.lg, paddingBottom: 40, gap: sp.lg },
  yearRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  yearBtn: { width: 44, height: 44, borderRadius: r.full, backgroundColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
  yearText: { fontSize: 20, fontFamily: font.bold, color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: sp.sm },
  cell: { width: '22%', flexGrow: 1, height: 48, borderRadius: r.md, backgroundColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
  cellOn: { backgroundColor: colors.primary },
  cellText: { fontSize: 14, fontFamily: font.medium, color: colors.textSec },
  cellTextOn: { color: colors.onPrimary, fontFamily: font.bold },
});
