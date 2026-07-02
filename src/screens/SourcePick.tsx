import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { colors, space } from "../theme";
import { Button, Card, Screen, Subtitle, Title } from "../ui";
import { demoSource, type AudioSource } from "../audio";
import { TapStage } from "./TapStage";

/**
 * Pick the audio: the built-in demo clip, or the player's own song file.
 * For a file we run a one-tap calibration so scoring locks to the real drop.
 */
export function SourcePick({
  onReady,
}: {
  onReady: (source: AudioSource) => void;
}) {
  const [pendingFile, setPendingFile] = useState<AudioSource | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pickFile() {
    setError(null);
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: "audio/*",
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.length) return;
      const asset = res.assets[0];
      setPendingFile({
        kind: "file",
        label: asset.name ?? "Your song",
        uri: asset.uri,
        dropMs: null, // set by calibration
      });
    } catch (e: any) {
      setError("Couldn't open that file. Try another.");
    }
  }

  // Calibration screen for a freshly picked file.
  if (pendingFile && pendingFile.kind === "file" && pendingFile.dropMs == null) {
    return (
      <Screen>
        <Title>Calibrate the drop</Title>
        <Subtitle>
          {pendingFile.label}. Play it and tap right when the drum crashes back
          in. That one tap sets the target for every round.
        </Subtitle>
        <View style={{ flex: 1 }}>
          <TapStage
            source={pendingFile}
            mode="calibrate"
            dropMs={0}
            prompt="Mark the drop"
            onTap={(pos) => {
              if (pos == null) {
                setError("No tap detected — let's try calibrating again.");
                setPendingFile({ ...pendingFile });
              } else {
                onReady({ ...pendingFile, dropMs: Math.round(pos) });
              }
            }}
          />
        </View>
        <Button
          title="Cancel"
          variant="ghost"
          onPress={() => setPendingFile(null)}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <Title>Choose the audio</Title>
      {error ? <Text style={styles.err}>{error}</Text> : null}

      <Card>
        <Text style={styles.h}>Your song (real deal)</Text>
        <Text style={styles.body}>
          Load a song file you own. It plays the actual recording, and a quick
          calibration locks scoring to the real drop (±~30 ms). Nothing
          copyrighted ships in the app.
        </Text>
        <Button title="Load a song file" onPress={pickFile} testID="load-file-btn" />
      </Card>

      <Card>
        <Text style={styles.h}>Demo clip (instant)</Text>
        <Text style={styles.body}>
          A royalty-free stand-in that recreates the pause-and-drop. No setup —
          great for a quick game or learning the timing.
        </Text>
        <Button
          title="Use demo clip"
          variant="ghost"
          onPress={() => onReady(demoSource())}
          testID="use-demo-btn"
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  h: { color: colors.gold, fontSize: 17, fontWeight: "800" },
  body: { color: colors.textMuted, fontSize: 14, lineHeight: 21, marginBottom: space.xs },
  err: { color: colors.danger, fontSize: 14 },
});
