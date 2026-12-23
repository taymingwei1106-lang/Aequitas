import { Link, useNavigate } from "react-router-dom";

import { removeSample } from "../services/sampleProperty";
import Icon from "../components/icons/Icon";

/*
 * Shown wherever the sample property appears: says the figures are made up,
 * and removes the sample (and everything it created) in one tap.
 */
export default function SampleBanner({ showAdd = false, style }) {
  const navigate = useNavigate();

  function remove() {
    removeSample();
    navigate("/home");
    // Pages read storage on load; a reload makes every figure drop the sample at once.
    window.location.reload();
  }

  return (
    <div
      role="status"
      style={{
        padding: "12px 14px",
        borderRadius: 14,
        border: "1px dashed var(--color-primary)",
        background: "var(--color-primary-soft)",
        display: "flex",
        gap: 12,
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        ...style,
      }}
    >
      <span style={{ fontSize: 14, lineHeight: 1.5, flex: "1 1 220px" }}>
        <strong><Icon name="flask" size="1.15em" className="icon-text" />Sample property.</strong> Made-up figures to explore with. Nothing here is real.
      </span>
      <span style={{ display: "flex", gap: 14, alignItems: "center" }}>
        {showAdd && (
          <Link to="/add" style={{ fontSize: 14, fontWeight: 600, color: "var(--color-link)" }}>
            Add your own
          </Link>
        )}
        <button
          type="button"
          onClick={remove}
          style={{
            background: "none",
            border: "none",
            padding: 0,
            fontSize: 14,
            fontWeight: 600,
            color: "var(--color-text-secondary)",
            cursor: "pointer",
          }}
        >
          Remove sample
        </button>
      </span>
    </div>
  );
}
