
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  RefreshCw,
  BookOpen,
  FileQuestion,
  Clock,
  Award,
  CheckCircle2,
  Circle,
  Target,
  Layers,
  Sparkles,
} from "lucide-react";
import { runWithGlobalLoadingBar } from "@/components/LoadingBar";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

function QuestionsContent() {
  const { id } = useParams();
  const router = useRouter();

  const [questions, setQuestions] = useState([]);
  const [testSeries, setTestSeries] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/admin/test-series/${id}/questions`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load questions");
      }

      setQuestions(data.questions || []);
      setTestSeries(data.testSeries || null);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchQuestions();
  }, [id]);

  const totalMarks = questions.reduce(
    (total, question) => total + Number(question.marks || 0),
    0
  );

  const getCorrectAnswer = (answer) => {
    if (Array.isArray(answer)) return answer;
    return [answer];
  };

  return (
    <div className="space-y-10 pb-8">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#171b3e] via-violet-950 to-indigo-900 px-6 py-8 text-white sm:px-9 sm:py-10">
        <span className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full border-[36px] border-white/10" />
        <span className="pointer-events-none absolute -bottom-36 left-1/3 h-72 w-72 rounded-full bg-violet-400/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <button
              type="button"
              onClick={() => router.push("/admin/test-series")}
              className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-violet-100 transition hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to test series
            </button>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-violet-100">
              <Sparkles size={15} />
              QUESTION MANAGEMENT
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              {testSeries?.title || "Questions"}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base">
              Review question content, marks, answer options, and explanations
              for this test series.
            </p>
          </div>

          <button
            type="button"
            onClick={() => runWithGlobalLoadingBar(fetchQuestions)}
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

      {loading ? (
        <div className="space-y-8">
          <div className="grid divide-y divide-slate-200 border-y border-slate-200 sm:grid-cols-2 sm:divide-y-0 sm:divide-x xl:grid-cols-4 xl:divide-y-0">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="animate-pulse py-5 sm:px-5">
                <div className="h-4 w-28 rounded bg-slate-100" />
                <div className="mt-4 h-8 w-20 rounded bg-slate-100" />
                <div className="mt-2 h-3 w-36 rounded bg-slate-100" />
              </div>
            ))}
          </div>
          <div className="flex min-h-48 flex-col items-center justify-center border-y border-slate-200 text-slate-500">
            <RefreshCw size={28} className="mb-3 animate-spin text-violet-700" />
            <p className="text-sm font-medium">Loading questions...</p>
          </div>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col justify-between gap-4 border-y border-rose-200 bg-rose-50/70 px-5 py-5 sm:flex-row sm:items-center"
        >
          <div>
            <p className="font-semibold text-rose-800">
              Unable to load questions
            </p>
            <p className="mt-1 text-sm text-rose-700">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => runWithGlobalLoadingBar(fetchQuestions)}
            className="shrink-0 rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-800"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <section
            aria-label="Test series overview"
            className="grid divide-y divide-slate-200 border-y border-slate-200 sm:grid-cols-2 sm:divide-y-0 sm:divide-x xl:grid-cols-4 xl:divide-y-0"
          >
            <SummaryCard
              title="Total questions"
              value={questions.length}
              subtitle="Questions in this test"
              icon={FileQuestion}
              iconStyle="bg-violet-50 text-violet-700"
            />
            <SummaryCard
              title="Total marks"
              value={totalMarks}
              subtitle="Maximum obtainable marks"
              icon={Award}
              iconStyle="bg-emerald-50 text-emerald-700"
            />
            <SummaryCard
              title="Test duration"
              value={`${testSeries?.duration_minutes ?? 0} min`}
              subtitle="Time allowed for test"
              icon={Clock}
              iconStyle="bg-blue-50 text-blue-700"
            />
            <SummaryCard
              title="Passing marks"
              value={testSeries?.passing_marks ?? 0}
              subtitle="Minimum marks to pass"
              icon={Target}
              iconStyle="bg-amber-50 text-amber-700"
            />
          </section>

          <section aria-labelledby="questions-heading">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
                  Assessment content
                </p>
                <h2
                  id="questions-heading"
                  className="mt-1 text-2xl font-bold tracking-tight text-slate-900"
                >
                  Questions and answers
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Review each question, its answer options, and explanation.
                </p>
              </div>
              <span className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-600">
                {questions.length} questions
              </span>
            </div>

            {questions.length === 0 ? (
              <div className="border-y border-slate-200 py-14 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
                  <BookOpen size={26} />
                </span>
                <h3 className="mt-4 font-bold text-slate-900">
                  No questions available
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  There are no questions added to this test series yet.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {questions.map((question, index) => {
                  const correctAnswers = getCorrectAnswer(
                    question.correct_answer
                  );

                  return (
                    <article
                      key={question.id}
                      className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
                    >
                      <div className="border-b border-slate-100 bg-slate-50/70 p-5 sm:p-6">
                        <div className="flex items-start gap-4">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-700 text-sm font-bold text-white shadow-sm shadow-violet-200">
                            {String(index + 1).padStart(2, "0")}
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="mb-3 flex flex-wrap items-center gap-2">
                              <span className="rounded-full bg-violet-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-violet-800">
                                {question.question_type?.replace("_", " ") || "MCQ"}
                              </span>
                              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                                {question.marks} marks
                              </span>
                              <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-100">
                                Negative: {question.negative_marks}
                              </span>
                              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-500 ring-1 ring-slate-200 sm:ml-auto">
                                Position {question.position}
                              </span>
                            </div>

                            <h3 className="text-base font-bold leading-7 text-slate-900 sm:text-lg">
                              {question.question_text}
                            </h3>
                          </div>
                        </div>
                      </div>

                      {Array.isArray(question.options) && (
                        <div className="p-5 sm:p-6">
                          <div className="mb-3 flex items-center gap-2">
                            <Layers size={16} className="text-violet-600" />
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                              Answer options
                            </p>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {question.options.map((option, optionIndex) => {
                              const isCorrect = correctAnswers.some(
                                (answer) =>
                                  JSON.stringify(answer) ===
                                  JSON.stringify(option)
                              );

                              return (
                                <div
                                  key={optionIndex}
                                  className={`flex min-h-[56px] items-center gap-3 rounded-2xl border px-4 py-3 ${
                                    isCorrect
                                      ? "border-emerald-200 bg-emerald-50"
                                      : "border-slate-200 bg-white"
                                  }`}
                                >
                                  <span
                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                                      isCorrect
                                        ? "bg-emerald-600 text-white"
                                        : "bg-slate-100 text-slate-600"
                                    }`}
                                  >
                                    {String.fromCharCode(65 + optionIndex)}
                                  </span>

                                  <span
                                    className={`flex-1 text-sm font-medium leading-6 ${
                                      isCorrect
                                        ? "text-emerald-800"
                                        : "text-slate-700"
                                    }`}
                                  >
                                    {String(option)}
                                  </span>

                                  {isCorrect && (
                                    <span className="flex shrink-0 items-center gap-1.5 text-xs font-bold text-emerald-700">
                                      <CheckCircle2 size={17} />
                                      Correct
                                    </span>
                                  )}
                                  {!isCorrect && (
                                    <Circle
                                      size={15}
                                      className="shrink-0 text-slate-300"
                                    />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {question.explanation && (
                        <div className="mx-5 mb-5 rounded-2xl border border-violet-100 bg-violet-50/70 p-4 sm:mx-6 sm:mb-6 sm:p-5">
                          <div className="mb-2 flex items-center gap-2">
                            <CheckCircle2
                              size={16}
                              className="text-violet-700"
                            />
                            <h4 className="text-xs font-bold uppercase tracking-wider text-violet-800">
                              Explanation
                            </h4>
                          </div>
                          <p className="text-sm leading-6 text-slate-700">
                            {question.explanation}
                          </p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function SummaryCard({ title, value, subtitle, icon: Icon, iconStyle }) {
  return (
    <article className="py-4 sm:px-5 sm:py-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconStyle}`}>
          <Icon size={20} />
        </span>
      </div>
      <p className="mt-3 text-3xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
    </article>
  );
}

export default function QuestionsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-48 items-center justify-center text-sm font-medium text-slate-500">
          Loading questions page...
        </div>
      }
    >
      <QuestionsContent />
    </Suspense>
  );
}
