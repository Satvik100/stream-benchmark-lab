"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { MediaEngine, type MediaEngineSnapshot } from "@/lib/MediaEngine";

interface UseMediaEngineOptions {
  mimeCodec: string;
  monitorIntervalMs?: number;
}

interface UseMediaEngineResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  snapshot: MediaEngineSnapshot;
  error: string | null;
  appendSegment: (segment: ArrayBuffer | Uint8Array) => void;
}

const EMPTY_SNAPSHOT: MediaEngineSnapshot = {
  mediaSourceReadyState: "uninitialized",
  hasSourceBuffer: false,
  isSourceBufferUpdating: false,
  queuedSegments: 0,
  bufferedRanges: [],
};

export function useMediaEngine({
  mimeCodec,
  monitorIntervalMs = 500,
}: UseMediaEngineOptions): UseMediaEngineResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const engineRef = useRef<MediaEngine | null>(null);
  const [snapshot, setSnapshot] = useState<MediaEngineSnapshot>(EMPTY_SNAPSHOT);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    try {
      const engine = new MediaEngine(video, mimeCodec);
      engine.initialize();
      engineRef.current = engine;
      setSnapshot(engine.getSnapshot());
    } catch (engineError) {
      const message =
        engineError instanceof Error
          ? engineError.message
          : "Failed to initialize media engine.";
      setError(message);
      return;
    }

    const interval = window.setInterval(() => {
      const activeEngine = engineRef.current;
      if (!activeEngine) {
        return;
      }
      setSnapshot(activeEngine.getSnapshot());
    }, monitorIntervalMs);

    return () => {
      window.clearInterval(interval);
      engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, [mimeCodec, monitorIntervalMs]);

  const appendSegment = useCallback((segment: ArrayBuffer | Uint8Array) => {
    const engine = engineRef.current;
    if (!engine) {
      setError("Media engine is not initialized yet.");
      return;
    }

    try {
      engine.appendSegment(segment);
      setSnapshot(engine.getSnapshot());
      setError(null);
    } catch (appendError) {
      const message =
        appendError instanceof Error
          ? appendError.message
          : "Failed to append segment.";
      setError(message);
    }
  }, []);

  return useMemo(
    () => ({
      videoRef,
      snapshot,
      error,
      appendSegment,
    }),
    [appendSegment, error, snapshot],
  );
}
