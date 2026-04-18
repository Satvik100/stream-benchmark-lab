# Architecture Overview

## Goal

Benchmark two adaptive streaming engines in one UI:
- HLS.js
- Shaka Player

The dashboard measures playback behavior in real time while preserving UI responsiveness.

## System Design

1. **Input Layer**
   - `components/ManifestInput.tsx`
   - Collects manifest URL, preset selection, and ClearKey toggle.

2. **State Layer**
   - `store/usePlayerStore.ts`
   - Global source of truth for active URL, stream type, and DRM toggle.

3. **Orchestration Layer**
   - `components/BenchmarkDashboard.tsx`
   - Creates/destroys HLS and Shaka instances.
   - Reacts to URL changes and re-initializes players safely.
   - Polls playback state and emits telemetry events.

4. **Telemetry Processing Layer**
   - `workers/telemetryWorker.ts`
   - Processes high-frequency samples off the main thread.
   - Maintains sliding time window and ABR markers.

5. **Visualization Layer**
   - Canvas overlays in `components/BenchmarkDashboard.tsx`
   - Renders buffer-health lines and ABR-switch markers in real time.

## Lifecycle Strategy

When the active URL changes:
1. destroy existing HLS.js instance (`hls.destroy()`)
2. destroy existing Shaka instance (`shaka.Player.destroy()`)
3. clear video elements and telemetry state
4. initialize fresh player instances with new source

This prevents duplicate listeners, stale segment fetches, and memory leaks.

## Telemetry Model

Each sample includes:
- player id (`hls` or `shaka`)
- timestamp
- forward buffer health
- current ABR level (if known)
- ABR switch marker flag

The worker trims data to a fixed time window so rendering remains predictable.

## Performance Decisions

- **Web Worker for telemetry**: removes aggregation load from UI thread.
- **Canvas for overlays**: cheap redraw path for frequent updates.
- **Bounded telemetry window**: avoids unbounded memory growth.
- **Explicit teardown/re-init**: avoids latent work across source switches.

## Reliability Decisions

- Browser support checks for Shaka.
- Polyfill installation for compatibility.
- Player error handlers surface human-readable failures in UI.
- Known-good fallback manifests reduce dead-end startup failures.

## Extensibility

Future enhancements can plug in without major rewrites:
- startup latency tracking
- stall count / rebuffer ratio
- dropped frame reporting
- quality lock controls
- exportable benchmark sessions
