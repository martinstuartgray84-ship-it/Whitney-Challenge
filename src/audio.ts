/**
 * Audio source model + a high-resolution "audio clock" for tap timing.
 *
 * We never poll audio position at tap time (native polling is coarse). Instead
 * we anchor a wall clock to the player's reported position on every status
 * update: `anchor = now() - currentTimeMs`. Because both clocks advance at the
 * same rate during 1x playback, `now() - anchor` yields the true audio position
 * at the instant of a tap, even if the last status update was a moment ago.
 */
import { useEffect, useRef } from "react";
import type { AudioPlayer } from "expo-audio";
import meta from "../assets/audio_meta.json";

/** Bundled royalty-free demo clip (no copyrighted audio). */
export const DEMO_SOURCE = require("../assets/whitney-drop.wav");
export const DEMO_DROP_MS: number = meta.dropMs;
export const DEMO_DURATION_MS: number = meta.durationMs;

/** How much of the song to play before the drop, to build suspense. */
export const LEADIN_MS = 6000;

export type AudioSource =
  | { kind: "demo"; label: string; dropMs: number }
  | { kind: "file"; label: string; uri: string; dropMs: number | null };

export function demoSource(): AudioSource {
  return { kind: "demo", label: "Demo clip", dropMs: DEMO_DROP_MS };
}

/** Monotonic high-res clock in ms (Hermes & web both provide performance.now). */
export function now(): number {
  const p = (globalThis as any).performance;
  return p && typeof p.now === "function" ? p.now() : Date.now();
}

/** Where in the track (ms) playback should begin for a given drop. */
export function startAtMs(dropMs: number): number {
  return Math.max(0, dropMs - LEADIN_MS);
}

export interface AudioClock {
  /** Audio position (ms) right now, or null before playback has been anchored. */
  tapPosMs: () => number | null;
  /** Whether at least one status update has anchored the clock. */
  isAnchored: () => boolean;
  reset: () => void;
}

/**
 * Subscribe to a player's status updates and maintain the anchor.
 * Returns imperative getters (kept in refs) so a tap handler reads them with
 * zero React-render latency.
 */
export function useAudioClock(player: AudioPlayer | null): AudioClock {
  const anchorRef = useRef<number | null>(null);

  useEffect(() => {
    if (!player) return;
    // Ask for frequent updates when the API allows it (best-effort).
    try {
      (player as any).updateInterval = 100;
    } catch {}
    const sub = player.addListener("playbackStatusUpdate", (status: any) => {
      if (status?.playing && status?.isLoaded && status.currentTime != null) {
        anchorRef.current = now() - status.currentTime * 1000;
      }
    });
    return () => sub.remove();
  }, [player]);

  return {
    tapPosMs: () => (anchorRef.current == null ? null : now() - anchorRef.current),
    isAnchored: () => anchorRef.current != null,
    reset: () => {
      anchorRef.current = null;
    },
  };
}
