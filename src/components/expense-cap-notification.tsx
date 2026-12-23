"use client";

import React from "react";
import type { BudgetViewData } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Calendar, CheckCircle2, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface LoggedExpenseSummary {
  amount: number;
  category: string;
  purchaseType: string;
}

interface ExpenseCapNotificationProps {
  loggedExpense: LoggedExpenseSummary;
  budgetData: BudgetViewData | null;
  onDismiss: () => void;
}

function formatMoney(value: number): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

interface CapDeltaBarProps {
  label: string;
  beforeSpent: number;
  afterSpent: number;
  cap: number;
  isOver: boolean;
  isCategory?: boolean;
}

/**
 * Two-tone progress bar showing where spending stood before this expense
 * and how far the new spend pushed it toward (or past) the cap.
 */
function CapDeltaBar({
  label,
  beforeSpent,
  afterSpent,
  cap,
  isOver,
  isCategory = false,
}: CapDeltaBarProps) {
  const safeCap = cap > 0 ? cap : 1;
  const beforePct = Math.min(100, Math.max(0, (beforeSpent / safeCap) * 100));
  const afterPct = Math.min(100, Math.max(beforePct, (afterSpent / safeCap) * 100));
  const deltaPct = Math.max(0, afterPct - beforePct);

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span
          className={cn(
            "font-medium truncate",
            isCategory ? "text-foreground" : "text-muted-foreground"
          )}
        >
          {label}
        </span>
        <div className="tabular-nums shrink-0 text-right">
          <span className="text-[11px] text-muted-foreground">
            ${formatMoney(beforeSpent)} →{" "}
          </span>
          <span className={cn("font-bold", isOver ? "text-rose-400" : "text-foreground")}>
            ${formatMoney(afterSpent)}
          </span>
          <span className="text-muted-foreground"> / ${formatMoney(cap)}</span>
        </div>
      </div>

      {/* Segmented bar: existing spend (muted) + new spend delta (bright) */}
      <div
        className={cn(
          "w-full bg-muted/70 rounded-full overflow-hidden flex",
          isCategory ? "h-1.5" : "h-2"
        )}
      >
        {beforePct > 0 && (
          <div
            className={cn(
              "h-full transition-all duration-500",
              isOver ? "bg-rose-500/45" : isCategory ? "bg-emerald-500/40" : "bg-primary/40"
            )}
            style={{ width: `${beforePct}%` }}
          />
        )}
        {deltaPct > 0 && (
          <div
            className={cn(
              "h-full transition-all duration-700",
              isOver ? "bg-rose-500" : isCategory ? "bg-emerald-400" : "bg-primary"
            )}
            style={{ width: `${deltaPct}%` }}
          />
        )}
      </div>
    </div>
  );
}

/**
 * Post-log feedback card answering:
 * "Cap check: card spending against the cap. Did I overspend?"
 * Shows total cap status and the just-logged category's cap progress,
 * including before -> after movement on each bar.
 */
