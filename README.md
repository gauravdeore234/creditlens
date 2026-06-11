# CreditLens

A personal credit-card spend tracker. Log transactions against your cards, set a
monthly budget, and see what's payable in each month's salary — all synced to the
cloud so your data survives app updates and reinstalls.

## Features

- **Phone OTP login** — sign in with a phone number (Firebase Auth)
- **Cloud sync** — cards, transactions, and settings stored in Cloud Firestore, keyed per user
- **Per-transaction payable month** — assign each spend to the month's salary it comes out of
- **Dashboard** — pick any month from a dropdown to see spend, budget, remaining, and a per-card breakdown
- **Cards** — add, rename, recolour, and remove cards
- **Exclude from budget** — toggle individual transactions in/out of the budget calculation

## Tech stack

- [Expo](https://expo.dev) (SDK 52) + [Expo Router](https://docs.expo.dev/router/introduction/)
- React Native 0.76
- [@react-native-firebase](https://rnfirebase.io) — Auth + Firestore
- [Zustand](https://github.com/pmndrs/zustand) for state
- TypeScript

## Project structure

```
app/                  Screens (Expo Router file-based routing)
  (tabs)/             Dashboard, Transactions, Settings
  login.tsx           Phone OTP sign-in
  add-transaction.tsx Add a spend
src/
  store.ts            Zustand store (all app state + actions)
  db/firestore.ts     Firestore read/write layer
  components/         Reusable UI (SpendRing, CardBar, MonthPickerModal)
  utils/cycle.ts      Month-key helpers
  theme.ts            Colors, spacing, radii
```

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Firebase configuration (already wired up for this project):
   - `google-services.json` lives in the project root and is referenced from `app.json`
   - Phone Auth and Firestore are enabled in the Firebase console
   - Firestore security rules restrict every user to their own data:
     ```
     match /users/{userId}/{document=**} {
       allow read, write: if request.auth != null && request.auth.uid == userId;
     }
     ```

3. Phone auth note: real SMS requires the Firebase Blaze plan. For free personal use,
   add **test phone numbers** with fixed codes under
   *Firebase Console → Authentication → Sign-in method → Phone → Phone numbers for testing*.

## Building the APK

This app uses native Firebase modules, so it can't run in Expo Go — build a real APK with EAS:

```bash
eas build -p android --profile preview
```

The `preview` profile (see `eas.json`) produces an installable `.apk`.

## License

Personal project.
