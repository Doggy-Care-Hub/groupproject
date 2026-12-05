
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
} from "react-router-dom";

// =====================================
// PUBLIC PAGES
// =====================================

import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";

// =====================================
// USER PAGES
// =====================================

import Dashboard from "./pages/Dashboard.jsx";
import Dogs from "./pages/Dogs.jsx";
import Breeds from "./pages/Breeds.jsx";
import Vaccinations from "./pages/Vaccinations.jsx";
import Reminders from "./pages/Reminders";
import Nutrition from "./pages/Nutrition";
import HealthHistory from "./pages/HealthHistory.jsx";
import CareGuidance from "./pages/CareGuidance.jsx";
import Assistant from "./pages/Assistant.jsx";
import Profile from "./pages/Profile.jsx";

// User Layout
import WorkspaceLayout from "./components/WorkspaceLayout.jsx";

// =====================================
// ADMIN PAGES AND COMPONENTS
// =====================================

import AdminLogin from "./admin/pages/AdminLogin.jsx";
import AdminDashboard from "./admin/pages/AdminDashboard.jsx";
import ManageUsers from "./admin/pages/ManageUsers.jsx";
import ManageBreeds from "./admin/pages/ManageBreeds.jsx";
import ManageVaccinations from "./admin/pages/ManageVaccinations.jsx";
import ManageNutrition from "./admin/pages/ManageNutrition.jsx";
import ManageHealth from "./admin/pages/ManageHealth.jsx";
import ManagePreventiveCare from "./admin/pages/ManagePreventiveCare.jsx";
import ManageSystemContent from "./admin/pages/ManageSystemContent.jsx";
import AdminRegister from "./admin/pages/AdminRegister.jsx";

// Admin Layout
import AdminLayout from "./admin/components/AdminLayout.jsx";

// =====================================
// GLOBAL STYLES
// =====================================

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

          {/* These links direct visitors to User Login */}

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


  // User Workspace Paths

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


  // Check whether current page is a User Workspace page

  const isWorkspace = workspacePaths.some(
    (path) =>
      pathname === path || pathname.startsWith(`${path}/`)
  );


  // Check whether current page is an Admin page

  const isAdmin = pathname.startsWith("/admin");


  // Show Public Layout only on Public pages

  const showPublicLayout = !isWorkspace && !isAdmin;


  return (
    <>

      {/* PUBLIC NAVIGATION */}

      {showPublicLayout && <PublicNavigation />}


      <Routes>


        {/* =====================================
            PUBLIC PAGES
        ===================================== */}

        <Route
          path="/"
          element={<Home />}
        />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />


        {/* =====================================
            USER WORKSPACE PAGES
        ===================================== */}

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


        {/* =====================================
            ADMIN PAGES
        ===================================== */}

        {/* Admin Login - Standalone Page */}

        <Route path="/admin/login" element={<AdminLogin />} />
<Route path="/admin/register" element={<AdminRegister />} />


        {/* Admin Pages - With Admin Layout */}

        <Route element={<AdminLayout />}>

          <Route
            path="/admin/dashboard"
            element={<AdminDashboard />}
          />

          <Route
            path="/admin/users"
            element={<ManageUsers />}
          />

          <Route
            path="/admin/breeds"
            element={<ManageBreeds />}
          />

          <Route
            path="/admin/vaccinations"
            element={<ManageVaccinations />}
          />

          <Route
            path="/admin/nutrition"
            element={<ManageNutrition />}
          />

          <Route
            path="/admin/health"
            element={<ManageHealth />}
          />

          <Route
            path="/admin/preventive-care"
            element={<ManagePreventiveCare />}
          />

          <Route
            path="/admin/content"
            element={<ManageSystemContent />}
          />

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


      {/* PUBLIC FOOTER */}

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
