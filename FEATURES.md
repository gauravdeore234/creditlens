# CreditLens — Product & Feature Overview

**CreditLens** is a personal credit-card spend tracker for Android. Users log
transactions against their cards, set a monthly budget, tag every spend with an
**Expense Type** that rolls up into a **Bucket**, and see — at a glance — what they've
spent, what's left, and where the money went. All data syncs privately to Cloud
Firestore, scoped per user.

- **Platform:** React Native (Expo SDK 52), Android (bare workflow + EAS builds)
- **Auth:** Firebase Phone OTP
- **Data:** Cloud Firestore, isolated per user (`/users/{uid}/…`)
- **State:** Zustand single-store
- **Design language:** "Obsidian & Champagne" — a CRED-premium dark theme

---

## Core Concepts

### Payable month (not transaction date)
Every spend is tied to a **payable month** (`YYYY-MM`) — the salary month the money
comes out of — rather than the calendar date it was transacted. This lets users
pre-allocate future expenses or backfill past months. The whole dashboard filters by
payable month, so "what will June's salary owe?" is a first-class question.

### Buckets and Expense Types (two-level categorisation)
- **Expense Type** (sub-category) — the label on an individual spend, e.g. `groceries`,
  `food ordering`, `meals`, `movie snacks`.
- **Bucket** (category) — a group of *substitutable* expense types. Because `groceries`
  and `food ordering` trade off against each other, clubbing them into one "Eating"
  bucket shows the spend at the level that actually matters for decisions.
- Each Expense Type maps to **exactly one** Bucket. Unmapped types roll up into a
  single **"Unbucketed"** group so nothing is ever hidden.

### Budget
A single monthly budget amount applies to each payable month. Spend is measured against
it, and only transactions marked as **counted** contribute.

---

## Features

### 1. Authentication
- Phone-number sign-in via Firebase Phone Auth (OTP).
- Per-user data isolation enforced by Firestore security rules (`request.auth.uid == userId`).
- Sign-out from Settings.

### 2. Dashboard (Home) — three widgets
1. **Budget summary / Spend ring** — a donut gauge showing % of budget consumed, amount
   *left to spend* (or *over budget* in red), plus stat cells for **days left**,
   **safe-to-spend per day**, and **card count**.
2. **By Bucket** — spend broken down per bucket, sorted highest-first, each a tappable
   bar that drills down.
3. **By Card** — spend broken down per credit card, with proportional fill bars.
- Month selector (dropdown → month picker) switches the entire dashboard's payable month.
- Pull-to-refresh; a nudge prompts setting a budget when none exists.

### 3. Drill-down analytics
Tapping a bucket opens a two-level drill-down:
- **Bucket detail** → expense-type-wise spend within that bucket (sorted descending).
- **Expense-type detail** → the individual transactions for that type, **sorted by
  amount descending** and **grouped by credit card** with per-card subtotals.
All drill-downs are read-only and reflect the currently selected month; excluded
(toggled-off) spends never appear.

### 4. Add a transaction
- **Amount** accepts live BODMAS math expressions (e.g. `1200` or `(500+250)*2`), with an
  on-screen operator bar (`+ − × ÷ ( )`) for numeric keyboards. The evaluated result is
  shown as you type; invalid expressions are flagged.
- **Expense Type** via a **searchable picker** — a search box over a filtered list, with
  a `+ Add "…"` option to create a new type inline. The bucket the type maps to is shown
  for confirmation.
- **Card used**, **Payable month**, and an optional **Note**.
- The last-used card is remembered for faster entry.

### 5. Transaction detail & edit
- Tapping any spend in the Spends list opens a **fully editable** detail page.
- Shows and edits the **original calculation expression** typed (e.g. `500+250`), the
  expense-type label, the **bucket** it maps to, card, payable month, and note.
- Includes an **exclude-from-budget toggle** and a **delete** action.
- Spends created before expression-capture was added gracefully show the plain amount.

### 6. Spends list
- Grouped by credit card, sorted by highest card spend, with collapsible sections and
  per-card totals.
- Each row can be toggled **counted / excluded** (soft exclusion — excluded spends stay
  visible but drop out of every total and analysis).
- Long-press to delete; tap to open the detail/edit page.
- Tuned for low-RAM Android (memoised rows, windowed `SectionList`).

### 7. Settings
- **Monthly budget** — set/update the amount applied to each payable month.
- **Cards** — add, rename, recolour (from a curated palette), and delete cards.
- **Buckets** — add, rename, recolour, and delete buckets (deleting a bucket unmaps its
  expense types rather than deleting them).
