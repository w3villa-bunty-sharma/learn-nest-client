"use client";

import { useMemo, useSyncExternalStore } from "react";

function subscribeToStorage(callback) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getSnapshot() {
  try {
    return JSON.stringify([
      localStorage.getItem("user"),
      localStorage.getItem("token"),
    ]);
  } catch {
    return "[]";
  }
}

function getServerSnapshot() {
  return null;
}

export default function useStoredSession() {
  const snapshot = useSyncExternalStore(
    subscribeToStorage,
    getSnapshot,
    getServerSnapshot,
  );

  return useMemo(() => {
    if (snapshot === null) {
      return { ready: false, user: null, token: null };
    }

    try {
      const [storedUser, token] = JSON.parse(snapshot);
      let user = null;

      try {
        user = storedUser ? JSON.parse(storedUser) : null;
      } catch {
        user = null;
      }

      return { ready: true, user, token };
    } catch {
      return { ready: true, user: null, token: null };
    }
  }, [snapshot]);
}
