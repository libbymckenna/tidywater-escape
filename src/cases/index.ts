import type { Case, Line, SealedWing } from "../game/types";
import { case0 } from "./case0";
import { case1 } from "./case1";
import { case2 } from "./case2";
import { case3 } from "./case3";
import { finale } from "./finale";

/** Playable wings, in the order the plant's water flows. */
export const CASES: Case[] = [case0, case1, case2, case3];
export const FINALE = finale;

/** Wings that are mapped out but not built yet: shown padlocked on the plant map. */
export const SEALED: SealedWing[] = [
  { number: 4, name: "The Chlorine Chamber", tagline: "A disinfectant that vanishes on schedule.", fns: ["solvect_chlorine", "chemdose_chlordecay", "chemdose_chloramine", "chemdose_dbp"] },
  { number: 5, name: "The Corrosion Cellar", tagline: "Lead is patient. So is the pipe.", fns: ["calculate_corrosion", "dissolve_pb", "dissolve_cu"] },
  { number: 6, name: "The Blend Basin", tagline: "Two waters walk in. One answer walks out.", fns: ["blend_waters", "balance_ions", "ozonate_bromate", "pac_toc"] },
];

export const PROLOGUE: Line[] = [
  { who: "Narrator", text: "Plant Nine has not treated a drop of water since the Incident. Three years of dust. One light still blinking on the SCADA panel." },
  { who: "SCADA", text: "Intake pump 3 reports an unauthorized sample in the raw water channel. Please identify yourself." },
  { who: "Drip", text: "I'm... a droplet? I don't remember how I got here. Is this a treatment plant?" },
  { who: "SCADA", text: "You are Sample 0, the last sample retained in this facility. Protocol: Sample 0 may leave through the Distribution Gate only after being shown to be safe to drink." },
  { who: "Drip", text: "Shown by who?" },
  { who: "SCADA", text: "By you. Every wing of this plant holds a seal. Each seal needs the chemistry behind it to be understood, not guessed. The previous Operator did not finish her audit." },
  { who: "Narrator", text: "On the intake bench, an open logbook. The last entry is smudged: 'Don't trust my numbers.'" },
];

export const ACHIEVEMENTS: Record<string, { name: string; text: string }> = {
  first: { name: "First Drip", text: "Solved your first puzzle." },
  clear: { name: "Crystal Clear", text: "Solved a puzzle without using any hints." },
  ghost: { name: "Ghostbuster", text: "Cleared the Ghost in the Ledger." },
  buffer: { name: "Buffer Overflow", text: "Cleared the Carbonate Crypt." },
  floc: { name: "Floc Detective", text: "Cleared the Floc Affair." },
  carbon: { name: "Black Pearl", text: "Cleared the Carbon Vault." },
  gate: { name: "Out the Gate", text: "Reconstructed the Incident and walked out." },
};
