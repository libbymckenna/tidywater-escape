// Core water chemistry - a TypeScript port of the parts of tidywater that the game teaches.
// Every equation here is copied from the R package (see scripts/make_reference.R and tests/chem.test.ts, which
// check this port against tidywater itself). Internal concentrations are molar (mol/L), like tidywater.

export const MW = {
  caco3: 100.0869,
  naoh: 39.9971,
  hcl: 36.46094,
  h2so4: 98.079,
  caoh2: 74.09268,
  co2: 44.009,
  na2co3: 105.98844,
  nahco3: 84.00661,
  alum: 594.3648, // Al2(SO4)3 . 14H2O, hydration included (as in tidywater)
  ferricchloride: 162.204,
  ferricsulfate: 558.41226,
  ach: 210.48664,
  na: 22.98977,
  ca: 40.078,
  mg: 24.305,
  cl: 35.453,
  so4: 96.0626,
} as const;

// Equilibrium constants at 25 C and enthalpies (J/mol) from tidywater::discons
const DISCONS = {
  k1co3: { k: 4.466836e-7, dh: 7700 },
  k2co3: { k: 4.677351e-11, dh: 14900 },
  water: { k: 1e-14, dh: 55830 },
};

/** van't Hoff temperature correction (Crittenden et al. 2012 eq. 5-68) */
export function kTempAdjust(dh: number, ka: number, tempC: number): number {
  const R = 8.314;
  const tempK = tempC + 273.15;
  return Math.exp((dh / R) * (1 / 298.15 - 1 / tempK) + Math.log(ka));
}

/** Davies activity coefficient (tidywater::calculate_activity). `is` is ionic strength in mol/L. */
export function calculateActivity(z: number, is: number, tempC: number): number {
  const tempK = tempC + 273.15;
  const de = 78.54 * (1 - 0.004579 * (tempK - 298) + 11.9e-6 * (tempK - 298) ** 2 + 28e-9 * (tempK - 298) ** 3);
  const a = 1.29e6 * (Math.SQRT2 / (de * tempK) ** 1.5);
  return 10 ** (-a * z * z * (Math.sqrt(is) / (1 + Math.sqrt(is)) - 0.3 * is));
}

export interface Ks {
  k1co3: number;
  k2co3: number;
}

/** Carbonate dissociation constants corrected for temperature and (optionally) ionic strength - tidywater::correct_k.
 *  Pass `is = 0` for ideal behaviour (activity coefficients of 1). */
export function correctK(tempC: number, is: number): Ks {
  const g1 = calculateActivity(1, is, tempC);
  const g2 = calculateActivity(2, is, tempC);
  return {
    k1co3: kTempAdjust(DISCONS.k1co3.dh, DISCONS.k1co3.k, tempC) / g1 ** 2,
    k2co3: kTempAdjust(DISCONS.k2co3.dh, DISCONS.k2co3.k, tempC) / g2,
  };
}

export const alpha0 = (h: number, k: Ks) => 1 / (1 + k.k1co3 / h + (k.k1co3 * k.k2co3) / h ** 2);
export const alpha1 = (h: number, k: Ks) => (k.k1co3 * h) / (h ** 2 + k.k1co3 * h + k.k1co3 * k.k2co3);
export const alpha2 = (h: number, k: Ks) => (k.k1co3 * k.k2co3) / (h ** 2 + k.k1co3 * h + k.k1co3 * k.k2co3);

/** TDS (mg/L) -> ionic strength (mol/L), Crittenden et al. (2012) eq. 5-38 */
export const isFromTds = (tds: number) => 2.5e-5 * tds;
export const tdsFromIs = (is: number) => is / 2.5e-5;
/** Conductivity (uS/cm) -> ionic strength, Snoeyink & Jenkins (1980) */
export const isFromCond = (cond: number) => 1.6e-5 * cond;

export const mgPerLToM = (mgL: number, mw: number) => mgL / mw / 1000;
export const mToMgPerL = (m: number, mw: number) => m * mw * 1000;
/** mg/L as CaCO3 -> eq/L (tidywater: convert_units(alk, "caco3", "mg/L CaCO3", "eq/L")) */
export const alkToEq = (alkMgL: number) => (alkMgL / MW.caco3 / 1000) * 2;
export const eqToAlk = (eq: number) => (eq / 2) * MW.caco3 * 1000;

