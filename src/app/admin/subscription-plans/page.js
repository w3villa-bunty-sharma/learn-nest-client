
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Sparkles,
  Crown,
  RefreshCw,
  Pencil,
  CheckCircle2,
  XCircle,
  X,
  Save,
  Clock,
  IndianRupee,
  Layers,
  AlertCircle,
  Loader2,
  Users,
  UserCheck,
  Mail,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { runWithGlobalLoadingBar } from "@/components/LoadingBar";
import { apiUrl } from "@/lib/api";
import { getRemainingPlanTime } from "@/lib/subscriptionTime";

const PLAN_ORDER = ["FREE", "SILVER", "GOLD"];
const SUBSCRIBERS_PAGE_SIZE = 10;

function formatSubscriberDate(date) {
  if (!date) return "—";

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const PLAN_STYLES = {
  FREE: {
    icon: BookOpen,
    iconBg: "bg-slate-100",
    iconColor: "text-slate-700",
    border: "border-slate-200",
    badge: "bg-slate-100 text-slate-700",
    button: "bg-slate-900 hover:bg-slate-800",
  },
  SILVER: {
    icon: Sparkles,
    iconBg: "bg-blue-100",
    iconColor: "text-blue-700",
    border: "border-blue-200",
    badge: "bg-blue-100 text-blue-700",
    button: "bg-blue-600 hover:bg-blue-700",
  },
  GOLD: {
    icon: Crown,
    iconBg: "bg-amber-100",
    iconColor: "text-amber-700",
    border: "border-amber-200",
    badge: "bg-amber-100 text-amber-700",
    button: "bg-amber-600 hover:bg-amber-700",
  },
};

const FIXED_PLAN_DETAILS = {
  FREE: { price: 0, duration: "No expiry" },
  SILVER: { price: 2500, duration: "6 hours" },
  GOLD: { price: 5000, duration: "12 hours" },
};

export default function AdminSubscriptionPlans() {
  const router = useRouter();

  const [plans, setPlans] = useState([]);
  const [currentTime, setCurrentTime] = useState(null);
  const [testSeries, setTestSeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(null);
  const [subscriberSearch, setSubscriberSearch] = useState("");
  const [subscriberPlanFilter, setSubscriberPlanFilter] = useState("all");
  const [subscriberPage, setSubscriberPage] = useState(1);

  const [editingPlan, setEditingPlan] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    testSeriesIds: [],
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const sortedPlans = useMemo(() => {
    return [...plans].sort(
      (a, b) =>
        PLAN_ORDER.indexOf(a.plan_code) -
        PLAN_ORDER.indexOf(b.plan_code),
    );
  }, [plans]);

  const allSubscriptionMembers = useMemo(
    () =>
      plans
        .flatMap((plan) =>
          (Array.isArray(plan.subscribers) ? plan.subscribers : []).map(
            (subscriber) => ({
              ...subscriber,
              planId: plan.id,
              planName: plan.name,
              planCode: plan.plan_code,
            }),
          ),
        )
        .sort(
          (left, right) =>
            new Date(right.purchased_at).getTime() -
            new Date(left.purchased_at).getTime(),
        ),
    [plans],
  );

  const activeSubscriptionUserIds = useMemo(
    () =>
      new Set(
        allSubscriptionMembers
          .filter((subscriber) => {
            if (subscriber.is_current !== true) return false;
            if (!subscriber.expires_at || currentTime === null) return true;

            const expirationTime = Date.parse(subscriber.expires_at);
            return !Number.isFinite(expirationTime) || expirationTime > currentTime;
          })
          .map((subscriber) => String(subscriber.user_id)),
      ),
    [allSubscriptionMembers, currentTime],
  );

  const subscriptionMembers = useMemo(
    () =>
      allSubscriptionMembers.filter((subscriber) => {
        if (subscriber.planCode === "FREE" || currentTime === null) {
          return true;
        }

        const expirationTime = Date.parse(subscriber.expires_at);
        const isExpired =
          Number.isFinite(expirationTime) && expirationTime <= currentTime;

        return (
          !isExpired ||
          activeSubscriptionUserIds.has(String(subscriber.user_id))
        );
      }),
    [activeSubscriptionUserIds, allSubscriptionMembers, currentTime],
  );

  const filteredSubscriptionMembers = useMemo(() => {
    const query = subscriberSearch.trim().toLowerCase();

    return subscriptionMembers.filter((subscriber) => {
      const matchesPlan =
        subscriberPlanFilter === "all" ||
        String(subscriber.planId) === subscriberPlanFilter;
      const searchValues = [
        subscriber.name,
        subscriber.email,
        subscriber.planName,
        subscriber.planCode,
      ];
      const matchesSearch =
        !query ||
        searchValues.some((value) =>
          String(value || "").toLowerCase().includes(query),
        );

      return matchesPlan && matchesSearch;
    });
  }, [subscriptionMembers, subscriberPlanFilter, subscriberSearch]);

  const subscriberPageCount = Math.max(
    1,
    Math.ceil(filteredSubscriptionMembers.length / SUBSCRIBERS_PAGE_SIZE),
  );
  const currentSubscriberPage = Math.min(
    subscriberPage,
    subscriberPageCount,
  );
  const visibleSubscriptionMembers = filteredSubscriptionMembers.slice(
    (currentSubscriberPage - 1) * SUBSCRIBERS_PAGE_SIZE,
    currentSubscriberPage * SUBSCRIBERS_PAGE_SIZE,
  );

  const fetchPlans = useCallback(
    async (showLoader = true) => {
      if (showLoader) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      setError("");

      try {
        const token = localStorage.getItem("token");
        const user = JSON.parse(
          localStorage.getItem("user") || "null",
        );

        if (!token || user?.role !== "admin") {
          router.replace("/login");
          return;
        }

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [plansResponse, seriesResponse] = await Promise.all([
          fetch(apiUrl("/api/admin/subscription-plans"), {
            headers,
          }),
          fetch(apiUrl("/api/admin/test-series"), {
            headers,
          }),
        ]);

        if (
          plansResponse.status === 401 ||
          plansResponse.status === 403 ||
          seriesResponse.status === 401 ||
          seriesResponse.status === 403
        ) {
          router.replace("/login");
          return;
        }

        const plansData = await plansResponse.json();
        const seriesData = await seriesResponse.json();

        if (!plansResponse.ok || !plansData.success) {
          throw new Error(
            plansData.message || "Unable to load subscription plans",
          );
        }

        if (!seriesResponse.ok || !seriesData.success) {
          throw new Error(
            seriesData.message || "Unable to load test series",
          );
        }

        setPlans(plansData.plans || []);
        setTestSeries(seriesData.testSeries || []);
      } catch (err) {
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [router],
  );

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  useEffect(() => {
    const hasSubscriptionExpiries = plans.some((plan) =>
      Array.isArray(plan.subscribers) &&
      plan.subscribers.some((subscriber) => subscriber.expires_at),
    );

    if (!hasSubscriptionExpiries) return;

    const updateTime = () => setCurrentTime(Date.now());
    const initialUpdate = window.setTimeout(updateTime, 0);
    const intervalId = window.setInterval(updateTime, 1000);

    return () => {
      window.clearTimeout(initialUpdate);
      window.clearInterval(intervalId);
    };
  }, [plans]);

  const openEditForm = (plan) => {
    const assignedSeries = Array.isArray(plan.test_series)
      ? plan.test_series
      : [];

    const activeAssignedIds = assignedSeries
      .filter((series) => series.isActive === true)
      .map((series) => Number(series.id));

    setEditingPlan(plan);

    setFormData({
      name: plan.name || "",
      description: plan.description || "",
      testSeriesIds: activeAssignedIds,
    });

    setError("");
    setSuccess("");
  };

  const closeEditForm = () => {
    setEditingPlan(null);

    setFormData({
      name: "",
      description: "",
      testSeriesIds: [],
    });
  };

  const handleSeriesToggle = (seriesId) => {
    setFormData((current) => {
      const id = Number(seriesId);
      const alreadySelected = current.testSeriesIds.includes(id);

      return {
        ...current,
        testSeriesIds: alreadySelected
          ? current.testSeriesIds.filter((item) => item !== id)
          : [...current.testSeriesIds, id],
      };
    });
  };

  const handleSave = async (event) => {
    event.preventDefault();

    if (!editingPlan) return;

    if (!formData.name.trim()) {
      setError("Plan name is required");
      return;
    }

    if (formData.testSeriesIds.length === 0) {
      setError("Please select at least one active test series");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("token");

      const fixedDetails =
        FIXED_PLAN_DETAILS[editingPlan.plan_code];

      const response = await fetch(
        apiUrl(
          `/api/admin/subscription-plans/${editingPlan.id}`,
        ),
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: formData.name.trim(),
            description: formData.description.trim(),
            price: fixedDetails.price,
            testSeriesIds: formData.testSeriesIds,
          }),
        },
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        router.replace("/login");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update plan");
      }

      closeEditForm();
      await fetchPlans(false);

      setSuccess("Subscription plan updated successfully");
    } catch (err) {
      setError(err.message || "Unable to update plan");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (plan) => {
    if (plan.plan_code === "FREE") return;

    const nextStatus = !plan.is_active;

    const confirmed = window.confirm(
      nextStatus
        ? `Are you sure you want to activate ${plan.name}?`
        : `Are you sure you want to deactivate ${plan.name}?`,
    );

    if (!confirmed) return;

    setStatusUpdating(plan.id);
    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        apiUrl(
          `/api/admin/subscription-plans/${plan.id}/status`,
        ),
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            isActive: nextStatus,
          }),
        },
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        router.replace("/login");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to update plan status",
        );
      }

      await fetchPlans(false);
      setSuccess(data.message || "Plan status updated successfully");
    } catch (err) {
      setError(err.message || "Unable to update plan status");
    } finally {
      setStatusUpdating(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-gray-600">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span className="font-medium">
            Loading subscription plans...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-8">
      {/* Page Header */}
      <div className="overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#171b3e] via-violet-950 to-indigo-900 p-7 text-white shadow-xl sm:p-9">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-violet-200">
              <Layers size={17} />
              ADMINISTRATION
            </div>

            <h1 className="text-3xl font-bold sm:text-4xl">
              Subscription Plans
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100 sm:text-base">
              Manage Free, Silver and Gold plans, update their details
              and assign test series to each plan.
            </p>

            <div className="mt-5 flex flex-wrap gap-3 text-sm">
              <span className="rounded-full bg-white/10 px-4 py-2">
                {plans.length} Plans
              </span>

              <span className="rounded-full bg-white/10 px-4 py-2">
                {testSeries.length} Test Series
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => runWithGlobalLoadingBar(() => fetchPlans(false))}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60 md:self-center"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p>{error}</p>

          <button
            type="button"
            onClick={() => setError("")}
            className="ml-auto"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={19} />
          <p>{success}</p>

          <button
            type="button"
            onClick={() => setSuccess("")}
            className="ml-auto"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Plan Cards */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {sortedPlans.map((plan) => {
          const style =
            PLAN_STYLES[plan.plan_code] || PLAN_STYLES.FREE;

          const Icon = style.icon;

          const fixedDetails =
            FIXED_PLAN_DETAILS[plan.plan_code];

          const assignedSeries = Array.isArray(plan.test_series)
            ? plan.test_series
            : [];

          const totalPurchases =
            plan.plan_code === "FREE"
              ? 0
              : Number(plan.total_purchases || 0);

          const currentlyActive =
            plan.plan_code === "FREE"
              ? 0
              : Number(plan.currently_active || 0);

          return (
            <div
              key={plan.id}
              className={`flex flex-col rounded-3xl border ${style.border} bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl ${style.iconBg}`}
                >
                  <Icon size={27} className={style.iconColor} />
                </div>

                <span
                  className={`rounded-full px-3 py-1.5 text-xs font-bold ${style.badge}`}
                >
                  {plan.plan_code}
                </span>
              </div>

              <div className="mt-5">
                <h2 className="text-2xl font-bold text-gray-900">
                  {plan.name}
                </h2>

                <p className="mt-2 min-h-12 text-sm leading-6 text-gray-500">
                  {plan.description || "No description added yet."}
                </p>
              </div>

              {/* Price and Duration */}
              <div className="mt-5 rounded-2xl bg-gray-50 p-4">
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <IndianRupee size={16} />
                  Plan Price
                </div>

                <p className="mt-1 text-3xl font-bold text-gray-900">
                  ₹
                  {Number(
                    fixedDetails?.price || 0,
                  ).toLocaleString("en-IN")}
                </p>

                <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                  <Clock size={16} />
                  {fixedDetails?.duration || "Not available"}
                </div>
              </div>

              {/* Subscription User Statistics */}
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                  <div className="flex items-center gap-1.5 text-gray-500">
                    <Users size={15} />
                    <p className="text-xs font-medium">
                      Total Purchases
                    </p>
                  </div>

                  <p className="mt-2 text-2xl font-bold text-gray-900">
                    {totalPurchases.toLocaleString("en-IN")}
                  </p>
                </div>

                <div className="rounded-xl border border-green-100 bg-green-50 p-3">
                  <div className="flex items-center gap-1.5 text-green-700">
                    <UserCheck size={15} />
                    <p className="text-xs font-medium">
                      Currently Active
                    </p>
                  </div>

                  <p className="mt-2 text-2xl font-bold text-green-700">
                    {currentlyActive.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              {/* Assigned Test Series */}
              <div className="mt-5 flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-700">
                  Assigned Test Series
                </span>

                <span className="rounded-full bg-violet-50 px-3 py-1 text-sm font-bold text-violet-700">
                  {assignedSeries.length}
                </span>
              </div>

              <div className="mt-3 min-h-24 space-y-2">
                {assignedSeries.length > 0 ? (
                  assignedSeries.slice(0, 4).map((series) => (
                    <div
                      key={series.id}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="truncate text-gray-600">
                        {series.title}
                      </span>

                      {series.isActive ? (
                        <CheckCircle2
                          size={15}
                          className="shrink-0 text-green-600"
                        />
                      ) : (
                        <XCircle
                          size={15}
                          className="shrink-0 text-red-500"
                        />
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-400">
                    No test series assigned.
                  </p>
                )}

                {assignedSeries.length > 4 && (
                  <p className="text-xs font-medium text-violet-600">
                    +{assignedSeries.length - 4} more test series
                  </p>
                )}
              </div>

              {/* Plan Status */}
              <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-5">
                <div>
                  <p className="text-xs text-gray-500">
                    Plan Status
                  </p>

                  <span
                    className={`mt-1 inline-flex items-center gap-1.5 text-sm font-semibold ${
                      plan.is_active
                        ? "text-green-700"
                        : "text-red-600"
                    }`}
                  >
                    {plan.is_active ? (
                      <CheckCircle2 size={15} />
                    ) : (
                      <XCircle size={15} />
                    )}

                    {plan.is_active ? "Active" : "Inactive"}
                  </span>
                </div>

                {plan.plan_code === "FREE" && (
                  <span className="rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-700">
                    Default Plan
                  </span>
                )}
              </div>

              {/* Actions */}
              <div className="mt-5 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => openEditForm(plan)}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition ${style.button}`}
                >
                  <Pencil size={16} />
                  Edit Plan
                </button>

                {plan.plan_code !== "FREE" && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(plan)}
                    disabled={statusUpdating === plan.id}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                      plan.is_active
                        ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                        : "border-green-200 bg-green-50 text-green-700 hover:bg-green-100"
                    }`}
                  >
                    {statusUpdating === plan.id ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : plan.is_active ? (
                      <XCircle size={16} />
                    ) : (
                      <CheckCircle2 size={16} />
                    )}

                    {plan.is_active
                      ? "Deactivate Plan"
                      : "Activate Plan"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <section aria-labelledby="plan-subscribers-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
              Learner subscriptions
            </p>
            <h2
              id="plan-subscribers-heading"
              className="mt-1 text-2xl font-bold tracking-tight text-slate-900"
            >
              Students by plan
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Each row shows a student’s latest subscription for that plan.
            </p>
          </div>
          <span className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-600">
            {filteredSubscriptionMembers.length} students
          </span>
        </div>

        <div className="grid gap-4 border-y border-slate-200 py-5 sm:grid-cols-[minmax(0,1fr)_220px] sm:items-end">
          <label>
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Search students
            </span>
            <span className="relative block">
              <Users
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={subscriberSearch}
                onChange={(event) => {
                  setSubscriberSearch(event.target.value);
                  setSubscriberPage(1);
                }}
                placeholder="Search by name, email, or plan..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
              />
            </span>
          </label>

          <label>
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Plan
            </span>
            <select
              value={subscriberPlanFilter}
              onChange={(event) => {
                setSubscriberPlanFilter(event.target.value);
                setSubscriberPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
            >
              <option value="all">All plans</option>
              {sortedPlans.map((plan) => (
                <option key={plan.id} value={String(plan.id)}>
                  {plan.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {filteredSubscriptionMembers.length === 0 ? (
          <div className="border-y border-slate-200 py-12 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
              <Users size={22} />
            </span>
            <h3 className="mt-4 font-bold text-slate-900">
              {subscriptionMembers.length === 0
                ? "No students on a plan yet"
                : "No matching students"}
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              {subscriptionMembers.length === 0
                ? "Student subscriptions will appear here."
                : "Try changing the search term or selected plan."}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left">
                <thead className="bg-slate-50">
                  <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th scope="col" className="px-5 py-3.5">
                      Student
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      Plan
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      Subscription status
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      Time until expiry
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      Purchased
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleSubscriptionMembers.map((subscriber, index) => {
                    const timeRemaining = getRemainingPlanTime(
                      subscriber.expires_at,
                      currentTime,
                    );
                    const isCurrentlyActive =
                      subscriber.is_current === true && !timeRemaining.expired;
                    const expiryLabel =
                      subscriber.planCode === "FREE"
                        ? "No expiry"
                        : subscriber.status === "purchased" &&
                            !subscriber.expires_at
                          ? "Awaiting activation"
                          : timeRemaining.label;
                    const statusLabel = isCurrentlyActive
                      ? "Active"
                      : subscriber.status === "active"
                      ? "Expired"
                      : subscriber.status || "Unknown";
                    const statusClass = isCurrentlyActive
                      ? "bg-emerald-100 text-emerald-700"
                      : subscriber.status === "purchased"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-slate-100 text-slate-600";
                    const displayName =
                      subscriber.name?.trim() || "Unnamed learner";

                    return (
                      <tr
                        key={`${subscriber.planId}-${subscriber.user_id}-${index}`}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="whitespace-nowrap px-5 py-4">
                          <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-800">
                              {displayName.charAt(0).toUpperCase()}
                            </span>
                            <div>
                              <p className="text-sm font-semibold text-slate-800">
                                {displayName}
                              </p>
                              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                                <Mail size={12} />
                                {subscriber.email || "Email unavailable"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4">
                          <div className="flex flex-col items-start gap-1">
                            <span className="text-sm font-semibold text-slate-800">
                              {subscriber.planName}
                            </span>
                            <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                              {subscriber.planCode}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClass}`}
                          >
                            {statusLabel}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-sm font-medium text-slate-700">
                          {expiryLabel}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                          {formatSubscriberDate(subscriber.purchased_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                Showing{" "}
                {(currentSubscriberPage - 1) * SUBSCRIBERS_PAGE_SIZE + 1}–
                {Math.min(
                  currentSubscriberPage * SUBSCRIBERS_PAGE_SIZE,
                  filteredSubscriptionMembers.length,
                )}{" "}
                of {filteredSubscriptionMembers.length} students
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSubscriberPage((page) => Math.max(1, page - 1))
                  }
                  disabled={currentSubscriberPage <= 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={15} />
                  Previous
                </button>
                <span className="px-2 text-xs font-medium text-slate-500">
                  Page {currentSubscriberPage} of {subscriberPageCount}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSubscriberPage((page) =>
                      Math.min(subscriberPageCount, page + 1),
                    )
                  }
                  disabled={currentSubscriberPage >= subscriberPageCount}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Edit Plan Modal */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-6 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Edit {editingPlan.name}
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Update plan details and assigned test series.
                </p>
              </div>

              <button
                type="button"
                onClick={closeEditForm}
                className="rounded-xl p-2 text-gray-500 transition hover:bg-gray-100"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-6 p-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Plan Name
                </label>

                <input
                  type="text"
                  value={formData.name}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  placeholder="Enter plan name"
                  required
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Description
                </label>

                <textarea
                  value={formData.description}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  rows={3}
                  placeholder="Enter plan description"
                  className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              {/* Fixed Details */}
              <div className="rounded-2xl border border-violet-100 bg-violet-50/60 p-4">
                <h3 className="font-semibold text-gray-800">
                  Fixed Plan Details
                </h3>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white p-3">
                    <p className="text-xs text-gray-500">Price</p>
                    <p className="mt-1 font-bold text-gray-900">
                      ₹
                      {Number(
                        FIXED_PLAN_DETAILS[
                          editingPlan.plan_code
                        ]?.price || 0,
                      ).toLocaleString("en-IN")}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white p-3">
                    <p className="text-xs text-gray-500">Duration</p>
                    <p className="mt-1 font-bold text-gray-900">
                      {
                        FIXED_PLAN_DETAILS[
                          editingPlan.plan_code
                        ]?.duration
                      }
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-xs text-violet-700">
                  Price and duration are fixed and cannot be changed.
                </p>
              </div>

              {/* Test Series Selection */}
              <div>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      Assign Test Series
                    </h3>

                    <p className="mt-1 text-xs text-gray-500">
                      Select the active test series available in this plan.
                    </p>
                  </div>

                  <span className="shrink-0 rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-700">
                    {formData.testSeriesIds.length} Selected
                  </span>
                </div>

                <div className="max-h-72 space-y-2 overflow-y-auto rounded-2xl border border-gray-200 p-3">
                  {testSeries.filter(
                    (series) => series.is_active,
                  ).length === 0 ? (
                    <p className="p-4 text-center text-sm text-gray-500">
                      No active test series available.
                    </p>
                  ) : (
                    testSeries
                      .filter((series) => series.is_active)
                      .map((series) => {
                        const selected =
                          formData.testSeriesIds.includes(
                            Number(series.id),
                          );

                        return (
                          <label
                            key={series.id}
                            className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                              selected
                                ? "border-violet-300 bg-violet-50"
                                : "border-gray-100 hover:bg-gray-50"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={selected}
                              onChange={() =>
                                handleSeriesToggle(series.id)
                              }
                              className="h-4 w-4 accent-violet-600"
                            />

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-gray-800">
                                {series.title}
                              </p>

                              <p className="mt-1 text-xs text-gray-500">
                                {series.category || "General"}
                                {" · "}
                                {series.total_questions || 0} Questions
                              </p>
                            </div>

                            {selected && (
                              <CheckCircle2
                                size={18}
                                className="shrink-0 text-violet-600"
                              />
                            )}
                          </label>
                        );
                      })
                  )}
                </div>

                {Array.isArray(editingPlan.test_series) &&
                  editingPlan.test_series.some(
                    (series) => !series.isActive,
                  ) && (
                    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
                      <p className="text-xs font-semibold text-amber-800">
                        Some previously assigned test series are inactive.
                      </p>

                      <p className="mt-1 text-xs text-amber-700">
                        They are not selected. Save this plan to remove
                        those inactive assignments.
                      </p>
                    </div>
                  )}
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              {/* Form Actions */}
              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeEditForm}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                  ) : (
                    <Save size={17} />
                  )}

                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
