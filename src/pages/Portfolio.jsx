import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { getProperties } from "../services/storage";
import { getFreshness } from "../utils/freshnessEngine";
import { assessPortfolio } from "../utils/assessmentEngine";
import { calculateDashboard } from "../utils/dashboard";
import { getMonthlyCashflow } from "../utils/propertyFinancials";

import PropertyCard from "../components/PropertyCard";
import Icon from "../components/icons/Icon";
import PageHeader from "../components/layout/PageHeader";
import OwnershipHero from "../components/layout/OwnershipHero";
import { flowColor, rm, signed } from "../components/layout/money";

/*
 * Portfolio — "Manage properties"
 *
 * Home answers "how is my portfolio doing?". This page is for working
 * with the properties themselves: the equity panel (as on Home), then one
 * card per property with its status, key figures and check-in state, and
 * the reports built from them.
 *
 * All figures come from the shared engines, so they match Home and the
 * property pages.
 */

const SORTS = {
  status: "Needs attention first",
  cashflow: "Cashflow: lowest first",
  name: "Name A–Z",
};

export default function Portfolio() {
  const [properties] = useState(() => getProperties());
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("status");

  const portfolio = useMemo(() => assessPortfolio(properties), [properties]);
  const dashboard = useMemo(() => calculateDashboard(properties), [properties]);

  const totalCashflow = useMemo(
    () => properties.reduce((sum, p) => sum + getMonthlyCashflow(p).cashflow, 0),
    [properties]
  );

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();

    const list = properties
      .map((property, index) => ({
        property,
        assessment: portfolio.assessments[index],
        freshness: getFreshness(property),
      }))
      .filter(({ property }) =>
        !query || String(property.projectName || "").toLowerCase().includes(query)
      );

    const rank = { review: 0, watch: 1, unknown: 2, ok: 3 };

    return list.sort((a, b) => {
      if (sort === "cashflow") {
        return a.assessment.figures.cashflow - b.assessment.figures.cashflow;
      }
      if (sort === "name") {
        return String(a.property.projectName || "").localeCompare(
          String(b.property.projectName || "")
        );
      }
      return (
        rank[a.assessment.status] - rank[b.assessment.status] ||
        a.assessment.figures.cashflow - b.assessment.figures.cashflow
      );
    });
  }, [properties, portfolio, search, sort]);

  const purchaseBasedCount = dashboard.valuedAtPurchasePrice.length;
  const dueCount = rows.filter((r) => r.freshness.status !== "up-to-date").length;

  const summaryLine = [
    `${properties.length} ${properties.length === 1 ? "property" : "properties"}`,
    portfolio.flaggedCount > 0 && `${portfolio.flaggedCount} to watch or review`,
    dueCount > 0 && `${dueCount} with a check-in to record`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="page-container home">
      <PageHeader
        title="Portfolio"
        aside={
          <Link to="/add" className="primary-button" style={{ width: "auto", padding: "10px 16px", textDecoration: "none" }}>
            + Add property
          </Link>
        }
      >
        {properties.length > 0 ? summaryLine : "Add your first investment property to begin."}
      </PageHeader>

      {properties.length === 0 ? (
        <section className="home-hero" style={{ display: "grid", gap: 12, justifyItems: "start" }}>
          <strong style={{ fontSize: 18 }}>No properties yet</strong>
          <span style={{ color: "var(--color-text-secondary)", lineHeight: 1.55 }}>
            Add your first investment property to begin building your portfolio.
          </span>
          <Link to="/add" className="primary-button" style={{ width: "auto", textDecoration: "none" }}>
            Add property
          </Link>
        </section>
      ) : (
        <div className="home-columns">
          <div>
            <OwnershipHero
              value={dashboard.totalValue}
              loan={dashboard.totalLoan}
              stats={[
                { label: "Each month", value: signed(totalCashflow), color: flowColor(totalCashflow) },
                { label: "Loans", value: rm(dashboard.totalLoan) },
                { label: "Value", value: rm(dashboard.totalValue) },
              ]}
              note={
                purchaseBasedCount === 0
                  ? "Values are your recorded market values."
                  : purchaseBasedCount === properties.length
                    ? "Values are purchase prices until you record a valuation."
                    : `${purchaseBasedCount} of ${properties.length} valued at purchase price.`
              }
            />

            <section className="home-section" aria-labelledby="portfolio-properties">
              <h2 id="portfolio-properties">
                Properties
                <span className="count">{rows.length === properties.length ? properties.length : `${rows.length} of ${properties.length}`}</span>
              </h2>

              {properties.length > 1 && (
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 4 }}>
                  <input
                    className="search-input"
                    style={{ flex: "1 1 200px", margin: 0 }}
                    placeholder="Search property…"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                  <select
                    value={sort}
                    onChange={(event) => setSort(event.target.value)}
                    aria-label="Sort properties"
                    style={{ flex: "0 1 220px" }}
                  >
                    {Object.entries(SORTS).map(([value, label]) => (
                      <option key={value} value={value}>
                        Sort: {label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {rows.length === 0 ? (
                <p className="page-subtitle" style={{ margin: "8px 0 0" }}>
                  No property matches “{search}”. Try a different name.
                </p>
              ) : (
                rows.map(({ property, assessment, freshness }) => (
                  <PropertyCard key={property.id} property={property} assessment={assessment} freshness={freshness} />
                ))
              )}
            </section>
          </div>

          <div>
            <section className="home-section" aria-labelledby="portfolio-reports">
              <h2 id="portfolio-reports">Reports and sharing</h2>
              <ul className="home-rows">
                <li>
                  <Link to="/share">
                    <span style={{ display: "flex", gap: 12, alignItems: "center", minWidth: 0 }}>
                      <span aria-hidden="true" className="icon-chip">
                        <Icon name="camera" size={20} />
                      </span>
                      <span style={{ minWidth: 0 }}>
                        <span className="row-title" style={{ display: "block" }}>Share card</span>
                        <span className="row-sub" style={{ display: "block" }}>Your portfolio as an image to post or send</span>
                      </span>
                    </span>
                    <span aria-hidden="true" style={{ color: "var(--color-text-muted)" }}>›</span>
                  </Link>
                </li>
                <li>
                  <Link to="/tax">
                    <span style={{ display: "flex", gap: 12, alignItems: "center", minWidth: 0 }}>
                      <span aria-hidden="true" className="icon-chip">
                        <Icon name="receipt" size={20} />
                      </span>
                      <span style={{ minWidth: 0 }}>
                        <span className="row-title" style={{ display: "block" }}>Tax summary</span>
                        <span className="row-sub" style={{ display: "block" }}>Rental income and deductions by year, to Excel</span>
                      </span>
                    </span>
                    <span aria-hidden="true" style={{ color: "var(--color-text-muted)" }}>›</span>
                  </Link>
                </li>
              </ul>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
