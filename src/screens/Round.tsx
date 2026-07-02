import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, space } from "../theme";
import { Button, Screen, Subtitle, Title } from "../ui";
import { scoreTap, type Grade, type Score } from "../timing";
import type { AudioSource } from "../audio";
import { TapStage } from "./TapStage";

const gradeColor: Record<Grade, string> = {
  perfect: colors.success,
  great: colors.gold,
  good: colors.goldSoft,
  miss: colors.textMuted,
  foul: colors.danger,
};

export function Round({
  source,
  dropMs,
  playerName,
  playerIndex,
  total,
  isLast,
  onComplete,
}: {
  source: AudioSource;
  dropMs: number;
  playerName: string;
  playerIndex: number;
  total: number;
  isLast: boolean;
  onComplete: (score: Score) => void;
}) {
  const [stage, setStage] = useState<"ready" | "tap" | "result">("ready");
  const [score, setScore] = useState<Score | null>(null);

  if (stage === "ready") {
    return (
      <Screen>
        <Text style={styles.counter}>
          Turn {playerIndex + 1} of {total}
        </Text>
        <Title>{playerName}</Title>
        <Subtitle>
          Get ready. When you tap Play, listen for the pause — then nail the
          drum. You get one tap.
        </Subtitle>
        <Button title="I'm ready" onPress={() => setStage("tap")} testID="ready-btn" />
      </Screen>
    );
  }

  if (stage === "tap") {
    return (
      <Screen>
        <View style={{ flex: 1 }}>
          <TapStage
            source={source}
            mode="score"
            dropMs={dropMs}
            prompt={`${playerName}, here we go`}
            onTap={(pos) => {
              const delta = pos == null ? null : pos - dropMs;
              const s = scoreTap(delta);
              setScore(s);
              setStage("result");
            }}
          />
        </View>
      </Screen>
    );
  }

  // result
  const s = score!;
  return (
    <Screen>
      <Text style={styles.counter}>{playerName}</Text>
      <View style={styles.resultBox}>
        <Text style={[styles.grade, { color: gradeColor[s.grade] }]}>
          {s.grade === "perfect"
            ? "PERFECT!"
            : s.grade === "foul"
              ? "Jumped early"
              : s.grade === "miss" && s.deltaMs == null
                ? "No tap"
                : s.grade.toUpperCase()}
        </Text>
        {s.deltaMs != null ? (
          <Text style={styles.delta}>
            {s.deltaMs > 0 ? "+" : ""}
            {Math.round(s.deltaMs)} ms{" "}
            {s.direction === "onTime" ? "" : `(${s.direction})`}
          </Text>
        ) : null}
      </View>
      <Button
        title={isLast ? "See results" : "Pass to next player"}
        onPress={() => onComplete(s)}
        testID="next-btn"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  counter: { color: colors.gold, fontWeight: "800", letterSpacing: 2, fontSize: 13 },
  resultBox: { flex: 1, justifyContent: "center", alignItems: "center", gap: space.md },
  grade: { fontSize: 44, fontWeight: "900", textAlign: "center" },
  delta: { color: colors.text, fontSize: 24, fontWeight: "700" },
});
