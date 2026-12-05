
import { useEffect, useMemo, useState } from "react";
import { db } from "../firebase";

import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import {
  Search,
  Plus,
  Syringe,
  CheckCircle2,
  CalendarDays,
  AlertTriangle,
  Pencil,
  Trash2,
  X,
  Clock3,
  PawPrint,
  Info,
  ExternalLink,
} from "lucide-react";

import { useDogRecords } from "../hooks/useDogRecords";

// Get today's date in YYYY-MM-DD format.
function getToday() {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

// Calculate the vaccination record status.
function getStatus(record) {
  if (record.status === "Completed") return "Completed";

  if (record.nextDate && record.nextDate < getToday()) {
    return "Overdue";
  }

  return "Upcoming";
}

// Format dates for display.
function formatDate(value) {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Normalize breed names before matching.
function normalizeBreedName(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

// Convert a dog's profile age into months.
// Supports values such as "8 months", "2 years", "12 weeks".
function getDogAgeInMonths(dog) {
  if (!dog) return null;

  if (
    dog.ageMonths !== undefined &&
    dog.ageMonths !== null &&
    dog.ageMonths !== ""
  ) {
    const months = Number(dog.ageMonths);
    return Number.isFinite(months) && months >= 0 ? months : null;
  }

  if (
    dog.ageYears !== undefined &&
    dog.ageYears !== null &&
    dog.ageYears !== ""
  ) {
    const years = Number(dog.ageYears);
    return Number.isFinite(years) && years >= 0
      ? years * 12
      : null;
  }

  const age = dog.age;

  if (age === null || age === undefined || age === "") {
    return null;
  }

  // A numeric age is treated as years.
  if (typeof age === "number") {
    return Number.isFinite(age) && age >= 0 ? age * 12 : null;
  }

  const ageText = String(age).trim().toLowerCase();

  const match = ageText.match(
    /(\d+(?:\.\d+)?)\s*(months?|mos?|mo|m|weeks?|wks?|wk|w|years?|yrs?|yr|y)\b/i
  );

  if (match) {
    const amount = Number(match[1]);
    const unit = match[2].toLowerCase();

    if (!Number.isFinite(amount) || amount < 0) {
      return null;
    }

    if (unit.startsWith("w")) {
      return amount / 4.345;
    }

    if (unit.startsWith("m")) {
      return amount;
    }

    return amount * 12;
  }

  // A number entered as text is treated as years.
  if (/^\d+(?:\.\d+)?$/.test(ageText)) {
    return Number(ageText) * 12;
  }

  return null;
}

// Check whether a Firestore age limit is configured.
function getAgeLimit(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) && number >= 0
    ? number
    : null;
}

// Check whether a guide applies to all breeds or a selected breed.
function matchesGuideBreed(guide, selectedBreedId) {
  const breedIds = Array.isArray(guide.applicableBreedIds)
    ? guide.applicableBreedIds
    : [];

  // All-breed guidance must be explicitly configured.
  if (guide.appliesToAllBreeds === true) {
    return true;
  }

  // Otherwise, a valid Breed document ID must match.
  return Boolean(
    selectedBreedId && breedIds.includes(selectedBreedId)
  );
}

// Check whether the selected dog's age matches the guide.
function matchesGuideAge(guide, ageInMonths) {
  const minAge = getAgeLimit(guide.minAgeMonths);
  const maxAge = getAgeLimit(guide.maxAgeMonths);

  const hasAgeRange = minAge !== null || maxAge !== null;

  // An unrestricted guide must explicitly allow all ages.
  if (!hasAgeRange) {
    return guide.appliesToAllAges === true;
  }

  // Do not guess a dog's age.
  if (ageInMonths === null) {
    return false;
  }

  if (minAge !== null && ageInMonths < minAge) {
    return false;
  }

  if (maxAge !== null && ageInMonths > maxAge) {
    return false;
  }

  return true;
}

// Describe the age range configured in a guide.
function getGuideAgeDescription(guide) {
  const minAge = getAgeLimit(guide.minAgeMonths);
  const maxAge = getAgeLimit(guide.maxAgeMonths);

  if (minAge !== null && maxAge !== null) {
    return `${minAge}–${maxAge} months`;
  }

  if (minAge !== null) {
    return `${minAge} months and above`;
  }

  if (maxAge !== null) {
    return `Up to ${maxAge} months`;
  }

  if (guide.appliesToAllAges === true) {
    return "All ages (individual schedule must be confirmed)";
  }

  return "Age applicability not configured";
}

// Display only safe HTTP or HTTPS source links.
function getSafeSourceUrl(value) {
  if (typeof value !== "string" || !value.trim()) {
    return "";
  }

  try {
    const url = new URL(value);

    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.href;
    }
  } catch {
    return "";
  }

  return "";
}

const emptyForm = {
  dogId: "",
  vaccine: "",
  date: "",
  nextDate: "",
  status: "Upcoming",
  notes: "",
};

export default function Vaccinations() {
  const {
    dogs,
    records,
    loading,
    loadError,
    saveRecord,
    deleteRecord,
    refreshRecords,
  } = useDogRecords("vaccinationRecords");

  // Vaccination recommendation states.
  const [guides, setGuides] = useState([]);
  const [breedIdByName, setBreedIdByName] = useState({});
  const [guidesLoading, setGuidesLoading] = useState(true);
  const [guideError, setGuideError] = useState("");
  const [selectedDogId, setSelectedDogId] = useState("");

  // Vaccination record states.
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  // Load active vaccination guides and breed information.
  useEffect(() => {
    let active = true;

    async function loadVaccinationGuides() {
      try {
        setGuidesLoading(true);
        setGuideError("");

        const activeGuidesQuery = query(
          collection(db, "vaccinationGuides"),
          where("isActive", "==", true)
        );

        const [guideSnapshot, breedSnapshot] = await Promise.all([
          getDocs(activeGuidesQuery),
          getDocs(collection(db, "breeds")),
        ]);

        const guideList = guideSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        const breedMap = {};

        breedSnapshot.docs.forEach((item) => {
          const data = item.data();

          if (data.name) {
            breedMap[normalizeBreedName(data.name)] = item.id;
          }
        });

        if (active) {
          setGuides(guideList);
          setBreedIdByName(breedMap);
        }
      } catch (err) {
        console.error("Vaccination guide loading error:", err);

        if (active) {
          setGuideError(
            err.message || "Unable to load vaccination guidance."
          );
        }
      } finally {
        if (active) {
          setGuidesLoading(false);
        }
      }
    }

    loadVaccinationGuides();

    return () => {
      active = false;
    };
  }, []);

  // Keep a valid selected dog.
  useEffect(() => {
    if (dogs.length === 0) {
      setSelectedDogId("");
      return;
    }

    setSelectedDogId((currentId) =>
      dogs.some((dog) => dog.id === currentId)
        ? currentId
        : dogs[0].id
    );
  }, [dogs]);

  const selectedDog = dogs.find(
    (dog) => dog.id === selectedDogId
  );

  // Get the selected dog's breed ID.
  const selectedBreedId = selectedDog
    ? selectedDog.breedId ||
      breedIdByName[normalizeBreedName(selectedDog.breed)] ||
      ""
    : "";

  // Convert the selected dog's age into months.
  const selectedDogAgeInMonths = getDogAgeInMonths(selectedDog);

  // Find guides matching the selected dog's breed and age.
  const applicableGuides = useMemo(() => {
    if (!selectedDog) return [];

    return guides.filter((guide) => {
      const breedMatches = matchesGuideBreed(
        guide,
        selectedBreedId
      );

      const ageMatches = matchesGuideAge(
        guide,
        selectedDogAgeInMonths
      );

      return breedMatches && ageMatches;
    });
  }, [
    guides,
    selectedDog,
    selectedBreedId,
    selectedDogAgeInMonths,
  ]);

  // Vaccination record summary.
  const completedCount = records.filter(
    (record) => getStatus(record) === "Completed"
  ).length;

  const upcomingCount = records.filter(
    (record) => getStatus(record) === "Upcoming"
  ).length;

  const overdueCount = records.filter(
    (record) => getStatus(record) === "Overdue"
  ).length;

  // Search and filter vaccination records.
  const visibleRecords = useMemo(() => {
    return records.filter((record) => {
      const status = getStatus(record);
      const searchQuery = search.trim().toLowerCase();

      const matchesSearch =
        (record.dog || "").toLowerCase().includes(searchQuery) ||
        (record.vaccine || "").toLowerCase().includes(searchQuery);

      return (
        matchesSearch &&
        (filter === "All" || status === filter)
      );
    });
  }, [records, filter, search]);

  // Open the add-record form.
  function openAddForm() {
    setEditingId(null);

    setForm({
      ...emptyForm,
      dogId: dogs[0]?.id || "",
    });

    setError("");
    setShowForm(true);
  }

  // Open the edit-record form.
  function openEditForm(record) {
    setEditingId(record.id);

    setForm({
      dogId: record.dogId || "",
      vaccine: record.vaccine || "",
      date: record.date || "",
      nextDate: record.nextDate || "",
      status: record.status || "Upcoming",
      notes: record.notes || "",
    });

    setError("");
    setShowForm(true);
  }

  // Close and reset the record form.
  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
  }

  // Save a vaccination record.
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!dogs.some((dog) => dog.id === form.dogId)) {
      setError("Please select one of your dog profiles.");
      return;
    }

    if (form.nextDate < form.date) {
      setError(
        "The next due date cannot be earlier than the vaccination date."
      );
      return;
    }

    try {
      setSaving(true);

      await saveRecord(
        {
          ...form,
          vaccine: form.vaccine.trim(),
          notes: form.notes.trim(),
        },
        editingId
      );

      closeForm();
    } catch (err) {
      console.error("Vaccination save error:", err);

      setError(
        err.message || "Unable to save vaccination record."
      );
    } finally {
      setSaving(false);
    }
  }

  // Delete a vaccination record.
  async function handleDelete(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this vaccination record?"
    );

    if (!confirmed) return;

    try {
      await deleteRecord(id);
    } catch (err) {
      console.error("Vaccination delete error:", err);

      alert(
        "Unable to delete vaccination record. Please try again."
      );
    }
  }

  // Loading state for vaccination records.
  if (loading) {
    return (
      <main className="vaccinations-page">
        <p>Loading vaccination records...</p>
      </main>
    );
  }

  // Error state for vaccination records.
  if (loadError) {
    return (
      <main className="vaccinations-page">
        <p role="alert">{loadError}</p>

        <button type="button" onClick={refreshRecords}>
          Try Again
        </button>
      </main>
    );
  }

  return (
    <main className="vaccinations-page">

      {/* Page heading */}
      <header className="vaccinations-heading">
        <div className="vaccinations-heading-copy">
          <span className="vaccinations-eyebrow">
            PREVENTIVE CARE
          </span>

          <h1>Vaccination Records</h1>

          <p>
            Manage vaccination history and keep track of upcoming
            due dates for your dogs.
          </p>
        </div>

        <button
          type="button"
          className="vaccinations-primary-button"
          onClick={showForm ? closeForm : openAddForm}
          disabled={dogs.length === 0 && !showForm}
        >
          {showForm ? <X size={18} /> : <Plus size={18} />}

          {showForm ? "Cancel" : "Add Record"}
        </button>
      </header>

      {/* Vaccination Recommendations */}
      <section className="vaccination-form-card">

        <div className="vaccination-form-heading">
          <div className="vaccination-form-heading-icon">
            <Info size={21} />
          </div>

          <div>
            <h2>Vaccination Recommendations</h2>

            <p>
              View available vaccination guidance based on your
              dog's profile.
            </p>
          </div>
        </div>

        {dogs.length > 0 ? (
          <>
            {/* Dog selector and profile information */}
            <div className="vaccination-form">
              <label>
                Select Dog

                <select
                  value={selectedDogId}
                  onChange={(event) =>
                    setSelectedDogId(event.target.value)
                  }
                >
                  {dogs.map((dog) => (
                    <option key={dog.id} value={dog.id}>
                      {dog.name} ({dog.breed || "Breed not provided"})
                    </option>
                  ))}
                </select>
              </label>

              {selectedDog && (
                <div>
                  <p>
                    <strong>Dog:</strong> {selectedDog.name}
                  </p>

                  <p>
                    <strong>Breed:</strong>{" "}
                    {selectedDog.breed || "Not provided"}
                  </p>

                  <p>
                    <strong>Age:</strong>{" "}
                    {selectedDog.age || "Not provided"}
                  </p>

                  <p>
                    <strong>Age in months:</strong>{" "}
                    {selectedDogAgeInMonths !== null
                      ? selectedDogAgeInMonths.toFixed(1)
                      : "Unable to determine"}
                  </p>
                </div>
              )}
            </div>

            {/* Guide loading and error states */}
            {guidesLoading ? (
              <p>Loading vaccination recommendations...</p>
            ) : guideError ? (
              <p role="alert">{guideError}</p>
            ) : applicableGuides.length > 0 ? (

              /* Matching vaccination guides */
              <div className="vaccination-recommendation-list">
                {applicableGuides.map((guide) => {
                  const breedIds = Array.isArray(
                    guide.applicableBreedIds
                  )
                    ? guide.applicableBreedIds
                    : [];

                  const hasRecommendedAge =
                    guide.recommendedAgeMonths !== null &&
                    guide.recommendedAgeMonths !== undefined &&
                    guide.recommendedAgeMonths !== "";

                  const hasBoosterInterval =
                    guide.boosterIntervalMonths !== null &&
                    guide.boosterIntervalMonths !== undefined &&
                    guide.boosterIntervalMonths !== "";

                  const sourceUrl = getSafeSourceUrl(
                    guide.sourceUrl
                  );

                  const guideType =
                    guide.isCore === true
                      ? "Core vaccination guidance"
                      : guide.appliesToAllBreeds === true
                        ? "Guidance for all breeds"
                        : breedIds.length > 0
                          ? "Breed-specific guidance"
                          : "Guidance";

                  return (
                    <article
                      className="vaccination-form-card"
                      key={guide.id}
                    >
                      <h3>
                        <Syringe size={17} />{" "}
                        {guide.vaccineName ||
                          guide.title ||
                          "Vaccination Guide"}
                      </h3>

                      {guide.category && (
                        <p>
                          <strong>Category:</strong>{" "}
                          {guide.category}
                        </p>
                      )}

                      <p>
                        {guide.description ||
                          "No additional guidance has been provided."}
                      </p>

                      <p>
                        <strong>Guide type:</strong>{" "}
                        {guideType}
                      </p>

                      {guide.region && (
                        <p>
                          <strong>Applicable region:</strong>{" "}
                          {guide.region}
                        </p>
                      )}

                      <p>
                        <strong>Applicable age:</strong>{" "}
                        {getGuideAgeDescription(guide)}
                      </p>

                      <p>
                        <strong>Recommended timing:</strong>{" "}
                        {guide.recommendedAgeText ||
                          (hasRecommendedAge
                            ? `${guide.recommendedAgeMonths} months`
                            : "Not specified in this guide")}
                      </p>

                      <p>
                        <strong>Booster schedule:</strong>{" "}
                        {guide.boosterScheduleText ||
                          (hasBoosterInterval
                            ? `${guide.boosterIntervalMonths} months`
                            : "Follow local regulations, vaccine product instructions and veterinary advice")}
                      </p>

                      {guide.scopeNote && (
                        <p>
                          <strong>Important note:</strong>{" "}
                          {guide.scopeNote}
                        </p>
                      )}

                      {guide.sourceName && (
                        <p>
                          <strong>Source:</strong>{" "}

                          {sourceUrl ? (
                            <a
                              href={sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {guide.sourceName}
                              <ExternalLink
                                size={13}
                                style={{
                                  marginLeft: "5px",
                                  verticalAlign: "middle",
                                }}
                              />
                            </a>
                          ) : (
                            guide.sourceName
                          )}
                        </p>
                      )}

                      {guide.guidelineVersion && (
                        <p>
                          <strong>Guideline version:</strong>{" "}
                          {guide.guidelineVersion}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <p>
                No active vaccination guidance matches this dog's
                breed and age. Check the dog profile and available
                vaccination guides.
              </p>
            )}
          </>
        ) : (
          <p>
            Add a dog profile first to view vaccination recommendations.
          </p>
        )}

        <p className="vaccination-demo-notice">
          These recommendations provide general educational
          information only. They do not replace a veterinary
          assessment. Vaccination decisions must consider previous
          vaccination history, local disease risks, applicable laws
          and the instructions for the vaccine product used.
        </p>
      </section>

      {/* Vaccination summary */}
      <section className="vaccination-summary">

        <article className="vaccination-stat">
          <div className="vaccination-stat-icon total">
            <Syringe size={21} />
          </div>

          <div>
            <p>Total Records</p>
            <h2>{records.length}</h2>
          </div>
        </article>

        <article className="vaccination-stat">
          <div className="vaccination-stat-icon completed">
            <CheckCircle2 size={21} />
          </div>

          <div>
            <p>Completed</p>
            <h2>{completedCount}</h2>
          </div>
        </article>

        <article className="vaccination-stat">
          <div className="vaccination-stat-icon upcoming">
            <CalendarDays size={21} />
          </div>

          <div>
            <p>Upcoming</p>
            <h2>{upcomingCount}</h2>
          </div>
        </article>

        <article className="vaccination-stat">
          <div className="vaccination-stat-icon overdue">
            <AlertTriangle size={21} />
          </div>

          <div>
            <p>Overdue</p>
            <h2>{overdueCount}</h2>
          </div>
        </article>

      </section>

      {/* Add/Edit Vaccination Record */}
      {showForm && (
        <section className="vaccination-form-card">

          <div className="vaccination-form-heading">
            <div className="vaccination-form-heading-icon">
              <Syringe size={21} />
            </div>

            <div>
              <h2>
                {editingId
                  ? "Edit Vaccination Record"
                  : "Add Vaccination Record"}
              </h2>

              <p>Enter the vaccination details below.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="vaccination-form">

            <label>
              Dog

              <select
                value={form.dogId}
                onChange={(event) =>
                  setForm({
                    ...form,
                    dogId: event.target.value,
                  })
                }
                required
              >
                <option value="">Select your dog</option>

                {dogs.map((dog) => (
                  <option key={dog.id} value={dog.id}>
                    {dog.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Vaccine name

              <input
                value={form.vaccine}
                onChange={(event) =>
                  setForm({
                    ...form,
                    vaccine: event.target.value,
                  })
                }
                placeholder="e.g. Rabies"
                maxLength={100}
                required
              />
            </label>

            <label>
              Vaccination date

              <input
                type="date"
                value={form.date}
                onChange={(event) =>
                  setForm({
                    ...form,
                    date: event.target.value,
                  })
                }
                required
              />
            </label>

            <label>
              Next due date

              <input
                type="date"
                value={form.nextDate}
                onChange={(event) =>
                  setForm({
                    ...form,
                    nextDate: event.target.value,
                  })
                }
                min={form.date || undefined}
                required
              />
            </label>

            <label>
              Record status

              <select
                value={form.status}
                onChange={(event) =>
                  setForm({
                    ...form,
                    status: event.target.value,
                  })
                }
              >
                <option value="Upcoming">Upcoming</option>
                <option value="Completed">Completed</option>
              </select>
            </label>

            <label>
              Notes

              <input
                value={form.notes}
                onChange={(event) =>
                  setForm({
                    ...form,
                    notes: event.target.value,
                  })
                }
                placeholder="Optional notes"
                maxLength={500}
              />
            </label>

            {error && (
              <p className="vaccination-form-error" role="alert">
                {error}
              </p>
            )}

            <div className="vaccination-form-actions">

              <button
                type="button"
                className="vaccination-secondary-button"
                onClick={closeForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="vaccinations-primary-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Save Record"}
              </button>

            </div>
          </form>
        </section>
      )}

      {/* Vaccination records */}
      <section className="vaccination-records-section">

        <div className="vaccination-records-heading">
          <div>
            <h2>All Vaccination Records</h2>

            <p>
              {visibleRecords.length}{" "}
              {visibleRecords.length === 1 ? "record" : "records"} found
            </p>
          </div>
        </div>

        {/* Search and status filter */}
        <div className="vaccination-toolbar">

          <div className="vaccination-search">
            <Search size={18} />

            <input
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search by dog or vaccine..."
              aria-label="Search vaccination records"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <select
            className="vaccination-filter"
            value={filter}
            onChange={(event) =>
              setFilter(event.target.value)
            }
            aria-label="Filter vaccination records by status"
          >
            <option value="All">All statuses</option>
            <option value="Completed">Completed</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Overdue">Overdue</option>
          </select>

        </div>

        {/* Records table */}
        {visibleRecords.length > 0 ? (

          <div className="vaccination-table-wrapper">
            <table className="vaccination-table">

              <thead>
                <tr>
                  <th>Dog</th>
                  <th>Vaccine</th>
                  <th>Vaccination Date</th>
                  <th>Next Due Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {visibleRecords.map((record) => {
                  const status = getStatus(record);

                  return (
                    <tr key={record.id}>

                      <td>
                        <div className="vaccination-dog-cell">
                          <span className="vaccination-dog-avatar">
                            <PawPrint size={17} />
                          </span>

                          <strong>{record.dog}</strong>
                        </div>
                      </td>

                      <td>
                        <span className="vaccination-vaccine-name">
                          {record.vaccine}
                        </span>
                      </td>

                      <td>{formatDate(record.date)}</td>

                      <td>
                        <span className="vaccination-due-date">
                          <Clock3 size={14} />
                          {formatDate(record.nextDate)}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`vaccination-status ${status.toLowerCase()}`}
                        >
                          <span className="vaccination-status-dot" />
                          {status}
                        </span>
                      </td>

                      <td>
                        <div className="vaccination-row-actions">

                          <button
                            type="button"
                            onClick={() => openEditForm(record)}
                            aria-label="Edit record"
                            title="Edit record"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            className="vaccination-delete-button"
                            onClick={() => handleDelete(record.id)}
                            aria-label="Delete record"
                            title="Delete record"
                          >
                            <Trash2 size={16} />
                          </button>

                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>

            </table>
          </div>

        ) : (

          <div className="vaccination-empty-state">

            <div className="vaccination-empty-icon">
              <Syringe size={25} />
            </div>

            <h3>
              {dogs.length === 0
                ? "Add a dog profile first"
                : "No vaccination records found"}
            </h3>

            <p>
              {dogs.length === 0
                ? "Create a dog profile before adding vaccination records."
                : "Try a different search or status filter, or add a new record."}
            </p>

            {search || filter !== "All" ? (
              <button
                type="button"
                className="vaccination-secondary-button"
                onClick={() => {
                  setSearch("");
                  setFilter("All");
                }}
              >
                Clear filters
              </button>
            ) : dogs.length > 0 ? (
              <button
                type="button"
                className="vaccinations-primary-button"
                onClick={openAddForm}
              >
                <Plus size={17} />
                Add your first record
              </button>
            ) : null}

          </div>
        )}

      </section>

      <p className="vaccination-demo-notice">
        Vaccination records are saved to your account. Confirm
        vaccination schedules and due dates with a veterinarian.
      </p>

    </main>
  );
}
