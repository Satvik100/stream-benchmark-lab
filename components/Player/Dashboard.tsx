"use client";

import { type ChangeEvent, useState } from "react";

import { useMediaEngine } from "@/hooks/useMediaEngine";

const DEFAULT_CODEC = 'video/mp4; codecs="avc1.4d401f, mp4a.40.2"';

export function Dashboard() {
  const [selectedFileName, setSelectedFileName] = useState<string>("");
  const { videoRef, snapshot, error, appendSegment } = useMediaEngine({
    mimeCodec: DEFAULT_CODEC,
  });

  const handleFileSegment = async (
    event: ChangeEvent<HTMLInputElement>,
  ): Promise<void> => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setSelectedFileName(file.name);
    const bytes = await file.arrayBuffer();
    appendSegment(bytes);
    event.target.value = "";
  };

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-8 lg:flex-row">
      <div className="flex-1 space-y-4">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Media Engine Dashboard
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          Attach a segment file to append bytes into MSE.
        </p>

        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-black shadow-sm dark:border-zinc-800">
          <video
            ref={videoRef}
            className="aspect-video w-full"
            controls
            playsInline
            preload="metadata"
          />
        </div>

        <label className="inline-flex cursor-pointer items-center gap-3 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900">
          <span>Append Segment File</span>
          <input
            type="file"
            accept=".mp4,.m4s,video/mp4"
            onChange={handleFileSegment}
            className="hidden"
          />
        </label>

        {selectedFileName ? (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Last appended file: {selectedFileName}
          </p>
        ) : null}

        {error ? (
          <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            {error}
          </p>
        ) : null}
      </div>

      <aside className="w-full rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 lg:w-80">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          Buffer Monitor
        </h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-zinc-500 dark:text-zinc-400">MediaSource</dt>
            <dd className="font-medium text-zinc-900 dark:text-zinc-100">
              {snapshot.mediaSourceReadyState}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-zinc-500 dark:text-zinc-400">SourceBuffer</dt>
            <dd className="font-medium text-zinc-900 dark:text-zinc-100">
              {snapshot.hasSourceBuffer ? "ready" : "pending"}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-zinc-500 dark:text-zinc-400">Updating</dt>
            <dd className="font-medium text-zinc-900 dark:text-zinc-100">
              {snapshot.isSourceBufferUpdating ? "yes" : "no"}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-zinc-500 dark:text-zinc-400">Queued Segments</dt>
            <dd className="font-medium text-zinc-900 dark:text-zinc-100">
              {snapshot.queuedSegments}
            </dd>
          </div>
        </dl>

        <div className="mt-5">
          <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
            Buffered Ranges
          </h3>
          <ul className="mt-2 space-y-2 text-xs text-zinc-600 dark:text-zinc-300">
            {snapshot.bufferedRanges.length === 0 ? (
              <li className="rounded-md bg-zinc-100 px-2 py-1 dark:bg-zinc-900">
                No buffered ranges yet.
              </li>
            ) : (
              snapshot.bufferedRanges.map((range, index) => (
                <li
                  key={`${range.start}-${range.end}-${index}`}
                  className="rounded-md bg-zinc-100 px-2 py-1 dark:bg-zinc-900"
                >
                  {range.start.toFixed(2)}s - {range.end.toFixed(2)}s
                </li>
              ))
            )}
          </ul>
        </div>
      </aside>
    </section>
  );
}
