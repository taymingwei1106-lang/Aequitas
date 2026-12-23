import { useState } from "react";
import { Link } from "react-router-dom";

import usePlan from "../../hooks/usePlan";
import usePropertyAccess from "../../hooks/usePropertyAccess";
import { getProperties } from "../../services/storage";
import { makePropertyEditable, nextSwap, SWAP_DAYS } from "../../services/propertyAccess";
import Icon from "../../components/icons/Icon";

const longDate = (d) => d.toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" });

/*
 * Shown on a property that's over the plan's limit. Says it's read-only,
 * that nothing is lost, and lets the user choose it as an editable one
 * (subject to the 30-day rule).
 */
export default function ReadOnlyBanner({ propertyId, style }) {
  const { plan } = usePlan();
  const access = usePropertyAccess();
  const [confirming, setConfirming] = useState(false);
  const swap = nextSwap(access);
  if (!access.overLimit || access.editable.has(String(propertyId))) return null;

  const outName = swap
    ? getProperties().find((p) => String(p.id) === swap.slot.id)?.projectName || "your other property"
    : "";
  const limitText = `${access.max} ${access.max === 1 ? "property" : "properties"}`;

  return (
    <div
      role="status"
      style={{
        padding: "14px 16px",
        borderRadius: 12,
        border: "1px solid var(--color-warning-border)",
        background: "var(--color-warning-soft)",
        display: "grid",
        gap: 8,
        fontSize: 13,
        lineHeight: 1.55,
        ...style,
      }}
    >
      <strong style={{ fontSize: 15 }}><Icon name="lock" size="1.15em" className="icon-text" />Read-only on the {plan.name} plan</strong>
      <span style={{ color: "var(--color-text-secondary)" }}>
        The {plan.name} plan keeps {limitText} editable. Everything saved here stays: you can view it, back it up or
        delete it, but not change it.
      </span>

      {swap && !swap.availableFrom && !confirming && (
        <button
          type="button"
          className="btn-secondary"
          style={{ justifySelf: "start", padding: "8px 14px", borderRadius: 10, fontWeight: 600, cursor: "pointer" }}
          onClick={() => setConfirming(true)}
        >
          Make this one editable
        </button>
      )}
      {swap && !swap.availableFrom && confirming && (
        <span style={{ display: "grid", gap: 8 }}>
          <span>
            <strong>{outName}</strong> becomes read-only instead. You can switch again after {SWAP_DAYS} days.
          </span>
          <span style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              className="primary-button"
              style={{ width: "auto", padding: "8px 14px" }}
              onClick={() => {
                makePropertyEditable(propertyId);
                setConfirming(false);
              }}
            >
              Switch
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: "8px 14px", borderRadius: 10, cursor: "pointer" }}
              onClick={() => setConfirming(false)}
            >
              Cancel
            </button>
          </span>
        </span>
      )}
      {swap?.availableFrom && (
        <span>You can choose this as an editable property from {longDate(swap.availableFrom)}.</span>
      )}

      <Link to="/plans" style={{ color: "var(--color-link)", fontWeight: 600 }}>
        Edit every property on a bigger plan
      </Link>
    </div>
  );
}
