"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const START_LOADING_EVENT = "learnnest:loading-start";
const FINISH_LOADING_EVENT = "learnnest:loading-finish";

export function startGlobalLoadingBar() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(START_LOADING_EVENT));
  }
}

export function finishGlobalLoadingBar() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(FINISH_LOADING_EVENT));
  }
}

export async function runWithGlobalLoadingBar(action) {
  startGlobalLoadingBar();
  try {
    return await action();
  } finally {
    finishGlobalLoadingBar();
  }
}

export default function LoadingBar() {
  const pathname = usePathname();
  const barColor =
    pathname === "/admin" || pathname.startsWith("/admin/")
      ? "bg-purple-400"
      : "bg-cyan-500";
  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const activeRef = useRef(false);
  const previousPathRef = useRef(pathname);
  const progressIntervalRef = useRef(null);
  const hideTimeoutRef = useRef(null);

  const startLoading = useCallback(() => {
    window.clearInterval(progressIntervalRef.current);
    window.clearTimeout(hideTimeoutRef.current);
    activeRef.current = true;
    setActive(true);
    setProgress(5);

    progressIntervalRef.current = window.setInterval(() => {
      setProgress((currentProgress) => Math.min(currentProgress + 2, 90));
    }, 150);
  }, []);

  const completeLoading = useCallback(() => {
    if (!activeRef.current) startLoading();

    window.clearInterval(progressIntervalRef.current);
    setProgress(100);
    window.clearTimeout(hideTimeoutRef.current);
    hideTimeoutRef.current = window.setTimeout(() => {
      activeRef.current = false;
      setActive(false);
      setProgress(0);
    }, 220);
  }, [startLoading]);

  useEffect(() => {
    const handleClick = (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target instanceof Element ? event.target : null;
      const link = target?.closest("a[href]");

      if (
        !link ||
        (link.target && link.target !== "_self") ||
        link.hasAttribute("download")
      ) {
        return;
      }

      const destination = new URL(link.href, window.location.href);
      if (
        destination.origin !== window.location.origin ||
        destination.pathname === pathname
      ) {
        return;
      }

      startLoading();
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [pathname, startLoading]);

  useEffect(() => {
    if (previousPathRef.current === pathname) return;

    previousPathRef.current = pathname;
    completeLoading();
  }, [pathname, completeLoading]);

  useEffect(() => {
    const handlePageLoad = () => completeLoading();

    const startTimeout = window.setTimeout(() => {
      startLoading();

      if (document.readyState === "complete") {
        hideTimeoutRef.current = window.setTimeout(completeLoading, 100);
      } else {
        window.addEventListener("load", handlePageLoad, { once: true });
      }
    }, 0);

    return () => {
      window.clearTimeout(startTimeout);
      window.removeEventListener("load", handlePageLoad);
      window.clearInterval(progressIntervalRef.current);
      window.clearTimeout(hideTimeoutRef.current);
    };
  }, [completeLoading, startLoading]);

  useEffect(() => {
    const handleStart = () => startLoading();
    const handleFinish = () => completeLoading();

    window.addEventListener(START_LOADING_EVENT, handleStart);
    window.addEventListener(FINISH_LOADING_EVENT, handleFinish);

    return () => {
      window.removeEventListener(START_LOADING_EVENT, handleStart);
      window.removeEventListener(FINISH_LOADING_EVENT, handleFinish);
    };
  }, [completeLoading, startLoading]);

  if (!active) return null;

  return (
    <>
      <div
        role="progressbar"
        aria-label="Loading page"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="fixed inset-x-0 top-0 z-[100] h-1 overflow-hidden bg-white"
      >
        <div
          className={`loading-bar-indicator h-full rounded-full ${barColor} ${
            progress === 100 ? "loading-bar-indicator--complete" : ""
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>
      <style>{`
        .loading-bar-indicator {
          transition: width 180ms linear;
        }

        .loading-bar-indicator--complete {
          transition: width 100ms linear;
        }

        @media (prefers-reduced-motion: reduce) {
          .loading-bar-indicator {
            transition: none;
          }
        }
      `}</style>
    </>
  );
}
