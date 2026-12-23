import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import Icon from "../components/icons/Icon";
import MoneyInput from "../components/MoneyInput";
import PageHeader from "../components/layout/PageHeader";
import UpgradeNotice from "../components/plans/UpgradeNotice";
import usePlan from "../hooks/usePlan";
import { cheapestPlanAllowing, formatLimit } from "../data/plans";
import {
  activeProjects,
  deleteShortlistProject,
  getBuying,
  saveBuyingProfile,
  saveShortlistProject,
  startPropertyFromProject,
} from "../services/buyingStorage";
import {
  affordability,
  assumptionsFor,
  buildAiPrompt,
  compareProjects,
  CRITERIA,
  DEFAULT_ASSUMPTIONS,
  DEFAULT_PRIORITIES,
  prioritiesFor,
  projectFigures,
  PROPERTY_TYPES,
  PURPOSES,
} from "../utils/buying";
import { flowColor, rm, signed } from "../components/layout/money";

/*
 * Buying: for people who don't own yet, or are buying their next one.
 * What they're looking for, what they can afford, the projects they've
 * visited, and how those compare on the priorities they chose.
 *
 * Views: /buying, ?profile=1, ?add=1, ?edit=<id>, ?view=compare.
 */

const TONE = {
  off: { color: "var(--color-danger)", bg: "color-mix(in srgb, var(--color-danger) 10%, transparent)" },
  close: { color: "var(--color-warning)", bg: "var(--color-warning-soft)" },
  info: { color: "var(--color-text-secondary)", bg: "var(--color-surface-sunken)" },
  good: { color: "var(--color-success)", bg: "var(--color-success-soft)" },
};

const linkButton = {
  border: "none",
  background: "none",
  padding: 0,
  color: "var(--color-link)",
  fontWeight: 600,
  cursor: "pointer",
  font: "inherit",
  fontSize: 13,
};

const field = { display: "grid", gap: 6, fontSize: 13, color: "var(--color-text-secondary)" };

function Flag({ flag }) {
  const tone = TONE[flag.tone] || TONE.info;
  return (
    <span
      style={{
        display: "inline-block",
        fontSize: 12,
        lineHeight: 1.4,
        padding: "4px 9px",
        borderRadius: 8,
        color: tone.color,
        background: tone.bg,
      }}
    >
      {flag.text}
    </span>
  );
}

function Choice({ active, onClick, children }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      style={{
        padding: "9px 14px",
        borderRadius: 12,
        fontWeight: 600,
        cursor: "pointer",
        color: "inherit",
        font: "inherit",
        fontSize: 14,
        border: active ? "1px solid var(--color-primary)" : "1px solid var(--color-border-strong)",
        background: active ? "var(--color-primary-soft)" : "transparent",
      }}
    >
      {children}
    </button>
  );
}

/* ---------- What you're looking for ---------- */

