"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import DashboardNavbar from "@/components/DashboardNavbar";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CircleAlert,
  Clock3,
  GraduationCap,
  Play,
  Sparkles,
} from "lucide-react";
import Footer from "@/components/Footer";
import { useRouter } from "next/navigation";
import { apiUrl } from "@/lib/api";
import { getCourses } from "@/lib/courses";
import useStoredSession from "@/lib/useStoredSession";

export default function MyLearningPage() {
  const [courses, setCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [coursesError, setCoursesError] = useState("");
  const [subscription, setSubscription] = useState(null);
  const [loadingSubscription, setLoadingSubscription] = useState(true);
  const [subscriptionError, setSubscriptionError] = useState("");
  const router = useRouter();
  const { ready, user, token } = useStoredSession();
  const fullName = typeof user?.name === "string" ? user.name.trim() : "";
  const firstName = fullName ? fullName.split(/\s+/)[0] : "Learner";

  useEffect(() => {
    if (!ready) return;

    if (!token || !user) {
      router.replace(`/login?next=${encodeURIComponent("/my-learning")}`);
      return;
    }

    const controller = new AbortController();
    const headers = { Authorization: `Bearer ${token}` };

    fetch(apiUrl("/api/subscription/my-subscription"), {
      headers,
      signal: controller.signal,
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || result.success === false) {
          throw new Error(result.message || "Unable to load your active plan");
        }
        setSubscription(result.subscription || null);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error("Unable to load active subscription:", error);
        setSubscriptionError(error.message || "Unable to load your active plan");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingSubscription(false);
      });

    Promise.all([
      fetch(apiUrl("/api/payment/enrollments"), {
        headers,
        signal: controller.signal,
      }).then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Unable to load courses");
        return result.enrollments || result.data?.enrollments || [];
      }),
      getCourses(),
    ])
      .then(([enrollments, courseCatalog]) => {
        const enrolled = enrollments.map((enrollment) => {
          const course =
            enrollment.course ||
            courseCatalog.find(
              (item) =>
                item.slug === (enrollment.slug || enrollment.course_slug)
            );
          return course ? { ...course, id: course.id || course.slug } : null;
        }).filter(Boolean);
        setCourses(enrolled);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          console.error("Unable to load enrolled courses:", error);
          setCoursesError(error.message || "Unable to load your courses");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingCourses(false);
      });

    return () => controller.abort();
  }, [ready, user, token, router]);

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
                Your learning space
              </span>
              <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
                Welcome back, {firstName}.
                <span className="mt-1 block text-violet-200">
                  Keep your momentum going.
                </span>
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-7 text-indigo-100 md:text-base">
                Your courses and learning plan are all in one place. Take the
                next step whenever you’re ready.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/my-courses"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-800 shadow-lg transition hover:-translate-y-0.5 hover:bg-violet-50"
                >
                  <Play size={15} />
                  Continue learning
                  <ArrowRight size={16} />
                </Link>
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
                >
                  Explore courses
                </Link>
              </div>
            </div>

            <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-white/10 p-6 shadow-2xl shadow-indigo-950/20 backdrop-blur-md">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-indigo-100">
                    Your learning library
                  </p>
                  <p className="mt-2 text-5xl font-bold tracking-tight">
                    {loadingCourses || coursesError ? "—" : courses.length}
                  </p>
                  <p className="mt-1 text-sm text-violet-100">
                    {courses.length === 1 ? "enrolled course" : "enrolled courses"}
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-violet-100">
                  <GraduationCap size={25} />
                </div>
              </div>
              <div className="mt-6 border-t border-white/15 pt-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-indigo-200">
                  Current plan
                </p>
                <p className="mt-1 text-lg font-bold">
                  {loadingSubscription
                    ? "Loading..."
                    : subscription?.plan_name || "Not available"}
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-7xl px-5 pb-16 md:px-8 md:pb-20">
          <section className="relative -mt-6 mb-12 overflow-hidden rounded-3xl border border-violet-100 bg-white shadow-[0_20px_60px_-32px_rgba(76,29,149,0.35)]">
            <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-violet-500 to-indigo-600" />
            <div className="flex flex-col gap-6 p-6 pl-7 md:flex-row md:items-center md:justify-between md:p-7 md:pl-9">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-100 to-indigo-100 text-violet-700">
                  <GraduationCap size={29} />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-600">
                    Your subscription
                  </p>
                  {loadingSubscription ? (
                    <div className="mt-2 h-6 w-40 animate-pulse rounded bg-slate-100" />
                  ) : subscriptionError ? (
                    <p role="alert" className="mt-2 text-sm text-rose-600">
                      {subscriptionError}
                    </p>
                  ) : subscription ? (
                    <>
                      <div className="mt-1 flex flex-wrap items-center gap-3">
                        <h2 className="text-xl font-bold text-slate-900">
                          {subscription.plan_name}
                        </h2>
                        <span
                          className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${
                            subscription.status === "active"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {subscription.status === "active"
                            ? "Active"
                            : "Payment pending"}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-500">
                        {subscription.plan_code === "FREE"
                          ? "You’re learning with the Free plan."
                          : subscription.expires_at
                            ? `Access until ${new Date(
                                subscription.expires_at
                              ).toLocaleDateString()}`
                            : `${subscription.duration_hours} hours of access`}
                      </p>
                    </>
                  ) : (
                    <p className="mt-2 text-sm text-slate-500">
                      No active plan found.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  href="/my-test-series"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-violet-100 transition hover:bg-violet-800"
                >
                  <BookOpen size={16} />
                  My test series
                  <ArrowRight size={15} />
                </Link>
                <Link
                  href="/subscription-plans"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
                >
                  {subscription?.status === "purchased"
                    ? "Continue payment"
                    : "View plans"}
                </Link>
              </div>
            </div>
          </section>

          <section>
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
                  Pick up where you left off
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                  Continue learning
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Jump back into one of your enrolled courses.
                </p>
              </div>
              <Link
                href="/my-courses"
                className="inline-flex items-center gap-2 text-sm font-semibold text-violet-700 transition hover:text-violet-900"
              >
                View all courses <ArrowRight size={16} />
              </Link>
            </div>

            {loadingCourses ? (
              <div className="grid gap-5 md:grid-cols-2">
                {[0, 1].map((item) => (
                  <div
                    key={item}
                    className="overflow-hidden rounded-3xl border border-slate-200 bg-white"
                  >
                    <div className="h-48 animate-pulse bg-violet-100" />
                    <div className="space-y-3 p-5">
                      <div className="h-4 w-28 animate-pulse rounded bg-slate-100" />
                      <div className="h-6 w-3/4 animate-pulse rounded bg-slate-100" />
                      <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                      <div className="h-11 animate-pulse rounded-xl bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : coursesError ? (
              <div
                role="alert"
                className="rounded-3xl border border-rose-200 bg-white px-6 py-12 text-center shadow-sm"
              >
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                  <CircleAlert size={27} />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  We couldn’t load your courses
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                  {coursesError}
                </p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-800"
                >
                  Try again <ArrowRight size={16} />
                </button>
              </div>
            ) : courses.length === 0 ? (
              <div className="relative overflow-hidden rounded-3xl border border-dashed border-violet-200 bg-white px-6 py-14 text-center shadow-sm">
                <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-violet-50" />
                <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                  <BookOpen size={29} />
                </div>
                <h3 className="relative mt-5 text-xl font-bold text-slate-900">
                  Your learning journey starts here
                </h3>
                <p className="relative mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Enroll in a course and it’ll be ready for you here whenever
                  you want to continue.
                </p>
                <Link
                  href="/courses"
                  className="relative mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 hover:bg-violet-800"
                >
                  Explore courses <ArrowRight size={16} />
                </Link>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {courses.slice(0, 2).map((course) => (
                  <article
                    key={course.id}
                    className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-[0_22px_55px_-32px_rgba(76,29,149,0.42)]"
                  >
                    <div className="relative h-52 overflow-hidden bg-violet-100">
                      {course.image ? (
                        <Image
                          src={course.image}
                          alt={course.title || "Enrolled course"}
                          fill
                          sizes="(max-width: 768px) 100vw, 50vw"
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
                      <span className="absolute right-4 top-4 rounded-full bg-emerald-500/95 px-3 py-1.5 text-xs font-bold text-white shadow-sm">
                        Enrolled
                      </span>
                      <p className="absolute bottom-4 left-4 text-xs font-semibold uppercase tracking-[0.14em] text-violet-100">
                        Your learning library
                      </p>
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
                            <GraduationCap
                              size={14}
                              className="text-violet-600"
                            />
                            {course.level}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-4 text-xl font-bold leading-snug text-slate-900">
                        {course.title}
                      </h3>
                      <p className="mt-2 line-clamp-2 flex-1 text-sm leading-6 text-slate-500">
                        {course.description ||
                          "Continue learning and build your skills at your own pace."}
                      </p>
                      <Link
                        href={`/courses/${encodeURIComponent(course.slug)}`}
                        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-violet-100 transition hover:bg-violet-800"
                      >
                        <Play size={15} />
                        Open course
                        <ArrowRight size={15} />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="mt-12 flex flex-col items-start justify-between gap-5 overflow-hidden rounded-3xl bg-gradient-to-r from-violet-800 via-indigo-800 to-blue-800 p-6 text-white shadow-lg shadow-indigo-100 md:flex-row md:items-center md:p-8">
            <div className="flex items-start gap-4">
              <div className="rounded-2xl bg-white/15 p-3 text-violet-100">
                <CheckCircle2 size={24} />
              </div>
              <div>
                <h2 className="text-lg font-bold">
                  Small steps lead to big achievements.
                </h2>
                <p className="mt-1 max-w-xl text-sm leading-6 text-indigo-100">
                  Keep showing up, keep learning, and let your progress add up.
                </p>
              </div>
            </div>
            <Link
              href="/my-test-series"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-800 transition hover:bg-violet-50"
            >
              Practice with tests <ArrowRight size={16} />
            </Link>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}
