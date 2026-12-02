// Wing 0 - The Ghost in the Ledger. Teaches: ionic strength, activity coefficients, correct_k, define_water.
import { MW, calculateActivity, chemdosePh, correctK, defineWater, isFromCond, tdsFromIs } from "../chem";
import type { Case, ChartSpec } from "../game/types";

const fmt = (v: number, d = 2) => v.toFixed(d);

// ---- 0a: Ion Ledger -------------------------------------------------------------------------------------------------
// ionic strength = 1/2 * sum(c_i z_i^2), computed from mg/L like tidywater::define_water does when ions are supplied
function ledger(v: Record<string, number>) {
  const na = v.na / MW.na / 1000;
  const ca = v.ca / MW.ca / 1000;
  const mg = v.mg / MW.mg / 1000;
  const cl = v.cl / MW.cl / 1000;
  const so4 = v.so4 / MW.so4 / 1000;
  const hco3 = v.alk / MW.caco3 / 1000 * 2; // alk as CaCO3 -> eq/L = mol/L of HCO3-
  const parts = [
    { name: "Na⁺", c: na, z: 1 },
    { name: "Ca²⁺", c: ca, z: 2 },
    { name: "Mg²⁺", c: mg, z: 2 },
    { name: "Cl⁻", c: cl, z: 1 },
    { name: "SO₄²⁻", c: so4, z: 2 },
    { name: "HCO₃⁻", c: hco3, z: 1 },
  ].map((p) => ({ ...p, term: 0.5 * p.c * p.z * p.z }));
  const is = parts.reduce((a, p) => a + p.term, 0);
  const cat = na + 2 * ca + 2 * mg;
  const an = cl + 2 * so4 + hco3;
  const imbalance = (100 * (cat - an)) / (cat + an || 1);
  const top = [...parts].sort((a, b) => b.term - a.term)[0];
  return { is, cat, an, imbalance, top, share: top.term / (is || 1) };
}

// ---- 0b: Davies chart ----------------------------------------------------------------------------------------------
function daviesChart(is: number): ChartSpec {
  const pts = (z: number) => Array.from({ length: 101 }, (_, i) => [i * 0.002, calculateActivity(z, i * 0.002, 20)] as [number, number]);
  return {
    xLabel: "ionic strength (mol/L)",
    yLabel: "activity coefficient γ",
    xmin: 0,
    xmax: 0.2,
    ymin: 0,
    ymax: 1.05,
    series: [
      { name: "z = 1 (Na⁺, HCO₃⁻)", color: "#4fd8ff", points: pts(1) },
      { name: "z = 2 (Ca²⁺, SO₄²⁻)", color: "#ffc857", points: pts(2) },
      { name: "z = 3 (Al³⁺)", color: "#ff7a90", points: pts(3) },
    ],
    vlines: [{ x: is, label: `I = ${fmt(is, 3)}`, color: "#c4f1be" }],
    hlines: [{ y: 0.5, label: "γ = 0.5" }],
  };
}

const gamma2HalfIS = () => {
  let lo = 0;
  let hi = 0.2;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (calculateActivity(2, mid, 20) > 0.5) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
};

// ---- 0c: the Operator's script ---------------------------------------------------------------------------------------
const TDS_OPTIONS = [")", ", tds = 600)", ", tds = 300)", ", cond = 940)"];
const waterFromOption = (opt: string) => {
  const base = { ph: 7.4, temp: 15, alk: 100 };
  if (opt === ")") return defineWater({ ...base, tds: 0, ideal: true });
  if (opt.startsWith(", tds = ")) return defineWater({ ...base, tds: parseFloat(opt.slice(8)) });
  // conductivity (uS/cm) -> ionic strength -> TDS-equivalent, as define_water does internally
  return defineWater({ ...base, tds: tdsFromIs(isFromCond(parseFloat(opt.slice(10)))) });
};
const IDEAL_WARNING =
  "Major ions, TDS, and conductivity are all missing; assuming ideal conditions. Ionic strength will be NA and activity coefficients will be 1.";
const pK = (k: number) => (-Math.log10(k)).toFixed(3);

