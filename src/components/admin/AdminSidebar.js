"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  ChevronRight,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { adminNavLinks } from "@/components/admin/adminNavigation";

export default function AdminSidebar({ onLogout }) {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[270px] flex-col overflow-y-auto bg-[#111735] text-white lg:flex">
      <Link href="/admin/dashboard" className="flex items-center gap-3 px-7 py-7">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-500 text-xl font-extrabold shadow-lg shadow-violet-950/40">
          L
        </span>
        <span className="text-xl font-extrabold tracking-tight">
          LearnNest<span className="text-blue-400">.</span>
        </span>
      </Link>

      <div className="mx-5 mb-7 rounded-2xl border border-white/10 bg-white/[0.06] p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-400/15 text-violet-200">
            <ShieldCheck size={20} />
          </span>
          <span>
            <span className="block text-sm font-semibold">Admin space</span>
            <span className="mt-0.5 block text-xs text-slate-400">
              Platform management
            </span>
          </span>
        </div>
      </div>

      <p className="px-7 pb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
        Workspace
      </p>
      <nav aria-label="Admin workspace" className="space-y-1 px-4">
        {adminNavLinks.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);

          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                active
                  ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-indigo-950/30"
                  : "text-slate-400 hover:bg-white/[0.07] hover:text-white"
              }`}
            >
              <Icon size={18} />
              {label}
              {active && <ChevronRight size={16} className="ml-auto" />}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-white/10 p-4">
        <Link
          href="/"
          className="mb-3 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-white/[0.07] hover:text-white"
        >
          <ArrowUpRight size={17} />
          View public website
        </Link>
        <div className="mb-3 flex items-center gap-3 rounded-xl bg-white/[0.06] p-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-500 text-sm font-bold">
            A
          </span>
          <span>
            <span className="block text-sm font-semibold">Admin account</span>
            <span className="mt-0.5 block text-xs text-slate-400">
              Administrator
            </span>
          </span>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl border border-red-400/40 bg-red-600 px-3 py-3 text-sm font-semibold text-white shadow-sm shadow-red-950/25 transition hover:bg-red-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300"
        >
          <LogOut size={17} />
          Log out
        </button>
      </div>
    </aside>
  );
}
