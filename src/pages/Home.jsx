import { Link } from "react-router-dom";

import ExecutiveBriefCard from "../components/cards/ExecutiveBriefCard";
import WelcomePanel from "../components/WelcomePanel";

import { getProperties } from "../services/storage";
import { calculateDashboard } from "../utils/dashboard";
import { generatePortfolioAttention } from "../utils/portfolioAttention";
import { assessPortfolio } from "../utils/assessmentEngine";
import { daysSinceBackup, getSettings } from "../services/settingsStorage";
import { getFreshness } from "../utils/freshnessEngine";
import formatCurrency from "../utils/formatCurrency";

/*
 * Home: how the portfolio is doing, its four key figures, and a short
 * to-do list. Details live one tap away (Portfolio, each property).
 */

const VISIBLE_TODO = 3;

function Figure({ label, value }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>{label}</div>
      <div
        style={{
          fontSize: 18,
          fontWeight: 700,
          marginTop: 4,
          overflowWrap: "anywhere",
        }}
      >
        RM {formatCurrency(value)}
      </div>
    </div>
  );
}

function TodoRow({ item }) {
  return (
    <li>
      <Link
        to={item.link}
        style={{
          display: "grid",
          gridTemplateColumns: "26px minmax(0,1fr) auto",
          gap: 8,
          alignItems: "center",
          padding: "12px 0",
          color: "inherit",
          textDecoration: "none",
        }}
      >
        <span aria-hidden="true" style={{ fontSize: 18 }}>
          {item.emoji || "•"}
        </span>
        <span style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.4 }}>{item.title}</span>
        <span aria-hidden="true" style={{ color: "var(--color-text-muted)" }}>
          ›
        </span>
      </Link>
    </li>
  );
}

export default function Home() {
  const properties = getProperties();

  // First run: no properties yet.
  if (properties.length === 0) {
    return (
      <div className="page-container">
        <WelcomePanel />
      </div>
    );
  }

  const dashboard = calculateDashboard(properties);
  const portfolioStatus = assessPortfolio(properties);
  const backupAge = daysSinceBackup();
  const freshness = properties.map((p) => getFreshness(p));
  const backupDue = backupAge === null || backupAge >= getSettings().backupReminderDays;
  const equity = dashboard.totalValue - dashboard.totalLoan;

  const todo = generatePortfolioAttention(properties);
  if (backupDue) {
    // Losing everything is the worst outcome, so the backup reminder stays in view.
    todo.splice(Math.min(1, todo.length), 0, {
      emoji: "💾",
      title: backupAge === null ? "Download your first backup" : `Back up your data (last one ${backupAge} days ago)`,
      link: "/settings?section=backup",
    });
  }
  const shown = todo.slice(0, VISIBLE_TODO);
  const more = todo.slice(VISIBLE_TODO);
  const purchaseBased = dashboard.valuedAtPurchasePrice.length > 0;

  return (
    <div className="page-container">
      <ExecutiveBriefCard portfolio={portfolioStatus} freshness={freshness} compact />

      <section className="card" style={{ marginTop: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 18 }}>
          <Figure label="Portfolio value" value={dashboard.totalValue} />
          <Figure label="Outstanding loan" value={dashboard.totalLoan} />
          <Figure label="Equity" value={equity} />
          <Figure label="Monthly rent" value={dashboard.totalRental} />
        </div>
        {purchaseBased && (
          <div style={{ marginTop: 14, fontSize: 12, color: "var(--color-text-muted)" }}>
            Value uses purchase prices until you record a valuation.
          </div>
        )}
      </section>

      <section className="card" style={{ marginTop: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
          <h3 style={{ margin: 0 }}>To do</h3>
          {todo.length > 0 && (
            <span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>{todo.length}</span>
          )}
        </div>

        {todo.length === 0 ? (
          <p style={{ margin: "10px 0 0", color: "var(--color-text-secondary)" }}>✓ Nothing needs attention.</p>
        ) : (
          <>
            <ul className="todo-list" style={{ listStyle: "none", margin: "6px 0 0", padding: 0 }}>
              {shown.map((item, index) => (
                <TodoRow key={`${item.title}-${index}`} item={item} />
              ))}
            </ul>
            {more.length > 0 && (
              <details>
                <summary style={{ cursor: "pointer", fontSize: 13, fontWeight: 600, color: "var(--color-link)", padding: "8px 0" }}>
                  Show {more.length} more
                </summary>
                <ul className="todo-list" style={{ listStyle: "none", margin: 0, padding: 0 }}>
                  {more.map((item, index) => (
                    <TodoRow key={`${item.title}-${index}`} item={item} />
                  ))}
                </ul>
              </details>
            )}
          </>
        )}
      </section>
    </div>
  );
}
