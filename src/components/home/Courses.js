"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getCourses } from "@/lib/courses";

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    getCourses({ signal: controller.signal })
      .then((items) => setCourses(items.slice(0, 3)))
      .catch((error) => {
        if (error.name !== "AbortError") console.error("Unable to load featured courses:", error);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  return (
    <section className="bg-white px-5 py-20 sm:px-8 lg:px-10 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex rounded-full bg-indigo-50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-indigo-600">Our Popular Courses</span>
          <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Explore Courses &amp;<span className="block bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text pb-1 text-transparent">Discover Your Potential</span>
          </h2>
          <p className="mt-5 text-sm leading-7 text-slate-500 sm:text-base">Build valuable skills with carefully selected learning topics designed to help you grow personally and professionally.</p>
        </div>

        {loading ? (
          <div className="mt-14 grid gap-7 md:grid-cols-2 lg:grid-cols-3" aria-label="Loading courses">
            {[0, 1, 2].map((item) => <div key={item} className="h-72 animate-pulse rounded-3xl bg-slate-100" />)}
          </div>
        ) : courses.length ? (
          <div className="mt-14 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <article key={course.id || course.slug} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm transition duration-300 hover:-translate-y-2 hover:border-indigo-100 hover:shadow-xl hover:shadow-indigo-100/60">
                {course.image && <img src={course.image} alt={course.title} className="h-48 w-full object-cover" />}
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <span className="w-fit rounded-full bg-indigo-50 px-3 py-1.5 text-[11px] font-bold text-indigo-600">{course.category}</span>
                  <h3 className="mt-5 text-xl font-extrabold leading-snug text-slate-900 transition group-hover:text-blue-600">{course.title}</h3>
                  <p className="mt-3 flex-1 text-sm leading-7 text-slate-500">{course.description}</p>
                  <div className="mt-6 flex justify-between gap-3 border-t border-slate-100 pt-5 text-xs">
                    <span><strong className="block text-slate-400">Level</strong><span className="mt-1 block font-bold text-slate-700">{course.level || "All levels"}</span></span>
                    <span><strong className="block text-slate-400">Duration</strong><span className="mt-1 block font-bold text-slate-700">{course.duration || "Self-paced"}</span></span>
                  </div>
                  <Link href={`/courses/${encodeURIComponent(course.slug)}`} className="mt-6 flex items-center justify-between rounded-xl bg-indigo-50 px-5 py-3.5 text-sm font-bold text-blue-700 transition hover:bg-gradient-to-r hover:from-blue-600 hover:to-purple-600 hover:text-white">Explore Course <span className="text-lg">→</span></Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-14 text-center text-sm text-slate-500">No courses are available yet.</p>
        )}

        <div className="mt-12 text-center"><Link href="/courses" className="inline-flex items-center gap-2 text-sm font-bold text-blue-600 transition hover:text-purple-600">View All Courses <span>→</span></Link></div>
      </div>
    </section>
  );
}
