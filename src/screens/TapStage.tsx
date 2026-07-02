import React, { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAudioPlayer } from "expo-audio";
import { colors, radius, space } from "../theme";
import {
  useAudioClock,
  startAtMs,
  now,
  type AudioSource,
} from "../audio";
import { Button } from "../ui";

type Phase = "idle" | "playing" | "done";

/**
 * Plays a source and captures the FIRST tap.
 *
 * - mode "score": seeks to a lead-in before `dropMs` to build suspense.
 * - mode "calibrate": plays from the start so the player can mark the drop.
 *
 * Calls `onTap(tapPosMs)` with the audio-clock position of the first tap, or
 * null if the clip finished untapped. Taps before the audio clock is anchored
 * are ignored (audio hasn't really started yet).
 */
export function TapStage({
  source,
  mode,
  dropMs,
  prompt,
  onTap,
}: {
  source: AudioSource;
  mode: "score" | "calibrate";
  dropMs: number;
  prompt: string;
  onTap: (tapPosMs: number | null) => void;
}) {
  const expoSource =
    source.kind === "file" ? { uri: source.uri } : (require("../../assets/whitney-drop.wav") as number);
  const player = useAudioPlayer(expoSource);
  const clock = useAudioClock(player);

  const [phase, setPhase] = useState<Phase>("idle");
  const tappedRef = useRef(false);

  // Detect natural end of clip -> untapped miss.
  useEffect(() => {
    if (!player) return;
    const sub = player.addListener("playbackStatusUpdate", (status: any) => {
      if (status?.didJustFinish && !tappedRef.current) {
        tappedRef.current = true;
        setPhase("done");
        onTap(null);
      }
    });
    return () => sub.remove();
  }, [player]);

  async function start() {
    tappedRef.current = false;
    clock.reset();
    try {
      const seekSec = mode === "score" ? startAtMs(dropMs) / 1000 : 0;
      await player.seekTo(seekSec);
      player.play();
      setPhase("playing");
    } catch {
      // If playback fails, don't strand the player on this screen.
      setPhase("done");
      onTap(null);
    }
  }

  function handleTap() {
    if (phase !== "playing" || tappedRef.current) return;
    const pos = clock.tapPosMs();
    if (pos == null) return; // audio not anchored yet — ignore premature mash
    tappedRef.current = true;
    setPhase("done");
    try {
      player.pause();
    } catch {}
    onTap(pos);
  }

  // Desktop: the space bar (or Enter) is the tap — precise and obvious.
  useEffect(() => {
    if (phase !== "playing") return;
    const w: any = typeof window !== "undefined" ? window : null;
    if (!w?.addEventListener) return;
    const onKey = (e: any) => {
      if (e.code === "Space" || e.key === " " || e.code === "Enter") {
        e.preventDefault();
        handleTap();
      }
    };
    w.addEventListener("keydown", onKey);
    return () => w.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  if (phase === "idle") {
    return (
      <View style={styles.center}>
        <Text style={styles.prompt}>{prompt}</Text>
        <Text style={styles.hint}>
          {mode === "score"
            ? "Listen for the pause. Tap (or press the space bar) the instant the drum hits."
            : "Play your song and tap exactly when the drum drops. That sets the target."}
        </Text>
        <Button title="Play" onPress={start} testID="play-btn" />
      </View>
    );
  }

  // playing (or briefly done before parent advances): full-screen tap target.
  // onPressIn = finger/pointer down (best timing); onPress = mouse-click
  // fallback for desktop. tappedRef makes the double-binding harmless.
  return (
    <Pressable
      style={styles.tapZone}
      onPressIn={handleTap}
      onPress={handleTap}
      testID="tap-zone"
    >
      <View style={styles.pulse}>
        <Text style={styles.tapText}>TAP</Text>
      </View>
      <Text style={styles.tapHint}>on the drum beat</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", gap: space.md, paddingHorizontal: space.lg },
  prompt: { color: colors.text, fontSize: 26, fontWeight: "800", textAlign: "center" },
  hint: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    marginBottom: space.sm,
  },
  tapZone: {
    flex: 1,
    backgroundColor: colors.bgElevated,
    alignItems: "center",
    justifyContent: "center",
    gap: space.lg,
  },
  pulse: {
    width: 220,
    height: 220,
    borderRadius: radius.pill,
    backgroundColor: colors.pink,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: colors.gold,
  },
  tapText: { color: "#fff", fontSize: 48, fontWeight: "900", letterSpacing: 2 },
  tapHint: { color: colors.textMuted, fontSize: 16 },
});
