# Case Study: Advanced Video Engine Benchmarking Dashboard

## Problem

Adaptive streaming engines expose useful runtime signals, but teams often lack a unified way to compare behavior across players while keeping the UI responsive under high telemetry throughput.

## Objective

Build a browser dashboard that:
- compares HLS.js and Shaka playback side by side
- supports quick manifest switching
- visualizes buffer and ABR behavior in real time
- avoids main-thread jank during telemetry processing

## Constraints

- Browser-only environment
- Frequent telemetry sampling
- Multiple player SDKs with different event models
- Need deterministic cleanup on source swaps

## Solution

### 1) Unified control surface

`components/ManifestInput.tsx` provides:
- URL entry
- stream presets
- explicit Load action
- ClearKey toggle for Shaka DRM testing

### 2) Global player state

`store/usePlayerStore.ts` centralizes:
- active URL
- stream type
- DRM toggle state

This avoids prop drilling and simplifies orchestration logic.

### 3) Safe player lifecycle

`components/BenchmarkDashboard.tsx` listens for state changes and runs:
- `hls.destroy()`
- `shaka.Player.destroy()`
- clean re-initialization with the next URL

This prevents leaked listeners and stale network activity.

### 4) Worker-backed telemetry pipeline

`workers/telemetryWorker.ts` receives samples and:
- aggregates per-player points
- tracks ABR switch markers
- keeps a sliding time window
- posts compact payloads back to UI

### 5) Canvas rendering

Canvas overlays render:
- buffer health lines
- ABR switch markers

This avoids frequent React DOM chart updates at high sample rates.

## Result

The dashboard provides:
- direct visual comparison of HLS.js vs Shaka behavior
- reliable source switching with explicit teardown
- responsive UI under ongoing telemetry ingestion
- clear error feedback when manifests fail

## Engineering Takeaways

- Separate ingestion and visualization concerns early.
- Enforce explicit teardown in media-heavy React effects.
- Keep telemetry data bounded to avoid long-session memory growth.
- Treat fallback streams and clear diagnostics as first-class reliability features.

## Next Iterations

- Add startup-delay and rebuffer-ratio KPIs
- Add dropped-frame and decoder-health metrics
- Add downloadable benchmark session reports
- Add integration tests around source switch lifecycle
