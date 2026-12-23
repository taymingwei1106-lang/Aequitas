import { useMemo } from "react";

import StatusPill from "./StatusPill";
import { STATUS_TONE_BY_KEY, toneColor } from "../utils/statusTone";
import { assessProperty, RULES } from "../utils/assessmentEngine";
import { formatRM } from "../utils/propertyFinancials";
import Icon from "../components/icons/Icon";
import OwnershipHero from "./layout/OwnershipHero";
import { flowColor, signed } from "./layout/money";

/*
 * Property Overview — "Understand"
 *
 * One status with its reasons, four key figures, and anything that needs
 * confirming. Replaces the numeric Investment Health score and the ROI /
 * capital growth figures that showed 0 when no valuation was recorded.
 */

function Figure({ label, value, note, color, compact }) {
  return (
    <div>
      <div className="card-label">{label}</div>
      <div
        style={{
          fontSize: compact ? 20 : 24,
          fontWeight: 700,
          marginTop: 6,
          color: color || "inherit",
        }}
      >
        {value}
      </div>
      {note && (
        <div className="page-subtitle" style={{ fontSize: compact ? 11 : 12, marginTop: 4 }}>
          {note}
        </div>
      )}
    </div>
  );
}

/*
 * compact: for the property home page, where the property's name is already
 * the page title. Keeps the status, its reasons and the four figures; the
 * items to confirm and the rules fold into "Why this status".
 */
