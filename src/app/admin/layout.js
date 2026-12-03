
"use client";

import { Suspense, useCallback } from "react";
import { useRouter } from "next/navigation";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminSidebar from "@/components/admin/AdminSidebar";

export default function AdminLayout({ children }) {
  const router = useRouter();

  const handleLogout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/login");
  }, [router]);

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-slate-900">
      <Suspense
        fallback={
          <aside className="fixed inset-y-0 left-0 z-40 hidden w-[270px] bg-[#111735] lg:block" />
        }
      >
        <AdminSidebar onLogout={handleLogout} />
      </Suspense>

      <div className="lg:pl-[270px]">
        <Suspense
          fallback={
            <header className="h-20 border-b border-slate-200 bg-white" />
          }
        >
          <AdminHeader onLogout={handleLogout} />
        </Suspense>

        <main className="mx-auto max-w-[1500px] px-5 py-7 sm:px-8 md:py-9">
          {children}
        </main>
      </div>
    </div>
  );
}
