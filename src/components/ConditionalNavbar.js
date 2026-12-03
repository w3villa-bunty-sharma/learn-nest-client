"use client";

import Navbar from "@/components/Navbar";
import DashboardNavbar from "@/components/DashboardNavbar";
import useStoredSession from "@/lib/useStoredSession";

export default function ConditionalNavbar() {
  const { ready, token } = useStoredSession();

  if (!ready) {
    return <div className="h-[72px] border-b border-violet-600 bg-gradient-to-r from-violet-700 via-violet-600 to-purple-700" />;
  }

  return token ? <DashboardNavbar /> : <Navbar />;
}
