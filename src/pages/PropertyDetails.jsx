import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";

import {
  getProperty,
  deleteProperty,
  updateProperty,
} from "../services/storage";
import { getMonthlyCheckins } from "../services/monthlyCheckinStorage";
import {
  findRecordMismatch,
  formatMonth,
  formatRM,
} from "../utils/propertyFinancials";
import ErrorBoundary from "../components/ErrorBoundary";
import { calculatePropertyAnalytics } from "../utils/propertyAnalyticsEngine";

import ExecutiveSummary from "../components/ExecutiveSummary";
import FinancialCentre from "../components/property/FinancialCentre";
import ExpenseBreakdown from "../components/property/ExpenseBreakdown";
import InvestmentBreakdown from "../components/property/InvestmentBreakdown";
import AIAdvisor from "../components/property/AIAdvisor";
import ForecastCard from "../components/property/ForecastCard";
import MonthlyCheckinCard from "../components/property/MonthlyCheckinCard";
import CompletenessCard from "../components/property/CompletenessCard";
import PropertyTimeline from "../components/property/PropertyTimeline";
import DocumentsCard from "../components/property/DocumentsCard";
import YearlyBillsCard from "../components/property/YearlyBillsCard";
import TenantCard from "../components/property/TenantCard";
import RentCheckCard from "../components/property/RentCheckCard";
import { removeFilesForProperty } from "../services/fileStore";
import FreshnessBadge from "../components/FreshnessBadge";
import { getFreshness } from "../utils/freshnessEngine";
import PerformanceTrendCard from "../components/property/PerformanceTrendCard";
import LoanCard from "../components/property/LoanCard";
import useFiles from "../hooks/useFiles";
import usePlan from "../hooks/usePlan";
import { generatePortfolioAttention } from "../utils/portfolioAttention";
import { getCompleteness } from "../utils/completenessEngine";
import { getPropertyEvents } from "../utils/propertyEvents";
import { getBillsForYear } from "../utils/yearlyBills";
import { getCurrentTenancy } from "../utils/tenancies";
import { analyseRent } from "../utils/rentCheck";
import { formatDate } from "../utils/documents";

/*
 * Property page: a home with the next step, the key figures and a tile for
 * each part of the property. Each tile opens that part on its own (?view=…),
 * so no page carries every card at once. The phone's back button returns
 * to the property home.
 *
 * Older links keep working: ?tab=monthly, ?tab=intelligence, ?tab=advisor
 * and anchors such as #tenant, #documents, #yearly-bills and #checkin open
 * the matching part.
 */

const SECTIONS = [
  { id: "checkins", icon: "📝", label: "Check-ins", title: "Monthly check-in", intro: "Record what actually happened this month." },
  { id: "tenant", icon: "🔑", label: "Tenant", title: "Tenant and deposits", intro: "Who is renting, the tenancy dates and the deposits you hold." },
  { id: "rent", icon: "🏷️", label: "Rent check", title: "Rent check", intro: "How your rent compares with similar units listed in the project." },
  { id: "bills", icon: "🧾", label: "Bills", title: "Quit rent and assessment tax", intro: "Yearly bills, marked paid for your tax summary." },
  { id: "documents", icon: "📁", label: "Documents", title: "Documents", intro: "SPA, loan papers, tenancy agreement and receipts, kept on this device." },
  { id: "loan", icon: "🏦", label: "Loan", title: "Loan", intro: "Your balance, rate and how the loan is being repaid." },
  { id: "performance", icon: "📈", label: "Performance", title: "Performance", intro: "What is changing month to month, and where the property is heading." },
  { id: "costs", icon: "🏗️", label: "Costs", title: "Costs", intro: "What the property cost, how it was paid for, and its monthly expenses." },
  { id: "advisor", icon: "🧠", label: "Advisor", title: "Aequitas Advisor", intro: "What the recent data may mean, and what could change the picture." },
  { id: "timeline", icon: "📅", label: "Timeline", title: "Timeline", intro: "What is coming up and what has happened." },
  { id: "report", icon: "📄", label: "Report", title: "Property report", intro: "", link: true },
  { id: "details", icon: "⚙️", label: "Details", title: "Property details", intro: "What is filled in, and editing or deleting the property." },
];
const SECTION_IDS = SECTIONS.map((s) => s.id);

