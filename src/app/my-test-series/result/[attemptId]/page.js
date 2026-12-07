
"use client";

import { useEffect, useState } from "react";
import { Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  CircleX,
  Clock3,
  FileText,
  LoaderCircle,
  Sparkles,
  Target,
  Trophy,
  XCircle,
} from "lucide-react";

import DashboardNavbar from "@/components/DashboardNavbar";
import Footer from "@/components/Footer";
import useStoredSession from "@/lib/useStoredSession";
import { apiUrl } from "@/lib/api";

export default function TestResultPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f8fc]">
          <LoaderCircle size={36} className="animate-spin text-blue-600" />
        </div>
      }
    >
      <TestResultContent />
    </Suspense>
  );
}

function TestResultContent() {
  const router = useRouter();
  const params = useParams();
  const attemptId = params.attemptId;

  const { ready, token } = useStoredSession();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;

    if (!token) {
      router.replace(
        `/login?next=${encodeURIComponent(
          `/my-test-series/result/${attemptId}`
        )}`
      );
      return;
    }

    const fetchResult = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          apiUrl(`/api/test-series/attempt/${attemptId}/result`),
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load test result."
          );
        }

        setResult(data.result);
      } catch (err) {
        console.error("Test Result Error:", err);
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchResult();
  }, [ready, token, attemptId, router]);

  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const totalMarks = Number(result?.total_marks) || 0;
  const scorePercentage =
    totalMarks > 0
      ? Math.min(
          100,
          Math.max(0, ((Number(result?.score) || 0) / totalMarks) * 100)
        )
      : 0;

  return (
    <>
      <DashboardNavbar />

      <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-violet-50/60 px-5 py-8 text-slate-900 md:px-8 md:py-12">
        <div className="mx-auto max-w-6xl">
          <button
            onClick={() => router.push("/my-test-series")}
            className="mb-6 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-violet-200 hover:text-violet-700"
          >
            <ArrowLeft size={18} />
            Back to Test Series
          </button>

          {(!ready || loading) && (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
              <div className="flex min-h-[300px] flex-col items-center justify-center">
                <LoaderCircle
                  size={40}
                  className="animate-spin text-violet-700"
                />
                <p className="mt-4 text-sm font-medium text-slate-500">
                  Loading your test result...
                </p>
              </div>
            </div>
          )}

          {ready && !loading && error && (
            <div className="rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm sm:p-12">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50">
                <CircleX size={36} className="text-rose-600" />
              </div>

              <h2 className="mt-4 text-xl font-bold text-slate-900">
                Unable to load your result
              </h2>

              <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">
                {error}
              </p>

              <button
                onClick={() => window.location.reload()}
                className="mt-6 rounded-xl bg-violet-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-violet-800"
              >
                Try Again
              </button>
            </div>
          )}

          {ready && !loading && !error && result && (
            <>
              <section className="relative mb-7 overflow-hidden rounded-[2rem] bg-gradient-to-br from-violet-950 via-indigo-900 to-blue-900 p-6 text-white shadow-xl shadow-indigo-950/10 sm:p-8 md:p-10">
                <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border-[40px] border-white/[0.06]" />
                <div className="pointer-events-none absolute -bottom-36 left-1/3 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl" />

                <div className="relative grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-violet-100">
                      <Sparkles size={15} />
                      Test completed
                    </div>
                    <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">
                      Your result is in
                    </h1>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base">
                      {result.test_series}
                    </p>

                    <span
                      className={`mt-5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${
                        result.is_passed
                          ? "bg-emerald-400/15 text-emerald-100 ring-1 ring-emerald-200/30"
                          : "bg-amber-400/15 text-amber-100 ring-1 ring-amber-200/30"
                      }`}
                    >
                      {result.is_passed ? (
                        <Award size={17} />
                      ) : (
                        <Target size={17} />
                      )}
                      {result.is_passed
                        ? "Congratulations, you passed!"
                        : "Keep practicing — you’ll get there"}
                    </span>
                  </div>

                  <div className="min-w-[220px] rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur sm:p-6">
                    <p className="text-sm font-medium text-indigo-100">
                      Final score
                    </p>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-5xl font-extrabold tracking-tight">
                        {Number(result.score).toFixed(2)}
                      </span>
                      <span className="text-lg font-semibold text-indigo-200">
                        / {Number(result.total_marks).toFixed(2)}
                      </span>
                    </div>
                    <div
                      className="mt-5 h-2 overflow-hidden rounded-full bg-white/15"
                      role="progressbar"
                      aria-label="Score percentage"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(scorePercentage)}
                    >
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-fuchsia-300 to-sky-300 transition-[width]"
                        style={{ width: `${scorePercentage}%` }}
                      />
                    </div>
                    <div className="mt-2 flex justify-between text-xs text-indigo-100">
                      <span>Passing marks: {result.passing_marks}</span>
                      <span>{scorePercentage.toFixed(0)}%</span>
                    </div>
                  </div>
                </div>
              </section>

              <div className="mb-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
                <StatCard
                  icon={<FileText size={21} />}
                  label="Total Questions"
                  value={result.total_questions}
                  color="blue"
                />

                <StatCard
                  icon={<CheckCircle2 size={21} />}
                  label="Correct Answers"
                  value={result.correct_answers}
                  color="green"
                />

                <StatCard
                  icon={<XCircle size={21} />}
                  label="Wrong Answers"
                  value={result.wrong_answers}
                  color="red"
                />

                <StatCard
                  icon={<Clock3 size={21} />}
                  label="Unanswered"
                  value={result.unanswered_questions}
                  color="orange"
                />
              </div>

              <section className="mb-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                <div className="mb-6 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                    <Clock3 size={20} />
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-900">
                      Attempt details
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      A summary of this test session.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    ["Attempt ID", `#${result.attempt_id}`],
                    [
                      "Test status",
                      result.status.replace("_", " "),
                    ],
                    ["Started at", formatDate(result.started_at)],
                    ["Submitted at", formatDate(result.submitted_at)],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-2xl bg-slate-50 px-4 py-3.5"
                    >
                      <p className="text-xs font-medium text-slate-500">
                        {label}
                      </p>
                      <p className="mt-1 text-sm font-semibold capitalize text-slate-800">
                        {value}
                      </p>
                    </div>
                  ))}
                  {result.is_auto_submitted && (
                    <div className="sm:col-span-2">
                      <span className="inline-flex rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
                        Automatically submitted
                      </span>
                    </div>
                  )}
                </div>
              </section>

              <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-violet-700">
                    <Target size={15} />
                    Learn from every answer
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    Question-wise analysis
                  </h2>
                  <p className="mt-2 text-sm text-slate-500">
                    Review your answers and read the explanations.
                  </p>
                </div>
                <span className="w-fit rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-600">
                  {result.questions.length} questions
                </span>
              </div>

              <div className="space-y-5">
                {result.questions.map((question, index) => {
                  const isUnanswered = question.answer_id === null;
                  const isCorrect = question.is_correct === true;

                  const status = isUnanswered
                    ? "Unanswered"
                    : isCorrect
                    ? "Correct"
                    : "Wrong";

                  const statusClasses = isUnanswered
                    ? "border-slate-200 bg-slate-50 text-slate-600"
                    : isCorrect
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-rose-200 bg-rose-50 text-rose-700";

                  return (
                    <div
                      key={question.question_id}
                      className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
                    >
                      <div className="border-b border-slate-100 bg-slate-50/70 p-5 sm:p-6">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-600">
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-xs text-violet-700 shadow-sm ring-1 ring-slate-200">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            Question {index + 1}
                          </span>

                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-bold ${statusClasses}`}
                          >
                            {status}
                          </span>
                        </div>

                        <h3 className="text-base font-semibold leading-7 text-slate-900 sm:text-lg">
                          {question.question_text}
                        </h3>

                        <div className="mt-4 flex flex-wrap gap-2 text-xs">
                          <span className="rounded-full bg-white px-3 py-1.5 font-medium text-slate-600 ring-1 ring-slate-200">
                            Marks: {question.marks}
                          </span>

                          <span className="rounded-full bg-white px-3 py-1.5 font-medium text-slate-600 ring-1 ring-slate-200">
                            Negative Marks: {question.negative_marks}
                          </span>

                          <span className="rounded-full bg-white px-3 py-1.5 font-medium text-slate-600 ring-1 ring-slate-200">
                            Marks Awarded: {question.marks_awarded ?? "0.00"}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-3 p-5 sm:p-6">
                        {question.options?.map((option, optionIndex) => {
                          const isSelected =
                            question.selected_answer === option;

                          const isAnswer = question.correct_answer === option;

                          let optionClasses =
                            "border-slate-200 bg-white text-slate-700";

                          if (isAnswer) {
                            optionClasses =
                              "border-emerald-300 bg-emerald-50 text-emerald-800";
                          } else if (isSelected && !isCorrect) {
                            optionClasses =
                              "border-rose-300 bg-rose-50 text-rose-800";
                          }

                          return (
                            <div
                              key={optionIndex}
                              className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-sm ${optionClasses}`}
                            >
                              <div className="flex items-center gap-3">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/90 text-xs font-bold text-slate-600 shadow-sm">
                                  {String.fromCharCode(65 + optionIndex)}
                                </span>

                                <span className="font-medium">
                                  {option}
                                </span>
                              </div>

                              <div className="flex shrink-0 items-center gap-2 text-xs font-bold">
                                {isSelected && (
                                  <span>Your Answer</span>
                                )}

                                {isAnswer && (
                                  <CheckCircle2
                                    size={17}
                                    className="text-emerald-600"
                                  />
                                )}

                                {isSelected && !isCorrect && (
                                  <XCircle
                                    size={17}
                                    className="text-rose-600"
                                  />
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {isUnanswered && (
                          <p className="text-sm font-medium text-slate-500">
                            You did not attempt this question.
                          </p>
                        )}

                        <div className="mt-5 rounded-2xl border border-violet-100 bg-violet-50/70 p-4 sm:p-5">
                          <p className="text-xs font-bold uppercase tracking-wide text-violet-700">
                            Correct Answer
                          </p>

                          <p className="mt-2 text-sm font-semibold text-slate-800">
                            {question.correct_answer}
                          </p>

                          {question.explanation && (
                            <>
                              <p className="mt-4 text-xs font-bold uppercase tracking-wide text-violet-700">
                                Explanation
                              </p>

                              <p className="mt-2 text-sm leading-6 text-slate-600">
                                {question.explanation}
                              </p>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-9 flex flex-col items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:p-6">
                <div>
                  <p className="font-bold text-slate-900">
                    Ready for your next challenge?
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Head back to your test series and keep building momentum.
                  </p>
                </div>
                <button
                  onClick={() => router.push("/my-test-series")}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-violet-700 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 hover:bg-violet-800"
                >
                  <ArrowLeft size={18} />
                  Back to test series
                </button>
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}

function StatCard({ icon, label, value, color }) {
  const colors = {
    blue: "bg-sky-100 text-sky-700",
    green: "bg-emerald-100 text-emerald-700",
    red: "bg-rose-100 text-rose-700",
    orange: "bg-amber-100 text-amber-700",
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5">
      <div
        className={`mb-4 flex h-11 w-11 items-center justify-center rounded-2xl ${colors[color]}`}
      >
        {icon}
      </div>

      <p className="text-xs font-medium leading-5 text-slate-500">
        {label}
      </p>

      <p className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        {value}
      </p>
    </div>
  );
}
