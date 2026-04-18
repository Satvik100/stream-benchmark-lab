type TelemetrySample = {
  player: "hls" | "shaka";
  timestamp: number;
  bufferHealth: number;
  abrLevel: number | null;
  abrSwitch: boolean;
};

type IncomingMessage = {
  type: "sample";
  payload: TelemetrySample;
};

type OutgoingMessage = {
  type: "telemetry";
  payload: {
    player: "hls" | "shaka";
    points: Array<{ x: number; y: number }>;
    abrMarkers: Array<{ x: number; level: number }>;
  };
};

const WINDOW_MS = 60_000;
const MAX_POINTS = 240;

const playerState: Record<
  "hls" | "shaka",
  {
    points: Array<{ x: number; y: number }>;
    abrMarkers: Array<{ x: number; level: number }>;
  }
> = {
  hls: { points: [], abrMarkers: [] },
  shaka: { points: [], abrMarkers: [] },
};

function trimWindow(
  points: Array<{ x: number; y: number }>,
  abrMarkers: Array<{ x: number; level: number }>,
  now: number,
): void {
  const cutoff = now - WINDOW_MS;
  while (points.length > 0 && points[0].x < cutoff) {
    points.shift();
  }
  while (abrMarkers.length > 0 && abrMarkers[0].x < cutoff) {
    abrMarkers.shift();
  }
  if (points.length > MAX_POINTS) {
    points.splice(0, points.length - MAX_POINTS);
  }
}

self.onmessage = (event: MessageEvent<IncomingMessage>) => {
  const message = event.data;
  if (!message || message.type !== "sample") {
    return;
  }

  const { player, timestamp, bufferHealth, abrLevel, abrSwitch } = message.payload;
  const state = playerState[player];
  state.points.push({ x: timestamp, y: bufferHealth });

  if (abrSwitch && abrLevel !== null) {
    state.abrMarkers.push({ x: timestamp, level: abrLevel });
  }

  trimWindow(state.points, state.abrMarkers, timestamp);

  const outgoing: OutgoingMessage = {
    type: "telemetry",
    payload: {
      player,
      points: state.points,
      abrMarkers: state.abrMarkers,
    },
  };
  self.postMessage(outgoing);
};

export {};
