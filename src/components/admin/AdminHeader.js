"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronRight, LogOut } from "lucide-react";
import { adminNavLinks } from "@/components/admin/adminNavigation";

export default function AdminHeader({ onLogout }) {
  const pathname = usePathname();
  const currentPage = adminNavLinks.find(({ href }) => href === pathname);
  const pageTitle = currentPage?.label || "Admin";

  return (
    <header className="sticky top-0 z-30 border-b border-indigo-100/80 bg-white/95 shadow-sm backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-[1500px] items-center justify-between px-5 sm:px-8">
        <div className="flex items-center gap-3">
          <Link href="/admin/dashboard" className="flex items-center gap-2 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 font-bold text-white shadow-md shadow-blue-200">
              L
            </span>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              LearnNest<span className="text-blue-600">.</span>
            </span>
          </Link>
          <div className="hidden items-center gap-2 text-sm text-slate-400 sm:flex lg:ml-1">
            <span>Workspace</span>
            <ChevronRight size={15} />
            <span className="font-semibold text-slate-700">{pageTitle}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden items-center gap-2 rounded-full bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700 md:inline-flex">
            <span className="h-2 w-2 rounded-full bg-violet-500" />
            Admin workspace
          </span>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 sm:px-4"
          >
            <span className="hidden sm:inline">View website</span>
            <ArrowUpRight size={16} />
          </Link>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Log out"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-red-50 hover:text-red-600 lg:hidden"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>

      <nav
        aria-label="Admin workspace"
        className="flex gap-2 overflow-x-auto border-t border-slate-100 px-5 py-2 lg:hidden sm:px-8"
      >
        {adminNavLinks.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);

          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-violet-50 text-violet-700"
                  : "text-slate-500 hover:bg-slate-50 hover:text-violet-700"
              }`}
            >
              <Icon size={15} />
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
