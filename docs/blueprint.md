# **App Name**: BudgetWise

## Top level flow and overview. 
Analyzed run.ps1:L1-57
Ran extract function names from key files

```mermaid
flowchart TD
    %% Entry: CLI Trigger
    subgraph CLI["CLI Entry (run.ps1)"]
        RUN["run.ps1"]
        TASK_ADD["Task: add-data -File raw.csv"]
        TASK_DEV["Task: dev (npm run dev)"]
        RUN --> TASK_ADD
        RUN --> TASK_DEV
    end

    %% Data Consolidation Pipeline
    subgraph INGEST["Monthly Rollover Pipeline (public/consolidate_v2.py)"]
        RAW[("public/raw-data/*.csv")]
        MAIN_PY["main()"]
        PROC["process_csv()"]
        NORM["normalize_value() & parse_date()"]
        VAL["validate_row()"]
        WRITE["write_csv(..., append=True)"]
        REPORT["print_report()"]
        MASTER[("public/V2_master_finances-2026.csv")]

        RAW --> MAIN_PY
        MAIN_PY --> PROC
        PROC --> NORM --> VAL --> WRITE --> REPORT
        WRITE --> MASTER
    end

    TASK_ADD -->|"python public/consolidate_v2.py --output --append"| MAIN_PY

    %% Data Sources & Parsers
    subgraph DATA["Data Layer (src/lib/)"]
        GS["src/lib/google-sheets.ts"]
        GS_WRITE["appendExpenseToSheet() / appendIncomeToSheet() / appendHoldingToSheet()"]
        GS_READ["fetchLiveSheetData() / fetchLiveIncomeSheetData() / fetchLiveHoldingsSheetData() / fetchLiveSubscriptionsSheetData() / fetchLiveBudgetSheetData()"]
        SHEET[("Google Sheets: Transactions, Income, Holdings, Subscriptions, Budget")]

        CSV["src/lib/csv-parser.ts"]
        CSV_V2["fetchAndParseV2CSV() -> parseV2CSV() -> processV2Entries()"]
        CSV_V1["fetchAndParseCSV()"]
        V1_CSV[("public/V1-2025-Mastered-data/V1_master_finances-2025.csv")]

        GS --> GS_WRITE --> SHEET
        SHEET --> GS_READ --> GS
        MASTER --> CSV_V2 --> CSV
        V1_CSV --> CSV_V1 --> CSV
    end

    %% Server Actions
    subgraph ACTIONS["Server Actions (src/app/actions.ts)"]
        ACT_LOG["logExpenseAction() / logIncomeAction() / logHoldingAction()"]
        ACT_LIVE["fetchCurrentMonthExpenses() / fetchCurrentMonthIncome() / fetchHoldingsSummary()"]
        ACT_PLAN["fetchBudgetData() / fetchSubscriptions()"]
        ACT_HIST["fetchV2CSVData() / fetchPreviousMonthExpenses()"]

        ACT_LOG --> GS_WRITE
        GS_READ --> ACT_LIVE
        GS_READ --> ACT_PLAN
        CSV_V2 --> ACT_HIST
    end

    %% UI Layer
    subgraph UI["Frontend Tabs (src/app/page.tsx & src/components/)"]
        PAGE["src/app/page.tsx (4-Tab Shell)"]
        TAB_DATA["Data: src/components/log-hub.tsx"]
        TAB_BUDGET["Budget: src/components/budget-view.tsx"]
        TAB_ANALYSIS["Analysis: src/components/analysis-view.tsx"]
        TAB_SUBS["Subs: src/components/subscriptions-view.tsx"]

        PAGE --> TAB_DATA
        PAGE --> TAB_BUDGET
        PAGE --> TAB_ANALYSIS
        PAGE --> TAB_SUBS
    end

    TASK_DEV --> PAGE
    TAB_DATA --> ACT_LOG
    ACT_LIVE --> TAB_ANALYSIS
    ACT_HIST --> TAB_ANALYSIS
    ACT_PLAN --> TAB_BUDGET
    ACT_PLAN --> TAB_SUBS
```





## Core Features:

- Expense Logging: Log expenses with amount, category (including `Health`; historical `Utilities` supported), and mood.
- Income Tracking: Log gross income (`Date`, `Source`, `Amount`, `Notes`) to the permanent `Income` tab with dynamic source pickers.
- Holdings Tracking: Log parked capital (`contribution`, `withdrawal`, `opening`) to the permanent `Holdings` tab with all-time balances derived on load.
- Budget Plan vs Spent: Dedicated `Budget` tab comparing live monthly spending against dynamic Total and category caps from the `Budget` sheet tab, with buffer and Eastern Time days remaining.
- Subscriptions & Committed Cost: Dedicated `Subs` tab reading the `Subscriptions` registry for monthly commitments, yearly items, and 60-day ending-soon alerts.
- Analytics & Historical Views: `Analysis` tab combining live Current Month metrics (including running floor out), 2026 V2 CSV insights, 2025 V1 historicals, and All-Time Holdings.
- Google Sheets Sync: Real-time synchronization across five Google Sheet tabs (`Transactions`, `Income`, `Holdings`, `Subscriptions`, `Budget`) via Server Actions.
- Swipeable Navigation: Swipeable 4-tab mobile-first navigation (`Data`, `Budget`, `Analysis`, `Subs`).
- Data Validation: Zod input validation plus row-level sheet validation that surfaces invalid rows with sheet row numbers.
- Monthly Rollover Pipeline: PowerShell (`run.ps1`) + Python (`consolidate_v2.py`) workflow to fold completed months into `V2_master_finances-2026.csv`.
- Building code modular: We'll start simple and add complexity as we face new problems, just like the pioneers of the internet did.













## Style Guidelines:
- Primary color: Vivid orange (#FF6633) for high energy and clear call to action, like in the original image's heading and buttons.
- Background color: Dark grey (#0D0D0D), matches original image's dark background which suggests premium/modern app
- Accent color: Blue (#00BFFF), this provides visual contrast that harmonizes to the other two, suitable for active states, links, and interactive elements
- Body and headline font: 'PT Sans' (sans-serif) provides clear on-screen reading, a good fit with mobile use; plus it works for headlines too so no pairing is needed
- Use clean, minimalist icons for categories and moods. Consider rounded icons to align with overall design.
- Mobile-first responsive design with swipeable tabs. Prioritize data entry view on initial load. Employ the existing theme's spacings and padding.
- Subtle animations on form submission and tab transitions.