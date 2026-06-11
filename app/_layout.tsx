import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import auth from '@react-native-firebase/auth';
import { useStore } from '../src/store';
import { useState } from 'react';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [authReady, setAuthReady] = useState(false);
  const [authedUid, setAuthedUid] = useState<string | null>(null);
  const { setUid, loadSettings, loadCards, loadTransactions } = useStore();
  const router = useRouter();
  const segments = useSegments();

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
      await Promise.all([loadCards(), loadTransactions()]);
    })();
  }, [authedUid]);

  // Hide splash once auth state is known
  useEffect(() => {
    if (authReady) SplashScreen.hideAsync();
  }, [authReady]);

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0F0F0F' } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" options={{ gestureEnabled: false }} />
        <Stack.Screen name="add-transaction" />
      </Stack>
    </>
  );
}
