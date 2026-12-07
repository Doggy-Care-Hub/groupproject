
import { useEffect, useState } from "react";
import "../styles/Admin.css";
import {
  subscribeToAdminCollection,
  addAdminDocument,
  updateAdminDocument,
  deleteAdminDocument,
} from "../services/firestoreAdminService";

const initialHealthData = [
  {
    id: 1,
    title: "Maintaining General Dog Health",
    category: "General Health",
    lifeStage: "All",
    description:
      "General information about maintaining a dog's overall health and wellbeing.",
    content:
      "Provide clean drinking water, suitable nutrition, regular exercise and a clean living environment. Monitor changes in your dog's normal behaviour and consult a veterinarian when you have concerns.",
    status: "Published",
  },
  {
    id: 2,
    title: "Importance of Regular Grooming",
    category: "Hygiene",
    lifeStage: "All",
    description:
      "Information about grooming practices that support a dog's hygiene.",
    content:
      "Regular grooming helps maintain coat cleanliness and allows owners to notice visible changes in their dog's skin, coat, ears and paws. Grooming needs may vary by breed.",
    status: "Published",
  },
  {
    id: 3,
    title: "Supporting Your Dog's Wellbeing",
    category: "Wellness",
    lifeStage: "All",
    description:
      "General guidance about supporting a dog's physical and emotional wellbeing.",
    content:
      "Provide appropriate daily activity, a safe environment, positive interaction and opportunities for rest. Consider your dog's individual needs and seek professional guidance when necessary.",
    status: "Draft",
  },
  {
    id: 4,
    title: "Recognising Changes in Dog Behaviour",
    category: "Symptoms Awareness",
    lifeStage: "All",
    description:
      "General awareness of changes in a dog's usual behaviour.",
    content:
      "Owners should pay attention to noticeable changes in appetite, activity, behaviour or normal routines. These observations do not establish a diagnosis. Contact a veterinarian for professional assessment when concerned.",
    status: "Published",
  },
  {
    id: 5,
    title: "When to Seek Veterinary Help",
    category: "When to Seek Veterinary Help",
    lifeStage: "All",
    description:
      "General information about seeking professional veterinary assistance.",
    content:
      "Contact a qualified veterinarian when your dog shows concerning changes or you are unsure about its health. For urgent or severe concerns, seek veterinary assistance immediately.",
    status: "Draft",
  },
];

const emptyForm = {
  title: "",
  category: "General Health",
  lifeStage: "All",
  description: "",
  content: "",
  status: "Draft",
};

