/**
 * Pure timing/scoring logic for The Whitney Challenge.
 *
 * No React Native imports here on purpose: everything is a pure function so it
 * can be unit-tested with `node --test` and reused across screens.
 *
 * A "tap" is scored by how far (in ms) it lands from the drop:
 *   deltaMs < 0  => early,  deltaMs > 0 => late,  deltaMs === 0 => dead on.
 */

export type Grade = "perfect" | "great" | "good" | "miss" | "foul";
export type Direction = "early" | "late" | "onTime";

/** Scoring windows in milliseconds (|delta| <= window). Tunable. */
export const WINDOWS = {
  perfect: 30,
  great: 80,
  good: 150,
} as const;

/**
 * Tapping this many ms *before* the drop counts as jumping the gun (a foul) —
 * you reacted to the pause, not the beat. Fouls don't rank against real taps.
 */
export const FOUL_BEFORE_MS = 600;

export interface Score {
  /** Signed offset from the drop in ms; null when there was no tap. */
  deltaMs: number | null;
  /** |deltaMs|; null when there was no tap. */
  absMs: number | null;
  grade: Grade;
  direction: Direction;
  /** Short human label, e.g. "PERFECT", "+45 ms late", "Jumped early". */
  label: string;
}

const NO_TAP: Score = {
  deltaMs: null,
  absMs: null,
  grade: "miss",
  direction: "onTime",
  label: "No tap",
};

function directionOf(deltaMs: number): Direction {
  if (deltaMs === 0) return "onTime";
  return deltaMs < 0 ? "early" : "late";
}

function gradeLabel(grade: Grade, deltaMs: number, dir: Direction): string {
  if (grade === "foul") return "Jumped early";
  if (grade === "perfect") return "PERFECT";
  const signed = `${deltaMs > 0 ? "+" : ""}${Math.round(deltaMs)} ms`;
  const suffix = dir === "onTime" ? "" : ` ${dir}`;
  const tier =
    grade === "great" ? "Great" : grade === "good" ? "Good" : "Miss";
  return `${tier} · ${signed}${suffix}`;
}

/**
 * Score a single tap.
 * @param deltaMs signed ms from the drop, or null if the player never tapped.
 */
export function scoreTap(deltaMs: number | null): Score {
  if (deltaMs === null || Number.isNaN(deltaMs)) return { ...NO_TAP };

  const abs = Math.abs(deltaMs);
  const dir = directionOf(deltaMs);

  // Jumping the gun well before the drop is a foul, not a near-miss.
  if (deltaMs < -FOUL_BEFORE_MS) {
    return {
      deltaMs,
      absMs: abs,
      grade: "foul",
      direction: dir,
      label: gradeLabel("foul", deltaMs, dir),
    };
  }

  let grade: Grade;
  if (abs <= WINDOWS.perfect) grade = "perfect";
  else if (abs <= WINDOWS.great) grade = "great";
  else if (abs <= WINDOWS.good) grade = "good";
  else grade = "miss";

  return {
    deltaMs,
    absMs: abs,
    grade,
    direction: dir,
    label: gradeLabel(grade, deltaMs, dir),
  };
}

export interface PlayerResult {
  name: string;
  score: Score;
}

export interface RankedPlayer extends PlayerResult {
  /** 1-based finishing position. */
  rank: number;
  isWinner: boolean;
}

/**
 * Rank a completed round. Closest tap wins.
 *
 * Order: real attempts (by |delta| ascending) first, then fouls, then no-taps.
 * Ties on |delta| among real attempts share the rank and can be co-winners.
 */
export function rankPlayers(results: PlayerResult[]): RankedPlayer[] {
  const tier = (s: Score): number =>
    s.deltaMs === null ? 2 : s.grade === "foul" ? 1 : 0;

  const sorted = [...results].sort((a, b) => {
    const ta = tier(a.score);
    const tb = tier(b.score);
    if (ta !== tb) return ta - tb;
    const aa = a.score.absMs ?? Infinity;
    const ba = b.score.absMs ?? Infinity;
    return aa - ba;
  });

  // A real attempt with the minimum |delta| wins (co-winners on exact ties).
  const realAttempts = sorted.filter((r) => tier(r.score) === 0);
  const bestAbs =
    realAttempts.length > 0 ? realAttempts[0].score.absMs! : null;

  let lastRank = 0;
  let lastKey = "";
  return sorted.map((r, i) => {
    const key = `${tier(r.score)}:${r.score.absMs ?? "x"}`;
    const rank = key === lastKey ? lastRank : i + 1;
    lastRank = rank;
    lastKey = key;
    return {
      ...r,
      rank,
      isWinner:
        bestAbs !== null &&
        tier(r.score) === 0 &&
        r.score.absMs === bestAbs,
    };
  });
}
