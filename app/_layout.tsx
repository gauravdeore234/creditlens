import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import auth from '@react-native-firebase/auth';
import {
  useFonts,
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import {
  JetBrainsMono_500Medium,
  JetBrainsMono_700Bold,
} from '@expo-google-fonts/jetbrains-mono';
import { useStore } from '../src/store';
import { colors } from '../src/theme';
import { useState } from 'react';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [authReady, setAuthReady] = useState(false);
  const [authedUid, setAuthedUid] = useState<string | null>(null);
  const { setUid, loadSettings, loadCards, loadTransactions, loadBuckets, loadExpenseTypes, seedExpenseTypes } = useStore();
  const router = useRouter();
  const segments = useSegments();

  const [fontsLoaded] = useFonts({
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
    JetBrainsMono_500Medium,
    JetBrainsMono_700Bold,
  });

  // Listen to Firebase auth state
  useEffect(() => {
    const unsub = auth().onAuthStateChanged((user) => {
      const uid = user?.uid ?? null;
      setAuthedUid(uid);
      setUid(uid);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Redirect based on auth state
  useEffect(() => {
    if (!authReady) return;
    const onLoginScreen = segments[0] === 'login';
    if (!authedUid && !onLoginScreen) {
      router.replace('/login');
    } else if (authedUid && onLoginScreen) {
      router.replace('/(tabs)');
    }
  }, [authReady, authedUid, segments]);

  // Load data once logged in
  useEffect(() => {
    if (!authedUid) return;
    (async () => {
      await loadSettings();
      await Promise.all([loadCards(), loadBuckets(), loadExpenseTypes()]);
      await loadTransactions();
      // Backfill expense types from legacy merchant values (idempotent).
      await seedExpenseTypes();
    })();
  }, [authedUid]);

  // Hide splash once auth state is known AND fonts are ready (no flash of fallback type)
  useEffect(() => {
    if (authReady && fontsLoaded) SplashScreen.hideAsync();
  }, [authReady, fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" options={{ gestureEnabled: false }} />
        <Stack.Screen name="add-transaction" options={{ presentation: 'modal' }} />
        <Stack.Screen name="bucket/[id]" />
        <Stack.Screen name="expense-type/[name]" />
        <Stack.Screen name="transaction/[id]" options={{ presentation: 'modal' }} />
      </Stack>
    </>
  );
}
