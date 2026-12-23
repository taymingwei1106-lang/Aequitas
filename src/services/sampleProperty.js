import { deleteProperty, getProperties, saveProperty } from "./storage";
import { deleteMonthlyCheckin, getMonthlyCheckins, saveMonthlyCheckin } from "./monthlyCheckinStorage";
import { deleteGoal, getGoals, saveGoal } from "./goalStorage";
import { monthlyInstalment } from "../utils/purchaseCostEstimate";
import { projectBalance } from "../utils/loanEngine";

/*
 * A sample property, so a new user can explore every feature before typing
 * anything. All figures are made up and clearly labelled: the property is
 * named "(sample)", carries isSample, and shows a banner with one-tap removal.
 *
 * The sample never counts towards plan limits, and removing it deletes
 * everything it created (property, check-ins, sample goal).
 */

export const SAMPLE_NAME = "Residensi Contoh (sample)";

export function isSample(property) {
  return Boolean(property?.isSample);
}

export function getSampleProperty() {
  return getProperties().find(isSample) || null;
}

/* Properties that count towards plan limits. */
export function countRealProperties() {
  return getProperties().filter((p) => !isSample(p)).length;
}

const pad = (n) => String(n).padStart(2, "0");
const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

export function createSample(today = new Date()) {
  const existing = getSampleProperty();
  if (existing) return existing.id;

  const price = 480000;
  const loan = 432000;
  const rate = 4.15;
  const years = 35;
  const instalment = monthlyInstalment(loan, rate, years);
  const loanStart = new Date(2023, 6, 1); // first instalment July 2023
  const latest = new Date(today.getFullYear(), today.getMonth() - (today.getDate() >= 7 ? 0 : 1), 1);
  const monthsPaid = (d) => (d.getFullYear() - loanStart.getFullYear()) * 12 + d.getMonth() - loanStart.getMonth() + 1;
  const balanceAt = (d) => Math.round(projectBalance(loan, rate / 1200, instalment, monthsPaid(d)) * 100) / 100;

  const id = saveProperty({
    isSample: true,
    projectName: SAMPLE_NAME,
    purchasePrice: String(price),
    purchaseDate: "2023-06-15",
    purchaseDiscount: "",
    marketValue: "",
    legalFees: "9500",
    stampDuty: "10760",
    renovationCost: "12000",
    furnishingCost: "15000",
    miscellaneousCost: "",
    originalLoanAmount: String(loan),
    outstandingLoan: String(balanceAt(latest)),
    monthlyInstalment: String(instalment),
    interestRate: String(rate),
    loanTenureYears: String(years),
    lender: "Sample Bank",
    loanCashback: "",
    cashbackSource: "",
    monthlyRental: "2400",
    monthlyOtherIncome: "",
    monthlyOtherIncomeRemarks: "",
    monthlyExpenseItems: [
      { id: "sample-maint", type: "maintenanceFee", amount: 320, remarks: "Maintenance and sinking fund" },
      { id: "sample-ins", type: "insurance", amount: 40, remarks: "Fire insurance" },
    ],
    maintenanceFee: 320,
    insurance: 40,
    quitRent: 0,
    assessmentTax: 0,
    managementFee: 0,
    otherExpenses: 0,
    estimatedCosts: [],
    unitSqft: "900",
    unitBedrooms: "3",
    unitFurnishing: "partly",
    rentListings: [
      { id: "sample-l1", rent: 2500, sqft: 920, bedrooms: "3", furnishing: "partly", source: "Sample listing", addedAt: today.toISOString() },
      { id: "sample-l2", rent: 2300, sqft: 880, bedrooms: "3", furnishing: "partly", source: "Sample listing", addedAt: today.toISOString() },
      { id: "sample-l3", rent: 2800, sqft: 950, bedrooms: "3", furnishing: "fully", source: "Sample listing", addedAt: today.toISOString() },
    ],
    tenancies: [
      {
        id: "sample-tenancy",
        tenantName: "Sample Tenant",
        phone: "",
        email: "",
        startDate: "2025-07-01",
        endDate: "2027-06-30",
        rent: "2400",
        rentDueDay: "1",
        securityDeposit: "4800",
        utilityDeposit: "1200",
        otherDeposit: "",
        otherDepositLabel: "",
        depositHeldBy: "me",
        notes: "",
        status: "current",
      },
    ],
  });

  // A year of check-ins: one late rent, one repair, one valuation.
  for (let i = 11; i >= 0; i -= 1) {
    const d = new Date(latest.getFullYear(), latest.getMonth() - i, 1);
    saveMonthlyCheckin({
      propertyId: id,
      month: monthKey(d),
      rentalReceived: 2400,
      loanInstalment: instalment,
      maintenancePaid: 320,
      otherExpenses: i === 5 ? 450 : "",
      outstandingLoan: balanceAt(d),
      marketValue: i === 3 ? 520000 : "",
      note: i === 5 ? "Aircon service and repair (sample)" : "Sample month",
      rentDue: 2400,
      rentTiming: i === 8 ? "late" : "on-time",
      rentReceivedOn: "",
    });
  }

  saveGoal({ type: "cashflow", target: "500", targetYear: "", isSample: true });
  return id;
}

export function removeSample() {
  const sample = getSampleProperty();
  if (sample) {
    getMonthlyCheckins(sample.id).forEach((c) => deleteMonthlyCheckin(sample.id, c.month));
    deleteProperty(sample.id);
  }
  getGoals()
    .filter((g) => g.isSample)
    .forEach((g) => deleteGoal(g.id));
}
