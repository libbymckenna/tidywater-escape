// Treatment models ported from tidywater: chemical dosing (pH/alkalinity), Edwards coagulation (TOC), GAC breakthrough,
// and the Stage 1 DBP rule TOC-removal check. See tests/chem.test.ts for the R-vs-TypeScript comparison.
import { MW, Water, alpha0, alpha1, alpha2, calculateActivity, correctK, eqToAlk, isFromTds, mgPerLToM, mToMgPerL } from "./core";

export type Dose = Partial<{
  naoh: number;
  hcl: number;
  h2so4: number;
  caoh2: number;
  co2: number;
  na2co3: number;
  nahco3: number;
  alum: number;
  ferricchloride: number;
  ferricsulfate: number;
  ach: number;
}>;

const MW_CO3 = 60.0089;

/** Bisection root finder on a geometric scale (the R code uses uniroot); [H+] spans many orders of magnitude. */
function bisect(f: (x: number) => number, lo: number, hi: number): number {
  let flo = f(lo);
  for (let i = 0; i < 200; i++) {
    const mid = Math.sqrt(lo * hi);
    const fm = f(mid);
    if (fm === 0) return mid;
    if (Math.sign(fm) === Math.sign(flo)) {
      lo = mid;
      flo = fm;
    } else hi = mid;
    if (hi / lo - 1 < 1e-13) break;
  }
  return Math.sqrt(lo * hi);
}

export interface DoseResult {
  water: Water;
  ph: number;
  alk: number; // mg/L as CaCO3
}

/** tidywater::chemdose_ph (carbonate-only subset). Doses are in mg/L as the full chemical, like tidywater. */
export function chemdosePh(w: Water, dose: Dose): DoseResult {
  const m = (key: keyof Dose, mw: number) => mgPerLToM(dose[key] ?? 0, mw);
  const naoh = m("naoh", MW.naoh);
  const hcl = m("hcl", MW.hcl);
  const h2so4 = m("h2so4", MW.h2so4);
  const caoh2 = m("caoh2", MW.caoh2);
  const co2 = m("co2", MW.co2);
  const na2co3 = m("na2co3", MW.na2co3);
  const nahco3 = m("nahco3", MW.nahco3);
  const alum = m("alum", MW.alum);
  const fecl3 = m("ferricchloride", MW.ferricchloride);
  const fe2so4 = m("ferricsulfate", MW.ferricsulfate);
  const ach = m("ach", MW.ach);

  const naDose = naoh + 2 * na2co3 + nahco3;
  const caDose = caoh2;
  const clDose = hcl + 3 * fecl3 + ach;
  // Alum/ferric sulfate bring 3 SO4 per mole but the Al/Fe leaves as a hydroxide solid: net strong-acid anion.
  const so4Dose = h2so4 + 3 * alum + 3 * fe2so4;
  const co3Dose = na2co3 + nahco3 + co2;

  // Dosed TDS -> ionic strength -> corrected constants
  let tds =
    w.tds +
    mToMgPerL(naDose, MW.na) +
    mToMgPerL(clDose, MW.cl) +
    mToMgPerL(caDose, MW.ca) +
    mToMgPerL(co3Dose - co2, MW_CO3) +
    mToMgPerL(so4Dose, MW.so4);
  if (tds < 0) tds = 0;
  const is = w.ideal ? 0 : isFromTds(tds); // a water defined without TDS stays ideal (tidywater: IS = NA)
  const ks = correctK(w.temp, is);
  const totCo3 = w.totCo3 + co3Dose;
  const g1 = calculateActivity(1, is, w.temp);

  // Charge balance in [H+] (tidywater solve_ph, carbonate-only)
  const balance = (h: number) =>
    w.kw / (h * g1 ** 2) +
    2 * so4Dose +
    totCo3 * (alpha1(h, ks) + 2 * alpha2(h, ks)) +
    clDose -
    (h + naDose + 2 * caDose) -
    (w.carbAlkEq + w.oh) +
    w.h;
  const hRoot = bisect(balance, 1e-14, 1);
  const ph = Math.round(-Math.log10(hRoot * g1) * 100) / 100;

  // Final speciation (tidywater uses the INPUT water's activity coefficient here)
  const g1Old = calculateActivity(1, w.is, w.temp);
  const h = 10 ** -ph / g1Old;
  const oh = w.kw / (h * g1Old ** 2);
  const hco3 = totCo3 * alpha1(h, ks);
  const co3 = totCo3 * alpha2(h, ks);
  const alkEq = hco3 + 2 * co3 - h + oh;
  const out: Water = {
    ...w,
    ph,
    tds,
    is,
    ks,
    h,
    oh,
    totCo3,
    hco3,
    co3,
    h2co3: totCo3 * alpha0(h, ks),
    alkEq,
    carbAlkEq: hco3 + 2 * co3,
    na: w.na + naDose,
    ca: w.ca + caDose,
    cl: w.cl + clDose,
    so4: w.so4 + so4Dose,
  };
  return { water: out, ph, alk: eqToAlk(alkEq) };
}