function ProfileForm({ initial, onSave, onCancel }) {
  const [p, setP] = useState(() => ({
    purpose: "own",
    housingLoans: 0,
    firstHome: true,
    ...initial,
  }));
  const set = (patch) => setP((prev) => ({ ...prev, ...patch }));
  const priorities = p.priorities?.length ? p.priorities : DEFAULT_PRIORITIES[p.purpose] || [];

  function togglePriority(id) {
    const current = p.priorities?.length ? p.priorities : priorities;
    if (current.includes(id)) set({ priorities: current.filter((x) => x !== id) });
    else if (current.length < 3) set({ priorities: [...current, id] });
  }

  return (
    <section className="home-hero" style={{ display: "grid", gap: 20 }}>
      <div style={{ display: "grid", gap: 8 }}>
        <strong style={{ fontSize: 16 }}>What are you buying for?</strong>
        <div role="radiogroup" aria-label="Buying for" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {Object.values(PURPOSES).map((purpose) => (
            <Choice
              key={purpose.id}
              active={p.purpose === purpose.id}
              onClick={() => set({ purpose: purpose.id, priorities: p.priorities?.length ? p.priorities : undefined })}
            >
              {purpose.label}
            </Choice>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 14 }}>
        <MoneyInput label="Budget" value={p.budget ?? ""} onChange={(v) => set({ budget: v })} placeholder="e.g. 500,000" />
        <MoneyInput
          label="Net monthly income"
          value={p.netIncome ?? ""}
          onChange={(v) => set({ netIncome: v })}
          placeholder="e.g. 7,000"
          hint="Take-home pay after EPF, SOCSO and tax. Add a co-borrower's if buying together."
        />
        <MoneyInput
          label="Monthly debt repayments now"
          value={p.commitments ?? ""}
          onChange={(v) => set({ commitments: v })}
          placeholder="e.g. 800"
          hint="Car loan, PTPTN, personal loans, credit card minimums."
        />
        <MoneyInput
          label="Cash for down payment and costs"
          value={p.cash ?? ""}
          onChange={(v) => set({ cash: v })}
          placeholder="e.g. 60,000"
          hint="What you can put in at the start, including stamp duty and legal fees."
        />
        <label style={field}>
          Your age
          <input inputMode="numeric" value={p.age ?? ""} onChange={(e) => set({ age: e.target.value.replace(/[^0-9]/g, "") })} placeholder="e.g. 30" />
          <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>Loans usually end by 70, which can shorten the tenure.</span>
        </label>
        <label style={field}>
          Housing loans in your name now
          <select value={String(p.housingLoans ?? 0)} onChange={(e) => set({ housingLoans: Number(e.target.value) })}>
            <option value="0">None</option>
            <option value="1">One</option>
            <option value="2">Two or more</option>
          </select>
          <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>From a third housing loan, banks can lend at most 70%.</span>
        </label>
      </div>

      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 14, lineHeight: 1.5 }}>
        <input type="checkbox" checked={Boolean(p.firstHome)} onChange={(e) => set({ firstHome: e.target.checked })} style={{ marginTop: 3 }} />
        <span>
          This is my first home, and I&apos;m a Malaysian citizen
          <span style={{ display: "block", fontSize: 12, color: "var(--color-text-muted)" }}>
            Applies the first-home stamp duty exemption proposed in Budget 2027 (SPAs signed 2027–2030). Confirm with
            your lawyer.
          </span>
        </span>
      </label>

      <div style={{ display: "grid", gap: 8 }}>
        <strong style={{ fontSize: 16 }}>What matters most? Pick up to three, most important first</strong>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {Object.values(CRITERIA).map((c) => {
            const index = priorities.indexOf(c.id);
            return (
              <Choice key={c.id} active={index >= 0} onClick={() => togglePriority(c.id)}>
                {index >= 0 && <span style={{ color: "var(--color-primary)", marginRight: 6 }}>{index + 1}</span>}
                {c.label}
              </Choice>
            );
          })}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 14 }}>
        <label style={field}>
          Must-haves (optional)
          <input value={p.mustHaves ?? ""} onChange={(e) => set({ mustHaves: e.target.value })} placeholder="e.g. near MRT, 3 rooms, pet-friendly" />
        </label>
        <label style={field}>
          When are you planning to buy? (optional)
          <input value={p.timeline ?? ""} onChange={(e) => set({ timeline: e.target.value })} placeholder="e.g. within 6 months" />
        </label>
      </div>

      <details>
        <summary style={{ cursor: "pointer", fontSize: 14, fontWeight: 600, color: "var(--color-link)" }}>Assumptions</summary>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 14, marginTop: 12 }}>
          <label style={field}>
            Interest rate (%)
            <input inputMode="decimal" value={p.rate ?? ""} onChange={(e) => set({ rate: e.target.value.replace(/[^0-9.]/g, "") })} placeholder={String(DEFAULT_ASSUMPTIONS.rate)} />
          </label>
          <label style={field}>
            Share of income for repayments (%)
            <input inputMode="decimal" value={p.dsr ?? ""} onChange={(e) => set({ dsr: e.target.value.replace(/[^0-9.]/g, "") })} placeholder={String(DEFAULT_ASSUMPTIONS.dsr)} />
          </label>
          <label style={field}>
            Loan tenure (years)
            <input inputMode="numeric" value={p.tenureYears ?? ""} onChange={(e) => set({ tenureYears: e.target.value.replace(/[^0-9]/g, "") })} placeholder={String(DEFAULT_ASSUMPTIONS.tenureYears)} />
          </label>
        </div>
        <p style={{ fontSize: 12, color: "var(--color-text-muted)", margin: "10px 0 0", lineHeight: 1.5 }}>
          Banks set their own limit on how much of your income can go to debt repayments, commonly 60–70% depending on
          the bank and your income. Use a quote from your bank when you have one.
        </p>
      </details>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button type="button" className="primary-button" style={{ width: "auto" }} onClick={() => onSave(p)}>
          Save
        </button>
        {onCancel && (
          <button type="button" className="btn-secondary" style={{ padding: "10px 16px", borderRadius: 12, cursor: "pointer" }} onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </section>
  );
}

/* ---------- A project on the shortlist ---------- */

