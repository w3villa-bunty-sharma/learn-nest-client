"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, GraduationCap, UserRound } from "lucide-react";
import { apiUrl } from "@/lib/api";
import SiteHeader from "@/components/app/SiteHeader";
import useStoredSession from "@/lib/useStoredSession";

const dashboardLinks = [
  { label: "My Learning", href: "/my-learning", icon: GraduationCap },
  { label: "My Courses", href: "/my-courses", icon: BookOpen },

];

export default function DashboardNavbar() {
  const router = useRouter();
  const { user, token } = useStoredSession();
  const [profilePicture, setProfilePicture] = useState("");

  useEffect(() => {
    if (!token) return undefined;

    let cancelled = false;

    fetch(apiUrl("/api/profile"), {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        if (!cancelled) {
          setProfilePicture(data.profile?.profile_picture_url || "");
        }
      })
      .catch((error) => {
        console.error("Unable to load profile picture:", error.message);
      });

    return () => {
      cancelled = true;
    };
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
