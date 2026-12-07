import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase";
import "../styles/Admin.css";

export default function AdminDashboard() {
  const [counts, setCounts] = useState({
    users: "--",
    dogs: "--",
    breeds: "--",
    vaccinations: "--",
  });

  useEffect(() => {
    let isMounted = true;

    const loadDashboardCounts = async () => {
      try {
        const usersSnapshot = await getDocs(collection(db, "users"));
        const regularUsers = usersSnapshot.docs.filter(
          (userDocument) => userDocument.data().role === "user"
        );

        const dogSnapshots = await Promise.all(
          regularUsers.map((userDocument) =>
            getDocs(collection(db, "users", userDocument.id, "dogs"))
          )
        );

        const [breedsSnapshot, vaccinationRecordsSnapshot] = await Promise.all([
          getDocs(collection(db, "breeds")),
          getDocs(collection(db, "vaccinationRecords")).catch((error) => {
            console.error("Admin access to vaccination records is not enabled yet:", error);
            return null;
          }),
        ]);

        if (isMounted) {
          setCounts({
            users: regularUsers.length,
            dogs: dogSnapshots.reduce((total, snapshot) => total + snapshot.size, 0),
            breeds: breedsSnapshot.size,
            vaccinations: vaccinationRecordsSnapshot?.size ?? "--",
          });
        }
      } catch (error) {
        console.error("Unable to load Admin Dashboard data from Firestore:", error);
      }
    };

    loadDashboardCounts();
    return () => {
      isMounted = false;
    };
  }, []);

  const summaryCards = [
    {
      title: "Registered Users",
      value: counts.users,
      description: "Total user accounts",
      icon: "♙",
      color: "blue",
    },
    {
      title: "Registered Dogs",
      value: counts.dogs,
      description: "Total dog profiles",
      icon: "🐕",
      color: "green",
    },
    {
      title: "Dog Breeds",
      value: counts.breeds,
      description: "Available breed records",
      icon: "🐾",
      color: "orange",
    },
    {
      title: "Vaccination Records",
      value: counts.vaccinations,
      description: "Total vaccination records",
      icon: "✚",
      color: "purple",
    },
  ];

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
