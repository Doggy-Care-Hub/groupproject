
import { useEffect, useMemo, useState } from "react";

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore";

import { db } from "../../firebase";
import "../styles/Admin.css";

// Firestore collection name
const CONTENT_COLLECTION = "systemContent";

// Initial content will be saved to Firestore
// only when the collection is completely empty.
const initialContent = [
  {
    id: 1,
    title: "Welcome to Doggy Care Hub",
    category: "General Information",
    summary: "An introduction to the Doggy Care Hub platform.",
    content:
      "Doggy Care Hub helps dog owners organize dog-related information and access useful care guidance through a centralized platform.",
    status: "Published",
  },
  {
    id: 2,
    title: "Understanding Dog Breed Information",
    category: "Breed Information",
    summary: "Learn about different dog breeds and their characteristics.",
    content:
      "Explore information about dog breeds, including their origin, size, lifespan and general characteristics.",
    status: "Published",
  },
  {
    id: 3,
    title: "Understanding Vaccination Records",
    category: "Vaccination",
    summary: "Information about maintaining dog vaccination records.",
    content:
      "Dog owners can maintain vaccination records and review available schedule information. Consult a qualified veterinarian for individual vaccination advice.",
    status: "Published",
  },
  {
    id: 4,
    title: "Basic Dog Nutrition Information",
    category: "Nutrition",
    summary: "General information about dog nutrition and feeding.",
    content:
      "Dog nutrition needs can vary according to age, breed, weight and health status. Use approved information and seek professional advice for individual dietary concerns.",
    status: "Draft",
  },
  {
    id: 5,
    title: "General Dog Health Guidance",
    category: "Health Guidance",
    summary: "General information to support responsible dog care.",
    content:
      "Observe your dog's general condition and seek advice from a qualified veterinarian when you notice health concerns. This information does not provide a diagnosis or treatment.",
    status: "Published",
  },
  {
    id: 6,
    title: "Preventive Care for Dogs",
    category: "Preventive Care",
    summary: "An overview of general preventive-care practices.",
    content:
      "Responsible dog care includes suitable grooming, hygiene, physical activity and routine veterinary check-ups according to the dog's individual needs.",
    status: "Draft",
  },
];

const emptyForm = {
  title: "",
  category: "General Information",
  summary: "",
  content: "",
  status: "Draft",
};


