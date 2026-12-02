// Wing 3 - The Carbon Vault. Teaches: GAC TOC breakthrough (gacrun_toc), effluent DOC at a bed volume (gac_toc),
// bed volumes to a target (gacbv_toc), what EBCT and bed volumes mean in days, model applicability.
import { defineWater, gacbvToc, gacRun, type GacModel, type Media } from "../chem";
import type { Case, ChartSpec } from "../game/types";

const f = (v: number, d = 1) => v.toFixed(d);
const DOC = 3.0;

// ---- 3a --------------------------------------------------------------------------------------------------------------
const EBCTS = [10, 20] as const;
const MEDIA: Media[] = ["12x40", "8x30"];
function curve(ph: number, ebct: 10 | 20, media: Media) {
  const c = gacRun(ph, DOC, ebct, "Zachman", media);
  return c;
}
/** Effluent DOC (mg/L) at the curve point nearest to a bed volume (the same lookup gac_toc uses). */
function docAt(bv: number, c: { bv: number[]; xNorm: number[] }) {
  const i = c.bv.reduce((best, b, k) => (Math.abs(b - bv) < Math.abs(c.bv[best] - bv) ? k : best), 0);
  return c.xNorm[i] * DOC;
}
function breakthroughChart(ph: number, ebct: 10 | 20, media: Media, bvAt50: number): ChartSpec {
  const c = curve(ph, ebct, media);
  return {
    xLabel: "bed volumes treated (BV)",
    yLabel: "DOC eff / DOC inf",
    xmin: 0,
    xmax: 20000,
    ymin: 0.1,
    ymax: 0.8,
    series: [{ name: `${ebct} min, ${media}`, color: "#4fd8ff", points: c.bv.map((b, i) => [b, c.xNorm[i]] as [number, number]) }],
    vlines: [
      { x: 9000, label: "9,000 BV goal", color: "#ffc857" },
      { x: bvAt50, label: `${Math.round(bvAt50)} BV`, color: "#c4f1be" },
    ],
    hlines: [{ y: 0.5, label: "50 % breakthrough" }],
  };
}

// ---- 3b --------------------------------------------------------------------------------------------------------------
const gw = () => defineWater({ ph: 7.2, temp: 15, alk: 80, tds: 200, toc: 3.2, doc: 3.2 });
const changeoutDays = () => ((gacbvToc(gw().ph, gw().doc, 10, "Zachman", "12x40", 1.6) ?? NaN) * 10) / 1440;

