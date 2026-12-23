# BudgetWiser (Insight) — Project Handoff

Read `README.md` first for the money model and user-facing rules. This document explains how the codebase works and the step-by-step processes for running, updating, and extending it.

---

## 1. What the App Does

Mobile-first personal finance app with four top-level tabs:
`[ Data | Budget | Analysis | Subs ]`

- **Data (`LogHub`)**: Log Expenses, Income, and Holdings directly into Google Sheets.
- **Budget (`BudgetView`)**: Live plan-vs-spent comparison for the current Eastern month (`America/New_York`).
- **Analysis (`AnalysisView`)**: Current Month live breakdown, 2026 V2 CSV insights, 2025 V1 CSV historicals, and All-Time Holdings.
- **Subs (`SubscriptionsView`)**: Active recurring commitments, yearly items, and trials/contracts ending within 60 days.

---

## 2. Tech Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS + shadcn/ui
- **Charts:** Recharts
- **Backend:** Google Sheets API (`googleapis`) via Next.js Server Actions + static CSVs in `public/`
- **Validation:** Zod

---

## 3. Project Structure

```text
src/
├── app/
│   ├── page.tsx                  # Main entry, 4-tab layout (Data, Budget, Analysis, Subs)
│   ├── actions.ts                # Server Actions (read/write Google Sheets)
│   ├── layout.tsx                # Root layout & dark theme
│   └── globals.css               # Global styles
├── components/
│   ├── log-hub.tsx               # Segmented switcher for Expense / Income / Holdings
│   ├── log-expense-form.tsx      # Expense entry form
│   ├── log-income-form.tsx       # Income entry form
│   ├── log-holding-form.tsx      # Holdings entry form
│   ├── budget-view.tsx           # Plan vs spent, buffer, category caps
│   ├── analysis-view.tsx         # Accordion sections for Current, 2026, 2025, Holdings
│   ├── current-month-view.tsx    # Live month spending + income + committed floor
│   ├── income-view.tsx           # Income breakdown & payment log
│   ├── holdings-view.tsx         # All-time derived balances & movement history
│   ├── subscriptions-view.tsx    # Recurring commitments & ending-soon alerts
│   ├── previous-month-view.tsx   # Historical CSV month comparison
│   ├── forecast-view.tsx         # Basic spending forecast
│   ├── swipeable-tabs.tsx        # Mobile swipe navigation
│   └── charts/                   # Recharts components
└── lib/
    ├── google-sheets.ts          # Google Sheets API client & tab readers/writers
    ├── csv-parser.ts             # V1 & V2 CSV parsing and aggregation
    ├── forecast.ts               # Forecast calculations
    ├── chart-utils.ts            # Shared chart helpers
    ├── types.ts                  # Shared TypeScript types & category lists
    └── utils.ts                  # General utilities
```

---

## 4. How Data Flows (Step-by-Step)

1. **Live Logging (`Data` tab):**
   - User submits an Expense, Income, or Holding in the form.
   - A Next.js Server Action in `src/app/actions.ts` validates the input with Zod and appends a row to the matching Google Sheet tab (`Transactions`, `Income`, or `Holdings`).
2. **Live Reading (`Budget`, `Analysis -> Current Month`, `Analysis -> Holdings`, `Subs`):**
   - Every page load fetches fresh data directly from Google Sheets (`Transactions`, `Income`, `Holdings`, `Subscriptions`, `Budget`) — no database, no cached balances.
   - Balances (`Holdings`), totals (`Budget`), and committed floors (`Current Month`) are calculated on the fly from the raw rows.
   - Rows with bad types, dates, or amounts are counted and surfaced in warning banners with their sheet row numbers.
3. **Historical Reading (`Analysis -> 2026 Insights` & `2025 Historical`):**
   - Reads static CSV files from `public/V2_master_finances-2026.csv` and `public/V1-2025-Mastered-data/V1_master_finances-2025.csv`.

---

## 5. Monthly Rollover Process (`Transactions` Only)

At the end of each month, fold completed `Transactions` into the V2 CSV master:

1. Export the completed month from the Google Sheet `Transactions` tab as CSV and save it in `public/raw-data/` (for example `public/raw-data/Nov-2026.csv`).
2. Run the consolidation script from PowerShell:
   ```powershell
   .\run.ps1 add-data -File public\raw-data\Nov-2026.csv
   ```
   This runs `public/consolidate_v2.py`, normalizes categories/moods, replaces that month's rows in `public/V2_master_finances-2026.csv` (safe to re-run without duplicating), and updates the master file.
3. In the Google Sheet `Transactions` tab, clear **values in columns C, D, and E only** for the exported rows. **Never delete rows** (columns F–I hold array formulas).
4. **Never clear `Income`, `Holdings`, `Subscriptions`, or `Budget`.**
5. Commit and push the updated CSVs.

---

## 6. Development & Branch Workflow

- **`main` is always live** (deployed on Vercel).
- For any new feature or cleanup:
  1. Create a fresh branch from `main`.
  2. Make changes and run `npm run typecheck` (or `.\run.ps1 dev` to test locally).
  3. Check the Vercel preview deployment for that branch.
  4. Merge into `main`, then delete the feature branch locally and on `origin`.

---

## 7. Environment Variables

Required in `.env.local` (local) and Vercel (production):

```env
GOOGLE_SHEET_ID=
GOOGLE_SERVICE_ACCOUNT_EMAIL=
GOOGLE_PRIVATE_KEY=
```
