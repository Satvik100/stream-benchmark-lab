"use client";

import Hls from "hls.js";
import shaka from "shaka-player";
import { useEffect, useMemo, useRef, useState } from "react";

import { ManifestInput } from "@/components/ManifestInput";
import { usePlayerStore } from "@/store/usePlayerStore";

type TelemetryPoint = { x: number; y: number };
type AbrMarker = { x: number; level: number };
type WorkerTelemetryMessage = {
  type: "telemetry";
  payload: {
    player: "hls" | "shaka";
    points: TelemetryPoint[];
    abrMarkers: AbrMarker[];
  };
};

const POLL_INTERVAL_MS = 250;
const MAX_BUFFER_SECONDS = 30;
const DEFAULT_HLS_URL = "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8";
const DEFAULT_DASH_URL = "https://storage.googleapis.com/shaka-demo-assets/angel-one/dash.mpd";

function getForwardBuffer(video: HTMLVideoElement): number {
  const current = video.currentTime;
  for (let index = 0; index < video.buffered.length; index += 1) {
    const start = video.buffered.start(index);
    const end = video.buffered.end(index);
    if (current >= start && current <= end) {
      return Math.max(0, end - current);
    }
  }
  return 0;
}

function drawTelemetry(
  canvas: HTMLCanvasElement,
  points: TelemetryPoint[],
  abrMarkers: AbrMarker[],
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return;
  }

  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = "rgba(9, 9, 11, 0.55)";
  ctx.fillRect(0, 0, width, height);

  const now = Date.now();
  const minTs = now - 60_000;

  ctx.strokeStyle = "#67e8f9";
  ctx.lineWidth = 2;
  ctx.beginPath();
  points.forEach((point, index) => {
    const xRatio = (point.x - minTs) / 60_000;
    const x = Math.max(0, Math.min(width, xRatio * width));
    const yRatio = Math.min(1, point.y / MAX_BUFFER_SECONDS);
    const y = height - yRatio * height;
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();

  ctx.strokeStyle = "#f59e0b";
  ctx.fillStyle = "#f59e0b";
  abrMarkers.forEach((marker) => {
    const xRatio = (marker.x - minTs) / 60_000;
    const x = Math.max(0, Math.min(width, xRatio * width));
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
    ctx.fillText(`L${marker.level}`, x + 2, 10);
  });
}

export function BenchmarkDashboard() {
  const activeUrl = usePlayerStore((state) => state.activeUrl);
  const streamType = usePlayerStore((state) => state.streamType);
  const clearKeyEnabled = usePlayerStore((state) => state.clearKeyEnabled);

  const hlsVideoRef = useRef<HTMLVideoElement | null>(null);
  const shakaVideoRef = useRef<HTMLVideoElement | null>(null);
  const hlsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const shakaCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const shakaRef = useRef<shaka.Player | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const [hlsTelemetry, setHlsTelemetry] = useState<{
    points: TelemetryPoint[];
    abrMarkers: AbrMarker[];
  }>({ points: [], abrMarkers: [] });
  const [shakaTelemetry, setShakaTelemetry] = useState<{
    points: TelemetryPoint[];
    abrMarkers: AbrMarker[];
  }>({ points: [], abrMarkers: [] });
  const [hlsError, setHlsError] = useState<string | null>(null);
  const [shakaError, setShakaError] = useState<string | null>(null);

  const clearKeyConfig = useMemo(
    () =>
      clearKeyEnabled
        ? {
            drm: {
              clearKeys: {
                "1ae8ccd0e798442facf9d9f100000001":
                  "d58ce954203b7c9a9a9d467f59839249",
              },
            },
          }
        : undefined,
    [clearKeyEnabled],
  );

  useEffect(() => {
    shaka.polyfill.installAll();
  }, []);

  useEffect(() => {
    const worker = new Worker(new URL("../workers/telemetryWorker.ts", import.meta.url));
    workerRef.current = worker;
    worker.onmessage = (event: MessageEvent<WorkerTelemetryMessage>) => {
      const message = event.data;
      if (message.type !== "telemetry") {
        return;
      }
      if (message.payload.player === "hls") {
        setHlsTelemetry(message.payload);
        return;
      }
      setShakaTelemetry(message.payload);
    };
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    drawTelemetry(hlsCanvasRef.current as HTMLCanvasElement, hlsTelemetry.points, hlsTelemetry.abrMarkers);
  }, [hlsTelemetry]);

  useEffect(() => {
    drawTelemetry(
      shakaCanvasRef.current as HTMLCanvasElement,
      shakaTelemetry.points,
      shakaTelemetry.abrMarkers,
    );
  }, [shakaTelemetry]);

  useEffect(() => {
    const hlsVideo = hlsVideoRef.current;
    const shakaVideo = shakaVideoRef.current;
    const worker = workerRef.current;
    if (!hlsVideo || !shakaVideo || !worker) {
      return;
    }

    let active = true;
    let hlsLevel = -1;
    let shakaLevel = -1;
    let hlsAbrSwitch = false;
    let shakaAbrSwitch = false;

    const teardown = async () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      if (shakaRef.current) {
        await shakaRef.current.destroy();
        shakaRef.current = null;
      }
      hlsVideo.removeAttribute("src");
      hlsVideo.load();
      shakaVideo.removeAttribute("src");
      shakaVideo.load();
    };

    const setup = async () => {
      await teardown();
      setHlsTelemetry({ points: [], abrMarkers: [] });
      setShakaTelemetry({ points: [], abrMarkers: [] });

      if (!active) {
        return;
      }

      const hlsManifest = streamType === "hls" ? activeUrl : DEFAULT_HLS_URL;
      const shakaManifest = streamType === "dash" ? activeUrl : DEFAULT_DASH_URL;

      setHlsError(null);
      setShakaError(null);

      if (Hls.isSupported()) {
        const hls = new Hls();
        hlsRef.current = hls;
        hls.loadSource(hlsManifest);
        hls.attachMedia(hlsVideo);
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            setHlsError(`HLS error: ${data.type} (${data.details})`);
          }
        });
        hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
          hlsLevel = data.level;
          hlsAbrSwitch = true;
        });
      } else {
        hlsVideo.src = hlsManifest;
      }

      const shakaPlayer = new shaka.Player(shakaVideo);
      shakaRef.current = shakaPlayer;
      if (!shaka.Player.isBrowserSupported()) {
        setShakaError("Shaka is not supported in this browser.");
        return;
      }
      if (clearKeyConfig) {
        shakaPlayer.configure(clearKeyConfig);
      }
      shakaPlayer.addEventListener("error", (event: Event) => {
        const detail = (
          event as Event & { detail?: { code?: number; message?: string } }
        ).detail;
        const reason = detail?.message ?? (detail?.code ? `code ${detail.code}` : "unknown");
        setShakaError(`Shaka error: ${reason}`);
      });
      shakaPlayer.addEventListener("adaptation", () => {
        const variant = shakaPlayer.getVariantTracks().find((track) => track.active);
        shakaLevel = variant?.bandwidth ?? -1;
        shakaAbrSwitch = true;
      });
      try {
        await shakaPlayer.load(shakaManifest);
      } catch {
        try {
          await shakaPlayer.load(DEFAULT_DASH_URL);
          setShakaError("Primary DASH load failed; loaded fallback test stream.");
        } catch (fallbackError) {
          const message =
            fallbackError instanceof Error
              ? fallbackError.message
              : "Unknown Shaka load error";
          setShakaError(`Shaka load failed: ${message}`);
        }
      }
    };

    setup();

    const interval = window.setInterval(() => {
      const now = Date.now();
      if (streamType === "hls") {
        worker.postMessage({
          type: "sample",
          payload: {
            player: "hls",
            timestamp: now,
            bufferHealth: getForwardBuffer(hlsVideo),
            abrLevel: hlsLevel >= 0 ? hlsLevel : null,
            abrSwitch: hlsAbrSwitch,
          },
        });
        hlsAbrSwitch = false;
      }

      worker.postMessage({
        type: "sample",
        payload: {
          player: "shaka",
          timestamp: now,
          bufferHealth:
            shakaRef.current?.getBufferedInfo()?.total?.[0] !== undefined
              ? Math.max(
                  0,
                  (shakaRef.current?.getBufferedInfo().total[0]?.end ?? 0) - shakaVideo.currentTime,
                )
              : 0,
          abrLevel: shakaLevel >= 0 ? shakaLevel : null,
          abrSwitch: shakaAbrSwitch,
        },
      });
      shakaAbrSwitch = false;
    }, POLL_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(interval);
      teardown();
    };
  }, [activeUrl, clearKeyConfig, streamType]);

  return (
    <main className="min-h-screen bg-zinc-950 px-6 py-8 text-zinc-100">
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-5">
        <h1 className="text-3xl font-semibold">Advanced Video Engine Benchmarking Dashboard</h1>
        <ManifestInput />

        <div className="grid gap-4 lg:grid-cols-2">
          <article className="rounded-xl border border-zinc-800 bg-zinc-900 p-3">
            <h2 className="mb-2 text-sm font-semibold text-cyan-300">HLS.js</h2>
            <div className="relative">
              <video
                ref={hlsVideoRef}
                controls
                playsInline
                preload="auto"
                className="aspect-video w-full rounded-md bg-black"
              />
              <canvas
                ref={hlsCanvasRef}
                width={1280}
                height={160}
                className="pointer-events-none absolute bottom-0 left-0 h-24 w-full"
              />
            </div>
            {hlsError ? <p className="mt-2 text-xs text-rose-300">{hlsError}</p> : null}
          </article>

          <article className="rounded-xl border border-zinc-800 bg-zinc-900 p-3">
            <h2 className="mb-2 text-sm font-semibold text-purple-300">Shaka Player</h2>
            <div className="relative">
              <video
                ref={shakaVideoRef}
                controls
                playsInline
                preload="auto"
                className="aspect-video w-full rounded-md bg-black"
              />
              <canvas
                ref={shakaCanvasRef}
                width={1280}
                height={160}
                className="pointer-events-none absolute bottom-0 left-0 h-24 w-full"
              />
            </div>
            {shakaError ? <p className="mt-2 text-xs text-rose-300">{shakaError}</p> : null}
          </article>
        </div>
      </section>
    </main>
  );
}
