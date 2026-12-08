
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Search,
  RefreshCw,
  IndianRupee,
  CheckCircle2,
  Clock3,
  XCircle,
  GraduationCap,
  CalendarDays,
  CreditCard,
  Eye,
  X,
  User,
  Mail,
  Hash,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import { runWithGlobalLoadingBar } from "@/components/LoadingBar";
import { apiUrl } from "@/lib/api";

const formatDate = (date) => {
  if (!date) return "N/A";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "N/A";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (date) => {
  if (!date) return "N/A";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "N/A";

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatAmount = (amount, currency = "INR") => {
  const rupees = Number(amount || 0) / 100;

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency.trim(),
    maximumFractionDigits: 2,
  }).format(rupees);
};

const getPaymentStatus = (status) => {
  switch (status) {
    case "paid":
      return {
        label: "Paid",
        className: "bg-emerald-100 text-emerald-700",
      };

    case "failed":
      return {
        label: "Failed",
        className: "bg-rose-100 text-rose-700",
      };

    case "created":
      return {
        label: "Pending",
        className: "bg-amber-100 text-amber-700",
      };

    default:
      return {
        label: status || "Unknown",
        className: "bg-slate-100 text-slate-600",
      };
  }
};

// Reusable detail item
function DetailItem({ label, value, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
        {Icon && <Icon size={14} />}
        {label}
      </div>

      <p className="mt-2 break-all text-sm font-semibold text-slate-800">
        {value || "Not available"}
      </p>
    </div>
  );
}

