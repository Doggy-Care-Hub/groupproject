import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Plus,
  CalendarDays,
  Clock,
  CheckCircle2,
  Trash2,
  PawPrint,
  Pencil,
  X,
} from "lucide-react";
import { auth, db } from "../firebase";
import {
  collection,
  getDocs,
  query,
  where,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";

const emptyForm = {
  dogId: "",
  title: "",
  date: "",
  time: "09:00",
  type: "General Care",
};

function formatDate(value) {
  if (!value) return "No date";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getToday() {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

export default function Reminders() {
  const [dogs, setDogs] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState("All");
  const [form, setForm] = useState(emptyForm);

  const uid = auth.currentUser?.uid;

  async function loadData() {
    if (!auth.currentUser) {
      setError("Please log in to view reminders.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const currentUid = auth.currentUser.uid;

      const [dogSnapshot, reminderSnapshot] = await Promise.all([
        getDocs(collection(db, "users", currentUid, "dogs")),
        getDocs(
          query(
            collection(db, "reminders"),
            where("ownerUid", "==", currentUid)
          )
        ),
      ]);

      setDogs(
        dogSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }))
      );

      setReminders(
        reminderSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }))
      );
    } catch (err) {
      console.error("Reminder loading error:", err);
      setError("Unable to load reminders. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const pendingCount = reminders.filter((item) => !item.completed).length;
  const completedCount = reminders.filter((item) => item.completed).length;

  const todayCount = reminders.filter(
    (item) => !item.completed && item.date === getToday()
  ).length;

  const visibleReminders = useMemo(() => {
    return reminders
      .filter((item) => {
        if (filter === "Pending") return !item.completed;
        if (filter === "Completed") return item.completed;
        return true;
      })
      .sort((a, b) =>
        `${a.date || ""}T${a.time || "00:00"}`.localeCompare(
          `${b.date || ""}T${b.time || "00:00"}`
        )
      );
  }, [reminders, filter]);

  function openAddForm() {
    setEditingId(null);
    setForm({
      ...emptyForm,
      dogId: dogs[0]?.id || "",
    });
    setError("");
    setShowForm(true);
  }

  function openEditForm(reminder) {
    setEditingId(reminder.id);
    setForm({
      dogId: reminder.dogId || "",
      title: reminder.title || "",
      date: reminder.date || "",
      time: reminder.time || "09:00",
      type: reminder.type || "General Care",
    });
    setError("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!auth.currentUser) {
      setError("Please log in first.");
      return;
    }

    if (form.date < getToday()) {
      setError("Please select today or a future date.");
      return;
    }

    const selectedDog = dogs.find((dog) => dog.id === form.dogId);

    if (!selectedDog) {
      setError("Please select one of your dog profiles.");
      return;
    }

    try {
      setSaving(true);

      const reminderData = {
        ownerUid: auth.currentUser.uid,
        dogId: selectedDog.id,
        dogName: selectedDog.name,
        title: form.title.trim(),
        date: form.date,
        time: form.time,
        type: form.type,
        updatedAt: serverTimestamp(),
      };

      if (editingId) {
        await updateDoc(doc(db, "reminders", editingId), reminderData);

        setReminders((current) =>
          current.map((item) =>
            item.id === editingId
              ? { ...item, ...reminderData, completed: item.completed }
              : item
          )
        );
      } else {
        const result = await addDoc(collection(db, "reminders"), {
          ...reminderData,
          completed: false,
          completedAt: null,
          createdAt: serverTimestamp(),
        });

        setReminders((current) => [
          ...current,
          {
            ...reminderData,
            id: result.id,
            completed: false,
          },
        ]);
      }

      closeForm();
    } catch (err) {
      console.error("Reminder save error:", err);
      setError("Unable to save reminder. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleCompleted(reminder) {
    try {
      const nextStatus = !reminder.completed;

      await updateDoc(doc(db, "reminders", reminder.id), {
        completed: nextStatus,
        completedAt: nextStatus ? serverTimestamp() : null,
        updatedAt: serverTimestamp(),
      });

      setReminders((current) =>
        current.map((item) =>
          item.id === reminder.id
            ? { ...item, completed: nextStatus }
            : item
        )
      );
    } catch (err) {
      console.error("Reminder update error:", err);
      alert("Unable to update reminder status.");
    }
  }

  async function deleteReminder(id) {
    if (!window.confirm("Delete this reminder?")) return;

    try {
      await deleteDoc(doc(db, "reminders", id));

      setReminders((current) =>
        current.filter((item) => item.id !== id)
      );
    } catch (err) {
      console.error("Reminder deletion error:", err);
      alert("Unable to delete reminder.");
    }
  }

  if (loading) {
    return <main className="reminders-page"><p>Loading reminders...</p></main>;
  }

  if (error && reminders.length === 0 && dogs.length === 0) {
    return (
      <main className="reminders-page">
        <p role="alert">{error}</p>
        <button type="button" onClick={loadData}>Try Again</button>
      </main>
    );
  }

  return (
    <main className="reminders-page">
      <header className="reminders-heading">
        <div>
          <span className="reminders-eyebrow">CARE PLANNER</span>
          <h1>Reminders</h1>
          <p>
            Stay organized with your dogs' vaccination, grooming,
            and everyday care schedules.
          </p>
        </div>

        <button
          type="button"
          className="reminders-primary-button"
          onClick={showForm ? closeForm : openAddForm}
          disabled={!showForm && dogs.length === 0}
        >
          {showForm ? <X size={18} /> : <Plus size={18} />}
          {showForm ? "Cancel" : "Add Reminder"}
        </button>
      </header>

      <section className="reminders-summary">
        <article className="reminders-stat">
          <span className="reminders-stat-icon total"><Bell size={21} /></span>
          <div><p>Total Reminders</p><h2>{reminders.length}</h2></div>
        </article>

        <article className="reminders-stat">
          <span className="reminders-stat-icon pending"><Clock size={21} /></span>
          <div><p>Pending</p><h2>{pendingCount}</h2></div>
        </article>

        <article className="reminders-stat">
          <span className="reminders-stat-icon today"><CalendarDays size={21} /></span>
          <div><p>Due Today</p><h2>{todayCount}</h2></div>
        </article>

        <article className="reminders-stat">
          <span className="reminders-stat-icon completed"><CheckCircle2 size={21} /></span>
          <div><p>Completed</p><h2>{completedCount}</h2></div>
        </article>
      </section>

      {showForm && (
        <section className="reminders-form-card">
          <h2>{editingId ? "Edit Reminder" : "Create a Reminder"}</h2>
          <p>Add an activity you want to remember for your dog.</p>

          <form onSubmit={handleSubmit} className="reminders-form">
            <label>
              Dog
              <select
                value={form.dogId}
                onChange={(event) => setForm({ ...form, dogId: event.target.value })}
                required
              >
                <option value="">Select your dog</option>
                {dogs.map((dog) => (
                  <option key={dog.id} value={dog.id}>{dog.name}</option>
                ))}
              </select>
            </label>

            <label>
              Reminder title
              <input
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="e.g. Give flea prevention"
                maxLength={100}
                required
              />
            </label>

            <label>
              Date
              <input
                type="date"
                min={getToday()}
                value={form.date}
                onChange={(event) => setForm({ ...form, date: event.target.value })}
                required
              />
            </label>

            <label>
              Time
              <input
                type="time"
                value={form.time}
                onChange={(event) => setForm({ ...form, time: event.target.value })}
                required
              />
            </label>

            <label>
              Reminder type
              <select
                value={form.type}
                onChange={(event) => setForm({ ...form, type: event.target.value })}
              >
                <option value="Vaccination">Vaccination</option>
                <option value="Health Check">Health Check</option>
                <option value="Grooming">Grooming</option>
                <option value="Feeding">Feeding</option>
                <option value="Medication">Medication</option>
                <option value="General Care">General Care</option>
              </select>
            </label>

            {error && <p className="reminders-error" role="alert">{error}</p>}

            <div className="reminders-form-actions">
              <button type="button" className="reminders-secondary-button" onClick={closeForm}>
                Cancel
              </button>
              <button type="submit" className="reminders-primary-button" disabled={saving}>
                {saving ? "Saving..." : editingId ? "Save Changes" : "Save Reminder"}
              </button>
            </div>
          </form>
        </section>
      )}

      {dogs.length === 0 && (
        <p className="reminders-demo-notice">
          Add a dog profile before creating reminders.
        </p>
      )}

      <section className="reminders-list-section">
        <div className="reminders-list-heading">
          <div>
            <h2>Your Reminders</h2>
            <p>Track upcoming activities and completed tasks.</p>
          </div>

          <select
            className="reminders-filter"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            aria-label="Filter reminders"
          >
            <option value="All">All reminders</option>
            <option value="Pending">Pending</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        {visibleReminders.length > 0 ? (
          <div className="reminders-list">
            {visibleReminders.map((reminder) => (
              <article
                className={`reminder-card ${reminder.completed ? "is-completed" : ""}`}
                key={reminder.id}
              >
                <div className="reminder-date">
                  <CalendarDays size={19} />
                  <span>{formatDate(reminder.date)}</span>
                  <small>{reminder.time}</small>
                </div>

                <div className="reminder-main">
                  <div className="reminder-title-row">
                    <h3>{reminder.title}</h3>
                    <span className={`reminder-type ${(reminder.type || "").toLowerCase().replace(/\s+/g, "-")}`}>
                      {reminder.type}
                    </span>
                  </div>

                  <p className="reminder-dog">
                    <PawPrint size={15} /> {reminder.dogName}
                  </p>

                  <span className={`reminder-status ${reminder.completed ? "completed" : "pending"}`}>
                    {reminder.completed ? "Completed" : "Pending"}
                  </span>
                </div>

                <div className="reminder-actions">
                  <button
                    type="button"
                    className="reminder-complete-button"
                    onClick={() => toggleCompleted(reminder)}
                  >
                    <CheckCircle2 size={16} />
                    {reminder.completed ? "Undo" : "Complete"}
                  </button>

                  <button
                    type="button"
                    className="reminder-delete-button"
                    onClick={() => openEditForm(reminder)}
                    aria-label={`Edit reminder: ${reminder.title}`}
                    title="Edit reminder"
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    type="button"
                    className="reminder-delete-button"
                    onClick={() => deleteReminder(reminder.id)}
                    aria-label={`Delete reminder: ${reminder.title}`}
                    title="Delete reminder"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="reminders-empty-state">
            <Bell size={27} />
            <h3>No reminders found</h3>
            <p>Try another filter or create a new reminder.</p>
          </div>
        )}
      </section>

      <p className="reminders-demo-notice">
        Reminders are saved to your account. These are in-app reminders;
        automatic push notifications require a separate notification service.
      </p>
    </main>
  );
}
