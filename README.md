# Advanced Video Engine Benchmarking Dashboard

Dual-player streaming benchmark that compares **HLS.js** and **Shaka Player** side by side with a **Canvas + Web Worker telemetry pipeline**.

This project demonstrates media engineering patterns used in production video platforms:
- manifest-driven player reconfiguration
- deterministic teardown/recreate lifecycle
- ABR and buffer health instrumentation
- UI-thread-safe telemetry processing

## Live Demo

- Local: `https://stream-benchmark-lab-satvik.vercel.app/`
- Deploy target: Vercel (recommended)

## Why This Project Stands Out

- **Performance-first telemetry**: high-frequency metrics are processed in `workers/telemetryWorker.ts`, not on the main thread.
- **Production-safe player lifecycle**: source changes destroy existing HLS/Shaka instances before re-initialization.
- **Real-time observability**: each player overlays buffer and ABR events directly on video using Canvas.
- **Interview-ready architecture**: clear separation between UI controls, state, player orchestration, and telemetry processing.

## Core Features

- Manifest input panel with:
  - direct URL input
  - preconfigured stream presets
  - Load trigger
  - Shaka ClearKey toggle
- Concurrent playback panel:
  - HLS.js player
  - Shaka player
- Canvas-based telemetry overlays:
  - forward buffer health timeline
  - ABR switch markers
- URL-change re-init:
  - `hls.destroy()`
  - `shaka.Player.destroy()`
  - re-setup with fresh source

## Tech Stack

- Next.js (App Router)
- React + TypeScript
- Zustand
- HLS.js
- Shaka Player
- Web Workers
- Tailwind CSS

## Project Structure

- `app/page.tsx` – app entrypoint
- `components/BenchmarkDashboard.tsx` – player orchestration + telemetry rendering
- `components/ManifestInput.tsx` – manifest selector UI
- `store/usePlayerStore.ts` – global player state (Zustand)
- `workers/telemetryWorker.ts` – telemetry aggregation pipeline
- `lib/MediaEngine.ts` – low-level MSE utility class
- `docs/architecture.md` – architecture deep dive
- `docs/case-study.md` – engineering case study

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Quality Gates

```bash
npm run lint
npm run build
```

CI runs these checks on every push and pull request.

## Interview Talking Points

1. **Lifecycle correctness**: how destroy/re-init avoids memory leaks and stale handlers.
2. **Concurrency model**: why telemetry processing lives in a worker.
3. **Rendering strategy**: why Canvas is used for high-frequency time-series overlays.
4. **Media instrumentation**: how ABR events and forward buffer are derived per engine.
5. **Scalability path**: where to add QoE metrics (startup delay, rebuffer ratio, dropped frames).

## Documentation

- [Architecture](./docs/architecture.md)
- [Case Study](./docs/case-study.md)
- [Contributing](./CONTRIBUTING.md)

## Deployment (Vercel)

1. Push this repository to GitHub.
2. Import it into [Vercel](https://vercel.com/new).
3. Build command: `npm run build`
4. Output: Next.js default
5. Share your public deployment URL in your resume and portfolio.

## License

MIT (or your preferred license).
