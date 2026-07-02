import { test } from "node:test";
import assert from "node:assert/strict";
import {
  scoreTap,
  rankPlayers,
  WINDOWS,
  FOUL_BEFORE_MS,
  type PlayerResult,
} from "./timing.ts";

test("scoreTap grades by absolute distance", () => {
  assert.equal(scoreTap(0).grade, "perfect");
  assert.equal(scoreTap(WINDOWS.perfect).grade, "perfect"); // boundary inclusive
  assert.equal(scoreTap(WINDOWS.perfect + 1).grade, "great");
  assert.equal(scoreTap(WINDOWS.great).grade, "great");
  assert.equal(scoreTap(WINDOWS.great + 1).grade, "good");
  assert.equal(scoreTap(WINDOWS.good).grade, "good");
  assert.equal(scoreTap(WINDOWS.good + 1).grade, "miss");
});

test("scoreTap is symmetric for early vs late", () => {
  assert.equal(scoreTap(-50).grade, scoreTap(50).grade);
  assert.equal(scoreTap(-50).direction, "early");
  assert.equal(scoreTap(50).direction, "late");
  assert.equal(scoreTap(0).direction, "onTime");
});

test("scoreTap flags jumping the gun as a foul", () => {
  assert.equal(scoreTap(-(FOUL_BEFORE_MS + 1)).grade, "foul");
  assert.equal(scoreTap(-(FOUL_BEFORE_MS + 1)).direction, "early");
  // A large LATE delta is an honest miss, not a foul.
  assert.equal(scoreTap(FOUL_BEFORE_MS + 500).grade, "miss");
});

test("scoreTap handles no-tap / NaN", () => {
  assert.equal(scoreTap(null).deltaMs, null);
  assert.equal(scoreTap(null).grade, "miss");
  assert.equal(scoreTap(null).label, "No tap");
  assert.equal(scoreTap(NaN).deltaMs, null);
});

test("labels read sensibly", () => {
  assert.equal(scoreTap(0).label, "PERFECT");
  assert.match(scoreTap(45).label, /\+45 ms late/);
  assert.match(scoreTap(-45).label, /-45 ms early/);
  assert.equal(scoreTap(-2000).label, "Jumped early");
});

test("rankPlayers: closest tap wins", () => {
  const results: PlayerResult[] = [
    { name: "Ada", score: scoreTap(120) },
    { name: "Bea", score: scoreTap(-20) }, // closest
    { name: "Cyd", score: scoreTap(90) },
  ];
  const ranked = rankPlayers(results);
  assert.equal(ranked[0].name, "Bea");
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[0].isWinner, true);
  assert.equal(ranked[1].name, "Cyd");
  assert.equal(ranked[2].name, "Ada");
  assert.equal(ranked.filter((r) => r.isWinner).length, 1);
});

test("rankPlayers: fouls and no-taps sink below real attempts", () => {
  const results: PlayerResult[] = [
    { name: "Foul", score: scoreTap(-2000) }, // jumped gun
    { name: "NoTap", score: scoreTap(null) },
    { name: "Real", score: scoreTap(300) }, // honest miss, still an attempt
  ];
  const ranked = rankPlayers(results);
  assert.equal(ranked[0].name, "Real");
  assert.equal(ranked[0].isWinner, true);
  assert.equal(ranked[1].name, "Foul");
  assert.equal(ranked[2].name, "NoTap");
});

test("rankPlayers: exact ties are co-winners with shared rank", () => {
  const results: PlayerResult[] = [
    { name: "P1", score: scoreTap(40) },
    { name: "P2", score: scoreTap(-40) }, // same |delta|
    { name: "P3", score: scoreTap(100) },
  ];
  const ranked = rankPlayers(results);
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[1].rank, 1); // shared
  assert.equal(ranked[2].rank, 3);
  assert.equal(ranked.filter((r) => r.isWinner).length, 2);
});

test("rankPlayers: does not mutate input", () => {
  const results: PlayerResult[] = [
    { name: "A", score: scoreTap(100) },
    { name: "B", score: scoreTap(10) },
  ];
  const snapshot = results.map((r) => r.name);
  rankPlayers(results);
  assert.deepEqual(
    results.map((r) => r.name),
    snapshot,
  );
});
