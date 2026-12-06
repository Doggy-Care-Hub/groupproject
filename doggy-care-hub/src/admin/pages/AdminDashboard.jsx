import "../styles/Admin.css";

const summaryCards = [
  {
    title: "Registered Users",
    value: "--",
    description: "Total user accounts",
    icon: "♙",
    color: "blue",
  },
  {
    title: "Registered Dogs",
    value: "--",
    description: "Total dog profiles",
    icon: "🐕",
    color: "green",
  },
  {
    title: "Dog Breeds",
    value: "--",
    description: "Available breed records",
    icon: "🐾",
    color: "orange",
  },
  {
    title: "Vaccination Records",
    value: "--",
    description: "Total vaccination records",
    icon: "✚",
    color: "purple",
  },
];

export default function AdminDashboard() {
  return (
    <div className="admin-dashboard">

      {/* Welcome Section */}
      <section className="admin-welcome">
        <div>
          <h1>Welcome to Admin Dashboard 👋</h1>
          <p>
            Manage Doggy Care Hub and monitor your system
            activities from one place.
          </p>
        </div>
      </section>

      {/* Summary Cards */}
      <section className="admin-summary-grid">

        {summaryCards.map((card) => (
          <div className="admin-summary-card" key={card.title}>

            <div className={`summary-icon ${card.color}`}>
              {card.icon}
            </div>

            <div className="summary-details">
              <p>{card.title}</p>
              <h2>{card.value}</h2>
              <span>{card.description}</span>
            </div>

          </div>
        ))}

      </section>

      {/* Dashboard Information */}
      <section className="admin-dashboard-grid">

        {/* Breed Overview */}
        <div className="admin-dashboard-card">
          <div className="admin-card-header">
            <h3>Dog Profiles by Breed</h3>
          </div>

          <div className="admin-empty-state">
            <span>🐕</span>
            <h4>No statistics available</h4>
            <p>
              Breed statistics will appear here
              when dog profile data is available.
            </p>
          </div>
        </div>

        {/* Vaccination Overview */}
        <div className="admin-dashboard-card">
          <div className="admin-card-header">
            <h3>Vaccination & Reminders</h3>
          </div>

          <div className="admin-vaccination-summary">

            <div className="vaccination-summary-item">
              <span className="vaccination-dot upcoming"></span>
              <span>Upcoming Vaccinations</span>
              <strong>--</strong>
            </div>

            <div className="vaccination-summary-item">
              <span className="vaccination-dot due"></span>
              <span>Due Vaccinations</span>
              <strong>--</strong>
            </div>

            <div className="vaccination-summary-item">
              <span className="vaccination-dot completed"></span>
              <span>Completed Records</span>
              <strong>--</strong>
            </div>

          </div>

        </div>

      </section>

      {/* System Activity */}
      <section className="admin-dashboard-card admin-activity-card">

        <div className="admin-card-header">
          <h3>System Activity</h3>
        </div>

        <div className="admin-empty-state">
          <span>📊</span>
          <h4>No activity available</h4>
          <p>
            System activity information will appear
            here when activity tracking is implemented.
          </p>
        </div>

      </section>

    </div>
  );
}
