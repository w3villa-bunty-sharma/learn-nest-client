"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DashboardNavbar from "@/components/DashboardNavbar";
import Footer from "@/components/Footer";
import { apiUrl } from "@/lib/api";
import jsPDF from "jspdf";
import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  CheckCircle2,
  Mail,
  MapPin,
  Pencil,
  ShieldCheck,
  Sparkles,
  UserRound,
  Download,
} from "lucide-react";

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const downloadProfile = async () => {
    if (!profile) return;

    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    // Purple page header
    pdf.setFillColor(91, 33, 182);
    pdf.rect(0, 0, pageWidth, 68, "F");

    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.text("LEARNNEST  /  PROFILE", 20, 20);

    pdf.setFontSize(25);
    pdf.text("My Profile", 20, 38);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    pdf.text("Your personal information", 20, 48);

    // Blue photo column and profile panel
    pdf.setFillColor(239, 246, 255);
    pdf.roundedRect(14, 78, pageWidth - 28, 64, 5, 5, "F");

    pdf.setFillColor(37, 99, 235);
    pdf.roundedRect(14, 78, 58, 64, 5, 5, "F");
    pdf.rect(62, 78, 10, 64, "F");
  // Round profile photo
  const photoX = 25;
  const photoY = 91;
  const photoSize = 36;

  if (profile.profile_picture_url) {
    try {
      const response = await fetch(profile.profile_picture_url);

      if (!response.ok) {
        throw new Error("Could not fetch profile photo.");
      }

      const imageBlob = await response.blob();
      const imageData = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(imageBlob);
      });

      const imageType = imageBlob.type === "image/png" ? "PNG" : "JPEG";

      // Create a circularly cropped image before adding it to the PDF
      const roundImage = await new Promise((resolve, reject) => {
        const image = new Image();

        image.onload = () => {
          const canvas = document.createElement("canvas");
          const size = 300;
          canvas.width = size;
          canvas.height = size;

          const context = canvas.getContext("2d");
          if (!context) {
            reject(new Error("Could not prepare profile photo."));
            return;
          }

          context.beginPath();
          context.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
          context.closePath();
          context.clip();

          const cropSize = Math.min(image.width, image.height);
          const cropX = (image.width - cropSize) / 2;
          const cropY = (image.height - cropSize) / 2;

          context.drawImage(
            image,
            cropX,
            cropY,
            cropSize,
            cropSize,
            0,
            0,
            size,
            size
          );

          resolve(canvas.toDataURL("image/png"));
        };

        image.onerror = () => reject(new Error("Could not read profile photo."));
        image.src = URL.createObjectURL(imageBlob);
      });

      pdf.addImage(
        roundImage,
        "PNG",
        photoX,
        photoY,
        photoSize,
        photoSize
      );

      // A single circular border around the circular image
      pdf.setDrawColor(255, 255, 255);
      pdf.setLineWidth(1.5);
      pdf.circle(
        photoX + photoSize / 2,
        photoY + photoSize / 2,
        photoSize / 2,
        "S"
      );
    } catch (error) {
      console.error("Could not add profile photo to PDF:", error);

      pdf.setFillColor(255, 255, 255);
      pdf.circle(43, 109, 18, "F");
      pdf.setTextColor(37, 99, 235);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(16);
      pdf.text(initials, 43, 111, { align: "center" });
    }
  } else {
    // Initials if there is no profile photo
    pdf.setFillColor(255, 255, 255);
    pdf.circle(43, 109, 18, "F");
    pdf.setTextColor(37, 99, 235);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(16);
    pdf.text(initials, 43, 111, { align: "center" });
  }

    // Name and learner label
    pdf.setTextColor(30, 41, 59);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(18);

    const nameLines = pdf.splitTextToSize(
      profile.name || "LearnNest learner",
      pageWidth - 112
    );
    pdf.text(nameLines.slice(0, 2), 84, 105);

    pdf.setTextColor(71, 85, 105);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.text("LEARNNEST LEARNER", 84, 123);

    // Centered detail cards
    const cardX = 28;
    const cardWidth = pageWidth - 56;

    const addDetail = (label, value, y, cardHeight = 30) => {
      pdf.setFillColor(245, 243, 255);
      pdf.roundedRect(cardX, y, cardWidth, cardHeight, 4, 4, "F");

      pdf.setTextColor(124, 58, 237);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(9);
      pdf.text(label.toUpperCase(), cardX + 9, y + 10);

      pdf.setTextColor(30, 41, 59);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(11);

      const lines = pdf.splitTextToSize(
        value || "Not provided",
        cardWidth - 18
      );

      pdf.text(lines.slice(0, 2), cardX + 9, y + 21);
    };

    addDetail("Full name", profile.name, 158);
    addDetail("Email address", profile.email, 196);
    addDetail("Address", address, 234, 34);

    // Footer
    pdf.setDrawColor(226, 232, 240);
    pdf.setLineWidth(0.5);
    pdf.line(20, pageHeight - 20, pageWidth - 20, pageHeight - 20);

    pdf.setTextColor(100, 116, 139);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.text("LearnNest • Your learning journey", 20, pageHeight - 12);
    pdf.text(
      new Date().toLocaleDateString(),
      pageWidth - 20,
      pageHeight - 12,
      { align: "right" }
    );

    pdf.save("learnnest-profile.pdf");
  };

  useEffect(() => {
    const loadProfile = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setError("Please log in to view your profile.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(apiUrl("/api/profile"), {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load profile.");
        }

        setProfile(data.profile);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const initials =
    profile?.name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "U";

  const address = [
    profile?.address_line1,
    profile?.address_line2,
    profile?.city,
    profile?.state,
    profile?.postal_code,
    profile?.country,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <>
      <DashboardNavbar />
      <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-violet-50/60 text-slate-900">
        <section className="relative overflow-hidden bg-gradient-to-br from-violet-950 via-indigo-900 to-blue-900 text-white">
          <div className="pointer-events-none absolute -right-20 -top-32 h-96 w-96 rounded-full border-[48px] border-white/[0.06]" />
          <div className="pointer-events-none absolute -bottom-48 left-1/3 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />
          <div className="relative mx-auto max-w-7xl px-5 pb-16 pt-8 md:px-8 md:pb-20">
            <Link
              href="/my-learning"
              className="inline-flex items-center gap-2 text-sm font-medium text-violet-100 transition hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to My Learning
            </Link>

            <div className="mt-9 flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-violet-100 backdrop-blur">
                  <Sparkles size={15} />
                  Account settings
                </span>
                <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
                  Your profile
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-7 text-indigo-100 md:text-base">
                  Manage your personal information and keep your LearnNest
                  account up to date.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  href="/profile/edit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-800 shadow-lg transition hover:-translate-y-0.5 hover:bg-violet-50"
                >
                  <Pencil size={16} />
                  Edit profile
                </Link>
                <button
                  type="button"
                  onClick={downloadProfile}
                  disabled={!profile}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Download size={16} />
                  Download PDF
                </button>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-7xl px-5 pb-16 md:px-8 md:pb-20">
          {loading ? (
            <div className="grid gap-6 py-10 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="space-y-6">
                <div className="h-56 animate-pulse rounded-3xl bg-violet-100" />
                <div className="h-48 animate-pulse rounded-3xl bg-slate-100" />
                <div className="h-40 animate-pulse rounded-3xl bg-slate-100" />
              </div>
              <div className="space-y-6">
                <div className="h-48 animate-pulse rounded-3xl bg-slate-100" />
                <div className="h-56 animate-pulse rounded-3xl bg-slate-100" />
              </div>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="mx-auto my-12 max-w-2xl rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                <CircleAlert size={27} />
              </div>
              <h2 className="mt-4 text-xl font-bold text-slate-900">
                Couldn’t load your profile
              </h2>
              <p className="mt-2 text-sm text-slate-500">{error}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-800"
              >
                Try again <ArrowRight size={16} />
              </button>
            </div>
          ) : profile ? (
            <div className="space-y-6">
              <section className="relative -mt-7 overflow-hidden rounded-3xl border border-violet-100 bg-white shadow-[0_20px_60px_-32px_rgba(76,29,149,0.4)]">
                <div className="relative h-24 overflow-hidden bg-gradient-to-r from-violet-700 via-indigo-700 to-blue-700 sm:h-28">
                  <div className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full border-[38px] border-white/10" />
                  <div className="pointer-events-none absolute bottom-[-100px] left-1/3 h-56 w-56 rounded-full bg-sky-300/25 blur-2xl" />
                </div>

                <div className="relative flex flex-col gap-5 px-6 pb-6 sm:flex-row sm:items-end sm:justify-between sm:px-8">
                  <div className="-mt-12 flex items-end gap-4">
                    {profile.profile_picture_url ? (
                      <img
                        src={profile.profile_picture_url}
                        alt={profile.name || "Profile"}
                        className="h-24 w-24 rounded-3xl border-4 border-white bg-white object-cover shadow-lg ring-1 ring-slate-100"
                      />
                    ) : (
                      <div className="flex h-24 w-24 items-center justify-center rounded-3xl border-4 border-white bg-gradient-to-br from-violet-500 via-indigo-500 to-sky-500 text-2xl font-extrabold text-white shadow-lg ring-1 ring-slate-100">
                        {profile.name ? initials : <UserRound size={32} />}
                      </div>
                    )}
                    <div className="pb-1">
                      <h2 className="text-xl font-bold text-slate-950 sm:text-2xl">
                        {profile.name || "Your name"}
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        {profile.email || "Email not provided"}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700">
                    <CheckCircle2 size={15} />
                    Account active
                  </span>
                </div>
              </section>

              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                <div className="space-y-6">
                  <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="mb-6 flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                        <UserRound size={20} />
                      </div>
                      <div>
                        <h2 className="text-lg font-bold text-slate-900">
                          Personal information
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                          Your account details at a glance.
                        </p>
                      </div>
                    </div>

                    <dl className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl bg-slate-50 p-4">
                        <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">
                          Full name
                        </dt>
                        <dd className="mt-2 text-sm font-semibold text-slate-800">
                          {profile.name || "Not provided"}
                        </dd>
                      </div>
                      <div className="rounded-2xl bg-violet-50/70 p-4">
                        <dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-violet-600">
                          <Mail size={13} />
                          Email address
                        </dt>
                        <dd className="mt-2 break-all text-sm font-semibold text-slate-800">
                          {profile.email || "Not provided"}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="mb-6 flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                        <MapPin size={20} />
                      </div>
                      <div>
                        <h2 className="text-lg font-bold text-slate-900">
                          Address
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                          Your saved location details.
                        </p>
                      </div>
                    </div>

                    {address ? (
                      <p className="rounded-2xl bg-sky-50/80 p-4 text-sm leading-7 text-slate-700">
                        {address}
                      </p>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-sky-200 bg-sky-50/50 px-5 py-6">
                        <p className="text-sm font-semibold text-slate-700">
                          No address added yet
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          Add your address to complete your profile.
                        </p>
                        <Link
                          href="/profile/edit"
                          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-violet-700 hover:text-violet-900"
                        >
                          Add address <ArrowRight size={15} />
                        </Link>
                      </div>
                    )}
                  </section>
                </div>

                <aside className="space-y-6">
                  <section className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                        <ShieldCheck size={20} />
                      </div>
                      <div>
                        <h2 className="font-bold text-slate-900">
                          Account security
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                          Your sign-in details.
                        </p>
                      </div>
                    </div>
                    <div className="mt-5 rounded-2xl bg-emerald-50/70 p-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                        Sign-in email
                      </p>
                      <p className="mt-2 break-all text-sm font-medium text-slate-700">
                        {profile.email || "Not provided"}
                      </p>
                    </div>
                  </section>

                  <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="font-bold text-slate-900">
                      Connected accounts
                    </h2>
                    <p className="mt-1 text-sm leading-6 text-slate-500">
                      Social accounts linked to LearnNest.
                    </p>

                    <div className="mt-5 space-y-3">
                      {[
                        {
                          name: "Google",
                          connected: profile.google_connected,
                          letter: "G",
                          iconClass: "bg-white text-red-500",
                        },
                        {
                          name: "Facebook",
                          connected: profile.facebook_connected,
                          letter: "f",
                          iconClass: "bg-[#1877F2] text-white",
                        },
                      ].map((provider) => (
                        <div
                          key={provider.name}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-bold shadow-sm ${provider.iconClass}`}
                            >
                              {provider.letter}
                            </span>
                            <span className="truncate text-sm font-semibold text-slate-800">
                              {provider.name}
                            </span>
                          </div>
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              provider.connected
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {provider.connected ? "Connected" : "Not linked"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-800 via-indigo-800 to-blue-800 p-6 text-white shadow-lg shadow-indigo-100">
                    <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-fuchsia-300/20 blur-xl" />
                    <div className="relative">
                      <p className="text-sm font-bold">
                        Keep your profile current
                      </p>
                      <p className="mt-2 text-sm leading-6 text-indigo-100">
                        Update your details whenever your information changes.
                      </p>
                      <Link
                        href="/profile/edit"
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-800 transition hover:bg-violet-50"
                      >
                        Update details <Pencil size={14} />
                      </Link>
                    </div>
                  </section>
                </aside>
              </div>
            </div>
          ) : null}
        </div>
      </main>
      <Footer />
    </>
  );
}