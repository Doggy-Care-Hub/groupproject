import { useState } from "react";
import { Link } from "react-router-dom";
import "../styles/Admin.css";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    // Firebase Admin Authentication will be connected in a later step.
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-brand">
          <div className="admin-login-logo">🐾</div>
          <h1>DoggyCareHub</h1>
          <p>Administration Portal</p>
        </div>

        <div className="admin-login-heading">
          <h2>Welcome Back!</h2>
          <p>Sign in to access the admin dashboard.</p>
        </div>

        <form onSubmit={handleSubmit} className="admin-login-form">
          <div className="admin-form-group">
            <label htmlFor="admin-email">Email Address</label>
            <input
              id="admin-email"
              type="email"
              placeholder="Enter your admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="admin-form-group">
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="admin-login-button">
            Sign In
          </button>
        </form>

        <p className="admin-auth-switch">
          Don't have an account?{" "}
          <Link to="/admin/register">Register</Link>
        </p>

        <div className="admin-login-footer">
          <Link to="/">← Back to Home</Link>
          <p>DoggyCareHub Admin Portal</p>
        </div>
      </div>
    </div>
  );
}
