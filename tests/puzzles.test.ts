// Every puzzle must be solvable, and none may be solved by its default settings. These tests catch tuning mistakes
// when the chemistry or the puzzle numbers change.
import { describe, expect, it } from "vitest";
import { CASES, FINALE } from "../src/cases";
import type { ConsoleSpec, DeduceSpec, PuzzleSpec, SimSpec } from "../src/game/types";

const puzzles: PuzzleSpec[] = [...CASES, FINALE].flatMap((c) => c.hotspots.flatMap((h) => (h.puzzle ? [h.puzzle] : [])));

/** Coarse grid search over a sim's controls (<= ~20 values each); stops at the first solution. */
function firstSolution(spec: SimSpec): Record<string, number> | null {
  const axes = spec.controls.map((c) => {
    const n = Math.round((c.max - c.min) / c.step);
    const stride = Math.max(1, Math.ceil(n / 19));
    const vals: number[] = [];
    for (let i = 0; i <= n; i += stride) vals.push(Number((c.min + i * c.step).toFixed(6)));
    return { id: c.id, vals };
  });
  const walk = (i: number, cur: Record<string, number>): Record<string, number> | null => {
    if (i === axes.length) return (spec.compute(cur).checks ?? []).every((k) => k.ok) ? { ...cur } : null;
    for (const v of axes[i].vals) {
      const hit = walk(i + 1, { ...cur, [axes[i].id]: v });
      if (hit) return hit;
    }
    return null;
  };
  return walk(0, {});
}

describe("puzzle ids", () => {
  it("are unique", () => {
    expect(new Set(puzzles.map((p) => p.id)).size).toBe(puzzles.length);
  });
});

describe.each(puzzles.filter((p): p is SimSpec => p.kind === "sim"))("sim puzzle $id: $title", (spec) => {
  it("has live readouts at its defaults", () => {
    const o = spec.compute(Object.fromEntries(spec.controls.map((c) => [c.id, c.value])));
    expect(o.readouts.length).toBeGreaterThan(0);
    for (const r of o.readouts) expect(r.value).not.toMatch(/NaN|undefined|Infinity/);
  });
  it("is not already solved at the defaults", () => {
    const o = spec.compute(Object.fromEntries(spec.controls.map((c) => [c.id, c.value])));
    if (o.checks?.length) expect(o.checks.every((k) => k.ok)).toBe(false);
  });
  it("has a solution when checks exist", () => {
    const o = spec.compute(Object.fromEntries(spec.controls.map((c) => [c.id, c.value])));
    if (o.checks?.length) expect(firstSolution(spec)).not.toBeNull();
  });
});

describe.each(puzzles.filter((p) => p.answer))("answer for $id: $title", (spec) => {
  it("is finite and the tolerance is tight enough to need real work", () => {
    const want = spec.answer!.expected();
    expect(Number.isFinite(want)).toBe(true);
    expect(spec.answer!.tol).toBeLessThan(Math.max(Math.abs(want), 1) * 0.1);
  });
});

describe.each(puzzles.filter((p): p is ConsoleSpec => p.kind === "console"))("console puzzle $id: $title", (spec) => {
  it("runs at its defaults without NaN", () => {
    const vals: Record<string, number | string> = {};
    for (const line of spec.code) for (const part of line) if (typeof part !== "string") vals[part.id] = part.value;
    const out = spec.run(vals);
    expect(out.lines.join("\n")).not.toMatch(/NaN|undefined/);
  });
});

describe.each(puzzles.filter((p): p is DeduceSpec => p.kind === "deduce"))("deduce puzzle $id: $title", (spec) => {
  it("has both correct and incorrect options", () => {
    expect(spec.options.some((o) => o.correct)).toBe(true);
    expect(spec.options.some((o) => !o.correct)).toBe(true);
  });
});

describe("hints", () => {
  it.each(puzzles)("puzzle $id has at least 2 hints", (spec) => expect(spec.hints.length).toBeGreaterThanOrEqual(2));
});