export const case0: Case = {
  id: "0",
  number: 0,
  name: "The Ghost in the Ledger",
  tagline: "Nothing in water behaves ideally. Find out why the Operator's numbers lied.",
  fns: ["define_water", "calculate_activity", "correct_k", "balance_ions"],
  seal: { name: "Seal of the Ion", icon: "⚛️" },
  theme: "intake",
  intro: [
    { who: "SCADA", text: "Intake Laboratory. This is where the Operator last logged a sample. Her ledger is still open." },
    { who: "Drip", text: "Her handwriting is shaky. 'Ionic strength: 0.' Zero? In water this salty?" },
    { who: "SCADA", text: "A reasonable assumption. Reasonable assumptions are how this plant got sealed." },
    { who: "Drip", text: "Wait. Was that a... whisper? Something in this room is rattling the beakers." },
  ],
  outro: [
    { who: "Operator", text: "[Log, recovered] 'Ions crowd each other. A calcium ion shields everything near it, so it behaves like there is LESS of it than there really is. Chemists call that effect activity. I forgot to correct for it. Once.'" },
    { who: "SCADA", text: "Seal of the Ion acquired. Note: the Operator's missing correction is not the only ghost in this building. Proceed to the Carbonate Crypt." },
  ],
  hotspots: [
    {
      id: "logbook",
      label: "Operator's logbook",
      x: 17,
      y: 63,
      icon: "📖",
      kind: "note",
      note: {
        title: "Logbook, last page",
        body: "<p>'If you are reading this, I didn't make it back to finish the audit.</p><p><b>Don't trust my numbers.</b> Something in my calculations was wrong, and it was tidy-looking enough that nobody checked. A ghost in the ledger.</p><p>Start with the ions. Everything dissolved in the water is a crowd, and the crowd pushes back. - A.M.'</p>",
      },
    },
    {
      id: "ledger",
      label: "Brass ion ledger",
      x: 45,
      y: 56,
      icon: "⚖️",
      kind: "puzzle",
      puzzle: {
        kind: "sim",
        id: "0a",
        title: "The Ion Ledger",
        intro: "The ledger's brass dials set the ions in a sample. A lock beside it listens for a very particular crowd.",
        goal: "Build a believable, electrically neutral water with ionic strength of 0.010 ± 0.0005 mol/L and at least 40 mg/L of calcium.",
        hints: [
          "Ionic strength is I = ½ Σ cᵢ zᵢ². Because charge is SQUARED, a divalent ion contributes 4× as much per mole as a monovalent one.",
          "A real water has no net charge. Keep the charge balance within ±5%: the meq/L of cations must roughly match anions.",
          "Try Ca ≈ 45, Mg ≈ 8, Na ≈ 20, then balance with Cl, SO₄ and alkalinity. Nudge until I reads 0.0100.",
        ],
        controls: [
          { id: "na", label: "Sodium", min: 0, max: 200, step: 1, value: 40, unit: "mg/L" },
          { id: "ca", label: "Calcium", min: 0, max: 150, step: 1, value: 20, unit: "mg/L" },
          { id: "mg", label: "Magnesium", min: 0, max: 50, step: 1, value: 5, unit: "mg/L" },
          { id: "cl", label: "Chloride", min: 0, max: 300, step: 1, value: 60, unit: "mg/L" },
          { id: "so4", label: "Sulfate", min: 0, max: 300, step: 1, value: 40, unit: "mg/L" },
          { id: "alk", label: "Alkalinity (as HCO₃⁻)", min: 0, max: 250, step: 1, value: 60, unit: "mg/L as CaCO₃" },
        ],
        compute: (v) => {
          const r = ledger(v);
          const g1 = calculateActivity(1, r.is, 20);
          const g2 = calculateActivity(2, r.is, 20);
          return {
            readouts: [
              { label: "Ionic strength I", value: `${r.is.toFixed(4)} mol/L`, tone: Math.abs(r.is - 0.01) <= 0.0005 ? "good" : undefined },
              { label: "Charge balance", value: `${r.imbalance >= 0 ? "+" : ""}${fmt(r.imbalance, 1)} %`, sub: `${fmt(r.cat * 1000, 2)} meq/L cations vs ${fmt(r.an * 1000, 2)} anions`, tone: Math.abs(r.imbalance) <= 5 ? "good" : "bad" },
              { label: "Activity, z = 1", value: fmt(g1, 3) },
              { label: "Activity, z = 2", value: fmt(g2, 3), sub: "divalent ions feel it more" },
            ],
            checks: [
              { label: "I within 0.0100 ± 0.0005 mol/L", ok: Math.abs(r.is - 0.01) <= 0.0005 },
              { label: "Charge balance within ±5 %", ok: Math.abs(r.imbalance) <= 5 },
              { label: "Calcium ≥ 40 mg/L", ok: v.ca >= 40 },
            ],
            note: `Biggest contributor to I right now: ${r.top.name} (${fmt(r.share * 100, 0)} % of the total).`,
            rCode: "# tidywater estimates ionic strength from the ions you supply (or from TDS or conductivity)\ndefine_water(ph = 7.5, temp = 20, alk = " + v.alk + ", ca = " + v.ca + ", mg = " + v.mg + ", na = " + v.na + ", cl = " + v.cl + ", so4 = " + v.so4 + ")@is",
          };
        },
        learned: {
          title: "Ionic strength is a crowd count, weighted by charge squared",
          body:
            "<p><b>I = ½ Σ cᵢ zᵢ²</b>. A mole of Ca²⁺ adds four times as much to ionic strength as a mole of Na⁺. Real waters are electrically neutral, which is why <code>balance_ions()</code> exists: lab data rarely balances perfectly.</p><p>When you give <code>define_water()</code> ions, TDS or conductivity it estimates I for you (I ≈ 2.5×10⁻⁵ × TDS, or 1.6×10⁻⁵ × conductivity). If you give it none, it <i>assumes an ideal solution</i> and warns you.</p>",
          fns: ["define_water", "balance_ions"],
          code: "water <- define_water(ph = 7.5, temp = 20, alk = 100, ca = 45, mg = 8, na = 20, cl = 40, so4 = 25)\nwater@is   # ionic strength, mol/L\nbalance_ions(water)  # add Na/Cl to neutralize charge",
        },
      },
    },
    {
      id: "pendulum",
      label: "Davies pendulum",
      x: 74,
      y: 40,
      icon: "🕰️",
      kind: "puzzle",
      requires: ["puzzle:0a"],
      lockedMsg: "A glass case guards the pendulum. Its keyhole is the same brass as the ledger...",
      puzzle: {
        kind: "sim",
        id: "0b",
        title: "The Davies Pendulum",
        intro: "The pendulum swings across a curve scratched into the wall: how 'active' an ion is as the crowd thickens. The clock only stops when you point at the right moment.",
        goal: "Set the ionic strength where a divalent ion (z = 2) is only half as active as an ideal ion (γ = 0.5), then enter it on the dial.",
        hints: [
          "tidywater's calculate_activity() uses the Davies equation: log γ = -A z² (√I / (1+√I) - 0.3 I).",
          "Drag the pendulum until the amber z = 2 curve crosses the γ = 0.5 line.",
          "The crossing is between 0.03 and 0.05 mol/L, which is about 1500 mg/L of TDS. Fine-tune with the slider until γ reads 0.50.",
        ],
        controls: [{ id: "is", label: "Ionic strength I", min: 0, max: 0.2, step: 0.001, value: 0.01, unit: "mol/L" }],
        compute: (v) => ({
          readouts: [
            { label: "Activity, z = 1", value: fmt(calculateActivity(1, v.is, 20), 3) },
            { label: "Activity, z = 2", value: fmt(calculateActivity(2, v.is, 20), 3), tone: Math.abs(calculateActivity(2, v.is, 20) - 0.5) < 0.006 ? "good" : undefined },
            { label: "Activity, z = 3", value: fmt(calculateActivity(3, v.is, 20), 3) },
            { label: "≈ TDS", value: `${Math.round(tdsFromIs(v.is))} mg/L` },
          ],
          chart: daviesChart(v.is),
          rCode: `calculate_activity(z = 2, is = ${v.is}, temp = 20)`,
        }),
        answer: { prompt: "Ionic strength at which γ(z = 2) = 0.50:", expected: gamma2HalfIS, tol: 0.003, unit: "mol/L", decimals: 3 },
        learned: {
          title: "Activity: chemistry runs on 'effective' concentration",
          body:
            "<p>Equilibrium constants are written for <b>activities</b>, a = γ·c. In dilute water γ ≈ 1. As ionic strength rises, ions shield one another and γ falls, <b>faster for higher charge</b> (the z² in the exponent). By I ≈ 0.04 mol/L a divalent ion acts like only half its concentration.</p><p>Temperature matters too, through the dielectric constant of water. tidywater uses the Davies equation (good to about I = 0.5).</p>",
          fns: ["calculate_activity"],
          code: "calculate_activity(z = 1, is = 0.01, temp = 20)\ncalculate_activity(z = 2, is = 0.01, temp = 20)",
        },
      },
    },
    {
      id: "terminal",
      label: "Operator's terminal",
      x: 85,
      y: 66,
      icon: "💻",
      kind: "puzzle",
      requires: ["puzzle:0b"],
      lockedMsg: "The terminal is dark. The pendulum's brass weight looks like it could be a power plug...",
      puzzle: {
        kind: "console",
        id: "0c",
        title: "The Operator's Script",
        intro: "The terminal wakes. The Operator's last script is on screen: 15 mg/L of caustic into the intake water. Her log predicts pH 9.35 but the field meter read lower. Who is right?",
        goal: "Run the script twice: once with the ionic-strength argument left out (ideal), once with the plant's measured TDS (600 mg/L). Enter how many hundredths of a pH unit the ideal script overshot (ideal pH − real pH, × 100).",
        hints: [
          "Use the drop-down at the end of define_water(). The first option is the Operator's original: no TDS, so tidywater assumes ideal conditions.",
          "Run it with ')' and write down the pH. Then run it with ', tds = 600)' and write down the pH.",
          "Subtract: (ideal pH − real pH) × 100. Also look at correct_k(): the real constants are shifted from the textbook ones.",
        ],
        code: [
          ["library(tidywater)"],
          ["water <- define_water(ph = 7.4, temp = 15, alk = 100", { id: "tds", kind: "select", value: ")", options: TDS_OPTIONS }],
          ["dosed <- chemdose_ph(water, naoh = 15)  # 15 mg/L caustic soda"],
          ["correct_k(water)  # equilibrium constants used by every pH calculation"],
        ],
        run: (v) => {
          const opt = String(v.tds);
          const w = waterFromOption(opt);
          const d = chemdosePh(w, { naoh: 15 });
          const ideal = opt === ")";
          return {
            lines: [
              `> dosed`,
              `<water> pH = ${d.ph.toFixed(2)}   alk = ${d.alk.toFixed(1)} mg/L as CaCO3   I = ${ideal ? "NA" : d.water.is.toFixed(4) + " mol/L"}`,
              `> correct_k(water)`,
              `  pK1(CO2/HCO3-) = ${pK(w.ks.k1co3)}   (textbook, ideal: ${pK(correctK(15, 0).k1co3)})`,
              `  pK2(HCO3-/CO3) = ${pK(w.ks.k2co3)}   (textbook, ideal: ${pK(correctK(15, 0).k2co3)})`,
            ],
            warnings: ideal ? [IDEAL_WARNING] : undefined,
          };
        },
        answer: {
          prompt: "Overshoot of the ideal script, in hundredths of a pH unit:",
          expected: () => 100 * (chemdosePh(waterFromOption(")"), { naoh: 15 }).ph - chemdosePh(waterFromOption(", tds = 600)"), { naoh: 15 }).ph),
          tol: 0.6,
          unit: "× 0.01 pH",
          decimals: 0,
        },
        learned: {
          title: "correct_k(): why a 'small' ionic-strength term changes your pH",
          body:
            "<p>Every acid-base constant is corrected for <b>temperature</b> (van't Hoff) and <b>ionic strength</b> (activity coefficients): <code>K′ = K / γ…</code>. For carbonate, pK₂ shifts about twice as much as pK₁ because the CO₃²⁻ term carries γ₂. Those corrected constants feed <i>every</i> downstream function: <code>chemdose_ph</code>, <code>solvedose_ph</code>, corrosion indices.</p><p>An ideal-water script is therefore not 'close enough': pH was off by about 0.1 here, and you'll meet a far bigger miss in the finale. Always give <code>define_water()</code> TDS, conductivity or ions.</p>",
          fns: ["correct_k", "define_water", "chemdose_ph"],
          code: "water <- define_water(ph = 7.4, temp = 15, alk = 100, tds = 600)\ncorrect_k(water)\nchemdose_ph(water, naoh = 15)",
        },
      },
    },
    { id: "door", label: "Door to the plant map", x: 93, y: 50, icon: "🚪", kind: "exit", requires: ["puzzle:0c"], lockedMsg: "The intake door is bolted. The Operator's terminal is blinking at you." },
  ],
};