/** tidywater::solvedose_ph - dose (mg/L) of one chemical needed to reach a target pH; NaN when unreachable.
 *  Like tidywater, the answer is rounded to 0.1 mg/L. */
export function solvedosePh(w: Water, targetPh: number, chemical: keyof Dose): number {
  const f = (d: number) => chemdosePh(w, { [chemical]: d }).ph - targetPh;
  const f0 = f(0);
  const f1 = f(200);
  if (Math.sign(f0) === Math.sign(f1) && f0 !== 0) return NaN;
  let lo = 0;
  let hi = 200;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (Math.sign(f(mid)) === Math.sign(f0)) lo = mid;
    else hi = mid;
  }
  return Math.round(((lo + hi) / 2) * 10) / 10;
}

// ---- Coagulation: Edwards (1997) model as implemented in tidywater::chemdose_toc ----------------------------------

export type CoagCoeff = "Alum" | "Ferric" | "Low DOC" | "General Alum" | "General Ferric";
export const EDWARDS: Record<CoagCoeff, { x3: number; x2: number; x1: number; k1: number; k2: number; b: number }> = {
  Alum: { x3: 4.91, x2: -74.2, x1: 284, k1: -0.075, k2: 0.56, b: 0.147 },
  Ferric: { x3: 4.96, x2: -73.9, x1: 280, k1: -0.028, k2: 0.23, b: 0.068 },
  "Low DOC": { x3: 6.44, x2: -99.2, x1: 387, k1: -0.053, k2: 0.54, b: 0.107 },
  "General Alum": { x3: 6.42, x2: -98.6, x1: 383, k1: -0.054, k2: 0.54, b: 0.145 },
  "General Ferric": { x3: 6.42, x2: -98.6, x1: 383, k1: -0.054, k2: 0.54, b: 0.092 },
};

export interface CoagResult {
  doc: number;
  uv254: number;
  suva: number;
  suvaCapped: boolean;
  phCapped: boolean;
}

export function chemdoseToc(
  w: { ph: number; doc: number; uv254: number },
  coagDose: { alum?: number; ferricchloride?: number; ferricsulfate?: number; ach?: number },
  coeffName: CoagCoeff,
): CoagResult {
  const c = EDWARDS[coeffName];
  const alum = mgPerLToM(coagDose.alum ?? 0, MW.alum) * 1000; // mM
  const fecl3 = mgPerLToM(coagDose.ferricchloride ?? 0, MW.ferricchloride) * 1000;
  const fe2so4 = mgPerLToM(coagDose.ferricsulfate ?? 0, MW.ferricsulfate) * 1000;
  const ach = mgPerLToM(coagDose.ach ?? 0, MW.ach) * 1000;
  const coag = alum * 2 + fecl3 + fe2so4 * 2 + ach * 2; // mmol/L as Al3+ or Fe3+
  const coag2 = coag * 3; // meq/L for the UV model
  const rawSuva = (w.uv254 / w.doc) * 100;
  if (coag <= 0) return { doc: w.doc, uv254: w.uv254, suva: rawSuva, suvaCapped: false, phCapped: false };

  let suva = rawSuva;
  let suvaCapped = false;
  if (suva > 5) {
    suva = 5; // outside the Edwards range
    suvaCapped = true;
  }
  const phCapped = w.ph >= 8;
  const ph = phCapped ? 8 : w.ph; // pH >= 8 is outside the model range; tidywater models it as pH 8
  const nonadsorb = w.doc * (c.k1 * suva + c.k2);
  const sterm = 1 - suva * c.k1 - c.k2;
  const xterm = c.x1 * ph + c.x2 * ph ** 2 + c.x3 * ph ** 3;
  const b = c.b;
  const adsorb =
    (Math.sqrt(b ** 2 * (w.doc * sterm - coag * xterm) ** 2 + 2 * b * (coag * xterm + w.doc * sterm) + 1) -
      b * coag * xterm +
      b * w.doc * sterm -
      1) /
    (2 * b);
  const uv254 = 5.716 * w.uv254 ** 1.0894 * coag2 ** 0.306 * w.ph ** -0.9513;
  return { doc: nonadsorb + adsorb, uv254, suva, suvaCapped, phCapped };
}