// Enrollment details modal
function EnrollmentDetailsModal({ enrollment, onClose }) {
  if (!enrollment) return null;

  const status = getPaymentStatus(enrollment.payment_status);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="enrollment-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="my-auto w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        {/* Modal Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#171b3e] via-violet-950 to-indigo-900 px-6 py-7 text-white sm:px-8">
          <div className="pointer-events-none absolute -right-10 -top-20 h-48 w-48 rounded-full border-[28px] border-white/10" />

          <div className="relative flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-violet-100">
                <GraduationCap size={15} />
                ENROLLMENT DETAILS
              </span>

              <h2
                id="enrollment-modal-title"
                className="mt-4 text-2xl font-bold"
              >
                Enrollment #{enrollment.enrollment_id}
              </h2>

              <p className="mt-2 text-sm text-indigo-100">
                Complete student, course and payment information.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close enrollment details"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="max-h-[65vh] space-y-7 overflow-y-auto p-6 sm:p-8">
          {/* Student Details */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                <User size={18} />
              </span>

              <div>
                <h3 className="font-bold text-slate-900">
                  Student Information
                </h3>
                <p className="text-xs text-slate-400">
                  Registered student details
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <DetailItem
                label="Student Name"
                value={enrollment.student_name}
                icon={User}
              />

              <DetailItem
                label="Email Address"
                value={enrollment.student_email}
                icon={Mail}
              />

              <DetailItem
                label="Student ID"
                value={`#${enrollment.user_id}`}
                icon={Hash}
              />

              <DetailItem
                label="Account Status"
                value={
                  enrollment.student_is_active ? "Active" : "Inactive"
                }
                icon={ShieldCheck}
              />
            </div>
          </section>

          {/* Course Details */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <BookOpen size={18} />
              </span>

              <div>
                <h3 className="font-bold text-slate-900">
                  Course Information
                </h3>
                <p className="text-xs text-slate-400">
                  Enrolled course details
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <DetailItem
                label="Course Title"
                value={enrollment.course_title}
                icon={BookOpen}
              />

              <DetailItem
                label="Course Slug"
                value={enrollment.course_slug}
                icon={Hash}
              />
            </div>
          </section>

          {/* Payment Details */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <CreditCard size={18} />
              </span>

              <div>
                <h3 className="font-bold text-slate-900">
                  Payment Information
                </h3>
                <p className="text-xs text-slate-400">
                  Transaction and payment details
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-violet-100 bg-violet-50 p-4 sm:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-violet-500">
                  Payment Amount
                </p>

                <p className="mt-2 text-2xl font-bold text-violet-800">
                  {formatAmount(
                    enrollment.amount_paise,
                    enrollment.currency || "INR"
                  )}
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Payment Status
                </p>

                <span
                  className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${status.className}`}
                >
                  {enrollment.payment_status === "paid" ? (
                    <CheckCircle2 size={14} />
                  ) : enrollment.payment_status === "failed" ? (
                    <XCircle size={14} />
                  ) : (
                    <Clock3 size={14} />
                  )}

                  {status.label}
                </span>
              </div>

              <DetailItem
                label="Payment Order ID"
                value={enrollment.payment_order_id}
                icon={Receipt}
              />

              <DetailItem
                label="Razorpay Order ID"
                value={enrollment.razorpay_order_id}
                icon={CreditCard}
              />

              <DetailItem
                label="Razorpay Payment ID"
                value={enrollment.razorpay_payment_id}
                icon={CreditCard}
              />
            </div>
          </section>

          {/* Dates */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <CalendarDays size={18} />
              </span>

              <div>
                <h3 className="font-bold text-slate-900">
                  Enrollment Timeline
                </h3>
                <p className="text-xs text-slate-400">
                  Important dates and timestamps
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <DetailItem
                label="Enrollment Date"
                value={formatDateTime(enrollment.enrolled_at)}
                icon={CalendarDays}
              />

              <DetailItem
                label="Payment Date"
                value={formatDateTime(enrollment.paid_at)}
                icon={CheckCircle2}
              />

              <DetailItem
                label="Payment Created At"
                value={formatDateTime(enrollment.payment_created_at)}
                icon={Clock3}
              />
            </div>
          </section>
        </div>

        {/* Modal Footer */}
        <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-6 py-4 sm:px-8">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminEnrollments() {
  const router = useRouter();

  const [enrollments, setEnrollments] = useState([]);
  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedEnrollment, setSelectedEnrollment] = useState(null);

  // Fetch all enrollments
  const fetchEnrollments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");
      const user = JSON.parse(localStorage.getItem("user") || "null");

      if (!token || user?.role !== "admin") {
        router.replace("/login");
        return;
      }

      const response = await fetch(apiUrl("/api/admin/enrollments"), {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        router.replace("/login");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch enrollments");
      }

      setEnrollments(data.enrollments || []);
    } catch (err) {
      console.error("Fetch admin enrollments error:", err);
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchEnrollments();
  }, [fetchEnrollments]);

  // Enrollment statistics
  const stats = useMemo(() => {
    const paid = enrollments.filter(
      (item) => item.payment_status === "paid"
    ).length;

    const pending = enrollments.filter(
      (item) => item.payment_status === "created"
    ).length;

    const failed = enrollments.filter(
      (item) => item.payment_status === "failed"
    ).length;

    const revenue = enrollments.reduce((total, item) => {
      if (item.payment_status === "paid") {
        return total + Number(item.amount_paise || 0);
      }

      return total;
    }, 0);

    return {
      total: enrollments.length,
      paid,
      pending,
      failed,
      revenue,
    };
  }, [enrollments]);

  // Search and payment filters
  const visibleEnrollments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return enrollments.filter((item) => {
      const matchesStatus =
        paymentStatus === "All" ||
        item.payment_status === paymentStatus;

      const searchableValues = [
        item.enrollment_id,
        item.user_id,
        item.student_name,
        item.student_email,
        item.course_title,
        item.course_slug,
        item.razorpay_order_id,
        item.razorpay_payment_id,
      ];

      const matchesSearch = searchableValues.some((value) =>
        String(value || "").toLowerCase().includes(query)
      );

      return matchesStatus && matchesSearch;
    });
  }, [enrollments, search, paymentStatus]);

  return (
    <div className="space-y-10 pb-8">
      {/* Header */}
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#171b3e] via-violet-950 to-indigo-900 px-6 py-8 text-white sm:px-9 sm:py-10">
        <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full border-[36px] border-white/10" />

        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-violet-100">
              <GraduationCap size={15} />
              ENROLLMENT MANAGEMENT
            </span>

            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              Enrollments
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base">
              Monitor student enrollments, course registrations, and payment
              information in one place.
            </p>
          </div>

          <button
            type="button"
            onClick={() => runWithGlobalLoadingBar(fetchEnrollments)}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </section>

      {/* Statistics */}
      <section className="grid divide-y divide-slate-200 border-y border-slate-200 sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
        <div className="py-4 sm:px-5 sm:py-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Total enrollments
            </p>

            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
              <BookOpen size={20} />
            </span>
          </div>

          <p className="mt-3 text-3xl font-bold text-slate-900">
            {stats.total}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            All course registrations
          </p>
        </div>

        <div className="py-4 sm:px-5 sm:py-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Paid enrollments
            </p>

            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 size={20} />
            </span>
          </div>

          <p className="mt-3 text-3xl font-bold text-emerald-600">
            {stats.paid}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Successfully paid
          </p>
        </div>

        <div className="py-4 sm:px-5 sm:py-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Pending payments
            </p>

            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Clock3 size={20} />
            </span>
          </div>

          <p className="mt-3 text-3xl font-bold text-amber-600">
            {stats.pending}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Awaiting payment
          </p>
        </div>

        <div className="py-4 sm:px-5 sm:py-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Total revenue
            </p>

            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <IndianRupee size={20} />
            </span>
          </div>

          <p className="mt-3 text-3xl font-bold text-slate-900">
            {formatAmount(stats.revenue)}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            From paid enrollments
          </p>
        </div>
      </section>

      {/* Search and Filters */}
      <section className="border-y border-slate-200 py-5 sm:py-6">
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px_auto] md:items-end">
          <label>
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Search enrollments
            </span>

            <span className="relative block">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search student, email, course, or ID..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
              />
            </span>
          </label>

          <label>
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Payment status
            </span>

            <select
              value={paymentStatus}
              onChange={(event) => setPaymentStatus(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
            >
              <option value="All">All statuses</option>
              <option value="paid">Paid</option>
              <option value="created">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </label>

          <p className="text-sm text-slate-500 md:pb-3">
            <span className="font-semibold text-slate-900">
              {visibleEnrollments.length}
            </span>{" "}
            of {enrollments.length} enrollments
          </p>
        </div>
      </section>

      {/* Error State */}
      {error && !loading && (
        <div className="rounded-3xl border border-rose-200 bg-rose-50 px-6 py-10 text-center">
          <h2 className="text-lg font-bold text-rose-800">
            Unable to load enrollments
          </h2>

          <p className="mt-2 text-sm text-rose-700">{error}</p>

          <button
            type="button"
            onClick={() => runWithGlobalLoadingBar(fetchEnrollments)}
            className="mt-5 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700"
          >
            Try again
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
          <RefreshCw
            size={28}
            className="mx-auto animate-spin text-violet-600"
          />

          <p className="mt-4 text-sm font-medium text-slate-500">
            Loading enrollments...
          </p>
        </div>
      ) : !error && visibleEnrollments.length === 0 ? (
        /* Empty State */
        <div className="rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
            <GraduationCap size={26} />
          </span>

          <h2 className="mt-5 text-xl font-bold text-slate-900">
            {enrollments.length === 0
              ? "No enrollments yet"
              : "No enrollments found"}
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            {enrollments.length === 0
              ? "Student course registrations will appear here once learners successfully enroll in a course."
              : "Try changing your search or payment status filter to find enrollments."}
          </p>

          {(search || paymentStatus !== "All") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setPaymentStatus("All");
              }}
              className="mt-5 rounded-xl bg-violet-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-800"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : !error ? (
        /* Enrollments Table */
        <section className="overflow-hidden border-y border-slate-200">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                All enrollments
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Student registrations and payment details
              </p>
            </div>

            <span className="rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
              {visibleEnrollments.length} records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-left">
              <thead className="bg-slate-50">
                <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-6 py-4">Student</th>
                  <th className="px-6 py-4">Course</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Payment status</th>
                  <th className="px-6 py-4">Enrollment date</th>
                  <th className="px-6 py-4">Payment ID</th>
                  <th className="px-6 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {visibleEnrollments.map((item) => {
                  const status = getPaymentStatus(item.payment_status);

                  return (
                    <tr
                      key={item.enrollment_id}
                      className="transition hover:bg-slate-50/80"
                    >
                      {/* Student */}
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-sm font-bold text-violet-700">
                            {(item.student_name || "S")
                              .charAt(0)
                              .toUpperCase()}
                          </span>

                          <div>
                            <p className="font-semibold text-slate-900">
                              {item.student_name || "Unknown student"}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {item.student_email || "No email"}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              ID: #{item.user_id}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Course */}
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2">
                          <BookOpen
                            size={16}
                            className="shrink-0 text-violet-600"
                          />

                          <div>
                            <p className="max-w-[220px] font-semibold text-slate-800">
                              {item.course_title}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              {item.course_slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Amount */}
                      <td className="px-6 py-5">
                        <p className="font-bold text-slate-900">
                          {formatAmount(
                            item.amount_paise,
                            item.currency || "INR"
                          )}
                        </p>
                      </td>

                      {/* Payment Status */}
                      <td className="px-6 py-5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${status.className}`}
                        >
                          {item.payment_status === "paid" ? (
                            <CheckCircle2 size={13} />
                          ) : item.payment_status === "failed" ? (
                            <XCircle size={13} />
                          ) : (
                            <Clock3 size={13} />
                          )}

                          {status.label}
                        </span>

                        <p className="mt-2 text-xs text-slate-400">
                          {item.student_is_active
                            ? "Student active"
                            : "Student inactive"}
                        </p>
                      </td>

                      {/* Enrollment Date */}
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <CalendarDays
                            size={15}
                            className="shrink-0 text-slate-400"
                          />

                          {formatDate(item.enrolled_at)}
                        </div>

                        {item.paid_at && (
                          <p className="mt-2 text-xs text-slate-400">
                            Paid: {formatDate(item.paid_at)}
                          </p>
                        )}
                      </td>

                      {/* Payment ID */}
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2 text-slate-500">
                          <CreditCard
                            size={15}
                            className="shrink-0"
                          />

                          <span className="max-w-[150px] truncate text-xs">
                            {item.razorpay_payment_id || "Not available"}
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-slate-400">
                          Enrollment #{item.enrollment_id}
                        </p>
                      </td>

                      {/* View Details Action */}
                      <td className="px-6 py-5">
                        <button
                          type="button"
                          onClick={() => setSelectedEnrollment(item)}
                          className="inline-flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2.5 text-xs font-semibold text-violet-700 transition hover:border-violet-300 hover:bg-violet-100"
                        >
                          <Eye size={15} />
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* Enrollment Details Modal */}
      {selectedEnrollment && (
        <EnrollmentDetailsModal
          enrollment={selectedEnrollment}
          onClose={() => setSelectedEnrollment(null)}
        />
      )}
    </div>
  );
}