const EMPTY_PROJECT = {
  name: "",
  area: "",
  type: "",
  price: "",
  sizeSqft: "",
  tenure: "",
  leaseYearsLeft: "",
  maintenance: "",
  expectedRent: "",
  status: "completed",
  completionYear: "",
  developer: "",
  liked: "",
  visitedOn: "",
  notes: "",
};

function ProjectForm({ initial, profile, onSave, onCancel }) {
  const [p, setP] = useState(() => ({ ...EMPTY_PROJECT, ...initial }));
  const set = (patch) => setP((prev) => ({ ...prev, ...patch }));
  const figures = projectFigures(p, profile);
  const ready = p.name.trim() && Number(p.price) > 0;

  return (
    <section className="home-hero" style={{ display: "grid", gap: 18 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 14 }}>
        <label style={field}>
          <span>
            Project name <span style={{ color: "var(--color-danger)" }}>*</span>
          </span>
          <input value={p.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Residensi Harmoni" />
        </label>
        <label style={field}>
          Area
          <input value={p.area} onChange={(e) => set({ area: e.target.value })} placeholder="e.g. Cheras, Kuala Lumpur" />
        </label>
        <MoneyInput label="Price" required value={p.price} onChange={(v) => set({ price: v })} placeholder="e.g. 480,000" />
        <MoneyInput label="Size (sq ft)" prefix="" value={p.sizeSqft} onChange={(v) => set({ sizeSqft: v })} placeholder="e.g. 950" />
        <label style={field}>
          Type
          <select value={p.type} onChange={(e) => set({ type: e.target.value })}>
            <option value="">Choose…</option>
            {PROPERTY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label style={field}>
          Tenure
          <select value={p.tenure} onChange={(e) => set({ tenure: e.target.value })}>
            <option value="">Not sure yet</option>
            <option value="freehold">Freehold</option>
            <option value="leasehold">Leasehold</option>
          </select>
        </label>
        {p.tenure === "leasehold" && (
          <label style={field}>
            Years left on the lease
            <input inputMode="numeric" value={p.leaseYearsLeft} onChange={(e) => set({ leaseYearsLeft: e.target.value.replace(/[^0-9]/g, "") })} placeholder="e.g. 93" />
          </label>
        )}
        <MoneyInput
          label="Maintenance fee a month"
          value={p.maintenance}
          onChange={(v) => set({ maintenance: v })}
          placeholder="e.g. 320"
          hint="Including the sinking fund."
        />
        <MoneyInput
          label="Expected rent a month"
          value={p.expectedRent}
          onChange={(v) => set({ expectedRent: v })}
          placeholder="e.g. 2,000"
          hint="From similar units listed for rent in the project (iProperty, PropertyGuru, Mudah)."
        />
        <label style={field}>
          Status
          <select value={p.status} onChange={(e) => set({ status: e.target.value })}>
            <option value="completed">Completed</option>
            <option value="construction">Under construction</option>
          </select>
        </label>
        {p.status === "construction" && (
          <label style={field}>
            Expected completion year
            <input inputMode="numeric" value={p.completionYear} onChange={(e) => set({ completionYear: e.target.value.replace(/[^0-9]/g, "").slice(0, 4) })} placeholder="e.g. 2028" />
          </label>
        )}
        <label style={field}>
          Developer
          <input value={p.developer} onChange={(e) => set({ developer: e.target.value })} placeholder="Optional" />
        </label>
        <label style={field}>
          Visited on
          <input type="date" value={p.visitedOn} onChange={(e) => set({ visitedOn: e.target.value })} />
        </label>
      </div>

      <div style={{ display: "grid", gap: 8 }}>
        <span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>How much did you like it? Location, layout, feel</span>
        <div role="radiogroup" aria-label="Your rating" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Choice key={n} active={Number(p.liked) === n} onClick={() => set({ liked: Number(p.liked) === n ? "" : n })}>
              {n}
            </Choice>
          ))}
        </div>
      </div>

      <label style={field}>
        Notes
        <textarea
          rows={3}
          value={p.notes}
          onChange={(e) => set({ notes: e.target.value })}
          placeholder="What you saw: facing, noise, facilities, traffic, how the agent described rental demand…"
          style={{ resize: "vertical", font: "inherit" }}
        />
      </label>

      {figures.price > 0 && (
        <div
          aria-live="polite"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))",
            gap: 12,
            padding: 14,
            borderRadius: 12,
            background: "var(--color-surface-sunken)",
            border: "1px solid var(--color-border)",
          }}
        >
          <Stat label="Instalment" value={`${rm(figures.instalment)}/mo`} />
          <Stat label="Cash up front" value={rm(figures.upfront.total)} />
          <Stat label="Monthly cost to own" value={`${rm(figures.monthlyOwn)}/mo`} />
          {figures.cashflow !== null && <Stat label="If rented" value={`${signed(figures.cashflow)}/mo`} color={flowColor(figures.cashflow)} />}
        </div>
      )}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button type="button" className="primary-button" style={{ width: "auto" }} disabled={!ready} onClick={() => onSave(p)}>
          Save project
        </button>
        <button type="button" className="btn-secondary" style={{ padding: "10px 16px", borderRadius: 12, cursor: "pointer" }} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </section>
  );
}

