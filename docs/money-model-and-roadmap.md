# Insight — Money Model & Future Spec

---

# Part 1: Money Model

How money in and money out is captured. Short version.

## The three tabs

| Tab | What it records | Lifecycle |
|---|---|---|
| `Transactions` | Money **gone** — spending | Cleared monthly (C–E only) |
| `Income` | Money **arrived** | Permanent, append-only |
| `Holdings` | Money **parked** — savings + investments | Permanent, append-only |

Transactions is the only ephemeral tab. You export it, then clear it. The other two grow forever.

## Income

One row per payment received.

`Date | Source | Amount | Notes`

**It is a log, not a setting.** Nothing in it ever gets updated. A month with a gig has an extra row. A month without one doesn't. That's the entire mechanism for variable income — there is no figure to correct.

September: Salary 3,200 + Acme gig 900 = 4,100
October: Salary 3,200 = 3,200

The app never stores "monthly income." It filters by month and sums whatever rows exist.

**Source is the important column.** It's what separates your stable base from your variable upside. Keep names consistent — "Acme" and "Acme Corp" are two different sources to the app, and the trend chart will lie to you.

**Income is gross and never net.** Nothing is subtracted here. Saving 500 of your salary does not reduce your income for the month.

## Holdings

One row per movement into or out of an account you still own.

`Date | Location | Amount | Type | Notes`

**Location** is the account name — Savings, Brokerage, Pension. Free choice. A new account exists the moment you type a name you haven't used before. No registry, no setup.

**Type** is one of three:
- `contribution` — money in
- `withdrawal` — money out
- `opening` — the balance that already existed when you started. One row per account, once.

Amount is always positive. Type carries the direction.

**Balances are derived, never stored.** Balance for a location = opening + contributions − withdrawals, computed on every page load. Nothing can drift out of sync because there's nothing to sync.

- *How much have I put into X?* → sum its rows
- *When did I start X?* → its earliest date

**No gains, no valuations.** This shows what you contributed, not what it's worth. Your brokerage app will show a higher number. That gap is your return, and it lives outside this system by design.

## Spending vs parking

Everything leaving your account goes to one of two tabs. The test is whether you still own the money.

- Rent, groceries, subscriptions, insurance → **Transactions**. Gone.
- Savings, investment contributions → **Holdings**. Moved.

Fixed costs that come straight out of your salary are still spending. They go in Transactions like everything else.

## The month reads as

```
Income  −  Spending  −  Parked  =  Leftover
```

Three tabs, three numbers, no double counting.

## Rules that must not be broken

1. **Never clear Income or Holdings.** Clearing Holdings resets every balance to zero. Clearing Income destroys your earnings history — the main thing this system exists to give you.
2. **Never delete rows in Transactions.** Clear C–E only. Array formulas in F–I depend on the rows existing.
3. **Source and Location names must stay consistent.** Use the dropdowns.
4. **Income is never net.** Log what arrived, in full.

---

# Part 2: Phase 3 Spec — Month-End Summary

Written 2026-09-06. Execute after one full month of real data.

## What it is

One read-only view. One equation.

```
Income  −  Spending  −  Net Parked  =  Leftover
```

Per calendar month. No writes, no new tabs, no new schema. Everything derived from the three tabs that already exist.

## The hard part: where past-month spending lives

Income and Holdings are permanent and append-only — every month is queryable forever.

Transactions is not. It gets cleared monthly and folded into the V2 CSV master.

So the summary has **two data sources for spending depending on which month you ask about**:

- **Current month** → live Google Sheet
- **Past months** → V2 CSV master

Income and Holdings answer for all months from the sheet.

This is the whole architectural difficulty of Phase 3. Everything else is arithmetic.

**Decision to make before building:** does the summary cover only the current month (simple, one data source, less useful), or every month (two sources stitched together, genuinely useful)?

Recommendation: current month only for v1. Add history later once the stitch is proven.

## The numbers

| Figure | Derivation |
|---|---|
| Income | Sum of Income rows in the month |
| Spending | Sum of Transactions in the month |
| Parked in | Sum of Holdings `contribution` rows in the month |
| Parked out | Sum of Holdings `withdrawal` rows in the month |
| Net Parked | Parked in − Parked out |
| Leftover | Income − Spending − Net Parked |

`opening` rows are excluded entirely. They are historical seeds, not movements, and including them would wreck the month they were entered in.

## What Leftover actually means

It is not your bank balance. It is the gap between what came in and what you can account for.

- **Positive** — money arrived that you neither spent nor parked. Sitting in checking, or you missed a row.
- **Near zero** — everything is accounted for. This is the goal.
- **Negative** — you spent more than you earned this month. Usually correct: you dipped into savings, which shows as a Holdings withdrawal.

Label it as a reconciliation signal, not as savings. If it reads as "money left over," it will be misread as available cash.

## Data completeness is the design risk

Every prior phase degrades gracefully with partial data. A missing income row just makes the income total lower.

This one doesn't. One missed salary row and Leftover is wrong by thousands, presented with the same confidence as a correct figure.

**Requirement:** the view states what it counted — number of income rows, transaction rows, holdings rows in the month. If a count looks wrong, the user sees it before trusting the number.

No confidence scoring, no warnings, no guessing at completeness. Just show the counts.

## Explicitly not building

- **Allocation flow.** The original plan had a UI to distribute leftover into pools, writing Transfer rows. Dropped — you log holdings movements as they happen, so there is nothing to allocate at month end.
- **Budgets, targets, plan-vs-actual.** This is a capture system. Stays that way.
- **Stored snapshots.** Everything derived on load, same as Income and Holdings.
- **Gains, valuations, net worth.** Still out. Permanently.

## Pre-flight before sending to Agent 3

1. One full month of real entries in all three tabs.
2. One rollover completed with Income and Holdings live — confirm the ritual didn't touch them.
3. README updated with the append-only rule.
4. Answer the current-month-only vs all-months question above.

If after a month you find you aren't logging holdings movements consistently, do not build this. The equation only works when all three tabs are complete, and a confidently wrong number is worse than no number.


---

## Update: Current 5-Tab Model (as of v0.4.1)

In addition to `Transactions`, `Income`, and `Holdings`, the live Google Sheet now includes two more tabs:

- **`Subscriptions`** (Permanent registry, edited in place): Tracks recurring committed costs (`Name | Status | Category | Cost | Cycle | Bill Day | Bank | Trial Ends | Notes | Ends`). Never log committed costs in `Transactions` — they are derived from the registry.
- **`Budget`** (Plan & caps): Stores the monthly Total spending limit and per-category guide caps. The top-level `Budget` tab in the app compares live `Transactions` spending against these limits dynamically.

Active expense categories now use **`Health`** instead of `Utilities` (historical `Utilities` rows in `V2_master_finances-2026.csv` remain supported).
