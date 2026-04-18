import { create } from "zustand";

export const PRESET_STREAMS = [
  {
    label: "Mux x36xhzz (HLS)",
    url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    type: "hls" as const,
  },
  {
    label: "Shaka Angel One (DASH)",
    url: "https://storage.googleapis.com/shaka-demo-assets/angel-one/dash.mpd",
    type: "dash" as const,
  },
];

type StreamType = "hls" | "dash";

interface PlayerStoreState {
  activeUrl: string;
  streamType: StreamType;
  clearKeyEnabled: boolean;
  setActiveUrl: (url: string, streamType: StreamType) => void;
  setClearKeyEnabled: (enabled: boolean) => void;
}

const DEFAULT_STREAM = PRESET_STREAMS[0];

export const usePlayerStore = create<PlayerStoreState>((set) => ({
  activeUrl: DEFAULT_STREAM.url,
  streamType: DEFAULT_STREAM.type,
  clearKeyEnabled: false,
  setActiveUrl: (url, streamType) => set({ activeUrl: url, streamType }),
  setClearKeyEnabled: (enabled) => set({ clearKeyEnabled: enabled }),
}));
