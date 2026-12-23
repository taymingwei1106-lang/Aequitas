import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import { GUIDE_CATEGORIES, GUIDES } from "../data/investorGuides";
import PageHeader from "../components/layout/PageHeader";

/*
 * Investor Guides
 *
 * Content lives in src/data/investorGuides.js. Each guide uses the same
 * six-part structure. Guides marked "draft" are shown with a label until
 * they have been reviewed.
 */

const SECTION_TITLES = [
  ["overview", "Overview"],
  ["check", "What to check"],
  ["documents", "Information or documents that may be needed"],
  ["steps", "Step-by-step process"],
  ["confirm", "Authority / provider confirmation"],
  ["notes", "Important notes and limitations"],
];

function Section({ title, children }) {
  return (
    <section
      style={{
        border: "1px solid var(--border, var(--color-border-strong))",
        borderRadius: 16,
        padding: 18,
        marginTop: 14,
        background: "var(--card, var(--color-surface))",
      }}
    >
      {title && <h3 style={{ margin: "0 0 8px", fontSize: 18 }}>{title}</h3>}
      {children}
    </section>
  );
}

/* A guide section that folds away, so a guide reads as a short list of headings. */
function FoldSection({ title, children, open = false }) {
  return (
    <details
      open={open}
      style={{
        border: "1px solid var(--border, var(--color-border-strong))",
        borderRadius: 14,
        padding: "0 16px",
        marginTop: 10,
        background: "var(--card, var(--color-surface))",
      }}
    >
      <summary style={{ cursor: "pointer", padding: "14px 0", fontWeight: 700 }}>{title}</summary>
      <div style={{ paddingBottom: 14 }}>{children}</div>
    </details>
  );
}

function StatusBadge({ status }) {
  const draft = status !== "reviewed";
  return (
    <span
      style={{
        display: "inline-block",
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: "0.04em",
        padding: "3px 8px",
        borderRadius: 999,
        color: draft ? "var(--color-warning)" : "var(--color-success)",
        background: draft ? "rgba(245,158,11,0.12)" : "rgba(34,197,94,0.12)",
      }}
    >
      {draft ? "DRAFT" : "REVIEWED"}
    </span>
  );
}

function formatDate(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-MY", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function GuideDetail({ guide, onBack }) {
  const category = GUIDE_CATEGORIES.find((c) => c.id === guide.category);

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        style={{
          background: "transparent",
          border: "none",
          color: "var(--color-link)",
          cursor: "pointer",
          padding: 0,
          fontSize: 14,
        }}
      >
        ← {category ? category.title : "All guides"}
      </button>

      <div style={{ marginTop: 14 }}>
        <StatusBadge status={guide.status} />
        <h1 style={{ margin: "10px 0 0", fontSize: "clamp(1.4rem, 3.5vw, 1.8rem)", fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.2 }}>
          {guide.title}
        </h1>
        <p style={{ margin: "10px 0 0", lineHeight: 1.6, opacity: 0.8 }}>
          {guide.summary}
        </p>
        <div style={{ marginTop: 8, fontSize: 12, opacity: 0.6 }}>
          Last checked against sources: {formatDate(guide.lastChecked)}
        </div>
      </div>

      {guide.status !== "reviewed" && (
        <div
          style={{
            marginTop: 14,
            padding: 12,
            borderRadius: 12,
            border: "1px solid var(--color-warning-border)",
            background: "rgba(245,158,11,0.08)",
            fontSize: 13,
            lineHeight: 1.55,
          }}
        >
          This guide has been researched from the sources below but not yet
          reviewed. Rules, rates and procedures change, so confirm with the
          authority or provider before acting.
        </div>
      )}

      {SECTION_TITLES.map(([key, title]) => {
        const items = guide.sections?.[key] || [];
        if (!items.length) return null;

        if (key === "overview") {
          return (
            <Section key={key} title={title}>
              {items.map((text) => (
                <p key={text} style={{ margin: "0 0 10px", lineHeight: 1.6, opacity: 0.85 }}>
                  {text}
                </p>
              ))}
            </Section>
          );
        }

        const List = key === "steps" ? "ol" : "ul";
        return (
          <FoldSection key={key} title={title} open={key === "steps"}>
            <List style={{ margin: 0, paddingLeft: 22, display: "grid", gap: 8, lineHeight: 1.55 }}>
              {items.map((text) => (
                <li key={text} style={{ opacity: 0.85 }}>
                  {text}
                </li>
              ))}
            </List>
          </FoldSection>
        );
      })}

      {guide.sources?.length > 0 && (
        <FoldSection title="Sources">
          <ul style={{ margin: 0, paddingLeft: 22, display: "grid", gap: 6 }}>
            {guide.sources.map((source) => (
              <li key={source.url}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "var(--color-link)" }}
                >
                  {source.label}
                </a>
              </li>
            ))}
          </ul>
        </FoldSection>
      )}

      <p style={{ marginTop: 18, fontSize: 12, lineHeight: 1.55, opacity: 0.6 }}>
        Aequitas guides explain what to check and where confirmation should come
        from. They are not legal, tax or financial advice, and not a substitute
        for instructions from an authority, utility provider, lender or
        management body.
      </p>
    </div>
  );
}

