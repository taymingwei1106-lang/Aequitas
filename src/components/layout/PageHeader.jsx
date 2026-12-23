import { Link } from "react-router-dom";

/*
 * The top of every page, as on Home: an optional back link, a large title,
 * something on the right (a status, a button), and a line or two under it.
 */
export default function PageHeader({ back, title, icon, aside, children }) {
  return (
    <header className="home-brief page-head">
      {back && (
        <Link to={back.to} className="page-back">
          ← {back.label}
        </Link>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
        <h1 style={{ minWidth: 0 }}>
          {icon}
          {title}
        </h1>
        {aside && <div style={{ flexShrink: 0 }}>{aside}</div>}
      </div>
      {children && <div className="page-head-sub">{children}</div>}
    </header>
  );
}
