# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**CreditLens** — A personal credit-card spend tracker. Users log transactions against their cards, set monthly budgets, and see what's payable each month. Data syncs to Cloud Firestore per user.

## Quick Start

```bash
# Install dependencies
npm install

# Typecheck
npx tsc --noEmit

# Build the Android APK (requires EAS setup)
eas build --platform android --profile preview
```

## Architecture

### State Management (Zustand)
- **store.ts** — Single source of truth. Contains:
  - `cards`: user's credit cards (with name, color, limits)
  - `transactions`: list of all transactions for the selected month
  - `selectedMonth`: the dashboard month being viewed (YYYY-MM format)
  - `uid`: logged-in user ID (Firebase Auth)
  - Actions: `addTransaction`, `loadTransactions`, `toggleTx`, `deleteTx`, `setSelectedMonth`, etc.
- When the month changes, `loadTransactions()` refetches from Firestore filtered by `payable_month === selectedMonth`

### Firebase Integration
- **db/firestore.ts** — Read/write layer for Firestore collections under `/users/{uid}/`:
  - `transactions`: amount, merchant, note, payable_month (YYYY-MM), is_excluded flag
  - `cards`: name, color, limit
  - `budget`: budget_amount, selected_month
- **db/queries.ts** — Query helpers (getAllTransactions, insertTransaction, etc.)
- **db/index.ts** — Aggregation queries (e.g., summaries by card, month spend totals)
- Security rules in Firebase Console enforce user isolation: `request.auth.uid == userId`

### Routing & Screens
- **Expo Router** file-based routing (`app/` directory)
- **login.tsx** — Phone OTP sign-in (Firebase Phone Auth)
- **add-transaction.tsx** — Add a spend with amount (BODMAS math expressions), merchant, card, payable month, optional note
- **(tabs)/index.tsx** — Dashboard: month selector, budget ring, spend-by-card breakdown
- **(tabs)/transactions.tsx** — Monthly transaction list with exclude/delete actions
- **(tabs)/settings.tsx** — Card management and budget setting

### Amount Input
- Text field accepts BODMAS math expressions (e.g., `1200` or `(500+250)*2`)
- **CalcInput.tsx** — Evaluator only; no on-screen keypad
- **add-transaction.tsx** — Numeric keyboard + operator bar (`+ − × ÷ ( )`) buttons
- Input is sanitized to allow only digits, `.`, and operators; letters are stripped

## Key Decision: Payable Month vs. Transaction Date
Spend is tied to a **payable month** (YYYY-MM, the salary month it comes out of), not a transaction date. This lets users pre-allocate future expenses or backfill past months. The dashboard filters by payable month, not calendar month.

## Common Tasks

**Add a feature:**
1. Add state/actions to `store.ts` if needed
2. Update `db/firestore.ts` and `db/queries.ts` for new Firestore reads/writes
3. Update the screen in `app/`
4. Run `npx tsc --noEmit` to typecheck

**Fix expense add:**
- `addTransaction()` in store expects `payableMonth: string` (YYYY-MM format)
- Amount input uses `getCalcResult(expr)` to evaluate math expressions; ensure no letters pass through
- `sanitizeExpr()` in add-transaction.tsx strips invalid input; adjust the regex if needed

**Build & test on device:**
```bash
# Make sure you're logged in to EAS
eas login

# Build a preview APK (cloud build, then download and adb install)
eas build --platform android --profile preview

# Or local build (needs Android SDK + JDK)
npx expo run:android
```

## File Checklist for Large Changes
- **State change** → update `store.ts`, `db/firestore.ts`, `db/queries.ts` in lockstep
- **New screen** → add to `app/` with Expo Router naming
- **New UI component** → add to `src/components/`
- **Theme updates** → edit `src/theme.ts` (colors, spacing, radii)
- **Firestore rules change** → test in Firebase Console emulator first

## Design System ("obsidian & champagne")
- CRED-premium dark theme. All tokens live in `src/theme.ts` (`colors`, `font`, `sp`, `r`, `CARD_COLORS`) — never hardcode hex or fontWeight in screens.
- Palette: obsidian bg `#08080A`, surface `#141416`, raised `#1C1C1F`, champagne gold primary `#D4A857` (dark `onPrimary` text on gold), coral danger `#E5615A`.
- Type: **Space Grotesk** (`font.regular/medium/semibold/bold`) for text, **JetBrains Mono** (`font.mono/monoBold`) for all numerals/amounts. Loaded via `@expo-google-fonts/*` + `useFonts` in `app/_layout.tsx`; splash is held until fonts resolve, so use `font.*` not `fontWeight`.

## Performance (low-RAM Android)
- Transaction list uses `SectionList` with a `React.memo`'d `Row`, tuned `windowSize`/`maxToRenderPerBatch`, and `removeClippedSubviews`.
- Screens subscribe to Zustand via per-field selectors (`useStore((s) => s.x)`), not the whole store, to avoid broad re-renders. `SpendRing`/`CardBar` are memoized. Keep styles in static `StyleSheet.create` and avoid expensive `shadow*`/blur (use flat surfaces).

## Notes
- Native Firebase modules prevent Expo Go; always use `eas build` or `npx expo run:android`
- Phone auth on free Firebase tier requires test phone numbers (no real SMS)
- Transactions are keyed by user UID; no cross-user visibility
- Month keys are always `YYYY-MM`; use helpers from `src/utils/cycle.ts`
