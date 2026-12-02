// Wing 1 - The Carbonate Crypt. Teaches: carbonate species (Bjerrum), alkalinity vs pH, chemdose_ph, solvedose_ph,
// decarbonate_ph (CO2 stripping).
import { alpha0, alpha1, alpha2, chemdosePh, correctK, co2MgL, decarbonatePh, defineWater, solvedosePh, type Dose } from "../chem";
import type { Case, ChartSpec } from "../game/types";

const f = (v: number, d = 2) => v.toFixed(d);

// ---- 1a: Bjerrum plot --------------------------------------------------------------------------------------------------
const crypt = () => defineWater({ ph: 7, temp: 20, alk: 100, tds: 300 });
function bjerrum(ph: number, showIdeal: boolean): ChartSpec {
  const ks = crypt().ks;
  const ideal = correctK(20, 0);
  const curve = (fn: typeof alpha0, k: typeof ks) => Array.from({ length: 161 }, (_, i) => {
    const p = 4 + i * 0.05;
    return [p, fn(10 ** -p, k)] as [number, number];
  });
  const series: ChartSpec["series"] = [
    { name: "H₂CO₃* (CO₂)", color: "#ff7a90", points: curve(alpha0, ks) },
    { name: "HCO₃⁻", color: "#4fd8ff", points: curve(alpha1, ks) },
    { name: "CO₃²⁻", color: "#ffc857", points: curve(alpha2, ks) },
  ];
  if (showIdeal) series.push({ name: "HCO₃⁻ (ideal K)", color: "#4fd8ff", points: curve(alpha1, ideal), dash: true });
  return { xLabel: "pH", yLabel: "fraction of total carbonate", xmin: 4, xmax: 12, ymin: 0, ymax: 1.02, series, vlines: [{ x: ph, label: `pH ${f(ph, 2)}`, color: "#c4f1be" }] };
}
const bicarbPeakPh = () => {
  const ks = crypt().ks;
  let best = 4;
  let bv = 0;
  for (let p = 4; p <= 12; p += 0.005) {
    const a = alpha1(10 ** -p, ks);
    if (a > bv) {
      bv = a;
      best = p;
    }
  }
  return best;
};

// ---- 1b: aeration altar ------------------------------------------------------------------------------------------------
const altarWater = () => defineWater({ ph: 6.8, temp: 15, alk: 110, tds: 380 });
function altar(v: Record<string, number>) {
  const w = altarWater();
  const stripped = v.strip > 0 ? decarbonatePh(w, v.strip / 100) : { water: w, ph: w.ph, alk: 110 };
  const out = v.naoh > 0 ? chemdosePh(stripped.water, { naoh: v.naoh }) : { ...stripped, water: stripped.water };
  return { w, out, co2: co2MgL(out.water) };
}

// ---- 1c: solvedose console ---------------------------------------------------------------------------------------------
const consoleWater = () => defineWater({ ph: 6.9, temp: 15, alk: 50, tds: 150 });
const CHEMS = ["naoh", "caoh2", "na2co3", "nahco3"] as const;
const lowestDose = () => Math.min(...CHEMS.map((c) => solvedosePh(consoleWater(), 8.5, c)).filter((d) => Number.isFinite(d)));

