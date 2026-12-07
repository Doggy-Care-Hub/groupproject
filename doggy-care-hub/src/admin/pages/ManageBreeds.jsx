
import { useEffect, useMemo, useState } from "react";
import "../styles/Admin.css";
import {
  subscribeToAdminCollection,
  addAdminDocument,
  updateAdminDocument,
  deleteAdminDocument,
} from "../services/firestoreAdminService";

const initialBreeds = [
  {
    id: 1,
    name: "Golden Retriever",
    size: "Large",
    origin: "Scotland",
    lifespan: "10–12 years",
    temperament: "Friendly, Intelligent",
    description: "A friendly and intelligent dog breed.",
  },
  {
    id: 2,
    name: "German Shepherd",
    size: "Large",
    origin: "Germany",
    lifespan: "9–13 years",
    temperament: "Confident, Loyal",
    description: "A loyal and versatile working dog breed.",
  },
  {
    id: 3,
    name: "Labrador Retriever",
    size: "Large",
    origin: "Canada",
    lifespan: "10–12 years",
    temperament: "Outgoing, Active",
    description: "An energetic and friendly companion dog.",
  },
  {
    id: 4,
    name: "Beagle",
    size: "Medium",
    origin: "England",
    lifespan: "10–15 years",
    temperament: "Curious, Merry",
    description: "A curious scent hound with a friendly nature.",
  },
  {
    id: 5,
    name: "Pomeranian",
    size: "Small",
    origin: "Germany",
    lifespan: "12–16 years",
    temperament: "Playful, Active",
    description: "A small, lively and confident companion dog.",
  },
];

const emptyForm = {
  name: "",
  size: "Medium",
  origin: "",
  lifespan: "",
  temperament: "",
  description: "",
};

