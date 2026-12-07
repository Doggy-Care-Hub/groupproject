
import { useEffect, useState } from "react";
import "../styles/Admin.css";
import {
  subscribeToAdminCollection,
  addAdminDocument,
  updateAdminDocument,
  deleteAdminDocument,
} from "../services/firestoreAdminService";

const initialPreventiveData = [
  {
    id: 1,
    title: "Regular Grooming and Coat Care",
    category: "Grooming",
    lifeStage: "All",
    frequency: "Regularly",
    description:
      "General information about maintaining a dog's coat and grooming routine.",
    content:
      "Maintain a grooming routine suitable for your dog's coat type and breed. Regularly check the coat, skin, ears and paws for visible changes. Seek professional grooming assistance when needed.",
    status: "Published",
  },
  {
    id: 2,
    title: "Maintaining Dental Hygiene",
    category: "Dental Care",
    lifeStage: "All",
    frequency: "Regularly",
    description:
      "General information about supporting a dog's oral hygiene.",
    content:
      "Include suitable dental-care practices in your dog's routine. Use products specifically designed for dogs and ask a veterinarian for guidance about appropriate dental-care methods.",
    status: "Published",
  },
  {
    id: 3,
    title: "Regular Physical Activity",
    category: "Exercise",
    lifeStage: "Adult",
    frequency: "Daily routine",
    description:
      "General guidance about including suitable physical activity in a dog's routine.",
    content:
      "Provide suitable opportunities for physical activity according to your dog's age, breed, fitness and individual needs. Avoid assuming that the same exercise routine is appropriate for every dog.",
    status: "Draft",
  },
  {
    id: 4,
    title: "Clean Living Environment",
    category: "Environmental Care",
    lifeStage: "All",
    frequency: "Regularly",
    description:
      "Information about maintaining a clean and comfortable environment for dogs.",
    content:
      "Keep your dog's resting and living areas clean, comfortable and safe. Provide access to clean drinking water and regularly clean food and water bowls.",
    status: "Published",
  },
  {
    id: 5,
    title: "Routine Veterinary Check-ups",
    category: "Routine Check-ups",
    lifeStage: "All",
    frequency: "As advised by veterinarian",
    description:
      "General information about routine veterinary health checks.",
    content:
      "Arrange routine veterinary check-ups based on your dog's individual needs and professional veterinary advice. Discuss preventive care, vaccinations and any concerns with a qualified veterinarian.",
    status: "Draft",
  },
];

const emptyForm = {
  title: "",
  category: "Grooming",
  lifeStage: "All",
  frequency: "",
  description: "",
  content: "",
  status: "Draft",
};