/** Subset of tidywater's `water` object that the game needs. Concentrations in mol/L. */
export interface Water {
  ph: number;
  temp: number; // C
  alkEq: number; // eq/L
  tds: number; // mg/L
  na: number;
  ca: number;
  mg: number;
  cl: number;
  so4: number;
  is: number; // mol/L (0 when `ideal`: activity coefficients = 1)
  ideal: boolean; // true when no TDS/ions were supplied, so tidywater assumes ideal conditions
  ks: Ks;
  kw: number;
  h: number; // [H+] concentration (not activity)
  oh: number;
  carbAlkEq: number;
  totCo3: number;
  h2co3: number;
  hco3: number;
  co3: number;
  doc: number; // mg/L
  toc: number;
  uv254: number; // 1/cm
}

export interface WaterInput {
  ph: number;
  temp?: number;
  alk: number; // mg/L as CaCO3
  tds: number; // mg/L
  ca?: number; // mg/L as Ca
  mg?: number; // mg/L as Mg
  na?: number;
  cl?: number;
  so4?: number;
  doc?: number;
  toc?: number;
  uv254?: number;
  /** Game-only switch: pretend the water is ideal (IS = 0) to show what "forgetting to correct K" does. */
  ideal?: boolean;
}

/** tidywater::define_water (carbonate-only subset, TDS known). */
export function defineWater(inp: WaterInput): Water {
  const temp = inp.temp ?? 20;
  const kw = kTempAdjust(DISCONS.water.dh, DISCONS.water.k, temp);
  const hAct = 10 ** -inp.ph;
  const ohInit = kw / hAct;
  const alkEq = alkToEq(inp.alk);

  // tidywater first estimates carbonate with ideal constants, then re-solves once ionic strength is known; the first
  // pass does not change the final numbers, so only the corrected pass is ported here.

  // Ionic strength from TDS, then correct the constants and recompute H+ / OH- concentrations
  const is = inp.ideal ? 0 : isFromTds(inp.tds);
  const ks = correctK(temp, is);
  const g1 = calculateActivity(1, is, temp);
  const h = hAct / g1;
  const oh = ohInit / g1;
  const carbAlkEq = Math.max(alkEq - oh + h, 0);
  const totCo3 = carbAlkEq / (alpha1(h, ks) + 2 * alpha2(h, ks));
  const doc = inp.doc ?? NaN;
  return {
    ph: inp.ph,
    temp,
    alkEq,
    tds: inp.tds,
    na: mgPerLToM(inp.na ?? 0, MW.na),
    ca: mgPerLToM(inp.ca ?? 0, MW.ca),
    mg: mgPerLToM(inp.mg ?? 0, MW.mg),
    cl: mgPerLToM(inp.cl ?? 0, MW.cl),
    so4: mgPerLToM(inp.so4 ?? 0, MW.so4),
    is,
    ideal: !!inp.ideal,
    ks,
    kw,
    h,
    oh,
    carbAlkEq,
    totCo3,
    h2co3: totCo3 * alpha0(h, ks),
    hco3: totCo3 * alpha1(h, ks),
    co3: totCo3 * alpha2(h, ks),
    doc,
    toc: inp.toc ?? doc,
    uv254: inp.uv254 ?? NaN,
  };
}

/** Ionic strength computed from the major ions (tidywater calculate_ionicstrength). */
export function ionicStrengthFromIons(i: { na?: number; ca?: number; mg?: number; cl?: number; so4?: number; hco3?: number }) {
  // mol/L inputs
  return 0.5 * ((i.na ?? 0) + (i.cl ?? 0) + (i.hco3 ?? 0) + 4 * ((i.ca ?? 0) + (i.mg ?? 0) + (i.so4 ?? 0)));
}

export const toAlk = (w: Water) => eqToAlk(w.alkEq);
export const co2MgL = (w: Water) => mToMgPerL(w.h2co3, MW.co2);
