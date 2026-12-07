"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, CreditCard, GraduationCap, UserRound } from "lucide-react";
import { apiUrl } from "@/lib/api";
import SiteHeader from "@/components/app/SiteHeader";
import useStoredSession from "@/lib/useStoredSession";

const dashboardLinks = [
  { label: "My Learning", href: "/my-learning", icon: GraduationCap },
  { label: "My Courses", href: "/my-courses", icon: BookOpen },
  { label: "Plans", href: "/subscription-plans", icon: CreditCard },


];

export default function DashboardNavbar() {
  const router = useRouter();
  const { user, token } = useStoredSession();
  const [profilePicture, setProfilePicture] = useState("");

  useEffect(() => {
    if (!token) return undefined;

    const controller = new AbortController();

    fetch(apiUrl("/api/profile"), {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) return null;
        return response.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setProfilePicture(data?.profile?.profile_picture_url || "");
        }
      })
      .catch(() => {
        // The header can use its initials fallback when profile data is offline.
      });

    return () => controller.abort();
  }, [token]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/login");
  };

  return (
    <SiteHeader
      variant="dashboard"
      navLinks={dashboardLinks}
      user={user}
      profilePicture={profilePicture}
      onLogout={handleLogout}
    />
  );
}
