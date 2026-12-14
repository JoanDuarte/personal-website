"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ErrorBoundary } from "@/components/error-boundary";
import { OrbSkeleton } from "@/components/orb-skeleton";
import type { OrbStatus } from "@/components/voice-orb";

// React.lazy rather than next/dynamic: next/dynamic injects script tags into SSR HTML before render.
const GridBackground = lazy(() =>
  import("@/components/grid-background").then((m) => ({ default: m.GridBackground }))
);

const VoiceOrb = lazy(() =>
  import("@/components/voice-orb").then((m) => ({ default: m.VoiceOrb }))
);

const labels: Record<OrbStatus, string> = {
  idle: "Talk to me",
  connecting: "Requesting microphone…",
  listening: "Listening",
  talking: "Joan is talking",
  error: "Voice unavailable",
};

export function VoiceStage() {
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<OrbStatus>("idle");
  const [detail, setDetail] = useState<string | null>(null);
  const activityRef = useRef(0);
  const open = status === "listening" || status === "talking";

  useEffect(() => {
    let cancelled = false;
    void Promise.allSettled(document.getAnimations().map((a) => a.finished)).then(() => {
      const start = () => !cancelled && setReady(true);
      // Safari has no requestIdleCallback.
      if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 2000 });
      else setTimeout(start, 200);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      {ready ? (
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <GridBackground activityRef={activityRef} />
          </Suspense>
        </ErrorBoundary>
      ) : null}

      <div className="reveal mb-6 flex flex-col items-center gap-2.5 text-center">
        <ErrorBoundary fallback={<OrbSkeleton />}>
          {ready ? (
            <Suspense fallback={<OrbSkeleton />}>
              <VoiceOrb
                activityRef={activityRef}
                onStatusChange={(s, d) => {
                  setStatus(s);
                  setDetail(d ?? null);
                }}
              />
            </Suspense>
          ) : (
            <OrbSkeleton />
          )}
        </ErrorBoundary>
        <p className={open ? "text-primary" : "text-text-tertiary"} aria-live="polite">
          {labels[status]}
        </p>
        {status === "error" && detail ? (
          <p className="max-w-full truncate text-[13px] text-text-tertiary">{detail}</p>
        ) : null}
      </div>
    </>
  );
}
