
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

export default function RequireAdmin() {
  const [access, setAccess] = useState("checking");

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        if (active) setAccess("unauthorized");
        return;
      }

      try {
        const userRef = doc(db, "users", currentUser.uid);
        const userSnapshot = await getDoc(userRef);

        const userData = userSnapshot.exists()
          ? userSnapshot.data()
          : null;

        const isAllowed =
          userData?.role === "admin" &&
          userData?.accountStatus !== "disabled";

        if (!isAllowed) {
          await signOut(auth);

          if (active) setAccess("unauthorized");
          return;
        }

        if (active) setAccess("authorized");
      } catch (error) {
        console.error("Admin access verification error:", error);

        await signOut(auth).catch(() => {});

        if (active) setAccess("error");
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  if (access === "checking") {
    return <p>Checking administrator access...</p>;
  }

  if (access !== "authorized") {
    return <Navigate to="/admin/login" replace />;
  }

  return <Outlet />;
}
