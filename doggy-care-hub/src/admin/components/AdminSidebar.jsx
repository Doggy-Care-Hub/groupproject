
import { NavLink, Link } from "react-router-dom";
import "../styles/Admin.css";

const menuItems = [
  {
    title: "Dashboard",
    path: "/admin/dashboard",
    icon: "▦",
  },
  {
    title: "Manage Users",
    path: "/admin/users",
    icon: "♙",
  },
  {
    title: "Dog Breeds",
    path: "/admin/breeds",
    icon: "🐕",
  },
  {
    title: "Vaccinations",
    path: "/admin/vaccinations",
    icon: "✚",
  },
  {
    title: "Nutrition",
    path: "/admin/nutrition",
    icon: "♡",
  },
  {
    title: "Health Information",
    path: "/admin/health",
    icon: "♥",
  },
  {
    title: "Preventive Care",
    path: "/admin/preventive-care",
    icon: "✿",
  },
  /*{
    title: "System Content",
    path: "/admin/content",
    icon: "▤",
  },*/
];

export default function AdminSidebar() {
  return (
    <aside className="admin-sidebar">
      <Link to="/admin/dashboard" className="admin-brand">
        <span className="admin-brand-icon">🐾</span>

        <span>
          Doggy<span className="admin-brand-accent">Care</span>Hub
          <small>ADMIN PANEL</small>
        </span>
      </Link>

      <div className="admin-menu-heading">
        MAIN MENU
      </div>

      <nav className="admin-menu">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              isActive ? "admin-menu-link active" : "admin-menu-link"
            }
          >
            <span className="admin-menu-icon">{item.icon}</span>
            <span>{item.title}</span>
          </NavLink>
        ))}
      </nav>

      <div className="admin-sidebar-bottom">
        <Link to="/admin/login" className="admin-logout-link">
          <span className="admin-menu-icon">↪</span>
          <span>Logout</span>
        </Link>
      </div>
    </aside>
  );
}
