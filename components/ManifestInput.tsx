"use client";

import { FormEvent, useMemo, useState } from "react";

import { PRESET_STREAMS, usePlayerStore } from "@/store/usePlayerStore";

export function ManifestInput() {
  const activeUrl = usePlayerStore((state) => state.activeUrl);
  const setActiveUrl = usePlayerStore((state) => state.setActiveUrl);
  const clearKeyEnabled = usePlayerStore((state) => state.clearKeyEnabled);
  const setClearKeyEnabled = usePlayerStore((state) => state.setClearKeyEnabled);

  const [urlInput, setUrlInput] = useState(activeUrl);
  const [selectedPreset, setSelectedPreset] = useState(PRESET_STREAMS[0].url);

  const selectedPresetMeta = useMemo(
    () => PRESET_STREAMS.find((preset) => preset.url === selectedPreset) ?? PRESET_STREAMS[0],
    [selectedPreset],
  );

  const handleLoad = (event: FormEvent) => {
    event.preventDefault();
    const trimmedUrl = urlInput.trim();
    if (!trimmedUrl) {
      return;
    }
    const inferredType = trimmedUrl.endsWith(".m3u8") ? "hls" : "dash";
    setActiveUrl(trimmedUrl, inferredType);
  };

  return (
    <form
      onSubmit={handleLoad}
      className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4"
    >
      <div className="grid gap-3 md:grid-cols-[2fr_1fr_auto]">
        <input
          value={urlInput}
          onChange={(event) => setUrlInput(event.target.value)}
          placeholder="Paste HLS (.m3u8) or DASH (.mpd) manifest URL"
          className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-cyan-500 transition focus:ring-1"
        />
        <select
          value={selectedPreset}
          onChange={(event) => {
            const url = event.target.value;
            setSelectedPreset(url);
            const preset = PRESET_STREAMS.find((entry) => entry.url === url);
            if (!preset) {
              return;
            }
            setUrlInput(preset.url);
          }}
          className="rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-200"
        >
          {PRESET_STREAMS.map((preset) => (
            <option key={preset.url} value={preset.url}>
              {preset.label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-md bg-cyan-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-cyan-400"
        >
          Load
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 text-xs text-zinc-400">
        <span>Preset type: {selectedPresetMeta.type.toUpperCase()}</span>
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={clearKeyEnabled}
            onChange={(event) => setClearKeyEnabled(event.target.checked)}
            className="h-4 w-4 rounded border-zinc-600 bg-zinc-900"
          />
          Enable ClearKey (Shaka)
        </label>
      </div>
    </form>
  );
}