export const case1: Case = {
  id: "1",
  number: 1,
  name: "The Carbonate Crypt",
  tagline: "Three sarcophagi: CO₂, bicarbonate, carbonate. Which one is awake at your pH?",
  fns: ["chemdose_ph", "solvedose_ph", "decarbonate_ph", "solvedose_alk"],
  seal: { name: "Seal of the Buffer", icon: "🧫" },
  theme: "crypt",
  intro: [
    { who: "SCADA", text: "Basement level. The old stabilization vault. Humidity: high. Temperature: not my problem." },
    { who: "Drip", text: "Three stone coffins. Carved on the lids: H₂CO₃, HCO₃⁻, CO₃²⁻. And all of them are slightly open." },
    { who: "Operator", text: "[Wall plaque] 'The same carbon, three disguises. Which disguise it wears depends on pH. Alkalinity is how much acid the carbon can absorb before the disguise changes.'" },
  ],
  outro: [
    { who: "Operator", text: "[Log] 'pH and alkalinity are not the same dial. Caustic moves both. Only stripping CO₂ moves pH while leaving alkalinity alone. That's why aeration towers exist.'" },
    { who: "SCADA", text: "Seal of the Buffer acquired. Next: the coagulation gallery. Smell the alum?" },
    { who: "Drip", text: "I don't have a nose. But yes." },
  ],
  hotspots: [
    {
      id: "plaque",
      label: "Weathered plaque",
      x: 14,
      y: 40,
      icon: "🪦",
      kind: "note",
      note: {
        title: "Plaque on the vault wall",
        body: "<p>HERE LIE THE THREE FORMS OF INORGANIC CARBON.</p><p>CO₂ ⇌ HCO₃⁻ ⇌ CO₃²⁻<br>Their boundaries are the <b>pKs</b>: where two forms are equal. Between the two boundaries, bicarbonate rules. Most drinking water lives there, which is why alkalinity ≈ [HCO₃⁻].</p>",
      },
    },
    {
      id: "bjerrum",
      label: "The three sarcophagi",
      x: 38,
      y: 62,
      icon: "⚰️",
      kind: "puzzle",
      puzzle: {
        kind: "sim",
        id: "1a",
        title: "The Three Sarcophagi (Bjerrum plot)",
        intro: "A carved relief shows how the three forms of carbon split up as pH changes. The door's keyhole is shaped like a peak.",
        goal: "Find the pH where bicarbonate (HCO₃⁻) is at its maximum share of the carbon. Enter it on the dial.",
        hints: [
          "Slide the pH marker. Watch the cyan HCO₃⁻ line rise to a single peak, then fall again.",
          "The peak sits halfway between the two crossing points (pK₁ and pK₂): where CO₂ = HCO₃⁻ and where HCO₃⁻ = CO₃²⁻.",
          "Turn on the dashed ideal curve: the real peak is slightly different because correct_k() shifted both constants. Use the solid line.",
        ],
        controls: [
          { id: "ph", label: "pH", min: 4, max: 12, step: 0.05, value: 7, unit: "" },
          { id: "ideal", label: "Overlay ideal-K curve", min: 0, max: 1, step: 1, value: 0, options: ["off", "on"] },
        ],
        compute: (v) => {
          const ks = crypt().ks;
          const h = 10 ** -v.ph;
          const a = [alpha0(h, ks), alpha1(h, ks), alpha2(h, ks)];
          const names = ["CO₂ (H₂CO₃*)", "bicarbonate", "carbonate"];
          const top = a.indexOf(Math.max(...a));
          return {
            readouts: [
              { label: "CO₂ share", value: `${f(a[0] * 100, 1)} %` },
              { label: "HCO₃⁻ share", value: `${f(a[1] * 100, 1)} %`, tone: a[1] > 0.995 ? "good" : undefined },
              { label: "CO₃²⁻ share", value: `${f(a[2] * 100, 1)} %` },
              { label: "Dominant form", value: names[top] },
            ],
            chart: bjerrum(v.ph, v.ideal === 1),
            note: `pK₁ = ${f(-Math.log10(ks.k1co3), 2)} and pK₂ = ${f(-Math.log10(ks.k2co3), 2)} in this water (20 °C, TDS 300 mg/L).`,
          };
        },
        answer: { prompt: "pH where bicarbonate peaks:", expected: bicarbPeakPh, tol: 0.15, decimals: 2 },
        learned: {
          title: "Carbonate speciation and why ~pH 8.3 is special",
          body:
            "<p>Dissolved inorganic carbon exists as CO₂, HCO₃⁻ or CO₃²⁻. The α fractions come straight from the corrected constants (<code>K′₁</code>, <code>K′₂</code>) and [H⁺]. Bicarbonate peaks at pH ≈ (pK₁ + pK₂)/2, near 8.3: the phenolphthalein end point of an alkalinity titration.</p><p>Because tidywater corrects K for temperature and ionic strength, the crossing points move with your water, as the dashed ideal curve showed.</p>",
          fns: ["define_water"],
          code: "water <- define_water(ph = 7, temp = 20, alk = 100, tds = 300)\nwater@hco3   # mol/L bicarbonate\nwater@h2co3  # mol/L dissolved CO2",
        },
      },
    },
    {
      id: "altar",
      label: "Aeration altar",
      x: 66,
      y: 56,
      icon: "💨",
      kind: "puzzle",
      requires: ["puzzle:1a"],
      lockedMsg: "A stone slab covers the altar. Its inscription needs the peak of the bicarbonate...",
      puzzle: {
        kind: "sim",
        id: "1b",
        title: "The Aeration Altar",
        intro: "Groundwater is pumped through the altar: pH 6.8, alkalinity 110 mg/L, heavy with dissolved CO₂. The customer-facing limit is pH 7.9-8.3 and the Operator's note says: 'Do NOT push alkalinity past 115, the scale rule will trip.'",
        goal: "Reach pH 7.9-8.3 with finished alkalinity ≤ 115 mg/L as CaCO₃. Two tools: an air stripper and caustic soda.",
        hints: [
          "Try caustic alone first. It raises pH, but look at what it does to alkalinity.",
          "Caustic adds alkalinity (OH⁻ converts CO₂ into HCO₃⁻). To raise pH WITHOUT adding alkalinity, you have to remove the acid: CO₂.",
          "Strip most of the CO₂ (≈ 95 %). Then a gram or two of caustic polishes the pH. Keep the final alkalinity ≤ 115.",
        ],
        controls: [
          { id: "strip", label: "Air stripper: CO₂ removed", min: 0, max: 99, step: 1, value: 0, unit: "%" },
          { id: "naoh", label: "Caustic soda (NaOH)", min: 0, max: 40, step: 0.5, value: 0, unit: "mg/L" },
        ],
        compute: (v) => {
          const { out, co2 } = altar(v);
          const phOk = out.ph >= 7.9 && out.ph <= 8.3;
          const alkOk = out.alk <= 115;
          return {
            readouts: [
              { label: "pH", value: f(out.ph, 2), tone: phOk ? "good" : "bad" },
              { label: "Alkalinity", value: `${f(out.alk, 1)} mg/L`, sub: "as CaCO₃", tone: alkOk ? "good" : "bad" },
              { label: "Dissolved CO₂", value: `${f(co2, 1)} mg/L` },
            ],
            checks: [
              { label: "pH between 7.9 and 8.3", ok: phOk },
              { label: "Alkalinity ≤ 115 mg/L as CaCO₃", ok: alkOk },
            ],
            rCode: `water %>%\n  decarbonate_ph(co2_removed = ${f(v.strip / 100, 2)}) %>%   # fraction of CO2 stripped\n  chemdose_ph(naoh = ${v.naoh})   # mg/L as NaOH`,
          };
        },
        learned: {
          title: "pH and alkalinity are different dials",
          body:
            "<p><b>Alkalinity</b> is the acid-neutralizing capacity: conserved when you add or remove CO₂. <b>pH</b> is the [H⁺] balance. Caustic raises <i>both</i> (every mmol of OH⁻ becomes alkalinity). Air stripping removes dissolved CO₂, which raises pH while alkalinity stays put.</p><p><code>decarbonate_ph()</code> is literally <code>chemdose_ph()</code> with a negative CO₂ dose. Doses in tidywater are in mg/L of the full chemical, and every dose also adds its counter-ions to TDS, so ionic strength and K update after each step.</p>",
          fns: ["decarbonate_ph", "chemdose_ph"],
          code: "water <- define_water(ph = 6.8, temp = 15, alk = 110, tds = 380)\nwater %>%\n  decarbonate_ph(co2_removed = 0.95) %>%\n  chemdose_ph(naoh = 1)",
        },
      },
    },
    {
      id: "dosing",
      label: "Dosing console",
      x: 87,
      y: 62,
      icon: "💻",
      kind: "puzzle",
      requires: ["puzzle:1b"],
      lockedMsg: "A cold console, no power. The altar's brass lever might be a power switch...",
      puzzle: {
        kind: "console",
        id: "1c",
        title: "The Dosing Console",
        intro: "The old console asks for a target pH and a chemical, and promises to solve for the dose. Chemicals in the cabinet: caustic soda, lime, soda ash, sodium bicarbonate.",
        goal: "Raise this soft water from pH 6.9 to 8.5. Find which chemical needs the smallest dose in mg/L, and enter that dose.",
        hints: [
          "Change the chemical in the drop-down and Run each one. solvedose_ph() returns the dose in mg/L of the chemical as you named it.",
          "One chemical cannot reach pH 8.5 at all: tidywater says so with a warning and returns NA. Bicarbonate is a buffer, not a base.",
          "mg/L is not the same as equivalents. Compare the doses: lime (Ca(OH)₂) has two hydroxides per formula, so it wins on mass (but adds hardness).",
        ],
        code: [
          ["library(tidywater)"],
          ["water <- define_water(ph = 6.9, temp = 15, alk = 50, tds = 150)"],
          ["solvedose_ph(water, target_ph = ", { id: "target", kind: "num", value: 8.5, width: 4 }, ", chemical = \"", { id: "chem", kind: "select", value: "naoh", options: [...CHEMS] }, "\")"],
        ],
        run: (v) => {
          const target = Number(v.target);
          const chem = String(v.chem) as keyof Dose;
          const dose = solvedosePh(consoleWater(), target, chem);
          if (!Number.isFinite(dose)) return { lines: ["[1] NA"], warnings: ['Target pH cannot be reached with the selected chemical; "NA" returned.'] };
          const after = chemdosePh(consoleWater(), { [chem]: dose });
          return { lines: [`[1] ${dose}`, `# check: chemdose_ph(water, ${chem} = ${dose}) -> pH ${f(after.ph, 2)}, alk ${f(after.alk, 1)} mg/L as CaCO3`] };
        },
        answer: { prompt: "Smallest dose that reaches pH 8.5:", expected: lowestDose, tol: 0.3, unit: "mg/L", decimals: 1 },
        learned: {
          title: "solvedose_ph(): let R do the root-finding",
          body:
            "<p><code>solvedose_ph()</code> runs <code>chemdose_ph()</code> inside a root-finder until the target pH is hit. It returns <b>mg/L of the chemical as named</b>, rounded to 0.1. Watch for NA: a chemical that can't reach the target (e.g. bicarbonate for pH 8.5) is reported with a warning, never silently.</p><p>Comparing chemicals on mass alone is misleading: equivalent weight, strength, side effects (hardness from lime, TDS from soda ash) and cost all matter. Which is why you also have <code>solvecost_chem()</code>.</p>",
          fns: ["solvedose_ph", "chemdose_ph", "solvedose_alk"],
          code: "water <- define_water(ph = 6.9, temp = 15, alk = 50, tds = 150)\nsolvedose_ph(water, target_ph = 8.5, chemical = \"caoh2\")\nsolvedose_ph(water, target_ph = 8.5, chemical = \"naoh\")",
        },
      },
    },
    { id: "door", label: "Stairs up", x: 93, y: 40, icon: "🪜", kind: "exit", requires: ["puzzle:1c"], lockedMsg: "The stairwell door is sealed. The console is still blinking." },
  ],
};
