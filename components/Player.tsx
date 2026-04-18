"use client";

import { useEffect, useRef, useState } from "react";

import { MediaEngine } from "@/lib/MediaEngine";

const DEFAULT_CODEC = 'video/mp4; codecs="avc1.4d401f, mp4a.40.2"';

export function Player() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [mediaSourceStatus, setMediaSourceStatus] = useState<"open" | "closed">(
    "closed",
  );

  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    const engine = new MediaEngine(video, DEFAULT_CODEC);
    engine.initialize();

    const syncStatus = () => {
      const nextState = engine.getSnapshot().mediaSourceReadyState;
      setMediaSourceStatus(nextState === "open" ? "open" : "closed");
    };

    syncStatus();
    const interval = window.setInterval(syncStatus, 250);

    return () => {
      window.clearInterval(interval);
      engine.destroy();
      setMediaSourceStatus("closed");
    };
  }, []);

  return (
    <div className="relative overflow-hidden rounded-xl border border-zinc-800 bg-black">
      <video
        ref={videoRef}
        className="aspect-video w-full"
        controls
        playsInline
        preload="metadata"
      />
      <div className="absolute left-3 top-3 rounded-md bg-black/70 px-2 py-1 text-xs font-medium uppercase tracking-wide text-zinc-100">
        Status: {mediaSourceStatus}
      </div>
    </div>
  );
}
