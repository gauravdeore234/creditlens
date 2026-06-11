import { initializeApp, getApps } from 'firebase/app';
import { initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

// getReactNativePersistence lives in the RN-specific bundle of @firebase/auth.
// Firebase's top-level package.json doesn't expose a react-native export condition,
// so TypeScript can't see it — use require() to bypass the type check.
// Metro resolves this correctly at runtime via the react-native field in @firebase/auth.
// eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
const { getReactNativePersistence } = require('firebase/auth') as any;

// ─── SETUP INSTRUCTIONS ──────────────────────────────────────────────────────
// 1. Go to https://console.firebase.google.com and create a new project.
// 2. In the project overview, click "Add app" → choose the Web icon (</>).
// 3. Register the app (any nickname), then copy the firebaseConfig object shown.
// 4. Paste the values into the config object below.
//
// 5. Enable Phone Authentication:
//    Firebase Console → Authentication → Sign-in method → Phone → Enable
//
// 6. Create Firestore database:
//    Firebase Console → Firestore Database → Create database → Start in test mode
//
// 7. (Optional but recommended) Set Firestore security rules:
//    Firebase Console → Firestore Database → Rules → paste:
//
//    rules_version = '2';
//    service cloud.firestore {
//      match /databases/{database}/documents {
//        match /users/{userId}/{document=**} {
//          allow read, write: if request.auth != null && request.auth.uid == userId;
//        }
//      }
//    }
// ─────────────────────────────────────────────────────────────────────────────


const firebaseConfig = {
  apiKey: "AIzaSyDXRi_2MYpvvcd1fAcNSVa0mhq4By9UQLc",
  authDomain: "creditlens-234.firebaseapp.com",
  projectId: "creditlens-234",
  storageBucket: "creditlens-234.firebasestorage.app",
  messagingSenderId: "483952000496",
  appId: "1:483952000496:web:d37b618ef853b433cb3135",
  measurementId: "G-SYNDKV2PQW"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const firestore = getFirestore(app);
