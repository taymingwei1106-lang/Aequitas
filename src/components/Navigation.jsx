import { NavLink, useLocation } from "react-router-dom";

import NavIcon from "./icons/NavIcon";

/*
 * Bottom bar on phones, a rail on the left on wide screens: five places. Guides and Decision Lab open from Tools, so
 * Tools stays highlighted while they are open.
 */
const items = [
  { to: "/home", icon: "home", label: "Home", also: ["/goals"] },
  { to: "/portfolio", icon: "portfolio", label: "Portfolio", also: ["/property"] },
  { to: "/add", icon: "add", label: "Add" },
  { to: "/calculator", icon: "tools", label: "Tools", also: ["/guides", "/decision-lab", "/buying"] },
  { to: "/settings", icon: "settings", label: "Settings", also: ["/plans"] },
];

export default function Navigation() {
  const { pathname } = useLocation();

  return (
    <nav className="bottom-nav" aria-label="Main">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) => {
            const active = isActive || (item.also || []).some((path) => pathname.startsWith(path));
            return `nav-item ${active ? "active" : ""}`;
          }}
        >
          <span className="nav-icon">
            <NavIcon name={item.icon} />
          </span>
          <span className="nav-label">{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
