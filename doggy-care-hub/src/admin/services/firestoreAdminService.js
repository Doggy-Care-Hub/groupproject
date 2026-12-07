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

// Shared Firestore helpers for the Admin content-management pages.
export function subscribeToAdminCollection(collectionName, initialItems, onData) {
  let unsubscribe = null;
  let cancelled = false;

  const start = async () => {
    const collectionRef = collection(db, collectionName);
    const existing = await getDocs(collectionRef);

    // Preserve the current demo information on first use, but only seed an
    // empty collection. Existing Firestore data is never overwritten.
    if (existing.empty && initialItems?.length) {
      const batch = writeBatch(db);
      initialItems.forEach((item, index) => {
        const { id, ...data } = item;
        batch.set(doc(db, collectionName, `default-${id ?? index + 1}`), {
          ...data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }

    if (cancelled) return;

    unsubscribe = onSnapshot(
      collectionRef,
      (snapshot) => {
        onData(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })));
      },
      (error) => {
        console.error(`Could not read ${collectionName} from Firestore:`, error);
      }
    );
  };

  start().catch((error) => {
    console.error(`Could not initialize ${collectionName} in Firestore:`, error);
  });

  return () => {
    cancelled = true;
    if (unsubscribe) unsubscribe();
  };
}

export function addAdminDocument(collectionName, data) {
  return addDoc(collection(db, collectionName), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export function updateAdminDocument(collectionName, documentId, data) {
  return updateDoc(doc(db, collectionName, documentId), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export function deleteAdminDocument(collectionName, documentId) {
  return deleteDoc(doc(db, collectionName, documentId));
}
