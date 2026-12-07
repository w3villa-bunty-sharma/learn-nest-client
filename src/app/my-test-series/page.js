
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CircleAlert,
  Clock3,
  FileText,
  GraduationCap,
  LoaderCircle,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";

import DashboardNavbar from "@/components/DashboardNavbar";
import Footer from "@/components/Footer";
import useStoredSession from "@/lib/useStoredSession";
import { apiUrl } from "@/lib/api";

export default function MyTestSeriesPage() {
  const router = useRouter();
  const { ready, token } = useStoredSession();

  const [plan, setPlan] = useState(null);
  const [testSeries, setTestSeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [startingTestId, setStartingTestId] = useState(null);
  const [startError, setStartError] = useState("");

  useEffect(() => {
    if (!ready) return;

    if (!token) {
      router.replace(
        `/login?next=${encodeURIComponent("/my-test-series")}`
      );
      return;
    }

    const fetchMyTestSeries = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          apiUrl("/api/test-series/my-test-series"),
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load your test series."
          );
        }

        setPlan(data.plan);
        setTestSeries(data.test_series || []);
      } catch (err) {
        console.error("My Test Series Error:", err);
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchMyTestSeries();
  }, [ready, token, router]);

  // Start Test
  const handleStartTest = async (testSeriesId) => {
    if (!token || startingTestId) return;

    try {
      setStartingTestId(testSeriesId);
      setStartError("");

      const response = await fetch(
        apiUrl(`/api/test-series/start/${testSeriesId}`),
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      // Handle successful test creation
      if (response.ok && data.attempt?.id) {
        router.push(
          `/my-test-series/attempt/${data.attempt.id}`
        );
        return;
      }

      // If an active attempt already exists, open it
      if (response.status === 409 && data.attemptId) {
        router.push(
          `/my-test-series/attempt/${data.attemptId}`
        );
        return;
      }

      if (
        response.status === 400 &&
        data.message === "No questions are available in this test series"
      ) {
        setTestSeries((currentSeries) =>
          currentSeries.map((series) =>
            String(series.id) === String(testSeriesId)
              ? { ...series, total_questions: 0 }
              : series
          )
        );
        setStartError(
          "This test series has no questions yet. Questions must be added before the test can start."
        );
        return;
      }

      throw new Error(
        data.message || "Unable to start the test."
      );
    } catch (err) {
      console.error("Start Test Error:", err);
      setStartError(
        err.message || "Something went wrong while starting the test."
      );
    } finally {
      setStartingTestId(null);
    }
  };

  const totalAvailableQuestions = testSeries.reduce(
    (total, series) => total + Math.max(0, Number(series.total_questions) || 0),
    0
  );

  return (
    <>
      <DashboardNavbar />

      <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-violet-50/60 text-slate-900">
        <section className="relative overflow-hidden bg-gradient-to-br from-violet-950 via-indigo-900 to-blue-900 text-white">
          <div className="pointer-events-none absolute -right-20 -top-32 h-96 w-96 rounded-full border-[48px] border-white/[0.06]" />
          <div className="pointer-events-none absolute -bottom-48 left-1/3 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />

          <div className="relative mx-auto flex max-w-7xl flex-col justify-between gap-10 px-5 py-12 md:flex-row md:items-center md:px-8 md:py-16">
            <div className="max-w-2xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-violet-100 backdrop-blur">
                <Sparkles size={15} />
                Your practice hub
              </div>

              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
                Turn practice into
                <span className="block text-violet-200">real progress.</span>
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-7 text-indigo-100 md:text-base">
                Your assigned test series, all in one place. Pick a test, focus
                on your goals, and see how far you can go.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:min-w-[310px]">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <BookOpen size={20} className="mb-4 text-violet-200" />
                <p className="text-2xl font-bold">{testSeries.length}</p>
                <p className="mt-1 text-xs font-medium text-indigo-100">
                  Test series
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <FileText size={20} className="mb-4 text-violet-200" />
                <p className="text-2xl font-bold">{totalAvailableQuestions}</p>
                <p className="mt-1 text-xs font-medium text-indigo-100">
                  Questions ready
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-7xl px-5 pb-16 md:px-8 md:pb-20">
          {(!ready || loading) && (
            <div className="grid gap-5 py-10 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="animate-pulse rounded-3xl border border-slate-200 bg-white p-6"
                >
                  <div className="h-12 w-12 rounded-2xl bg-slate-100" />
                  <div className="mt-6 h-4 w-24 rounded bg-slate-100" />
                  <div className="mt-4 h-6 w-3/4 rounded bg-slate-100" />
                  <div className="mt-3 h-4 w-full rounded bg-slate-100" />
                  <div className="mt-8 h-24 rounded-2xl bg-slate-100" />
                  <div className="mt-6 h-12 rounded-xl bg-slate-100" />
                </div>
              ))}
            </div>
          )}

          {ready && !loading && error && (
            <div className="mx-auto my-12 max-w-2xl rounded-3xl border border-red-200 bg-white p-8 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                <CircleAlert size={27} />
              </div>
              <h2 className="mt-4 text-xl font-bold text-slate-900">
                We couldn’t load your test series
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">{error}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-800"
              >
                Try again <ArrowRight size={16} />
              </button>
            </div>
          )}

          {ready && !loading && !error && token && (
            <>
              {plan && (
                <section className="relative -mt-6 mb-12 overflow-hidden rounded-3xl border border-violet-100 bg-white shadow-[0_20px_60px_-32px_rgba(76,29,149,0.35)]">
                  <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-violet-500 to-indigo-600" />
                  <div className="flex flex-col gap-6 p-6 pl-7 md:flex-row md:items-center md:justify-between md:p-7 md:pl-9">
                    <div className="flex items-center gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-100 to-indigo-100 text-violet-700">
                        <GraduationCap size={29} />
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-600">
                          Your current plan
                        </p>
                        <h2 className="mt-1 text-xl font-bold text-slate-900">
                          {plan.name}
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                          Free test series and series from your active plan are
                          available below.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="rounded-2xl bg-slate-50 px-4 py-3">
                        <p className="text-lg font-bold text-slate-900">
                          {testSeries.length}
                        </p>
                        <p className="text-xs text-slate-500">Test series</p>
                      </div>
                      <div className="rounded-2xl bg-slate-50 px-4 py-3">
                        <p className="text-lg font-bold text-slate-900">
                          {totalAvailableQuestions}
                        </p>
                        <p className="text-xs text-slate-500">Questions</p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700">
                        <CheckCircle2 size={15} />
                        Active
                      </span>
                    </div>
                  </div>
                </section>
              )}

              <section>
                <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
                      Ready when you are
                    </p>
                    <h2 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                      Assigned test series
                    </h2>
                    <p className="mt-2 text-sm text-slate-500">
                      Choose a series and put your knowledge to the test.
                    </p>
                  </div>
                  <span className="inline-flex w-fit items-center gap-2 rounded-full border border-violet-100 bg-white px-4 py-2 text-sm font-semibold text-violet-700 shadow-sm">
                    <BookOpen size={16} />
                    {testSeries.length}{" "}
                    {testSeries.length === 1 ? "series" : "series"}
                  </span>
                </div>

                {startError && (
                  <div
                    role="alert"
                    className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
                  >
                    <CircleAlert size={19} className="mt-0.5 shrink-0" />
                    <p>{startError}</p>
                  </div>
                )}

                {testSeries.length === 0 ? (
                  <div className="relative overflow-hidden rounded-3xl border border-dashed border-violet-200 bg-white px-6 py-16 text-center shadow-sm">
                    <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-violet-50" />
                    <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                      <BookOpen size={30} />
                    </div>
                    <h3 className="relative mt-5 text-xl font-bold text-slate-900">
                      No test series assigned yet
                    </h3>
                    <p className="relative mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                      There aren’t any tests in your current plan right now.
                      Check available plans or come back later.
                    </p>
                    <button
                      type="button"
                      onClick={() => router.push("/subscription-plans")}
                      className="relative mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-800"
                    >
                      Explore plans <ArrowRight size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {testSeries.map((series) => {
                      const hasQuestions = Number(series.total_questions) > 0;

                      return (
                        <article
                          key={series.id}
                          className="group relative flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-[0_22px_55px_-30px_rgba(76,29,149,0.45)]"
                        >
                          <div className="h-1.5 bg-gradient-to-r from-violet-500 via-indigo-500 to-blue-500" />
                          <div className="flex flex-1 flex-col p-6">
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-100 to-indigo-100 text-violet-700 transition group-hover:scale-105">
                                <FileText size={23} />
                              </div>
                              <span
                                className={`rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide ${
                                  hasQuestions
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {hasQuestions ? "Ready" : "Coming soon"}
                              </span>
                            </div>

                            <div className="mt-5 flex-1">
                              <div className="flex flex-wrap gap-2">
                                {series.category && (
                                  <span className="inline-flex rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                                    {series.category}
                                  </span>
                                )}
                                {series.plan_codes?.map((planCode) => (
                                  <span
                                    key={planCode}
                                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                      planCode === "FREE"
                                        ? "bg-slate-100 text-slate-600"
                                        : "bg-indigo-50 text-indigo-700"
                                    }`}
                                  >
                                    {planCode} plan
                                  </span>
                                ))}
                              </div>
                              <h3 className="mt-3 text-xl font-bold leading-snug text-slate-900">
                                {series.title}
                              </h3>
                              <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-500">
                                {series.description ||
                                  "Build confidence with focused practice and track your progress."}
                              </p>

                              <div className="mt-6 grid grid-cols-2 gap-3">
                                <div className="rounded-2xl bg-slate-50 p-3.5">
                                  <Clock3
                                    size={17}
                                    className="mb-2 text-violet-600"
                                  />
                                  <p className="text-xs text-slate-500">
                                    Duration
                                  </p>
                                  <p className="mt-1 text-sm font-bold text-slate-800">
                                    {series.duration_minutes || "—"} min
                                  </p>
                                </div>
                                <div className="rounded-2xl bg-slate-50 p-3.5">
                                  <Target
                                    size={17}
                                    className="mb-2 text-indigo-600"
                                  />
                                  <p className="text-xs text-slate-500">
                                    Total marks
                                  </p>
                                  <p className="mt-1 text-sm font-bold text-slate-800">
                                    {series.total_marks ?? 0}
                                  </p>
                                </div>
                              </div>

                              <div className="mt-3 flex items-center justify-between rounded-2xl border border-slate-100 px-4 py-3">
                                <span className="text-xs font-medium text-slate-500">
                                  Passing marks
                                </span>
                                <span className="text-sm font-bold text-slate-800">
                                  {series.passing_marks ?? 0}
                                </span>
                              </div>

                              <p
                                className={`mt-4 flex items-center gap-2 text-xs font-medium ${
                                  hasQuestions
                                    ? "text-slate-500"
                                    : "text-amber-700"
                                }`}
                              >
                                {hasQuestions ? (
                                  <CheckCircle2 size={15} />
                                ) : (
                                  <CircleAlert size={15} />
                                )}
                                {hasQuestions
                                  ? `${series.total_questions} questions available`
                                  : "Questions are being prepared"}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleStartTest(series.id)}
                              disabled={startingTestId !== null || !hasQuestions}
                              className={`mt-6 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold transition ${
                                hasQuestions
                                  ? "bg-violet-700 text-white shadow-lg shadow-violet-200 hover:bg-violet-800"
                                  : "cursor-not-allowed bg-slate-100 text-slate-400"
                              } disabled:cursor-not-allowed disabled:opacity-70`}
                            >
                              {startingTestId === series.id ? (
                                <>
                                  <LoaderCircle
                                    size={17}
                                    className="animate-spin"
                                  />
                                  Starting test...
                                </>
                              ) : (
                                <>
                                  <Trophy size={17} />
                                  {hasQuestions ? "Start test" : "Not available yet"}
                                </>
                              )}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
