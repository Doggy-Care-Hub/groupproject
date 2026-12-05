
import { useMemo, useState } from "react";
import "../styles/Admin.css";

const initialVaccinations = [
  {
    id: 1,
    name: "Rabies",
    category: "Core",
    recommendedAge: "According to approved schedule",
    interval: "According to approved schedule",
    description: "Vaccination information for rabies prevention.",
    status: "Published",
  },
  {
    id: 2,
    name: "DHPP",
    category: "Core",
    recommendedAge: "According to approved schedule",
    interval: "According to approved schedule",
    description: "Combined vaccination information for canine diseases.",
    status: "Published",
  },
  {
    id: 3,
    name: "Leptospirosis",
    category: "Non-core",
    recommendedAge: "According to approved schedule",
    interval: "According to approved schedule",
    description: "Vaccination information for leptospirosis prevention.",
    status: "Draft",
  },
];

const emptyForm = {
  name: "",
  category: "Core",
  recommendedAge: "",
  interval: "",
  description: "",
  status: "Draft",
};

export default function ManageVaccinations() {
  const [vaccinations, setVaccinations] = useState(initialVaccinations);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [error, setError] = useState("");

  const filteredVaccinations = useMemo(() => {
    return vaccinations.filter((item) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        item.name.toLowerCase().includes(search) ||
        item.description.toLowerCase().includes(search);

      const matchesCategory =
        categoryFilter === "All" || item.category === categoryFilter;

      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [vaccinations, searchTerm, categoryFilter, statusFilter]);

  const publishedCount = vaccinations.filter(
    (item) => item.status === "Published"
  ).length;

  const draftCount = vaccinations.filter(
    (item) => item.status === "Draft"
  ).length;

  const openAddForm = () => {
    setEditingItem(null);
    setFormData(emptyForm);
    setError("");
    setShowForm(true);
  };

  const openEditForm = (item) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      category: item.category,
      recommendedAge: item.recommendedAge,
      interval: item.interval,
      description: item.description,
      status: item.status,
    });
    setError("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingItem(null);
    setFormData(emptyForm);
    setError("");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const cleanedData = {
      ...formData,
      name: formData.name.trim(),
      recommendedAge: formData.recommendedAge.trim(),
      interval: formData.interval.trim(),
      description: formData.description.trim(),
    };

    if (
      !cleanedData.name ||
      !cleanedData.recommendedAge ||
      !cleanedData.interval ||
      !cleanedData.description
    ) {
      setError("Please complete all required fields.");
      return;
    }

    const duplicate = vaccinations.some(
      (item) =>
        item.name.toLowerCase() === cleanedData.name.toLowerCase() &&
        item.id !== editingItem?.id
    );

    if (duplicate) {
      setError("A vaccination with this name already exists.");
      return;
    }

    if (editingItem) {
      setVaccinations((current) =>
        current.map((item) =>
          item.id === editingItem.id
            ? { ...item, ...cleanedData }
            : item
        )
      );
    } else {
      setVaccinations((current) => [
        ...current,
        { id: Date.now(), ...cleanedData },
      ]);
    }

    closeForm();
  };

  const handleDelete = (item) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${item.name}?`
    );

    if (confirmed) {
      setVaccinations((current) =>
        current.filter((vaccination) => vaccination.id !== item.id)
      );
    }
  };

  const toggleStatus = (item) => {
    setVaccinations((current) =>
      current.map((vaccination) =>
        vaccination.id === item.id
          ? {
              ...vaccination,
              status:
                vaccination.status === "Published" ? "Draft" : "Published",
            }
          : vaccination
      )
    );
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header admin-vaccination-header">
        <div>
          <h1>Manage Vaccinations</h1>
          <p>Manage vaccination information and configured schedules.</p>
        </div>

        <button className="admin-add-button" onClick={openAddForm}>
          <span>+</span> Add Vaccination
        </button>
      </div>

      {/* Summary cards */}
      <div className="admin-vaccine-summary">
        <div className="admin-vaccine-summary-card">
          <div className="admin-vaccine-summary-icon">💉</div>
          <div>
            <p>Total Vaccinations</p>
            <h2>{vaccinations.length}</h2>
          </div>
        </div>

        <div className="admin-vaccine-summary-card">
          <div className="admin-vaccine-summary-icon published">✓</div>
          <div>
            <p>Published</p>
            <h2>{publishedCount}</h2>
          </div>
        </div>

        <div className="admin-vaccine-summary-card">
          <div className="admin-vaccine-summary-icon draft">📝</div>
          <div>
            <p>Drafts</p>
            <h2>{draftCount}</h2>
          </div>
        </div>
      </div>

      {/* Vaccination table */}
      <div className="admin-vaccinations-card">
        <div className="admin-vaccinations-toolbar">
          <div>
            <h2>Vaccination Information</h2>
            <p>View and maintain vaccination details.</p>
          </div>

          <div className="admin-vaccination-filters">
            <input
              type="search"
              placeholder="Search vaccinations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Search vaccinations"
            />

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="All">All Categories</option>
              <option value="Core">Core</option>
              <option value="Non-core">Non-core</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by publication status"
            >
              <option value="All">All Statuses</option>
              <option value="Published">Published</option>
              <option value="Draft">Draft</option>
            </select>
          </div>
        </div>

        <div className="admin-vaccinations-table-wrapper">
          <table className="admin-vaccinations-table">
            <thead>
              <tr>
                <th>Vaccination</th>
                <th>Category</th>
                <th>Recommended Age</th>
                <th>Schedule / Interval</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredVaccinations.length > 0 ? (
                filteredVaccinations.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="admin-vaccine-name">
                        <div className="admin-vaccine-avatar">💉</div>
                        <div>
                          <strong>{item.name}</strong>
                          <span>{item.description}</span>
                        </div>
                      </div>
                    </td>

                    <td>{item.category}</td>
                    <td>{item.recommendedAge}</td>
                    <td>{item.interval}</td>

                    <td>
                      <span
                        className={`admin-vaccine-status ${
                          item.status === "Published" ? "published" : "draft"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td>
                      <div className="admin-vaccine-actions">
                        <button
                          className="admin-vaccine-edit"
                          onClick={() => openEditForm(item)}
                        >
                          Edit
                        </button>

                        <button
                          className="admin-vaccine-status-button"
                          onClick={() => toggleStatus(item)}
                        >
                          {item.status === "Published"
                            ? "Unpublish"
                            : "Publish"}
                        </button>

                        <button
                          className="admin-vaccine-delete"
                          onClick={() => handleDelete(item)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="admin-vaccinations-empty">
                    No vaccination information found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="admin-vaccinations-footer">
          Showing {filteredVaccinations.length} of {vaccinations.length} records
        </div>
      </div>

      {/* Add / Edit modal */}
      {showForm && (
        <div className="admin-modal-overlay" onClick={closeForm}>
          <div
            className="admin-vaccine-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-vaccine-modal-header">
              <div>
                <h2>
                  {editingItem ? "Edit Vaccination" : "Add Vaccination"}
                </h2>
                <p>Enter the vaccination information below.</p>
              </div>

              <button
                type="button"
                className="admin-modal-close"
                onClick={closeForm}
                aria-label="Close form"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {error && <p className="admin-vaccine-form-error">{error}</p>}

              <div className="admin-vaccine-form-grid">
                <div className="admin-vaccine-form-group">
                  <label htmlFor="vaccine-name">Vaccination Name *</label>
                  <input
                    id="vaccine-name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter vaccination name"
                    required
                  />
                </div>

                <div className="admin-vaccine-form-group">
                  <label htmlFor="vaccine-category">Category *</label>
                  <select
                    id="vaccine-category"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                  >
                    <option value="Core">Core</option>
                    <option value="Non-core">Non-core</option>
                  </select>
                </div>

                <div className="admin-vaccine-form-group">
                  <label htmlFor="vaccine-age">Recommended Age / Stage *</label>
                  <input
                    id="vaccine-age"
                    name="recommendedAge"
                    value={formData.recommendedAge}
                    onChange={handleChange}
                    placeholder="Enter approved recommendation"
                    required
                  />
                </div>

                <div className="admin-vaccine-form-group">
                  <label htmlFor="vaccine-interval">Schedule / Interval *</label>
                  <input
                    id="vaccine-interval"
                    name="interval"
                    value={formData.interval}
                    onChange={handleChange}
                    placeholder="Enter approved schedule"
                    required
                  />
                </div>

                <div className="admin-vaccine-form-group full-width">
                  <label htmlFor="vaccine-description">Description *</label>
                  <textarea
                    id="vaccine-description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows="4"
                    placeholder="Enter approved vaccination information"
                    required
                  />
                </div>

                <div className="admin-vaccine-form-group">
                  <label htmlFor="vaccine-status">Publication Status</label>
                  <select
                    id="vaccine-status"
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                  >
                    <option value="Draft">Draft</option>
                    <option value="Published">Published</option>
                  </select>
                </div>
              </div>

              <div className="admin-vaccine-form-actions">
                <button
                  type="button"
                  className="admin-breed-cancel"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button type="submit" className="admin-breed-save">
                  {editingItem ? "Save Changes" : "Add Vaccination"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <p className="admin-demo-notice">
        Demo data only — vaccination information and publication status are not
        connected to Firestore.
      </p>
    </div>
  );
}
