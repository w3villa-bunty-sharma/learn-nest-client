"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  finishGlobalLoadingBar,
  startGlobalLoadingBar,
} from "@/components/LoadingBar";
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Sparkles,
  Users,
} from "lucide-react";
import { apiUrl } from "@/lib/api";

const adminLinks = [
  {
    title: "Course catalog",
    description: "Browse the courses available to learners",
    href: "/admin/courses",
    icon: BookOpen,
  },
  {
    title: "Manage students",
    description: "Review registered learners",
    href: "/admin/students",
    icon: Users,
  },
  {
    title: "Public website",
    description: "Open the public website",
    href: "/",
    icon: ExternalLink,
  },
];

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [adminName, setAdminName] = useState("Admin");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const requestDashboardOverview = useCallback(async () => {
    let token;
    let user;

    try {
      token = localStorage.getItem("token");
      user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      router.replace("/login");
      return null;
    }

    if (!token || user?.role !== "admin") {
      router.replace("/login");
      return null;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const [studentsResponse, coursesResponse] = await Promise.all([
      fetch(apiUrl("/api/admin/students"), { headers }),
      fetch(apiUrl("/api/admin/courses"), { headers }),
    ]);
    const [studentsData, coursesData] = await Promise.all([
      studentsResponse.json(),
      coursesResponse.json(),
    ]);

    if (!studentsResponse.ok || !studentsData.success) {
      throw new Error(studentsData.message || "Unable to load student overview.");
    }
    if (!coursesResponse.ok || !coursesData.success) {
      throw new Error(coursesData.message || "Unable to load course overview.");
    }

    const students = Array.isArray(studentsData.students) ? studentsData.students : [];
    const courses = Array.isArray(coursesData.courses) ? coursesData.courses : [];

    return {
      stats: {
        totalStudents: students.length,
        activeStudents: students.filter((student) => student.is_active).length,
        unverifiedStudents: students.filter((student) => !student.is_email_verified).length,
        totalCourses: courses.length,
        activeCourses: courses.filter((course) => course.is_active).length,
        inactiveCourses: courses.filter((course) => !course.is_active).length,
      },
      name: typeof user.name === "string" ? user.name.trim() : "",
    };
  }, [router]);

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      try {
        const result = await requestDashboardOverview();
        if (cancelled || !result) return;

        if (result.name) setAdminName(result.name.split(/\s+/)[0]);
        setStats(result.stats);
        setLastUpdated(new Date());
      } catch (fetchError) {
        if (!cancelled) {
          setError(fetchError.message || "Unable to load dashboard.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      cancelled = true;
    };
  }, [requestDashboardOverview]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError("");
    startGlobalLoadingBar();

    try {
      const result = await requestDashboardOverview();
      if (!result) return;

      if (result.name) setAdminName(result.name.split(/\s+/)[0]);
      setStats(result.stats);
      setLastUpdated(new Date());
    } catch (fetchError) {
      setError(fetchError.message || "Unable to load dashboard.");
    } finally {
      setRefreshing(false);
      finishGlobalLoadingBar();
    }
  };

  const activeStudentRate = stats?.totalStudents
    ? Math.round((stats.activeStudents / stats.totalStudents) * 100)
    : 0;
  const activeCourseRate = stats?.totalCourses
    ? Math.round((stats.activeCourses / stats.totalCourses) * 100)
    : 0;

  return (
    <div className="space-y-10 pb-8">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#171b3e] via-violet-950 to-indigo-900 px-6 py-8 text-white sm:px-9 sm:py-10">
        <span className="pointer-events-none absolute -right-16 -top-28 -z-10 h-80 w-80 rounded-full border-[42px] border-white/[0.06]" />
        <span className="pointer-events-none absolute -bottom-40 right-1/4 -z-10 h-72 w-72 rounded-full bg-violet-400/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-7 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-200">
              <Sparkles size={14} /> Admin workspace
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              Welcome back, {adminName}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base">
              A clear view of your learners and course catalog, with quick access to the tools you use most.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading || refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-indigo-800 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
              {refreshing ? "Refreshing…" : "Refresh data"}
            </button>
            <Link
              href="/admin/courses"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Manage courses <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="platform-overview-heading">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">Live platform data</p>
            <h2 id="platform-overview-heading" className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Platform overview</h2>
          </div>
          {!loading && !error && lastUpdated && (
            <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-500">
              <CheckCircle2 size={15} className="text-emerald-600" />
              Updated {lastUpdated.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
            </span>
          )}
        </div>

        {error && (
          <div role="alert" className="mb-6 flex flex-col justify-between gap-3 border-y border-rose-200 bg-rose-50/70 px-4 py-4 text-sm text-rose-700 sm:flex-row sm:items-center">
            <p>{error}</p>
            <button type="button" onClick={handleRefresh} className="shrink-0 font-semibold underline underline-offset-2">Try again</button>
          </div>
        )}

        <div className="grid border-y border-slate-200 lg:grid-cols-2">
          <article className="py-7 lg:pr-10">
            <div className="flex items-start justify-between gap-5">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <Users size={17} className="text-blue-600" /> Student accounts
                </div>
                <p className="mt-4 text-5xl font-bold tracking-tight text-slate-900">
                  {loading ? "—" : Number(stats?.totalStudents || 0).toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-sm text-slate-500">registered learners</p>
              </div>
              <Link href="/admin/students" className="inline-flex items-center gap-1 pt-1 text-sm font-semibold text-violet-700 hover:text-violet-900">
                View students <ArrowUpRight size={15} />
              </Link>
            </div>
            <div className="mt-6 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Active student accounts" aria-valuemin={0} aria-valuemax={100} aria-valuenow={activeStudentRate}>
              <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500 transition-all" style={{ width: `${activeStudentRate}%` }} />
            </div>
            <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs">
              <span className="font-semibold text-blue-700">{loading ? "—" : Number(stats?.activeStudents || 0).toLocaleString("en-IN")} active</span>
              <span className="text-slate-500">{loading ? "—" : Number(stats?.unverifiedStudents || 0).toLocaleString("en-IN")} awaiting email verification</span>
            </div>
          </article>

          <article className="border-t border-slate-200 py-7 lg:border-l lg:border-t-0 lg:pl-10">
            <div className="flex items-start justify-between gap-5">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <BookOpen size={17} className="text-violet-600" /> Course catalog
                </div>
                <p className="mt-4 text-5xl font-bold tracking-tight text-slate-900">
                  {loading ? "—" : Number(stats?.totalCourses || 0).toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-sm text-slate-500">courses in your catalog</p>
              </div>
              <Link href="/admin/courses" className="inline-flex items-center gap-1 pt-1 text-sm font-semibold text-violet-700 hover:text-violet-900">
                Manage courses <ArrowUpRight size={15} />
              </Link>
            </div>
            <div className="mt-6 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Active courses in catalog" aria-valuemin={0} aria-valuemax={100} aria-valuenow={activeCourseRate}>
              <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all" style={{ width: `${activeCourseRate}%` }} />
            </div>
            <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs">
              <span className="font-semibold text-violet-700">{loading ? "—" : Number(stats?.activeCourses || 0).toLocaleString("en-IN")} active</span>
              <span className="text-slate-500">{loading ? "—" : Number(stats?.inactiveCourses || 0).toLocaleString("en-IN")} inactive</span>
            </div>
          </article>
        </div>
      </section>

      <section aria-labelledby="workspace-heading" className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">Keep things moving</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Your workspace</h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">Go straight to the areas where you manage LearnNest.</p>
        </div>
        <nav aria-labelledby="workspace-heading" className="divide-y divide-slate-200 border-y border-slate-200">
          {adminLinks.map(({ title, description, href, icon: Icon }) => (
            <Link key={title} href={href} className="group flex items-center gap-4 py-4 transition hover:px-2">
              <Icon size={19} className="shrink-0 text-violet-700" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-slate-800">{title}</span>
                <span className="mt-0.5 block text-xs leading-5 text-slate-500">{description}</span>
              </span>
              <ArrowUpRight size={17} className="shrink-0 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-violet-700" />
            </Link>
          ))}
        </nav>
      </section>
    </div>
  );
}
