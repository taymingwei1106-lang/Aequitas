import { useState } from "react";

import MoneyInput from "../MoneyInput";
import UpgradeNotice from "../plans/UpgradeNotice";
import usePlan from "../../hooks/usePlan";
import { cheapestPlanAllowing, formatLimit } from "../../data/plans";
import { updateProperty } from "../../services/storage";
import {
  analyseRent,
  FURNISHING,
  furnishingLabel,
  getRentListings,
  getUnit,
  parseListingText,
} from "../../utils/rentCheck";
import Icon from "../../components/icons/Icon";

/*
 * Rent check: how this unit's rent compares with similar units listed for
 * rent in the same project. On every plan; the number of listings compared
 * depends on the plan.
 */

const smallButton = {
  padding: "8px 12px",
  borderRadius: 10,
  fontWeight: 600,
  fontSize: 13,
  cursor: "pointer",
};

const linkButton = {
  background: "none",
  border: "none",
  padding: 0,
  color: "var(--color-link)",
  fontWeight: 600,
  fontSize: 13,
  cursor: "pointer",
};

const rm = (value, digits = 0) =>
  `RM ${Number(value).toLocaleString("en-MY", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

function Field({ label, children, hint }) {
  return (
    <label style={{ display: "grid", gap: 6 }}>
      <span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>{label}</span>
      {children}
      {hint && <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>{hint}</span>}
    </label>
  );
}

const newListingId = () => `rl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

const EMPTY_LISTING = { rent: "", sqft: "", bedrooms: "", furnishing: "", source: "" };