function ManageSystemContent() {
  const [contentList, setContentList] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  const [errorMessage, setErrorMessage] = useState("");
  const [loadError, setLoadError] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);


  // ==========================================
  // LOAD CONTENT FROM FIRESTORE
  // ==========================================

  useEffect(() => {
    let isMounted = true;
    let unsubscribe = null;

    async function initializeContent() {
      try {
        setLoading(true);
        setLoadError("");

        const contentRef = collection(
          db,
          CONTENT_COLLECTION
        );

        // Check existing Firestore content
        const existingSnapshot = await getDocs(contentRef);

        // Insert initial content only when collection is empty
        if (existingSnapshot.empty) {
          const batch = writeBatch(db);

          initialContent.forEach(({ id, ...item }) => {
            const documentRef = doc(
              db,
              CONTENT_COLLECTION,
              `default-${id}`
            );

            batch.set(documentRef, {
              ...item,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });

          await batch.commit();
        }

        if (!isMounted) return;

        // Listen for real-time Firestore updates
        unsubscribe = onSnapshot(
          contentRef,

          (snapshot) => {
            if (!isMounted) return;

            const loadedContent = snapshot.docs.map(
              (document) => ({
                id: document.id,
                ...document.data(),
              })
            );

            // Sort content by creation date
            loadedContent.sort((a, b) => {
              const aTime =
                a.createdAt?.toMillis?.() ?? 0;

              const bTime =
                b.createdAt?.toMillis?.() ?? 0;

              return aTime - bTime;
            });

            setContentList(loadedContent);
            setLoading(false);
            setLoadError("");
          },

          (error) => {
            console.error(
              "Firestore content listener error:",
              error
            );

            if (isMounted) {
              setLoadError(
                "Unable to load system content. Please check Firestore Security Rules."
              );

              setLoading(false);
            }
          }
        );

      } catch (error) {
        console.error(
          "Error initializing system content:",
          error
        );

        if (isMounted) {
          setLoadError(
            "Unable to load or initialize content in Firestore."
          );

          setLoading(false);
        }
      }
    }

    initializeContent();

    return () => {
      isMounted = false;

      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);


  // ==========================================
  // SUMMARY COUNTS
  // ==========================================

  const totalCount = contentList.length;

  const publishedCount = contentList.filter(
    (item) => item.status === "Published"
  ).length;

  const draftCount = contentList.filter(
    (item) => item.status === "Draft"
  ).length;


  // ==========================================
  // SEARCH AND FILTERS
  // ==========================================

  const filteredContent = useMemo(() => {
    return contentList.filter((item) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        item.title.toLowerCase().includes(search) ||
        item.summary.toLowerCase().includes(search) ||
        item.content.toLowerCase().includes(search);

      const matchesCategory =
        categoryFilter === "All" ||
        item.category === categoryFilter;

      const matchesStatus =
        statusFilter === "All" ||
        item.status === statusFilter;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesStatus
      );
    });
  }, [
    contentList,
    searchTerm,
    categoryFilter,
    statusFilter,
  ]);


  // ==========================================
  // ADD CONTENT
  // ==========================================

  const handleAdd = () => {
    setEditingId(null);
    setFormData({ ...emptyForm });
    setErrorMessage("");
    setShowModal(true);
  };


  // ==========================================
  // EDIT CONTENT
  // ==========================================

  const handleEdit = (item) => {
    setEditingId(item.id);

    setFormData({
      title: item.title,
      category: item.category,
      summary: item.summary,
      content: item.content,
      status: item.status,
    });

    setErrorMessage("");
    setShowModal(true);
  };


  // ==========================================
  // CLOSE MODAL
  // ==========================================

  const handleCloseModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingId(null);
    setFormData({ ...emptyForm });
    setErrorMessage("");
  };


  // ==========================================
  // FORM INPUT CHANGES
  // ==========================================

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };


  // ==========================================
  // SAVE OR UPDATE CONTENT
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (
      !formData.title.trim() ||
      !formData.summary.trim() ||
      !formData.content.trim()
    ) {
      setErrorMessage(
        "Please complete all required fields."
      );

      return;
    }

    // Check duplicate titles
    const duplicateTitle = contentList.some(
      (item) =>
        item.title.trim().toLowerCase() ===
          formData.title.trim().toLowerCase() &&
        item.id !== editingId
    );

    if (duplicateTitle) {
      setErrorMessage(
        "Content with this title already exists. Please use another title."
      );

      return;
    }

    const cleanedData = {
      title: formData.title.trim(),
      category: formData.category,
      summary: formData.summary.trim(),
      content: formData.content.trim(),
      status: formData.status,
      updatedAt: serverTimestamp(),
    };

    try {
      setSaving(true);

      if (editingId !== null) {
        // Update existing Firestore document
        const documentRef = doc(
          db,
          CONTENT_COLLECTION,
          editingId
        );

        await updateDoc(documentRef, cleanedData);

      } else {
        // Add new Firestore document
        await addDoc(
          collection(db, CONTENT_COLLECTION),
          {
            ...cleanedData,
            createdAt: serverTimestamp(),
          }
        );
      }

      // Firestore listener automatically updates the list
      setShowModal(false);
      setEditingId(null);
      setFormData({ ...emptyForm });
      setErrorMessage("");

    } catch (error) {
      console.error(
        "Error saving system content:",
        error
      );

      setErrorMessage(
        "Unable to save content. Please check your Firebase connection and Firestore permissions."
      );

    } finally {
      setSaving(false);
    }
  };


  // ==========================================
  // DELETE CONTENT
  // ==========================================

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this content?"
    );

    if (!confirmed) return;

    try {
      const documentRef = doc(
        db,
        CONTENT_COLLECTION,
        id
      );

      await deleteDoc(documentRef);

      // Firestore listener automatically removes the item

    } catch (error) {
      console.error(
        "Error deleting system content:",
        error
      );

      window.alert(
        "Unable to delete content. Please check Firestore permissions."
      );
    }
  };


  // ==========================================
  // PUBLISH / UNPUBLISH CONTENT
  // ==========================================

  const handleToggleStatus = async (id) => {
    const selectedItem = contentList.find(
      (item) => item.id === id
    );

    if (!selectedItem) return;

    const nextStatus =
      selectedItem.status === "Published"
        ? "Draft"
        : "Published";

    try {
      const documentRef = doc(
        db,
        CONTENT_COLLECTION,
        id
      );

      await updateDoc(documentRef, {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });

      // Firestore listener automatically refreshes the status

    } catch (error) {
      console.error(
        "Error changing publication status:",
        error
      );

      window.alert(
        "Unable to change publication status. Please check Firestore permissions."
      );
    }
  };


  // ==========================================
  // CLEAR FILTERS
  // ==========================================

  const clearFilters = () => {
    setSearchTerm("");
    setCategoryFilter("All");
    setStatusFilter("All");
  };


  // ==========================================
  // USER INTERFACE
  // ==========================================

  return (
    <div className="admin-page system-content-page">

      {/* Loading and error messages */}
      {loading && (
        <p className="system-content-note">
          Loading system content...
        </p>
      )}

      {loadError && (
        <div
          className="system-content-error-message"
          role="alert"
        >
          {loadError}
        </div>
      )}


      {/* Page Header */}
      <div className="admin-page-header system-content-header">
        <div>
          <h1>Manage System Content</h1>

          <p>
            Create, update and manage approved information used throughout
            Doggy Care Hub.
          </p>
        </div>

        <button
          type="button"
          className="system-content-add-button"
          onClick={handleAdd}
          disabled={loading || !!loadError}
        >
          <span className="system-content-add-icon">
            +
          </span>

          <span>Add System Content</span>
        </button>
      </div>


      {/* Summary Cards */}
      <div className="system-content-summary-grid">

        <div className="system-content-summary-card">
          <div className="system-content-summary-icon">
            📚
          </div>

          <div>
            <p>Total Content</p>
            <h2>{totalCount}</h2>
          </div>
        </div>


        <div className="system-content-summary-card">
          <div className="system-content-summary-icon">
            ✓
          </div>

          <div>
            <p>Published</p>
            <h2>{publishedCount}</h2>
          </div>
        </div>


        <div className="system-content-summary-card">
          <div className="system-content-summary-icon">
            📝
          </div>

          <div>
            <p>Drafts</p>
            <h2>{draftCount}</h2>
          </div>
        </div>

      </div>


      {/* Search and Filters */}
      <div className="system-content-filter-section">

        <div className="system-content-search">
          <span className="system-content-search-icon">
            ⌕
          </span>

          <input
            type="text"
            placeholder="Search system content..."
            value={searchTerm}
            onChange={(e) =>
              setSearchTerm(e.target.value)
            }
          />
        </div>


        <select
          value={categoryFilter}
          onChange={(e) =>
            setCategoryFilter(e.target.value)
          }
        >
          <option value="All">All Categories</option>

          <option value="General Information">
            General Information
          </option>

          <option value="Breed Information">
            Breed Information
          </option>

          <option value="Vaccination">
            Vaccination
          </option>

          <option value="Nutrition">
            Nutrition
          </option>

          <option value="Health Guidance">
            Health Guidance
          </option>

          <option value="Preventive Care">
            Preventive Care
          </option>
        </select>


        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value)
          }
        >
          <option value="All">All Status</option>
          <option value="Published">Published</option>
          <option value="Draft">Draft</option>
        </select>

      </div>


      {/* Content Table */}
      <div className="system-content-table-container">

        <div className="system-content-table-heading">
          <h2>System Content</h2>

          <span>
            {filteredContent.length} records
          </span>
        </div>


        {loading ? (

          <div className="system-content-empty-state">
            <h3>Loading Content...</h3>
          </div>

        ) : filteredContent.length > 0 ? (

          <div className="system-content-table-wrapper">

            <table className="system-content-table">

              <thead>
                <tr>
                  <th>Content Title</th>
                  <th>Category</th>
                  <th>Summary</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>


              <tbody>
                {filteredContent.map((item) => (

                  <tr key={item.id}>

                    <td>
                      <div className="system-content-title-cell">
                        <strong>{item.title}</strong>
                      </div>
                    </td>


                    <td>
                      <span className="system-content-category">
                        {item.category}
                      </span>
                    </td>


                    <td>
                      <div className="system-content-summary-cell">
                        {item.summary}
                      </div>
                    </td>


                    <td>
                      <span
                        className={`system-content-status ${
                          item.status === "Published"
                            ? "published"
                            : "draft"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>


                    <td>
                      <div className="system-content-action-buttons">

                        <button
                          type="button"
                          className="system-content-edit-button"
                          onClick={() => handleEdit(item)}
                        >
                          Edit
                        </button>


                        <button
                          type="button"
                          className="system-content-status-button"
                          onClick={() =>
                            handleToggleStatus(item.id)
                          }
                        >
                          {item.status === "Published"
                            ? "Unpublish"
                            : "Publish"}
                        </button>


                        <button
                          type="button"
                          className="system-content-delete-button"
                          onClick={() =>
                            handleDelete(item.id)
                          }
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

          <div className="system-content-empty-state">

            <div className="system-content-empty-icon">
              📋
            </div>

            <h3>No System Content Found</h3>

            <p>
              No content matches your search or selected filters.
            </p>

            <button
              type="button"
              onClick={clearFilters}
            >
              Clear Filters
            </button>

          </div>

        )}

      </div>


      {/* Add / Edit Modal */}
      {showModal && (

        <div
          className="system-content-modal-overlay"
          onClick={handleCloseModal}
        >

          <div
            className="system-content-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="system-content-modal-header">

              <div>
                <h2>
                  {editingId !== null
                    ? "Edit System Content"
                    : "Add System Content"}
                </h2>

                <p>
                  Enter the informational content details below.
                </p>
              </div>


              <button
                type="button"
                className="system-content-modal-close"
                onClick={handleCloseModal}
                disabled={saving}
                aria-label="Close modal"
              >
                ×
              </button>

            </div>


            <form onSubmit={handleSubmit}>

              <div className="system-content-form-group">

                <label htmlFor="system-content-title">
                  Content Title <span>*</span>
                </label>

                <input
                  id="system-content-title"
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  placeholder="Enter content title"
                  required
                />

              </div>


              <div className="system-content-form-group">

                <label htmlFor="system-content-category">
                  Category <span>*</span>
                </label>

                <select
                  id="system-content-category"
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  required
                >
                  <option value="General Information">
                    General Information
                  </option>

                  <option value="Breed Information">
                    Breed Information
                  </option>

                  <option value="Vaccination">
                    Vaccination
                  </option>

                  <option value="Nutrition">
                    Nutrition
                  </option>

                  <option value="Health Guidance">
                    Health Guidance
                  </option>

                  <option value="Preventive Care">
                    Preventive Care
                  </option>

                </select>

              </div>


              <div className="system-content-form-group">

                <label htmlFor="system-content-summary">
                  Short Summary <span>*</span>
                </label>

                <textarea
                  id="system-content-summary"
                  name="summary"
                  value={formData.summary}
                  onChange={handleInputChange}
                  placeholder="Enter a short summary"
                  rows="3"
                  required
                />

              </div>


              <div className="system-content-form-group">

                <label htmlFor="system-content-content">
                  Content Details <span>*</span>
                </label>

                <textarea
                  id="system-content-content"
                  name="content"
                  value={formData.content}
                  onChange={handleInputChange}
                  placeholder="Enter the full informational content"
                  rows="6"
                  required
                />

              </div>


              <div className="system-content-form-group">

                <label htmlFor="system-content-status">
                  Publication Status
                </label>

                <select
                  id="system-content-status"
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                >
                  <option value="Draft">Draft</option>
                  <option value="Published">Published</option>
                </select>

              </div>


              {errorMessage && (
                <div
                  className="system-content-error-message"
                  role="alert"
                >
                  {errorMessage}
                </div>
              )}


              <div className="system-content-modal-actions">

                <button
                  type="button"
                  className="system-content-cancel-button"
                  onClick={handleCloseModal}
                  disabled={saving}
                >
                  Cancel
                </button>


                <button
                  type="submit"
                  className="system-content-save-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId !== null
                      ? "Save Changes"
                      : "Add Content"}
                </button>

              </div>

            </form>


            <p className="system-content-note">
              Only approved and verified information should be published.
              Health-related information must remain general and must not
              replace professional veterinary diagnosis or treatment.
            </p>

          </div>

        </div>

      )}

    </div>
  );
}

export default ManageSystemContent;
