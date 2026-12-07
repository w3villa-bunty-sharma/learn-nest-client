
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  Send,
  Sparkles,
} from "lucide-react";

import DashboardNavbar from "@/components/DashboardNavbar";
import Footer from "@/components/Footer";
import useStoredSession from "@/lib/useStoredSession";
import { apiUrl } from "@/lib/api";

export default function TestAttemptPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f8fc]">
          <LoaderCircle size={36} className="animate-spin text-blue-600" />
        </div>
      }
    >
      <TestAttemptContent />
    </Suspense>
  );
}

function TestAttemptContent() {
  const router = useRouter();
  const params = useParams();
  const attemptId = params.attemptId;

  const { ready, token } = useStoredSession();

  const [testSeries, setTestSeries] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  const answersRef = useRef({});
  const savingRef = useRef(false);
  const pendingAnswersRef = useRef({});
  const timerRef = useRef(null);
  const submittedRef = useRef(false);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remaining
    ).padStart(2, "0")}`;
  };

  const submitTest = useCallback(
    async (automatic = false) => {
      if (!token || submittedRef.current) return;

      submittedRef.current = true;
      setSubmitting(true);
      setError("");

      try {
        const response = await fetch(
          apiUrl(`/api/test-series/attempt/${attemptId}/submit`),
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to submit test.");
        }

        router.replace(
          `/my-test-series/result/${attemptId}`
        );
      } catch (err) {
        console.error("Submit Test Error:", err);

        submittedRef.current = false;
        setSubmitting(false);
        setError(err.message || "Unable to submit test.");

        if (automatic) {
          setSaveMessage("Automatic submission failed. Please submit manually.");
        }
      }
    },
    [token, attemptId, router]
  );

  const saveAnswer = useCallback(
    async (questionId, selectedAnswer) => {
      if (!token) return false;

      savingRef.current = true;
      setSaving(true);
      setSaveMessage("");

      try {
        const response = await fetch(
          apiUrl(`/api/test-series/attempt/${attemptId}/answer`),
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              questionId,
              selectedAnswer,
            }),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to save answer.");
        }

        setSaveMessage("Answer saved successfully.");
        return true;
      } catch (err) {
        console.error("Save Answer Error:", err);
        setError(err.message || "Unable to save answer.");
        return false;
      } finally {
        savingRef.current = false;
        setSaving(false);
      }
    },
    [token, attemptId]
  );

  const selectAnswer = async (questionId, selectedAnswer) => {
    const updatedAnswers = {
      ...answersRef.current,
      [questionId]: selectedAnswer,
    };

    answersRef.current = updatedAnswers;
    setAnswers(updatedAnswers);

    pendingAnswersRef.current[questionId] = selectedAnswer;

    const saved = await saveAnswer(questionId, selectedAnswer);

    if (saved) {
      delete pendingAnswersRef.current[questionId];
    }
  };

  const flushPendingAnswers = async () => {
    const pending = { ...pendingAnswersRef.current };

    for (const [questionId, selectedAnswer] of Object.entries(pending)) {
      const saved = await saveAnswer(
        Number(questionId),
        selectedAnswer
      );

      if (saved) {
        delete pendingAnswersRef.current[questionId];
      } else {
        throw new Error("Some answers could not be saved. Please try again.");
      }
    }
  };

  const handleSubmit = async () => {
    if (submitting || submittedRef.current) return;

    const confirmed = window.confirm(
      "Are you sure you want to submit your test? You cannot change your answers afterwards."
    );

    if (!confirmed) return;

    try {
      setSubmitting(true);
      setError("");

      await flushPendingAnswers();

      submittedRef.current = false;
      await submitTest(false);
    } catch (err) {
      setSubmitting(false);
      setError(err.message);
    }
  };

  // Fetch test questions
  useEffect(() => {
    if (!ready) return;

    if (!token) {
      router.replace(
        `/login?next=${encodeURIComponent(
          `/my-test-series/attempt/${attemptId}`
        )}`
      );
      return;
    }

    const fetchQuestions = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          apiUrl(`/api/test-series/attempt/${attemptId}/questions`),
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          if (response.status === 409) {
            if (data.message?.includes("expired")) {
              await submitTest(true);
              return;
            }

            throw new Error(
              "This test attempt is no longer active."
            );
          }

          throw new Error(data.message || "Unable to load questions.");
        }

        setTestSeries(data.test_series);
        setQuestions(data.questions || []);
        setRemainingSeconds(data.attempt.remaining_seconds);

        const savedAnswers = {};

        // Load answers already saved in this attempt.
        // This also supports refreshing an active test.
        const existingAnswersResponse = await fetch(
          apiUrl(`/api/test-series/attempt/${attemptId}/saved-answers`),
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (existingAnswersResponse.ok) {
          const existingData = await existingAnswersResponse.json();

          (existingData.answers || []).forEach((answer) => {
            savedAnswers[answer.question_id] = answer.selected_answer;
          });
        }

        answersRef.current = savedAnswers;
        setAnswers(savedAnswers);
      } catch (err) {
        console.error("Fetch Questions Error:", err);
        setError(err.message || "Unable to load test.");
      } finally {
        setLoading(false);
      }
    };

    fetchQuestions();
  }, [ready, token, attemptId, router, submitTest]);

  // Countdown timer
  useEffect(() => {
    if (loading || !testSeries || remainingSeconds <= 0 || submitting) {
      return;
    }

    timerRef.current = setInterval(() => {
      setRemainingSeconds((previous) => {
        if (previous <= 1) {
          clearInterval(timerRef.current);
          return 0;
        }

        return previous - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [loading, testSeries, submitting]);

  // Submit when timer reaches zero
  useEffect(() => {
    if (!loading && testSeries && remainingSeconds === 0 && !submitting) {
      submitTest(true);
    }
  }, [remainingSeconds, loading, testSeries, submitting, submitTest]);

  const question = questions[currentQuestion];

  const answeredCount = Object.keys(answers).length;
  const unansweredCount = questions.length - answeredCount;
  const progressPercent = questions.length
    ? (answeredCount / questions.length) * 100
    : 0;

  return (
    <>
      <DashboardNavbar />

      <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-violet-50/60 px-5 py-8 text-slate-900 md:px-8 md:py-12">
        <div className="mx-auto max-w-7xl">
          {(!ready || loading) && (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
              <div className="flex min-h-[320px] flex-col items-center justify-center">
                <LoaderCircle
                  size={40}
                  className="animate-spin text-violet-700"
                />
                <p className="mt-4 text-sm font-medium text-slate-500">
                  Preparing your test...
                </p>
              </div>
            </div>
          )}

          {ready && !loading && error && !testSeries && (
            <div className="rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm sm:p-12">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50">
                <AlertCircle size={36} className="text-rose-600" />
              </div>

              <h2 className="mt-4 text-xl font-bold text-slate-900">
                Unable to load this test
              </h2>

              <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">
                {error}
              </p>

              <button
                onClick={() => router.push("/my-test-series")}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-violet-800"
              >
                <ArrowLeft size={17} />
                Back to test series
              </button>
            </div>
          )}

          {ready && !loading && testSeries && (
            <>
              <section className="relative mb-6 overflow-hidden rounded-[2rem] bg-gradient-to-br from-violet-950 via-indigo-900 to-blue-900 p-6 text-white shadow-xl shadow-indigo-950/10 sm:p-8 md:p-9">
                <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border-[40px] border-white/[0.06]" />
                <div className="pointer-events-none absolute -bottom-36 left-1/3 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl" />

                <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
                  <div className="max-w-3xl">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-violet-100">
                      <Sparkles size={15} />
                      Test in progress
                    </div>
                    <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl">
                      {testSeries.title}
                    </h1>
                    <p className="mt-3 text-sm text-indigo-100">
                      {testSeries.total_questions} questions
                      <span className="mx-2 text-indigo-300">•</span>
                      {testSeries.total_marks} total marks
                    </p>
                  </div>

                  <div
                    className={`flex min-w-[210px] items-center gap-4 rounded-2xl border p-4 sm:p-5 ${
                      remainingSeconds <= 300
                        ? "border-rose-200/30 bg-rose-400/15 text-rose-100"
                        : "border-white/15 bg-white/10 text-white"
                    }`}
                    role="timer"
                    aria-label={`Time remaining: ${formatTime(remainingSeconds)}`}
                  >
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                        remainingSeconds <= 300
                          ? "bg-rose-300/20"
                          : "bg-white/10"
                      }`}
                    >
                      <Clock3 size={23} />
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-indigo-100">
                        Time remaining
                      </p>
                      <p className="mt-1 text-3xl font-extrabold tabular-nums tracking-tight">
                        {formatTime(remainingSeconds)}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              <section className="mb-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Your progress
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {answeredCount} of {questions.length} questions answered
                    </p>
                  </div>
                  <span className="rounded-full bg-violet-50 px-3.5 py-2 text-sm font-bold text-violet-800">
                    {Math.round(progressPercent)}%
                  </span>
                </div>

                <div
                  className="h-2.5 overflow-hidden rounded-full bg-slate-100"
                  role="progressbar"
                  aria-label="Test completion"
                  aria-valuemin={0}
                  aria-valuemax={questions.length}
                  aria-valuenow={answeredCount}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-600 to-indigo-500 transition-all"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </section>

              {error && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
                >
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  {error}
                </div>
              )}

              <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
                <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                  {question ? (
                    <>
                      <div className="border-b border-slate-100 bg-slate-50/70 p-5 sm:p-7">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3.5 py-2 text-xs font-bold text-violet-800">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-700 text-[10px] text-white">
                              {currentQuestion + 1}
                            </span>
                            Question {currentQuestion + 1} of {questions.length}
                          </span>
                          <span className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600">
                            {question.marks} marks
                          </span>
                        </div>

                        <h2 className="mt-6 text-lg font-bold leading-8 text-slate-900 sm:text-xl">
                          {question.question_text}
                        </h2>
                      </div>

                      <div className="space-y-3 p-5 sm:p-7">
                        {question.options?.map((option, index) => {
                          const selected = answers[question.id] === option;

                          return (
                            <button
                              key={index}
                              type="button"
                              disabled={saving || submitting}
                              aria-pressed={selected}
                              onClick={() =>
                                selectAnswer(question.id, option)
                              }
                              className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition sm:p-5 ${
                                selected
                                  ? "border-violet-400 bg-violet-50 text-violet-900 shadow-sm ring-2 ring-violet-100"
                                  : "border-slate-200 bg-white text-slate-700 hover:border-violet-200 hover:bg-violet-50/40"
                              } disabled:cursor-not-allowed disabled:opacity-70`}
                            >
                              <span
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                                  selected
                                    ? "bg-violet-700 text-white"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {String.fromCharCode(65 + index)}
                              </span>
                              <span className="flex-1 text-sm font-medium leading-6">
                                {option}
                              </span>
                              {selected && (
                                <CheckCircle2
                                  size={19}
                                  className="shrink-0 text-violet-700"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                        <button
                          type="button"
                          disabled={currentQuestion === 0 || submitting}
                          onClick={() =>
                            setCurrentQuestion((previous) => previous - 1)
                          }
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ArrowLeft size={16} />
                          Previous
                        </button>

                        {currentQuestion < questions.length - 1 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setCurrentQuestion((previous) => previous + 1)
                            }
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-violet-800"
                          >
                            Next Question
                            <ArrowRight size={16} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={submitting || saving}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Send size={17} />
                            Submit Test
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="p-8 text-center text-sm text-slate-500">
                      No questions available.
                    </div>
                  )}
                </section>

                <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-24">
                  <div className="mb-5 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-slate-900">
                        Question navigator
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Jump to any question
                      </p>
                    </div>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-600">
                      {questions.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {questions.map((item, index) => {
                      const answered = answers[item.id] !== undefined;
                      const active = currentQuestion === index;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-label={`Go to question ${index + 1}${
                            answered ? ", answered" : ", unanswered"
                          }`}
                          aria-current={active ? "step" : undefined}
                          onClick={() => setCurrentQuestion(index)}
                          className={`flex h-10 items-center justify-center rounded-xl text-xs font-bold transition ${
                            active
                              ? "bg-violet-700 text-white ring-2 ring-violet-200"
                              : answered
                              ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                        >
                          {index + 1}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-5">
                    <div className="rounded-xl bg-emerald-50 p-3">
                      <p className="text-xs text-emerald-700">Answered</p>
                      <p className="mt-1 text-lg font-bold text-emerald-800">
                        {answeredCount}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Unanswered</p>
                      <p className="mt-1 text-lg font-bold text-slate-700">
                        {unansweredCount}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`mt-4 rounded-2xl p-4 ${
                      saving
                        ? "bg-amber-50"
                        : saveMessage.includes("failed")
                        ? "bg-rose-50"
                        : "bg-violet-50"
                    }`}
                    aria-live="polite"
                  >
                    <p className="text-xs font-semibold text-slate-500">
                      Answer save status
                    </p>
                    <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
                      {saving && (
                        <LoaderCircle
                          size={15}
                          className="animate-spin text-amber-600"
                        />
                      )}
                      {saving
                        ? "Saving your answer..."
                        : saveMessage || "Answers save automatically as you select them."}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={submitting || saving}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send size={16} />
                    {submitting ? "Submitting..." : "Submit Test"}
                  </button>
                </aside>
              </div>

              {submitting && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-5 backdrop-blur-sm">
                  <div className="w-full max-w-sm rounded-3xl border border-white/50 bg-white p-8 text-center shadow-2xl">
                    <LoaderCircle
                      size={38}
                      className="mx-auto animate-spin text-violet-700"
                    />

                    <h3 className="mt-4 text-lg font-bold">
                      Submitting your test
                    </h3>

                    <p className="mt-2 text-sm text-slate-500">
                      Please wait while we calculate your result.
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
