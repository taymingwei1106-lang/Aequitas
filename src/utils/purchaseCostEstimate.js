/*
 * Estimated purchase costs for a Malaysian property (Peninsular Malaysia).
 *
 * Stamp duty (Stamp Act 1949):
 *   - Transfer (memorandum of transfer), Malaysian citizens and PRs:
 *       1% on the first RM100,000, 2% on RM100,001–500,000,
 *       3% on RM500,001–1,000,000, 4% above RM1,000,000
 *   - Non-citizens and foreign companies, residential, from 1 Jan 2026:
 *       a flat 8% of the price
 *   - Loan / financing agreement: 0.5% of the loan amount
 *   Transfer duty is charged on the higher of price and market value.
 *
 * Legal fees (Solicitors' Remuneration Order 2023, Peninsular Malaysia):
 *   1.25% on the first RM500,000 (minimum RM500), 1% on the next RM7,000,000,
 *   and up to 1% above that (negotiable). The same scale applies to the
 *   SPA / transfer and to the loan agreement. Service tax of 8% is added.
 *
 * Not included: disbursements (searches, registration, copies), valuation
 * fees, and any exemption or discount (first-home exemptions, developer
 * "free legal fees" packages, the up-to-25% discount lawyers may give).
 * These are estimates to replace with the actual bills.
 */

export const SERVICE_TAX_RATE = 0.08;

const TRANSFER_BANDS = [
  [100000, 0.01],
  [400000, 0.02],
  [500000, 0.03],
  [Infinity, 0.04],
];

const LEGAL_BANDS = [
  [500000, 0.0125],
  [7000000, 0.01],
  [Infinity, 0.01],
];

function tiered(value, bands) {
  let remaining = Math.max(0, value);
  let total = 0;
  for (const [size, rate] of bands) {
    const portion = Math.min(remaining, size);
    total += portion * rate;
    remaining -= portion;
    if (remaining <= 0) break;
  }
  return total;
}

export function transferStampDuty(value, buyer = "local") {
  if (!(value > 0)) return 0;
  return buyer === "foreign" ? value * 0.08 : tiered(value, TRANSFER_BANDS);
}

export function loanStampDuty(loan) {
  return loan > 0 ? loan * 0.005 : 0;
}

export function legalFee(value) {
  if (!(value > 0)) return 0;
  return Math.max(500, tiered(value, LEGAL_BANDS));
}

const round = (n) => Math.round(n * 100) / 100;

/*
 * price: SPA price; marketValue: optional (transfer duty uses the higher);
 * loan: original loan amount, optional; buyer: "local" | "foreign".
 */
export function estimatePurchaseCosts({ price, marketValue, loan, buyer = "local" }) {
  const dutyBase = Math.max(price || 0, marketValue || 0);
  const transferDuty = round(transferStampDuty(dutyBase, buyer));
  const loanDuty = round(loanStampDuty(loan || 0));
  const spaFee = round(legalFee(price || 0));
  const loanFee = loan > 0 ? round(legalFee(loan)) : 0;
  const serviceTax = round((spaFee + loanFee) * SERVICE_TAX_RATE);

  return {
    transferDuty,
    loanDuty,
    stampDuty: round(transferDuty + loanDuty),
    spaFee,
    loanFee,
    serviceTax,
    legalFees: round(spaFee + loanFee + serviceTax),
    includesLoan: loan > 0,
    dutyOnMarketValue: (marketValue || 0) > (price || 0),
  };
}

/* Standard monthly instalment for a loan (annuity). */
export function monthlyInstalment(loan, ratePercent, years) {
  if (!(loan > 0) || !(years > 0)) return null;
  const n = Math.round(years * 12);
  const r = ratePercent / 100 / 12;
  if (!(r > 0)) return round(loan / n);
  return round((loan * r) / (1 - Math.pow(1 + r, -n)));
}
