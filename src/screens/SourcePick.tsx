import React, { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { colors, radius, space } from "../theme";
import { Button, Card, Screen, Subtitle, Title } from "../ui";
import { demoSource, type AudioSource } from "../audio";
import { TapStage } from "./TapStage";
import { saveSong, persistenceSupported } from "../songStore";

const g: any = globalThis as any;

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
  const [pendingBlob, setPendingBlob] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [calibMode, setCalibMode] = useState<"type" | "tap">("type");
  const [secondsText, setSecondsText] = useState("");

  // Persist (if we have the bytes) and hand the ready source up.
  function finalizeDrop(file: AudioSource, dropMs: number) {
    if (file.kind === "file" && pendingBlob) {
      saveSong(pendingBlob, { name: file.label, dropMs }).catch(() => {});
    }
    onReady({ ...file, dropMs });
  }

  function saveTypedSeconds(file: AudioSource) {
    const secs = parseFloat(secondsText.trim().replace(",", "."));
    if (!isFinite(secs) || secs <= 0) {
      setError("Enter the drop time in seconds, e.g. 12.08");
      return;
    }
    setError(null);
    finalizeDrop(file, Math.round(secs * 1000));
  }

  async function pickFile() {
    setError(null);
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: "audio/*",
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.length) return;
      const asset = res.assets[0];
      // On web, grab the actual bytes so we can persist them (load once).
      if (persistenceSupported) {
        try {
          setPendingBlob(await (await g.fetch(asset.uri)).blob());
        } catch {
          setPendingBlob(null);
        }
      }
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
    const file = pendingFile;

    // Primary: type the exact drop time in seconds (most precise).
    if (calibMode === "type") {
      return (
        <Screen>
          <Title>Set the drop time</Title>
          <Subtitle>
            {file.label}. Enter exactly how many seconds into the track the drum
            hits. This is saved, so you only do it once.
          </Subtitle>
          {error ? <Text style={styles.err}>{error}</Text> : null}
          <View style={styles.secRow}>
            <TextInput
              style={styles.secInput}
              value={secondsText}
              onChangeText={setSecondsText}
              keyboardType="decimal-pad"
              inputMode="decimal"
              placeholder="12.08"
              placeholderTextColor={colors.textMuted}
              onSubmitEditing={() => saveTypedSeconds(file)}
              testID="seconds-input"
            />
            <Text style={styles.secUnit}>seconds</Text>
          </View>
          <Button
            title="Save drop time"
            onPress={() => saveTypedSeconds(file)}
            testID="save-seconds-btn"
          />
          <Button
            title="Prefer to tap it live instead?"
            variant="ghost"
            onPress={() => {
              setError(null);
              setCalibMode("tap");
            }}
            testID="switch-to-tap-btn"
          />
          <Button title="Cancel" variant="ghost" onPress={() => setPendingFile(null)} />
        </Screen>
      );
    }

    // Fallback: tap live on the drop.
    return (
      <Screen>
        <Title>Tap the drop</Title>
        <Subtitle>
          {file.label}. Play it and tap right when the drum crashes back in.
        </Subtitle>
        <View style={{ flex: 1 }}>
          <TapStage
            source={file}
            mode="calibrate"
            dropMs={0}
            prompt="Mark the drop"
            onTap={(pos) => {
              if (pos == null) {
                setError("No tap detected — let's try again.");
                setPendingFile({ ...file });
              } else {
                finalizeDrop(file, Math.round(pos));
              }
            }}
          />
        </View>
        <Button
          title="Type the seconds instead"
          variant="ghost"
          onPress={() => setCalibMode("type")}
        />
        <Button title="Cancel" variant="ghost" onPress={() => setPendingFile(null)} />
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
  secRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  secInput: {
    flex: 1,
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radius.md,
    color: colors.text,
    fontSize: 24,
    fontWeight: "700",
    paddingHorizontal: space.md,
    paddingVertical: 14,
  },
  secUnit: { color: colors.textMuted, fontSize: 16 },
});
