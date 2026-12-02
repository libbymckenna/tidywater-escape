// Checks the TypeScript chemistry engine against values produced by the real tidywater R package.
// Regenerate the fixture with: Rscript scripts/make_reference.R
import { describe, expect, it } from "vitest";
import ref from "./fixtures/tidywater_reference.json";
import {
  chemdosePh,
  decarbonatePh,
  chemdoseToc,
  defineWater,
  gacbvToc,
  gacToc,
  requiredTocRemoval,
  solvedosePh,
  type CoagCoeff,
  type Dose,
  type GacModel,
  type Media,
} from "../src/chem";

const waters = ref.waters.map((w) => defineWater(w));
const rel = (a: number, b: number, tol = 1e-6) => expect(Math.abs(a - b) / Math.abs(b)).toBeLessThan(tol);

describe("define_water", () => {
  ref.define.forEach((r, i) => {
    it(`water ${i + 1}: ionic strength, corrected K and carbonate species`, () => {
      const w = waters[i];
      rel(w.is, r.is);
      rel(w.ks.k1co3, r.k1co3);
      rel(w.ks.k2co3, r.k2co3);
      rel(w.totCo3, r.tot_co3);
      rel(w.hco3, r.hco3);
      rel(w.co3, r.co3);
      rel(w.h2co3, r.h2co3);
    });
  });
});

describe("chemdose_ph", () => {
  ref.dose.forEach((r, i) => {
    it(`case ${i + 1}: ${JSON.stringify(r.dose)} -> pH ${r.ph}`, () => {
      const out = chemdosePh(waters[r.w - 1], r.dose as Dose);
      expect(out.ph).toBeCloseTo(r.ph, 2);
      rel(out.alk, r.alk, 2e-3);
    });
  });
});

describe("decarbonate_ph", () => {
  ref.decarb.forEach((r) => {
    it(`water ${r.w}: ${r.removed * 100}% CO2 removed`, () => {
      const out = decarbonatePh(waters[r.w - 1], r.removed);
      expect(out.ph).toBeCloseTo(r.ph, 2);
      rel(out.alk, r.alk, 2e-3);
    });
  });
});

describe("solvedose_ph", () => {
  ref.solve.forEach((r) => {
    it(`water ${r.w} to pH ${r.target}`, () => {
      const w = waters[r.w - 1];
      if (r.naoh !== null) expect(Math.abs(solvedosePh(w, r.target, "naoh") - r.naoh)).toBeLessThanOrEqual(0.2);
      else expect(solvedosePh(w, r.target, "naoh")).toBeNaN();
      if (r.hcl !== null) expect(Math.abs(solvedosePh(w, r.target, "hcl") - r.hcl)).toBeLessThanOrEqual(0.2);
      else expect(solvedosePh(w, r.target, "hcl")).toBeNaN();
    });
  });
});

describe("chemdose_toc (Edwards)", () => {
  ref.toc.forEach((r, i) => {
    it(`case ${i + 1}`, () => {
      const dose = "alum" in r ? { alum: r.alum } : { ferricchloride: (r as { ferric: number }).ferric };
      const out = chemdoseToc({ ph: r.ph, doc: r.doc, uv254: r.uv }, dose, r.coeff as CoagCoeff);
      rel(out.doc, r.doc_out);
      rel(out.uv254, r.uv_out);
    });
  });
});

describe("GAC", () => {
  ref.gac.forEach((r, i) => {
    it(`case ${i + 1}: ${r.model}`, () => {
      const g = gacToc(r.ph, r.doc, r.ebct as 10 | 20, r.model as GacModel, r.media as Media, r.bv);
      rel(g.doc, r.doc_out);
      rel(g.uv254, r.uv_out);
      const bv = gacbvToc(r.ph, r.doc, r.ebct as 10 | 20, r.model as GacModel, r.media as Media, 0.5 * r.doc);
      expect(bv).toBeCloseTo(r.bv_half, 4);
    });
  });
});

describe("TOC removal table", () => {
  it("matches tidywater::toc_compliance_table", () => {
    for (const row of ref.toc_table) {
      const toc = (row.toc_min + (row.toc_max ?? row.toc_min + 2)) / 2;
      const alk = (row.alk_min + (row.alk_max ?? row.alk_min + 20)) / 2;
      expect(requiredTocRemoval(toc, alk)).toBe(row.required_compliance);
    }
  });
});
