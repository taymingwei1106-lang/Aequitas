import { NavLink, useLocation } from "react-router-dom";

/*
 * Bottom bar: five places. Guides and Decision Lab open from Tools, so
 * Tools stays highlighted while they are open.
 */
const items = [
  { to: "/home", icon: "🏠", label: "Home" },
  { to: "/portfolio", icon: "📁", label: "Portfolio", also: ["/property"] },
  { to: "/add", icon: "➕", label: "Add" },
  { to: "/calculator", icon: "🧮", label: "Tools", also: ["/guides", "/decision-lab"] },
  { to: "/settings", icon: "⚙️", label: "Settings", also: ["/plans"] },
];

export default function Navigation() {
  const { pathname } = useLocation();

  return (
    <nav className="bottom-nav">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) => {
            const active = isActive || (item.also || []).some((path) => pathname.startsWith(path));
            return `nav-item ${active ? "active" : ""}`;
          }}
        >
          <span className="nav-icon">{item.icon}</span>
          <span className="nav-label">{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
