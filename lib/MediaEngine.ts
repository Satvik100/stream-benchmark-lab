export interface BufferedRange {
  start: number;
  end: number;
}

export interface MediaEngineSnapshot {
  mediaSourceReadyState: MediaSource["readyState"] | "uninitialized";
  hasSourceBuffer: boolean;
  isSourceBufferUpdating: boolean;
  queuedSegments: number;
  bufferedRanges: BufferedRange[];
}

type SegmentInput = ArrayBuffer | Uint8Array;
const INITIALIZATION_SEGMENT_URL =
  "https://dash.akamaized.net/akamai/bbb_30fps/bbb_30fps_480x270_600k_video_init.m4s";

export class MediaEngine {
  private readonly video: HTMLVideoElement;
  private readonly mimeCodec: string;
  private mediaSource: MediaSource | null = null;
  public sourceBuffer: SourceBuffer | null = null;
  private readonly appendQueue: ArrayBuffer[] = [];
  private isInitialized = false;

  constructor(video: HTMLVideoElement, mimeCodec: string) {
    this.video = video;
    this.mimeCodec = mimeCodec;
  }

  public initialize(): void {
    if (this.isInitialized) {
      return;
    }

    if (!("MediaSource" in window)) {
      throw new Error("MediaSource is not supported in this browser.");
    }

    this.mediaSource = new MediaSource();
    this.video.src = URL.createObjectURL(this.mediaSource);
    this.mediaSource.addEventListener("sourceopen", this.handleSourceOpen, {
      once: true,
    });
    this.isInitialized = true;
  }

  public appendSegment(segment: SegmentInput): void {
    if (!this.isInitialized) {
      throw new Error("MediaEngine must be initialized before appending.");
    }

    const normalized =
      segment instanceof Uint8Array ? segment.slice().buffer : segment.slice(0);
    this.appendQueue.push(normalized);
    this.flushQueue();
  }

  public async loadInitializationSegment(): Promise<void> {
    if (!this.isInitialized) {
      throw new Error("MediaEngine must be initialized before loading segments.");
    }

    if (!this.sourceBuffer) {
      throw new Error("SourceBuffer is not ready yet.");
    }

    const response = await fetch(INITIALIZATION_SEGMENT_URL);
    if (!response.ok) {
      throw new Error(`Failed to fetch initialization segment: ${response.status}`);
    }

    const data = await response.arrayBuffer();
    const sourceBuffer = this.sourceBuffer;

    await new Promise<void>((resolve, reject) => {
      const appendData = () => {
        if (!sourceBuffer || sourceBuffer.updating) {
          return;
        }

        sourceBuffer.addEventListener(
          "updateend",
          () => {
            console.log("Initialization segment appended successfully.");
            resolve();
          },
          { once: true },
        );

        try {
          sourceBuffer.appendBuffer(data);
        } catch (appendError) {
          reject(appendError);
        }
      };

      if (sourceBuffer.updating) {
        sourceBuffer.addEventListener("updateend", appendData, { once: true });
        return;
      }

      appendData();
    });
  }

  public getSnapshot(): MediaEngineSnapshot {
    const activeBuffer = this.sourceBuffer?.buffered ?? this.video.buffered;

    return {
      mediaSourceReadyState: this.mediaSource?.readyState ?? "uninitialized",
      hasSourceBuffer: this.sourceBuffer !== null,
      isSourceBufferUpdating: this.sourceBuffer?.updating ?? false,
      queuedSegments: this.appendQueue.length,
      bufferedRanges: this.toBufferedRanges(activeBuffer),
    };
  }

  public destroy(): void {
    if (this.sourceBuffer) {
      this.sourceBuffer.removeEventListener("updateend", this.handleUpdateEnd);
    }

    if (this.mediaSource?.readyState === "open") {
      this.mediaSource.endOfStream();
    }

    this.appendQueue.length = 0;
    this.sourceBuffer = null;
    this.mediaSource = null;
    this.isInitialized = false;

    this.video.removeAttribute("src");
    this.video.load();
  }

  private handleSourceOpen = (): void => {
    if (!this.mediaSource) {
      return;
    }

    if (!MediaSource.isTypeSupported(this.mimeCodec)) {
      throw new Error(`Unsupported MIME codec: ${this.mimeCodec}`);
    }

    this.sourceBuffer = this.mediaSource.addSourceBuffer(this.mimeCodec);
    this.sourceBuffer.mode = "segments";
    this.sourceBuffer.addEventListener("updateend", this.handleUpdateEnd);
    this.flushQueue();
  };

  private handleUpdateEnd = (): void => {
    this.flushQueue();
  };

  private flushQueue(): void {
    if (!this.sourceBuffer || this.sourceBuffer.updating) {
      return;
    }

    const nextSegment = this.appendQueue.shift();
    if (!nextSegment) {
      return;
    }

    this.sourceBuffer.appendBuffer(nextSegment);
  }

  private toBufferedRanges(ranges: TimeRanges): BufferedRange[] {
    const list: BufferedRange[] = [];
    for (let index = 0; index < ranges.length; index += 1) {
      list.push({
        start: ranges.start(index),
        end: ranges.end(index),
      });
    }
    return list;
  }
}
