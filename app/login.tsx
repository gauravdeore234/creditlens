import { useRef, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { colors, sp, r, font } from '../src/theme';

export default function Login() {
  const [phone, setPhone] = useState('+91');
  const [otp, setOtp] = useState('');
  const [confirmation, setConfirmation] = useState<FirebaseAuthTypes.ConfirmationResult | null>(null);
  const [loading, setLoading] = useState(false);

  async function sendOtp() {
    if (phone.length < 10) {
      Alert.alert('Invalid number', 'Enter your full phone number with country code.');
      return;
    }
    setLoading(true);
    try {
      const result = await auth().signInWithPhoneNumber(phone);
      setConfirmation(result);
    } catch (e: any) {
      Alert.alert('Failed to send OTP', e?.message ?? 'Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp() {
    if (!confirmation || otp.length < 6) return;
    setLoading(true);
    try {
      await confirmation.confirm(otp);
      // _layout.tsx onAuthStateChanged handles navigation
    } catch (e: any) {
      Alert.alert('Wrong OTP', 'The code you entered is incorrect. Please try again.');
      setOtp('');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        <Text style={styles.appName}>CreditLens</Text>
        <Text style={styles.tagline}>Track your credit card spend</Text>

        <View style={styles.card}>
          {!confirmation ? (
            <>
              <Text style={styles.label}>Phone number</Text>
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="+91 98765 43210"
                placeholderTextColor={colors.textTer}
                selectionColor={colors.primary}
                autoFocus
              />
              <Text style={styles.hint}>Include country code — e.g. +91 for India</Text>
              <TouchableOpacity
                style={[styles.btn, loading && styles.btnDis]}
                onPress={sendOtp}
                disabled={loading}
              >
                {loading
                  ? <ActivityIndicator color={colors.text} />
                  : <Text style={styles.btnText}>Send OTP</Text>}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.label}>Enter the 6-digit OTP</Text>
              <Text style={styles.sentTo}>Sent to {phone}</Text>
              <TextInput
                style={[styles.input, styles.otpInput]}
                value={otp}
                onChangeText={setOtp}
                keyboardType="number-pad"
                placeholder="· · · · · ·"
                placeholderTextColor={colors.textTer}
                selectionColor={colors.primary}
                maxLength={6}
                autoFocus
              />
              <TouchableOpacity
                style={[styles.btn, (loading || otp.length < 6) && styles.btnDis]}
                onPress={verifyOtp}
                disabled={loading || otp.length < 6}
              >
                {loading
                  ? <ActivityIndicator color={colors.text} />
                  : <Text style={styles.btnText}>Verify & Sign in</Text>}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.back}
                onPress={() => { setConfirmation(null); setOtp(''); }}
              >
                <Text style={styles.backText}>Change number</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: sp.lg },
  appName: { fontSize: 34, fontFamily: font.bold, color: colors.text, textAlign: 'center', marginBottom: 6 },
  tagline: { fontSize: 14, fontFamily: font.regular, color: colors.textSec, textAlign: 'center', marginBottom: sp.xl * 1.5 },
  card: { backgroundColor: colors.surface, borderRadius: r.xl, padding: sp.lg, gap: sp.md },
  label: { fontSize: 15, fontFamily: font.semibold, color: colors.text },
  sentTo: { fontSize: 13, fontFamily: font.regular, color: colors.textSec, marginTop: -sp.sm },
  input: {
    height: 52, backgroundColor: colors.surfaceHigh, borderRadius: r.md,
    paddingHorizontal: sp.md, fontSize: 17, fontFamily: font.regular, color: colors.text,
  },
  otpInput: { fontSize: 24, fontFamily: font.mono, letterSpacing: 8, textAlign: 'center' },
  hint: { fontSize: 12, fontFamily: font.regular, color: colors.textTer, marginTop: -sp.xs },
  btn: {
    height: 52, backgroundColor: colors.primary, borderRadius: r.md,
    alignItems: 'center', justifyContent: 'center', marginTop: sp.xs,
  },
  btnDis: { opacity: 0.4 },
  btnText: { color: colors.onPrimary, fontFamily: font.bold, fontSize: 16 },
  back: { alignItems: 'center', paddingVertical: sp.xs },
  backText: { color: colors.textSec, fontFamily: font.regular, fontSize: 14 },
});
