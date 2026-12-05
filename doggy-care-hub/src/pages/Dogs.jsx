
import { useState, useEffect } from "react";
import { auth, db } from "../firebase";

import {
  collection,
  getDocs,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";

import {
  Plus,
  Search,
  PawPrint,
  Pencil,
  Trash2,
  X,
  Dog as DogIcon,
  Weight,
  CalendarDays,
  VenusAndMars,
} from "lucide-react";

const emptyForm = {
  name: "",
  breed: "",
  breedId: "",
  age: "",
  gender: "Male",
  weight: "",
};

function normalizeBreedName(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export default function Dogs() {
  const [dogs, setDogs] = useState([]);
  const [breeds, setBreeds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [editingDogId, setEditingDogId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // Load user's dogs and available breeds from Firestore
  useEffect(() => {
    async function fetchDogs() {
      try {
        setLoading(true);
        setError("");

        const currentUser = auth.currentUser;

        if (!currentUser) {
          throw new Error("Please log in to view your dogs.");
        }

        const dogsCollection = collection(
          db,
          "users",
          currentUser.uid,
          "dogs"
        );

        const breedsCollection = collection(db, "breeds");

        const [dogSnapshot, breedSnapshot] = await Promise.all([
          getDocs(dogsCollection),
          getDocs(breedsCollection),
        ]);

        const dogsList = dogSnapshot.docs.map((dogDoc) => ({
          id: dogDoc.id,
          ...dogDoc.data(),
        }));

        const breedsList = breedSnapshot.docs
          .map((breedDoc) => ({
            id: breedDoc.id,
            ...breedDoc.data(),
          }))
          .filter(
            (breed) =>
              breed.isActive !== false &&
              typeof breed.name === "string" &&
              breed.name.trim() !== ""
          )
          .sort((a, b) => a.name.localeCompare(b.name));

        setDogs(dogsList);
        setBreeds(breedsList);
      } catch (err) {
        console.error("Error loading dog data:", err);
        setError(err.message || "Unable to load dog profiles.");
      } finally {
        setLoading(false);
      }
    }

    fetchDogs();
  }, []);

  // Search dogs by name or breed
  const filteredDogs = dogs.filter((dog) =>
    `${dog.name || ""} ${dog.breed || ""}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  // Open Add Dog form
  function openAddForm() {
    setForm(emptyForm);
    setEditingDogId(null);
    setShowForm(true);
  }

  // Open Edit Dog form
  function openEditForm(dog) {
    const matchedBreed = breeds.find(
      (breed) =>
        breed.id === dog.breedId ||
        normalizeBreedName(breed.name) ===
          normalizeBreedName(dog.breed)
    );

    setForm({
      name: dog.name || "",
      breed: matchedBreed?.name || dog.breed || "",
      breedId: matchedBreed?.id || "",
      age: dog.age || "",
      gender: dog.gender || "Male",
      weight: dog.weight || "",
    });

    setEditingDogId(dog.id);
    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // Close form
  function closeForm() {
    setShowForm(false);
    setEditingDogId(null);
    setForm(emptyForm);
  }

  // Save new dog or update existing dog
  async function handleSubmit(event) {
    event.preventDefault();

    try {
      const currentUser = auth.currentUser;

      if (!currentUser) {
        alert("Please log in first.");
        return;
      }

      // Find selected breed using Firestore document ID
      const selectedBreed = breeds.find(
        (breed) => breed.id === form.breedId
      );

      if (!selectedBreed) {
        alert("Please select a valid dog breed.");
        return;
      }

      const existingDog = editingDogId
        ? dogs.find((dog) => dog.id === editingDogId)
        : null;

      const cleanedDog = {
        name: form.name.trim(),
        breed: selectedBreed.name,
        breedId: selectedBreed.id,
        age: form.age.trim(),
        gender: form.gender,
        weight: form.weight.trim(),
        emoji: existingDog?.emoji || "🐶",
      };

      const dogsCollection = collection(
        db,
        "users",
        currentUser.uid,
        "dogs"
      );

      if (editingDogId) {
        // Update existing dog
        const dogRef = doc(
          db,
          "users",
          currentUser.uid,
          "dogs",
          editingDogId
        );

        await updateDoc(dogRef, {
          ...cleanedDog,
          updatedAt: serverTimestamp(),
        });

        setDogs((currentDogs) =>
          currentDogs.map((dog) =>
            dog.id === editingDogId
              ? { ...dog, ...cleanedDog }
              : dog
          )
        );

        alert("Dog profile updated successfully!");
      } else {
        // Add new dog
        const docRef = await addDoc(dogsCollection, {
          ...cleanedDog,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        setDogs((currentDogs) => [
          ...currentDogs,
          {
            ...cleanedDog,
            id: docRef.id,
          },
        ]);

        alert("Dog profile added successfully!");
      }

      closeForm();
    } catch (err) {
      console.error("Error saving dog:", err);
      alert(
        err.message || "Unable to save dog profile. Please try again."
      );
    }
  }

  // Delete dog profile
  async function handleDelete(dog) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${dog.name}'s profile?`
    );

    if (!confirmed) return;

    try {
      const currentUser = auth.currentUser;

      if (!currentUser) {
        alert("Please log in first.");
        return;
      }

      const dogRef = doc(
        db,
        "users",
        currentUser.uid,
        "dogs",
        dog.id
      );

      await deleteDoc(dogRef);

      setDogs((currentDogs) =>
        currentDogs.filter((item) => item.id !== dog.id)
      );

      alert("Dog profile deleted successfully!");
    } catch (err) {
      console.error("Error deleting dog:", err);
      alert("Unable to delete dog profile.");
    }
  }

  if (loading) {
    return <p>Loading dog profiles...</p>;
  }

  if (error) {
    return <p role="alert">{error}</p>;
  }

  return (
    <main className="dogs-page">
      {/* Page heading */}
      <header className="dogs-heading">
        <div>
          <span className="dogs-eyebrow">YOUR COMPANIONS</span>

          <h1>My Dogs</h1>

          <p>
            Manage your dogs' profiles and keep their care
            information organized in one place.
          </p>
        </div>

        <button
          type="button"
          className="dogs-primary-button"
          onClick={showForm ? closeForm : openAddForm}
        >
          {showForm ? <X size={17} /> : <Plus size={17} />}
          {showForm ? "Cancel" : "Add Dog"}
        </button>
      </header>

      {/* Add/Edit form */}
      {showForm && (
        <section className="dog-form-card">
          <div className="dog-form-heading">
            <div className="dog-form-heading-icon">
              <PawPrint size={21} />
            </div>

            <div>
              <h2>
                {editingDogId
                  ? "Edit Dog Profile"
                  : "Add a Dog Profile"}
              </h2>

              <p>
                {editingDogId
                  ? "Update your dog's information below."
                  : "Enter your dog's details to create a profile."}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="dog-form">
            <div className="dog-form-field">
              <label htmlFor="dog-name">Dog's name *</label>

              <input
                id="dog-name"
                type="text"
                required
                maxLength={60}
                value={form.name}
                onChange={(event) =>
                  setForm({
                    ...form,
                    name: event.target.value,
                  })
                }
                placeholder="e.g. Max"
              />
            </div>

            {/* Breed dropdown from Firestore */}
            <div className="dog-form-field">
              <label htmlFor="dog-breed">Breed *</label>

              <select
                id="dog-breed"
                required
                disabled={breeds.length === 0}
                value={form.breedId}
                onChange={(event) => {
                  const selected = breeds.find(
                    (breed) => breed.id === event.target.value
                  );

                  setForm({
                    ...form,
                    breedId: event.target.value,
                    breed: selected?.name || "",
                  });
                }}
              >
                <option value="">
                  {breeds.length === 0
                    ? "No breeds available"
                    : "Select a breed"}
                </option>

                {breeds.map((breed) => (
                  <option key={breed.id} value={breed.id}>
                    {breed.name}
                  </option>
                ))}
              </select>

              {breeds.length === 0 && (
                <p role="status">
                  No active breeds are available in the database.
                  Please add breed information to Firestore first.
                </p>
              )}
            </div>

            <div className="dog-form-field">
              <label htmlFor="dog-age">Age</label>

              <input
                id="dog-age"
                type="text"
                value={form.age}
                onChange={(event) =>
                  setForm({
                    ...form,
                    age: event.target.value,
                  })
                }
                placeholder="e.g. 2 years"
              />
            </div>

            <div className="dog-form-field">
              <label htmlFor="dog-gender">Gender</label>

              <select
                id="dog-gender"
                value={form.gender}
                onChange={(event) =>
                  setForm({
                    ...form,
                    gender: event.target.value,
                  })
                }
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>

            <div className="dog-form-field">
              <label htmlFor="dog-weight">Weight</label>

              <input
                id="dog-weight"
                type="text"
                value={form.weight}
                onChange={(event) =>
                  setForm({
                    ...form,
                    weight: event.target.value,
                  })
                }
                placeholder="e.g. 12 kg"
              />
            </div>

            <div className="dog-form-actions">
              <button
                type="button"
                className="dogs-secondary-button"
                onClick={closeForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="dogs-primary-button"
                disabled={breeds.length === 0}
              >
                {editingDogId
                  ? "Save Changes"
                  : "Save Dog"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Search and count */}
      <section className="dogs-toolbar">
        <div className="dogs-count">
          <strong>{filteredDogs.length}</strong>

          <span>
            {filteredDogs.length === 1
              ? " dog found"
              : " dogs found"}
          </span>
        </div>

        <label className="dogs-search">
          <Search size={17} />

          <input
            type="search"
            aria-label="Search dogs by name or breed"
            placeholder="Search dogs..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          {search && (
            <button
              type="button"
              className="dogs-clear-search"
              aria-label="Clear search"
              onClick={() => setSearch("")}
            >
              <X size={15} />
            </button>
          )}
        </label>
      </section>

      {/* Dog profile cards */}
      {filteredDogs.length > 0 ? (
        <section className="managed-dog-grid">
          {filteredDogs.map((dog) => (
            <article
              className="managed-dog-card"
              key={dog.id}
            >
              <div className="managed-dog-art">
                <span className="managed-dog-emoji">
                  {dog.emoji || "🐶"}
                </span>

                <span className="managed-dog-badge">
                  Active profile
                </span>
              </div>

              <div className="managed-dog-body">
                <div className="managed-dog-title-row">
                  <div>
                    <h2>{dog.name}</h2>

                    <p className="managed-dog-breed">
                      {dog.breed}
                    </p>
                  </div>

                  <span className="managed-dog-paw">
                    <PawPrint size={19} />
                  </span>
                </div>

                <div className="managed-dog-details">
                  <div>
                    <CalendarDays size={15} />
                    <span>Age</span>

                    <strong>
                      {dog.age || "Not provided"}
                    </strong>
                  </div>

                  <div>
                    <VenusAndMars size={15} />
                    <span>Gender</span>

                    <strong>{dog.gender}</strong>
                  </div>

                  <div>
                    <Weight size={15} />
                    <span>Weight</span>

                    <strong>
                      {dog.weight || "Not provided"}
                    </strong>
                  </div>
                </div>

                <div className="managed-dog-footer">
                  <span className="profile-status">
                    <span className="profile-status-dot" />
                    Active
                  </span>

                  <div className="managed-dog-actions">
                    <button
                      type="button"
                      className="dog-action-button"
                      onClick={() => openEditForm(dog)}
                      aria-label={`Edit ${dog.name}'s profile`}
                      title="Edit profile"
                    >
                      <Pencil size={15} />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      className="dog-action-button dog-delete-button"
                      onClick={() => handleDelete(dog)}
                      aria-label={`Delete ${dog.name}'s profile`}
                      title="Delete profile"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}

          <button
            type="button"
            className="managed-add-dog-card"
            onClick={openAddForm}
          >
            <span className="managed-add-dog-icon">
              <Plus size={23} />
            </span>

            <strong>Add a Dog</strong>

            <span>Create another dog profile</span>
          </button>
        </section>
      ) : (
        <section className="dogs-empty-state">
          <div className="dogs-empty-icon">
            <DogIcon size={32} />
          </div>

          <h2>
            {search ? "No dogs found" : "No dog profiles yet"}
          </h2>

          <p>
            {search
              ? "Try searching with a different name or breed."
              : "Add your first dog to start organizing their care details."}
          </p>

          {search ? (
            <button
              type="button"
              className="dogs-secondary-button"
              onClick={() => setSearch("")}
            >
              Clear Search
            </button>
          ) : (
            <button
              type="button"
              className="dogs-primary-button"
              onClick={openAddForm}
            >
              <Plus size={17} />
              Add Your First Dog
            </button>
          )}
        </section>
      )}
    </main>
  );
}
