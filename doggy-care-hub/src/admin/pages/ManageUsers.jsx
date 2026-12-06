
import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  getDocs,
  getCountFromServer,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../../firebase";
import "../styles/Admin.css";

// Format user registration date
function formatJoinedDate(value) {
  if (!value) return "—";

  const date =
    typeof value.toDate === "function"
      ? value.toDate()
      : new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString();
}

export default function ManageUsers() {
  const [users, setUsers] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedUser, setSelectedUser] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionUserId, setActionUserId] = useState(null);

  // ==========================================
  // LOAD REGISTERED USERS FROM FIRESTORE
  // ==========================================

  useEffect(() => {
    let isMounted = true;

    async function loadUsers() {
      try {
        setLoading(true);
        setError("");

        const usersRef = collection(db, "users");
        const usersSnapshot = await getDocs(usersRef);

        // Exclude administrator accounts
        const regularUserDocs = usersSnapshot.docs.filter(
          (userDoc) => userDoc.data().role !== "admin"
        );

        const loadedUsers = await Promise.all(
          regularUserDocs.map(async (userDoc) => {
            const userData = userDoc.data();

            let dogCount = null;

            try {
              const dogsRef = collection(
                db,
                "users",
                userDoc.id,
                "dogs"
              );

              const dogsSnapshot = await getCountFromServer(dogsRef);

              dogCount = dogsSnapshot.data().count;
            } catch (dogError) {
              console.error(
                `Unable to load dogs for user ${userDoc.id}:`,
                dogError
              );
            }

            return {
              id: userDoc.id,
              name:
                userData.fullName ||
                userData.name ||
                "Unnamed User",
              email: userData.email || "No email available",
              phone: userData.phone || "Not provided",
              dogs: dogCount,
              joined: formatJoinedDate(userData.createdAt),
              status:
                userData.accountStatus === "disabled"
                  ? "Inactive"
                  : "Active",
            };
          })
        );

        if (isMounted) {
          setUsers(loadedUsers);
        }
      } catch (loadError) {
        console.error("Error loading users:", loadError);

        if (isMounted) {
          setError(
            "Unable to load users. Please check your Firebase connection and Firestore Security Rules."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadUsers();

    return () => {
      isMounted = false;
    };
  }, []);

  // ==========================================
  // SEARCH AND FILTER USERS
  // ==========================================

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        user.name.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === "All" ||
        user.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [users, searchTerm, statusFilter]);

  // ==========================================
  // SUMMARY COUNTS
  // ==========================================

  const activeCount = users.filter(
    (user) => user.status === "Active"
  ).length;

  const inactiveCount = users.filter(
    (user) => user.status === "Inactive"
  ).length;

  // ==========================================
  // ACTIVATE / DEACTIVATE USER
  // ==========================================

  async function toggleUserStatus(user) {
    const nextStatus =
      user.status === "Active" ? "disabled" : "active";

    const actionName =
      nextStatus === "disabled" ? "deactivate" : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${actionName} ${user.name}?`
    );

    if (!confirmed) return;

    try {
      setActionUserId(user.id);
      setError("");

      const userRef = doc(db, "users", user.id);

      await updateDoc(userRef, {
        accountStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });

      const displayStatus =
        nextStatus === "disabled" ? "Inactive" : "Active";

      setUsers((currentUsers) =>
        currentUsers.map((currentUser) =>
          currentUser.id === user.id
            ? {
                ...currentUser,
                status: displayStatus,
              }
            : currentUser
        )
      );

      setSelectedUser((currentSelectedUser) =>
        currentSelectedUser?.id === user.id
          ? {
              ...currentSelectedUser,
              status: displayStatus,
            }
          : currentSelectedUser
      );
    } catch (updateError) {
      console.error("Error updating user status:", updateError);

      setError(
        "Unable to update account status. Please check Firestore permissions."
      );
    } finally {
      setActionUserId(null);
    }
  }

  // ==========================================
  // USER INTERFACE
  // ==========================================

  return (
    <div className="admin-page">

      {/* Page Header */}
      <div className="admin-page-header">
        <div>
          <h1>Manage Users</h1>
          <p>
            View and manage Doggy Care Hub user accounts.
          </p>
        </div>
      </div>

      {/* Summary Cards */}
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

      {/* Error Message */}
      {error && (
        <p className="admin-auth-error" role="alert">
          {error}
        </p>
      )}

      {/* Users Table */}
      <div className="admin-users-card">

        <div className="admin-users-toolbar">

          <div>
            <h2>User Accounts</h2>
            <p>
              Search and filter registered users.
            </p>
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

        {/* Users Table */}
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

              {loading ? (
                <tr>
                  <td colSpan="5" className="admin-users-empty">
                    Loading users...
                  </td>
                </tr>
              ) : filteredUsers.length > 0 ? (
                filteredUsers.map((user) => (

                  <tr key={user.id}>

                    <td>
                      <div className="admin-user-info">

                        <div className="admin-user-avatar">
                          {user.name.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <strong>{user.name}</strong>
                          <span>{user.email}</span>
                        </div>

                      </div>
                    </td>

                    <td>{user.dogs ?? "—"}</td>

                    <td>{user.joined}</td>

                    <td>
                      <span
                        className={`admin-user-status ${
                          user.status === "Active"
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>

                    <td>
                      <div className="admin-user-actions">

                        <button
                          type="button"
                          className="admin-view-button"
                          onClick={() => setSelectedUser(user)}
                        >
                          View
                        </button>

                        <button
                          type="button"
                          className="admin-status-button"
                          disabled={actionUserId === user.id}
                          onClick={() => toggleUserStatus(user)}
                        >
                          {actionUserId === user.id
                            ? "Updating..."
                            : user.status === "Active"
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
                    {users.length === 0
                      ? "No registered users found."
                      : "No users found."}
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

      {/* User Details Modal */}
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
              type="button"
              className="admin-modal-close"
              onClick={() => setSelectedUser(null)}
              aria-label="Close user details"
            >
              ×
            </button>

            <div className="admin-user-modal-avatar">
              {selectedUser.name.charAt(0).toUpperCase()}
            </div>

            <h2>{selectedUser.name}</h2>

            <p className="admin-user-modal-email">
              {selectedUser.email}
            </p>

            <div className="admin-user-detail-list">

              <div>
                <span>Phone Number</span>
                <strong>{selectedUser.phone}</strong>
              </div>

              <div>
                <span>Number of Dogs</span>
                <strong>{selectedUser.dogs ?? "—"}</strong>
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
              type="button"
              className="admin-modal-done"
              onClick={() => setSelectedUser(null)}
            >
              Close
            </button>

          </div>

        </div>

      )}

    </div>
  );
}
