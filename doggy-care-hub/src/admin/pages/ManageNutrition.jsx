
import { useEffect, useState } from "react";
import "../styles/Admin.css";
import {
  subscribeToAdminCollection,
  addAdminDocument,
  updateAdminDocument,
  deleteAdminDocument,
} from "../services/firestoreAdminService";

const initialNutritionData = [
  {
    id: 1,
    title: "Understanding Puppy Nutrition",
    category: "Nutritional Needs",
    lifeStage: "Puppy",
    description:
      "General information about the nutritional needs of puppies during their early growth stages.",
    content:
      "Provide age-appropriate nutrition and refer to reliable veterinary-approved resources when selecting food for puppies.",
    status: "Published",
  },
  {
    id: 2,
    title: "Nutrition for Adult Dogs",
    category: "Feeding Guide",
    lifeStage: "Adult",
    description:
      "General guidance about maintaining balanced nutrition for adult dogs.",
    content:
      "Adult dogs require suitable nutrition based on their individual needs, activity level and body condition.",
    status: "Published",
  },
  {
    id: 3,
    title: "Food Safety for Dogs",
    category: "Food Safety",
    lifeStage: "All",
    description:
      "Information about food safety and foods that may be harmful to dogs.",
    content:
      "Dog owners should check food safety information using reliable veterinary-approved sources before offering unfamiliar foods.",
    status: "Draft",
  },
  {
    id: 4,
    title: "Nutrition Considerations for Senior Dogs",
    category: "Special Considerations",
    lifeStage: "Senior",
    description:
      "General information about nutritional considerations for older dogs.",
    content:
      "Nutritional needs may change as dogs age. Individual dietary decisions should be discussed with a qualified veterinarian.",
    status: "Published",
  },
];

const emptyForm = {
  title: "",
  category: "Nutritional Needs",
  lifeStage: "All",
  description: "",
  content: "",
  status: "Draft",
};

