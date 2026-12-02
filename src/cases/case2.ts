// Wing 2 - The Floc Affair. Teaches: coagulation (Edwards model), alkalinity consumption by alum, enhanced coagulation
// TOC-removal rules (regulate_toc), coefficient/coagulant matching.
import { chemdosePh, chemdoseToc, defineWater, requiredTocRemoval, type CoagCoeff } from "../chem";
import type { Case, ChartSpec } from "../game/types";

const f = (v: number, d = 1) => v.toFixed(d);

// ---- 2a: jar test bench ----------------------------------------------------------------------------------------------
const RAW = { ph: 7.3, temp: 15, alk: 45, tds: 130, doc: 5.2, toc: 5.5, uv254: 0.15 };
const raw = () => defineWater(RAW);

function jar(alum: number, naoh: number) {
  const w = raw();
  const dosed = chemdosePh(w, { alum }); // alum eats alkalinity -> pH drops
  const coag = chemdoseToc({ ph: dosed.ph, doc: RAW.doc, uv254: RAW.uv254 }, { alum }, "Alum"); // Edwards model at the coagulation pH
  const settled = { ...dosed.water, doc: coag.doc, toc: coag.doc, uv254: coag.uv254 }; // TOC = DOC after coagulation/filtration
  const final = naoh > 0 ? chemdosePh(settled, { naoh }) : { ph: dosed.ph, alk: dosed.alk, water: settled };
  const removal = ((RAW.toc - coag.doc) / RAW.toc) * 100;
  return { coagPh: dosed.ph, coagAlk: dosed.alk, doc: coag.doc, removal, final };
}

function removalChart(alum: number, naoh: number): ChartSpec {
  const pts: [number, number][] = [];
  for (let a = 0; a <= 100; a += 2) pts.push([a, jar(a, 0).removal]);
  const required = requiredTocRemoval(RAW.toc, RAW.alk);
  return {
    xLabel: "alum dose (mg/L)",
    yLabel: "TOC removal (%)",
    xmin: 0,
    xmax: 100,
    ymin: 0,
    ymax: 70,
    series: [{ name: "removal", color: "#4fd8ff", points: pts }],
    vlines: [{ x: alum, label: `${alum} mg/L${naoh ? " + NaOH" : ""}`, color: "#c4f1be" }],
    hlines: [{ y: required, label: `required ${required}%` }],
  };
}

// ---- 2b: inspectors -------------------------------------------------------------------------------------------------
const reports = [
  { id: "A", name: "Inspector A", raw: 5.0, alk: 50, fin: 2.9 },
  { id: "B", name: "Inspector B", raw: 5.0, alk: 130, fin: 3.5 },
  { id: "C", name: "Inspector C", raw: 1.8, alk: 30, fin: 1.7 },
  { id: "D", name: "Inspector D", raw: 3.0, alk: 40, fin: 2.4 },
  { id: "E", name: "Inspector E", raw: 6.0, alk: 80, fin: 1.9 },
];
function verdict(r: (typeof reports)[number]) {
  const removal = ((r.raw - r.fin) / r.raw) * 100;
  const req = requiredTocRemoval(r.raw, r.alk);
  if (r.raw <= 2) return { ok: true, why: `Raw TOC ${r.raw} mg/L is already ≤ 2: alternative compliance, no removal required.`, removal, req };
  if (r.fin <= 2) return { ok: true, why: `Finished TOC ${r.fin} mg/L is ≤ 2: alternative compliance (it also removed ${f(removal, 0)} %).`, removal, req };
  if (removal >= req) return { ok: true, why: `Removed ${f(removal, 0)} % and the table asks for ${req} % at TOC ${r.raw} / alk ${r.alk}. Standard compliance met.`, removal, req };
  return { ok: false, why: `Removed ${f(removal, 0)} % but the table asks for ${req} % at TOC ${r.raw} mg/L and alkalinity ${r.alk} mg/L, and finished TOC ${r.fin} is above 2. Not compliant.`, removal, req };
}

// ---- 2c: coagulant console --------------------------------------------------------------------------------------------
const minFerric = () => {
  for (let d = 1; d <= 120; d++) if ((6 - chemdoseToc({ ph: 6, doc: 6, uv254: 0.18 }, { ferricchloride: d }, "Ferric").doc) / 6 >= 0.5) return d;
  return NaN;
};

