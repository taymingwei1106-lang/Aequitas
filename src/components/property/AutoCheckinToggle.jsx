import { getMonthlyCheckins } from "../../services/monthlyCheckinStorage";
import { getSettings } from "../../services/settingsStorage";
import { isAutoCheckinOn, setAutoCheckin } from "../../services/autoCheckin";
import { toAmount } from "../../utils/propertyFinancials";

/*
 * Switch for automatic check-ins on one property (see services/autoCheckin.js).
 */
export default function AutoCheckinToggle({ property, onChanged }) {
  const on = isAutoCheckinOn(property);
  const hasMonth = getMonthlyCheckins(property.id).length > 0;
  const rate = toAmount(property.interestRate);
  const day = getSettings().checkinDay;

  function toggle(next) {
    setAutoCheckin(property.id, next);
    onChanged?.();
  }

  return (
    <div
      className="card"
      style={{
        marginTop: 16,
        marginBottom: 16,
        display: "grid",
        gap: 8,
        border: on ? "1px solid var(--color-primary)" : undefined,
      }}
    >
      <label style={{ display: "flex", gap: 12, alignItems: "flex-start", cursor: "pointer" }}>
        <input
          type="checkbox"
          checked={on}
          onChange={(e) => toggle(e.target.checked)}
          style={{ width: 22, height: 22, marginTop: 2, flexShrink: 0 }}
        />
        <span style={{ display: "grid", gap: 4 }}>
          <strong style={{ fontSize: 15 }}>Record each month for me</strong>
          <span style={{ fontSize: 13, lineHeight: 1.55, color: "var(--color-text-secondary)" }}>
            {on
              ? `On. From the ${day}th of each month, the month is recorded as usual. If something was different, such as a repair or late rent, open that month and change it.`
              : "For months that are usually the same: rent, instalment and maintenance are recorded for you. You only step in when something changes."}
          </span>
        </span>
      </label>

      {on && !hasMonth && (
        <p style={{ margin: 0, fontSize: 13, color: "var(--color-warning)" }}>
          Record one month yourself below first; the following months are copied from it.
        </p>
      )}
      {on && (
        <p style={{ margin: 0, fontSize: 12, color: "var(--color-text-muted)", lineHeight: 1.55 }}>
          {rate > 0
            ? `The loan balance is worked out from your ${rate}% rate and instalment, and marked as an estimate. Check it against a loan statement now and then.`
            : "Add the interest rate in Edit so the loan balance can be worked out each month; until then it stays the same."}{" "}
          Repairs and other one-off costs are never copied.
        </p>
      )}
    </div>
  );
}
