import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { colors, radius, space } from "../theme";
import { Button, Screen, Subtitle, Title } from "../ui";

const MAX_PLAYERS = 8;

export function Setup({
  sourceLabel,
  onStart,
}: {
  sourceLabel: string;
  onStart: (names: string[]) => void;
}) {
  const [names, setNames] = useState<string[]>(["Player 1", "Player 2"]);

  function update(i: number, v: string) {
    setNames((n) => n.map((x, j) => (j === i ? v : x)));
  }
  function add() {
    setNames((n) =>
      n.length >= MAX_PLAYERS ? n : [...n, `Player ${n.length + 1}`],
    );
  }
  function remove(i: number) {
    setNames((n) => (n.length <= 1 ? n : n.filter((_, j) => j !== i)));
  }

  const clean = names.map((n) => n.trim()).filter(Boolean);
  const canStart = clean.length >= 1;

  return (
    <Screen>
      <Title>Who's playing?</Title>
      <Subtitle>Audio: {sourceLabel}. Pass the phone between turns.</Subtitle>

      <View style={{ gap: space.sm }}>
        {names.map((name, i) => (
          <View key={i} style={styles.row}>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={(v) => update(i, v)}
              placeholder={`Player ${i + 1}`}
              placeholderTextColor={colors.textMuted}
              testID={`name-input-${i}`}
            />
            {names.length > 1 ? (
              <Pressable onPress={() => remove(i)} style={styles.remove}>
                <Text style={styles.removeText}>✕</Text>
              </Pressable>
            ) : null}
          </View>
        ))}
      </View>

      {names.length < MAX_PLAYERS ? (
        <Button title="+ Add player" variant="ghost" onPress={add} testID="add-player-btn" />
      ) : null}

      <Button
        title={canStart ? `Start with ${clean.length}` : "Add a player"}
        onPress={() => canStart && onStart(clean)}
        disabled={!canStart}
        testID="begin-btn"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.sm },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radius.md,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: space.md,
    paddingVertical: 12,
  },
  remove: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  removeText: { color: colors.textMuted, fontSize: 16 },
});
