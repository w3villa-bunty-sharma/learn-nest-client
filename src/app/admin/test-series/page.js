
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  RefreshCw,
  Search,
  FileQuestion,
  Clock,
  Award,
  Eye,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { runWithGlobalLoadingBar } from "@/components/LoadingBar";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function AdminTestSeriesPage() {
  const router = useRouter();

  const [testSeries, setTestSeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const fetchTestSeries = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/admin/test-series`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load test series");
      }

      setTestSeries(data.testSeries || []);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTestSeries();
  }, []);

  const filteredSeries = testSeries.filter((series) => {
    const searchText = search.toLowerCase();

    return (
      series.title?.toLowerCase().includes(searchText) ||
      series.category?.toLowerCase().includes(searchText)
    );
  });

  const totalQuestions = testSeries.reduce(
    (total, series) => total + Number(series.total_questions || 0),
    0
  );

  const activeSeries = testSeries.filter(
    (series) => series.is_active
  ).length;

  return (
    <div className="space-y-10 pb-8">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#171b3e] via-violet-950 to-indigo-900 px-6 py-8 text-white sm:px-9 sm:py-10">
        <span className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full border-[36px] border-white/10" />
        <span className="pointer-events-none absolute -bottom-36 left-1/3 h-72 w-72 rounded-full bg-violet-400/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-violet-100">
              <Sparkles size={15} />
              ASSESSMENT MANAGEMENT
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              Test series
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base">
              Review your assessments, monitor question coverage, and manage
              each test series from one place.
            </p>
          </div>

          <button
            type="button"
            onClick={() => runWithGlobalLoadingBar(fetchTestSeries)}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </section>

      <section
        aria-label="Test series overview"
        className="grid divide-y divide-slate-200 border-y border-slate-200 sm:grid-cols-3 sm:divide-y-0 sm:divide-x"
      >
        <article className="py-4 sm:px-5 sm:py-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Total test series
            </p>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
              <BookOpen size={20} />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {testSeries.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            In your assessment library
          </p>
        </article>

        <article className="py-4 sm:px-5 sm:py-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Total questions
            </p>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <FileQuestion size={20} />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {totalQuestions}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Across all test series
          </p>
        </article>

        <article className="py-4 sm:px-5 sm:py-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Active test series
            </p>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 size={20} />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-emerald-600">
            {activeSeries}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Available to learners
          </p>
        </article>
      </section>

      <section
        aria-label="Search test series"
        className="border-y border-slate-200 py-5 sm:py-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <label className="block w-full max-w-2xl">
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Find a test series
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
                placeholder="Search by title or category..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
              />
            </span>
          </label>

          <p className="text-sm text-slate-500">
            Showing{" "}
            <span className="font-semibold text-slate-800">
              {filteredSeries.length}
            </span>{" "}
            of {testSeries.length} test series
          </p>
        </div>
      </section>

      {loading ? (
        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {[0, 1, 2].map((item) => (
            <div key={item} className="animate-pulse py-6">
              <div className="flex gap-4">
                <div className="h-12 w-12 shrink-0 rounded-2xl bg-slate-100" />
                <div className="flex-1 space-y-3">
                  <div className="h-4 w-1/3 rounded bg-slate-100" />
                  <div className="h-3 w-1/4 rounded bg-slate-100" />
                  <div className="h-3 w-2/3 rounded bg-slate-100" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 border-y border-rose-200 bg-rose-50/70 px-4 py-4 text-sm text-rose-700 sm:flex-row sm:items-center"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => runWithGlobalLoadingBar(fetchTestSeries)}
            className="shrink-0 font-semibold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      ) : filteredSeries.length === 0 ? (
        <div className="border-y border-slate-200 py-14 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
            <BookOpen size={26} />
          </span>
          <h2 className="mt-4 font-bold text-slate-900">
            No test series found
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            {search
              ? "Try another search term."
              : "No test series have been created yet."}
          </p>
        </div>
      ) : (
        <section aria-label="Test series list">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
                Assessment library
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                All test series
              </h2>
            </div>
            <span className="text-sm text-slate-500">
              {filteredSeries.length} test series
            </span>
          </div>

          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {filteredSeries.map((series) => (
              <article
                key={series.id}
                className="group py-6 transition-colors hover:bg-white/70 sm:px-4"
              >
                <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                  <div className="flex min-w-0 items-start gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-700 ring-1 ring-violet-100">
                      <BookOpen size={22} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">
                          {series.title}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            series.is_active
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {series.is_active ? "Active" : "Inactive"}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                          {series.category || "Uncategorized"}
                        </span>
                      </div>

                      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
                        {series.description || "No description available."}
                      </p>

                      <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-xs text-slate-500">
                        <div className="inline-flex items-center gap-1.5">
                          <FileQuestion size={15} className="text-violet-600" />
                          <dt className="sr-only">Questions</dt>
                          <dd>{series.total_questions || 0} questions</dd>
                        </div>
                        <div className="inline-flex items-center gap-1.5">
                          <Award size={15} className="text-amber-600" />
                          <dt className="sr-only">Total marks</dt>
                          <dd>{series.total_marks} marks</dd>
                        </div>
                        <div className="inline-flex items-center gap-1.5">
                          <Clock size={15} className="text-blue-600" />
                          <dt className="sr-only">Duration</dt>
                          <dd>{series.duration_minutes || 0} minutes</dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        `/admin/test-series/${series.id}/questions`
                      )
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-800 focus:outline-none focus:ring-4 focus:ring-violet-200"
                  >
                    <Eye size={16} />
                    Manage questions
                    <ArrowUpRight size={15} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