- **Expense Types** — every type is listed **grouped by its bucket, with Unbucketed
  pinned on top** (so it's obvious what still needs assigning). Tap a type to rename it
  or assign a bucket; long-press to remove.
- Sign out.

### 8. Backwards compatibility & migration
- Legacy spends stored a free-text *merchant*; these are treated as expense types and
  seeded into the mapping list (initially Unbucketed) via an idempotent migration on load.
- Legacy rows without a payable month derive one from their timestamp.

---

## Screens

| Screen | Route | Purpose |
|--------|-------|---------|
| Login | `login` | Phone OTP sign-in |
| Dashboard | `(tabs)/index` | Three widgets: budget summary, by-bucket, by-card |
| Spends | `(tabs)/transactions` | Card-grouped transaction list, toggle/delete |
| Settings | `(tabs)/settings` | Budget, cards, buckets, expense types, sign out |
| Add transaction | `add-transaction` | Create a spend (modal) |
| Transaction detail | `transaction/[id]` | View/edit/delete a spend (modal) |
| Bucket detail | `bucket/[id]` | Expense-type breakdown within a bucket |
| Expense-type detail | `expense-type/[name]` | Transactions for a type, grouped by card |

---

## Data Model (Firestore, per user under `/users/{uid}/`)

**Settings** — `meta/settings`
| Field | Type | Notes |
|-------|------|-------|
| `budget_amount` | number | Monthly budget |
| `selected_month` | string | `YYYY-MM`, the dashboard month |

**Cards** — `cards/{id}`
| Field | Type |
|-------|------|
| `name` | string |
| `color` | string (hex) |
| `created_at` | string (ISO) |

**Buckets** — `buckets/{id}`
| Field | Type |
|-------|------|
| `name` | string |
| `color` | string (hex) |
| `created_at` | string (ISO) |

**Expense Types** — `expense_types/{id}`
| Field | Type | Notes |
|-------|------|-------|
| `name` | string | Natural join key for transactions |
| `bucket_id` | string \| null | `null` ⇒ Unbucketed |
| `created_at` | string (ISO) | |

**Transactions** — `transactions/{id}`
| Field | Type | Notes |
|-------|------|-------|
| `card_id` | string | FK to a card |
| `amount` | number | Resolved amount |
| `amount_expr` | string \| null | Original BODMAS expression typed |
| `expense_type` | string | Sub-category label (falls back to `merchant` for legacy) |
| `merchant` | string | Mirrored from `expense_type`; retained for legacy reads |
| `note` | string \| null | Optional |
| `payable_month` | string | `YYYY-MM`, used for filtering |
| `created_at` | string (ISO) | Sort key |
| `is_counted` | number (0/1) | Budget-inclusion toggle |

---

## Architecture

- **State (`src/store.ts`)** — a single Zustand store is the source of truth: cards,
  buckets, expense types, the selected month's transactions, budget, and a computed
  `summary` (`byCard`, `byBucket`, spend, remaining, percent, cycle). Screens subscribe
  via per-field selectors to avoid broad re-renders.
- **Data layer (`src/db/firestore.ts`)** — read/write helpers for every collection.
  Transactions are fetched in full and filtered by payable month **client-side**
  (personal-scale data), which avoids composite indexes and handles legacy rows.
- **Routing** — Expo Router (file-based) with typed routes; modal presentation for
  add/edit.
- **Shared UI** — `TransactionForm` powers both add and edit; `BucketBar`/`CardBar`
  render breakdown rows; `SpendRing` is the budget gauge; `MonthPickerModal` is the
  shared month picker; `CalcInput` evaluates BODMAS expressions.
- **Design system (`src/theme.ts`)** — all colours, spacing, radii, fonts, and the card
  palette are tokenised. Type: Space Grotesk for text, JetBrains Mono for numerals.

---

## Design System — "Obsidian & Champagne"

- **Palette:** obsidian background `#08080A`, surfaces `#141416`/`#1C1C1F`, champagne-gold
  primary `#D4A857`, coral danger `#E5615A`.
- **Type:** Space Grotesk (text) + JetBrains Mono (all amounts/numerals).
- Flat premium surfaces, minimal shadows — deliberately tuned for smoothness on low-RAM
  Android devices.

---

## Tech Stack

| Area | Choice |
|------|--------|
| Framework | React Native 0.76 + Expo SDK 52 |
| Navigation | Expo Router (typed routes) |
| State | Zustand |
| Backend | Firebase Auth (Phone) + Cloud Firestore |
| Charts | react-native-svg |
| Fonts | Space Grotesk, JetBrains Mono (`@expo-google-fonts`) |
| Builds | EAS Build (preview APK / production AAB) |

---

## Build & Run

```bash
npm install                 # install dependencies
npx tsc --noEmit            # typecheck
npx expo run:android        # local dev build (native Firebase ⇒ no Expo Go)

eas build --platform android --profile preview      # cloud APK
eas build --platform android --profile production   # cloud AAB
```

---

## Roadmap / Not Yet Built

- **Android home-screen widget** for the main budget summary (deferred — a substantial
  native effort, scoped separately).
- iOS build (Android-first today).
