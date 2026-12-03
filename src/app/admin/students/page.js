
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  RefreshCw,
  Search,
  Users,
  XCircle,
  Eye,
  Power,
  ShieldCheck,
  ShieldX,
} from "lucide-react";
import { apiUrl } from "@/lib/api";

function formatDate(date) {
  if (!date) return "—";

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AdminStudents() {
  const router = useRouter();

  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingStudentId, setUpdatingStudentId] = useState(null);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const requestStudents = useCallback(async () => {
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

    const response = await fetch(apiUrl("/api/admin/students"), {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to fetch students.");
    }

    return Array.isArray(data.students) ? data.students : [];
  }, [router]);

  useEffect(() => {
    let cancelled = false;

    const loadStudents = async () => {
      try {
        const result = await requestStudents();

        if (!cancelled && result) {
          setStudents(result);
        }
      } catch (fetchError) {
        if (!cancelled) {
          setError(fetchError.message || "Unable to fetch students.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadStudents();

    return () => {
      cancelled = true;
    };
  }, [requestStudents]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError("");
    setSuccessMessage("");

    try {
      const result = await requestStudents();

      if (result) {
        setStudents(result);
      }
    } catch (fetchError) {
      setError(fetchError.message || "Unable to fetch students.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleStatusChange = async (student) => {
    if (updatingStudentId !== null) return;

    const nextStatus = !student.is_active;

    const confirmed = window.confirm(
      nextStatus
        ? `Are you sure you want to activate ${student.name}'s account?`
        : `Are you sure you want to deactivate ${student.name}'s account?`
    );

    if (!confirmed) return;

    setUpdatingStudentId(student.id);
    setError("");
    setSuccessMessage("");

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        apiUrl(`/api/admin/students/${student.id}/status`),
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            isActive: nextStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update student status.");
      }

      setStudents((currentStudents) =>
        currentStudents.map((currentStudent) =>
          currentStudent.id === student.id
            ? { ...currentStudent, ...data.student }
            : currentStudent
        )
      );

      setSuccessMessage(data.message);
    } catch (statusError) {
      setError(statusError.message || "Unable to update student status.");
    } finally {
      setUpdatingStudentId(null);
    }
  };

  const query = search.trim().toLowerCase();

  const filteredStudents = students.filter((student) =>
    [student.name, student.email].some((value) =>
      value?.toLowerCase().includes(query)
    )
  );

  const verifiedStudents = students.filter(
    (student) => student.is_email_verified
  ).length;

  const activeStudents = students.filter(
    (student) => student.is_active
  ).length;

  const inactiveStudents = students.length - activeStudents;

  return (
    <div className="space-y-10 pb-8">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#171b3e] via-violet-950 to-indigo-900 px-6 py-8 text-white sm:px-9 sm:py-10">
        <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full border-[36px] border-white/10" />

        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-violet-100">
            <Users size={14} />
            STUDENT MANAGEMENT
          </span>

          <div className="mt-4 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Students
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base">
                Review learner accounts, manage account status, and monitor
                email verification and registration details.
              </p>
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading || refreshing || updatingStudentId !== null}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              {refreshing ? "Refreshing…" : "Refresh students"}
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center"
        >
          <p>{error}</p>

          <button
            type="button"
            onClick={handleRefresh}
            className="shrink-0 font-semibold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-medium text-emerald-700"
        >
          {successMessage}
        </div>
      )}

      <section
        aria-label="Student summary"
        className="grid divide-y divide-slate-200 border-y border-slate-200 sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x"
      >
        <article className="py-4 sm:px-5 sm:py-5">
          <p className="text-sm font-medium text-slate-500">
            Total students
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "—" : students.length.toLocaleString("en-IN")}
          </p>
          <span className="mt-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <Users size={22} />
          </span>
        </article>

        <article className="py-4 sm:px-5 sm:py-5">
          <p className="text-sm font-medium text-slate-500">
            Verified students
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "—" : verifiedStudents.toLocaleString("en-IN")}
          </p>
          <span className="mt-3 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <CheckCircle2 size={22} />
          </span>
        </article>

        <article className="py-4 sm:px-5 sm:py-5">
          <p className="text-sm font-medium text-slate-500">
            Active students
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "—" : activeStudents.toLocaleString("en-IN")}
          </p>
          <span className="mt-3 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <ShieldCheck size={22} />
          </span>
        </article>

        <article className="py-4 sm:px-5 sm:py-5">
          <p className="text-sm font-medium text-slate-500">
            Inactive students
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "—" : inactiveStudents.toLocaleString("en-IN")}
          </p>
          <span className="mt-3 flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-700">
            <ShieldX size={22} />
          </span>
        </article>
      </section>

      <section
        aria-labelledby="student-directory-heading"
        className="overflow-hidden border-b border-slate-200"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 py-5 sm:flex-row sm:items-center sm:py-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
              Learner directory
            </p>

            <h2
              id="student-directory-heading"
              className="mt-1 text-xl font-bold text-slate-900"
            >
              All students
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Showing {filteredStudents.length} of {students.length} students
            </p>
          </div>

          <label className="relative w-full sm:max-w-xs">
            <span className="sr-only">Search students</span>

            <Search
              size={18}
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or email..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
            />
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-6 py-4 font-semibold">
                  Student
                </th>

                <th scope="col" className="px-6 py-4 font-semibold">
                  Student ID
                </th>

                <th scope="col" className="px-6 py-4 font-semibold">
                  Email status
                </th>

                <th scope="col" className="px-6 py-4 font-semibold">
                  Account status
                </th>

                <th scope="col" className="px-6 py-4 font-semibold">
                  Joined date
                </th>

                <th scope="col" className="px-6 py-4 font-semibold">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    Loading students…
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    {query
                      ? "No students found matching your search."
                      : "No students registered yet."}
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr
                    key={student.id}
                    className="transition hover:bg-violet-50/40"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-violet-100 text-sm font-bold text-indigo-700">
                          {student.name?.charAt(0).toUpperCase() || "?"}
                        </span>

                        <div>
                          <p className="font-semibold text-slate-800">
                            {student.name || "Unnamed student"}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {student.email || "No email"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      #{student.id}
                    </td>

                    <td className="px-6 py-4">
                      {student.is_email_verified ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 size={14} />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                          <XCircle size={14} />
                          Unverified
                        </span>
                      )}
                    </td>

                    <td className="px-6 py-4">
                      {student.is_active ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 size={14} />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">
                          <ShieldX size={14} />
                          Inactive
                        </span>
                      )}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      {formatDate(student.created_at)}
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/admin/students/${student.id}`}
                          className="inline-flex items-center gap-2 rounded-lg bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-100"
                        >
                          <Eye size={16} />
                          View
                        </Link>
                        
                        <div className="relative mx-3">
                        <button
                          type="button"
                          onClick={() => handleStatusChange(student)}
                          disabled={updatingStudentId !== null}
                          aria-label={
                            updatingStudentId === student.id
                              ? "Updating account status"
                              : student.is_active
                                ? "Deactivate student"
                                : "Activate student"
                          }
                          title={
                            student.is_active
                              ? "Deactivate student"
                              : "Activate student"
                          }
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
                            student.is_active
                              ? "bg-red-600 hover:bg-red-700"
                              : "bg-emerald-600 hover:bg-emerald-700"
                          }`}
                        >
                          {updatingStudentId === student.id ? (
                            <RefreshCw size={16} className="animate-spin " />
                          ) : (
                            <Power size={16} />
                          )}
                        </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
