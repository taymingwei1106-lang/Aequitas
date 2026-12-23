import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import GoalCard from "../components/goals/GoalCard";
import PayExtra from "../components/goals/PayExtra";
import MoneyInput from "../components/MoneyInput";
import UpgradeNotice from "../components/plans/UpgradeNotice";
import usePlan from "../hooks/usePlan";
import { cheapestPlanAllowing } from "../data/plans";
import { deleteGoal, getGoals, saveGoal } from "../services/goalStorage";
import { getPausedGoalIds } from "../services/propertyAccess";
import { getProperties } from "../services/storage";
import { evaluateGoal, GOAL_ORDER, GOAL_TYPES } from "../utils/goals";
import Icon from "../components/icons/Icon";
import PageHeader from "../components/layout/PageHeader";

/*
 * Goals: what the owner is building towards, and how far along they are.
 * ?add=1 opens the goal chooser; ?edit=<id> edits a goal.
 */

const thisYear = new Date().getFullYear();
const YEARS = Array.from({ length: 41 }, (_, i) => thisYear + i);

function GoalForm({ type, initial, onSave, onCancel }) {
  const [target, setTarget] = useState(initial?.target ?? "");
  const [targetYear, setTargetYear] = useState(initial?.targetYear ?? String(thisYear + 20));
  const ready = type.id === "debtfree" ? Boolean(targetYear) : Number(target) > 0;

  return (
    <section className="card" style={{ display: "grid", gap: 14 }}>
      <strong style={{ fontSize: 18 }}>
        <Icon name={type.icon} size="1.05em" className="icon-text" />
        {type.name}
      </strong>
      <p className="page-subtitle" style={{ margin: 0 }}>
        {type.pitch}
      </p>
      {type.needsYear && (
        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>{type.yearLabel}</span>
          <select value={targetYear} onChange={(e) => setTargetYear(e.target.value)} style={{ maxWidth: 220 }}>
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
      )}
      {type.count ? (
        <label style={{ display: "grid", gap: 6, maxWidth: 220 }}>
          <span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>{type.targetLabel}</span>
          <input
            inputMode="numeric"
            value={target}
            onChange={(e) => setTarget(e.target.value.replace(/[^0-9]/g, ""))}
            placeholder="e.g. 5"
          />
          <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>{type.targetHint}</span>
        </label>
      ) : (
        <div style={{ maxWidth: 280 }}>
          <MoneyInput label={type.targetLabel} value={target} onChange={setTarget} placeholder="e.g. 5,000" hint={type.targetHint} />
        </div>
      )}
      <div style={{ display: "flex", gap: 8 }}>
        <button
          type="button"
          className="primary-button"
          style={{ width: "auto" }}
          disabled={!ready}
          onClick={() => onSave({ type: type.id, target, targetYear: type.needsYear ? targetYear : "" })}
        >
          Save goal
        </button>
        <button
          type="button"
          className="btn-secondary"
          style={{ padding: "12px 18px", borderRadius: 12, fontWeight: 600, cursor: "pointer" }}
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </section>
  );
}

function Chooser({ onPick }) {
  return (
    <nav aria-label="Goal types" style={{ display: "grid", gap: 10 }}>
      {GOAL_ORDER.map((id) => {
        const type = GOAL_TYPES[id];
        return (
          <button key={id} type="button" className="row-link" style={{ borderRadius: 14, border: "1px solid var(--color-border-strong)", background: "var(--color-surface)" }} onClick={() => onPick(id)}>
            <span aria-hidden="true" className="icon-chip">
              <Icon name={type.icon} size={20} />
            </span>
            <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
              <span style={{ fontWeight: 700 }}>{type.name}</span>
              <span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>{type.pitch}</span>
            </span>
            <span aria-hidden="true" style={{ color: "var(--color-text-muted)" }}>
              ›
            </span>
          </button>
        );
      })}
    </nav>
  );
}