function ManageHealth() {
  const [healthData, setHealthData] = useState(initialHealthData);

  useEffect(() => subscribeToAdminCollection("healthGuides", initialHealthData, setHealthData), []);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [lifeStageFilter, setLifeStageFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [errorMessage, setErrorMessage] = useState("");

  const totalHealth = healthData.length;

  const publishedCount = healthData.filter(
    (item) => item.status === "Published"
  ).length;

  const draftCount = healthData.filter(
    (item) => item.status === "Draft"
  ).length;

  const filteredHealth = healthData.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.content.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      categoryFilter === "All" || item.category === categoryFilter;

    const matchesLifeStage =
      lifeStageFilter === "All" || item.lifeStage === lifeStageFilter;

    const matchesStatus =
      statusFilter === "All" || item.status === statusFilter;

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
      !formData.description.trim() ||
      !formData.content.trim()
    ) {
      setErrorMessage("Please fill in all required fields.");
      return;
    }

    const duplicateTitle = healthData.some(
      (item) =>
        item.title.trim().toLowerCase() ===
          formData.title.trim().toLowerCase() &&
        item.id !== editingId
    );

    if (duplicateTitle) {
      setErrorMessage("Health information with this title already exists.");
      return;
    }

    const cleanedData = { ...formData, title: formData.title.trim() };

    try {
      if (editingId !== null) {
        await updateAdminDocument("healthGuides", editingId, cleanedData);
      } else {
        await addAdminDocument("healthGuides", cleanedData);
      }
      handleCloseModal();
    } catch (error) {
      console.error("Unable to save healthData item:", error);
      setErrorMessage("Could not save to Firestore. Check your connection and Firestore rules.");
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this health information?"
    );

    if (confirmed) {
      try {
        await deleteAdminDocument("healthGuides", id);
      } catch (error) {
        console.error("Unable to delete healthData item:", error);
        setErrorMessage("Could not delete this item from Firestore.");
      }
    }
  };

  const handleToggleStatus = async (id) => {
    const item = healthData.find((entry) => entry.id === id);
    if (!item) return;

    try {
      await updateAdminDocument("healthGuides", id, {
        status: item.status === "Published" ? "Draft" : "Published",
      });
    } catch (error) {
      console.error("Unable to update healthData status:", error);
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
    <div className="admin-page health-page">
      {/* Page Header */}
      <div className="admin-page-header health-page-header">
        <div>
          <h1>Manage Health Information</h1>
          <p>
            Add, update and manage general dog health guidance.
          </p>
        </div>

        <button
          type="button"
          className="health-add-button"
          onClick={handleAdd}
        >
          <span className="health-add-icon">+</span>
          <span>Add Health Information</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="health-summary-grid">
        <div className="health-summary-card">
          <div className="health-summary-icon">📚</div>
          <div>
            <p>Total Information</p>
            <h2>{totalHealth}</h2>
          </div>
        </div>

        <div className="health-summary-card">
          <div className="health-summary-icon">✓</div>
          <div>
            <p>Published</p>
            <h2>{publishedCount}</h2>
          </div>
        </div>

        <div className="health-summary-card">
          <div className="health-summary-icon">📝</div>
          <div>
            <p>Drafts</p>
            <h2>{draftCount}</h2>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="health-filter-section">
        <div className="health-search">
          <span className="health-search-icon">⌕</span>
          <input
            type="text"
            placeholder="Search health information..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="All">All Categories</option>
          <option value="General Health">General Health</option>
          <option value="Hygiene">Hygiene</option>
          <option value="Wellness">Wellness</option>
          <option value="Symptoms Awareness">
            Symptoms Awareness
          </option>
          <option value="When to Seek Veterinary Help">
            When to Seek Veterinary Help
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

      {/* Health Information Table */}
      <div className="health-table-container">
        <div className="health-table-heading">
          <h2>Health Information</h2>
          <span>{filteredHealth.length} records</span>
        </div>

        {filteredHealth.length > 0 ? (
          <div className="health-table-wrapper">
            <table className="health-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Life Stage</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredHealth.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="health-title-cell">
                        <strong>{item.title}</strong>
                        <span>{item.description}</span>
                      </div>
                    </td>

                    <td>{item.category}</td>

                    <td>
                      <span className="health-life-stage">
                        {item.lifeStage}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`health-status ${
                          item.status === "Published"
                            ? "published"
                            : "draft"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td>
                      <div className="health-action-buttons">
                        <button
                          type="button"
                          className="health-edit-button"
                          onClick={() => handleEdit(item)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="health-status-button"
                          onClick={() => handleToggleStatus(item.id)}
                        >
                          {item.status === "Published"
                            ? "Unpublish"
                            : "Publish"}
                        </button>

                        <button
                          type="button"
                          className="health-delete-button"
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
          <div className="health-empty-state">
            <div className="health-empty-icon">📋</div>
            <h3>No Health Information Found</h3>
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
          className="health-modal-overlay"
          onClick={handleCloseModal}
        >
          <div
            className="health-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="health-modal-header">
              <div>
                <h2>
                  {editingId !== null
                    ? "Edit Health Information"
                    : "Add Health Information"}
                </h2>
                <p>
                  Enter the general health guidance details below.
                </p>
              </div>

              <button
                type="button"
                className="health-modal-close"
                onClick={handleCloseModal}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="health-form-group">
                <label htmlFor="health-title">
                  Title <span>*</span>
                </label>
                <input
                  id="health-title"
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  placeholder="Enter health information title"
                  required
                />
              </div>

              <div className="health-form-row">
                <div className="health-form-group">
                  <label htmlFor="health-category">
                    Category <span>*</span>
                  </label>
                  <select
                    id="health-category"
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="General Health">General Health</option>
                    <option value="Hygiene">Hygiene</option>
                    <option value="Wellness">Wellness</option>
                    <option value="Symptoms Awareness">
                      Symptoms Awareness
                    </option>
                    <option value="When to Seek Veterinary Help">
                      When to Seek Veterinary Help
                    </option>
                  </select>
                </div>

                <div className="health-form-group">
                  <label htmlFor="health-life-stage">
                    Life Stage <span>*</span>
                  </label>
                  <select
                    id="health-life-stage"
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

              <div className="health-form-group">
                <label htmlFor="health-description">
                  Short Description <span>*</span>
                </label>
                <textarea
                  id="health-description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Enter a short description"
                  rows="3"
                  required
                />
              </div>

              <div className="health-form-group">
                <label htmlFor="health-content">
                  Health Guidance / Content <span>*</span>
                </label>
                <textarea
                  id="health-content"
                  name="content"
                  value={formData.content}
                  onChange={handleInputChange}
                  placeholder="Enter general health guidance"
                  rows="5"
                  required
                />
              </div>

              <div className="health-form-group">
                <label htmlFor="health-status">
                  Publication Status
                </label>
                <select
                  id="health-status"
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                >
                  <option value="Draft">Draft</option>
                  <option value="Published">Published</option>
                </select>
              </div>

              {errorMessage && (
                <div className="health-error-message">
                  {errorMessage}
                </div>
              )}

              <div className="health-modal-actions">
                <button
                  type="button"
                  className="health-cancel-button"
                  onClick={handleCloseModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="health-save-button"
                >
                  {editingId !== null
                    ? "Save Changes"
                    : "Add Information"}
                </button>
              </div>
            </form>

            <p className="health-content-note">
              Publish only general health guidance reviewed using
              reliable, approved sources. This information does not
              provide a clinical diagnosis or replace professional
              veterinary advice or treatment.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageHealth;