const HASH_VIEWS = {
  checkin: "checkins",
  tenant: "tenant",
  documents: "documents",
  "yearly-bills": "bills",
  "rent-check": "rent",
};
const TAB_VIEWS = { monthly: "checkins", intelligence: "performance", advisor: "advisor" };

function resolveView(searchParams, hash) {
  if (HASH_VIEWS[hash]) return HASH_VIEWS[hash];
  const view = searchParams.get("view");
  if (SECTION_IDS.includes(view) && view !== "report") return view;
  return TAB_VIEWS[searchParams.get("tab")] || null;
}

const shortRM = (value) => {
  const n = Number(value) || 0;
  if (n >= 1000000) return `RM ${(n / 1000000).toFixed(n >= 10000000 ? 0 : 1)}m`;
  if (n >= 1000) return `RM ${Math.round(n / 1000)}k`;
  return formatRM(n);
};

const capitalise = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : text);

const RENT_STATUS = { below: "Below", inline: "In line", above: "Above" };

function SectionTile({ section, status, alert, onOpen, to }) {
  const body = (
    <>
      <span aria-hidden="true" style={{ fontSize: 22, lineHeight: 1 }}>
        {section.icon}
      </span>
      <span style={{ fontWeight: 700, fontSize: 14 }}>{section.label}</span>
      <span
        style={{
          fontSize: 12,
          color: alert ? "var(--color-warning)" : "var(--color-text-secondary)",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {status}
      </span>
    </>
  );
  return to ? (
    <Link to={to} className="property-tile">
      {body}
    </Link>
  ) : (
    <button type="button" className="property-tile" onClick={onOpen}>
      {body}
    </button>
  );
}

export default function PropertyDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { can } = usePlan();

  const [property, setProperty] = useState(() => getProperty(id));
  const [searchParams] = useSearchParams();
  const view = resolveView(searchParams, location.hash.slice(1));
  const [reconcileDismissed, setReconcileDismissed] = useState(false);
  const justAdded = searchParams.get("added") === "1";
  const { files } = useFiles(property?.id);

  useEffect(() => {
    setProperty(getProperty(id));
  }, [id]);

  // Each part opens at the top of the page.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view, id]);

  const home = useMemo(() => {
    if (!property) return null;
    const name = property.projectName || "Unnamed property";
    const homeLink = `/property/${property.id}`;
    const completeness = getCompleteness(property);
    const attention = generatePortfolioAttention([property]).map((item) => ({
      title: capitalise(item.title.replace(`${name}: `, "")),
      message: item.message,
      emoji: item.emoji,
      // The loan check has no page of its own in the attention list; send it to Loan.
      link: item.link === homeLink ? `${homeLink}?view=loan` : item.link,
    }));
    const extra = completeness.missing
      .filter((item) => item.key !== "checkin")
      .map((item) => ({ title: item.label, message: item.why, emoji: "➕", link: item.to }));
    const { upcoming } = getPropertyEvents(property);
    const year = new Date().getFullYear();
    const billsToMark = getBillsForYear(property, year).filter((b) => b.status === "not-marked" || b.status === "due-soon");
    return {
      todo: [...attention, ...extra],
      completeness,
      next: upcoming[0] || null,
      billsToMark,
      freshness: getFreshness(property),
      tenancy: getCurrentTenancy(property),
      rent: analyseRent(property),
      checkinCount: getMonthlyCheckins(property.id).length,
    };
  }, [property]);

  if (!property) {
    return (
      <div className="page-container">
        <h2>Property not found.</h2>
        <Link to="/portfolio">← Back to Portfolio</Link>
      </div>
    );
  }

  const analytics = calculatePropertyAnalytics(property);
  const name = property.projectName || "Unnamed Property";
  const base = `/property/${id}`;
  const openView = (sectionId) => navigate(`${base}?view=${sectionId}`);
  const section = SECTIONS.find((s) => s.id === view);

  /*
   * Surface (never silently fix) a difference between the property record
   * and its latest check-in. The user decides whether to update the record.
   */
  const checkins = getMonthlyCheckins(property.id);
  const loanMismatch = findRecordMismatch(
    property,
    checkins,
    "outstandingLoan",
    "outstandingLoan"
  );
  const valueMismatch = (() => {
    const mismatch = findRecordMismatch(
      property,
      checkins,
      "marketValue",
      "marketValue"
    );
    return mismatch && mismatch.checkinValue > 0 ? mismatch : null;
  })();

  function applyCheckinToRecord() {
    const update = {};
    if (loanMismatch) update.outstandingLoan = loanMismatch.checkinValue;
    if (valueMismatch) update.marketValue = valueMismatch.checkinValue;
    updateProperty(id, update);
    refreshProperty();
  }

  async function handleDelete() {
    if (
      !window.confirm(
        "Delete this property?\n\nThe property and any documents saved for it on this device will be removed. Download a backup first if you may need them."
      )
    )
      return;
    deleteProperty(id);
    // Files belong to the property; leaving them would use space with no way to reach them.
    await removeFilesForProperty(id).catch(() => {});
    navigate("/portfolio");
  }

  function refreshProperty() {
    setProperty(getProperty(id));
  }

  const reconcileBanner = (loanMismatch || valueMismatch) && !reconcileDismissed && (
    <section
      role="status"
      style={{
        marginTop: 20,
        padding: 16,
        borderRadius: 14,
        border: "1px solid var(--color-warning-border)",
        background: "rgba(245,158,11,0.08)",
      }}
    >
      <strong>Property record differs from the latest check-in</strong>
      <ul className="page-subtitle" style={{ margin: "8px 0 0", paddingLeft: 20, lineHeight: 1.6 }}>
        {loanMismatch && (
          <li>
            Outstanding loan: record shows{" "}
            {loanMismatch.recordValue === null
              ? "nothing"
              : formatRM(loanMismatch.recordValue, 2)}
            ; {formatMonth(loanMismatch.month)} check-in shows{" "}
            {formatRM(loanMismatch.checkinValue, 2)}.
            {loanMismatch.recordValue !== null &&
              loanMismatch.checkinValue > loanMismatch.recordValue &&
              " The check-in figure is higher, so confirm it against your loan statement first."}
          </li>
        )}
        {valueMismatch && (
          <li>
            Market value: record shows{" "}
            {valueMismatch.recordValue === null
              ? "nothing"
              : formatRM(valueMismatch.recordValue)}
            ; {formatMonth(valueMismatch.month)} check-in shows{" "}
            {formatRM(valueMismatch.checkinValue)}.
          </li>
        )}
      </ul>
      <p className="page-subtitle" style={{ margin: "8px 0 12px", fontSize: 13 }}>
        Equity and loan figures use the property record. Updating it copies
        the check-in figures above; nothing else changes.
      </p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button
          type="button"
          className="primary-button"
          style={{ width: "auto" }}
          onClick={applyCheckinToRecord}
        >
          Update property record
        </button>
        <button
          type="button"
          className="btn-secondary"
          style={{ padding: "12px 18px", borderRadius: 12, fontWeight: 600, cursor: "pointer" }}
          onClick={() => setReconcileDismissed(true)}
        >
          Not now
        </button>
      </div>
    </section>
  );

  /* ---------- One part of the property ---------- */
  if (section) {
    return (
      <div className="page-container">
        <Link to={base} className="page-subtitle">
          ← {name}
        </Link>
        <section className="page-header" style={{ marginTop: 14 }}>
          <h1 style={{ margin: 0 }}>
            <span aria-hidden="true">{section.icon}</span> {section.title}
          </h1>
          {section.intro && (
            <p className="page-subtitle" style={{ margin: "8px 0 0" }}>
              {section.intro}
            </p>
          )}
        </section>

        <ErrorBoundary label={section.title} resetKey={view}>
          <div className="property-section">
            {view === "checkins" && (
              <>
                {justAdded && (
                  <div
                    role="status"
                    style={{
                      marginTop: 16,
                      padding: 14,
                      borderRadius: 12,
                      border: "1px solid var(--color-success-border)",
                      background: "var(--color-success-soft)",
                    }}
                  >
                    ✓ <strong>{property.projectName}</strong> has been added. Record this month&apos;s
                    check-in below to start building its history, or come back to it later.
                  </div>
                )}
                <MonthlyCheckinCard key={property.id} property={property} onSaved={refreshProperty} />
              </>
            )}

            {view === "tenant" && <TenantCard property={property} onSaved={refreshProperty} />}

            {view === "rent" && <RentCheckCard property={property} onSaved={refreshProperty} />}

            {view === "bills" && <YearlyBillsCard property={property} onSaved={refreshProperty} />}

            {view === "documents" && <DocumentsCard property={property} onSaved={refreshProperty} />}

            {view === "loan" && (
              <>
                {reconcileBanner}
                <div style={{ marginTop: 24 }}>
                  <LoanCard property={property} />
                </div>
              </>
            )}

            {view === "performance" && (
              <div style={{ display: "grid", gap: 24, marginTop: 24 }}>
                <PerformanceTrendCard property={property} />
                <FinancialCentre property={property} />
                <ForecastCard analytics={analytics} />
              </div>
            )}

            {view === "costs" && (
              <div style={{ display: "grid", gap: 24, marginTop: 24 }}>
                <InvestmentBreakdown property={property} />
                <ExpenseBreakdown property={property} />
              </div>
            )}

            {view === "advisor" && (
              <div style={{ marginTop: 24 }}>
                <AIAdvisor analytics={analytics} property={property} />
                <section
                  style={{
                    marginTop: 24,
                    padding: 18,
                    border: "1px solid var(--color-border-strong)",
                    borderRadius: 14,
                    background: "var(--color-surface)",
                  }}
                >
                  <div className="card-label">DEEPER ANALYSIS</div>
                  <h3 style={{ margin: "6px 0" }}>🔬 Decision Lab</h3>
                  <p className="page-subtitle" style={{ marginBottom: 14 }}>
                    Test financing, rent, maintenance, property value and exit scenarios using this property&apos;s data.
                  </p>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => navigate(`/decision-lab?property=${id}`)}
                  >
                    Open Decision Lab
                  </button>
                </section>
              </div>
            )}

            {view === "timeline" && (
              <>
                <PropertyTimeline property={property} />
                {analytics.timeline.length > 0 && (
                  <div className="card" style={{ marginTop: 24 }}>
                    <h3 style={{ marginTop: 0 }}>Recorded milestones</h3>
                    <ul>
                      {analytics.timeline.map((event, index) => (
                        <li key={index}>
                          <strong>{event.title}</strong> • {event.date}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}

            {view === "details" && (
              <>
                <CompletenessCard property={property} />
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
                  <button
                    type="button"
                    className="primary-button"
                    style={{ width: "auto" }}
                    onClick={() => navigate(`/property/${id}/edit`)}
                  >
                    ✏ Edit property
                  </button>
                  <button
                    type="button"
                    className="primary-button"
                    style={{ width: "auto", background: "var(--color-danger)" }}
                    onClick={handleDelete}
                  >
                    🗑 Delete property
                  </button>
                </div>
              </>
            )}
          </div>
        </ErrorBoundary>

        <div style={{ marginTop: 32 }}>
          <Link to={base} className="page-subtitle">
            ← Back to {name}
          </Link>
        </div>
      </div>
    );
  }

  /* ---------- Property home ---------- */
  const { todo, completeness, next, billsToMark, freshness, tenancy, rent, checkinCount } = home;
  const [first, ...rest] = todo;
  const loan = Number(property.outstandingLoan) || 0;

  const statusFor = {
    checkins:
      freshness.status === "none"
        ? "Start here"
        : freshness.status === "up-to-date"
        ? "Up to date"
        : `${formatMonth(freshness.dueMonth).slice(0, 3)} ${freshness.status === "overdue" ? "overdue" : "due"}`,
    tenant: tenancy?.tenantName || "None yet",
    rent: rent.yours ? RENT_STATUS[rent.yours.position] : rent.listings.length ? `${rent.listings.length} listings` : "Not set up",
    bills: billsToMark.length ? `${billsToMark.length} to mark` : "Nothing due",
    documents: `${files.length} file${files.length === 1 ? "" : "s"}`,
    loan: loan > 0 ? shortRM(loan) : "No loan",
    performance: checkinCount ? `${checkinCount} month${checkinCount === 1 ? "" : "s"}` : "No months yet",
    costs: "Breakdown",
    advisor: "Insights",
    timeline: next ? formatDate(next.date).replace(/ \d{4}$/, "") : "Nothing due",
    report: can("pdfReport") ? "PDF" : "Starter & Pro",
    details: `${completeness.doneCount} of ${completeness.total}`,
  };
  const alertFor = {
    checkins: freshness.status === "due" || freshness.status === "overdue" || freshness.status === "none",
    bills: billsToMark.some((b) => b.status === "not-marked"),
    rent: rent.yours?.position === "below",
  };

  return (
    <div className="page-container">
      <Link to="/portfolio" className="page-subtitle">
        ← Portfolio
      </Link>

      <div className="page-header" style={{ marginTop: 14 }}>
        <h1 style={{ marginTop: 0, marginBottom: 8 }}>{name}</h1>
        <FreshnessBadge freshness={freshness} showNextDue />
      </div>

      {/* The record/check-in difference shows on the Loan page; here it is the next step. */}
      <ErrorBoundary label="Property home" resetKey={id}>
        <section
          className="next-step"
          style={{
            marginTop: 20,
            padding: 16,
            borderRadius: 16,
            border: `1px solid ${first ? "var(--color-primary)" : "var(--color-success-border)"}`,
            background: first ? "var(--color-primary-soft)" : "var(--color-success-soft)",
          }}
        >
          {first ? (
            <>
              <div className="card-label">NEXT STEP</div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginTop: 6 }}>
                <span style={{ display: "grid", gap: 4, minWidth: 0 }}>
                  <strong style={{ fontSize: 16 }}>
                    <span aria-hidden="true">{first.emoji}</span> {first.title}
                  </strong>
                  <span style={{ fontSize: 13, color: "var(--color-text-secondary)", lineHeight: 1.5 }}>{first.message}</span>
                </span>
                {first.link && (
                  <Link
                    to={first.link}
                    className="primary-button"
                    style={{ width: "auto", flexShrink: 0, textDecoration: "none", padding: "10px 16px" }}
                  >
                    Go
                  </Link>
                )}
              </div>
              {rest.length > 0 && (
                <details style={{ marginTop: 12 }}>
                  <summary style={{ cursor: "pointer", fontSize: 13, fontWeight: 600, color: "var(--color-link)" }}>
                    {rest.length} more thing{rest.length === 1 ? "" : "s"} to do
                  </summary>
                  <ul style={{ listStyle: "none", margin: "10px 0 0", padding: 0, display: "grid", gap: 10 }}>
                    {rest.map((item) => (
                      <li key={item.title} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                        <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                          <span style={{ fontWeight: 600, fontSize: 14 }}>
                            <span aria-hidden="true">{item.emoji}</span> {item.title}
                          </span>
                          <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>{item.message}</span>
                        </span>
                        {item.link && (
                          <Link to={item.link} style={{ fontSize: 13, fontWeight: 600, color: "var(--color-link)", flexShrink: 0 }}>
                            Open
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </>
          ) : (
            <strong>✓ Everything is up to date.</strong>
          )}
        </section>

        <div style={{ marginTop: 16 }}>
          <ExecutiveSummary property={property} compact />
        </div>

        <nav aria-label={`${name} sections`} className="property-tiles">
          {SECTIONS.map((s) => (
            <SectionTile
              key={s.id}
              section={s}
              status={statusFor[s.id]}
              alert={Boolean(alertFor[s.id])}
              to={s.link ? `${base}/report` : undefined}
              onOpen={() => openView(s.id)}
            />
          ))}
        </nav>

        {next && (
          <button
            type="button"
            onClick={() => openView("timeline")}
            style={{
              marginTop: 14,
              background: "none",
              border: "none",
              padding: 0,
              cursor: "pointer",
              fontSize: 13,
              color: "var(--color-text-secondary)",
              textAlign: "left",
            }}
          >
            Coming up: <strong style={{ color: "var(--color-text)" }}>{next.title}</strong> · {formatDate(next.date)}
          </button>
        )}
      </ErrorBoundary>
    </div>
  );
}
