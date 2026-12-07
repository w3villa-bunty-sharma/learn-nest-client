"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CircleAlert,
  Clock3,
  GraduationCap,
  Search,
  SearchX,
  Sparkles,
} from "lucide-react";
import DashboardNavbar from "@/components/DashboardNavbar";
import Footer from "@/components/Footer";
import { getCourses, getCourseCategories } from "@/lib/courses";
import { apiUrl } from "@/lib/api";

export default function MyCoursesPage() {
  const router = useRouter();
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.replace(`/login?next=${encodeURIComponent("/my-courses")}`);
      return;
    }

    let cancelled = false;
    Promise.all([
      fetch(apiUrl("/api/payment/enrollments"), {
        headers: { Authorization: `Bearer ${token}` },
      }).then(async (response) => {
        const result = await response.json();
        if (!response.ok || result.success === false) {
          throw new Error(result.message || "Unable to load your courses");
        }
        return result.enrollments || result.data?.enrollments || [];
      }),
      getCourses(),
    ])
      .then(([enrollments, courseCatalog]) => {
        const enrolled = enrollments
          .map((enrollment) =>
            enrollment.course ||
            courseCatalog.find(
              (course) =>
                course.slug === (enrollment.slug || enrollment.course_slug)
            )
          )
          .filter(Boolean);
        if (!cancelled) setEnrolledCourses(enrolled);
      })
      .catch((error) => {
        if (!cancelled) {
          console.error("Unable to load enrolled courses:", error);
          setLoadError(error.message || "Unable to load your courses");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [router]);

  const visibleCourses = useMemo(
    () =>
      enrolledCourses.filter((course) => {
        const matchesCategory =
          category === "All" || course.category === category;
        const matchesSearch = String(course.title || "")
          .toLowerCase()
          .includes(query.trim().toLowerCase());
        return matchesCategory && matchesSearch;
      }),
    [enrolledCourses, query, category]
  );
  const categories = useMemo(
    () => getCourseCategories(enrolledCourses),
    [enrolledCourses]
  );

  return (
    <>
      <DashboardNavbar />
      <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-violet-50/50 text-slate-900">
        <section className="relative overflow-hidden bg-gradient-to-br from-violet-950 via-indigo-900 to-blue-900 text-white">
          <div className="pointer-events-none absolute -right-20 -top-32 h-96 w-96 rounded-full border-[48px] border-white/[0.06]" />
          <div className="pointer-events-none absolute -bottom-48 left-1/3 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />

          <div className="relative mx-auto flex max-w-7xl flex-col justify-between gap-10 px-5 py-12 md:flex-row md:items-center md:px-8 md:py-16">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-violet-100 backdrop-blur">
                <Sparkles size={15} />
                Your learning library
              </span>
              <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
                Your courses.
                <span className="block text-violet-200">Your next chapter.</span>
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-7 text-indigo-100 md:text-base">
                Everything you’ve enrolled in, ready when you are. Keep
                learning at your own pace and build skills one lesson at a time.
              </p>
              <Link
                href="/courses"
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-800 shadow-lg transition hover:-translate-y-0.5 hover:bg-violet-50"
              >
                Explore courses <ArrowRight size={16} />
              </Link>
            </div>

            <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-white/10 p-6 shadow-2xl shadow-indigo-950/20 backdrop-blur-md">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-indigo-100">
                    Your library
                  </p>
                  <p className="mt-2 text-5xl font-bold tracking-tight">
                    {loading ? "—" : enrolledCourses.length}
                  </p>
                  <p className="mt-1 text-sm text-violet-100">
                    {enrolledCourses.length === 1
                      ? "course to continue"
                      : "courses to continue"}
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-violet-100">
                  <GraduationCap size={25} />
                </div>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4 text-xs text-indigo-100">
                <span>{categories.length - 1} learning topics</span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen size={14} />
                  Your personal library
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 pb-16 md:px-8 md:pb-20">
          <div className="relative -mt-6 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_20px_55px_-35px_rgba(76,29,149,0.45)] md:p-6">
            <div className="flex flex-col gap-5">
              <div className="relative w-full">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by course name..."
                  aria-label="Search enrolled courses"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                />
              </div>

              <div>
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
                  Filter by topic
                </p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {categories.map((item) => (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={category === item}
                      onClick={() => setCategory(item)}
                      className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
                        category === item
                          ? "bg-violet-700 text-white shadow-md shadow-violet-200"
                          : "border border-slate-200 bg-white text-slate-600 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mb-5 mt-10 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
                Pick up where you left off
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                Continue learning
              </h2>
            </div>
            {!loading && !loadError && enrolledCourses.length > 0 && (
              <p className="text-sm text-slate-500">
                Showing{" "}
                <span className="font-bold text-violet-700">
                  {visibleCourses.length}
                </span>{" "}
                of {enrolledCourses.length} courses
              </p>
            )}
          </div>

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="overflow-hidden rounded-3xl border border-slate-200 bg-white"
                >
                  <div className="h-48 animate-pulse bg-violet-100" />
                  <div className="space-y-3 p-5">
                    <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
                    <div className="h-6 w-3/4 animate-pulse rounded bg-slate-100" />
                    <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                    <div className="h-11 animate-pulse rounded-xl bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div
              role="alert"
              className="rounded-3xl border border-rose-200 bg-white px-6 py-14 text-center shadow-sm"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                <CircleAlert size={27} />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">
                We couldn’t load your courses
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                {loadError}
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-800"
              >
                Try again <ArrowRight size={16} />
              </button>
            </div>
          ) : visibleCourses.length > 0 ? (
            <div className="grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {visibleCourses.map((course) => (
                <article
                  key={course.slug}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-[0_22px_55px_-32px_rgba(76,29,149,0.42)]"
                >
                  <div className="relative h-52 overflow-hidden bg-violet-100">
                    {course.image ? (
                      <Image
                        src={course.image}
                        alt={course.title || "Enrolled course"}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div
                        className={`absolute inset-0 bg-gradient-to-br ${
                          course.gradient || "from-violet-200 to-indigo-400"
                        }`}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/10" />
                    <span className="absolute left-4 top-4 rounded-full border border-white/70 bg-white/95 px-3 py-1.5 text-xs font-semibold text-violet-700 shadow-sm">
                      {course.category || "Course"}
                    </span>
                    <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/95 px-3 py-1.5 text-xs font-bold text-white shadow-sm">
                      <BookOpen size={13} />
                      Enrolled
                    </span>
                    <div className="absolute bottom-4 left-4 right-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-violet-100">
                        Your learning library
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5 md:p-6">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-500">
                      {course.duration && (
                        <span className="inline-flex items-center gap-1.5">
                          <Clock3 size={14} className="text-violet-600" />
                          {course.duration}
                        </span>
                      )}
                      {course.level && (
                        <span className="inline-flex items-center gap-1.5">
                          <BarChart3 size={14} className="text-violet-600" />
                          {course.level}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-4 text-lg font-bold leading-snug text-slate-900">
                      {course.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-slate-500">
                      {course.description ||
                        "Continue learning and build your skills at your own pace."}
                    </p>
                    <Link
                      href={`/courses/${encodeURIComponent(course.slug)}`}
                      className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-violet-100 transition hover:bg-violet-800"
                    >
                      Continue learning <ArrowRight size={16} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-3xl border border-dashed border-violet-200 bg-white px-6 py-16 text-center shadow-sm">
              <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-violet-50" />
              <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                {enrolledCourses.length > 0 ? (
                  <SearchX size={29} />
                ) : (
                  <BookOpen size={29} />
                )}
              </div>
              <h3 className="relative mt-5 text-xl font-bold text-slate-900">
                {enrolledCourses.length > 0
                  ? "No courses match your search"
                  : "Your learning library is ready"}
              </h3>
              <p className="relative mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                {enrolledCourses.length > 0
                  ? "Try another course name or select a different topic."
                  : "Enroll in a course and it will appear here, ready for you to continue."}
              </p>
              {enrolledCourses.length === 0 && (
                <Link
                  href="/courses"
                  className="relative mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-800"
                >
                  Browse courses <ArrowRight size={16} />
                </Link>
              )}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
