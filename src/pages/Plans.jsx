import { useState } from "react";

import {
  FEATURES,
  formatLimit,
  getPlan,
  LAUNCH_GIFT_PLAN,
  INCLUDED_IN_ALL,
  PLAN_ORDER,
  PLANS,
  PRO_SUBSCRIPTION,
  yearlySaving,
} from "../data/plans";
import usePlan from "../hooks/usePlan";
import { setPlanPreview } from "../services/planStorage";
import PageHeader from "../components/layout/PageHeader";

/*
 * Plan comparison. Nothing is on sale yet: during early access everyone
 * has full access. The preview switch at the bottom lets the owner see
 * how each plan's limits look, without touching any saved data.
 */

const panel = {
  padding: 18,
  borderRadius: 14,
  border: "1px solid var(--color-border-strong)",
  background: "var(--color-surface-sunken)",
};

const FEATURE_ROWS = ["pdfReport", "taxExport", "hideShareMark"];

function Row({ on, children }) {
  return (
    <li style={{ display: "flex", gap: 10, alignItems: "baseline" }}>
      <span
        aria-hidden="true"
        style={{ width: 16, flexShrink: 0, fontWeight: 700, color: on ? "var(--color-success)" : "var(--color-text-muted)" }}
      >
        {on ? "✓" : "–"}
      </span>
      <span style={{ color: on ? "var(--color-text)" : "var(--color-text-muted)" }}>
        {children}
        {!on && <span className="sr-only"> (not included)</span>}
      </span>
    </li>
  );
}

function RentRows({ limits }) {
  return (
    <>
      <Row on>Rent check: {formatLimit(limits.rentListings, "rentListings").toLowerCase()} per property</Row>
      <Row on>
        Automatic rent search: {formatLimit(limits.rentSearches, "rentSearches").toLowerCase()} a month (coming later)
      </Row>
      <Row on>Goals tracked: {formatLimit(limits.goals, "goals").toLowerCase()}</Row>
      <Row on>Buying shortlist: {formatLimit(limits.shortlist, "shortlist").toLowerCase()} to compare</Row>
    </>
  );
}

function PlanCard({ plan, current }) {
  return (
    <section
      aria-label={`${plan.name} plan`}
      style={{
        ...panel,
        background: "var(--color-surface)",
        border: `${current ? 2 : 1}px solid ${current ? "var(--color-primary)" : "var(--color-border-strong)"}`,
        display: "grid",
        gap: 14,
        alignContent: "start",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: 20 }}>{plan.name}</h2>
        {current && (
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              padding: "4px 10px",
              borderRadius: 999,
              background: "var(--color-primary-soft)",
              color: "var(--color-text)",
            }}
          >
            {current}
          </span>
        )}
      </div>
      <div>
        <div style={{ fontSize: 28, fontWeight: 800 }}>{plan.priceLabel}</div>
        <div style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>{plan.priceNote}</div>
      </div>
      <p style={{ margin: 0, fontSize: 14, color: "var(--color-text-secondary)" }}>{plan.summary}</p>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8, fontSize: 14 }}>
        <Row on>{formatLimit(plan.limits.properties, "properties")}</Row>
        <Row on>{formatLimit(plan.limits.documents, "documents")} in the document vault</Row>
        <RentRows limits={plan.limits} />
        {FEATURE_ROWS.map((id) => (
          <Row key={id} on={plan.features[id]}>
            {FEATURES[id].name}
          </Row>
        ))}
        {plan.id === "pro" && <Row on>Cloud sync across devices (coming later)</Row>}
      </ul>
      <button type="button" className="primary-button" disabled style={{ marginTop: 4 }}>
        {plan.id === "free" ? "Free for everyone" : "Not on sale yet"}
      </button>
    </section>
  );
}

