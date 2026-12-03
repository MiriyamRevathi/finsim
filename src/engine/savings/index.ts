import type { SavingsGoal } from '../../types/finance';
import { addMonthsToIso, d, roundMoney } from '../core/decimal';

export interface SavingsGoalEvaluation {
  goal: SavingsGoal;
  progressPct: number;
  remainingAmount: number;
  monthsUntilDeadline: number;
  projectedMonthsToComplete: number | null; // null if unreachable with 0 contrib & 0 yield
  projectedCompletionDate: string | null;
  onTrackForDeadline: boolean;
  requiredMonthlyForDeadline: number;
  projectedBalanceAtDeadline: number;
  whatIfBoostMonthly: {
    extraAmount: number;
    newMonthsToComplete: number | null;
    monthsSaved: number;
  };
}

function monthsBetweenIso(startIso: string, endIso: string): number {
  const [sy, sm] = startIso.split('-').map(Number);
  const [ey, em] = endIso.split('-').map(Number);
  if (!sy || !sm || !ey || !em) return 12;
  return (ey - sy) * 12 + (em - sm);
}

function solveMonthsToTarget(
  current: number,
  target: number,
  monthlyContrib: number,
  annualYieldPct: number
): number | null {
  if (current >= target) return 0;
  if (monthlyContrib <= 0 && annualYieldPct <= 0) return null;

  let bal = d(current);
  const tgt = d(target);
  const r = d(annualYieldPct).div(100).div(12);
  const c = d(monthlyContrib);
  const MAX_MONTHS = 600;

  for (let m = 1; m <= MAX_MONTHS; m++) {
    bal = bal.times(d(1).plus(r)).plus(c);
    if (bal.gte(tgt)) return m;
  }
  return null;
}

export function evaluateSavingsGoal(
  goal: SavingsGoal,
  todayIso = '2026-11-26'
): SavingsGoalEvaluation {
  const target = Math.max(0, goal.targetAmount);
  const current = Math.max(0, goal.currentAmount);
  const progressPct = target > 0 ? Math.min(100, roundMoney(d(current).div(target).times(100), 1)) : 100;
  const remainingAmount = roundMoney(Math.max(0, target - current));

  const monthsUntilDeadline = Math.max(1, monthsBetweenIso(todayIso, goal.deadline));
  const r = d(goal.expectedAnnualYieldPct).div(100).div(12);

  // Projected balance at deadline with current monthly contribution
  let balAtDeadline = d(current);
  for (let m = 0; m < monthsUntilDeadline; m++) {
    balAtDeadline = balAtDeadline.times(d(1).plus(r)).plus(goal.monthlyContribution);
  }

  // Required monthly contribution to hit target exactly by deadline
  const fvCurrent = d(current).times(d(1).plus(r).pow(monthsUntilDeadline));
  const gap = d(target).minus(fvCurrent);
  let requiredMonthlyForDeadline = 0;
  if (gap.gt(0)) {
    if (r.isZero()) {
      requiredMonthlyForDeadline = roundMoney(gap.div(monthsUntilDeadline));
    } else {
      const factor = d(1).plus(r).pow(monthsUntilDeadline).minus(1).div(r);
      requiredMonthlyForDeadline = roundMoney(gap.div(factor));
    }
  }

  const projectedMonthsToComplete = solveMonthsToTarget(
    current,
    target,
    goal.monthlyContribution,
    goal.expectedAnnualYieldPct
  );

  const projectedCompletionDate =
    projectedMonthsToComplete !== null
      ? addMonthsToIso(todayIso, projectedMonthsToComplete)
      : null;

  const onTrackForDeadline =
    projectedMonthsToComplete !== null && projectedMonthsToComplete <= monthsUntilDeadline;

  const extraAmount = Math.max(50, Math.round(goal.monthlyContribution * 0.25));
  const boostedMonths = solveMonthsToTarget(
    current,
    target,
    goal.monthlyContribution + extraAmount,
    goal.expectedAnnualYieldPct
  );

  const monthsSaved =
    projectedMonthsToComplete !== null && boostedMonths !== null
      ? Math.max(0, projectedMonthsToComplete - boostedMonths)
      : 0;

  return {
    goal,
    progressPct,
    remainingAmount,
    monthsUntilDeadline,
    projectedMonthsToComplete,
    projectedCompletionDate,
    onTrackForDeadline,
    requiredMonthlyForDeadline,
    projectedBalanceAtDeadline: roundMoney(balAtDeadline),
    whatIfBoostMonthly: {
      extraAmount,
      newMonthsToComplete: boostedMonths,
      monthsSaved,
    },
  };
}
