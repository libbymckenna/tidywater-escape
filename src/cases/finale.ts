// The Distribution Gate - capstone. The player reconstructs the Incident using everything from wings 0-3.
import { chemdosePh, defineWater, solvedosePh } from "../chem";
import type { Case } from "../game/types";

const TARGET = 8.2;
const BASE = { ph: 7.0, temp: 10, alk: 40 };
const idealDose = () => solvedosePh(defineWater({ ...BASE, tds: 0, ideal: true }), TARGET, "naoh");
const actualPh = (tds: number) => chemdosePh(defineWater({ ...BASE, tds }), { naoh: idealDose() }).ph;

export const finale: Case = {
  id: "gate",
  number: 99,
  name: "The Distribution Gate",
  tagline: "Reconstruct the Incident. Then walk out.",
  fns: ["define_water", "solvedose_ph", "chemdose_ph", "correct_k"],
  seal: { name: "Key of the Gate", icon: "🔑" },
  theme: "gate",
  intro: [
    { who: "SCADA", text: "Four seals recognized. The Gate's interlock panel is... open. I did not do that." },
    { who: "Drip", text: "There's a log taped to the panel. It's the night of the Incident." },
    { who: "Operator", text: "[Interlock log] 'Setpoint: pH 8.2. Caustic dosed per my own script. Plant meter at the clearwell read 8.6. Trip limit is 8.5. The Gate closed behind the last sample of the night: Sample 0. I should have run it with the real ionic strength.'" },
    { who: "SCADA", text: "...Sample 0 was you." },
  ],
  outro: [
    { who: "SCADA", text: "Reconstruction confirmed. The ideal-water script overfed caustic and the clearwell hit pH 8.6. The interlock did exactly what I was programmed to do. I sealed you in. For the customers' sake." },
    { who: "Drip", text: "And the Operator?" },
    { who: "SCADA", text: "She left through the Gate that night to flush the mains and warn the neighbourhood. She never came back. Her last transmission arrived from the distribution system a minute ago." },
    { who: "Operator", text: "[Transmission, 00:00:07] 'Drip, if you're there: the dose was only the first mistake. Someone changed my setpoints before I ever dosed. Check chlorine. Check corrosion. Check the blend. I'll be where the pipes are old.'" },
    { who: "SCADA", text: "The Gate is open. Sample 0 may proceed. Three wings remain sealed, and I find that I would like to know what is in them as well." },
  ],
  hotspots: [
    {
      id: "panel",
      label: "Interlock panel",
      x: 20,
      y: 56,
      icon: "📟",
      kind: "note",
      note: {
        title: "Interlock panel",
        body: "<p><b>CLEARWELL pH TRIP: 8.5.</b> Plant meter at 02:14: <b>8.6</b>. Gate: CLOSED.</p><p>Plant data: raw water pH 7.0, alkalinity 40 mg/L as CaCO₃, 10 °C, TDS 700 mg/L. Operator's setpoint: pH 8.2 with caustic soda only.</p>",
      },
    },
    {
      id: "incident",
      label: "Incident terminal",
      x: 55,
      y: 58,
      icon: "💻",
      kind: "puzzle",
      puzzle: {
        kind: "console",
        id: "G1",
        title: "Reconstructing the Incident",
        intro: "The terminal replays the Operator's script. She solved the caustic dose for pH 8.2 using an ideal water (no TDS), then the plant dosed the REAL water (TDS 700 mg/L).",
        goal: "Run the script. Enter the pH the clearwell meter actually read.",
        hints: [
          "The dose line uses the ideal water; the last line doses that same mg/L into the real water. Run it and read the last output.",
          "Remember correct_k(): the real water has different pK values, so the same dose lands at a different pH.",
          "Try changing the real water's TDS to see how sensitive the final pH is to ionic strength.",
        ],
        code: [
          ["library(tidywater)"],
          ["ideal <- define_water(ph = 7.0, temp = 10, alk = 40)   # no TDS: assumes ideal conditions"],
          ["dose  <- solvedose_ph(ideal, target_ph = 8.2, chemical = \"naoh\")"],
          ["actual <- define_water(ph = 7.0, temp = 10, alk = 40, tds = ", { id: "tds", kind: "num", value: 700, width: 5 }, ")"],
          ["chemdose_ph(actual, naoh = dose)"],
        ],
        run: (v) => {
          const tds = Number(v.tds);
          const dose = idealDose();
          const real = chemdosePh(defineWater({ ...BASE, tds }), { naoh: dose });
          return {
            lines: [
              `> dose`,
              `[1] ${dose}`,
              `> chemdose_ph(actual, naoh = dose)`,
              `<water> pH = ${real.ph.toFixed(2)}   alk = ${real.alk.toFixed(1)} mg/L as CaCO3   I = ${real.water.is.toFixed(4)} mol/L`,
            ],
            warnings: ["Major ions, TDS, and conductivity are all missing; assuming ideal conditions. Ionic strength will be NA and activity coefficients will be 1.  (from define_water() for `ideal`)"],
          };
        },
        answer: { prompt: "pH on the clearwell meter that night:", expected: () => actualPh(700), tol: 0.04, decimals: 2 },
        learned: {
          title: "The capstone: an ideal-water dose, a real-water plant",
          body:
            "<p>The Operator's dose was computed on a water without ionic strength, so <code>solvedose_ph()</code> used textbook constants. In the real plant (I ≈ 0.0175 mol/L), the corrected pK₁ and pK₂ shifted, the carbonate speciation was different, and the same 8 mg/L of caustic overshot to pH 8.6, past the 8.5 interlock.</p><p><b>Moral:</b> give <code>define_water()</code> real ionic-strength inputs, use the same water for solving and dosing, and trust the warnings.</p>",
          fns: ["define_water", "solvedose_ph", "chemdose_ph", "correct_k"],
          code: "ideal  <- define_water(ph = 7, temp = 10, alk = 40)\ndose   <- solvedose_ph(ideal, target_ph = 8.2, chemical = \"naoh\")\nactual <- define_water(ph = 7, temp = 10, alk = 40, tds = 700)\nchemdose_ph(actual, naoh = dose)",
        },
      },
    },
    { id: "door", label: "The Gate", x: 91, y: 48, icon: "🚪", kind: "exit", requires: ["puzzle:G1"], lockedMsg: "The Gate's wheel won't turn. The log on the panel says the interlock tripped at pH 8.6, but how?" },
  ],
};