function SubscriptionCard() {
  const [billing, setBilling] = useState("yearly");
  const option = PRO_SUBSCRIPTION.billing[billing];
  const saving = yearlySaving();
  const pro = PLANS[PRO_SUBSCRIPTION.unlocks];

  return (
    <section
      aria-label={`${PRO_SUBSCRIPTION.name} plan`}
      style={{
        ...panel,
        background: "var(--color-surface)",
        display: "grid",
        gap: 14,
        alignContent: "start",
      }}
    >
      <h2 style={{ margin: 0, fontSize: 20 }}>{PRO_SUBSCRIPTION.name}</h2>
      <div
        role="radiogroup"
        aria-label="Billing"
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          padding: 4,
          gap: 4,
          borderRadius: 999,
          border: "1px solid var(--color-border-strong)",
        }}
      >
        {Object.values(PRO_SUBSCRIPTION.billing).map((b) => {
          const active = b.id === billing;
          return (
            <button
              key={b.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setBilling(b.id)}
              style={{
                padding: "8px 10px",
                borderRadius: 999,
                border: "none",
                background: active ? "var(--color-primary-soft)" : "transparent",
                color: "var(--color-text)",
                fontWeight: 600,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              {b.label}
            </button>
          );
        })}
      </div>
      <div>
        <div style={{ fontSize: 28, fontWeight: 800 }}>
          {option.priceLabel}
          <span style={{ fontSize: 15, fontWeight: 500, color: "var(--color-text-secondary)" }}> {option.per}</span>
        </div>
        <div style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>
          {billing === "yearly"
            ? `RM ${saving.perMonth.toFixed(2).replace(/\.00$/, "")} a month, ${saving.percentOff}% less than monthly`
            : "Cancel any time"}
        </div>
      </div>
      <p style={{ margin: 0, fontSize: 14, color: "var(--color-text-secondary)" }}>{PRO_SUBSCRIPTION.summary}</p>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8, fontSize: 14 }}>
        <Row on>{formatLimit(pro.limits.properties, "properties")}</Row>
        <Row on>{formatLimit(pro.limits.documents, "documents")} in the document vault</Row>
        <RentRows limits={pro.limits} />
        {FEATURE_ROWS.map((id) => (
          <Row key={id} on={pro.features[id]}>
            {FEATURES[id].name}
          </Row>
        ))}
        <Row on>Cloud sync across devices (coming later)</Row>
        <Row on>Stop any time: everything saved stays, adding goes back to Free limits</Row>
      </ul>
      <button type="button" className="primary-button" disabled style={{ marginTop: 4 }}>
        Not on sale yet
      </button>
    </section>
  );
}

export default function Plans() {
  const { plan, isPreview, isEarlyAccess } = usePlan();

  const previewOptions = [
    { id: null, label: "Full access" },
    ...PLAN_ORDER.map((id) => ({ id, label: PLANS[id].name })),
  ];

  return (
    <div className="page-container">
      <PageHeader back={{ to: "/settings", label: "Settings" }} title="Plans">
        Start free with one property. To track more and unlock the report and export tools, pay once and keep it
        for life, or subscribe to Pro monthly or yearly.
      </PageHeader>

      <div
        role="status"
        style={{
          ...panel,
          marginTop: 20,
          border: "1px solid var(--color-primary)",
          background: "var(--color-primary-soft)",
          fontSize: 14,
          lineHeight: 1.6,
        }}
      >
        {isEarlyAccess && (
          <>
            <strong>You have full access during early access.</strong> Paid plans aren&apos;t on sale yet. As a thank-you,
            early-access users get {getPlan(LAUNCH_GIFT_PLAN).name} free when they launch. Your data is never hidden or
            deleted: on a smaller plan, properties over the limit become read-only until you upgrade or choose which ones
            to keep editing.
          </>
        )}
        {isPreview && (
          <>
            <strong>Previewing the {plan.name} plan in this tab.</strong> Your saved data isn&apos;t changed, and the
            preview ends when you close the app.{" "}
            <button
              type="button"
              onClick={() => setPlanPreview(null)}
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
              Stop preview
            </button>
          </>
        )}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(215px,1fr))",
          gap: 16,
          marginTop: 20,
        }}
      >
        {PLAN_ORDER.map((id) => {
          let current = null;
          if (isPreview && plan.id === id) current = "Previewing";
          if (isEarlyAccess && id === "pro") current = "Your access now";
          return <PlanCard key={id} plan={PLANS[id]} current={current} />;
        })}
        <SubscriptionCard />
      </div>

      <section style={{ ...panel, marginTop: 16 }}>
        <div className="card-label">EVERY PLAN INCLUDES</div>
        <ul style={{ listStyle: "none", margin: "12px 0 0", padding: 0, display: "grid", gap: 8, fontSize: 14 }}>
          {INCLUDED_IN_ALL.map((item) => (
            <Row key={item} on>
              {item}
            </Row>
          ))}
        </ul>
      </section>

      <section style={{ ...panel, marginTop: 16 }}>
        <div className="card-label">PREVIEW A PLAN</div>
        <p className="page-subtitle" style={{ margin: "8px 0 12px" }}>
          See how the app looks on each plan before they go on sale. This only changes what this tab shows; nothing
          saved is changed or hidden.
        </p>
        <div role="radiogroup" aria-label="Preview a plan" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {previewOptions.map((option) => {
            const active = option.id === null ? !isPreview : isPreview && plan.id === option.id;
            return (
              <button
                key={option.label}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setPlanPreview(option.id)}
                style={{
                  padding: "10px 14px",
                  borderRadius: 999,
                  border: `1px solid ${active ? "var(--color-primary)" : "var(--color-border-strong)"}`,
                  background: active ? "var(--color-primary-soft)" : "transparent",
                  color: "var(--color-text)",
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: "pointer",
                }}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
