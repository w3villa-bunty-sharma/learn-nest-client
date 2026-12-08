
"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  Clock3,
  ExternalLink,
  Search,
  RefreshCw,
  Plus,
  X,
  Upload,
  Pencil,
  Trash2,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import { runWithGlobalLoadingBar } from "@/components/LoadingBar";
import { apiUrl } from "@/lib/api";

const initialFormData = {
  title: "",
  category: "",
  description: "",
  duration: "",
  level: "Beginner",
  price: "",
};

const courseFieldClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-100";

export default function AdminCourses() {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All categories");
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Add / Edit course states
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [creating, setCreating] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [formData, setFormData] = useState(initialFormData);

  // Course action states
  const [actionLoading, setActionLoading] = useState(null);
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");

  // Fetch all courses
  const fetchCourses = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");
      const user = JSON.parse(localStorage.getItem("user") || "null");

      if (!token || user?.role !== "admin") {
        router.replace("/login");
        return;
      }

      const response = await fetch(apiUrl("/api/admin/courses"), {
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
        throw new Error(data.message || "Unable to load courses");
      }

      setCourses(data.courses || []);
    } catch (err) {
      console.error("Fetch admin courses error:", err);
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  // Handle form inputs
  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Handle image selection
  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFormError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormError("Image size should not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    setFormError("");
    setSelectedImage(file);
  };

  // Upload course image to Cloudinary
  const uploadCourseImage = async (token) => {
    if (!selectedImage) {
      return editingCourse?.image || null;
    }

    const signatureResponse = await fetch(
      apiUrl("/api/admin/courses/image-signature"),
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const signatureData = await signatureResponse.json();

    if (!signatureResponse.ok || !signatureData.success) {
      throw new Error(
        signatureData.message || "Unable to prepare image upload"
      );
    }

    const uploadData = new FormData();

    uploadData.append("file", selectedImage);
    uploadData.append("api_key", signatureData.apiKey);
    uploadData.append("timestamp", String(signatureData.timestamp));
    uploadData.append("folder", signatureData.folder);
    uploadData.append("signature", signatureData.signature);

    const cloudinaryResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${signatureData.cloudName}/image/upload`,
      {
        method: "POST",
        body: uploadData,
      }
    );

    const cloudinaryData = await cloudinaryResponse.json();

    if (!cloudinaryResponse.ok) {
      throw new Error(
        cloudinaryData.error?.message || "Image upload failed"
      );
    }

    return cloudinaryData.secure_url;
  };

  // Create or Update Course
  const handleSubmitCourse = async (event) => {
    event.preventDefault();

    try {
      setCreating(true);
      setFormError("");
      setFormSuccess("");

      const token = localStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      // Upload image if a new image is selected
      const imageUrl = await uploadCourseImage(token);

      const isEditing = Boolean(editingCourse);

      const endpoint = isEditing
        ? `/api/admin/courses/${editingCourse.id}`
        : "/api/admin/courses";

      const response = await fetch(apiUrl(endpoint), {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          price: Number(formData.price),
          image: imageUrl,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            (isEditing ? "Unable to update course" : "Unable to create course")
        );
      }

      setFormSuccess(
        isEditing
          ? "Course updated successfully!"
          : "Course created successfully!"
      );

      setFormData(initialFormData);
      setSelectedImage(null);

      await fetchCourses();

      setTimeout(() => {
        setShowAddForm(false);
        setEditingCourse(null);
        setFormSuccess("");
      }, 1200);
    } catch (err) {
      console.error("Save course error:", err);
      setFormError(err.message || "Something went wrong");
    } finally {
      setCreating(false);
    }
  };

  // Open Edit Course Form
  const handleEditCourse = (course) => {
    setEditingCourse(course);

    setFormData({
      title: course.title || "",
      category: course.category || "",
      description: course.description || "",
      duration: course.duration || "",
      level: course.level || "Beginner",
      price: String(Number(course.price_paise || 0) / 100),
    });

    setSelectedImage(null);
    setFormError("");
    setFormSuccess("");
    setShowAddForm(true);
  };

  // Open Add Course Form
  const handleOpenAddForm = () => {
    setEditingCourse(null);
    setFormData(initialFormData);
    setSelectedImage(null);
    setFormError("");
    setFormSuccess("");
    setShowAddForm(true);
  };

  // Close Add / Edit Form
  const handleCloseForm = () => {
    if (creating) return;

    setShowAddForm(false);
    setEditingCourse(null);
    setFormData(initialFormData);
    setSelectedImage(null);
    setFormError("");
    setFormSuccess("");
  };

  // Deactivate Course
  const handleDeleteCourse = async (course) => {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate "${course.title}"?`
    );

    if (!confirmed) return;

    try {
      setActionLoading(course.id);
      setActionMessage("");
      setActionError("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        apiUrl(`/api/admin/courses/${course.id}`),
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to deactivate course");
      }

      setActionMessage(data.message || "Course deactivated successfully.");

      await fetchCourses();
    } catch (err) {
      console.error("Deactivate course error:", err);
      setActionError(err.message || "Something went wrong");
    } finally {
      setActionLoading(null);
    }
  };

  // Activate Course
  const handleActivateCourse = async (course) => {
    try {
      setActionLoading(course.id);
      setActionMessage("");
      setActionError("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        apiUrl(`/api/admin/courses/${course.id}/activate`),
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to activate course");
      }

      setActionMessage(data.message || "Course activated successfully.");

      await fetchCourses();
    } catch (err) {
      console.error("Activate course error:", err);
      setActionError(err.message || "Something went wrong");
    } finally {
      setActionLoading(null);
    }
  };

  // Get categories
  const categories = useMemo(
    () => [...new Set(courses.map((course) => course.category).filter(Boolean))],
    [courses]
  );

  // Search and filter courses
  const visibleCourses = useMemo(() => {
    const query = search.trim().toLowerCase();

    return courses.filter((course) => {
      const matchesCategory =
        category === "All categories" || course.category === category;

      const matchesSearch = [
        course.title,
        course.category,
        course.description,
      ].some((value) => (value || "").toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });
  }, [category, search, courses]);

  return (
    <div className="space-y-10 pb-8">
      {/* Header */}
      {!showAddForm && (
        <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#171b3e] via-violet-950 to-indigo-900 px-6 py-8 text-white sm:px-9 sm:py-10">
          <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full border-[36px] border-white/10" />

          <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-violet-100">
                <BookOpen size={14} />
                COURSE MANAGEMENT
              </span>

              <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                Courses
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base">
                Manage and review all courses in the LearnNest catalog.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleOpenAddForm}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
              >
                <Plus size={17} />
                Add New Course
              </button>

              <button
                onClick={() => runWithGlobalLoadingBar(fetchCourses)}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>

              <Link
                href="/courses"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                View public catalog <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Add / Edit Course Form */}
      {showAddForm && (
        <section className="mx-auto w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">
          <div className="flex items-start justify-between gap-5 border-b border-slate-100 bg-gradient-to-r from-violet-50 via-white to-indigo-50 px-6 py-6 sm:px-8">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                <BookOpen size={22} />
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
                  Course catalog
                </p>

                <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
                  {editingCourse ? "Edit course" : "Add a new course"}
                </h2>

                <p className="mt-1 text-sm leading-6 text-slate-500">
                  {editingCourse
                    ? "Update the course information and save your changes."
                    : "Add the course details learners will see in the catalog."}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCloseForm}
              disabled={creating}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-50"
              aria-label="Close form"
            >
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmitCourse} className="divide-y divide-slate-100">
            <div className="space-y-7 px-6 py-7 sm:px-8">
              {/* Basic Information */}
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Basic information
                </h3>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Give the course a clear title and category.
                </p>

                <div className="mt-5 grid gap-5 md:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">
                      Course title <span className="text-rose-500">*</span>
                    </span>

                    <input
                      type="text"
                      name="title"
                      value={formData.title}
                      onChange={handleFormChange}
                      placeholder="e.g. React for Beginners"
                      required
                      maxLength={255}
                      className={courseFieldClass}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">
                      Category <span className="text-rose-500">*</span>
                    </span>

                    <input
                      type="text"
                      name="category"
                      value={formData.category}
                      onChange={handleFormChange}
                      placeholder="e.g. Web Development"
                      required
                      maxLength={120}
                      className={courseFieldClass}
                    />
                  </label>
                </div>
              </div>

              {/* Course Details */}
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Course details
                </h3>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Set the expected duration, level, and learner price.
                </p>

                <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">
                      Duration <span className="text-rose-500">*</span>
                    </span>

                    <input
                      type="text"
                      name="duration"
                      value={formData.duration}
                      onChange={handleFormChange}
                      placeholder="e.g. 6 weeks"
                      required
                      maxLength={100}
                      className={courseFieldClass}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">
                      Level <span className="text-rose-500">*</span>
                    </span>

                    <select
                      name="level"
                      value={formData.level}
                      onChange={handleFormChange}
                      required
                      className={courseFieldClass}
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">
                      Price (INR) <span className="text-rose-500">*</span>
                    </span>

                    <span className="relative block">
                      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                        ₹
                      </span>

                      <input
                        type="number"
                        name="price"
                        value={formData.price}
                        onChange={handleFormChange}
                        placeholder="2999"
                        min="1"
                        step="1"
                        required
                        className={`${courseFieldClass} pl-9`}
                      />
                    </span>
                  </label>
                </div>
              </div>

              {/* Description */}
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">
                  Course description <span className="text-rose-500">*</span>
                </span>

                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleFormChange}
                  placeholder="Explain what learners will study and what they can expect from this course."
                  rows={5}
                  required
                  className={`${courseFieldClass} min-h-32 resize-y leading-6`}
                />

                <span className="mt-2 block text-xs text-slate-400">
                  Write a concise description that helps learners decide if this course is right for them.
                </span>
              </label>

              {/* Course Image */}
              <div>
                <div className="mb-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    Course image{" "}
                    <span className="font-medium text-slate-400">
                      (optional)
                    </span>
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Use a clear image to make the course stand out in the catalog.
                  </p>
                </div>

                {editingCourse?.image && !selectedImage && (
                  <div className="mb-4 flex items-center gap-4 rounded-xl border border-slate-200 p-3">
                    <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                      <Image
                        src={editingCourse.image}
                        alt={editingCourse.title}
                        fill
                        unoptimized
                        sizes="96px"
                        className="object-cover"
                      />
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Current course image
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Select a new image below if you want to replace it.
                      </p>
                    </div>
                  </div>
                )}

                <label className="group flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-5 py-7 text-center transition hover:border-violet-400 hover:bg-violet-50/60 focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-100">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm ring-1 ring-slate-200 transition group-hover:ring-violet-200">
                    <Upload size={20} />
                  </span>

                  <span className="mt-3 text-sm font-semibold text-slate-800">
                    {selectedImage
                      ? selectedImage.name
                      : "Choose a course image"}
                  </span>

                  <span className="mt-1 text-xs text-slate-500">
                    PNG, JPG, or WEBP · maximum 5 MB
                  </span>

                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImageChange}
                    className="sr-only"
                  />
                </label>

                {selectedImage && (
                  <button
                    type="button"
                    onClick={() => setSelectedImage(null)}
                    className="mt-3 text-sm font-semibold text-rose-600 transition hover:text-rose-700"
                  >
                    Remove selected image
                  </button>
                )}
              </div>

              {/* Messages */}
              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                >
                  {formError}
                </div>
              )}

              {formSuccess && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
                >
                  {formSuccess}
                </div>
              )}
            </div>

            {/* Form Actions */}
            <div className="flex flex-col-reverse gap-3 bg-slate-50/70 px-6 py-5 sm:flex-row sm:justify-end sm:px-8">
              <button
                type="button"
                onClick={handleCloseForm}
                disabled={creating}
                className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-violet-200 transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {creating && (
                  <RefreshCw size={16} className="animate-spin" />
                )}

                {creating
                  ? editingCourse
                    ? "Updating course…"
                    : "Creating course…"
                  : editingCourse
                    ? "Save changes"
                    : "Create course"}
              </button>
            </div>
          </form>
        </section>
      )}

      {!showAddForm && (
        <>
          {/* Statistics */}
          <section className="grid divide-y divide-slate-200 border-y border-slate-200 sm:grid-cols-2 sm:divide-y-0 sm:divide-x">
            <div className="py-4 sm:px-5 sm:py-5">
              <p className="text-sm font-medium text-slate-500">
                Total courses
              </p>

              <p className="mt-2 text-3xl font-bold text-slate-900">
                {courses.length}
              </p>
            </div>

            <div className="py-4 sm:px-5 sm:py-5">
              <p className="text-sm font-medium text-slate-500">
                Active courses
              </p>

              <p className="mt-2 text-3xl font-bold text-emerald-600">
                {courses.filter((course) => course.is_active).length}
              </p>
            </div>
          </section>

          {/* Action Messages */}
          {actionMessage && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
            >
              {actionMessage}
            </div>
          )}

          {actionError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {actionError}
            </div>
          )}

          {/* Search and Filters */}
          <section
            aria-label="Course catalog filters"
            className="border-y border-slate-200 py-5 sm:py-6"
          >
            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px_auto] md:items-end">
              <label>
                <span className="mb-2 block text-sm font-semibold text-slate-700">
                  Search courses
                </span>

                <span className="relative block">
                  <Search
                    size={18}
                    aria-hidden="true"
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search title, category, or description..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                  />
                </span>
              </label>

              <label>
                <span className="mb-2 block text-sm font-semibold text-slate-700">
                  Category
                </span>

                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
                >
                  <option>All categories</option>

                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <p className="text-sm text-slate-500 md:pb-3">
                <span className="font-semibold text-slate-900">
                  {visibleCourses.length}
                </span>{" "}
                of {courses.length} courses
              </p>
            </div>
          </section>

          {/* Courses List */}
          {loading ? (
            <div className="rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
              <RefreshCw
                size={28}
                className="mx-auto animate-spin text-violet-600"
              />

              <p className="mt-4 text-sm font-medium text-slate-500">
                Loading courses...
              </p>
            </div>
          ) : error ? (
            <div className="rounded-3xl border border-red-200 bg-red-50 px-6 py-10 text-center">
              <h2 className="text-lg font-bold text-red-800">
                Unable to load courses
              </h2>

              <p className="mt-2 text-sm text-red-700">{error}</p>

              <button
                onClick={() => runWithGlobalLoadingBar(fetchCourses)}
                className="mt-5 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                Try again
              </button>
            </div>
          ) : visibleCourses.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
                <Search size={22} />
              </span>

              <h2 className="mt-4 text-lg font-bold text-slate-900">
                No courses found
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Try a different search or category.
              </p>
            </div>
          ) : (
            <section
              aria-label="Courses"
              className="grid gap-5 xl:grid-cols-3"
            >
              {visibleCourses.map((course) => (
                <article
                  key={course.id}
                  className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-200 hover:border-violet-200 hover:shadow-lg hover:shadow-indigo-950/[0.06]"
                >
                  {/* Course Image */}
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-br from-[#171b3e] via-violet-900 to-blue-700">
                    {course.image && (
                      <Image
                        src={course.image}
                        alt={course.title}
                        fill
                        unoptimized
                        sizes="(max-width: 1280px) 100vw, 33vw"
                        className="object-cover transition duration-500 group-hover:scale-105"
                      />
                    )}

                    {!course.image && (
                      <div className="absolute inset-0 flex items-center justify-center text-white/70">
                        <BookOpen size={42} strokeWidth={1.25} />
                      </div>
                    )}

                    <span className="absolute bottom-4 left-4 max-w-[calc(100%-2rem)] truncate rounded-full border border-white/30 bg-slate-950/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
                      {course.category}
                    </span>

                    <span
                      className={`absolute right-4 top-4 rounded-full px-3 py-1.5 text-xs font-semibold shadow-sm ${
                        course.is_active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-white/95 text-slate-600"
                      }`}
                    >
                      {course.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  {/* Course Details */}
                  <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
                    <h2 className="text-lg font-bold leading-snug tracking-tight text-slate-900">
                      {course.title}
                    </h2>

                    <div className="mt-3">
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">About this course</p>
                      <p className="mt-1.5 whitespace-pre-line text-sm leading-5 text-slate-600">
                        {course.description || "No course description added yet."}
                      </p>
                    </div>

                    <dl className="mt-4 grid grid-cols-3 divide-x divide-slate-200 border-y border-slate-200 py-3">
                      <div className="min-w-0 pr-2">
                        <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Duration</dt>
                        <dd className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-800">
                          <Clock3 size={14} className="shrink-0 text-violet-600" />
                          <span className="break-words">{course.duration || "Not set"}</span>
                        </dd>
                      </div>
                      <div className="min-w-0 px-2">
                        <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Level</dt>
                        <dd className="mt-1 truncate text-xs font-semibold text-slate-800">{course.level || "Not set"}</dd>
                      </div>
                      <div className="min-w-0 pl-2">
                        <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Price</dt>
                        <dd className="mt-1 truncate text-xs font-semibold text-slate-800">
                          ₹{(Number(course.price_paise || 0) / 100).toLocaleString("en-IN")}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] text-slate-400">ID: {course.id}</p>

                      <div className="flex flex-wrap items-center gap-1">
                        {course.is_active && (
                          <Link
                            href={`/courses/${course.slug}`}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                          >
                            Preview <ExternalLink size={14} />
                          </Link>
                        )}

                        <button
                          type="button"
                          onClick={() => handleEditCourse(course)}
                          disabled={actionLoading === course.id}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-50 disabled:opacity-50"
                        >
                          <Pencil size={14} /> Edit
                        </button>

                        {course.is_active ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteCourse(course)}
                            disabled={actionLoading === course.id}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                          >
                            {actionLoading === course.id ? <RefreshCw size={14} className="animate-spin" /> : <Trash2 size={14} />}
                            Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleActivateCourse(course)}
                            disabled={actionLoading === course.id}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50"
                          >
                            {actionLoading === course.id ? <RefreshCw size={14} className="animate-spin" /> : <RotateCcw size={14} />}
                            Activate
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