export const case3: Case = {
  id: "3",
  number: 3,
  name: "The Carbon Vault",
  tagline: "Black pebbles, a countdown, and an organic carbon thief in the dark.",
  fns: ["gacrun_toc", "gac_toc", "gacbv_toc"],
  seal: { name: "Seal of the Carbon", icon: "⚫" },
  theme: "carbon",
  intro: [
    { who: "SCADA", text: "Granular activated carbon contactors. Eight beds, none current. The carbon in them has been saturated since the Incident." },
    { who: "Drip", text: "Wait, carbon adsorbs organic matter until it can't any more, right? So the question is: when?" },
    { who: "Operator", text: "[Logbook] 'GAC doesn't fail. It breaks through. The effluent TOC creeps up until it looks like the influent. The art is knowing the date before it happens.'" },
  ],
  outro: [
    { who: "SCADA", text: "Seal of the Carbon acquired. Four down. One thing before you go." },
    { who: "SCADA", text: "Ahead lies the Distribution Gate. Before I let you through, I must inform you that three other wings exist: Chlorine, Corrosion and Blending. They are sealed. For your safety." },
    { who: "Drip", text: "For my safety or for yours?" },
  ],
  hotspots: [
    {
      id: "manifest",
      label: "Carbon manifest",
      x: 14,
      y: 56,
      icon: "📜",
      kind: "note",
      note: {
        title: "Carbon manifest",
        body: "<p><b>Contactors:</b> bituminous GAC, 12×40 or 8×30 mesh, run at EBCT = 10 or 20 min.<br><b>Influent:</b> coagulated and filtered water, DOC 3.0 mg/L (so TOC = DOC).<br><b>Breakthrough rule:</b> change out when effluent DOC reaches 50 % of influent.</p><p>Operator's scrawl: 'BV = bed volumes: the volume of water treated divided by the volume of the carbon bed. EBCT is the minutes one bed volume takes.'</p>",
      },
    },
    {
      id: "curve",
      label: "Breakthrough table",
      x: 40,
      y: 48,
      icon: "📈",
      kind: "puzzle",
      puzzle: {
        kind: "sim",
        id: "3a",
        title: "The Breakthrough Table",
        intro: "A glass tabletop shows the breakthrough curve for the lead contactor. A greedy supervisor wants 9,000 bed volumes out of one carbon fill before the effluent hits 50 % breakthrough. The budget only buys EBCT = 10 min contactors.",
        goal: "With EBCT = 10 min, reach ≥ 9,000 BV at 50 % breakthrough using the Zachman model. The pH can't drop below 6.3 (downstream corrosion).",
        hints: [
          "Longer EBCT helps, but EBCT 10 is the budget limit. What else is on the sliders?",
          "In the Zachman model, bed volumes ∝ 1/(DOC·pH^1.5): lower influent pH means more bed volumes. Mesh size matters too.",
          "Pick the 12x40 media and bring the pH down to around 6.3-6.5. (And remember the pH to bring it down is acid you must dose and later neutralize.)",
        ],
        controls: [
          { id: "ebct", label: "EBCT", min: 0, max: 1, step: 1, value: 1, options: ["10 min", "20 min"] },
          { id: "media", label: "Carbon mesh", min: 0, max: 1, step: 1, value: 1, options: ["12x40", "8x30"] },
          { id: "ph", label: "Influent pH", min: 6, max: 8.5, step: 0.1, value: 7.5 },
        ],
        compute: (v) => {
          const ebct = EBCTS[v.ebct];
          const media = MEDIA[v.media];
          const bv = gacbvToc(v.ph, DOC, ebct, "Zachman", media, DOC * 0.5) ?? NaN;
          const okBv = bv >= 9000;
          return {
            readouts: [
              { label: "BV at 50 % breakthrough", value: Number.isFinite(bv) ? Math.round(bv).toLocaleString() : "n/a", tone: okBv ? "good" : "bad" },
              { label: "Effluent DOC at 9,000 BV", value: `${f(docAt(9000, curve(v.ph, ebct, media)), 2)} mg/L` },
              { label: "Operating days", value: Number.isFinite(bv) ? `${f((bv * ebct) / 1440, 0)} d` : "n/a", sub: "BV × EBCT ÷ 1440" },
            ],
            checks: [
              { label: "EBCT = 10 min (budget)", ok: ebct === 10 },
              { label: "pH ≥ 6.3 (corrosion floor)", ok: v.ph >= 6.3 },
              { label: "≥ 9,000 BV at 50 % breakthrough", ok: okBv },
            ],
            chart: breakthroughChart(v.ph, ebct, media, bv),
            rCode: `define_water(ph = ${v.ph}, temp = 15, alk = 80, tds = 200, toc = 3, doc = 3) %>%\n  gacrun_toc(ebct = ${ebct}, model = "Zachman", media_size = "${media}")  # full curve\n# or gacbv_toc(..., target_doc = 1.5) for the BV at 50 %`,
          };
        },
        learned: {
          title: "gacrun_toc(): the whole breakthrough curve",
          body:
            "<p>Both tidywater GAC models predict <b>DOC<sub>eff</sub>/DOC<sub>inf</sub></b> as a function of <b>bed volumes</b>: Zachman &amp; Summers (2010) as a polynomial in breakthrough fraction scaled by DOC and pH, and the EPA WTP model (2001) as a logistic curve. Both were calibrated for EBCT = 10 or 20 min and a bounded range of pH and DOC. GAC influent is normally coagulated and filtered, so TOC ≈ DOC.</p><p>Lower pH helps (organics are less ionized), higher EBCT helps, and the mesh size changes the kinetics.</p>",
          fns: ["gacrun_toc", "gac_toc", "gacbv_toc"],
          code: "water <- define_water(ph = 6.4, temp = 15, alk = 80, tds = 200, toc = 3, doc = 3)\ngacrun_toc(water, ebct = 10, model = \"Zachman\", media_size = \"12x40\")",
        },
      },
    },
    {
      id: "calendar",
      label: "Changeout calendar",
      x: 68,
      y: 36,
      icon: "🗓️",
      kind: "puzzle",
      requires: ["puzzle:3a"],
      lockedMsg: "The calendar is behind a locked glass panel. It has the same brass fastener as the breakthrough table...",
      puzzle: {
        kind: "console",
        id: "3b",
        title: "The Changeout Calendar",
        intro: "The Operator's calendar has one date circled in red and nothing else. The note: 'EBCT 10, Zachman, 12x40, target 1.6 mg/L. How many days until the vault needs fresh carbon?'",
        goal: "Run gacbv_toc() with the Operator's settings, convert bed volumes to days of operation, and enter the number of days (nearest day is fine).",
        hints: [
          "The calendar console is already set: just press Run. gacbv_toc() returns the bed volumes at which effluent DOC reaches the target.",
          "One bed volume takes one EBCT of time to pass: 10 minutes. Time = BV × EBCT.",
          "Days = bed volumes × EBCT (min) ÷ 1440 (minutes per day).",
        ],
        code: [
          ["library(tidywater)"],
          ["water <- define_water(ph = 7.2, temp = 15, alk = 80, tds = 200, toc = 3.2, doc = 3.2)"],
          ["gacbv_toc(water, ebct = ", { id: "ebct", kind: "select", value: "10", options: ["10", "20"] }, ", model = \"", { id: "model", kind: "select", value: "Zachman", options: ["Zachman", "WTP"] }, "\", media_size = \"12x40\", target_doc = ", { id: "target", kind: "num", value: 1.6, width: 4 }, ")"],
        ],
        run: (v) => {
          const bv = gacbvToc(7.2, 3.2, Number(v.ebct) as 10 | 20, String(v.model) as GacModel, "12x40", Number(v.target));
          if (bv === null) return { lines: ["Error: `target_doc` is outside the range for the chosen model."] };
          return { lines: ["  bed_volume", `1       ${Math.round(bv)}`], vars: { bv } };
        },
        answer: { prompt: "Days of flow until changeout (Operator's settings):", expected: changeoutDays, tol: 1, unit: "days", decimals: 0 },
        learned: {
          title: "Bed volumes are a currency; EBCT converts them to time",
          body:
            "<p><code>gacbv_toc()</code> answers 'how many bed volumes until my effluent hits the target DOC?'. To plan a schedule, convert: <b>operating time = BV × EBCT</b>. With EBCT 10 min, 7,500 BV is 75,000 min ≈ 52 days. Doubling EBCT (20 min) doubles the time per BV <i>and</i> yields more BVs, so run time more than doubles, at twice the contactor volume.</p><p>Note that tidywater picks the model's <i>nearest</i> grid point, so results are quantized (WTP: steps of 100 BV).</p>",
          fns: ["gacbv_toc", "gac_toc"],
          code: "water <- define_water(ph = 7.2, temp = 15, alk = 80, tds = 200, toc = 3.2, doc = 3.2)\nbv <- gacbv_toc(water, ebct = 10, model = \"Zachman\", media_size = \"12x40\", target_doc = 1.6)\nbv$bed_volume * 10 / 1440   # days of operation",
        },
      },
    },
    {
      id: "audit",
      label: "Model audit board",
      x: 85,
      y: 58,
      icon: "🔍",
      kind: "puzzle",
      requires: ["puzzle:3b"],
      lockedMsg: "A steel panel hides the audit board. It slides open for those who know the calendar's answer...",
      puzzle: {
        kind: "deduce",
        id: "3c",
        title: "The Model Audit",
        intro: "Five contactor log entries were fed into gac_toc() by the plant's last supervisor. The model carries applicability limits: EBCT of 10 or 20 min, 12x40 or 8x30 mesh, influent that has been coagulated and filtered, and a calibrated DOC/pH range.",
        goal: "Select every log entry whose inputs break the model's assumptions.",
        prompt: "Which entries make the GAC predictions untrustworthy?",
        mode: "multi",
        hints: [
          "tidywater's GAC models were calibrated at two EBCTs and two mesh sizes only. Anything else is extrapolation (the function errors).",
          "GAC influent is normally coagulated and filtered. If particulate organic carbon is high, TOC ≠ DOC and the model's TOC = DOC assumption fails.",
          "Two entries use legitimate EBCT/mesh/pretreatment combinations. Don't flag those.",
        ],
        options: [
          { id: "ebct15", title: "Log #1: Contactor 4, EBCT 15 min, 12x40", body: "Predicted breakthrough: 9,800 BV.", correct: true, why: "EBCT 15 min isn't one of the two calibrated values (10 or 20). tidywater's Zachman model errors out here; interpolating by hand is extrapolating a model nobody fit." },
          { id: "raw", title: "Log #2: Contactor 2 fed straight from the river", body: "Raw water: TOC 6.0, DOC 3.8 mg/L, turbidity 40 NTU.", correct: true, why: "Raw river water has particulate TOC (6.0 vs 3.8 DOC). The models are for coagulated, filtered water where TOC ≈ DOC; feeding DOC from raw water also ignores the bed fouling." },
          { id: "ok1", title: "Log #3: Contactor 6, EBCT 20, 8x30, post-filter", body: "Influent DOC 3.2 mg/L, pH 7.2, coagulated and filtered.", correct: false, why: "A calibrated combination: EBCT 20, 8x30 mesh, post-filtration. Inside the model's range." },
          { id: "mesh", title: "Log #4: Contactor 7, 20x50 powdered-style mesh", body: "EBCT 10, 20x50 mesh.", correct: true, why: "Only 12x40 and 8x30 media were in the calibration data. 20x50 has a very different kinetic profile." },
          { id: "ok2", title: "Log #5: Contactor 1, EBCT 10, 12x40, post-sedimentation", body: "Influent DOC 2.5 mg/L, pH 6.8, alum-coagulated and filtered.", correct: false, why: "A textbook-compliant setup for the Zachman model." },
        ],
        learned: {
          title: "Know your model's box",
          body:
            "<p>Every empirical model in tidywater is only as good as its calibration set: <code>gac_toc()</code> was fit on bench-scale studies with bituminous GAC, EBCT 10 or 20 min, 12x40 or 8x30 mesh and coagulated/filtered water, within bounded pH and DOC. The package warns or errors when you leave the box; don't suppress those warnings to make a script pass.</p><p>That is also the lesson of the whole plant: the numbers are only right when the assumptions are right.</p>",
          fns: ["gac_toc", "gacrun_toc"],
          code: "water <- define_water(ph = 7.2, temp = 15, alk = 80, tds = 200, toc = 3.2, doc = 3.2)\ngac_toc(water, ebct = 20, model = \"Zachman\", media_size = \"8x30\", bed_vol = 8000)",
        },
      },
    },
    { id: "door", label: "Vault door", x: 94, y: 36, icon: "🚪", kind: "exit", requires: ["puzzle:3c"], lockedMsg: "The vault door is sealed until the audit is closed." },
  ],
};