function ManagePreventiveCare() {
  const [preventiveData, setPreventiveData] = useState(
    initialPreventiveData
  );

  useEffect(() => subscribeToAdminCollection("preventiveCareGuides", initialPreventiveData, setPreventiveData), []);

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [lifeStageFilter, setLifeStageFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [errorMessage, setErrorMessage] = useState("");

  const totalCount = preventiveData.length;

  const publishedCount = preventiveData.filter(
    (item) => item.status === "Published"
  ).length;

  const draftCount = preventiveData.filter(
    (item) => item.status === "Draft"
  ).length;

  const filteredData = preventiveData.filter((item) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      item.title.toLowerCase().includes(search) ||
      item.description.toLowerCase().includes(search) ||
      item.content.toLowerCase().includes(search);

    const matchesCategory =
      categoryFilter === "All" ||
      item.category === categoryFilter;

    const matchesLifeStage =
      lifeStageFilter === "All" ||
      item.lifeStage === lifeStageFilter;

    const matchesStatus =
      statusFilter === "All" ||
      item.status === statusFilter;

    return (
      matchesSearch &&
      matchesCategory &&
      matchesLifeStage &&
      matchesStatus
    );
  });

  const handleAdd = () => {
    setEditingId(null);
    setFormData({ ...emptyForm });
    setErrorMessage("");
    setShowModal(true);
  };

  const handleEdit = (item) => {
    setEditingId(item.id);

    setFormData({
      title: item.title,
      category: item.category,
      lifeStage: item.lifeStage,
      frequency: item.frequency,
      description: item.description,
      content: item.content,
      status: item.status,
    });

    setErrorMessage("");
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData({ ...emptyForm });
    setErrorMessage("");
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.title.trim() ||
      !formData.frequency.trim() ||
      !formData.description.trim() ||
      !formData.content.trim()
    ) {
      setErrorMessage("Please fill in all required fields.");
      return;
    }

    const duplicateTitle = preventiveData.some(
      (item) =>
        item.title.trim().toLowerCase() ===
          formData.title.trim().toLowerCase() &&
        item.id !== editingId
    );

    if (duplicateTitle) {
      setErrorMessage("Preventive-care information with this title already exists.");
      return;
    }

    const cleanedData = {
      ...formData,
      title: formData.title.trim(),
      frequency: formData.frequency.trim(),
    };

    try {
      if (editingId !== null) {
        await updateAdminDocument("preventiveCareGuides", editingId, cleanedData);
      } else {
        await addAdminDocument("preventiveCareGuides", cleanedData);
      }
      handleCloseModal();
    } catch (error) {
      console.error("Unable to save preventiveData item:", error);
      setErrorMessage("Could not save to Firestore. Check your connection and Firestore rules.");
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this preventive-care information?"
    );

    if (confirmed) {
      try {
        await deleteAdminDocument("preventiveCareGuides", id);
      } catch (error) {
        console.error("Unable to delete preventiveData item:", error);
        setErrorMessage("Could not delete this item from Firestore.");
      }
    }
  };

  const handleToggleStatus = async (id) => {
    const item = preventiveData.find((entry) => entry.id === id);
    if (!item) return;

    try {
      await updateAdminDocument("preventiveCareGuides", id, {
        status: item.status === "Published" ? "Draft" : "Published",
      });
    } catch (error) {
      console.error("Unable to update preventiveData status:", error);
      setErrorMessage("Could not update the status in Firestore.");
    }
  };

  const clearFilters = () => {
    setSearchTerm("");
    setCategoryFilter("All");
    setLifeStageFilter("All");
    setStatusFilter("All");
  };

  return (
    <div className="admin-page preventive-page">
      {/* Page Header */}
      <div className="admin-page-header preventive-page-header">
        <div>
          <h1>Manage Preventive Care</h1>
          <p>
            Add, update and manage preventive-care information for dogs.
          </p>
        </div>

        <button
          type="button"
          className="preventive-add-button"
          onClick={handleAdd}
        >
          <span className="preventive-add-icon">+</span>
          <span>Add Preventive Care</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="preventive-summary-grid">
        <div className="preventive-summary-card">
          <div className="preventive-summary-icon">📚</div>
          <div>
            <p>Total Information</p>
            <h2>{totalCount}</h2>
          </div>
        </div>

        <div className="preventive-summary-card">
          <div className="preventive-summary-icon">✓</div>
          <div>
            <p>Published</p>
            <h2>{publishedCount}</h2>
          </div>
        </div>

        <div className="preventive-summary-card">
          <div className="preventive-summary-icon">📝</div>
          <div>
            <p>Drafts</p>
            <h2>{draftCount}</h2>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="preventive-filter-section">
        <div className="preventive-search">
          <span className="preventive-search-icon">⌕</span>
          <input
            type="text"
            placeholder="Search preventive-care information..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="All">All Categories</option>
          <option value="Grooming">Grooming</option>
          <option value="Dental Care">Dental Care</option>
          <option value="Exercise">Exercise</option>
          <option value="Environmental Care">
            Environmental Care
          </option>
          <option value="Routine Check-ups">
            Routine Check-ups
          </option>
        </select>

        <select
          value={lifeStageFilter}
          onChange={(e) => setLifeStageFilter(e.target.value)}
        >
          <option value="All">All Life Stages</option>
          <option value="Puppy">Puppy</option>
          <option value="Adult">Adult</option>
          <option value="Senior">Senior</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Status</option>
          <option value="Published">Published</option>
          <option value="Draft">Draft</option>
        </select>
      </div>

      {/* Preventive Care Table */}
      <div className="preventive-table-container">
        <div className="preventive-table-heading">
          <h2>Preventive Care Information</h2>
          <span>{filteredData.length} records</span>
        </div>

        {filteredData.length > 0 ? (
          <div className="preventive-table-wrapper">
            <table className="preventive-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Life Stage</th>
                  <th>Frequency</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredData.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="preventive-title-cell">
                        <strong>{item.title}</strong>
                        <span>{item.description}</span>
                      </div>
                    </td>

                    <td>{item.category}</td>

                    <td>
                      <span className="preventive-life-stage">
                        {item.lifeStage}
                      </span>
                    </td>

                    <td>{item.frequency}</td>

                    <td>
                      <span
                        className={`preventive-status ${
                          item.status === "Published"
                            ? "published"
                            : "draft"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td>
                      <div className="preventive-action-buttons">
                        <button
                          type="button"
                          className="preventive-edit-button"
                          onClick={() => handleEdit(item)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="preventive-status-button"
                          onClick={() => handleToggleStatus(item.id)}
                        >
                          {item.status === "Published"
                            ? "Unpublish"
                            : "Publish"}
                        </button>

                        <button
                          type="button"
                          className="preventive-delete-button"
                          onClick={() => handleDelete(item.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="preventive-empty-state">
            <div className="preventive-empty-icon">📋</div>
            <h3>No Preventive Care Information Found</h3>
            <p>
              No records match your search or selected filters.
            </p>
            <button type="button" onClick={clearFilters}>
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div
          className="preventive-modal-overlay"
          onClick={handleCloseModal}
        >
          <div
            className="preventive-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="preventive-modal-header">
              <div>
                <h2>
                  {editingId !== null
                    ? "Edit Preventive Care"
                    : "Add Preventive Care"}
                </h2>
                <p>
                  Enter the preventive-care information below.
                </p>
              </div>

              <button
                type="button"
                className="preventive-modal-close"
                onClick={handleCloseModal}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="preventive-form-group">
                <label htmlFor="preventive-title">
                  Title <span>*</span>
                </label>
                <input
                  id="preventive-title"
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  placeholder="Enter preventive-care title"
                  required
                />
              </div>

              <div className="preventive-form-row">
                <div className="preventive-form-group">
                  <label htmlFor="preventive-category">
                    Category <span>*</span>
                  </label>
                  <select
                    id="preventive-category"
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="Grooming">Grooming</option>
                    <option value="Dental Care">Dental Care</option>
                    <option value="Exercise">Exercise</option>
                    <option value="Environmental Care">
                      Environmental Care
                    </option>
                    <option value="Routine Check-ups">
                      Routine Check-ups
                    </option>
                  </select>
                </div>

                <div className="preventive-form-group">
                  <label htmlFor="preventive-life-stage">
                    Life Stage <span>*</span>
                  </label>
                  <select
                    id="preventive-life-stage"
                    name="lifeStage"
                    value={formData.lifeStage}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="All">All</option>
                    <option value="Puppy">Puppy</option>
                    <option value="Adult">Adult</option>
                    <option value="Senior">Senior</option>
                  </select>
                </div>
              </div>

              <div className="preventive-form-group">
                <label htmlFor="preventive-frequency">
                  Frequency / Schedule <span>*</span>
                </label>
                <input
                  id="preventive-frequency"
                  type="text"
                  name="frequency"
                  value={formData.frequency}
                  onChange={handleInputChange}
                  placeholder="e.g. Regularly or As advised by veterinarian"
                  required
                />
              </div>

              <div className="preventive-form-group">
                <label htmlFor="preventive-description">
                  Short Description <span>*</span>
                </label>
                <textarea
                  id="preventive-description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Enter a short description"
                  rows="3"
                  required
                />
              </div>

              <div className="preventive-form-group">
                <label htmlFor="preventive-content">
                  Preventive Care Guidance <span>*</span>
                </label>
                <textarea
                  id="preventive-content"
                  name="content"
                  value={formData.content}
                  onChange={handleInputChange}
                  placeholder="Enter preventive-care information"
                  rows="5"
                  required
                />
              </div>

              <div className="preventive-form-group">
                <label htmlFor="preventive-status">
                  Publication Status
                </label>
                <select
                  id="preventive-status"
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                >
                  <option value="Draft">Draft</option>
                  <option value="Published">Published</option>
                </select>
              </div>

              {errorMessage && (
                <div className="preventive-error-message">
                  {errorMessage}
                </div>
              )}

              <div className="preventive-modal-actions">
                <button
                  type="button"
                  className="preventive-cancel-button"
                  onClick={handleCloseModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="preventive-save-button"
                >
                  {editingId !== null
                    ? "Save Changes"
                    : "Add Information"}
                </button>
              </div>
            </form>

            <p className="preventive-content-note">
              Publish only preventive-care information reviewed using
              reliable, approved sources. Recommendations should be
              appropriate to the dog's individual needs. This content
              does not replace professional veterinary advice.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManagePreventiveCare;