export const case2: Case = {
  id: "2",
  number: 2,
  name: "The Floc Affair",
  tagline: "Someone is stealing the plant's alkalinity, and it smells of aluminum.",
  fns: ["chemdose_toc", "chemdose_ph", "regulate_toc"],
  seal: { name: "Seal of the Floc", icon: "🫧" },
  theme: "floc",
  intro: [
    { who: "SCADA", text: "Coagulation gallery. Six jars, one stirrer, zero cooperation." },
    { who: "Drip", text: "Everything here is cloudy. Like me, an hour ago." },
    { who: "Operator", text: "[Sticky note on the paddle mixer] 'Alum fixes the TOC but it STEALS alkalinity. Every mg/L of alum pulls roughly half a mg/L of alkalinity out of the water. Plan for the pH crash.'" },
  ],
  outro: [
    { who: "SCADA", text: "Seal of the Floc acquired. The Operator was not the only one cutting corners: inspector sign-offs on file are... inconsistent." },
    { who: "Drip", text: "Next up: carbon. Why does a vault of black pebbles make my fur stand on end?" },
    { who: "SCADA", text: "You do not have fur. Proceed to the Carbon Vault." },
  ],
  hotspots: [
    {
      id: "sticky",
      label: "Jar test sheet",
      x: 15,
      y: 60,
      icon: "📋",
      kind: "note",
      note: {
        title: "Jar test sheet (raw water)",
        body: "<p><b>Raw water:</b> pH 7.3, alkalinity 45 mg/L as CaCO₃, TOC 5.5 mg/L (DOC 5.2), UV254 0.15 /cm → SUVA ≈ 2.9 L/mg·m.</p><p><b>Rule (Stage 1 DBP rule):</b> raw TOC 4-8 mg/L with alkalinity 0-60 mg/L requires <b>45 %</b> TOC removal. The finished water must also stay between pH 6.8 and 8.0 for the distribution system. Sludge budget: no more than 65 mg/L alum.</p>",
      },
    },
    {
      id: "jar",
      label: "Jar test bench",
      x: 42,
      y: 54,
      icon: "🧪",
      kind: "puzzle",
      puzzle: {
        kind: "sim",
        id: "2a",
        title: "The Jar Test Bench",
        intro: "Six beakers of raw water, a paddle mixer, and a stash of alum and caustic. The Operator's last jar test was never finished.",
        goal: "Meet the 45 % TOC-removal requirement with ≤ 65 mg/L alum, then neutralize the pH back to 6.8-8.0 with caustic.",
        hints: [
          "The chart shows TOC removal vs alum dose. Find where the blue curve crosses the amber 45 % line.",
          "That dose will crash the pH (alum consumes alkalinity). Don't fight it before coagulation: the Edwards model likes low pH (≈ 5.5-6.5 for alum).",
          "Dose alum for removal, then add caustic AFTER the TOC step. In tidywater the alum goes into BOTH chemdose_ph() (pH) and chemdose_toc() (removal).",
        ],
        controls: [
          { id: "alum", label: "Alum (Al₂(SO₄)₃·14H₂O)", min: 0, max: 100, step: 1, value: 20, unit: "mg/L" },
          { id: "naoh", label: "Caustic after coagulation", min: 0, max: 40, step: 0.5, value: 0, unit: "mg/L" },
        ],
        compute: (v) => {
          const j = jar(v.alum, v.naoh);
          const req = requiredTocRemoval(RAW.toc, RAW.alk);
          const remOk = j.removal >= req;
          const phOk = j.final.ph >= 6.8 && j.final.ph <= 8.0;
          return {
            readouts: [
              { label: "pH after alum", value: f(j.coagPh, 2), sub: `alk ${f(j.coagAlk, 0)} mg/L`, tone: j.coagPh < 5.5 ? "warn" : undefined },
              { label: "TOC removal", value: `${f(j.removal, 1)} %`, sub: `finished ${f(j.doc, 2)} mg/L`, tone: remOk ? "good" : "bad" },
              { label: "Final pH", value: f(j.final.ph, 2), tone: phOk ? "good" : "bad" },
              { label: "Final alkalinity", value: `${f(j.final.alk, 0)} mg/L` },
            ],
            checks: [
              { label: `TOC removal ≥ ${req} % (Stage 1 table)`, ok: remOk },
              { label: "Alum ≤ 65 mg/L (sludge budget)", ok: v.alum <= 65 },
              { label: "Final pH 6.8-8.0", ok: phOk },
            ],
            chart: removalChart(v.alum, v.naoh),
            rCode: `raw %>%\n  chemdose_ph(alum = ${v.alum}) %>%                       # alum eats alkalinity -> pH drops\n  chemdose_toc(alum = ${v.alum}, coeff = "Alum") %>%      # the SAME dose in the TOC model\n  chemdose_ph(naoh = ${v.naoh})                            # polish the pH afterwards`,
          };
        },
        learned: {
          title: "Coagulation: it lowers TOC and pH at the same time",
          body:
            "<p>Alum Al₂(SO₄)₃ hydrolyzes into Al(OH)₃ floc, releasing acid. Each mmol/L of alum consumes ≈ 6 meq/L of alkalinity in theory, so soft water can crash in pH. tidywater's <code>chemdose_ph()</code> captures that, then <code>chemdose_toc()</code> (Edwards 1997) uses the <b>resulting pH</b> and the coagulant dose (as mmol Al or Fe) to predict DOC removal.</p><p><b>Workflow rule:</b> put the same coagulant dose in both functions, in the right order. Otherwise the TOC step sees the wrong pH, or the pH step never sees the acid.</p>",
          fns: ["chemdose_ph", "chemdose_toc"],
          code: "raw <- define_water(ph = 7.3, temp = 15, alk = 45, tds = 130, toc = 5.5, doc = 5.2, uv254 = 0.15)\nraw %>%\n  chemdose_ph(alum = 56) %>%\n  chemdose_toc(alum = 56, coeff = \"Alum\") %>%\n  chemdose_ph(naoh = 12)",
        },
      },
    },
    {
      id: "files",
      label: "Inspector sign-off folder",
      x: 70,
      y: 40,
      icon: "🗂️",
      kind: "puzzle",
      requires: ["puzzle:2a"],
      lockedMsg: "The filing cabinet is locked. The combination was written on the back of the jar sheet...",
      puzzle: {
        kind: "deduce",
        id: "2b",
        title: "The Inspectors' Sign-offs",
        intro: "Five inspectors each stamped 'COMPLIANT' on Stage 1 TOC removal. The compliance table: raw TOC 2-4 / 4-8 / >8 mg/L against alkalinity 0-60 / 60-120 / >120 mg/L asks for removals of 35/25/15, 45/35/25 and 50/40/30 %. Alternative compliance: raw TOC ≤ 2 mg/L, or finished TOC ≤ 2 mg/L, needs no removal.",
        goal: "Select every inspector whose COMPLIANT stamp is valid.",
        prompt: "Which sign-offs hold up?",
        mode: "multi",
        hints: [
          "Compute removal = (raw − finished) / raw. Then look up the required removal using raw TOC and alkalinity.",
          "Check the alternative-compliance shortcuts FIRST: they can excuse a low removal percentage.",
          "Alkalinity matters: a high-alkalinity water needs a smaller percentage removal than a low-alkalinity one.",
        ],
        options: reports.map((r) => {
          const v = verdict(r);
          return {
            id: r.id,
            title: `${r.name}: raw TOC ${r.raw}, alk ${r.alk}, finished TOC ${r.fin}`,
            body: `Removal ${f(v.removal, 0)} % (required ${v.req} %).`,
            correct: v.ok,
            why: v.why,
          };
        }),
        learned: {
          title: "regulate_toc(): the compliance table in code",
          body:
            "<p>The Stage 1 DBP rule's enhanced-coagulation table sets a <b>percent TOC removal</b> from raw TOC and alkalinity (high alkalinity → less removal required, because it's harder to drop the pH where the coagulation works best). <code>regulate_toc()</code> also applies the alternative-compliance routes (raw or finished TOC ≤ 2, low DBPs, SUVA &lt; 2) before the table.</p><p>When you pass water objects, make sure the treated water's TOC is after-coagulation DOC. <code>chemdose_toc()</code> sets TOC = DOC, assuming particulate TOC is removed.</p>",
          fns: ["regulate_toc", "regulate_toc_df"],
          code: "regulate_toc(alk_raw = 130, toc_raw = 5.0, toc_finished = 3.5)",
        },
      },
    },
    {
      id: "coagconsole",
      label: "Coagulant console",
      x: 86,
      y: 62,
      icon: "💻",
      kind: "puzzle",
      requires: ["puzzle:2b"],
      lockedMsg: "The console's screen is cracked and dead. The stamp pad on the filing cabinet is warm - someone used it recently...",
      puzzle: {
        kind: "console",
        id: "2c",
        title: "Ferric or Alum?",
        intro: "A second coagulant tank, ferric chloride, sits rusting behind the mixer. The console lets you pick a coagulant, a dose and a set of model coefficients. A warning will tell you if you pick a mismatched pair.",
        goal: "The raw water has DOC 6 mg/L at pH 6.0. Using ferric chloride with the Ferric coefficients, find the smallest whole-number dose (mg/L) for at least 50 % DOC removal.",
        hints: [
          "Set the coagulant to ferricchloride and the coefficients to Ferric. Try a dose, read the removal, and adjust.",
          "Mismatched coefficients (alum with Ferric, or ferric with Alum) will trigger a warning: the model was fit on one or the other.",
          "Removal is not linear: each extra mg/L helps less (Langmuir-type adsorption). Expect a dose in the low 40s.",
        ],
        code: [
          ["library(tidywater)"],
          ["water <- define_water(ph = 6.0, temp = 15, alk = 40, tds = 120, toc = 6.3, doc = 6, uv254 = 0.18)"],
          ["chemdose_toc(water, ", { id: "coag", kind: "select", value: "ferricchloride", options: ["ferricchloride", "alum"] }, " = ", { id: "dose", kind: "num", value: 20, width: 4 }, ", coeff = \"", { id: "coeff", kind: "select", value: "Ferric", options: ["Ferric", "Alum"] }, "\")"],
        ],
        run: (v) => {
          const dose = Number(v.dose);
          const coag = String(v.coag) as "ferricchloride" | "alum";
          const coeff = String(v.coeff) as CoagCoeff;
          const r = chemdoseToc({ ph: 6.0, doc: 6, uv254: 0.18 }, { [coag]: dose }, coeff);
          const warnings: string[] = [];
          if (coag === "ferricchloride" && coeff.includes("Alum")) warnings.push("Ferric coagulants used with coefficients fit on Alum. Check `coeff`.");
          if (coag === "alum" && coeff.includes("Ferric")) warnings.push("Alum used with coefficients fit on Ferric. Check `coeff`.");
          return {
            lines: [`<water> DOC = ${r.doc.toFixed(2)} mg/L   UV254 = ${r.uv254.toFixed(3)} /cm   (removal ${(((6 - r.doc) / 6) * 100).toFixed(1)} %)`],
            warnings,
          };
        },
        answer: { prompt: "Minimum FeCl₃ dose for ≥ 50 % DOC removal:", expected: minFerric, tol: 1, unit: "mg/L", decimals: 0 },
        learned: {
          title: "Match the coagulant to its coefficients",
          body:
            "<p>The Edwards model has one coefficient set per coagulant family (<code>Alum</code>, <code>Ferric</code>, plus <code>General</code> and <code>Low DOC</code> variants). Pairing a coagulant with the wrong set gives a number that looks fine and is wrong, so tidywater warns. Ferric is the stronger coagulant per mg/L here (the molecular weights differ too, so dose on a metal basis when comparing).</p><p>Also remember: above pH 8 the model is outside its range and tidywater caps pH at 8 with a warning; SUVA > 5 is capped at 5.</p>",
          fns: ["chemdose_toc"],
          code: "water <- define_water(ph = 6.0, temp = 15, alk = 40, tds = 120, toc = 6.3, doc = 6, uv254 = 0.18)\nchemdose_toc(water, ferricchloride = 43, coeff = \"Ferric\")",
        },
      },
    },
    { id: "door", label: "Gallery exit", x: 93, y: 38, icon: "🚪", kind: "exit", requires: ["puzzle:2c"], lockedMsg: "The gallery door won't open yet. The console has unfinished business." },
  ],
};
