
import { useCallback, useEffect, useState } from "react";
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
  runTransaction,
} from "firebase/firestore";

export function useDogRecords(collectionName) {
  const [dogs, setDogs] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const uid = auth.currentUser?.uid;

  const loadRecords = useCallback(async () => {
    if (!uid) {
      setLoadError("Please log in to access your records.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setLoadError("");

      const [dogSnapshot, recordSnapshot] = await Promise.all([
        getDocs(collection(db, "users", uid, "dogs")),
        getDocs(
          query(
            collection(db, collectionName),
            where("ownerUid", "==", uid)
          )
        ),
      ]);

      const dogList = dogSnapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      const dogNames = new Map(
        dogList.map((dog) => [dog.id, dog.name])
      );

      const recordList = recordSnapshot.docs.map((item) => {
        const data = item.data();

        return {
          ...data,
          id: item.id,
          dog: data.dogName || dogNames.get(data.dogId) || "Unknown dog",
        };
      });

      setDogs(dogList);
      setRecords(recordList);
    } catch (error) {
      console.error(`Error loading ${collectionName}:`, error);
      setLoadError("Unable to load records. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [uid, collectionName]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  // Save a record and synchronize its vaccination reminder.
  const saveRecord = async (values, editingId = null) => {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      throw new Error("Please log in first.");
    }

    const selectedDog = dogs.find(
      (dog) => dog.id === values.dogId
    );

    if (!selectedDog) {
      throw new Error("Please select a valid dog profile.");
    }

    const { dogId, ...fields } = values;

    const recordData = {
      ...fields,
      ownerUid: currentUser.uid,
      dogId,
      dogName: selectedDog.name,
      updatedAt: serverTimestamp(),
    };

    let recordId;

    if (collectionName === "vaccinationRecords") {
      const recordRef = editingId
        ? doc(db, collectionName, editingId)
        : doc(collection(db, collectionName));

      const reminderRef = doc(
        db,
        "reminders",
        `vaccination_${recordRef.id}`
      );

      const nextDate =
        typeof fields.nextDate === "string"
          ? fields.nextDate.trim()
          : "";

      // Find existing linked reminders only when they need to be removed.
      // This query is restricted to the signed-in user's documents.
      let linkedReminderRefs = [];

      if (!nextDate) {
        const linkedSnapshot = await getDocs(
          query(
            collection(db, "reminders"),
            where("ownerUid", "==", currentUser.uid),
            where("vaccinationRecordId", "==", recordRef.id)
          )
        );

        linkedReminderRefs = linkedSnapshot.docs.map(
          (item) => item.ref
        );
      }

      await runTransaction(db, async (transaction) => {
        if (editingId) {
          transaction.update(recordRef, recordData);
        } else {
          transaction.set(recordRef, {
            ...recordData,
            createdAt: serverTimestamp(),
          });
        }

        if (nextDate) {
          // A deterministic document ID avoids duplicate reminders.
          // No transaction.get() is needed for a new reminder.
          const reminderData = {
            ownerUid: currentUser.uid,
            dogId,
            dogName: selectedDog.name,
            title: `${String(
              fields.vaccine || "Vaccination"
            ).trim()} vaccination due`,
            date: nextDate,
            time: "09:00",
            type: "Vaccination",
            completed: false,
            completedAt: null,
            source: "vaccinationRecord",
            vaccinationRecordId: recordRef.id,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

          transaction.set(reminderRef, reminderData);
        } else {
          // Remove any existing linked automatic reminders.
          linkedReminderRefs.forEach((reminderDocument) => {
            transaction.delete(reminderDocument);
          });
        }
      });

      recordId = recordRef.id;
    } else {
      // Keep existing behaviour for other record collections.
      if (editingId) {
        await updateDoc(
          doc(db, collectionName, editingId),
          recordData
        );

        recordId = editingId;
      } else {
        const documentRef = await addDoc(
          collection(db, collectionName),
          {
            ...recordData,
            createdAt: serverTimestamp(),
          }
        );

        recordId = documentRef.id;
      }
    }

    // Update local records after successful database operations.
    if (editingId) {
      setRecords((current) =>
        current.map((record) =>
          record.id === editingId
            ? {
                ...record,
                ...fields,
                id: editingId,
                ownerUid: currentUser.uid,
                dogId,
                dogName: selectedDog.name,
                dog: selectedDog.name,
              }
            : record
        )
      );
    } else {
      setRecords((current) => [
        ...current,
        {
          ...fields,
          id: recordId,
          ownerUid: currentUser.uid,
          dogId,
          dogName: selectedDog.name,
          dog: selectedDog.name,
        },
      ]);
    }

    return recordId;
  };

  // Delete a record and its linked automatic vaccination reminders.
  const deleteRecord = async (recordId) => {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      throw new Error("Please log in first.");
    }

    const recordRef = doc(db, collectionName, recordId);

    if (collectionName === "vaccinationRecords") {
      // Find existing linked reminders before starting the transaction.
      const linkedSnapshot = await getDocs(
        query(
          collection(db, "reminders"),
          where("ownerUid", "==", currentUser.uid),
          where("vaccinationRecordId", "==", recordId)
        )
      );

      const linkedReminderRefs = linkedSnapshot.docs.map(
        (item) => item.ref
      );

      await runTransaction(db, async (transaction) => {
        transaction.delete(recordRef);

        linkedReminderRefs.forEach((reminderDocument) => {
          transaction.delete(reminderDocument);
        });
      });
    } else {
      await deleteDoc(recordRef);
    }

    setRecords((current) =>
      current.filter((record) => record.id !== recordId)
    );
  };

  return {
    dogs,
    records,
    loading,
    loadError,
    saveRecord,
    deleteRecord,
    refreshRecords: loadRecords,
  };
}
