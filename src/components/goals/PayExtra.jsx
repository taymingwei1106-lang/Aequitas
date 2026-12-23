import { useState } from "react";
import { Link } from "react-router-dom";

import { modelledLoans, payExtraEffect } from "../../utils/goals";

/*
 * "What if I paid a bit more?" for the Debt-free goal: an extra monthly
 * amount on one loan, and what it does to the debt-free date and interest.
 * Nothing is saved; it's a what-if.
 */

const rm = (n) => `RM ${Math.round(n).toLocaleString("en-MY")}`;
const month = (d) => d.toLocaleDateString("en-MY", { month: "short", year: "numeric" });

function span(months) {
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y ? `${y} year${y === 1 ? "" : "s"}` : "", m ? `${m} month${m === 1 ? "" : "s"}` : ""].filter(Boolean).join(" ") || "0 months";
}

export default function PayExtra({ properties, targetYear }) {
  const loans = modelledLoans(properties);
  // Default to the loan that takes longest, since it sets the debt-free date.
  const [loanId, setLoanId] = useState(() => {
    const longest = [...loans]
      .map((l) => ({ l, e: payExtraEffect(properties, l.id, 0) }))
      .filter((x) => x.e)
      .sort((a, b) => b.e.loanDateBefore - a.e.loanDateBefore)[0];
    return longest?.l.id ?? loans[0]?.id ?? null;
  });
  const [extra, setExtra] = useState(300);

  if (!loans.length) return null;
  const effect = payExtraEffect(properties, loanId, extra);
  // Slider reaches 3 times the instalment (at least RM 5,000); any amount can also be typed.
  const instalment = loans.find((l) => String(l.id) === String(loanId))?.instalment || 0;
  const sliderMax = Math.max(5000, Math.ceil((instalment * 3) / 500) * 500);
  if (!effect) return null;

  const year = Number(targetYear) || null;
  const meetsTarget = year && effect.portfolioDateAfter.getFullYear() <= year;

  return (
    <div
      style={{
        display: "grid",
        gap: 12,
        padding: 14,
        borderRadius: 14,
        background: "var(--color-surface)",
        border: "1px solid var(--color-border-strong)",
      }}
    >
      <strong style={{ fontSize: 15 }}>What if you paid a bit more?</strong>

      {loans.length > 1 && (
        <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, flexWrap: "wrap" }}>
          <span style={{ color: "var(--color-text-secondary)" }}>Extra on</span>
          <select value={String(loanId)} onChange={(e) => setLoanId(e.target.value)} style={{ flex: "0 1 220px" }}>
            {loans.map((l) => (
              <option key={l.id} value={String(l.id)}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
      )}

      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13, gap: 10 }}>
          <span style={{ color: "var(--color-text-secondary)" }}>Extra each month</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ color: "var(--color-text-secondary)" }}>RM</span>
            <input
              inputMode="numeric"
              value={extra ? String(extra) : ""}
              placeholder="0"
              onChange={(e) => setExtra(Number(e.target.value.replace(/[^0-9]/g, "")) || 0)}
              aria-label="Extra payment each month, in ringgit"
              style={{ width: 96, textAlign: "right", fontWeight: 700, fontSize: 16 }}
            />
          </span>
        </span>
        <input
          type="range"
          min="0"
          max={sliderMax}
          step="50"
          value={Math.min(extra, sliderMax)}
          onChange={(e) => setExtra(Number(e.target.value))}
          aria-label="Extra payment each month"
          style={{ width: "100%", accentColor: "var(--color-success)" }}
        />
      </label>

      {extra > 0 && (
        <div aria-live="polite" style={{ display: "grid", gap: 6, fontSize: 14, lineHeight: 1.5 }}>
          <span>
            {loans.length > 1 ? effect.loan.name : "Loan"} paid off around <strong>{month(effect.loanDateAfter)}</strong>{" "}
            instead of {month(effect.loanDateBefore)}
            {effect.monthsEarlier > 0 && (
              <strong style={{ color: "var(--color-success)" }}> · {span(effect.monthsEarlier)} sooner</strong>
            )}
          </span>
          <span>
            About <strong style={{ color: "var(--color-success)" }}>{rm(effect.interestSaved)}</strong> less interest.
          </span>
          {loans.length > 1 && (
            <span>
              All loans cleared around <strong>{month(effect.portfolioDateAfter)}</strong> instead of{" "}
              {month(effect.portfolioDateBefore)}
              {effect.portfolioMonthsEarlier > 0 ? (
                <strong style={{ color: "var(--color-success)" }}> · {span(effect.portfolioMonthsEarlier)} sooner</strong>
              ) : (
                <span style={{ color: "var(--color-text-secondary)" }}> · no change</span>
              )}
            </span>
          )}
          {effect.limitedBy && (
            <span
              style={{
                fontSize: 13,
                padding: "8px 10px",
                borderRadius: 10,
                background: "var(--color-surface-sunken)",
                color: "var(--color-text-secondary)",
              }}
            >
              {effect.limitedBy.name} runs until {month(effect.limitedBy.date)}, so your debt-free date can&apos;t go
              earlier than that by paying more here. Paying more here still saves interest.{" "}
              <button
                type="button"
                onClick={() => setLoanId(effect.limitedBy.id)}
                style={{
                  border: "none",
                  background: "none",
                  padding: 0,
                  color: "var(--color-link)",
                  fontWeight: 600,
                  cursor: "pointer",
                  font: "inherit",
                }}
              >
                Try extra on {effect.limitedBy.name}
              </button>
            </span>
          )}
          {year && (
            <span style={{ color: meetsTarget ? "var(--color-success)" : "var(--color-text-secondary)" }}>
              {meetsTarget
                ? `That meets your ${year} target.`
                : effect.limitedBy
                  ? `Still after your ${year} target, because of ${effect.limitedBy.name}.`
                  : `Still after your ${year} target. Try a higher amount.`}
            </span>
          )}
        </div>
      )}

      <div
        style={{
          fontSize: 13,
          lineHeight: 1.55,
          padding: "10px 12px",
          borderRadius: 10,
          background: "var(--color-warning-soft)",
          border: "1px solid var(--color-warning-border)",
        }}
      >
        <strong>Make sure the bank counts it.</strong> On many loans, money paid on top of the instalment only covers your
        next instalments and saves no interest, unless you ask the bank to reduce the principal.{" "}
        <Link to="/guides?guide=extra-loan-payments" style={{ color: "var(--color-link)", fontWeight: 600 }}>
          How to pay extra the right way
        </Link>
      </div>

      <span style={{ fontSize: 12, color: "var(--color-text-muted)", lineHeight: 1.5 }}>
        A what-if at today&apos;s rate, assuming the extra shortens the loan; nothing is saved.
      </span>
    </div>
  );
}