export default function Goals() {
  const [goals, setGoals] = useState(() => getGoals());
  const [searchParams, setSearchParams] = useSearchParams();
  const [picked, setPicked] = useState(null);
  const { plan, limit } = usePlan();
  const properties = getProperties();

  const adding = searchParams.get("add") === "1";
  const editing = goals.find((g) => g.id === searchParams.get("edit")) || null;
  const max = limit("goals");
  // A sample goal never counts towards the limit.
  const realGoals = goals.filter((g) => !g.isSample).length;
  const atLimit = realGoals >= max;
  // Goals over the plan's limit are kept but paused.
  const paused = getPausedGoalIds(goals, plan.id);

  function close() {
    setPicked(null);
    setSearchParams({});
    setGoals(getGoals());
  }

  function save(fields) {
    saveGoal(editing ? { ...editing, ...fields } : fields);
    close();
  }

  function remove(id) {
    if (!window.confirm("Remove this goal? Your property records aren't affected.")) return;
    deleteGoal(id);
    setGoals(getGoals());
  }

  const formType = editing ? GOAL_TYPES[editing.type] : picked ? GOAL_TYPES[picked] : null;
  const showChooser = (adding || goals.length === 0) && !formType && !atLimit;

  return (
    <div className="page-container">
      <PageHeader title="Goals">
        {goals.length ? "What you're building towards, and how far along you are." : "What are you building towards?"}
      </PageHeader>

      {properties.length === 0 && (
        <p className="page-subtitle" style={{ marginTop: 16 }}>
          Add a property first so progress can be worked out. <Link to="/add">Add a property</Link>
        </p>
      )}

      <div style={{ display: "grid", gap: 16, marginTop: 20 }}>
        {formType && <GoalForm type={formType} initial={editing} onSave={save} onCancel={close} />}

        {showChooser && <Chooser onPick={setPicked} />}

        {!formType &&
          goals.map((goal) =>
            paused.has(goal.id) ? (
              <PausedGoal key={goal.id} goal={goal} planName={plan.name} onRemove={() => remove(goal.id)} />
            ) : (
            <GoalCard
              key={goal.id}
              sample={goal.isSample}
              result={evaluateGoal(goal, properties)}
              extra={goal.type === "debtfree" ? <PayExtra properties={properties} targetYear={goal.targetYear} /> : null}
              actions={
                <div style={{ display: "flex", gap: 16 }}>
                  <button type="button" style={linkButton} onClick={() => setSearchParams({ edit: goal.id })}>
                    Change target
                  </button>
                  <button type="button" style={{ ...linkButton, color: "var(--color-text-secondary)" }} onClick={() => remove(goal.id)}>
                    Remove
                  </button>
                </div>
              }
            />
            ),
          )}

        {!formType && !showChooser && goals.length > 0 && !atLimit && (
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: "14px 18px", borderRadius: 14, fontWeight: 600, cursor: "pointer" }}
            onClick={() => setSearchParams({ add: "1" })}
          >
            + Add another goal
          </button>
        )}

        {!formType && atLimit && (
          <UpgradeNotice
            title={`The ${plan.name} plan tracks ${max} goal${max === 1 ? "" : "s"}`}
            planName={cheapestPlanAllowing("goals", realGoals + 1).name}
          >
            Change the target of your goal any time, or track more goals on a bigger plan.
          </UpgradeNotice>
        )}
      </div>

      <p style={{ marginTop: 20, fontSize: 12, color: "var(--color-text-muted)", lineHeight: 1.6 }}>
        Progress uses the figures in your property records. It isn&apos;t a forecast or financial advice.
      </p>
    </div>
  );
}

/* A goal kept on file but not tracked, because it's over the plan's limit. */
function PausedGoal({ goal, planName, onRemove }) {
  const type = GOAL_TYPES[goal.type];
  return (
    <div className="card" style={{ display: "grid", gap: 8, opacity: 0.85 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
        <strong style={{ fontSize: 16 }}>
          <Icon name={type?.icon} size="1.05em" className="icon-text" />
          {type?.name || "Goal"}
        </strong>
        <span
          style={{
            fontSize: 12,
            fontWeight: 700,
            padding: "3px 10px",
            borderRadius: 999,
            background: "var(--color-surface-sunken)",
            color: "var(--color-text-secondary)",
          }}
        >
          Paused
        </span>
      </div>
      <span style={{ fontSize: 13, lineHeight: 1.55, color: "var(--color-text-secondary)" }}>
        Over the {planName} plan&apos;s goal limit, so it isn&apos;t tracked right now. Its target is kept: remove
        another goal or move to a bigger plan and it picks up again.
      </span>
      <span style={{ display: "flex", gap: 16 }}>
        <Link to="/plans" style={{ ...linkButton, textDecoration: "none" }}>
          See plans
        </Link>
        <button type="button" style={{ ...linkButton, color: "var(--color-text-secondary)" }} onClick={onRemove}>
          Remove
        </button>
      </span>
    </div>
  );
}

const linkButton = {
  background: "none",
  border: "none",
  padding: 0,
  color: "var(--color-link)",
  fontWeight: 600,
  fontSize: 14,
  cursor: "pointer",
};
