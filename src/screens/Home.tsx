import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, space } from "../theme";
import { Button, Title, Subtitle, Card } from "../ui";

export function Home({
  onStart,
  savedSong,
  onChangeSong,
}: {
  onStart: () => void;
  savedSong?: string | null;
  onChangeSong?: () => void;
}) {
  return (
    <ScrollView
      contentContainerStyle={styles.container}
      style={{ backgroundColor: colors.bg }}
    >
      <View style={{ gap: space.xs }}>
        <Text style={styles.kicker}>THE</Text>
        <Title>Whitney Challenge</Title>
        <Subtitle>
          One song. One pause. One drum beat. Tap the exact instant it drops —
          closest wins.
        </Subtitle>
      </View>

      <Card>
        <Text style={styles.h}>How it works</Text>
        <Text style={styles.li}>1 · Add your players.</Text>
        <Text style={styles.li}>2 · Music plays and holds on the pause.</Text>
        <Text style={styles.li}>
          3 · Tap the screen the moment the drum crashes back in.
        </Text>
        <Text style={styles.li}>4 · Pass the phone. Closest tap takes it.</Text>
      </Card>

      <Card>
        <Text style={styles.h}>Why it's hard</Text>
        <Text style={styles.li}>
          The drum re-enters slightly off the beat you expect — the song's
          arranger placed it that way on purpose. Even drummers whiff it.
        </Text>
      </Card>

      {savedSong ? (
        <Card style={{ borderColor: colors.gold }}>
          <Text style={styles.h}>Your song is loaded</Text>
          <Text style={styles.li} numberOfLines={1}>
            🎵 {savedSong}
          </Text>
          <Text style={[styles.li, { color: colors.textMuted, fontSize: 13 }]}>
            Set up once, remembered on this device — no reloading or re-timing.
          </Text>
        </Card>
      ) : null}

      <Button title="Start" onPress={onStart} testID="start-btn" />
      {savedSong && onChangeSong ? (
        <Button
          title="Change song"
          variant="ghost"
          onPress={onChangeSong}
          testID="change-song-btn"
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: space.lg,
    paddingTop: space.xl * 1.6,
    gap: space.lg,
    minHeight: "100%",
    justifyContent: "center",
  },
  kicker: { color: colors.gold, fontWeight: "800", letterSpacing: 4, fontSize: 13 },
  h: { color: colors.gold, fontSize: 16, fontWeight: "800", marginBottom: space.xs },
  li: { color: colors.text, fontSize: 15, lineHeight: 23 },
});
