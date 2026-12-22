import { useState } from "react";

import { estimatePurchaseCosts } from "../../utils/purchaseCostEstimate";

/*
 * "Estimate for me" for stamp duty and legal fees, inside Purchase costs.
 * Shows the working, then fills the two fields only when asked. The form
 * marks filled fields as estimates until the investor types the real bill.
 */

function rm(value) {
  return `RM ${value.toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const toNum = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

function Line({ label, value, strong }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontWeight: strong ? 700 : 400 }}>
      <span style={{ color: strong ? "var(--color-text)" : "var(--color-text-secondary)" }}>{label}</span>
      <span style={{ whiteSpace: "nowrap" }}>{value}</span>
    </div>
  );
}

export default function CostEstimator({ form, onApply }) {
  const [open, setOpen] = useState(false);
  const [buyer, setBuyer] = useState("local");

  const price = toNum(form.purchasePrice);
  const loan = toNum(form.originalLoanAmount);
  const est = estimatePurchaseCosts({ price, marketValue: toNum(form.marketValue), loan, buyer });
  const filled = form.stampDuty !== "" || form.legalFees !== "";

  function apply() {
    if (
      filled &&
      !window.confirm("Replace the stamp duty and legal fees you entered with these estimates?")
    )
      return;
    onApply({ stampDuty: String(est.stampDuty), legalFees: String(est.legalFees) });
    setOpen(false);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={!(price > 0)}
        style={{
          justifySelf: "start",
          background: "none",
          border: "none",
          padding: 0,
          color: price > 0 ? "var(--color-link)" : "var(--color-text-muted)",
          fontWeight: 600,
          fontSize: 13,
          cursor: price > 0 ? "pointer" : "default",
        }}
      >
        {price > 0 ? "Estimate stamp duty and legal fees for me" : "Enter the purchase price to estimate stamp duty and legal fees"}
      </button>
    );
  }

  return (
    <div
      style={{
        padding: 14,
        borderRadius: 12,
        border: "1px solid var(--color-primary)",
        background: "var(--color-primary-soft)",
        display: "grid",
        gap: 10,
        fontSize: 13,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <strong style={{ fontSize: 14 }}>Estimated purchase costs</strong>
        <select value={buyer} onChange={(e) => setBuyer(e.target.value)} aria-label="Buyer" style={{ width: "auto", fontSize: 13, padding: "6px 10px" }}>
          <option value="local">Malaysian citizen or PR</option>
          <option value="foreign">Foreign buyer</option>
        </select>
      </div>

      <div style={{ display: "grid", gap: 4 }}>
        <Line label={`Transfer stamp duty${buyer === "foreign" ? " (8% flat)" : ""}`} value={rm(est.transferDuty)} />
        <Line label="Loan agreement stamp duty (0.5%)" value={est.includesLoan ? rm(est.loanDuty) : "No loan entered"} />
        <Line label="Stamp duty" value={rm(est.stampDuty)} strong />
      </div>
      <div style={{ display: "grid", gap: 4 }}>
        <Line label="SPA legal fee" value={rm(est.spaFee)} />
        <Line label="Loan agreement legal fee" value={est.includesLoan ? rm(est.loanFee) : "No loan entered"} />
        <Line label="Service tax on legal fees (8%)" value={rm(est.serviceTax)} />
        <Line label="Legal fees" value={rm(est.legalFees)} strong />
      </div>

      <div style={{ color: "var(--color-text-secondary)", lineHeight: 1.55 }}>
        {!est.includesLoan && "Add the original loan amount in step 2 and estimate again to include the loan agreement. "}
        {est.dutyOnMarketValue && "Transfer duty uses the market value because it's higher than the price. "}
        Based on the Stamp Act rates and the 2023 legal fee scale for Peninsular Malaysia. Not included: disbursements,
        valuation fees, first-home exemptions, developer-paid legal fees, or the up to 25% discount lawyers may give.
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="button" className="primary-button" style={{ width: "auto", padding: "10px 16px" }} onClick={apply}>
          {filled ? "Replace with these estimates" : "Fill in these estimates"}
        </button>
        <button
          type="button"
          className="btn-secondary"
          style={{ padding: "10px 16px", borderRadius: 12, fontWeight: 600, cursor: "pointer" }}
          onClick={() => setOpen(false)}
        >
          Close
        </button>
      </div>
    </div>
  );
}
