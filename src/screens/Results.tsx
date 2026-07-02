import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, radius, space } from "../theme";
import { Button, Title } from "../ui";
import { rankPlayers, type PlayerResult } from "../timing";

export function Results({
  results,
  onPlayAgain,
  onHome,
}: {
  results: PlayerResult[];
  onPlayAgain: () => void;
  onHome: () => void;
}) {
  const ranked = rankPlayers(results);
  const winners = ranked.filter((r) => r.isWinner);
  const headline =
    winners.length === 0
      ? "Nobody found the beat!"
      : winners.length === 1
        ? `${winners[0].name} wins!`
        : `${winners.map((w) => w.name).join(" & ")} tie!`;

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      style={{ backgroundColor: colors.bg }}
    >
      <Text style={styles.kicker}>RESULTS</Text>
      <Title>{headline}</Title>

      <View style={{ gap: space.sm, marginTop: space.md }}>
        {ranked.map((r, i) => (
          <View
            key={i}
            style={[styles.row, r.isWinner && styles.rowWin]}
            testID={`result-row-${i}`}
          >
            <Text style={styles.rank}>{r.isWinner ? "★" : r.rank}</Text>
            <Text style={styles.name} numberOfLines={1}>
              {r.name}
            </Text>
            <Text style={styles.score}>
              {r.score.deltaMs == null
                ? "—"
                : `${r.score.deltaMs > 0 ? "+" : ""}${Math.round(r.score.deltaMs)} ms`}
            </Text>
          </View>
        ))}
      </View>

      <View style={{ gap: space.sm, marginTop: space.lg }}>
        <Button title="Play again" onPress={onPlayAgain} testID="play-again-btn" />
        <Button title="Home" variant="ghost" onPress={onHome} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: space.lg,
    paddingTop: space.xl * 1.6,
    minHeight: "100%",
    justifyContent: "center",
  },
  kicker: { color: colors.gold, fontWeight: "800", letterSpacing: 4, fontSize: 13 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingHorizontal: space.md,
  },
  rowWin: { borderColor: colors.gold, backgroundColor: colors.surfaceHi },
  rank: {
    color: colors.gold,
    fontWeight: "900",
    fontSize: 18,
    width: 28,
    textAlign: "center",
  },
  name: { color: colors.text, fontSize: 17, fontWeight: "600", flex: 1 },
  score: { color: colors.textMuted, fontSize: 16, fontWeight: "700" },
});
