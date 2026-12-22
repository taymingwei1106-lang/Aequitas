import { calculateAcquisition } from "../../utils/acquisitionEngine";
import { getCurrentValue, getMonthlyCashflow, toAmount } from "../../utils/propertyFinancials";

/*
 * Live preview beside the Add Property form: what the figures entered so
 * far add up to. Each number appears only once the fields it needs are
 * filled, and says what's missing otherwise, so nothing is guessed.
 * On wide screens it sits beside the form; on phones, below it.
 */

function rm(value) {
  const rounded = Math.round(value);
  return `${rounded < 0 ? "−" : ""}RM ${Math.abs(rounded).toLocaleString("en-MY")}`;
}

function Figure({ label, value, note, tone }) {
  const color =
    tone === "good" ? "var(--color-success)" : tone === "bad" ? "var(--color-danger)" : tone === "warn" ? "var(--color-warning)" : "var(--color-text)";
  return (
    <div style={{ padding: "10px 0", borderTop: "1px solid var(--color-border)" }}>
      <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>{label}</div>
      {value ? (
        <div style={{ fontSize: 20, fontWeight: 700, marginTop: 2, color }}>{value}</div>
      ) : (
        <div style={{ fontSize: 13, marginTop: 4, color: "var(--color-text-muted)" }}>{note}</div>
      )}
      {value && note && <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginTop: 2 }}>{note}</div>}
    </div>
  );
}

export default function WizardPreview({ form, expenseRows, otherIncome, estimatedCosts = [] }) {
  const property = {
    ...form,
    monthlyOtherIncome: otherIncome,
    monthlyExpenseItems: expenseRows
      .filter((row) => row.amount !== "")
      .map((row) => ({ type: row.type, amount: Number(row.amount) || 0 })),
  };

  const price = toAmount(form.purchasePrice);
  const rent = toAmount(form.monthlyRental);
  const flow = getMonthlyCashflow(property);
  const acq = calculateAcquisition(property);
  const value = getCurrentValue(property);
  const loan = toAmount(form.outstandingLoan);

  const grossYield = price > 0 && rent !== null ? ((rent * 12) / price) * 100 : null;
  // Cashflow waits for the rent: an instalment alone would show a scary, meaningless loss.
  const hasFlowInputs = rent !== null;
  const ltv = loan !== null && value.value > 0 ? (loan / value.value) * 100 : null;
  const estimateNote = estimatedCosts.length ? "Includes estimated purchase costs" : undefined;

  return (
    <aside className="card wizard-preview" aria-label="Preview">
      <div className="card-label">PREVIEW</div>
      <div style={{ fontSize: 13, color: "var(--color-text-secondary)", margin: "4px 0 6px" }}>
        Updates as you type. Nothing is saved until you press Save.
      </div>

      <Figure
        label="Gross rental yield"
        value={grossYield !== null ? `${grossYield.toFixed(2)}%` : null}
        note={grossYield !== null ? "Annual rent ÷ purchase price" : "Needs price and monthly rent"}
      />
      <Figure
        label="Monthly cashflow"
        value={hasFlowInputs ? rm(flow.cashflow) : null}
        tone={flow.cashflow >= 0 ? "good" : "bad"}
        note={hasFlowInputs ? "Rent and other income minus instalment and expenses" : "Needs the monthly rent (step 3)"}
      />
      <Figure
        label="Total cost"
        value={acq.totalCost !== null ? rm(acq.totalCost) : null}
        note={acq.totalCost !== null ? estimateNote || "Price, purchase costs and renovation" : "Needs the purchase price"}
      />
      <Figure
        label="Your own cash in it"
        value={acq.netCashInvested !== null ? rm(acq.netCashInvested) : null}
        note={acq.netCashInvested !== null ? "Total cost minus the loan and any cashback" : "Needs the original loan amount (step 2)"}
      />
      <Figure
        label="Cash-on-cash return"
        value={
          acq.cashOnCash !== null && hasFlowInputs
            ? `${acq.cashOnCash < 0 ? "−" : ""}${Math.abs(acq.cashOnCash).toFixed(1)}% a year`
            : null
        }
        tone={acq.cashOnCash >= 0 ? "good" : "bad"}
        note={
          acq.cashOnCash !== null && hasFlowInputs
            ? "Yearly cashflow ÷ your own cash"
            : acq.cashOnCashNote || "Needs your own cash and the monthly figures"
        }
      />
      <Figure
        label="Loan to value"
        value={ltv !== null ? `${ltv.toFixed(1)}%` : null}
        tone={ltv > 100 ? "bad" : ltv >= 90 ? "warn" : undefined}
        note={
          ltv !== null
            ? value.source === "market"
              ? "Outstanding loan ÷ market value"
              : "Outstanding loan ÷ purchase price (no market value)"
            : "Needs the outstanding loan"
        }
      />
    </aside>
  );
}