/** Stage 1 DBP rule enhanced coagulation TOC removal requirement (tidywater::toc_compliance_table), percent. */
export function requiredTocRemoval(tocRaw: number, alkRaw: number): number {
  if (tocRaw <= 2) return 0;
  const row = tocRaw <= 4 ? 0 : tocRaw <= 8 ? 1 : 2;
  const col = alkRaw <= 60 ? 0 : alkRaw <= 120 ? 1 : 2;
  return [
    [35, 25, 15],
    [45, 35, 25],
    [50, 40, 30],
  ][row][col];
}

// ---- GAC: tidywater::gacrun_toc / gac_toc / gacbv_toc ------------------------------------------------------------

export type GacModel = "WTP" | "Zachman";
export type Media = "12x40" | "8x30";
export interface GacCurve {
  bv: number[];
  xNorm: number[];
}

export function gacRun(ph: number, doc: number, ebct: 10 | 20, model: GacModel, media: Media = "12x40"): GacCurve {
  if (model === "Zachman") {
    // Zachman & Summers (2010)
    const xs: number[] = [];
    for (let x = 20; x <= 70.0001; x += 0.5) xs.push(x);
    const A = (x: number) =>
      media === "12x40" && ebct === 10
        ? 196 * x ** 2 - 5589 * x + 252922
        : media === "12x40"
          ? 164 * x ** 2 - 1938 * x + 245064
          : ebct === 10
            ? 178 * x ** 2 - 6208 * x + 238321
            : 202 * x ** 2 - 5995 * x + 261914;
    return { bv: xs.map((x) => (A(x) / doc) * ph ** -1.5), xNorm: xs.map((x) => x / 100) };
  }
  // USEPA (2001) WTP Model v2.0 logistic curve
  const ebctAdj = ebct * (1 - 0.044 * (7.93 - ph));
  const A0 = doc * (-1.148e-3 * ebctAdj + 1.208e-1) - 2.71e-6 * ebctAdj + 1.097e-5;
  const Af = doc * (3.244e-3 * ebctAdj + 5.383e-1) + 1.033e-5 * ebctAdj + 1.759e-5;
  const D = doc * (-1.079e-5 * ebctAdj + 4.457e-4) + 1.861e-5 * ebctAdj - 2.809e-4;
  const bvMax = doc <= 1.5 ? 40000 : 20000;
  const bv: number[] = [];
  for (let v = 2000; v <= bvMax; v += 100) bv.push(v);
  return { bv, xNorm: bv.map((v) => (A0 + Af / (1 + 100 * Math.exp(-D * v))) / doc) };
}

const nearestIdx = (arr: number[], target: number) =>
  arr.reduce((best, v, i) => (Math.abs(v - target) < Math.abs(arr[best] - target) ? i : best), 0);

/** Effluent DOC and UV254 at a given bed volume (tidywater::gac_toc, "coag" pretreatment). */
export function gacToc(ph: number, doc: number, ebct: 10 | 20, model: GacModel, media: Media, bedVol: number) {
  const c = gacRun(ph, doc, ebct, model, media);
  const docOut = c.xNorm[nearestIdx(c.bv, bedVol)] * doc;
  return { doc: docOut, uv254: 0.0195 * docOut - 0.0077 };
}

/** Bed volumes to reach a target effluent DOC (tidywater::gacbv_toc); null when outside the model's range. */
export function gacbvToc(ph: number, doc: number, ebct: 10 | 20, model: GacModel, media: Media, targetDoc: number) {
  const c = gacRun(ph, doc, ebct, model, media);
  const r = targetDoc / doc;
  if (r < Math.min(...c.xNorm) || r > Math.max(...c.xNorm)) return null;
  return c.bv[nearestIdx(c.xNorm, r)];
}

/** tidywater::decarbonate_ph - strip a fraction (0-1) of the dissolved CO2, e.g. with an air stripper. */
export function decarbonatePh(w: Water, co2Removed: number): DoseResult {
  return chemdosePh(w, { co2: -mToMgPerL(w.h2co3 * co2Removed, MW.co2) });
}
