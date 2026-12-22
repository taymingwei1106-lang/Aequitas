import { Link, useParams } from "react-router-dom";

import { cheapestPlanWith, FEATURES } from "../../data/plans";
import usePlan from "../../hooks/usePlan";

/*
 * Wraps a whole page that belongs to a paid feature. On a plan without
 * the feature it shows what the page does and which plan includes it,
 * instead of the page.
 */
export default function PlanGate({ feature, children }) {
  const { can } = usePlan();
  const { id } = useParams();

  if (can(feature)) return children;

  const info = FEATURES[feature];
  const plan = cheapestPlanWith(feature);

  return (
    <div className="page-container" style={{ maxWidth: 560 }}>
      <div className="card" style={{ display: "grid", gap: 12, marginTop: 40 }}>
        <div className="card-label">{plan.name.toUpperCase()} AND UP</div>
        <h1 style={{ margin: 0, fontSize: 24 }}>{info.name} is part of {plan.name} and Pro</h1>
        <p className="page-subtitle" style={{ margin: 0 }}>
          {info.description}
        </p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 6 }}>
          <Link to="/plans" className="primary-button" style={{ width: "auto", display: "inline-block", textDecoration: "none" }}>
            Compare plans
          </Link>
          <Link
            to={id ? `/property/${id}` : "/home"}
            className="btn-secondary"
            style={{ display: "inline-block", padding: "14px 18px", borderRadius: 14, textDecoration: "none", fontWeight: 600 }}
          >
            {id ? "Back to property" : "Back to home"}
          </Link>
        </div>
      </div>
    </div>
  );
}