export default function ManageBreeds() {
  const [breeds, setBreeds] = useState(initialBreeds);

  useEffect(() => subscribeToAdminCollection("breeds", initialBreeds, setBreeds), []);
  const [searchTerm, setSearchTerm] = useState("");
  const [sizeFilter, setSizeFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingBreed, setEditingBreed] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  const filteredBreeds = useMemo(() => {
    return breeds.filter((breed) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        breed.name.toLowerCase().includes(search) ||
        breed.origin.toLowerCase().includes(search);

      const matchesSize =
        sizeFilter === "All" || breed.size === sizeFilter;

      return matchesSearch && matchesSize;
    });
  }, [breeds, searchTerm, sizeFilter]);

  const openAddForm = () => {
    setEditingBreed(null);
    setFormData(emptyForm);
    setShowForm(true);
  };

  const openEditForm = (breed) => {
    setEditingBreed(breed);
    setFormData({
      name: breed.name,
      size: breed.size,
      origin: breed.origin,
      lifespan: breed.lifespan,
      temperament: breed.temperament,
      description: breed.description,
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingBreed(null);
    setFormData(emptyForm);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const cleanedData = {
      ...formData,
      name: formData.name.trim(),
      origin: formData.origin.trim(),
      lifespan: formData.lifespan.trim(),
      temperament: formData.temperament.trim(),
      description: formData.description.trim(),
    };

    try {
      if (editingBreed) {
        await updateAdminDocument("breeds", editingBreed.id, cleanedData);
      } else {
        await addAdminDocument("breeds", cleanedData);
      }
      closeForm();
    } catch (error) {
      console.error("Unable to save breed:", error);
      window.alert("Could not save the breed to Firestore. Check your connection and Firestore rules.");
    }
  };

  const handleDelete = async (breed) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${breed.name}?`
    );

    if (confirmed) {
      try {
        await deleteAdminDocument("breeds", breed.id);
      } catch (error) {
        console.error("Unable to delete breed:", error);
        window.alert("Could not delete the breed from Firestore.");
      }
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header admin-breeds-header">
        <div>
          <h1>Manage Dog Breeds</h1>
          <p>Manage the breed information available to dog owners.</p>
        </div>

        <button className="admin-add-button" onClick={openAddForm}>
          <span>+</span> Add New Breed
        </button>
      </div>

      {/* Summary */}
      <div className="admin-breed-summary">
        <div className="admin-breed-summary-card">
          <div className="admin-breed-summary-icon">🐕</div>
          <div>
            <p>Total Breeds</p>
            <h2>{breeds.length}</h2>
          </div>
        </div>

        <div className="admin-breed-summary-card">
          <div className="admin-breed-summary-icon">🐾</div>
          <div>
            <p>Small Breeds</p>
            <h2>{breeds.filter((b) => b.size === "Small").length}</h2>
          </div>
        </div>

        <div className="admin-breed-summary-card">
          <div className="admin-breed-summary-icon">🦮</div>
          <div>
            <p>Large Breeds</p>
            <h2>{breeds.filter((b) => b.size === "Large").length}</h2>
          </div>
        </div>
      </div>

      {/* Breed list */}
      <div className="admin-breeds-card">
        <div className="admin-breeds-toolbar">
          <div>
            <h2>Breed Information</h2>
            <p>Search, view, edit or remove breed information.</p>
          </div>

          <div className="admin-breeds-filters">
            <input
              type="search"
              placeholder="Search breed or origin..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Search dog breeds"
            />

            <select
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
              aria-label="Filter breeds by size"
            >
              <option value="All">All Sizes</option>
              <option value="Small">Small</option>
              <option value="Medium">Medium</option>
              <option value="Large">Large</option>
            </select>
          </div>
        </div>

        <div className="admin-breeds-table-wrapper">
          <table className="admin-breeds-table">
            <thead>
              <tr>
                <th>Breed Name</th>
                <th>Size</th>
                <th>Origin</th>
                <th>Life Expectancy</th>
                <th>Temperament</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredBreeds.length > 0 ? (
                filteredBreeds.map((breed) => (
                  <tr key={breed.id}>
                    <td>
                      <div className="admin-breed-name">
                        <div className="admin-breed-avatar">🐕</div>
                        <strong>{breed.name}</strong>
                      </div>
                    </td>

                    <td>
                      <span className={`admin-breed-size ${breed.size.toLowerCase()}`}>
                        {breed.size}
                      </span>
                    </td>

                    <td>{breed.origin}</td>
                    <td>{breed.lifespan}</td>
                    <td>{breed.temperament}</td>

                    <td>
                      <div className="admin-breed-actions">
                        <button
                          className="admin-breed-edit"
                          onClick={() => openEditForm(breed)}
                        >
                          Edit
                        </button>

                        <button
                          className="admin-breed-delete"
                          onClick={() => handleDelete(breed)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="admin-breeds-empty">
                    No breeds found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="admin-breeds-footer">
          Showing {filteredBreeds.length} of {breeds.length} breeds
        </div>
      </div>

      {/* Add / Edit form modal */}
      {showForm && (
        <div className="admin-modal-overlay" onClick={closeForm}>
          <div
            className="admin-breed-form-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-breed-form-header">
              <div>
                <h2>{editingBreed ? "Edit Breed" : "Add New Breed"}</h2>
                <p>
                  {editingBreed
                    ? "Update the selected breed information."
                    : "Enter the details of the new dog breed."}
                </p>
              </div>

              <button
                className="admin-modal-close"
                onClick={closeForm}
                type="button"
                aria-label="Close form"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="admin-breed-form-grid">
                <div className="admin-breed-form-group">
                  <label htmlFor="breed-name">Breed Name *</label>
                  <input
                    id="breed-name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter breed name"
                    required
                  />
                </div>

                <div className="admin-breed-form-group">
                  <label htmlFor="breed-size">Size *</label>
                  <select
                    id="breed-size"
                    name="size"
                    value={formData.size}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="Small">Small</option>
                    <option value="Medium">Medium</option>
                    <option value="Large">Large</option>
                  </select>
                </div>

                <div className="admin-breed-form-group">
                  <label htmlFor="breed-origin">Origin *</label>
                  <input
                    id="breed-origin"
                    name="origin"
                    value={formData.origin}
                    onChange={handleInputChange}
                    placeholder="Enter country of origin"
                    required
                  />
                </div>

                <div className="admin-breed-form-group">
                  <label htmlFor="breed-lifespan">Life Expectancy *</label>
                  <input
                    id="breed-lifespan"
                    name="lifespan"
                    value={formData.lifespan}
                    onChange={handleInputChange}
                    placeholder="e.g. 10–12 years"
                    required
                  />
                </div>

                <div className="admin-breed-form-group full-width">
                  <label htmlFor="breed-temperament">Temperament *</label>
                  <input
                    id="breed-temperament"
                    name="temperament"
                    value={formData.temperament}
                    onChange={handleInputChange}
                    placeholder="e.g. Friendly, Active"
                    required
                  />
                </div>

                <div className="admin-breed-form-group full-width">
                  <label htmlFor="breed-description">Description *</label>
                  <textarea
                    id="breed-description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    placeholder="Enter a short breed description"
                    rows="4"
                    required
                  />
                </div>
              </div>

              <div className="admin-breed-form-actions">
                <button
                  type="button"
                  className="admin-breed-cancel"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button type="submit" className="admin-breed-save">
                  {editingBreed ? "Save Changes" : "Add Breed"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      
    </div>
  );
}
