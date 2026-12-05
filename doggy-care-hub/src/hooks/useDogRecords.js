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

    if (editingId) {
      await updateDoc(
        doc(db, collectionName, editingId),
        recordData
      );

      setRecords((current) =>
        current.map((record) =>
          record.id === editingId
            ? {
                ...record,
                ...fields,
                dogId,
                dogName: selectedDog.name,
                dog: selectedDog.name,
              }
            : record
        )
      );
    } else {
      const documentRef = await addDoc(
        collection(db, collectionName),
        {
          ...recordData,
          createdAt: serverTimestamp(),
        }
      );

      setRecords((current) => [
        ...current,
        {
          ...fields,
          id: documentRef.id,
          dogId,
          dogName: selectedDog.name,
          dog: selectedDog.name,
        },
      ]);
    }
  };

  const deleteRecord = async (recordId) => {
    if (!auth.currentUser) {
      throw new Error("Please log in first.");
    }

    await deleteDoc(doc(db, collectionName, recordId));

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
