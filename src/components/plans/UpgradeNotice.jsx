import { Link } from "react-router-dom";

/*
 * Shown where a plan limit stops something. It says what is limited,
 * which plan lifts it, and links to the plan comparison. Nothing already
 * saved is ever hidden behind it.
 */
export default function UpgradeNotice({ title, children, planName, style }) {
  return (
    <div
      role="status"
      style={{
        padding: "14px 16px",
        borderRadius: 12,
        border: "1px solid var(--color-primary)",
        background: "var(--color-primary-soft)",
        display: "grid",
        gap: 6,
        ...style,
      }}
    >
      <strong style={{ fontSize: 15 }}>{title}</strong>
      {children && (
        <span style={{ fontSize: 13, lineHeight: 1.55, color: "var(--color-text-secondary)" }}>{children}</span>
      )}
      <span style={{ fontSize: 13 }}>
        <Link to="/plans" style={{ color: "var(--color-link)", fontWeight: 600 }}>
          {planName ? `See what ${planName} includes` : "Compare plans"}
        </Link>
      </span>
    </div>
  );
}
