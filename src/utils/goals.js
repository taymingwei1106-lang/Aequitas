import { amount, getCurrentValue, getMonthlyCashflow, toAmount } from "./propertyFinancials";
import { remainingMonths } from "./loanEngine";

/*
 * Investor goals: what the owner is aiming for, and how far along they are.
 *
 * Four kinds:
 *   cashflow   Live off rent: a monthly cashflow (after instalments) to aim for
 *   debtfree   Debt-free retirement: every loan paid off by a year, with an
 *              optional monthly income once paid off
 *   portfolio  Property empire: a number of properties
 *   equity     Wealth in property: an equity figure
 *
 * Every number comes from the owner's own records. Where a figure can't be
 * worked out (no interest rate, no loan amount), the goal says what is
 * missing instead of guessing.
 *
 * tone: "good" (green), "close" (amber), "off" (red), "unknown" (grey)
 */

export const GOAL_TYPES = {
  cashflow: {
    id: "cashflow",
    icon: "sunrise",
    name: "Live off rent",
    pitch: "Positive monthly cashflow that pays for your lifestyle.",
    targetLabel: "Monthly cashflow to aim for",
    targetHint: "After loan instalments and running costs, e.g. your monthly expenses.",
    needsYear: false,
  },
  debtfree: {
    id: "debtfree",
    icon: "unlock",
    name: "Debt-free retirement",
    pitch: "Every loan paid off, with rent as your retirement income.",
    targetLabel: "Monthly income you want once loans are paid (optional)",
    targetHint: "Rent after running costs, once there are no instalments.",
    needsYear: true,
    yearLabel: "Debt-free by",
  },
  portfolio: {
    id: "portfolio",
    icon: "buildings",
    name: "Property empire",
    pitch: "Grow to a number of properties.",
    targetLabel: "Number of properties",
    targetHint: "Including the ones you own now.",
    needsYear: false,
    count: true,
  },
  equity: {
    id: "equity",
    icon: "gem",
    name: "Wealth in property",
    pitch: "Build equity: property value minus what you still owe.",
    targetLabel: "Equity to aim for",
    targetHint: "e.g. RM 1,000,000",
    needsYear: false,
  },
};

export const GOAL_ORDER = ["cashflow", "debtfree", "portfolio", "equity"];

const MILESTONES = [0.25, 0.5, 0.75, 1];

const rm = (n) => `RM ${Math.round(n).toLocaleString("en-MY")}`;
const clamp = (n) => Math.max(0, Math.min(1, n));

function monthLabel(date) {
  return date.toLocaleDateString("en-MY", { month: "short", year: "numeric" });
}

/* When every loan is paid off, from each property's rate and instalment. */
export function debtFreeProjection(properties, today = new Date()) {
  const withLoan = properties.filter((p) => amount(p.outstandingLoan) > 0);
  const missingRate = [];
  const neverRepaid = [];
  let maxMonths = 0;

  withLoan.forEach((p) => {
    const rate = toAmount(p.interestRate);
    const instalment = amount(p.monthlyInstalment);
    const name = p.projectName || "Unnamed property";
    if (!(rate > 0) || !(instalment > 0)) {
      missingRate.push(name);
      return;
    }
    const months = remainingMonths(amount(p.outstandingLoan), rate / 1200, instalment);
    if (months === null) neverRepaid.push(name);
    else maxMonths = Math.max(maxMonths, months);
  });

  if (!withLoan.length) return { ready: true, months: 0, date: today, missingRate, neverRepaid };
  if (missingRate.length || neverRepaid.length) return { ready: false, missingRate, neverRepaid };
  const date = new Date(today.getFullYear(), today.getMonth() + maxMonths, 1);
  return { ready: true, months: maxMonths, date, missingRate, neverRepaid };
}

/*
 * Progress for one goal against the current portfolio.
 * Returns { progress 0..1, tone, status, now, target, gap, details[], milestones[] }.
 */