function ListingForm({ onSave, onCancel }) {
  const [paste, setPaste] = useState("");
  const [form, setForm] = useState(EMPTY_LISTING);
  const [found, setFound] = useState("");
  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  function readPaste() {
    const parsed = parseListingText(paste);
    const filled = Object.entries(parsed).filter(([, v]) => v !== "");
    setForm((prev) => ({ ...prev, ...Object.fromEntries(filled) }));
    setFound(
      filled.length
        ? "Filled in what was found. Check each figure against the listing."
        : "Nothing recognisable was found. Type the figures in below."
    );
  }

  const ready = Number(form.rent) > 0 && Number(form.sqft) > 0;

  return (
    <div
      style={{
        display: "grid",
        gap: 12,
        marginTop: 14,
        padding: 14,
        borderRadius: 12,
        border: "1px solid var(--color-border-strong)",
        background: "var(--color-surface-sunken)",
      }}
    >
      <strong>Add a listing</strong>
      <Field label="Paste the listing (optional)" hint="Copy the text of a rental listing for a unit in this project.">
        <textarea
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          rows={3}
          placeholder="e.g. RM 2,300 · 850 sq ft · 2 bedrooms · Fully furnished"
          style={{ resize: "vertical" }}
        />
      </Field>
      {paste.trim() && (
        <button type="button" style={{ ...linkButton, justifySelf: "start" }} onClick={readPaste}>
          Fill in from the pasted text
        </button>
      )}
      {found && <span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>{found}</span>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12 }}>
        <MoneyInput label="Monthly rent *" value={form.rent} onChange={set("rent")} placeholder="e.g. 2,300" />
        <MoneyInput label="Size *" prefix="sqft" value={form.sqft} onChange={set("sqft")} placeholder="e.g. 850" />
        <Field label="Bedrooms">
          <input
            inputMode="numeric"
            value={form.bedrooms}
            onChange={(e) => set("bedrooms")(e.target.value.replace(/[^0-9]/g, ""))}
          />
        </Field>
        <Field label="Furnishing">
          <select value={form.furnishing} onChange={(e) => set("furnishing")(e.target.value)}>
            <option value="">Not stated</option>
            {FURNISHING.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Link or where you saw it">
        <input value={form.source} onChange={(e) => set("source")(e.target.value)} placeholder="e.g. iProperty link" />
      </Field>
      <div style={{ display: "flex", gap: 8 }}>
        <button
          type="button"
          className="primary-button"
          style={{ ...smallButton, width: "auto" }}
          disabled={!ready}
          onClick={() => onSave(form)}
        >
          Save listing
        </button>
        <button type="button" className="btn-secondary" style={smallButton} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

const TONE_COLOR = {
  good: "var(--color-success)",
  warning: "var(--color-warning)",
  info: "var(--color-primary)",
  note: "var(--color-border-strong)",
};

const POSITION_TEXT = {
  below: "Below similar listings",
  inline: "In line with similar listings",
  above: "Above similar listings",
};

export default function RentCheckCard({ property, onSaved }) {
  const { plan, limit } = usePlan();
  const [adding, setAdding] = useState(false);

  const unit = getUnit(property);
  const listings = getRentListings(property);
  const result = analyseRent(property);
  const max = limit("rentListings");
  const atLimit = listings.length >= max;

  function save(patch) {
    updateProperty(property.id, patch);
    onSaved?.();
  }

  function addListing(form) {
    const listing = {
      id: newListingId(),
      rent: Number(form.rent),
      sqft: Number(form.sqft),
      bedrooms: form.bedrooms,
      furnishing: form.furnishing,
      source: form.source.trim(),
      addedAt: new Date().toISOString(),
    };
    save({ rentListings: [...listings, listing] });
    setAdding(false);
  }

  function removeListing(listingId) {
    save({ rentListings: listings.filter((l) => l.id !== listingId) });
  }

  const project = property.projectName || "this project";

  return (
    <div id="rent-check" className="card" style={{ marginTop: 24, scrollMarginTop: 24 }}>
      <div className="card-label">RENT CHECK</div>
      <h3 style={{ margin: "6px 0 0" }}><Icon name="tag" size="1.15em" className="icon-text" />How does your rent compare?</h3>
      <p className="page-subtitle" style={{ margin: "8px 0 0" }}>
        Add rental listings for units in {project} from iProperty, PropertyGuru or Mudah, and see where your rent sits.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12, marginTop: 16 }}>
        <MoneyInput
          label="Your unit's size"
          prefix="sqft"
          value={property.unitSqft ?? ""}
          onChange={(value) => save({ unitSqft: value })}
          placeholder="e.g. 850"
        />
        <Field label="Bedrooms">
          <input
            inputMode="numeric"
            value={property.unitBedrooms ?? ""}
            onChange={(e) => save({ unitBedrooms: e.target.value.replace(/[^0-9]/g, "") })}
          />
        </Field>
        <Field label="Furnishing">
          <select value={unit.furnishing} onChange={(e) => save({ unitFurnishing: e.target.value })}>
            <option value="">Choose</option>
            {FURNISHING.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <p style={{ margin: "12px 0 0", fontSize: 14, color: "var(--color-text-secondary)" }}>
        {result.rent.amount > 0 ? (
          <>
            Your rent: <strong style={{ color: "var(--color-text)" }}>{rm(result.rent.amount)}</strong> a month
            {result.rent.source === "tenant" ? " (current tenancy)" : ""}
            {unit.sqft > 0 && <> · {rm(result.rent.amount / unit.sqft, 2)} per sq ft</>}
          </>
        ) : (
          "Add the monthly rent in Edit, or record a tenant, to compare it."
        )}
      </p>

      {result.status === "ready" && (
        <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
          <div
            style={{
              padding: 14,
              borderRadius: 12,
              border: "1px solid var(--color-border-strong)",
              background: "var(--color-surface-sunken)",
              display: "grid",
              gap: 6,
            }}
          >
            {result.yours ? (
              <strong style={{ fontSize: 17 }}>
                {POSITION_TEXT[result.yours.position]}
                <span style={{ fontWeight: 500, color: "var(--color-text-secondary)", fontSize: 14 }}>
                  {" "}
                  ({result.yours.diffPct > 0 ? "+" : ""}
                  {Math.round(result.yours.diffPct)}% against the middle listing)
                </span>
              </strong>
            ) : (
              <strong style={{ fontSize: 15 }}>
                {unit.sqft > 0 ? "Add your rent to see where it sits." : "Add your unit's size to compare."}
              </strong>
            )}
            <span style={{ fontSize: 14, color: "var(--color-text-secondary)" }}>
              {result.basis.count} {result.basis.matched ? furnishingLabel(unit.furnishing).toLowerCase() : ""} listing
              {result.basis.count === 1 ? "" : "s"}: {rm(result.range.low, 2)} to {rm(result.range.high, 2)} per sq ft
              (middle {rm(result.range.median, 2)}).
              {unit.sqft > 0 && (
                <>
                  {" "}
                  For your {unit.sqft.toLocaleString("en-MY")} sq ft, that is {rm(result.range.rentLow)} to{" "}
                  {rm(result.range.rentHigh)} a month.
                </>
              )}
            </span>
          </div>

          {result.suggestions.map((s) => (
            <div
              key={s.title}
              style={{ padding: "10px 14px", borderLeft: `3px solid ${TONE_COLOR[s.tone]}`, display: "grid", gap: 4 }}
            >
              <strong style={{ fontSize: 14 }}>{s.title}</strong>
              <span style={{ fontSize: 13, lineHeight: 1.55, color: "var(--color-text-secondary)" }}>{s.text}</span>
            </div>
          ))}

          {result.showQuote && (
            <div style={{ maxWidth: 260 }}>
              <MoneyInput
                label="Your quote to furnish (optional)"
                value={property.furnishingQuote ?? ""}
                onChange={(value) => save({ furnishingQuote: value })}
                placeholder="e.g. 15,000"
                hint="From a contractor or your own shopping list."
              />
            </div>
          )}
        </div>
      )}

      <div style={{ marginTop: 18, display: "grid", gap: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <strong style={{ fontSize: 14 }}>
            Listings compared ({listings.length}
            {Number.isFinite(max) ? ` of ${max}` : ""})
          </strong>
          {!adding && !atLimit && (
            <button
              type="button"
              className="primary-button"
              style={{ ...smallButton, width: "auto" }}
              onClick={() => setAdding(true)}
            >
              Add a listing
            </button>
          )}
        </div>

        {listings.length === 0 && !adding && (
          <p style={{ margin: 0, fontSize: 13, color: "var(--color-text-muted)" }}>
            No listings yet. Search &ldquo;{project} for rent&rdquo; on a property site and add two or three units like
            yours.
          </p>
        )}

        {listings.map((l) => (
          <div
            key={l.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              alignItems: "center",
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid var(--color-border)",
              fontSize: 13,
            }}
          >
            <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
              <strong style={{ fontSize: 14 }}>
                {rm(l.rent)} · {Number(l.sqft).toLocaleString("en-MY")} sq ft · {rm(l.rent / l.sqft, 2)}/sq ft
              </strong>
              <span style={{ color: "var(--color-text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {[l.bedrooms ? `${l.bedrooms} bedrooms` : "", l.furnishing ? furnishingLabel(l.furnishing) : ""]
                  .filter(Boolean)
                  .join(" · ")}
                {l.source &&
                  (/^https?:\/\//i.test(l.source) ? (
                    <>
                      {" · "}
                      <a href={l.source} target="_blank" rel="noreferrer" style={{ color: "var(--color-link)" }}>
                        Listing
                      </a>
                    </>
                  ) : (
                    ` · ${l.source}`
                  ))}
              </span>
            </span>
            <button type="button" style={linkButton} onClick={() => removeListing(l.id)} aria-label="Remove listing">
              Remove
            </button>
          </div>
        ))}

        {adding && <ListingForm onSave={addListing} onCancel={() => setAdding(false)} />}

        {atLimit && (
          <UpgradeNotice
            title={`The ${plan.name} plan compares up to ${formatLimit(max, "rentListings")} per property`}
            planName={cheapestPlanAllowing("rentListings", listings.length + 1).name}
          >
            Remove a listing to add a different one, or compare more on a bigger plan.
          </UpgradeNotice>
        )}
      </div>

      <p style={{ margin: "14px 0 0", fontSize: 12, color: "var(--color-text-muted)", lineHeight: 1.6 }}>
        Listings show asking rents, which tenants often negotiate down. Automatic search for listings is coming. This is
        information to help you decide, not financial advice.
      </p>
    </div>
  );
}
