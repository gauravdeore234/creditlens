import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { initDb } from '../src/db';
import { useStore } from '../src/store';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { loadSettings, loadCards, loadTransactions } = useStore();

  useEffect(() => {
    initDb();
    loadSettings();
    loadCards();
    loadTransactions();
    SplashScreen.hideAsync();
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0F0F0F' } }}>
        <Stack.Screen name="(tabs)" />
      </Stack>
    </>
  );
}
