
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
  AlertTriangle,
  Check,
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
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

const emptyForm = {
  dogId: "",
  title: "",
  date: "",
  time: "09:00",
  type: "General Care",
};

const NOTIFICATION_WINDOW_DAYS = 7;

// Get today's date in YYYY-MM-DD format.
function getToday() {
  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

// Parse date-only values without timezone conversion.
function parseDateOnly(value) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const parts = value.split("-").map(Number);

  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return null;
  }

  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

// Format date for display.
function formatDate(value) {
  const date = parseDateOnly(value);

  if (!date) return "No date";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Calculate calendar-day difference.
// Negative = overdue, zero = today, positive = future.
function getDaysFromToday(value) {
  const target = parseDateOnly(value);
  const today = parseDateOnly(getToday());

  if (!target || !today) return null;

  const targetUTC = Date.UTC(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  );

  const todayUTC = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  return Math.round(
    (targetUTC - todayUTC) / (24 * 60 * 60 * 1000)
  );
}

// Create notification text from a reminder.
function getNotificationMessage(reminder, notificationType) {
  const dogName = reminder.dogName || "Your dog";
  const title = reminder.title || "Care reminder";
  const date = formatDate(reminder.date);

  if (notificationType === "overdue") {
    return `${title} for ${dogName} was due on ${date}. Please review this overdue reminder.`;
  }

  if (notificationType === "due_today") {
    return `${title} for ${dogName} is due today (${date}).`;
  }

  return `${title} for ${dogName} is coming up on ${date}.`;
}

// Synchronize in-app notifications with the user's reminders.
// One deterministic notification document is used per reminder.
async function syncReminderNotifications(uid, reminderList) {
  const notificationsRef = collection(
    db,
    "users",
    uid,
    "notifications"
  );

  const existingSnapshot = await getDocs(notificationsRef);

  const existingNotifications = existingSnapshot.docs.map(
    (item) => ({
      id: item.id,
      ...item.data(),
    })
  );

  const existingById = new Map(
    existingNotifications.map((item) => [item.id, item])
  );

  const activeNotificationIds = new Set();
  const writeOperations = [];

  for (const reminder of reminderList) {
    if (reminder.completed) continue;

    const daysFromToday = getDaysFromToday(reminder.date);

    // Ignore invalid dates and reminders more than 7 days away.
    if (
      daysFromToday === null ||
      daysFromToday > NOTIFICATION_WINDOW_DAYS
    ) {
      continue;
    }

    let notificationType = "upcoming";

    if (daysFromToday < 0) {
      notificationType = "overdue";
    } else if (daysFromToday === 0) {
      notificationType = "due_today";
    }

    const notificationId = `reminder_${reminder.id}`;

    activeNotificationIds.add(notificationId);

    const existing = existingById.get(notificationId);

    // Preserve read state only when the same active notification
    // still refers to the same due date and notification type.
    const isSameNotification =
      existing?.isActive === true &&
      existing?.notificationType === notificationType &&
      existing?.reminderDate === reminder.date;

    const notificationData = {
      ownerUid: uid,
      reminderId: reminder.id,
      dogId: reminder.dogId || "",
      dogName: reminder.dogName || "",
      title: reminder.title || "Care reminder",
      message: getNotificationMessage(
        reminder,
        notificationType
      ),
      reminderType: reminder.type || "General Care",
      reminderDate: reminder.date,
      reminderTime: reminder.time || "09:00",
      notificationType,
      priority:
        notificationType === "overdue" ? "high" : "normal",
      readStatus: isSameNotification
        ? existing.readStatus || "unread"
        : "unread",
      isActive: true,
      createdAt: existing?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
      resolvedAt: null,
    };

    const notificationRef = doc(
      db,
      "users",
      uid,
      "notifications",
      notificationId
    );

    writeOperations.push(
      setDoc(notificationRef, notificationData, {
        merge: true,
      })
    );
  }

  // Resolve notifications whose reminders are completed,
  // deleted, or no longer within the notification window.
  for (const existing of existingNotifications) {
    if (
      existing.isActive === true &&
      !activeNotificationIds.has(existing.id)
    ) {
      const notificationRef = doc(
        db,
        "users",
        uid,
        "notifications",
        existing.id
      );

      writeOperations.push(
        updateDoc(notificationRef, {
          isActive: false,
          resolvedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }
  }

  await Promise.all(writeOperations);

  // Read the updated active notifications.
  const updatedSnapshot = await getDocs(notificationsRef);

  return updatedSnapshot.docs
    .map((item) => ({
      id: item.id,
      ...item.data(),
    }))
    .filter((item) => item.isActive === true)
    .sort((a, b) => {
      // Overdue items appear before other notifications.
      const priorityA =
        a.notificationType === "overdue" ? 0 : 1;

      const priorityB =
        b.notificationType === "overdue" ? 0 : 1;

      if (priorityA !== priorityB) {
        return priorityA - priorityB;
      }

      return (
        `${a.reminderDate || ""}T${a.reminderTime || "00:00"}`
      ).localeCompare(
        `${b.reminderDate || ""}T${b.reminderTime || "00:00"}`
      );
    });
}

export default function Reminders() {
  const [dogs, setDogs] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notificationError, setNotificationError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState("All");
  const [form, setForm] = useState(emptyForm);

  const currentUid = auth.currentUser?.uid || "";

  // Synchronize the notification list with Firestore.
  async function refreshNotifications(reminderList) {
    const uid = auth.currentUser?.uid;

    if (!uid) return;

    try {
      const updatedNotifications =
        await syncReminderNotifications(uid, reminderList);

      setNotifications(updatedNotifications);
      setNotificationError("");
    } catch (err) {
      console.error("Notification synchronization error:", err);

      setNotificationError(
        "Unable to load notifications. Please check your Firestore notification permissions."
      );
    }
  }

  // Load dogs and reminders from Firestore.
  async function loadData() {
    if (!auth.currentUser) {
      setError("Please log in to view reminders.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const uid = auth.currentUser.uid;

      const [dogSnapshot, reminderSnapshot] = await Promise.all([
        getDocs(collection(db, "users", uid, "dogs")),
        getDocs(
          query(
            collection(db, "reminders"),
            where("ownerUid", "==", uid)
          )
        ),
      ]);

      const dogsList = dogSnapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      const remindersList = reminderSnapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      setDogs(dogsList);
      setReminders(remindersList);

      // Notification errors do not prevent the reminders page
      // from loading.
      await refreshNotifications(remindersList);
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

  const pendingCount = reminders.filter(
    (item) => !item.completed
  ).length;

  const completedCount = reminders.filter(
    (item) => item.completed
  ).length;

  const todayCount = reminders.filter(
    (item) =>
      !item.completed &&
      item.date === getToday()
  ).length;

  const unreadNotificationCount = notifications.filter(
    (item) => item.readStatus !== "read"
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

  // Open Add Reminder form.
  function openAddForm() {
    setEditingId(null);

    setForm({
      ...emptyForm,
      dogId: dogs[0]?.id || "",
    });

    setError("");
    setShowForm(true);
  }

  // Open Edit Reminder form.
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

  // Close and reset the form.
  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
  }

  // Save a new reminder or update an existing reminder.
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!auth.currentUser) {
      setError("Please log in first.");
      return;
    }

    if (!parseDateOnly(form.date)) {
      setError("Please select a valid reminder date.");
      return;
    }

    if (form.date < getToday()) {
      setError("Please select today or a future date.");
      return;
    }

    const selectedDog = dogs.find(
      (dog) => dog.id === form.dogId
    );

    if (!selectedDog) {
      setError("Please select one of your dog profiles.");
      return;
    }

    if (!form.title.trim()) {
      setError("Please enter a reminder title.");
      return;
    }

    try {
      setSaving(true);

      const uid = auth.currentUser.uid;

      const reminderData = {
        ownerUid: uid,
        dogId: selectedDog.id,
        dogName: selectedDog.name,
        title: form.title.trim(),
        date: form.date,
        time: form.time,
        type: form.type,
        updatedAt: serverTimestamp(),
      };

      let updatedReminders;

      if (editingId) {
        await updateDoc(
          doc(db, "reminders", editingId),
          reminderData
        );

        updatedReminders = reminders.map((item) =>
          item.id === editingId
            ? {
                ...item,
                ...reminderData,
                completed: item.completed,
              }
            : item
        );
      } else {
        const result = await addDoc(
          collection(db, "reminders"),
          {
            ...reminderData,
            completed: false,
            completedAt: null,
            createdAt: serverTimestamp(),
          }
        );

        updatedReminders = [
          ...reminders,
          {
            ...reminderData,
            id: result.id,
            completed: false,
            completedAt: null,
          },
        ];
      }

      setReminders(updatedReminders);

      await refreshNotifications(updatedReminders);

      closeForm();
    } catch (err) {
      console.error("Reminder save error:", err);
      setError("Unable to save reminder. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  // Mark a reminder completed or pending.
  async function toggleCompleted(reminder) {
    try {
      const nextStatus = !reminder.completed;

      await updateDoc(
        doc(db, "reminders", reminder.id),
        {
          completed: nextStatus,
          completedAt: nextStatus
            ? serverTimestamp()
            : null,
          updatedAt: serverTimestamp(),
        }
      );

      const updatedReminders = reminders.map((item) =>
        item.id === reminder.id
          ? {
              ...item,
              completed: nextStatus,
            }
          : item
      );

      setReminders(updatedReminders);

      await refreshNotifications(updatedReminders);
    } catch (err) {
      console.error("Reminder update error:", err);
      alert("Unable to update reminder status.");
    }
  }

  // Delete a reminder.
  async function deleteReminder(id) {
    if (!window.confirm("Delete this reminder?")) return;

    try {
      await deleteDoc(doc(db, "reminders", id));

      const updatedReminders = reminders.filter(
        (item) => item.id !== id
      );

      setReminders(updatedReminders);

      await refreshNotifications(updatedReminders);
    } catch (err) {
      console.error("Reminder deletion error:", err);
      alert("Unable to delete reminder.");
    }
  }

  // Mark one notification as read.
  async function handleMarkAsRead(notification) {
    try {
      const uid = auth.currentUser?.uid;

      if (!uid) {
        alert("Please log in first.");
        return;
      }

      await updateDoc(
        doc(
          db,
          "users",
          uid,
          "notifications",
          notification.id
        ),
        {
          readStatus: "read",
          readAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );

      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id
            ? {
                ...item,
                readStatus: "read",
              }
            : item
        )
      );
    } catch (err) {
      console.error("Mark notification as read error:", err);
      alert("Unable to update notification.");
    }
  }

  // Mark all active notifications as read.
  async function handleMarkAllAsRead() {
    const uid = auth.currentUser?.uid;

    if (!uid) {
      alert("Please log in first.");
      return;
    }

    const unreadNotifications = notifications.filter(
      (item) => item.readStatus !== "read"
    );

    if (unreadNotifications.length === 0) return;

    try {
      await Promise.all(
        unreadNotifications.map((notification) =>
          updateDoc(
            doc(
              db,
              "users",
              uid,
              "notifications",
              notification.id
            ),
            {
              readStatus: "read",
              readAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }
          )
        )
      );

      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          readStatus: "read",
        }))
      );
    } catch (err) {
      console.error("Mark all notifications as read error:", err);
      alert("Unable to update all notifications.");
    }
  }

  if (loading) {
    return (
      <main className="reminders-page">
        <p>Loading reminders...</p>
      </main>
    );
  }

  if (error && reminders.length === 0 && dogs.length === 0) {
    return (
      <main className="reminders-page">
        <p role="alert">{error}</p>

        <button type="button" onClick={loadData}>
          Try Again
        </button>
      </main>
    );
  }

  return (
    <main className="reminders-page">

      {/* Page heading */}
      <header className="reminders-heading">
        <div>
          <span className="reminders-eyebrow">
            CARE PLANNER
          </span>

          <h1>Reminders</h1>

          <p>
            Stay organized with your dogs' vaccination, grooming,
            and everyday care schedules.
          </p>
        </div>

        <div className="reminders-header-actions">
          <button
            type="button"
            className="reminders-secondary-button"
            onClick={() =>
              setShowNotifications((current) => !current)
            }
            aria-expanded={showNotifications}
          >
            <Bell size={18} />
            Notifications
            {unreadNotificationCount > 0 && (
              <span className="reminders-notification-count">
                {unreadNotificationCount}
              </span>
            )}
          </button>

          <button
            type="button"
            className="reminders-primary-button"
            onClick={showForm ? closeForm : openAddForm}
            disabled={!showForm && dogs.length === 0}
          >
            {showForm ? <X size={18} /> : <Plus size={18} />}
            {showForm ? "Cancel" : "Add Reminder"}
          </button>
        </div>
      </header>

      {/* Reminder summary */}
      <section className="reminders-summary">

        <article className="reminders-stat">
          <span className="reminders-stat-icon total">
            <Bell size={21} />
          </span>

          <div>
            <p>Total Reminders</p>
            <h2>{reminders.length}</h2>
          </div>
        </article>

        <article className="reminders-stat">
          <span className="reminders-stat-icon pending">
            <Clock size={21} />
          </span>

          <div>
            <p>Pending</p>
            <h2>{pendingCount}</h2>
          </div>
        </article>

        <article className="reminders-stat">
          <span className="reminders-stat-icon today">
            <CalendarDays size={21} />
          </span>

          <div>
            <p>Due Today</p>
            <h2>{todayCount}</h2>
          </div>
        </article>

        <article className="reminders-stat">
          <span className="reminders-stat-icon completed">
            <CheckCircle2 size={21} />
          </span>

          <div>
            <p>Completed</p>
            <h2>{completedCount}</h2>
          </div>
        </article>

      </section>

      {/* In-App Notification Panel */}
      {showNotifications && (
        <section className="reminders-form-card">

          <div className="reminders-list-heading">
            <div>
              <h2>
                <Bell size={19} /> Notifications
              </h2>

              <p>
                {unreadNotificationCount} unread notification(s)
              </p>
            </div>

            {unreadNotificationCount > 0 && (
              <button
                type="button"
                className="reminders-secondary-button"
                onClick={handleMarkAllAsRead}
              >
                <Check size={16} />
                Mark all as read
              </button>
            )}
          </div>

          {notificationError && (
            <p className="reminders-error" role="alert">
              {notificationError}
            </p>
          )}

          {notifications.length > 0 ? (
            <div className="reminders-list">

              {notifications.map((notification) => {
                const isOverdue =
                  notification.notificationType === "overdue";

                const isDueToday =
                  notification.notificationType === "due_today";

                const isRead =
                  notification.readStatus === "read";

                return (
                  <article
                    className={`reminder-card ${isRead ? "is-completed" : ""}`}
                    key={notification.id}
                  >

                    <div className="reminder-date">
                      {isOverdue ? (
                        <AlertTriangle size={19} />
                      ) : (
                        <CalendarDays size={19} />
                      )}

                      <span>
                        {formatDate(notification.reminderDate)}
                      </span>

                      <small>
                        {notification.reminderTime || "09:00"}
                      </small>
                    </div>

                    <div className="reminder-main">

                      <div className="reminder-title-row">
                        <h3>{notification.title}</h3>

                        <span
                          className={`reminder-type ${
                            isOverdue
                              ? "overdue"
                              : isDueToday
                                ? "due-today"
                                : "upcoming"
                          }`}
                        >
                          {isOverdue
                            ? "Overdue"
                            : isDueToday
                              ? "Due Today"
                              : "Upcoming"}
                        </span>
                      </div>

                      <p className="reminder-dog">
                        <PawPrint size={15} />
                        {notification.dogName || "Your dog"}
                      </p>

                      <p>{notification.message}</p>

                      <span
                        className={`reminder-status ${
                          isRead ? "completed" : "pending"
                        }`}
                      >
                        {isRead ? "Read" : "Unread"}
                      </span>

                    </div>

                    <div className="reminder-actions">
                      {!isRead && (
                        <button
                          type="button"
                          className="reminder-complete-button"
                          onClick={() =>
                            handleMarkAsRead(notification)
                          }
                        >
                          <CheckCircle2 size={16} />
                          Mark as read
                        </button>
                      )}
                    </div>

                  </article>
                );
              })}

            </div>
          ) : (
            <div className="reminders-empty-state">
              <Bell size={27} />

              <h3>No active notifications</h3>

              <p>
                Reminders due today, overdue reminders and
                reminders within the next 7 days will appear here.
              </p>
            </div>
          )}

          <p className="reminders-demo-notice">
            In-app notifications are synchronized when this page
            loads or when a reminder changes. They do not provide
            background alerts or push notifications.
          </p>

        </section>
      )}

      {/* Add/Edit Reminder Form */}
      {showForm && (
        <section className="reminders-form-card">

          <h2>
            {editingId ? "Edit Reminder" : "Create a Reminder"}
          </h2>

          <p>Add an activity you want to remember for your dog.</p>

          <form onSubmit={handleSubmit} className="reminders-form">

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
              Reminder title

              <input
                value={form.title}
                onChange={(event) =>
                  setForm({
                    ...form,
                    title: event.target.value,
                  })
                }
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
              Time

              <input
                type="time"
                value={form.time}
                onChange={(event) =>
                  setForm({
                    ...form,
                    time: event.target.value,
                  })
                }
                required
              />
            </label>

            <label>
              Reminder type

              <select
                value={form.type}
                onChange={(event) =>
                  setForm({
                    ...form,
                    type: event.target.value,
                  })
                }
              >
                <option value="Vaccination">Vaccination</option>
                <option value="Health Check">Health Check</option>
                <option value="Grooming">Grooming</option>
                <option value="Feeding">Feeding</option>
                <option value="Medication">Medication</option>
                <option value="General Care">General Care</option>
              </select>
            </label>

            {error && (
              <p className="reminders-error" role="alert">
                {error}
              </p>
            )}

            <div className="reminders-form-actions">

              <button
                type="button"
                className="reminders-secondary-button"
                onClick={closeForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="reminders-primary-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Save Reminder"}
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

      {/* Reminder List */}
      <section className="reminders-list-section">

        <div className="reminders-list-heading">
          <div>
            <h2>Your Reminders</h2>

            <p>
              Track upcoming activities and completed tasks.
            </p>
          </div>

          <select
            className="reminders-filter"
            value={filter}
            onChange={(event) =>
              setFilter(event.target.value)
            }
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
                className={`reminder-card ${
                  reminder.completed ? "is-completed" : ""
                }`}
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

                    <span
                      className={`reminder-type ${(reminder.type || "")
                        .toLowerCase()
                        .replace(/\s+/g, "-")}`}
                    >
                      {reminder.type}
                    </span>
                  </div>

                  <p className="reminder-dog">
                    <PawPrint size={15} />
                    {reminder.dogName}
                  </p>

                  <span
                    className={`reminder-status ${
                      reminder.completed ? "completed" : "pending"
                    }`}
                  >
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

            <p>
              Try another filter or create a new reminder.
            </p>
          </div>
        )}

      </section>

      <p className="reminders-demo-notice">
        Reminders and in-app notifications are saved to your
        account. Background and push notifications require a
        separate notification service.
      </p>

    </main>
  );
}
