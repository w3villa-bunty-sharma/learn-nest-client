"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, MailCheck } from "lucide-react";
import AuthNavbar from "@/components/AuthNavbar";
import { apiUrl } from "@/lib/api";

export default function ForgotPassword() {
  return (
    <>
      <AuthNavbar />
      <Suspense
        fallback={
          <main className="flex min-h-screen items-center justify-center bg-[#f8f7ff]">
            <p className="text-gray-500">Loading...</p>
          </main>
        }
      >
        <ForgotPasswordContent />
      </Suspense>
    </>
  );
}

function ForgotPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resetLinkSent = searchParams.get("sent") === "true";
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const url = apiUrl("/api/auth/forgot-password");

      console.log("Request URL:", url);

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const responseText = await response.text();

      console.log("Status:", response.status);
      console.log("Response URL:", response.url);
      console.log("Response:", responseText);

      const data = JSON.parse(responseText);

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
      }

      router.push("/forgot-password?sent=true");
      setEmail("");
    } catch (err) {
      setError(err.message || "Unable to send reset link");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f8f7ff] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg sm:p-10">
        {resetLinkSent ? (
          <div className="text-center">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-indigo-50">
              <MailCheck size={42} className="text-green-600" />
            </div>

            <h1 className="mb-3 text-2xl font-bold text-gray-900">
              Check Your Email
            </h1>

            <p className="mb-7 text-sm leading-7 text-gray-500">
              If an account exists for this email address, a password reset
              link has been sent. Check your inbox to continue.
            </p>

            <a
              href="https://mail.google.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="mb-5 inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-7 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <Mail size={18} />
              Open Gmail Inbox
            </a>

            <div>
              <Link
                href="/login"
                className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Back to Login
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-8 text-center">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-2xl font-bold text-white">
                L
              </div>

              <h1 className="text-3xl font-bold text-gray-900">
                Forgot Password?
              </h1>

              <p className="mt-3 text-sm leading-6 text-gray-500">
                Enter your registered email address and we&apos;ll send you a
                link to reset your password.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Email Address
                </label>

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-indigo-600 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Sending..." : "Send Reset Link"}
              </button>

              {error && (
                <p className="mt-4 text-center text-sm text-red-600">{error}</p>
              )}
            </form>

            <div className="mt-6 text-center">
              <Link
                href="/login"
                className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
              >
                ← Back to Login
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