export function evaluateGoal(goal, properties, today = new Date()) {
  const type = GOAL_TYPES[goal.type];
  const target = toAmount(goal.target);
  const flows = properties.map(getMonthlyCashflow);
  const cashflow = flows.reduce((s, f) => s + f.cashflow, 0);
  const result = { type, progress: 0, tone: "unknown", status: "", now: "", target: "", gap: "", details: [] };

  if (goal.type === "cashflow") {
    result.now = `${rm(cashflow)}/mo`;
    result.target = target ? `${rm(target)}/mo` : "Not set";
    if (!(target > 0)) {
      result.status = "Set a monthly target to track this goal.";
    } else {
      result.progress = clamp(cashflow / target);
      if (cashflow >= target) {
        result.tone = "good";
        result.status = "Reached. Your properties cover this every month.";
      } else if (cashflow > 0) {
        result.tone = result.progress >= 0.5 ? "good" : "close";
        result.status = `${rm(target - cashflow)} a month to go.`;
      } else {
        result.tone = "off";
        result.status = `Cashflow is ${cashflow === 0 ? "zero" : "negative"}: the properties cost ${rm(-cashflow)} a month more than they bring in.`;
      }
      result.gap = cashflow >= target ? "Done" : rm(Math.max(0, target - cashflow));
    }
    const losing = properties.filter((p, i) => flows[i].cashflow < 0).map((p) => p.projectName || "Unnamed property");
    if (losing.length) result.details.push({ tone: "off", text: `Negative each month: ${losing.join(", ")}` });
  }

  if (goal.type === "debtfree") {
    const totalLoan = properties.reduce((s, p) => s + amount(p.outstandingLoan), 0);
    const original = properties.reduce(
      (s, p) => s + Math.max(amount(p.originalLoanAmount), amount(p.outstandingLoan)),
      0
    );
    const year = Number(goal.targetYear) || null;
    const projection = debtFreeProjection(properties, today);
    const incomeAfter = flows.reduce((s, f) => s + f.income - f.expenses, 0);

    result.progress = original > 0 ? clamp(1 - totalLoan / original) : totalLoan === 0 ? 1 : 0;
    result.now = `${rm(totalLoan)} owed`;
    result.target = year ? `Debt-free by ${year}` : "Debt-free";

    if (totalLoan === 0) {
      result.tone = "good";
      result.status = "Every loan is paid off.";
      result.gap = "Done";
    } else if (!projection.ready) {
      result.tone = "unknown";
      result.status = projection.missingRate.length
        ? `Add the interest rate and instalment for ${projection.missingRate.join(", ")} to see when you'll be debt-free.`
        : `The instalment doesn't cover the interest on ${projection.neverRepaid.join(", ")}, so that loan never goes down.`;
      if (projection.neverRepaid.length) result.tone = "off";
    } else {
      const done = monthLabel(projection.date);
      result.gap = done;
      if (!year) {
        result.tone = "close";
        result.status = `On current instalments, debt-free around ${done}. Add a target year to compare.`;
      } else if (projection.date.getFullYear() <= year) {
        result.tone = "good";
        result.status = `On track: debt-free around ${done}.`;
      } else {
        const late = projection.date.getFullYear() - year;
        result.tone = late <= 2 ? "close" : "off";
        result.status = `Around ${done}, about ${late} year${late === 1 ? "" : "s"} after your target. Paying extra on the loan brings it forward.`;
      }
    }
    result.details.push({
      tone: target > 0 ? (incomeAfter >= target ? "good" : "close") : incomeAfter > 0 ? "good" : "off",
      text:
        `Once paid off: ${rm(incomeAfter)} a month from rent after running costs` +
        (target > 0 ? (incomeAfter >= target ? `, above your ${rm(target)} target.` : `, ${rm(target - incomeAfter)} short of your ${rm(target)} target.`) : "."),
    });
  }

  if (goal.type === "portfolio") {
    const count = properties.length;
    result.now = `${count} ${count === 1 ? "property" : "properties"}`;
    result.target = target ? `${target} properties` : "Not set";
    if (target > 0) {
      result.progress = clamp(count / target);
      result.gap = count >= target ? "Done" : `${target - count} more`;
      result.tone = count >= target ? "good" : cashflow >= 0 ? "good" : "close";
      result.status =
        count >= target
          ? "Reached. Your empire is built."
          : `${target - count} more to go.${cashflow < 0 ? " Fix the negative cashflow first: each new loan adds to it." : ""}`;
    } else {
      result.status = "Set how many properties you're aiming for.";
    }
    result.details.push({
      tone: cashflow >= 0 ? "good" : "off",
      text: `Together they ${cashflow >= 0 ? "bring in" : "cost"} ${rm(Math.abs(cashflow))} a month after instalments.`,
    });
  }

  if (goal.type === "equity") {
    const values = properties.map(getCurrentValue);
    const value = values.reduce((s, v) => s + v.value, 0);
    const loan = properties.reduce((s, p) => s + amount(p.outstandingLoan), 0);
    const equity = value - loan;
    result.now = rm(equity);
    result.target = target ? rm(target) : "Not set";
    if (target > 0) {
      result.progress = clamp(equity / target);
      result.gap = equity >= target ? "Done" : rm(target - equity);
      result.tone = equity >= target ? "good" : equity > 0 ? (result.progress >= 0.25 ? "good" : "close") : "off";
      result.status = equity >= target ? "Reached." : equity > 0 ? `${rm(target - equity)} to go.` : "You owe more than the properties are worth.";
    } else {
      result.status = "Set an equity figure to aim for.";
    }
    const purchaseBased = values.filter((v) => v.source !== "market").length;
    if (purchaseBased) {
      result.details.push({
        tone: "unknown",
        text: `Uses the purchase price for ${purchaseBased} propert${purchaseBased === 1 ? "y" : "ies"} until you record a valuation.`,
      });
    }
  }

  result.milestones = MILESTONES.map((m) => ({ at: m, reached: result.progress >= m - 1e-9 }));
  return result;
}

