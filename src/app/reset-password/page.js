import { Suspense } from "react";
import AuthNavbar from "@/components/AuthNavbar";
import ResetPasswordContent from "./ResetPasswordContent";

export default function ResetPasswordPage() {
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
        <ResetPasswordContent />
      </Suspense>
    </>
  );
}
