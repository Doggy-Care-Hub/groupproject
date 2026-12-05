
import { useMemo, useState } from "react";
import "../styles/Admin.css";

const initialUsers = [
  {
    id: 1,
    name: "Demo User 01",
    email: "user01@example.com",
    dogs: 2,
    joined: "2026-11-10",
    status: "Active",
  },
  {
    id: 2,
    name: "Demo User 02",
    email: "user02@example.com",
    dogs: 1,
    joined: "2026-11-12",
    status: "Active",
  },
  {
    id: 3,
    name: "Demo User 03",
    email: "user03@example.com",
    dogs: 0,
    joined: "2026-11-15",
    status: "Inactive",
  },
  {
    id: 4,
    name: "Demo User 04",
    email: "user04@example.com",
    dogs: 3,
    joined: "2026-11-18",
    status: "Active",
  },
  {
    id: 5,
    name: "Demo User 05",
    email: "user05@example.com",
    dogs: 1,
    joined: "2026-11-20",
    status: "Active",
  },
];

export default function ManageUsers() {
  const [users, setUsers] = useState(initialUsers);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedUser, setSelectedUser] = useState(null);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch =
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || user.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [users, searchTerm, statusFilter]);

  const activeCount = users.filter(
    (user) => user.status === "Active"
  ).length;

  const inactiveCount = users.filter(
    (user) => user.status === "Inactive"
  ).length;

  const toggleUserStatus = (userId) => {
    setUsers((currentUsers) =>
      currentUsers.map((user) =>
        user.id === userId
          ? {
              ...user,
              status: user.status === "Active" ? "Inactive" : "Active",
            }
          : user
      )
    );
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1>Manage Users</h1>
          <p>View and manage Doggy Care Hub user accounts.</p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="admin-user-summary">
        <div className="admin-user-summary-card">
          <div className="admin-user-summary-icon">👥</div>
          <div>
            <p>Total Users</p>
            <h2>{users.length}</h2>
          </div>
        </div>

        <div className="admin-user-summary-card">
          <div className="admin-user-summary-icon active">✓</div>
          <div>
            <p>Active Users</p>
            <h2>{activeCount}</h2>
          </div>
        </div>

        <div className="admin-user-summary-card">
          <div className="admin-user-summary-icon inactive">−</div>
          <div>
            <p>Inactive Users</p>
            <h2>{inactiveCount}</h2>
          </div>
        </div>
      </div>

      {/* Users table */}
      <div className="admin-users-card">
        <div className="admin-users-toolbar">
          <div>
            <h2>User Accounts</h2>
            <p>Search and filter registered users.</p>
          </div>

          <div className="admin-users-filters">
            <input
              type="search"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Search users"
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter users by status"
            >
              <option value="All">All Users</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="admin-users-table-wrapper">
          <table className="admin-users-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Dogs</th>
                <th>Joined Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredUsers.length > 0 ? (
                filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="admin-user-info">
                        <div className="admin-user-avatar">
                          {user.name.charAt(0)}
                        </div>
                        <div>
                          <strong>{user.name}</strong>
                          <span>{user.email}</span>
                        </div>
                      </div>
                    </td>

                    <td>{user.dogs}</td>
                    <td>{user.joined}</td>

                    <td>
                      <span
                        className={`admin-user-status ${
                          user.status === "Active" ? "active" : "inactive"
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>

                    <td>
                      <div className="admin-user-actions">
                        <button
                          className="admin-view-button"
                          onClick={() => setSelectedUser(user)}
                        >
                          View
                        </button>

                        <button
                          className="admin-status-button"
                          onClick={() => toggleUserStatus(user.id)}
                        >
                          {user.status === "Active"
                            ? "Deactivate"
                            : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="admin-users-empty">
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="admin-users-footer">
          Showing {filteredUsers.length} of {users.length} users
        </div>
      </div>

      {/* User details popup */}
      {selectedUser && (
        <div
          className="admin-modal-overlay"
          onClick={() => setSelectedUser(null)}
        >
          <div
            className="admin-user-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="admin-modal-close"
              onClick={() => setSelectedUser(null)}
              aria-label="Close user details"
            >
              ×
            </button>

            <div className="admin-user-modal-avatar">
              {selectedUser.name.charAt(0)}
            </div>

            <h2>{selectedUser.name}</h2>
            <p className="admin-user-modal-email">{selectedUser.email}</p>

            <div className="admin-user-detail-list">
              <div>
                <span>Number of Dogs</span>
                <strong>{selectedUser.dogs}</strong>
              </div>
              <div>
                <span>Joined Date</span>
                <strong>{selectedUser.joined}</strong>
              </div>
              <div>
                <span>Account Status</span>
                <strong>{selectedUser.status}</strong>
              </div>
            </div>

            <button
              className="admin-modal-done"
              onClick={() => setSelectedUser(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      <p className="admin-demo-notice">
        Demo data only — user information and account status changes are not
        connected to Firebase yet.
      </p>
    </div>
  );
}