/* Interest paid and months taken to clear a balance at a fixed instalment (null if it never clears). */
function payOff(balance, monthlyRate, instalment) {
  let b = balance;
  let interest = 0;
  for (let m = 1; m <= 1200; m += 1) {
    const i = b * monthlyRate;
    interest += i;
    b = b + i - instalment;
    if (b <= 0.005) return { months: m, interest };
  }
  return null;
}

/* Loans that can be modelled: balance, rate and instalment all known. */
export function modelledLoans(properties) {
  return properties
    .filter((p) => amount(p.outstandingLoan) > 0 && toAmount(p.interestRate) > 0 && amount(p.monthlyInstalment) > 0)
    .map((p) => ({
      id: p.id,
      name: p.projectName || "Unnamed property",
      balance: amount(p.outstandingLoan),
      rate: toAmount(p.interestRate) / 1200,
      instalment: amount(p.monthlyInstalment),
    }));
}

/*
 * What paying `extra` a month more on one loan does: the new date that loan
 * is cleared, the whole portfolio's new debt-free date, and interest saved.
 */
export function payExtraEffect(properties, propertyId, extra, today = new Date()) {
  const loans = modelledLoans(properties);
  const loan = loans.find((l) => String(l.id) === String(propertyId));
  if (!loan) return null;
  const before = payOff(loan.balance, loan.rate, loan.instalment);
  const after = payOff(loan.balance, loan.rate, loan.instalment + Math.max(0, extra));
  if (!before || !after) return null;
  const otherLoans = loans
    .filter((l) => l !== loan)
    .map((l) => ({ loan: l, months: payOff(l.balance, l.rate, l.instalment)?.months ?? 0 }));
  const others = otherLoans.map((o) => o.months);
  const at = (months) => new Date(today.getFullYear(), today.getMonth() + months, 1);
  const portfolioBefore = Math.max(before.months, ...others, 0);
  const portfolioAfter = Math.max(after.months, ...others, 0);
  // Once this loan clears first, the last of the other loans sets the portfolio's date.
  const last = otherLoans.sort((a, b) => b.months - a.months)[0];
  const limitedBy =
    last && last.months > after.months ? { id: last.loan.id, name: last.loan.name, date: at(last.months) } : null;
  return {
    loan,
    loanDateBefore: at(before.months),
    loanDateAfter: at(after.months),
    monthsEarlier: before.months - after.months,
    interestSaved: Math.max(0, before.interest - after.interest),
    portfolioDateBefore: at(portfolioBefore),
    portfolioDateAfter: at(portfolioAfter),
    portfolioMonthsEarlier: portfolioBefore - portfolioAfter,
    limitedBy,
  };
}
