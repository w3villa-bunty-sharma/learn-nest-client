import { Suspense } from "react";
import "./globals.css";
import "maplibre-gl/dist/maplibre-gl.css";
import LoadingBar from "@/components/LoadingBar";

export const metadata = {
  title: "LearnNest | Learn Today. Grow Tomorrow.",
  description: "Your platform for learning and growing.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Suspense fallback={null}>
          <LoadingBar />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
