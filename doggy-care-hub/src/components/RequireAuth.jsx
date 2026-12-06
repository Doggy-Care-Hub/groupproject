
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "../firebase";

export default function RequireAuth() {
  const [access, setAccess] = useState("checking");

  useEffect(() => {
    let active = true;
    let unsubscribeProfile = null;

    const unsubscribeAuth = onAuthStateChanged(
      auth,
      (currentUser) => {
        if (unsubscribeProfile) {
          unsubscribeProfile();
          unsubscribeProfile = null;
        }

        if (!currentUser) {
          if (active) setAccess("unauthorized");
          return;
        }

        setAccess("checking");

        const userRef = doc(db, "users", currentUser.uid);

        unsubscribeProfile = onSnapshot(
          userRef,
          async (snapshot) => {
            if (!active) return;

            const userData = snapshot.exists()
              ? snapshot.data()
              : null;

            const isAllowed =
              userData?.role === "user" &&
              userData?.accountStatus !== "disabled";

            if (!isAllowed) {
              setAccess("unauthorized");

              await signOut(auth).catch((error) => {
                console.error("Sign out error:", error);
              });

              return;
            }

            setAccess("authorized");
          },
          async (error) => {
            console.error(
              "User account verification error:",
              error
            );

            await signOut(auth).catch(() => {});

            if (active) setAccess("error");
          }
        );
      }
    );

    return () => {
      active = false;

      if (unsubscribeProfile) {
        unsubscribeProfile();
      }

      unsubscribeAuth();
    };
  }, []);

  if (access === "checking") {
    return <p>Checking account status...</p>;
  }

  if (access !== "authorized") {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
