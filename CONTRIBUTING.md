# Contributing Guide

Thanks for contributing to the Advanced Video Engine Benchmarking Dashboard.

## Prerequisites

- Node.js 20+
- npm 10+

## Setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Branching

- Create feature branches from `main`.
- Use focused commits and clear commit messages.
- Open a pull request with a short summary and test notes.

## Local Quality Checks

Before pushing:

```bash
npm run lint
npm run build
```

## Coding Notes

- Keep player lifecycle cleanup explicit (`destroy()` before re-init).
- Avoid unbounded telemetry arrays.
- Prefer worker-side aggregation for high-frequency metrics.
- Keep UI error states visible and actionable.

## Pull Request Checklist

- [ ] Feature or fix is scoped and documented
- [ ] Lint passes locally
- [ ] Build passes locally
- [ ] README/docs updated if behavior changed
- [ ] Manual verification steps included in PR description
