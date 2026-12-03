"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  ChevronDown,
  LogOut,
  Menu,
  UserRound,
  X,
} from "lucide-react";
import {
  exploreLinks,
  isNavigationActive,
} from "./siteNavigation";

export default function SiteHeader({
  user,
  variant,
  navLinks = exploreLinks,
  profilePicture,
  onLogout,
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [imageError, setImageError] = useState(false);
  const dropdownRef = useRef(null);
  const isLearnerNav = variant === "dashboard";
  const displayName = user?.name || "Learner";
  const image = profilePicture || user?.profile_picture_url || "";

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const renderLinks = (mobile = false) =>
    navLinks.map(({ label, href, icon: Icon }) => {
      const active = isNavigationActive(pathname, href);

      return (
        <Link
          key={href}
          href={href}
          onClick={() => mobile && setMenuOpen(false)}
          aria-current={active ? "page" : undefined}
          className={`inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
            active
              ? "bg-white/15 text-white"
              : "text-violet-100 hover:bg-white/10 hover:text-white"
          } ${mobile ? "w-full" : ""}`}
        >
          <Icon size={16} />
          {label}
        </Link>
      );
    });

  return (
    <header className="sticky top-0 z-30 border-b border-violet-600 bg-gradient-to-r from-violet-700 via-violet-600 to-purple-700 text-white shadow-md shadow-violet-950/15">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition hover:bg-white/20 lg:hidden"
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-lg font-extrabold text-violet-700 shadow-md shadow-violet-950/20">
              L
            </span>
            <span>
              <span className="block text-lg font-extrabold tracking-tight text-white">
                LearnNest<span className="text-violet-200">.</span>
              </span>
              <span className="hidden text-[9px] font-medium tracking-[0.12em] text-violet-200 sm:block">
                LEARN TODAY. GROW TOMORROW.
              </span>
            </span>
          </Link>
        </div>

        <nav
          aria-label={isLearnerNav ? "Learner navigation" : "Main navigation"}
          className="hidden items-center gap-1 lg:flex"
        >
          {renderLinks()}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {variant === "dashboard" ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                aria-expanded={dropdownOpen}
                onClick={() => setDropdownOpen((open) => !open)}
                className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition hover:bg-white/10 sm:gap-3 sm:pr-3"
              >
                {image && !imageError ? (
                  <img
                    src={image}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="h-9 w-9 rounded-full object-cover ring-2 ring-white/40"
                  />
                ) : (
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-sm font-bold text-white ring-2 ring-white/30">
                    {displayName.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden max-w-[140px] truncate text-sm font-semibold text-white sm:inline">
                  {displayName}
                </span>
                <ChevronDown
                  size={15}
                  className={`hidden text-violet-200 transition sm:block ${
                    dropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-slate-100 bg-white shadow-xl">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {displayName}
                    </p>
                    {user?.email && (
                      <p className="truncate text-xs text-slate-500">
                        {user.email}
                      </p>
                    )}
                  </div>
                  <Link
                    href="/profile"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700"
                  >
                    <UserRound size={16} />
                    My Profile
                  </Link>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="flex w-full items-center gap-3 border-t border-slate-100 px-4 py-3 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    <LogOut size={16} />
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : variant === "auth" ? (
            <>
              <Link
                href="/contact"
                className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-violet-100 transition hover:bg-white/10 hover:text-white sm:inline-flex"
              >
                Need help?
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 text-sm font-semibold text-violet-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-violet-50 hover:shadow-md sm:px-4"
              >
                <span className="hidden sm:inline">Back to website</span>
                <ArrowUpRight size={16} />
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-violet-100 transition hover:bg-white/10 hover:text-white sm:inline-flex"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="hidden items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-violet-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-violet-50 hover:shadow-md sm:inline-flex"
              >
                Get started <ArrowUpRight size={16} />
              </Link>
            </>
          )}
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-white/10 bg-gradient-to-b from-violet-900 to-indigo-900 px-5 py-4 shadow-lg lg:hidden">
          <nav
            aria-label={isLearnerNav ? "Learner navigation" : "Main navigation"}
            className="flex flex-col gap-1"
          >
            {renderLinks(true)}
          </nav>

          {variant === "dashboard" ? (
            <div className="mt-3 border-t border-white/15 pt-3">
              <Link
                href="/profile"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-violet-100 hover:bg-white/10 hover:text-white"
              >
                <UserRound size={16} />
                My Profile
              </Link>
              <button
                type="button"
                onClick={onLogout}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
              >
                <LogOut size={16} />
                Log out
              </button>
            </div>
          ) : variant === "auth" ? (
            <div className="mt-3 border-t border-white/15 pt-3">
              <Link
                href="/contact"
                onClick={() => setMenuOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-violet-100 hover:bg-white/10"
              >
                Need help? Contact us
              </Link>
              <Link
                href="/"
                onClick={() => setMenuOpen(false)}
                className="mt-2 block rounded-xl bg-white px-4 py-3 text-center text-sm font-semibold text-violet-700"
              >
                Back to website
              </Link>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/15 pt-3">
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl border border-white/20 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-white/10"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl bg-white px-4 py-3 text-center text-sm font-semibold text-violet-700"
              >
                Get started
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
