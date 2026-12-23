import { Link } from "react-router-dom";
import Icon from "../../components/icons/Icon";

/*
 * One goal, coloured by where it stands:
 *   green  on track or reached   amber  getting there
 *   red    off track             grey   needs a figure first
 */

const TONES = {
  good: {
    color: "var(--color-success)",
    bg: "var(--color-success-soft)",
    border: "var(--color-success-border)",
  },
  close: {
    color: "var(--color-warning)",
    bg: "var(--color-warning-soft)",
    border: "var(--color-warning-border)",
  },
  off: {
    color: "var(--color-danger)",
    bg: "color-mix(in srgb, var(--color-danger) 12%, transparent)",
    border: "color-mix(in srgb, var(--color-danger) 45%, transparent)",
  },
  unknown: {
    color: "var(--color-text-secondary)",
    bg: "var(--color-surface-sunken)",
    border: "var(--color-border-strong)",
  },
};

function toneLabel(result) {
  if (result.tone === "good") return result.progress >= 1 ? "Reached" : "On track";
  if (result.tone === "close") return "Getting there";
  if (result.tone === "off") return "Off track";
  return "Needs info";
}

function Ring({ progress, color, size = 92 }) {
  const stroke = size / 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.round(progress * 100);
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`${pct}% of the goal`}
      style={{ flexShrink: 0 }}
    >
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-track)" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${c * progress} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text
        x="50%"
        y="50%"
        dominantBaseline="central"
        textAnchor="middle"
        fill="var(--color-text)"
        fontSize={size / 4.2}
        fontWeight="800"
      >
        {pct}%
      </text>
    </svg>
  );
}

function Pill({ result }) {
  const tone = TONES[result.tone];
  return (
    <span
      style={{
        fontSize: 12,
        fontWeight: 700,
        padding: "4px 10px",
        borderRadius: 999,
        color: tone.color,
        border: `1px solid ${tone.border}`,
        background: "var(--color-surface)",
        whiteSpace: "nowrap",
      }}
    >
      {toneLabel(result)}
    </span>
  );
}

function Stat({ label, value }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>{label}</div>
      <div style={{ fontSize: 15, fontWeight: 700, marginTop: 2, overflowWrap: "anywhere" }}>{value || "—"}</div>
    </div>
  );
}

function Milestones({ milestones, color }) {
  return (
    <div style={{ position: "relative", margin: "18px 6px 4px" }}>
      <div style={{ height: 4, borderRadius: 4, background: "var(--color-track)" }} />
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          height: 4,
          borderRadius: 4,
          background: color,
          width: `${Math.round((milestones.filter((m) => m.reached).length / milestones.length) * 100)}%`,
        }}
      />
      {milestones.map((m) => (
        <div
          key={m.at}
          style={{
            position: "absolute",
            top: -5,
            left: `calc(${m.at * 100}% - 7px)`,
            width: 14,
            height: 14,
            borderRadius: 999,
            background: m.reached ? color : "var(--color-surface)",
            border: `2px solid ${m.reached ? color : "var(--color-border-strong)"}`,
          }}
          title={`${m.at * 100}%`}
        />
      ))}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontSize: 11, color: "var(--color-text-muted)" }}>
        <span>Start</span>
        <span>25%</span>
        <span>50%</span>
        <span>75%</span>
        <span>Goal</span>
      </div>
    </div>
  );
}

export default function GoalCard({ result, compact = false, mini = false, to, actions, sample = false, extra }) {
  const tone = TONES[result.tone];
  const { type } = result;

  // mini: a small tile for Home: ring, name, where it stands.
  if (mini) {
    const tile = (
      <>
        <Ring progress={result.progress} color={tone.color} size={56} />
        <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
          <strong style={{ fontSize: 14.5, lineHeight: 1.3 }}>
            {type.name}
            {sample && (
              <span style={{ fontSize: 11, fontWeight: 600, color: "var(--color-text-muted)", marginLeft: 6 }}>Sample</span>
            )}
          </strong>
          <span style={{ fontSize: 12.5, fontWeight: 700, color: tone.color }}>{toneLabel(result)}</span>
          <span className="num" style={{ fontSize: 12.5, color: "var(--color-text-secondary)", overflowWrap: "anywhere" }}>
            Now {result.now} · Goal {result.target}
          </span>
        </span>
      </>
    );
    const style = {
      display: "grid",
      gridTemplateColumns: "56px minmax(0,1fr)",
      gap: 12,
      alignItems: "center",
      padding: 12,
      borderRadius: 16,
      border: `1px solid ${tone.border}`,
      background: tone.bg,
      color: "inherit",
      textDecoration: "none",
    };
    return to ? (
      <Link to={to} style={style}>
        {tile}
      </Link>
    ) : (
      <div style={style}>{tile}</div>
    );
  }

  const shell = {
    display: "grid",
    gap: compact ? 10 : 14,
    padding: compact ? 16 : 18,
    borderRadius: 18,
    border: `1px solid ${tone.border}`,
    background: tone.bg,
    color: "inherit",
    textDecoration: "none",
  };

  const body = (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
        <strong style={{ fontSize: compact ? 16 : 18 }}>
          <Icon name={type.icon} size="1.05em" className="icon-text" />
          {type.name}
          {sample && (
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--color-text-muted)", marginLeft: 8 }}>Sample</span>
          )}
        </strong>
        <Pill result={result} />
      </div>

      {/* Ring beside the one-line status; figures in a row underneath. */}
      <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
        <Ring progress={result.progress} color={tone.color} size={compact ? 72 : 92} />
        <div style={{ fontSize: compact ? 14 : 15, lineHeight: 1.5, color: result.tone === "off" ? tone.color : "var(--color-text)", minWidth: 0 }}>
          {result.status}
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: compact ? "1fr 1fr" : "repeat(3,minmax(0,1fr))",
          gap: 10,
          paddingTop: 12,
          borderTop: `1px solid ${tone.border}`,
        }}
      >
        <Stat label="Now" value={result.now} />
        <Stat label="Goal" value={result.target} />
        {!compact && <Stat label={type.id === "debtfree" ? "Paid off" : "To go"} value={result.gap} />}
      </div>

      {!compact && (
        <>
          <Milestones milestones={result.milestones} color={tone.color} />
          {result.details.map((d) => (
            <div key={d.text} style={{ display: "flex", gap: 8, alignItems: "baseline", fontSize: 13, color: "var(--color-text-secondary)" }}>
              <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 99, background: TONES[d.tone].color, flexShrink: 0, transform: "translateY(-1px)" }} />
              <span>{d.text}</span>
            </div>
          ))}
          {extra}
          {actions}
        </>
      )}
    </>
  );

  return to ? (
    <Link to={to} style={shell}>
      {body}
    </Link>
  ) : (
    <section style={shell}>{body}</section>
  );
}
