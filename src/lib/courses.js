import { apiUrl } from "@/lib/api";

function unwrapCourseList(payload) {
  const courses = payload?.courses ?? payload?.data?.courses ?? payload?.data;
  return Array.isArray(courses) ? courses : [];
}

export async function getCourses({ signal } = {}) {
  const response = await fetch(apiUrl("/api/courses"), {
    cache: "no-store",
    signal,
  });
  const payload = await response.json();

  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.message || "Unable to load courses");
  }

  return unwrapCourseList(payload);
}

export async function getCourse(slug, { signal } = {}) {
  const response = await fetch(
    apiUrl(`/api/courses/${encodeURIComponent(slug)}`),
    { cache: "no-store", signal },
  );
  if (response.status === 404) return null;

  const payload = await response.json();
  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.message || "Unable to load course");
  }

  return payload?.course ?? payload?.data?.course ?? payload?.data ?? payload;
}

export function getCourseCategories(courses) {
  return ["All", ...new Set(courses.map((course) => course.category).filter(Boolean))];
}

export function coursePrice(course) {
  return course?.price_paise != null
    ? Number(course.price_paise) / 100
    : Number(course?.price || 0);
}
