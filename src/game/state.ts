// Game state with localStorage persistence (wrapped in try/catch: storage can be blocked, e.g. in private windows).

export interface SaveData {
  flags: string[]; // "puzzle:0a", "note:ledger", "case:0", "seen:prologue", ...
  /** stars earned per puzzle (3 = no hints used) */
  stars: Record<string, number>;
  hintsUsed: Record<string, number>;
  achievements: string[];
  /** Notebook entries in the order they were learned */
  learned: { puzzle: string; case: string }[];
}

const KEY = "tidywater-escape-save-v1";
const fresh = (): SaveData => ({ flags: [], stars: {}, hintsUsed: {}, achievements: [], learned: [] });

let data: SaveData = load();
const listeners = new Set<() => void>();

function load(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh(), ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return fresh();
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export const state = {
  get: () => data,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  has: (flag: string) => data.flags.includes(flag),
  hasAll: (flags: string[] = []) => flags.every((f) => data.flags.includes(f)),
  set(flag: string) {
    if (!data.flags.includes(flag)) {
      data.flags.push(flag);
      save();
    }
  },
  /** Use a hint on a puzzle; returns the new hint count. */
  useHint(puzzleId: string) {
    data.hintsUsed[puzzleId] = (data.hintsUsed[puzzleId] ?? 0) + 1;
    save();
    return data.hintsUsed[puzzleId];
  },
  hints: (puzzleId: string) => data.hintsUsed[puzzleId] ?? 0,
  solve(puzzleId: string, caseId: string) {
    const stars = Math.max(1, 3 - (data.hintsUsed[puzzleId] ?? 0));
    if (!data.flags.includes(`puzzle:${puzzleId}`)) {
      data.flags.push(`puzzle:${puzzleId}`);
      data.stars[puzzleId] = stars;
      data.learned.push({ puzzle: puzzleId, case: caseId });
    }
    save();
    return stars;
  },
  achieve(id: string) {
    if (data.achievements.includes(id)) return false;
    data.achievements.push(id);
    save();
    return true;
  },
  totalStars: () => Object.values(data.stars).reduce((a, b) => a + b, 0),
  reset() {
    data = fresh();
    save();
  },
};

/** Ranks reward clarity (stars): the fewer hints you burn, the clearer the water. */
export const RANKS = [
  { min: 0, name: "Murky Droplet" },
  { min: 6, name: "Cloudy Condensate" },
  { min: 14, name: "Turbid Trainee" },
  { min: 22, name: "Filtered Apprentice" },
  { min: 30, name: "Crystal Clear" },
];
export function rankFor(stars: number) {
  return [...RANKS].reverse().find((r) => stars >= r.min)!;
}
