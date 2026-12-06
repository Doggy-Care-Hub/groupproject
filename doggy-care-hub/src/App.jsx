
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
  Navigate,
} from "react-router-dom";

// Public pages
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";

// User pages
import Dashboard from "./pages/Dashboard.jsx";
import Dogs from "./pages/Dogs.jsx";
import Breeds from "./pages/Breeds.jsx";
import Vaccinations from "./pages/Vaccinations.jsx";
import Reminders from "./pages/Reminders.jsx";
import Nutrition from "./pages/Nutrition.jsx";
import HealthHistory from "./pages/HealthHistory.jsx";
import CareGuidance from "./pages/CareGuidance.jsx";
import Assistant from "./pages/Assistant.jsx";
import Profile from "./pages/Profile.jsx";

// User authentication and layout
import RequireAuth from "./components/RequireAuth.jsx";
import WorkspaceLayout from "./components/WorkspaceLayout.jsx";

// Admin authentication and layout
import RequireAdmin from "./components/RequireAdmin.jsx";
import AdminLayout from "./admin/components/AdminLayout.jsx";

// Admin pages
import AdminLogin from "./admin/pages/AdminLogin.jsx";
import AdminDashboard from "./admin/pages/AdminDashboard.jsx";
import ManageUsers from "./admin/pages/ManageUsers.jsx";
import ManageBreeds from "./admin/pages/ManageBreeds.jsx";
import ManageVaccinations from "./admin/pages/ManageVaccinations.jsx";
import ManageNutrition from "./admin/pages/ManageNutrition.jsx";
import ManageHealth from "./admin/pages/ManageHealth.jsx";
import ManagePreventiveCare from "./admin/pages/ManagePreventiveCare.jsx";
import ManageSystemContent from "./admin/pages/ManageSystemContent.jsx";

import "./index.css";

// =====================================
// PUBLIC NAVIGATION
// =====================================

function PublicNavigation() {
  return (
    <header className="site-header">

      <Link className="brand" to="/">
        <span className="brand-mark">🐾</span>

        <span>
          Doggy<span className="brand-accent">Care</span>Hub
        </span>
      </Link>

      <nav className="main-nav" aria-label="Main navigation">
        <Link to="/">Home</Link>
        <a href="/#features">Features</a>
        <a href="/#about">About</a>
      </nav>

      <div className="header-actions">

        <Link className="login-link" to="/login">
          Log in
        </Link>

        <Link
          className="button button-small button-primary"
          to="/register"
        >
          Get Started
        </Link>

      </div>

    </header>
  );
}

// =====================================
// PUBLIC FOOTER
// =====================================

function PublicFooter() {
  return (
    <footer className="site-footer" id="about">

      <div className="footer-main">

        {/* Brand Section */}

        <div className="footer-brand-section">

          <Link className="brand footer-brand" to="/">
            <span className="brand-mark">🐾</span>

            <span>
              Doggy<span className="brand-accent">Care</span>Hub
            </span>
          </Link>

          <p>
            Helping dog owners make everyday care simpler,
            healthier, and more organized.
          </p>

        </div>

        {/* Explore Section */}

        <div className="footer-links-section">

          <h3>Explore</h3>

          <Link to="/">Home</Link>
          <a href="/#features">Features</a>
          <Link to="/login">Log in</Link>
          <Link to="/register">Create an account</Link>

        </div>

        {/* Dog Care Section */}

        <div className="footer-links-section">

          <h3>Your Dog's Care</h3>

          <Link to="/login">My Dogs</Link>
          <Link to="/login">Dog Breeds</Link>
          <Link to="/login">Vaccinations</Link>
          <Link to="/login">Dashboard</Link>

        </div>

        {/* Purpose Section */}

        <div className="footer-note-section">

          <h3>Our Purpose</h3>

          <p>
            One convenient place to organize your dog's profiles,
            vaccination records, reminders, and general care guidance.
          </p>

          <small>
            General information does not replace professional veterinary advice.
          </small>

        </div>

      </div>

      {/* Footer Bottom */}

      <div className="footer-bottom">

        <p>
          © {new Date().getFullYear()} Doggy Care Hub. All rights reserved.
        </p>

        <span>
          Made with care for every furry friend.
        </span>

      </div>

    </footer>
  );
}

