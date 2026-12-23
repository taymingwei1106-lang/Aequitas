import formatCurrency from "../../utils/formatCurrency";
import { pct, rm } from "./money";

/*
 * The equity panel used on Home, Portfolio and each property: what you own,
 * your share of the value against the loans' (hatched, like a charge on the
 * title), then a row of figures. `children` go at the bottom of the panel.
 *
 *   stats: [{ label, value, color }]
 */
export default function OwnershipHero({ value, loan, stats = [], note, label, children }) {
  const equity = value - loan;
  const yours = value > 0 ? Math.max(0, Math.min(1, equity / value)) : 0;
  const underwater = equity < 0;

  return (
    <section className="home-hero" aria-label="Equity and figures">
      <div style={{ fontSize: 14, color: "var(--color-text-secondary)" }}>
        {underwater ? "Loans are more than the value by" : label || "Your equity"}
      </div>
      <div className="hero-figure" style={underwater ? { color: "var(--color-danger)" } : undefined}>
        <span className="hero-currency">RM</span>
        {formatCurrency(Math.abs(equity))}
      </div>

      {value > 0 && (
        <>
          <div
            className="ownership-bar"
            role="img"
            aria-label={`You own ${pct(Math.max(0, equity), value)}% of the value; loans are ${pct(loan, value)}%.`}
          >
            {yours > 0 && <span className="yours" style={{ width: `${yours * 100}%` }} />}
          </div>
          <div className="ownership-legend num">
            <span>
              <span className="swatch" style={{ background: "var(--color-primary)" }} />
              Yours {pct(Math.max(0, equity), value)}%
            </span>
            <span>
              <span
                className="swatch"
                style={{
                  background: "repeating-linear-gradient(135deg, var(--color-track) 0 2px, var(--color-text-muted) 2px 4px)",
                }}
              />
              Bank {pct(loan, value)}% · {rm(loan)}
            </span>
          </div>
        </>
      )}

      {stats.length > 0 && (
        <div className="hero-stats" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}>
          {stats.map((s) => (
            <div key={s.label}>
              <div className="label">{s.label}</div>
              <div className="value" style={s.color ? { color: s.color } : undefined}>
                {s.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {note && <div style={{ marginTop: 12, fontSize: 12, color: "var(--color-text-muted)" }}>{note}</div>}
      {children}
    </section>
  );
}
