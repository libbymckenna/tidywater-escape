# Tidywater Escape - reference values from the real tidywater package
# Generates tests/fixtures/tidywater_reference.json so the TypeScript chemistry engine in src/chem can be
# validated against R (npm test). Re-run whenever the engine or the tidywater version changes.
# tidywater version: 0.11.0 (installed from the local tidywater repo into a temporary library)
library(tidywater)
library(jsonlite)

waters <- list(
  list(ph = 7.5, temp = 20, alk = 100, tds = 250, ca = 40, mg = 10, na = 20, cl = 30, so4 = 40),
  list(ph = 8.2, temp = 10, alk = 60, tds = 120, ca = 20, mg = 5, na = 10, cl = 15, so4 = 10),
  list(ph = 6.9, temp = 25, alk = 220, tds = 900, ca = 90, mg = 30, na = 80, cl = 120, so4 = 150)
)

define_ref <- lapply(waters, function(w) {
  d <- do.call(define_water, w)
  list(input = w, is = d@is, tot_co3 = d@tot_co3, h2co3 = d@h2co3, hco3 = d@hco3, co3 = d@co3,
       k1co3 = d@ks$k1co3, k2co3 = d@ks$k2co3, gamma1 = calculate_activity(1, d@is, d@temp),
       gamma2 = calculate_activity(2, d@is, d@temp), alk_eq = d@alk_eq)
})

dose_cases <- list(
  list(w = 1, dose = list(alum = 30)),
  list(w = 1, dose = list(naoh = 15)),
  list(w = 1, dose = list(hcl = 20)),
  list(w = 1, dose = list(co2 = 10)),
  list(w = 1, dose = list(caoh2 = 25)),
  list(w = 2, dose = list(ferricchloride = 25)),
  list(w = 2, dose = list(alum = 40, naoh = 10)),
  list(w = 3, dose = list(h2so4 = 30)),
  list(w = 3, dose = list(na2co3 = 20, nahco3 = 10)),
  list(w = 3, dose = list(ferricsulfate = 35))
)
dose_ref <- lapply(dose_cases, function(cs) {
  d <- do.call(define_water, waters[[cs$w]])
  out <- do.call(chemdose_ph, c(list(water = d), cs$dose))
  list(w = cs$w, dose = cs$dose, ph = out@ph, alk = out@alk, is = out@is)
})

decarb_ref <- lapply(list(list(1, 0.5), list(3, 0.9)), function(x) {
  d <- do.call(define_water, waters[[x[[1]]]])
  out <- decarbonate_ph(d, co2_removed = x[[2]])
  list(w = x[[1]], removed = x[[2]], ph = out@ph, alk = out@alk)
})

solve_ref <- lapply(list(list(1, 8.0), list(2, 7.0), list(3, 7.6)), function(x) {
  d <- do.call(define_water, waters[[x[[1]]]])
  list(w = x[[1]], target = x[[2]], naoh = tryCatch(solvedose_ph(d, target_ph = x[[2]], chemical = "naoh"), error = function(e) NA),
       hcl = tryCatch(solvedose_ph(d, target_ph = x[[2]], chemical = "hcl"), error = function(e) NA))
})

toc_cases <- list(
  list(ph = 7.5, doc = 4, uv = 0.12, alum = 30, coeff = "Alum"),
  list(ph = 7.0, doc = 6, uv = 0.25, alum = 60, coeff = "Alum"),
  list(ph = 6.5, doc = 3, uv = 0.06, ferric = 20, coeff = "Ferric"),
  list(ph = 7.2, doc = 8, uv = 0.3, ferric = 50, coeff = "Ferric")
)
toc_ref <- lapply(toc_cases, function(cs) {
  d <- suppressWarnings(define_water(cs$ph, 20, 80, toc = cs$doc / 0.95, doc = cs$doc, uv254 = cs$uv))
  out <- if (!is.null(cs$alum)) chemdose_toc(d, alum = cs$alum, coeff = cs$coeff) else
    chemdose_toc(d, ferricchloride = cs$ferric, coeff = cs$coeff)
  c(cs, list(doc_out = out@doc, uv_out = out@uv254))
})

gac_ref <- lapply(list(
  list(model = "WTP", media = "12x40", ebct = 10, ph = 7.5, doc = 2.5, bv = 12000),
  list(model = "WTP", media = "12x40", ebct = 20, ph = 6.5, doc = 4, bv = 8000),
  list(model = "Zachman", media = "12x40", ebct = 10, ph = 7.5, doc = 2.5, bv = 12000),
  list(model = "Zachman", media = "8x30", ebct = 20, ph = 6.8, doc = 3, bv = 15000)
), function(cs) {
  d <- suppressWarnings(define_water(cs$ph, 20, 80, toc = cs$doc, doc = cs$doc, uv254 = 0.05))
  g <- suppressWarnings(gac_toc(d, ebct = cs$ebct, model = cs$model, media_size = cs$media, bed_vol = cs$bv))
  bv <- suppressWarnings(gacbv_toc(d, ebct = cs$ebct, model = cs$model, media_size = cs$media, target_doc = 0.5 * cs$doc))
  c(cs, list(doc_out = g@doc, uv_out = g@uv254, bv_half = as.numeric(unlist(bv))[1]))
})

dir.create("tests/fixtures", showWarnings = FALSE, recursive = TRUE)
write_json(
  list(tidywater_version = as.character(packageVersion("tidywater")), waters = waters, define = define_ref, dose = dose_ref,
       solve = solve_ref, decarb = decarb_ref, toc = toc_ref, gac = gac_ref, toc_table = tidywater::toc_compliance_table),
  "tests/fixtures/tidywater_reference.json", digits = NA, auto_unbox = TRUE, pretty = TRUE, na = "null"
)
cat("wrote tests/fixtures/tidywater_reference.json\n")
