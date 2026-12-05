import { useLocation } from "react-router-dom";
import "../styles/Admin.css";

const pageTitles = {
  "/admin/dashboard": "Dashboard",
  "/admin/users": "Manage Users",
  "/admin/breeds": "Manage Dog Breeds",
  "/admin/vaccinations": "Manage Vaccinations",
  "/admin/nutrition": "Manage Nutrition",
  "/admin/health": "Manage Health Information",
  "/admin/preventive-care": "Manage Preventive Care",
  "/admin/content": "Manage System Content",
};

export default function AdminNavbar() {
  const location = useLocation();

  const currentPage =
    pageTitles[location.pathname] || "Admin Panel";

  return (
    <header className="admin-navbar">
      <div className="admin-navbar-title">
        <h2>{currentPage}</h2>
        <p>Welcome back! Manage your Doggy Care Hub system.</p>
      </div>

      <div className="admin-navbar-profile">
        <div className="admin-profile-details">
          <strong>Administrator</strong>
          <span>System Admin</span>
        </div>

        <div className="admin-profile-avatar">
          A
        </div>
      </div>
    </header>
  );
}