function WhyThisStatus({ assessment }) {
  return (
    <details style={{ marginTop: 14 }}>
      <summary style={{ cursor: "pointer", fontSize: 13, fontWeight: 600, color: "var(--color-link)" }}>
        {assessment.toConfirm.length > 0
          ? `Why this status · ${assessment.toConfirm.length} to confirm`
          : "Why this status"}
      </summary>
      {assessment.toConfirm.length > 0 && (
        <div
          style={{
            marginTop: 12,
            padding: 14,
            borderRadius: 10,
            background: "var(--color-surface-sunken)",
            border: "1px solid var(--color-border-strong)",
          }}
        >
          <strong style={{ fontSize: 13 }}>To confirm</strong>
          <ul className="page-subtitle" style={{ margin: "6px 0 0", paddingLeft: 20, lineHeight: 1.6 }}>
            {assessment.toConfirm.map((item) => (
              <li key={item.key}>{item.text}</li>
            ))}
          </ul>
        </div>
      )}
      <ul className="page-subtitle" style={{ margin: "10px 0 0", paddingLeft: 20, lineHeight: 1.6 }}>
        {RULES.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ul>
    </details>
  );
}

export default function ExecutiveSummary({ property, compact = false, hero = false }) {
  const assessment = useMemo(() => assessProperty(property), [property]);
  const { figures, statusMeta } = assessment;
  const purchaseBased = figures.valueSource !== "market";

  // hero: the property page's equity panel, laid out like Home. The status
  // itself sits in the page header; its reasons and the rules stay here.
  if (hero) {
    return (
      <OwnershipHero
        value={figures.value}
        loan={figures.loan}
        stats={[
          { label: "Each month", value: signed(figures.cashflow), color: flowColor(figures.cashflow) },
          { label: "Loan-to-value", value: figures.ltv === null ? "—" : `${(figures.ltv * 100).toFixed(1)}%` },
          { label: "Gross yield", value: figures.grossYield === null ? "—" : `${figures.grossYield.toFixed(2)}%` },
        ]}
        note={
          purchaseBased
            ? "Value is the purchase price until you record a valuation. Yield is annual rent ÷ purchase price."
            : "Yield is annual rent ÷ purchase price."
        }
      >
        {assessment.areas.length > 0 && (
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: "16px 0 0",
              paddingTop: 14,
              borderTop: "1px solid var(--color-border)",
              display: "grid",
              gap: 8,
              fontSize: 14,
            }}
          >
            {assessment.areas.map((area) => (
              <li key={area.key} style={{ display: "flex", gap: 10, lineHeight: 1.5 }}>
                <span style={{ color: toneColor(STATUS_TONE_BY_KEY[area.status]), fontWeight: 700, minWidth: 80 }}>
                  {area.title}
                </span>
                <span>{area.text}</span>
              </li>
            ))}
          </ul>
        )}
        <WhyThisStatus assessment={assessment} />
      </OwnershipHero>
    );
  }

  return (
    <div className="card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        {compact ? (
          <div className="card-label" style={{ alignSelf: "center" }}>
            STATUS
          </div>
        ) : (
          <div>
            <p className="page-subtitle" style={{ margin: 0 }}>
              PROPERTY OVERVIEW
            </p>
            <h2 style={{ margin: "6px 0 0" }}>
              <Icon name="building" size="1.15em" className="icon-text" />{property.projectName || "Investment Property"}
            </h2>
          </div>
        )}
        <StatusPill tone={statusMeta.tone} large>
          {statusMeta.label}
        </StatusPill>
      </div>

      {assessment.areas.length > 0 && (
        <ul
          style={{
            listStyle: "none",
            padding: 0,
            margin: "18px 0 0",
            display: "grid",
            gap: 8,
          }}
        >
          {assessment.areas.map((area) => (
            <li
              key={area.key}
              style={{ display: "flex", gap: 10, lineHeight: 1.5 }}
            >
              <span
                style={{
                  color: toneColor(STATUS_TONE_BY_KEY[area.status]),
                  fontWeight: 700,
                  minWidth: 86,
                }}
              >
                {area.title}
              </span>
              <span>{area.text}</span>
            </li>
          ))}
        </ul>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: compact ? "repeat(auto-fit,minmax(max(112px,22%),1fr))" : "repeat(auto-fit,minmax(170px,1fr))",
          gap: compact ? 16 : 20,
          marginTop: compact ? 18 : 24,
          paddingTop: compact ? 16 : 20,
          borderTop: "1px solid var(--color-border-strong)",
        }}
      >
        <Figure
          compact={compact}
          label="Monthly Cashflow"
          value={formatRM(figures.cashflow)}
          color={figures.cashflow >= 0 ? "var(--color-success)" : "var(--color-negative)"}
          note="Expected, after instalment and expenses"
        />
        <Figure
          compact={compact}
          label={purchaseBased ? "Equity (estimate)" : "Equity"}
          value={formatRM(figures.equity)}
          note={
            purchaseBased
              ? "Against purchase price; no valuation"
              : "Market value less loan"
          }
        />
        <Figure
          compact={compact}
          label="Loan-to-Value"
          value={
            figures.ltv === null ? "—" : `${(figures.ltv * 100).toFixed(1)}%`
          }
          note={purchaseBased ? "Against purchase price" : "Against market value"}
        />
        <Figure
          compact={compact}
          label="Gross Rental Yield"
          value={
            figures.grossYield === null
              ? "—"
              : `${figures.grossYield.toFixed(2)}%`
          }
          note="Annual rent ÷ purchase price"
        />
      </div>

      {compact ? (
        <details style={{ marginTop: 16 }}>
          <summary className="page-subtitle" style={{ cursor: "pointer" }}>
            {assessment.toConfirm.length > 0
              ? `Why this status · ${assessment.toConfirm.length} to confirm`
              : "Why this status"}
          </summary>
          {assessment.toConfirm.length > 0 && (
            <div
              style={{
                marginTop: 20,
                padding: 14,
                borderRadius: 10,
                background: "var(--color-surface)",
                border: "1px solid var(--color-border-strong)",
              }}
            >
              <div className="card-label">TO CONFIRM</div>
              <ul
                className="page-subtitle"
                style={{ margin: "8px 0 0", paddingLeft: 20, lineHeight: 1.6 }}
              >
                {assessment.toConfirm.map((item) => (
                  <li key={item.key}>{item.text}</li>
                ))}
              </ul>
            </div>
          )}
          <ul
            className="page-subtitle"
            style={{ margin: "10px 0 0", paddingLeft: 20, lineHeight: 1.6 }}
          >
            {RULES.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </details>
      ) : (
        <>
          {assessment.toConfirm.length > 0 && (
            <div
              style={{
                marginTop: 20,
                padding: 14,
                borderRadius: 10,
                background: "var(--color-surface)",
                border: "1px solid var(--color-border-strong)",
              }}
            >
              <div className="card-label">TO CONFIRM</div>
              <ul
                className="page-subtitle"
                style={{ margin: "8px 0 0", paddingLeft: 20, lineHeight: 1.6 }}
              >
                {assessment.toConfirm.map((item) => (
                  <li key={item.key}>{item.text}</li>
                ))}
              </ul>
            </div>
          )}

          <details style={{ marginTop: 16 }}>
            <summary className="page-subtitle" style={{ cursor: "pointer" }}>
              How Aequitas reaches this status
            </summary>
            <ul
              className="page-subtitle"
              style={{ margin: "10px 0 0", paddingLeft: 20, lineHeight: 1.6 }}
            >
              {RULES.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </details>
        </>
      )}
    </div>
  );
}