// =====================================
// APP CONTENT
// =====================================

function AppContent() {

  const { pathname } = useLocation();

  // User workspace routes
  const workspacePaths = [
    "/dashboard",
    "/dogs",
    "/breeds",
    "/vaccinations",
    "/reminders",
    "/nutrition",
    "/health-history",
    "/care-guidance",
    "/assistant",
    "/profile",
  ];

  // Check whether current page is a user workspace page
  const isWorkspace = workspacePaths.some(
    (path) =>
      pathname === path || pathname.startsWith(`${path}/`)
  );

  // Check whether current page is an admin page
  const isAdminPath =
    pathname === "/admin" || pathname.startsWith("/admin/");

  // Show public layout only on public pages
  const showPublicLayout = !isWorkspace && !isAdminPath;

  return (
    <>

      {/* Public Navigation */}

      {showPublicLayout && <PublicNavigation />}

      <Routes>

        {/* =====================================
            PUBLIC PAGES
        ===================================== */}

        <Route path="/" element={<Home />} />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        {/* =====================================
            ADMIN AUTHENTICATION
        ===================================== */}

        <Route
          path="/admin/login"
          element={<AdminLogin />}
        />

        {/* =====================================
            PROTECTED ADMIN ROUTES
        ===================================== */}

        <Route element={<RequireAdmin />}>

          <Route path="/admin" element={<AdminLayout />}>

            {/* Default Admin Dashboard */}

            <Route
              index
              element={
                <Navigate
                  to="/admin/dashboard"
                  replace
                />
              }
            />

            {/* Admin Dashboard */}

            <Route
              path="dashboard"
              element={<AdminDashboard />}
            />

            {/* User Management */}

            <Route
              path="users"
              element={<ManageUsers />}
            />

            {/* Dog Breed Management */}

            <Route
              path="breeds"
              element={<ManageBreeds />}
            />

            {/* Vaccination Management */}

            <Route
              path="vaccinations"
              element={<ManageVaccinations />}
            />

            {/* Nutrition Management */}

            <Route
              path="nutrition"
              element={<ManageNutrition />}
            />

            {/* Health Information Management */}

            <Route
              path="health"
              element={<ManageHealth />}
            />

            {/* Preventive Care Management */}

            <Route
              path="preventive-care"
              element={<ManagePreventiveCare />}
            />

            {/* System Content Management */}

            <Route
              path="content"
              element={<ManageSystemContent />}
            />

          </Route>

        </Route>

        {/* =====================================
            PROTECTED USER WORKSPACE ROUTES
        ===================================== */}

        <Route element={<RequireAuth />}>

          <Route element={<WorkspaceLayout />}>

            <Route
              path="/dashboard"
              element={<Dashboard />}
            />

            <Route
              path="/dogs"
              element={<Dogs />}
            />

            <Route
              path="/breeds"
              element={<Breeds />}
            />

            <Route
              path="/vaccinations"
              element={<Vaccinations />}
            />

            <Route
              path="/reminders"
              element={<Reminders />}
            />

            <Route
              path="/nutrition"
              element={<Nutrition />}
            />

            <Route
              path="/health-history"
              element={<HealthHistory />}
            />

            <Route
              path="/care-guidance"
              element={<CareGuidance />}
            />

            <Route
              path="/assistant"
              element={<Assistant />}
            />

            <Route
              path="/profile"
              element={<Profile />}
            />

          </Route>

        </Route>

        {/* =====================================
            PAGE NOT FOUND
        ===================================== */}

        <Route
          path="*"
          element={
            <main className="auth-page">

              <section className="auth-card">

                <h1>Page not found</h1>

                <p className="auth-description">
                  The page you requested does not exist.
                </p>

                <Link
                  className="button button-primary"
                  to="/"
                >
                  Return Home
                </Link>

              </section>

            </main>
          }
        />

      </Routes>

      {/* Public Footer */}

      {showPublicLayout && <PublicFooter />}

    </>
  );
}

// =====================================
// MAIN APP
// =====================================

export default function App() {

  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );

}
