// Data model for the game. Cases, rooms and puzzles are plain data so new wings can be added without touching the UI.

export type Speaker = "SCADA" | "Operator" | "Drip" | "Narrator";
export interface Line {
  who: Speaker;
  text: string;
}

/** What the player has learned from a puzzle: shown as a "case file update" and stored in the Notebook. */
export interface Learned {
  title: string;
  body: string; // HTML allowed
  /** tidywater functions this teaches (shown as chips and unlocked in the Script Book) */
  fns: string[];
  code?: string; // an R snippet that reproduces the puzzle's key calculation
}

export interface PuzzleBase {
  id: string;
  title: string;
  /** Short story framing shown above the puzzle */
  intro: string;
  /** What the player must do */
  goal: string;
  hints: string[];
  learned: Learned;
  /** Optional code lock: after the sim/console works, the player must type a number. */
  answer?: Answer;
}

export interface Answer {
  prompt: string;
  /** Computed lazily so the answer always comes from the chemistry engine, never from a hard-coded constant. */
  expected: () => number;
  /** absolute tolerance */
  tol: number;
  unit?: string;
  decimals?: number;
}

// ---- Sim: sliders + live readouts (+ optional chart) --------------------------------------------------------------

export interface Control {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  unit?: string;
  /** shown under the slider */
  note?: string;
  /** render as a pick-list instead of a slider (value indexes into options) */
  options?: string[];
}

export interface Readout {
  label: string;
  value: string;
  sub?: string;
  tone?: "good" | "bad" | "warn";
}
export interface Check {
  label: string;
  ok: boolean;
}
export interface Series {
  name: string;
  color: string;
  points: [number, number][];
  dash?: boolean;
}
export interface ChartSpec {
  xLabel: string;
  yLabel: string;
  xmin: number;
  xmax: number;
  ymin: number;
  ymax: number;
  series: Series[];
  vlines?: { x: number; label: string; color?: string }[];
  hlines?: { y: number; label: string; color?: string }[];
  logY?: boolean;
}
export interface SimOut {
  readouts: Readout[];
  checks?: Check[];
  chart?: ChartSpec;
  /** the R call that would reproduce what the sliders are doing */
  rCode?: string;
  note?: string;
}
export interface SimSpec extends PuzzleBase {
  kind: "sim";
  controls: Control[];
  compute: (v: Record<string, number>) => SimOut;
  /** When true the lock button needs every check to pass. Pure code-entry puzzles may omit checks. */
  lockLabel?: string;
}

// ---- Console: edit the arguments of an R call, run it, read the output --------------------------------------------

export type CodePart = string | { id: string; kind: "num" | "select"; value: number | string; options?: string[]; width?: number };
export interface ConsoleOut {
  lines: string[]; // printed output
  warnings?: string[];
  vars?: Record<string, number>;
}
export interface ConsoleSpec extends PuzzleBase {
  kind: "console";
  code: CodePart[][]; // lines of code made of static text and editable inputs
  run: (v: Record<string, number | string>) => ConsoleOut;
  answer: Answer;
}

// ---- Deduce: case-file detective work ----------------------------------------------------------------------------

export interface DeduceOption {
  id: string;
  title: string;
  body: string; // HTML
  correct: boolean;
  /** shown if the player picks this and it's wrong (or leaves it unchecked and it's right) */
  why: string;
}
export interface DeduceSpec extends PuzzleBase {
  kind: "deduce";
  mode: "single" | "multi";
  prompt: string;
  options: DeduceOption[];
}

export type PuzzleSpec = SimSpec | ConsoleSpec | DeduceSpec;

// ---- World ---------------------------------------------------------------------------------------------------------

export type Theme = "intake" | "crypt" | "floc" | "carbon" | "gate";

export interface Hotspot {
  id: string;
  label: string;
  /** position in percent of the scene */
  x: number;
  y: number;
  icon: string;
  kind: "note" | "puzzle" | "exit";
  /** flags that must be set before this hotspot works (e.g. "puzzle:0a", "note:lens") */
  requires?: string[];
  lockedMsg?: string;
  note?: { title: string; body: string };
  puzzle?: PuzzleSpec;
}

export interface Case {
  id: string;
  number: number;
  name: string;
  tagline: string;
  fns: string[];
  seal: { name: string; icon: string };
  theme: Theme;
  intro: Line[];
  outro: Line[];
  hotspots: Hotspot[];
}

export interface SealedWing {
  number: number;
  name: string;
  tagline: string;
  fns: string[];
}
