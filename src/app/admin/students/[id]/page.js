
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  UserRound,
  Mail,
  ShieldCheck,
  ShieldX,
  CalendarDays,
  Hash,
  RefreshCw,
  GraduationCap,
  CheckCircle2,
} from "lucide-react";
import { runWithGlobalLoadingBar } from "@/components/LoadingBar";
import { apiUrl } from "@/lib/api";

function formatDate(date) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function StudentDetailsContent() {
  const router = useRouter();
  const params = useParams();

  const studentId = params.id;

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchStudent = useCallback(async () => {
    let token;
    let user;

    try {
      token = localStorage.getItem("token");
      user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      router.replace("/login");
      return;
    }

    if (!token || user?.role !== "admin") {
      router.replace("/login");
      return;
    }

    const response = await fetch(
      apiUrl(`/api/admin/students/${studentId}`),
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to fetch student details.");
    }

    setStudent(data.student);
  }, [studentId, router]);

  useEffect(() => {
    let cancelled = false;

    const loadStudent = async () => {
      try {
        await fetchStudent();
      } catch (fetchError) {
        if (!cancelled) {
          setError(fetchError.message || "Unable to fetch student details.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadStudent();

    return () => {
      cancelled = true;
    };
  }, [fetchStudent]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError("");

    try {
      await fetchStudent();
    } catch (fetchError) {
      setError(fetchError.message || "Unable to fetch student details.");
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <RefreshCw
            size={28}
            className="mx-auto animate-spin text-violet-600"
          />
          <p className="mt-3 text-sm text-slate-500">
            Loading student details...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/admin/students"
            className="inline-flex items-center gap-2 text-sm font-semibold text-violet-700 transition hover:text-violet-900"
          >
            <ArrowLeft size={16} />
            Back to Students
          </Link>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
            Student Details
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            View and manage this learner&apos;s account.
          </p>
        </div>

        <button
          type="button"
          onClick={() => runWithGlobalLoadingBar(handleRefresh)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700"
        >
          <p className="font-semibold">Something went wrong</p>
          <p className="mt-1">{error}</p>
        </div>
      )}

      {student ? (
        <>
          <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#171b3e] via-violet-950 to-indigo-900 p-7 text-white sm:p-9">
            <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border-[36px] border-white/10" />

            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/15 text-3xl font-bold ring-1 ring-white/20">
                {student.name?.charAt(0).toUpperCase() || "?"}
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-violet-200">
                  Student Profile
                </p>

                <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                  {student.name || "Unnamed Student"}
                </h2>

                <p className="mt-2 text-sm text-indigo-100">
                  {student.email || "No email available"}
                </p>

                <span
                  className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${
                    student.is_active
                      ? "bg-emerald-400/20 text-emerald-100"
                      : "bg-red-400/20 text-red-100"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      student.is_active ? "bg-emerald-300" : "bg-red-300"
                    }`}
                  />
                  {student.is_active ? "Active Account" : "Inactive Account"}
                </span>
              </div>
            </div>
          </section>

          <section className="grid divide-y divide-slate-200 border-y border-slate-200 md:grid-cols-2 md:divide-x md:divide-y-0">
            <article className="py-5 md:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <UserRound size={21} />
                </span>
                <div>
                  <p className="text-sm text-slate-500">Full Name</p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {student.name || "—"}
                  </p>
                </div>
              </div>
            </article>

            <article className="py-5 md:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                  <Mail size={21} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm text-slate-500">Email Address</p>
                  <p className="mt-1 break-all font-semibold text-slate-900">
                    {student.email || "—"}
                  </p>
                </div>
              </div>
            </article>

            <article className="py-5 md:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <Hash size={21} />
                </span>
                <div>
                  <p className="text-sm text-slate-500">Student ID</p>
                  <p className="mt-1 font-semibold text-slate-900">
                    #{student.id}
                  </p>
                </div>
              </div>
            </article>

            <article className="py-5 md:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <CalendarDays size={21} />
                </span>
                <div>
                  <p className="text-sm text-slate-500">Registration Date</p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {formatDate(student.created_at)}
                  </p>
                </div>
              </div>
            </article>
          </section>

          <section className="border-b border-slate-200 py-5">
            <h3 className="text-lg font-bold text-slate-900">
              Account Information
            </h3>

            <div className="mt-5 flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
              <div>
                <p className="font-semibold text-slate-800">
                  Email Verification
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Student email verification status.
                </p>
              </div>

              {student.is_email_verified ? (
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
                  <ShieldCheck size={17} />
                  Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700">
                  <ShieldX size={17} />
                  Unverified
                </span>
              )}
            </div>

            <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="font-semibold text-slate-800">
                  Account Status
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Manage this account&apos;s status from the students list.
                </p>
              </div>

              <div className="flex flex-col items-start gap-3 sm:items-end">
                {student.is_active ? (
                  <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
                    <CheckCircle2 size={17} />
                    Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-full bg-red-50 px-4 py-2 text-sm font-semibold text-red-700">
                    <ShieldX size={17} />
                    Inactive
                  </span>
                )}

              </div>
            </div>
          </section>
        </>
      ) : (
        !error && (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <GraduationCap size={38} className="mx-auto text-slate-400" />

            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Student not found
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              The requested student could not be found.
            </p>

            <Link
              href="/admin/students"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-800"
            >
              <ArrowLeft size={16} />
              Back to Students
            </Link>
          </div>
        )
      )}
    </div>
  );
}

export default function StudentDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[400px] items-center justify-center">
          <RefreshCw
            size={28}
            className="animate-spin text-violet-600"
          />
        </div>
      }
    >
      <StudentDetailsContent />
    </Suspense>
  );
}