export default function InvestorGuides() {
  // ?guide=<id> opens a guide directly (e.g. from the Debt-free goal).
  const [searchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedGuideId, setSelectedGuideId] = useState(() => searchParams.get("guide"));

  const selectedGuide = GUIDES.find((guide) => guide.id === selectedGuideId);

  function openGuide(id) {
    setSelectedGuideId(id);
    window.scrollTo({ top: 0 });
  }

  if (selectedGuide) {
    return (
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "24px 0 110px" }}>
        <GuideDetail
          guide={selectedGuide}
          onBack={() => {
            setSelectedCategory(selectedGuide.category);
            setSelectedGuideId(null);
          }}
        />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 760, margin: "0 auto", padding: "24px 0 110px" }}>
      <PageHeader back={{ to: "/calculator", label: "Tools" }} title="Investor guides">
        Step-by-step help for property owners in Malaysia.
      </PageHeader>

      <Section>
        <div style={{ display: "grid", gap: 10 }}>
          {GUIDE_CATEGORIES.map((category) => {
            const active = selectedCategory === category.id;
            const guides = GUIDES.filter((g) => g.category === category.id);

            return (
              <div key={category.id}>
                <button
                  type="button"
                  onClick={() => setSelectedCategory(active ? null : category.id)}
                  aria-expanded={active}
                  style={{
                    textAlign: "left",
                    width: "100%",
                    border: active ? "1px solid var(--color-primary)" : "1px solid var(--border, var(--color-border-strong))",
                    borderRadius: 12,
                    padding: 14,
                    background: active ? "rgba(59,130,246,0.08)" : "transparent",
                    color: "inherit",
                    cursor: "pointer",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                      fontWeight: 700,
                      marginBottom: 4,
                    }}
                  >
                    <span>{category.title}</span>
                    <span style={{ fontSize: 12, opacity: 0.6, fontWeight: 600 }}>
                      {guides.length} {guides.length === 1 ? "guide" : "guides"}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, lineHeight: 1.5, opacity: 0.7 }}>
                    {category.description}
                  </div>
                </button>

                {active && (
                  <div style={{ display: "grid", gap: 8, margin: "8px 0 4px 12px" }}>
                    {guides.length === 0 && (
                      <div style={{ fontSize: 13, opacity: 0.6, padding: 8 }}>
                        No guides in this category yet.
                      </div>
                    )}
                    {guides.map((guide) => (
                      <button
                        key={guide.id}
                        type="button"
                        onClick={() => openGuide(guide.id)}
                        style={{
                          textAlign: "left",
                          border: "1px solid var(--border, var(--color-border-strong))",
                          borderRadius: 10,
                          padding: 12,
                          background: "var(--color-overlay)",
                          color: "inherit",
                          cursor: "pointer",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            gap: 10,
                            alignItems: "baseline",
                          }}
                        >
                          <span style={{ fontWeight: 700 }}>{guide.title}</span>
                          <StatusBadge status={guide.status} />
                        </div>

                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Section>
    </div>
  );
}
