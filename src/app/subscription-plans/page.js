
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Clock3,
  Crown,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import DashboardNavbar from "@/components/DashboardNavbar";
import Footer from "@/components/Footer";
import { apiUrl } from "@/lib/api";
import useStoredSession from "@/lib/useStoredSession";

const planStyles = {
  FREE: {
    icon: BookOpen,
    color: "border-slate-200",
    iconColor: "bg-slate-100 text-slate-700",
    buttonColor: "bg-slate-900 hover:bg-slate-800",
    accent: "bg-slate-400",
    badge: "bg-slate-100 text-slate-600",
  },
  SILVER: {
    icon: Sparkles,
    color: "border-blue-200",
    iconColor: "bg-blue-100 text-blue-700",
    buttonColor: "bg-blue-600 hover:bg-blue-700",
    accent: "bg-blue-500",
    badge: "bg-blue-50 text-blue-700",
  },
  GOLD: {
    icon: Crown,
    color: "border-amber-300",
    iconColor: "bg-amber-100 text-amber-700",
    buttonColor: "bg-amber-500 hover:bg-amber-600",
    accent: "bg-amber-400",
    badge: "bg-amber-100 text-amber-700",
  },
};

function getRemainingPlanTime(expiresAt, currentTime) {
  const expirationTime = Date.parse(expiresAt);

  if (!Number.isFinite(expirationTime)) {
    return { label: "Expiration time unavailable", expired: false };
  }

  if (currentTime === null) {
    return { label: "Calculating...", expired: false };
  }

  const remainingSeconds = Math.ceil((expirationTime - currentTime) / 1000);

  if (remainingSeconds <= 0) {
    return { label: "Expired", expired: true };
  }

  const days = Math.floor(remainingSeconds / 86400);
  const hours = Math.floor((remainingSeconds % 86400) / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const seconds = remainingSeconds % 60;

  if (days > 0) {
    return {
      label: `${days}d ${String(hours).padStart(2, "0")}h ${String(
        minutes
      ).padStart(2, "0")}m`,
      expired: false,
    };
  }

  if (hours > 0) {
    return {
      label: `${hours}h ${String(minutes).padStart(2, "0")}m ${String(
        seconds
      ).padStart(2, "0")}s`,
      expired: false,
    };
  }

  if (minutes > 0) {
    return { label: `${minutes}m ${seconds}s`, expired: false };
  }

  return { label: `${seconds}s`, expired: false };
}

function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error("Unable to load Razorpay Checkout."));
    document.body.appendChild(script);
  });
}