function Stat({ label, value, color }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>{label}</div>
      <div className="num" style={{ fontSize: 15, fontWeight: 750, marginTop: 2, color: color || "inherit", overflowWrap: "anywhere" }}>
        {value}
      </div>
    </div>
  );
}

/* ---------- What you can afford ---------- */

function AffordPanel({ profile }) {
  const a = affordability(profile);
  const hasIncome = a.maxInstalment !== null;
  return (
    <section className="home-hero" aria-label="What you can afford">
      <div style={{ fontSize: 14, color: "var(--color-text-secondary)" }}>
        {a.maxPrice !== null ? "You can likely afford up to" : "What you can afford"}
      </div>
      {a.maxPrice !== null ? (
        <div className="hero-figure">
          <span className="hero-currency">RM</span>
          {Math.round(a.maxPrice).toLocaleString("en-MY")}
        </div>
      ) : (
        <p style={{ margin: "8px 0 0", lineHeight: 1.55 }}>
          Add your income and the cash you have to see a price range.{" "}
          <Link to="/buying?profile=1" style={{ color: "var(--color-link)", fontWeight: 600 }}>
            Add them
          </Link>
        </p>
      )}
      {a.limitedBy && (
        <div style={{ fontSize: 13, color: "var(--color-text-secondary)", marginTop: 6 }}>
          {a.limitedBy === "cash"
            ? `Set by your cash. Your income could support about ${rm(a.priceByIncome)}.`
            : `Set by your income. Your cash could cover about ${rm(a.priceByCash)}.`}
        </div>
      )}

      <div className="hero-stats">
        <div>
          <div className="label">Instalment room</div>
          <div className="value">{hasIncome ? `${rm(a.maxInstalment)}/mo` : "—"}</div>
        </div>
        <div>
          <div className="label">Largest loan</div>
          <div className="value">{a.maxLoan !== null ? rm(a.maxLoan) : "—"}</div>
        </div>
        <div>
          <div className="label">Loan margin</div>
          <div className="value">{Math.round(a.margin * 100)}%</div>
        </div>
      </div>
      <div style={{ marginTop: 12, fontSize: 12, color: "var(--color-text-muted)", lineHeight: 1.5 }}>
        At {a.rate}% over {a.tenureYears} years, with {a.dsr}% of income for all debt repayments
        {a.thirdLoan ? "; a third housing loan is capped at 70%" : ""}. An estimate, not a bank&apos;s answer.{" "}
        <Link to="/buying?profile=1" style={{ color: "var(--color-link)" }}>
          Change
        </Link>
      </div>
    </section>
  );
}

/* ---------- Shortlist ---------- */

