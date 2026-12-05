
import { useEffect, useState } from "react";
import { db } from "../firebase";

import {
  collection,
  getDocs,
} from "firebase/firestore";

import {
  Search,
  PawPrint,
  Heart,
  Clock,
  Sparkles,
  Ruler,
  X,
} from "lucide-react";

const sizes = ["All", "Small", "Medium", "Large"];

export default function Breeds() {
  const [breeds, setBreeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedSize, setSelectedSize] = useState("All");
  const [selectedBreed, setSelectedBreed] = useState(null);

  // Retrieve breed information from Firestore
  useEffect(() => {
    let active = true;

    async function fetchBreeds() {
      try {
        setLoading(true);
        setError("");

        const snapshot = await getDocs(
          collection(db, "breeds")
        );

        const breedList = snapshot.docs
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
          .sort((a, b) =>
            a.name.localeCompare(b.name)
          );

        if (active) {
          setBreeds(breedList);
        }
      } catch (err) {
        console.error("Error loading breeds:", err);

        if (active) {
          setError(
            err.message || "Unable to load breed information."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchBreeds();

    return () => {
      active = false;
    };
  }, []);

  // Search and filter breeds
  const filteredBreeds = breeds.filter((breed) => {
    const query = search.trim().toLowerCase();

    const searchableText = [
      breed.name,
      breed.size,
      breed.temperament,
      breed.lifespan,
      breed.care,
      breed.description,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchesSearch = searchableText.includes(query);

    const matchesSize =
      selectedSize === "All" ||
      breed.size === selectedSize;

    return matchesSearch && matchesSize;
  });

  function clearFilters() {
    setSearch("");
    setSelectedSize("All");
  }

  if (loading) {
    return (
      <main className="breeds-page">
        <p>Loading breed information...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="breeds-page">
        <p role="alert">{error}</p>
      </main>
    );
  }

  return (
    <main className="breeds-page">
      {/* Page heading */}
      <header className="breeds-heading">
        <div>
          <span className="breeds-eyebrow">
            EXPLORE AND LEARN
          </span>

          <h1>Dog Breeds</h1>

          <p>
            Discover breed characteristics, expected lifespans,
            and everyday care essentials.
          </p>
        </div>

        <div className="breeds-total">
          <PawPrint size={19} />

          <div>
            <strong>{breeds.length}</strong>
            <span>Available breeds</span>
          </div>
        </div>
      </header>

      {/* Search and filters */}
      {breeds.length > 0 && (
        <section className="breeds-filter-panel">
          <div className="breeds-search">
            <Search size={17} />

            <input
              type="search"
              aria-label="Search dog breeds"
              placeholder="Search by breed, temperament, or care..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />

            {search && (
              <button
                type="button"
                className="breeds-clear-search"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="breeds-size-filter">
            <span className="breeds-filter-label">
              <Ruler size={15} />
              Size
            </span>

            <div className="breeds-filter-options">
              {sizes.map((size) => (
                <button
                  type="button"
                  key={size}
                  className={`breeds-filter-button ${
                    selectedSize === size ? "selected" : ""
                  }`}
                  onClick={() => setSelectedSize(size)}
                  aria-pressed={selectedSize === size}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Results heading */}
      {breeds.length > 0 && (
        <div className="breeds-results-heading">
          <div>
            <h2>Browse Breeds</h2>

            <p>
              Showing {filteredBreeds.length} of {breeds.length} breeds
            </p>
          </div>

          {(search || selectedSize !== "All") && (
            <button
              type="button"
              className="breeds-reset-button"
              onClick={clearFilters}
            >
              <X size={14} />
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* Breed cards */}
      {filteredBreeds.length > 0 ? (
        <section className="breed-grid">
          {filteredBreeds.map((breed) => (
            <article className="breed-card" key={breed.id}>
              <div className="breed-art">
                <span className="breed-emoji">
                  {breed.emoji || "🐶"}
                </span>

                <span className="breed-size-badge">
                  {breed.size || "Size not provided"}
                </span>
              </div>

              <div className="breed-card-body">
                <div className="breed-card-title">
                  <div>
                    <h3>{breed.name}</h3>

                    <p className="breed-temperament">
                      {breed.temperament || "Not provided"}
                    </p>
                  </div>

                  <span className="breed-card-paw">
                    <PawPrint size={17} />
                  </span>
                </div>

                <div className="breed-lifespan">
                  <Clock size={16} />

                  <span>Expected lifespan</span>

                  <strong>
                    {breed.lifespan || "Not provided"}
                  </strong>
                </div>

                <div className="breed-care">
                  <h4>
                    <Heart size={15} />
                    Care essentials
                  </h4>

                  <p>
                    {breed.care ||
                      breed.description ||
                      "Care information is not available yet."}
                  </p>
                </div>

                <button
                  type="button"
                  className="breed-details-button"
                  onClick={() => setSelectedBreed(breed)}
                >
                  Explore breed
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </article>
          ))}
        </section>
      ) : breeds.length === 0 ? (
        <section className="breeds-empty-state">
          <div className="breeds-empty-icon">
            <PawPrint size={27} />
          </div>

          <h2>No breed information available</h2>

          <p>
            Breed information has not been added to the database yet.
          </p>
        </section>
      ) : (
        <section className="breeds-empty-state">
          <div className="breeds-empty-icon">
            <Search size={27} />
          </div>

          <h2>No breeds found</h2>

          <p>
            Try another search term or choose a different size.
          </p>

          <button
            type="button"
            className="breeds-reset-button"
            onClick={clearFilters}
          >
            Clear filters
          </button>
        </section>
      )}

      {/* Breed details dialog */}
      {selectedBreed && (
        <div
          className="breed-modal-backdrop"
          onClick={() => setSelectedBreed(null)}
        >
          <section
            className="breed-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="breed-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="breed-modal-close"
              aria-label="Close breed details"
              onClick={() => setSelectedBreed(null)}
            >
              <X size={19} />
            </button>

            <div className="breed-modal-art">
              <span>{selectedBreed.emoji || "🐶"}</span>
            </div>

            <span className="breeds-eyebrow">
              BREED INFORMATION
            </span>

            <h2 id="breed-modal-title">
              {selectedBreed.name}
            </h2>

            <div className="breed-modal-facts">
              <div>
                <span>Size</span>
                <strong>
                  {selectedBreed.size || "Not provided"}
                </strong>
              </div>

              <div>
                <span>Expected lifespan</span>
                <strong>
                  {selectedBreed.lifespan || "Not provided"}
                </strong>
              </div>
            </div>

            <div className="breed-modal-section">
              <h3>
                <Sparkles size={16} />
                Temperament
              </h3>

              <p>
                {selectedBreed.temperament || "Not provided"}
              </p>
            </div>

            <div className="breed-modal-section">
              <h3>
                <Heart size={16} />
                Everyday care
              </h3>

              <p>
                {selectedBreed.care ||
                  selectedBreed.description ||
                  "Care information is not available yet."}
              </p>
            </div>

            <p className="breed-modal-note">
              Individual dogs have different needs. Consult a
              veterinarian or qualified dog-care professional for
              advice tailored to your dog.
            </p>

            <button
              type="button"
              className="breeds-modal-done"
              onClick={() => setSelectedBreed(null)}
            >
              Close details
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
