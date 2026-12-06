
import { Outlet } from "react-router-dom";

import AdminSidebar from "./AdminSidebar.jsx";
import AdminNavbar from "./AdminNavbar.jsx";

import "../styles/Admin.css";

export default function AdminLayout() {
  return (
    <div className="admin-layout">

      {/* Left Sidebar */}
      <AdminSidebar />

      {/* Right Content Area */}
      <div className="admin-main">

        {/* Top Navbar */}
        <AdminNavbar />

        {/* Selected Admin Page */}
        <main className="admin-content">
          <Outlet />
        </main>

      </div>

    </div>
  );
}
