import { Link } from "react-router-dom";

import ExecutiveBriefCard from "../components/cards/ExecutiveBriefCard";
import WelcomePanel from "../components/WelcomePanel";
import SampleBanner from "../components/SampleBanner";
import { getSampleProperty } from "../services/sampleProperty";
import GoalCard from "../components/goals/GoalCard";
import { getGoals } from "../services/goalStorage";
import { getPausedGoalIds } from "../services/propertyAccess";
import usePlan from "../hooks/usePlan";
import { evaluateGoal } from "../utils/goals";

import { getProperties } from "../services/storage";
import { calculateDashboard } from "../utils/dashboard";
import { generatePortfolioAttention } from "../utils/portfolioAttention";
import { assessPortfolio } from "../utils/assessmentEngine";
import { daysSinceBackup, getSettings } from "../services/settingsStorage";
import { getFreshness } from "../utils/freshnessEngine";
import OwnershipHero from "../components/layout/OwnershipHero";
import TodoBlock from "../components/layout/TodoBlock";
import { flowColor, pct, rm, signed } from "../components/layout/money";
import { amount, getCurrentValue, getMonthlyCashflow } from "../utils/propertyFinancials";
import Icon from "../components/icons/Icon";

/*
 * Home: what you own, what it earns each month, and what to do next.
 * Details live one tap away (Portfolio, each property).
 */

const MAX_PROPERTY_ROWS = 5;

/* Shared with Portfolio and the property pages. */
function PropertyRow({ property }) {
  const value = getCurrentValue(property).value;
  const loan = amount(property.outstandingLoan);
  const flow = getMonthlyCashflow(property).cashflow;
  return (
    <li>
      <Link to={`/property/${property.id}`}>
        <span style={{ minWidth: 0 }}>
          <div className="row-title">{property.projectName || "Unnamed property"}</div>
          <div className="row-sub num">
            {value > 0 ? `${pct(Math.max(0, value - loan), value)}% yours · ${rm(value)}` : "Add a price to see equity"}
          </div>
        </span>
        <span className="num" style={{ textAlign: "right" }}>
          <div style={{ fontWeight: 750, color: flowColor(flow) }}>{signed(flow)}</div>
          <div className="row-sub">a month</div>
        </span>
      </Link>
    </li>
  );
}

export default function Home() {
  const properties = getProperties();
  const { plan } = usePlan();

  // First run: no properties yet.
  if (properties.length === 0) {
    return (
      <div className="page-container">
        <WelcomePanel />
      </div>
    );
  }

  const dashboard = calculateDashboard(properties);
  // Paused goals (over the plan's limit) are listed on the Goals page only.
  const allGoals = getGoals();
  const paused = getPausedGoalIds(allGoals, plan.id);
  const goals = allGoals.filter((g) => !paused.has(g.id));
  const portfolioStatus = assessPortfolio(properties);
  const backupAge = daysSinceBackup();
  const freshness = properties.map((p) => getFreshness(p));
  const backupDue = backupAge === null || backupAge >= getSettings().backupReminderDays;
  const cashflow = properties.reduce((sum, p) => sum + getMonthlyCashflow(p).cashflow, 0);

  const todo = generatePortfolioAttention(properties);
  if (backupDue) {
    // Losing everything is the worst outcome, so the backup reminder stays in view.
    todo.splice(Math.min(1, todo.length), 0, {
      icon: "save",
      title: backupAge === null ? "Download your first backup" : `Back up your data (last one ${backupAge} days ago)`,
      link: "/settings?section=backup",
    });
  }
  const purchaseBased = dashboard.valuedAtPurchasePrice.length > 0;
  const realProperties = properties.filter((p) => !p.isSample);
  const listed = (realProperties.length ? realProperties : properties).slice(0, MAX_PROPERTY_ROWS);

  return (
    <div className="page-container home">
      {getSampleProperty() && <SampleBanner showAdd />}
      <ExecutiveBriefCard portfolio={portfolioStatus} freshness={freshness} compact />

      <div className="home-columns">
        <div>
          <OwnershipHero
            value={dashboard.totalValue}
            loan={dashboard.totalLoan}
            stats={[
              { label: "Each month", value: signed(cashflow), color: flowColor(cashflow) },
              { label: "Rent", value: rm(dashboard.totalRental) },
              { label: "Value", value: rm(dashboard.totalValue) },
            ]}
            note={purchaseBased ? "Value uses purchase prices until you record a valuation." : null}
          />

          <section className="home-section" aria-labelledby="home-goals">
            <h2 id="home-goals">
              Goals
              {goals.length > 0 && <Link to="/goals">{allGoals.length > 2 ? `All ${allGoals.length}` : "Open"} ›</Link>}
            </h2>
            {goals.length > 0 ? (
              <div className="goal-minis">
                {goals.slice(0, 2).map((goal) => (
                  <GoalCard key={goal.id} sample={goal.isSample} result={evaluateGoal(goal, properties)} mini to="/goals" />
                ))}
              </div>
            ) : (
              <Link to="/goals?add=1" className="next-up" style={{ background: "var(--color-surface)", borderColor: "var(--color-border-strong)" }}>
                <span className="icon" aria-hidden="true">
                  <Icon name="target" size={20} />
                </span>
                <span style={{ display: "grid", gap: 2 }}>
                  <strong style={{ fontSize: 15 }}>Set your goal</strong>
                  <span style={{ fontSize: 13, color: "var(--color-text-secondary)", lineHeight: 1.45 }}>
                    Live off rent, retire debt-free or build a property empire, and watch your progress.
                  </span>
                </span>
                <span aria-hidden="true" style={{ color: "var(--color-text-muted)", fontSize: 20 }}>
                  ›
                </span>
              </Link>
            )}
          </section>
        </div>

        <div>
          <section className="home-section" aria-labelledby="home-todo">
            <h2 id="home-todo">
              To do
              {todo.length > 0 && <span className="count">{todo.length}</span>}
            </h2>
            <TodoBlock items={todo} />
          </section>

          <section className="home-section" aria-labelledby="home-properties">
            <h2 id="home-properties">
              Properties
              <Link to="/portfolio">{properties.length > listed.length ? `All ${properties.length}` : "Portfolio"} ›</Link>
            </h2>
            <ul className="home-rows">
              {listed.map((p) => (
                <PropertyRow key={p.id} property={p} />
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