export function ExpenseCapNotification({
  loggedExpense,
  budgetData,
  onDismiss,
}: ExpenseCapNotificationProps) {
  const normalizedCategory = loggedExpense.category.trim().toLowerCase();

  const categoryItem = budgetData?.categoryItems.find(
    (item) => item.category.trim().toLowerCase() === normalizedCategory
  );
  const noCapItem = budgetData?.noCapItems.find(
    (item) => item.category.trim().toLowerCase() === normalizedCategory
  );

  const isTotalOver = budgetData?.isOverTotal ?? false;
  const isCategoryOver = categoryItem?.isOverCap ?? false;
  const hasOverspent = isTotalOver || isCategoryOver;

  const totalBeforeSpent = budgetData
    ? Math.max(0, Math.round((budgetData.spentSoFar - loggedExpense.amount) * 100) / 100)
    : 0;

  const categoryBeforeSpent = categoryItem
    ? Math.max(0, Math.round((categoryItem.spent - loggedExpense.amount) * 100) / 100)
    : 0;

  const categoryRemaining = categoryItem
    ? Math.max(0, Math.round((categoryItem.cap - categoryItem.spent) * 100) / 100)
    : 0;

  return (
    <Card
      role="status"
      aria-live="polite"
      className={cn(
        "animate-in fade-in-0 slide-in-from-top-2 duration-300 overflow-hidden shadow-md border",
        hasOverspent
          ? "border-rose-500/40 bg-rose-500/[0.06]"
          : "border-emerald-500/35 bg-emerald-500/[0.05]"
      )}
    >
      <CardContent className="p-4 space-y-3.5">
        {/* Top row: Logged confirmation + status badge + dismiss */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={cn(
                "p-1.5 rounded-lg shrink-0",
                hasOverspent
                  ? "bg-rose-500/15 text-rose-500"
                  : "bg-emerald-500/15 text-emerald-500"
              )}
            >
              {hasOverspent ? (
                <AlertTriangle className="w-4 h-4" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">
                +${formatMoney(loggedExpense.amount)} logged to {loggedExpense.category}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {loggedExpense.purchaseType} · Saved to sheet
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {budgetData && (
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] font-semibold px-2 py-0.5",
                  hasOverspent
                    ? "border-rose-500/40 bg-rose-500/10 text-rose-400"
                    : "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                )}
              >
                {hasOverspent ? "Over cap" : "Under cap"}
              </Badge>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onDismiss}
              aria-label="Dismiss cap check"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {/* Cap check details */}
        {budgetData ? (
          <div className="space-y-3 pt-1 border-t border-border/50">
            {/* 1. Total Cap Check */}
            {budgetData.totalCap !== null && budgetData.totalCap > 0 ? (
              <div className="space-y-1.5">
                <CapDeltaBar
                  label="Total Cap Check"
                  beforeSpent={totalBeforeSpent}
                  afterSpent={budgetData.spentSoFar}
                  cap={budgetData.totalCap}
                  isOver={isTotalOver}
                />

                <div className="flex items-center justify-between text-[11px]">
                  {isTotalOver ? (
                    <span className="font-semibold text-rose-400">
                      Overspent by ${formatMoney(budgetData.overTotalAmount)}
                    </span>
                  ) : (
                    <span className="font-semibold text-emerald-400">
                      ${formatMoney(budgetData.totalRemaining ?? 0)} left
                    </span>
                  )}
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Calendar className="w-3 h-3" />
                    {budgetData.daysRemainingInMonth}{" "}
                    {budgetData.daysRemainingInMonth === 1 ? "day" : "days"} left
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-muted-foreground">Spent this month</span>
                <span className="tabular-nums">
                  <span className="text-[11px] text-muted-foreground">
                    ${formatMoney(totalBeforeSpent)} →{" "}
                  </span>
                  <span className="font-bold text-foreground">
                    ${formatMoney(budgetData.spentSoFar)}
                  </span>
                </span>
              </div>
            )}

            {/* 2. Given Category Cap Check */}
            {categoryItem ? (
              <div className="space-y-1.5 pt-2 border-t border-border/40">
                <CapDeltaBar
                  label={categoryItem.category}
                  beforeSpent={categoryBeforeSpent}
                  afterSpent={categoryItem.spent}
                  cap={categoryItem.cap}
                  isOver={categoryItem.isOverCap}
                  isCategory
                />

                <div className="text-[11px]">
                  {categoryItem.isOverCap ? (
                    <span className="font-semibold text-rose-400">
                      Over {categoryItem.category} cap by ${formatMoney(categoryItem.overAmount)}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      ${formatMoney(categoryRemaining)} left in {categoryItem.category}
                    </span>
                  )}
                </div>
              </div>
            ) : noCapItem ? (
              <div className="pt-2 border-t border-border/40 flex items-baseline justify-between text-xs">
                <span className="text-muted-foreground">
                  {noCapItem.category} (no category cap)
                </span>
                <span className="font-semibold tabular-nums text-foreground">
                  ${formatMoney(noCapItem.spent)} spent
                </span>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground pt-1 border-t border-border/50">
            Expense saved to sheet. Budget cap check is unavailable right now.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