export default function SubscriptionPlansPage() {
  const router = useRouter();
  const { ready, token } = useStoredSession();

  const [plans, setPlans] = useState([]);
  const [currentSubscription, setCurrentSubscription] = useState(null);
  const [currentTime, setCurrentTime] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [processingPlanId, setProcessingPlanId] = useState(null);

  useEffect(() => {
    // Wait for the client-side storage snapshot before deciding whether the
    // learner needs to sign in. The server snapshot is intentionally empty.
    if (!ready) return;

    if (!token) {
      router.replace(
        `/login?next=${encodeURIComponent("/subscription-plans")}`
      );
      return;
    }

    const controller = new AbortController();

    const fetchPlans = async () => {
      try {
        setLoading(true);
        setError("");

        const headers = { Authorization: `Bearer ${token}` };
        const [plansResponse, subscriptionResponse] = await Promise.all([
          fetch(apiUrl("/api/subscription/plans"), {
            headers,
            signal: controller.signal,
          }),
          fetch(apiUrl("/api/subscription/my-subscription"), {
            headers,
            signal: controller.signal,
          }),
        ]);
        const [plansData, subscriptionData] = await Promise.all([
          plansResponse.json(),
          subscriptionResponse.json(),
        ]);

        if (!plansResponse.ok || plansData.success === false) {
          throw new Error(
            plansData.message || "Unable to load subscription plans"
          );
        }
        if (!subscriptionResponse.ok || subscriptionData.success === false) {
          throw new Error(
            subscriptionData.message || "Unable to load your subscription"
          );
        }

        setPlans(plansData.plans || []);
        setCurrentSubscription(subscriptionData.subscription || null);
        setCurrentTime(Date.now());
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof TypeError
            ? "Unable to connect to the server. Please check your connection and try again."
            : err.message || "Something went wrong."
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchPlans();

    return () => controller.abort();
  }, [ready, token, router]);

  useEffect(() => {
    const expiresAt = currentSubscription?.expires_at;

    if (currentSubscription?.status !== "active" || !expiresAt) {
      return;
    }

    const expirationTime = Date.parse(expiresAt);
    if (!Number.isFinite(expirationTime)) return;

    const timerId = window.setInterval(() => {
      const now = Date.now();
      setCurrentTime(now);

      if (now >= expirationTime) {
        window.clearInterval(timerId);
      }
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [currentSubscription?.expires_at, currentSubscription?.status]);

  async function handlePlanSelection(plan) {
    if (!token) {
      router.push(
        `/login?next=${encodeURIComponent("/subscription-plans")}`
      );
      return;
    }

    setProcessingPlanId(String(plan.id));
    setActionError("");

    try {
      await loadRazorpayScript();

      const orderResponse = await fetch(apiUrl("/api/subscription/orders"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ plan_id: plan.id }),
      });
      const orderResult = await orderResponse.json();

      if (!orderResponse.ok || orderResult.success === false) {
        throw new Error(
          orderResult.message ||
            `Unable to create the payment order (HTTP ${orderResponse.status}).`
        );
      }

      const order = orderResult.order;
      if (!order?.keyId || !order.id || !order.amount) {
        throw new Error(
          "The order response is missing the Razorpay key, order ID, or amount."
        );
      }

      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "LearnNest",
        description: plan.name,
        order_id: order.id,
        handler: async (paymentResponse) => {
          try {
            const verifyResponse = await fetch(
              apiUrl("/api/subscription/verify"),
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                  razorpay_order_id: paymentResponse.razorpay_order_id,
                  razorpay_payment_id: paymentResponse.razorpay_payment_id,
                  razorpay_signature: paymentResponse.razorpay_signature,
                }),
              }
            );
            const verifyResult = await verifyResponse.json();

            if (
              !verifyResponse.ok ||
              verifyResult.success === false ||
              verifyResult.subscriptionActive === false
            ) {
              throw new Error(
                verifyResult.message ||
                  `Payment verification failed (HTTP ${verifyResponse.status}).`
              );
            }

            router.replace("/my-test-series");
          } catch (verificationError) {
            console.error("Subscription payment verification error:", verificationError);
            setActionError(
              verificationError.message ||
                "Unable to verify the payment. Please contact support."
            );
            setProcessingPlanId(null);
          }
        },
        modal: {
          ondismiss: () => setProcessingPlanId(null),
        },
        theme: { color: "#2563eb" },
      });

      checkout.on("payment.failed", () => {
        setActionError("Payment failed. Please try again.");
        setProcessingPlanId(null);
      });
      checkout.open();
    } catch (requestError) {
      console.error("Subscription checkout error:", requestError);
      setActionError(
        requestError.message || "Unable to start checkout. Please try again."
      );
      setProcessingPlanId(null);
    }
  }

  const currentPlanName =
    currentSubscription?.plan_name ||
    plans.find(
      (plan) =>
        String(plan.id) === String(currentSubscription?.plan_id)
    )?.name ||
    currentSubscription?.plan_code;
  const currentPlanTimeRemaining =
    currentSubscription?.status === "active" &&
    currentSubscription.expires_at
      ? getRemainingPlanTime(
          currentSubscription.expires_at,
          currentTime
        )
      : null;
  const currentPlanExpired = Boolean(
    currentPlanTimeRemaining?.expired
  );

  return (
    <>
      <DashboardNavbar />

      <main className="min-h-screen bg-[#f7f8fc] px-5 py-12 text-slate-900 md:px-8">
        <div className="mx-auto max-w-7xl">

          {/* Page Heading */}
          <div className="mb-12 text-center">
            <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
              <Sparkles size={16} />
              Choose Your Learning Plan
            </span>

            <h1 className="mb-4 text-3xl font-bold tracking-tight md:text-5xl">
              Unlock Your Learning Potential
            </h1>

            <p className="mx-auto max-w-2xl text-sm leading-7 text-slate-500 md:text-base">
              Choose a plan that matches your learning goals and get access
              to its dedicated test series.
            </p>
          </div>

          {!loading && !error && currentSubscription && (
            <section className="mx-auto mb-8 flex max-w-4xl flex-col justify-between gap-4 rounded-2xl border border-violet-200 bg-violet-50/80 p-5 sm:flex-row sm:items-center sm:p-6">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                  <CheckCircle2 size={22} />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-700">
                    {currentPlanExpired
                      ? "Your previous plan"
                      : currentSubscription.status === "active"
                      ? "Your current plan"
                      : "Your pending plan"}
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">
                    {currentPlanName}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {currentPlanExpired
                      ? "This subscription has expired. Choose an available plan below to continue."
                      : currentSubscription.status === "active"
                      ? "This plan is active on your account. All available plans are shown below."
                      : "Complete your pending payment to activate this plan."}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                <div className="flex items-center gap-2 rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-violet-200">
                  <Clock3 size={16} className="text-violet-700" />
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Time remaining
                    </p>
                    <p className="text-sm font-bold text-slate-900">
                      {currentPlanExpired
                        ? "Expired"
                        : currentPlanTimeRemaining?.label ||
                          (currentSubscription.status === "active"
                            ? "No expiry"
                            : "Awaiting payment")}
                    </p>
                  </div>
                </div>
                <span className="w-fit rounded-full bg-white px-3.5 py-2 text-xs font-bold capitalize text-violet-800 ring-1 ring-violet-200">
                  {currentPlanExpired
                    ? "Expired"
                    : currentSubscription.status}
                </span>
              </div>
            </section>
          )}

          {actionError && (
            <div
              role="alert"
              className="mx-auto mb-8 max-w-2xl rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-center text-sm text-red-700"
            >
              {actionError}
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="flex min-h-[300px] items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <LoaderCircle
                  size={36}
                  className="animate-spin text-blue-600"
                />
                <p className="text-sm font-medium text-slate-500">
                  Loading subscription plans...
                </p>
              </div>
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
              <p className="font-semibold text-red-700">
                Unable to load plans
              </p>
              <p className="mt-2 text-sm text-red-600">{error}</p>

              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-5 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && plans.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <BookOpen
                size={40}
                className="mx-auto mb-4 text-slate-400"
              />
              <h2 className="text-xl font-bold text-slate-800">
                No Plans Available
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Subscription plans are currently unavailable.
              </p>
            </div>
          )}

          {/* Subscription Cards */}
          {!loading && !error && plans.length > 0 && (
            <div className="grid items-stretch gap-7 md:grid-cols-2 lg:grid-cols-3">
              {plans.map((plan) => {
                const style =
                  planStyles[plan.plan_code] || planStyles.FREE;

                const PlanIcon = style.icon;
                const isGold = plan.plan_code === "GOLD";
                const isFree = plan.plan_code === "FREE";
                const isCurrentPlan =
                  !currentPlanExpired &&
                  String(currentSubscription?.plan_id) === String(plan.id);
                const hasPaidSubscription =
                  !currentPlanExpired &&
                  currentSubscription?.plan_code !== "FREE" &&
                  ["active", "purchased"].includes(currentSubscription?.status);
                const isCurrentActive =
                  isCurrentPlan && currentSubscription?.status === "active";
                const isPlanInactive =
                  plan.is_active === false && !isCurrentActive;
                const isSwitchLocked =
                  hasPaidSubscription && !isCurrentPlan && !isFree;
                const isUnavailable = isPlanInactive || isSwitchLocked;
                const isProcessing =
                  processingPlanId === String(plan.id);
                const priceInRupees = Number(plan.price_paise) / 100;

                return (
                  <div
                    key={plan.id}
                    className={`relative flex flex-col overflow-hidden rounded-3xl border ${style.color} bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl ${
                      isCurrentPlan ? "ring-2 ring-violet-400 ring-offset-2" : ""
                    }`}
                  >
                    {/* Top Accent */}
                    <div className={`h-1.5 w-full ${style.accent}`} />

                    <div className="flex flex-1 flex-col p-7">

                      {/* Plan Header */}
                      <div className="mb-6 flex items-start justify-between gap-3">
                        <div
                          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${style.iconColor}`}
                        >
                          <PlanIcon size={25} />
                        </div>

                        <div className="flex flex-wrap justify-end gap-2">
                          {isCurrentPlan && (
                            <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800">
                              YOUR CURRENT PLAN
                            </span>
                          )}
                          {isGold && (
                            <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-700">
                              POPULAR
                            </span>
                          )}
                          {isFree && (
                            <span
                              className={`rounded-full px-3 py-1.5 text-xs font-bold ${style.badge}`}
                            >
                              GET STARTED
                            </span>
                          )}
                          {isPlanInactive && (
                            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
                              UNAVAILABLE
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Plan Name */}
                      <h2 className="text-2xl font-bold text-slate-900">
                        {plan.name}
                      </h2>

                      <p className="mt-2 min-h-[48px] text-sm leading-6 text-slate-500">
                        {plan.description ||
                          "Explore your learning journey with this plan."}
                      </p>

                      {/* Price */}
                      <div className="mt-6 flex items-baseline gap-1">
                        {isFree ? (
                          <span className="text-4xl font-extrabold tracking-tight text-slate-900">
                            FREE
                          </span>
                        ) : (
                          <>
                            <span className="text-xl font-semibold text-slate-500">
                              ₹
                            </span>

                            <span className="text-4xl font-extrabold tracking-tight text-slate-900">
                              {priceInRupees.toLocaleString("en-IN")}
                            </span>
                          </>
                        )}
                      </div>

                      {/* Duration - Only Paid Plans */}
                      {!isFree && (
                        <div className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-500">
                          <Clock3 size={17} />
                          <span>
                            {plan.duration_hours} Hours Access
                          </span>
                        </div>
                      )}

                      <div className="my-7 border-t border-slate-100" />

                      {/* Included Test Series */}
                      <div className="flex-1">
                        <h3 className="mb-4 text-sm font-bold text-slate-800">
                          Included Test Series
                        </h3>

                        {plan.test_series?.length > 0 ? (
                          <div className="space-y-4">
                            {plan.test_series.map((series) => (
                              <div
                                key={series.id}
                                className="flex items-start gap-3"
                              >
                                <CheckCircle2
                                  size={19}
                                  className="mt-0.5 shrink-0 text-green-500"
                                />

                                <div>
                                  <p className="text-sm font-semibold text-slate-800">
                                    {series.title}
                                  </p>

                                  <p className="mt-1 text-xs text-slate-500">
                                    {series.category}
                                  </p>

                                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
                                    <span className="flex items-center gap-1">
                                      <Clock3 size={13} />
                                      {series.duration_minutes} Minutes
                                    </span>

                                    <span>
                                      {series.total_marks} Marks
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-slate-400">
                            No test series assigned yet.
                          </p>
                        )}
                      </div>

                      {/* Button */}
                      <button
                        type="button"
                        disabled={
                          isProcessing ||
                          (isCurrentActive && !isFree) ||
                          isUnavailable ||
                          Boolean(processingPlanId)
                        }
                        onClick={() =>
                          isFree
                            ? router.push("/my-test-series")
                            : handlePlanSelection(plan)
                        }
                        className={`mt-8 w-full rounded-xl ${style.buttonColor} px-5 py-3.5 text-sm font-bold text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60`}
                      >
                        {isCurrentActive
                          ? "Your Current Plan"
                          : isPlanInactive
                            ? "Currently Unavailable"
                            : isSwitchLocked
                              ? "Current Plan Active"
                              : isProcessing
                                ? "Processing..."
                                : isCurrentPlan &&
                                    currentSubscription?.status === "purchased"
                                  ? "Continue Payment"
                                  : isFree
                                    ? "Start Learning"
                                    : "Get This Plan"}
                      </button>

                      {/* Footer Note */}
                      <p className="mt-4 text-center text-xs text-slate-400">
                        {isPlanInactive
                          ? "This plan is not currently available for new subscriptions."
                          : isSwitchLocked
                          ? "Your current plan must expire before changing plans."
                          : isFree
                            ? "Free access is available anytime."
                            : `${plan.duration_hours} Hours Subscription Access`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