function ManageNutrition() {
  const [nutritionData, setNutritionData] = useState(initialNutritionData);

  useEffect(() => subscribeToAdminCollection("nutritionGuides", initialNutritionData, setNutritionData), []);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [lifeStageFilter, setLifeStageFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [errorMessage, setErrorMessage] = useState("");

  const totalNutrition = nutritionData.length;

  const publishedCount = nutritionData.filter(
    (item) => item.status === "Published"
  ).length;

  const draftCount = nutritionData.filter(
    (item) => item.status === "Draft"
  ).length;

  const filteredNutrition = nutritionData.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase());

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

    const duplicateTitle = nutritionData.some(
      (item) =>
        item.title.trim().toLowerCase() ===
          formData.title.trim().toLowerCase() &&
        item.id !== editingId
    );

    if (duplicateTitle) {
      setErrorMessage("A nutrition information entry with this title already exists.");
      return;
    }

    const cleanedData = { ...formData, title: formData.title.trim() };

    try {
      if (editingId !== null) {
        await updateAdminDocument("nutritionGuides", editingId, cleanedData);
      } else {
        await addAdminDocument("nutritionGuides", cleanedData);
      }
      handleCloseModal();
    } catch (error) {
      console.error("Unable to save nutritionData item:", error);
      setErrorMessage("Could not save to Firestore. Check your connection and Firestore rules.");
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this nutrition information?"
    );

    if (confirmed) {
      try {
        await deleteAdminDocument("nutritionGuides", id);
      } catch (error) {
        console.error("Unable to delete nutritionData item:", error);
        setErrorMessage("Could not delete this item from Firestore.");
      }
    }
  };

  const handleToggleStatus = async (id) => {
    const item = nutritionData.find((entry) => entry.id === id);
    if (!item) return;

    try {
      await updateAdminDocument("nutritionGuides", id, {
        status: item.status === "Published" ? "Draft" : "Published",
      });
    } catch (error) {
      console.error("Unable to update nutritionData status:", error);
      setErrorMessage("Could not update the status in Firestore.");
    }
  };

  return (
    <div className="admin-page nutrition-page">
      {/* Page Header */}
      <div className="admin-page-header nutrition-page-header">
        <div>
          <h1>Manage Nutrition Information</h1>
          <p>
            Add, update and manage nutrition information for dog owners.
          </p>
        </div>

        <button
          type="button"
          className="nutrition-add-button"
          onClick={handleAdd}
        >
          <span className="nutrition-add-icon">+</span>
          <span>Add Nutrition</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="nutrition-summary-grid">
        <div className="nutrition-summary-card">
          <div className="nutrition-summary-icon">📚</div>
          <div>
            <p>Total Information</p>
            <h2>{totalNutrition}</h2>
          </div>
        </div>

        <div className="nutrition-summary-card">
          <div className="nutrition-summary-icon">✓</div>
          <div>
            <p>Published</p>
            <h2>{publishedCount}</h2>
          </div>
        </div>

        <div className="nutrition-summary-card">
          <div className="nutrition-summary-icon">📝</div>
          <div>
            <p>Drafts</p>
            <h2>{draftCount}</h2>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="nutrition-filter-section">
        <div className="nutrition-search">
          <span className="nutrition-search-icon">⌕</span>
          <input
            type="text"
            placeholder="Search nutrition information..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="All">All Categories</option>
          <option value="Feeding Guide">Feeding Guide</option>
          <option value="Food Safety">Food Safety</option>
          <option value="Nutritional Needs">Nutritional Needs</option>
          <option value="Special Considerations">
            Special Considerations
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

      {/* Nutrition Information Table */}
      <div className="nutrition-table-container">
        <div className="nutrition-table-heading">
          <h2>Nutrition Information</h2>
          <span>{filteredNutrition.length} records</span>
        </div>

        {filteredNutrition.length > 0 ? (
          <div className="nutrition-table-wrapper">
            <table className="nutrition-table">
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
                {filteredNutrition.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="nutrition-title-cell">
                        <strong>{item.title}</strong>
                        <span>{item.description}</span>
                      </div>
                    </td>

                    <td>{item.category}</td>

                    <td>
                      <span className="nutrition-life-stage">
                        {item.lifeStage}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`nutrition-status ${
                          item.status === "Published"
                            ? "published"
                            : "draft"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td>
                      <div className="nutrition-action-buttons">
                        <button
                          type="button"
                          className="nutrition-edit-button"
                          onClick={() => handleEdit(item)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="nutrition-status-button"
                          onClick={() => handleToggleStatus(item.id)}
                        >
                          {item.status === "Published"
                            ? "Unpublish"
                            : "Publish"}
                        </button>

                        <button
                          type="button"
                          className="nutrition-delete-button"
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
          <div className="nutrition-empty-state">
            <div className="nutrition-empty-icon">📋</div>
            <h3>No Nutrition Information Found</h3>
            <p>
              No records match your search or selected filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setCategoryFilter("All");
                setLifeStageFilter("All");
                setStatusFilter("All");
              }}
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div
          className="nutrition-modal-overlay"
          onClick={handleCloseModal}
        >
          <div
            className="nutrition-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="nutrition-modal-header">
              <div>
                <h2>
                  {editingId !== null
                    ? "Edit Nutrition Information"
                    : "Add Nutrition Information"}
                </h2>
                <p>
                  Enter the nutrition information details below.
                </p>
              </div>

              <button
                type="button"
                className="nutrition-modal-close"
                onClick={handleCloseModal}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="nutrition-form-group">
                <label htmlFor="nutrition-title">
                  Title <span>*</span>
                </label>
                <input
                  id="nutrition-title"
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  placeholder="Enter information title"
                  required
                />
              </div>

              <div className="nutrition-form-row">
                <div className="nutrition-form-group">
                  <label htmlFor="nutrition-category">
                    Category <span>*</span>
                  </label>
                  <select
                    id="nutrition-category"
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="Feeding Guide">Feeding Guide</option>
                    <option value="Food Safety">Food Safety</option>
                    <option value="Nutritional Needs">
                      Nutritional Needs
                    </option>
                    <option value="Special Considerations">
                      Special Considerations
                    </option>
                  </select>
                </div>

                <div className="nutrition-form-group">
                  <label htmlFor="nutrition-life-stage">
                    Life Stage <span>*</span>
                  </label>
                  <select
                    id="nutrition-life-stage"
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

              <div className="nutrition-form-group">
                <label htmlFor="nutrition-description">
                  Short Description <span>*</span>
                </label>
                <textarea
                  id="nutrition-description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Enter a short description"
                  rows="3"
                  required
                />
              </div>

              <div className="nutrition-form-group">
                <label htmlFor="nutrition-content">
                  Nutrition Information / Content <span>*</span>
                </label>
                <textarea
                  id="nutrition-content"
                  name="content"
                  value={formData.content}
                  onChange={handleInputChange}
                  placeholder="Enter the nutrition information content"
                  rows="5"
                  required
                />
              </div>

              <div className="nutrition-form-group">
                <label htmlFor="nutrition-status">
                  Publication Status
                </label>
                <select
                  id="nutrition-status"
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                >
                  <option value="Draft">Draft</option>
                  <option value="Published">Published</option>
                </select>
              </div>

              {errorMessage && (
                <div className="nutrition-error-message">
                  {errorMessage}
                </div>
              )}

              <div className="nutrition-modal-actions">
                <button
                  type="button"
                  className="nutrition-cancel-button"
                  onClick={handleCloseModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="nutrition-save-button"
                >
                  {editingId !== null
                    ? "Save Changes"
                    : "Add Information"}
                </button>
              </div>
            </form>

            <p className="nutrition-content-note">
              Only publish nutrition information reviewed using reliable,
              approved sources. This content is for general information
              and does not replace professional veterinary advice.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageNutrition;