function ShortlistItem({ row, rank, showScore, onEdit, onRemove, onBought, profile }) {
  const { project: p, figures: f, flags, score } = row;
  const purpose = profile.purpose || "own";
  return (
    <li className="card" style={{ listStyle: "none", padding: 18, display: "grid", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
        <div style={{ minWidth: 0 }}>
          <strong style={{ fontSize: 17 }}>{p.name}</strong>
          <div style={{ fontSize: 13, color: "var(--color-text-secondary)", marginTop: 2 }}>
            {[p.area, p.type, f.size ? `${f.size.toLocaleString("en-MY")} sq ft` : null].filter(Boolean).join(" · ") || "Add the area and size"}
          </div>
        </div>
        {showScore && (
          <span
            title="How well it fits your priorities, against the rest of your shortlist"
            className="num"
            style={{
              flexShrink: 0,
              fontSize: 13,
              fontWeight: 750,
              padding: "5px 10px",
              borderRadius: 999,
              color: rank === 0 && !row.blocked ? "var(--color-success)" : "var(--color-text-secondary)",
              background: rank === 0 && !row.blocked ? "var(--color-success-soft)" : "var(--color-surface-sunken)",
            }}
          >
            {rank === 0 && !row.blocked ? "Best fit · " : ""}
            {score}/100
          </span>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(110px,1fr))", gap: 12 }}>
        <Stat label="Price" value={rm(f.price)} />
        <Stat label="Monthly to own" value={`${rm(f.monthlyOwn)}`} />
        <Stat label="Cash up front" value={rm(f.upfront.total)} />
        {purpose !== "own" || f.cashflow !== null ? (
          <Stat
            label="If rented"
            value={f.cashflow === null ? "—" : `${signed(f.cashflow)}`}
            color={f.cashflow === null ? undefined : flowColor(f.cashflow)}
          />
        ) : (
          <Stat label="Price per sq ft" value={f.psf ? `RM ${Math.round(f.psf)}` : "—"} />
        )}
      </div>

      {flags.length > 0 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {flags.map((flag) => (
            <Flag key={flag.text} flag={flag} />
          ))}
        </div>
      )}

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
        <button type="button" style={linkButton} onClick={onEdit}>
          Edit
        </button>
        <button type="button" style={{ ...linkButton, color: "var(--color-text-secondary)" }} onClick={onRemove}>
          Remove
        </button>
        <button type="button" style={{ ...linkButton, marginLeft: "auto" }} onClick={onBought}>
          I bought this one
        </button>
      </div>
    </li>
  );
}

/* ---------- Compare ---------- */

function CompareTable({ comparison, profile }) {
  const { rows, best, priorities } = comparison;
  const cell = { padding: "10px 12px", borderBottom: "1px solid var(--color-border)", textAlign: "right", whiteSpace: "nowrap" };
  const head = { ...cell, textAlign: "left", color: "var(--color-text-secondary)", fontWeight: 500, position: "sticky", left: 0, background: "var(--color-bg)" };
  const isBest = (id, projectId) => rows.length > 1 && (best[id] || []).includes(projectId);
  const value = (id, f) => {
    switch (id) {
      case "price":
        return rm(f.price);
      case "monthly":
        return `${rm(f.monthlyOwn)}/mo`;
      case "upfront":
        return rm(f.upfront.total);
      case "cashflow":
        return f.cashflow === null ? "—" : `${signed(f.cashflow)}/mo`;
      case "yield":
        return f.grossYield === null ? "—" : `${f.grossYield.toFixed(2)}%`;
      case "size":
        return f.size ? `${f.size.toLocaleString("en-MY")} sq ft` : "—";
      case "psf":
        return f.psf ? `RM ${Math.round(f.psf)}` : "—";
      case "liked":
        return f.liked ? `${f.liked}/5` : "—";
      case "tenure":
        return f.tenureScore === null ? "—" : f.tenureScore === 1 ? "Freehold" : "Leasehold";
      default:
        return "—";
    }
  };
  const order = [...priorities, ...Object.keys(CRITERIA).filter((id) => !priorities.includes(id))];
  const afford = affordability(profile);

  return (
    <div style={{ overflowX: "auto", border: "1px solid var(--color-border-strong)", borderRadius: 16 }}>
      <table className="num" style={{ borderCollapse: "collapse", width: "100%", fontSize: 14 }}>
        <thead>
          <tr>
            <th style={{ ...head, fontWeight: 700 }} />
            {rows.map((r, i) => (
              <th key={r.project.id} style={{ ...cell, textAlign: "right", fontWeight: 750, color: "var(--color-text)" }}>
                {r.project.name}
                {i === 0 && !r.blocked && rows.length > 1 && (
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--color-success)" }}>Best fit</div>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={head}>Fit on your priorities</td>
            {rows.map((r) => (
              <td key={r.project.id} style={{ ...cell, fontWeight: 750 }}>
                {r.score}/100
              </td>
            ))}
          </tr>
          {order.map((id) => (
            <tr key={id}>
              <td style={head}>
                {priorities.includes(id) && (
                  <span style={{ color: "var(--color-primary)", fontWeight: 700, marginRight: 6 }}>{priorities.indexOf(id) + 1}</span>
                )}
                {CRITERIA[id].short}
              </td>
              {rows.map((r) => (
                <td
                  key={r.project.id}
                  style={{
                    ...cell,
                    fontWeight: isBest(id, r.project.id) ? 750 : 400,
                    background: isBest(id, r.project.id) ? "var(--color-primary-soft)" : undefined,
                    color: id === "cashflow" && r.figures.cashflow !== null ? flowColor(r.figures.cashflow) : "inherit",
                  }}
                >
                  {value(id, r.figures)}
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <td style={head}>Instalment</td>
            {rows.map((r) => (
              <td key={r.project.id} style={cell}>
                {rm(r.figures.instalment)}/mo
              </td>
            ))}
          </tr>
          {afford.income > 0 && (
            <tr>
              <td style={head}>Repayments ÷ income</td>
              {rows.map((r) => (
                <td
                  key={r.project.id}
                  style={{ ...cell, color: r.figures.dsrAfter > afford.dsr ? "var(--color-danger)" : "inherit" }}
                >
                  {Math.round(r.figures.dsrAfter)}%
                </td>
              ))}
            </tr>
          )}
          <tr>
            <td style={head}>Maintenance</td>
            {rows.map((r) => (
              <td key={r.project.id} style={cell}>
                {r.figures.maintenance ? `${rm(r.figures.maintenance)}/mo` : "—"}
                {r.figures.maintenancePsf ? (
                  <div style={{ fontSize: 11, color: "var(--color-text-muted)" }}>RM {r.figures.maintenancePsf.toFixed(2)} psf</div>
                ) : null}
              </td>
            ))}
          </tr>
          <tr>
            <td style={head}>Stamp duty saved</td>
            {rows.map((r) => (
              <td key={r.project.id} style={cell}>
                {r.figures.upfront.exempted ? rm(r.figures.upfront.exempted) : "—"}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function AiPrompt({ projects, profile }) {
  const [copied, setCopied] = useState("");
  const [show, setShow] = useState(false);
  const text = useMemo(() => buildAiPrompt(projects, profile), [projects, profile]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied("Copied. Paste it into Claude or another assistant.");
    } catch {
      setShow(true);
      setCopied("Couldn't copy automatically: select the text below and copy it.");
    }
  }

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "var(--color-text-secondary)" }}>
        The figures above can&apos;t judge location, the developer&apos;s track record or rental demand. This builds a
        detailed prompt from your shortlist so an AI assistant can weigh those with you.
      </p>
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <button type="button" className="btn-secondary" style={{ padding: "10px 16px", borderRadius: 12, fontWeight: 600, cursor: "pointer" }} onClick={copy}>
          <Icon name="sparkle" size="1.1em" className="icon-text" />
          Copy prompt
        </button>
        <button type="button" style={linkButton} onClick={() => setShow(!show)}>
          {show ? "Hide" : "Show"} prompt
        </button>
      </div>
      {copied && (
        <span role="status" style={{ fontSize: 13, color: "var(--color-success)" }}>
          {copied}
        </span>
      )}
      {show && (
        <textarea
          readOnly
          value={text}
          rows={12}
          onFocus={(e) => e.target.select()}
          style={{ width: "100%", font: "inherit", fontSize: 12.5, lineHeight: 1.5, resize: "vertical" }}
        />
      )}
    </div>
  );
}

const CHECKS = [
  ["Loan approval", "Get approval in principle from two or three banks before paying the booking fee."],
  ["Title and tenure", "Ask your lawyer to check the title: freehold or leasehold, years left, and any restriction on sale."],
  ["Maintenance and sinking fund", "Ask the management office for the current charges and whether an increase is planned."],
  ["Rental demand", "Count how many units are listed for rent in the project, and for how long."],
  ["Under construction", "Check the developer's record of finishing on time, and the progress-billing schedule."],
  ["Defects and condition", "For a completed unit, inspect it in daylight and note anything to fix before signing."],
];

/* ---------- Page ---------- */

export default function Buying() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState(() => getBuying());
  const [notice, setNotice] = useState("");
  const { plan, limit } = usePlan();

  const { profile, projects } = data;
  const active = activeProjects(projects);
  const bought = projects.filter((p) => p.boughtAt);
  const comparison = compareProjects(active, profile);
  const max = limit("shortlist");
  const atLimit = active.length >= max;

  const editingProfile = searchParams.get("profile") === "1" || !profile.purpose;
  const adding = searchParams.get("add") === "1";
  const editId = searchParams.get("edit");
  const editing = editId ? projects.find((p) => p.id === editId) : null;
  const comparing = searchParams.get("view") === "compare";

  function refresh(next = {}) {
    setData(getBuying());
    setSearchParams(next);
    window.scrollTo(0, 0);
  }

  function remove(project) {
    if (!window.confirm(`Remove ${project.name} from your shortlist?`)) return;
    deleteShortlistProject(project.id);
    refresh();
  }

  function bought1(row) {
    const ok = startPropertyFromProject(row.project, row.figures, assumptionsFor(profile));
    if (!ok) {
      if (!window.confirm("You have another property half-entered in Add property. Replace it with this one?")) return;
      startPropertyFromProject(row.project, row.figures, assumptionsFor(profile), true);
    }
    navigate("/add");
  }

  /* Profile form: first visit, or "Change". */
  if (editingProfile) {
    return (
      <div className="page-container home">
        <PageHeader back={{ to: profile.purpose ? "/buying" : "/calculator", label: profile.purpose ? "Buying" : "Tools" }} title={profile.purpose ? "What you're looking for" : "Buying a property"}>
          {profile.purpose
            ? "Change anything; every figure on your shortlist updates."
            : "Start with what you're looking for. Aequitas works out what you can afford, then keeps every project you visit in one place to compare."}
        </PageHeader>
        <ProfileForm
          initial={profile}
          onSave={(p) => {
            saveBuyingProfile(p);
            refresh();
          }}
          onCancel={profile.purpose ? () => refresh() : null}
        />
      </div>
    );
  }

  /* Add or edit a project. */
  if (adding || editing) {
    if (adding && atLimit) {
      return (
        <div className="page-container home">
          <PageHeader back={{ to: "/buying", label: "Buying" }} title="Add a project" />
          <UpgradeNotice
            title={`The ${plan.name} plan keeps ${formatLimit(max, "shortlist").toLowerCase()} on the shortlist`}
            planName={cheapestPlanAllowing("shortlist", active.length + 1).name}
          >
            Remove one you&apos;ve ruled out, or compare more on a bigger plan.
          </UpgradeNotice>
        </div>
      );
    }
    return (
      <div className="page-container home">
        <PageHeader back={{ to: "/buying", label: "Buying" }} title={editing ? `Edit ${editing.name}` : "Add a project you've visited"}>
          Only the name and price are needed. Every figure you add makes the comparison sharper.
        </PageHeader>
        <ProjectForm
          initial={editing || {}}
          profile={profile}
          onSave={(p) => {
            saveShortlistProject(editing ? { ...editing, ...p } : p);
            setNotice(editing ? `${p.name} updated.` : `${p.name} added to your shortlist.`);
            refresh();
          }}
          onCancel={() => refresh()}
        />
      </div>
    );
  }

  /* Side-by-side comparison. */
  if (comparing) {
    return (
      <div className="page-container home">
        <PageHeader back={{ to: "/buying", label: "Buying" }} title="Compare your shortlist">
          Ranked on your priorities: {comparison.priorities.map((id) => CRITERIA[id].label.toLowerCase()).join(", ")}. The shaded cell
          is the best on each row. Projects you can&apos;t currently afford go last.
        </PageHeader>
        {active.length < 2 ? (
          <p className="page-subtitle">Add at least two projects to compare them.</p>
        ) : (
          <>
            <CompareTable comparison={comparison} profile={profile} />
            <Verdict comparison={comparison} />
          </>
        )}
      </div>
    );
  }

  /* Overview. */
  const purpose = PURPOSES[profile.purpose];
  return (
    <div className="page-container home">
      <PageHeader
        back={{ to: "/calculator", label: "Tools" }}
        title="Buying a property"
        aside={
          <Link to="/buying?add=1" className="primary-button" style={{ width: "auto", padding: "10px 16px", textDecoration: "none" }}>
            + Add project
          </Link>
        }
      >
        {purpose.label}
        {Number(profile.budget) > 0 && ` · budget ${rm(profile.budget)}`} ·{" "}
        <Link to="/buying?profile=1" style={{ color: "var(--color-link)", fontWeight: 600, textDecoration: "none" }}>
          Change
        </Link>
      </PageHeader>

      {notice && (
        <div role="status" style={{ fontSize: 14, color: "var(--color-success)", fontWeight: 600 }}>
          ✓ {notice}
        </div>
      )}

      <div className="home-columns">
        <div>
          <AffordPanel profile={profile} />

          <section className="home-section" aria-labelledby="buying-shortlist">
            <h2 id="buying-shortlist">
              Shortlist
              <span className="count">
                {active.length}
                {Number.isFinite(max) ? ` of ${max}` : ""}
              </span>
            </h2>
            {active.length === 0 ? (
              <Link to="/buying?add=1" className="next-up" style={{ background: "var(--color-surface)", borderColor: "var(--color-border-strong)" }}>
                <span className="icon" aria-hidden="true">
                  <Icon name="building" size={20} />
                </span>
                <span style={{ display: "grid", gap: 2 }}>
                  <strong style={{ fontSize: 15 }}>Add the first project you&apos;ve visited</strong>
                  <span style={{ fontSize: 13, color: "var(--color-text-secondary)", lineHeight: 1.45 }}>
                    Price, size, maintenance and expected rent. Aequitas works out the instalment, the cash you&apos;d need
                    and the cashflow if rented.
                  </span>
                </span>
                <span aria-hidden="true" style={{ color: "var(--color-text-muted)", fontSize: 20 }}>
                  ›
                </span>
              </Link>
            ) : (
              <ul style={{ margin: 0, padding: 0, display: "grid", gap: 12 }}>
                {comparison.rows.map((row, i) => (
                  <ShortlistItem
                    key={row.project.id}
                    row={row}
                    rank={i}
                    showScore={active.length > 1}
                    profile={profile}
                    onEdit={() => setSearchParams({ edit: row.project.id })}
                    onRemove={() => remove(row.project)}
                    onBought={() => bought1(row)}
                  />
                ))}
              </ul>
            )}
            {atLimit && active.length > 0 && (
              <UpgradeNotice
                style={{ marginTop: 12 }}
                title={`The ${plan.name} plan keeps ${formatLimit(max, "shortlist").toLowerCase()} on the shortlist`}
                planName={cheapestPlanAllowing("shortlist", active.length + 1).name}
              >
                Remove one you&apos;ve ruled out to add another.
              </UpgradeNotice>
            )}
          </section>
        </div>

        <div>
          <section className="home-section" aria-labelledby="buying-compare">
            <h2 id="buying-compare">Compare</h2>
            {active.length >= 2 ? (
              <>
                <Verdict comparison={comparison} compact />
                <Link to="/buying?view=compare" className="primary-button" style={{ width: "auto", display: "inline-block", marginTop: 12, textDecoration: "none" }}>
                  See them side by side
                </Link>
              </>
            ) : (
              <p className="page-subtitle" style={{ margin: 0 }}>
                Add two or more projects to rank them on what matters to you:{" "}
                {prioritiesFor(profile)
                  .map((id) => CRITERIA[id].label.toLowerCase())
                  .join(", ")}
                .
              </p>
            )}
          </section>

          {active.length > 0 && (
            <section className="home-section" aria-labelledby="buying-ai">
              <h2 id="buying-ai">Get a second opinion</h2>
              <AiPrompt projects={active} profile={profile} />
            </section>
          )}

          <section className="home-section" aria-labelledby="buying-checks">
            <h2 id="buying-checks">Before you sign</h2>
            <ul className="home-rows">
              {CHECKS.map(([title, text]) => (
                <li key={title}>
                  <div className="row-static" style={{ alignItems: "start" }}>
                    <span style={{ minWidth: 0 }}>
                      <span className="row-title" style={{ display: "block", fontSize: 14 }}>
                        {title}
                      </span>
                      <span className="row-sub" style={{ display: "block" }}>
                        {text}
                      </span>
                    </span>
                    <span />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {bought.length > 0 && (
            <section className="home-section" aria-labelledby="buying-bought">
              <h2 id="buying-bought">Bought</h2>
              <ul className="home-rows">
                {bought.map((p) => (
                  <li key={p.id}>
                    <div className="row-static">
                      <span className="row-title" style={{ fontSize: 14 }}>
                        {p.name}
                      </span>
                      <button type="button" style={{ ...linkButton, color: "var(--color-text-secondary)" }} onClick={() => remove(p)}>
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

/* A plain summary of the ranking: which fits best, and the trade-off against the next. */
function Verdict({ comparison, compact = false }) {
  const { rows, priorities } = comparison;
  const affordable = rows.filter((r) => !r.blocked);
  if (!affordable.length) {
    return (
      <p style={{ margin: compact ? 0 : "16px 0 0", fontSize: 14, lineHeight: 1.6 }}>
        None of your shortlist fits your budget, cash and income as entered. Check the warnings on each project, or adjust
        what you&apos;re looking for.
      </p>
    );
  }
  const [top, next] = affordable;
  const leads = priorities.filter((id) => top.parts[id] >= (next?.parts[id] ?? 0) && top.parts[id] > 0);
  const lags = next ? priorities.filter((id) => next.parts[id] > top.parts[id]) : [];
  return (
    <div style={{ margin: compact ? 0 : "16px 0 0", fontSize: 14, lineHeight: 1.6, display: "grid", gap: 6 }}>
      <span>
        <strong>{top.project.name}</strong> fits your priorities best
        {leads.length ? ` on ${leads.map((id) => CRITERIA[id].short.toLowerCase()).join(" and ")}` : ""}.
      </span>
      {next && lags.length > 0 && (
        <span style={{ color: "var(--color-text-secondary)" }}>
          {next.project.name} does better on {lags.map((id) => CRITERIA[id].short.toLowerCase()).join(" and ")}.
        </span>
      )}
      {!compact && (
        <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
          A ranking of your own figures and priorities, not advice to buy. The decision is yours.
        </span>
      )}
    </div>
  );
}
