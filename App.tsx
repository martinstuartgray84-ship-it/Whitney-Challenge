import React, { useEffect, useState } from "react";
import { SafeAreaView, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { setAudioModeAsync } from "expo-audio";
import { colors } from "./src/theme";
import { Home } from "./src/screens/Home";
import { SourcePick } from "./src/screens/SourcePick";
import { Setup } from "./src/screens/Setup";
import { Round } from "./src/screens/Round";
import { Results } from "./src/screens/Results";
import type { AudioSource } from "./src/audio";
import type { PlayerResult, Score } from "./src/timing";
import { loadSavedSong, clearSavedSong } from "./src/songStore";

type Screen = "home" | "source" | "setup" | "round" | "results";

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [source, setSource] = useState<AudioSource | null>(null);
  const [players, setPlayers] = useState<string[]>([]);
  const [results, setResults] = useState<PlayerResult[]>([]);
  const [index, setIndex] = useState(0);
  const [booted, setBooted] = useState(false);

  // Play through the iOS silent switch and keep audio active.
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  // Auto-load a previously saved song (one-time setup persists on-device).
  useEffect(() => {
    loadSavedSong()
      .then((saved) => {
        if (saved) {
          setSource({
            kind: "file",
            label: saved.meta.name,
            uri: saved.uri,
            dropMs: saved.meta.dropMs,
          });
        }
      })
      .catch(() => {})
      .finally(() => setBooted(true));
  }, []);

  // A ready-to-play saved song = a file source with a known drop time.
  const savedSong =
    source && source.kind === "file" && source.dropMs != null
      ? source.label
      : null;

  async function changeSong() {
    await clearSavedSong().catch(() => {});
    setSource(null);
    setScreen("source");
  }

  function beginGame(names: string[]) {
    setPlayers(names);
    setResults([]);
    setIndex(0);
    setScreen("round");
  }

  function completeTurn(score: Score) {
    const next = [...results, { name: players[index], score }];
    setResults(next);
    if (index + 1 >= players.length) {
      setScreen("results");
    } else {
      setIndex(index + 1);
    }
  }

  function playAgain() {
    setResults([]);
    setIndex(0);
    setScreen("round");
  }

  const dropMs = source?.dropMs ?? 0;

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      {!booted && <View style={styles.root} />}

      {booted && screen === "home" && (
        <Home
          savedSong={savedSong}
          onStart={() => setScreen(savedSong ? "setup" : "source")}
          onChangeSong={changeSong}
        />
      )}

      {screen === "source" && (
        <SourcePick
          onReady={(s) => {
            setSource(s);
            setScreen("setup");
          }}
        />
      )}

      {screen === "setup" && source && (
        <Setup sourceLabel={source.label} onStart={beginGame} />
      )}

      {screen === "round" && source && players.length > 0 && (
        <Round
          key={index}
          source={source}
          dropMs={dropMs}
          playerName={players[index]}
          playerIndex={index}
          total={players.length}
          isLast={index + 1 >= players.length}
          onComplete={completeTurn}
        />
      )}

      {screen === "results" && (
        <Results
          results={results}
          onPlayAgain={playAgain}
          onHome={() => setScreen("home")}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
