import { getPropertyAccess } from "./propertyAccess";
import { getMonthlyCheckins, saveMonthlyCheckin } from "./monthlyCheckinStorage";
import { getSettings } from "./settingsStorage";
import { getProperties, updateProperty } from "./storage";
import { expectedRentDue } from "../utils/rentLedger";
import { projectBalance } from "../utils/loanEngine";
import { toAmount } from "../utils/propertyFinancials";

/*
 * Automatic check-ins: for owners whose months are usually the same.
 *
 * Turned on per property (property.autoCheckin = { on, since }). Each month,
 * once its check-in is due (the check-in day in Settings), the month is
 * recorded from the one before:
 *   - rent: the rent due, received in full (or last month's figure when rent
 *     isn't tracked)
 *   - loan instalment and maintenance: as last month
 *   - other expenses: left empty (repairs and one-offs are never repeated)
 *   - loan balance: worked out from last month's balance, the interest rate
 *     and the instalment, and marked as estimated. Without a rate it is
 *     carried forward unchanged.
 *   - market value: not copied (a valuation is a dated fact).
 *
 * Every automatic month is marked, says so on screen, and becomes a normal
 * month as soon as the owner opens it and saves. Nothing is recorded until
 * the owner has recorded at least one month themselves.
 */

const MAX_MONTHS = 12;

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function addMonths(key, n) {
  const [y, m] = key.split("-").map(Number);
  return monthKey(new Date(y, m - 1 + n, 1));
}

export function isAutoCheckinOn(property) {
  return Boolean(property?.autoCheckin?.on);
}

/* The latest month that is due for a check-in today. */
export function latestDueMonth(today = new Date(), settings = getSettings()) {
  const checkinDay = Math.min(28, Math.max(1, Number(settings.checkinDay) || 7));
  const thisMonth = monthKey(today);
  return today.getDate() >= checkinDay ? thisMonth : addMonths(thisMonth, -1);
}

/* Months that an automatic check-in would record now (oldest first). */
export function monthsToRecord(property, today = new Date(), settings = getSettings()) {
  if (!isAutoCheckinOn(property)) return [];
  const latest = getMonthlyCheckins(property.id)[0];
  if (!latest?.month) return [];
  const due = latestDueMonth(today, settings);
  const months = [];
  for (let m = addMonths(latest.month, 1); m <= due; m = addMonths(m, 1)) months.push(m);
  return months.slice(-MAX_MONTHS);
}

const round2 = (n) => Math.round(n * 100) / 100;

/* One month's automatic record, built from the month before. */
export function buildAutoCheckin(property, previous) {
  const rentTracked = previous.rentDue !== "" && previous.rentDue !== undefined;
  const rentDue = rentTracked ? expectedRentDue(property) : "";
  const rentDueAmount = toAmount(rentDue);

  const instalment = toAmount(previous.loanInstalment) ?? toAmount(property.monthlyInstalment);
  const rate = toAmount(property.interestRate);
  const balance = toAmount(previous.outstandingLoan);
  let outstandingLoan = previous.outstandingLoan ?? "";
  let loanEstimated = false;
  if (balance !== null && balance > 0 && rate > 0 && instalment > 0) {
    outstandingLoan = round2(projectBalance(balance, rate / 1200, instalment, 1));
    loanEstimated = true;
  }

  return {
    rentalReceived: rentTracked && rentDueAmount !== null ? rentDueAmount : previous.rentalReceived ?? "",
    loanInstalment: previous.loanInstalment ?? "",
    maintenancePaid: previous.maintenancePaid ?? "",
    otherExpenses: "",
    outstandingLoan,
    marketValue: "",
    note: "Recorded automatically",
    rentDue,
    rentTiming: "",
    rentReceivedOn: "",
    auto: true,
    loanEstimated,
  };
}

/* Records any due months for one property. Returns how many were recorded. */
export function runAutoCheckinFor(property, today = new Date(), settings = getSettings()) {
  const months = monthsToRecord(property, today, settings);
  let previous = getMonthlyCheckins(property.id)[0];
  months.forEach((month) => {
    previous = saveMonthlyCheckin({ propertyId: property.id, month, ...buildAutoCheckin(property, previous) });
  });
  return months.length;
}

/* Runs for every property with automatic check-ins on (on app start). */
export function runAutoCheckins(today = new Date()) {
  const settings = getSettings();
  const properties = getProperties();
  // Read-only properties (over the plan's limit) are paused, not filled in.
  const access = getPropertyAccess(properties);
  return properties.reduce((total, property) => {
    if (!access.editable.has(String(property.id))) return total;
    try {
      return total + runAutoCheckinFor(property, today, settings);
    } catch {
      return total; // one property's problem never blocks the others
    }
  }, 0);
}

export function setAutoCheckin(propertyId, on, today = new Date()) {
  updateProperty(propertyId, { autoCheckin: { on, since: monthKey(today) } });
  if (!on) return 0;
  const property = getProperties().find((p) => String(p.id) === String(propertyId));
  return property ? runAutoCheckinFor(property, today) : 0;
}

export function setAutoCheckinForAll(on, today = new Date()) {
  const access = getPropertyAccess();
  getProperties()
    .filter((p) => access.editable.has(String(p.id)))
    .forEach((p) => setAutoCheckin(p.id, on, today));
}
