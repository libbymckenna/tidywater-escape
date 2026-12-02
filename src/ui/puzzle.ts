// Puzzle runner: one modal shell that hosts the three puzzle kinds (sim, console, deduce).
import type { Answer, ConsoleSpec, DeduceSpec, PuzzleSpec, SimSpec } from "../game/types";
import { state } from "../game/state";
import { drawChart } from "./chart";
import { clear, esc, h } from "./dom";

type Done = (stars: number) => void;

export function openPuzzle(spec: PuzzleSpec, caseId: string, onSolved: () => void): void {
  const body = h("div", { class: "puzzle-body" });
  const msg = h("div", { class: "msg", "aria-live": "polite" });
  const hintBox = h("div", { class: "hints" });
  const hintBtn = h("button", { class: "btn ghost small" }, "");
  const modal = h("div", { class: "modal", role: "dialog", "aria-modal": "true", "aria-label": spec.title });

  const close = () => modal.remove();
  const renderHints = () => {
    clear(hintBox);
    const used = Math.min(state.hints(spec.id), spec.hints.length);
    spec.hints.slice(0, used).forEach((t, i) => hintBox.append(h("p", { class: "hint" }, h("b", null, `Hint ${i + 1}: `), t)));
    const left = spec.hints.length - used;
    hintBtn.textContent = left > 0 ? `💡 Hint (${left} left, costs a ★)` : "No more hints";
    hintBtn.toggleAttribute("disabled", left <= 0);
  };
  hintBtn.addEventListener("click", () => {
    state.useHint(spec.id);
    renderHints();
  });

  const solved: Done = (stars) => {
    clear(body);
    clear(msg);
    const l = spec.learned;
    body.append(
      h(
        "div",
        { class: "solved" },
        h("div", { class: "stars" }, "★".repeat(stars) + "☆".repeat(3 - stars)),
        h("h3", null, "Case file updated"),
        h("h4", null, l.title),
        h("div", { class: "learned", html: l.body }),
        l.code ? h("pre", { class: "rcode" }, l.code) : null,
        h("div", { class: "chips" }, l.fns.map((f) => h("span", { class: "chip" }, `${f}()`))),
        h("button", { class: "btn primary", onclick: () => (close(), onSolved()) }, "Pocket the clue"),
      ),
    );
    hintBox.remove();
    hintBtn.remove();
  };
  const win = () => solved(state.solve(spec.id, caseId));

  modal.append(
    h(
      "div",
      { class: "modal-card" },
      h("div", { class: "modal-head" }, h("h2", null, spec.title), h("button", { class: "icon-btn", "aria-label": "Close", onclick: close }, "✕")),
      h("p", { class: "story" }, spec.intro),
      h("div", { class: "goal" }, h("b", null, "Goal  "), spec.goal),
      body,
      msg,
      h("div", { class: "modal-foot" }, hintBtn, hintBox),
    ),
  );
  document.body.append(modal);
  renderHints();

  const say = (text: string, tone: "bad" | "good" | "info" = "info") => {
    clear(msg);
    msg.className = `msg ${tone}`;
    msg.textContent = text;
  };

  if (spec.kind === "sim") buildSim(spec, body, say, win);
  else if (spec.kind === "console") buildConsole(spec, body, say, win);
  else buildDeduce(spec, body, say, win);
}

// ---------------------------------------------------------------------------------------------------------------------

function answerBox(a: Answer, say: (t: string, tone?: "bad" | "good" | "info") => void, submit: () => boolean, win: () => void) {
  const input = h("input", { type: "number", step: "any", inputmode: "decimal", class: "code-input", placeholder: "?", "aria-label": a.prompt });
  const go = () => {
    if (!submit()) return;
    const v = parseFloat(input.value);
    if (!Number.isFinite(v)) return say("Type a number into the lock first.", "bad");
    const want = a.expected();
    if (Math.abs(v - want) <= a.tol) {
      say("Click. The mechanism turns...", "good");
      win();
    } else {
      const dir = v > want ? "too high" : "too low";
      say(`The lock won't give - that code is ${dir}. Re-check your calculation.`, "bad");
    }
  };
  input.addEventListener("keydown", (e) => e.key === "Enter" && go());
  return h(
    "div",
    { class: "answer" },
    h("label", null, a.prompt),
    h("div", { class: "answer-row" }, input, a.unit ? h("span", { class: "unit" }, a.unit) : null, h("button", { class: "btn primary", onclick: go }, "Try the code")),
  );
}

function buildSim(spec: SimSpec, root: HTMLElement, say: (t: string, tone?: "bad" | "good" | "info") => void, win: () => void) {
  const values: Record<string, number> = Object.fromEntries(spec.controls.map((c) => [c.id, c.value]));
  const out = h("div", { class: "sim-out" });
  const controls = h("div", { class: "controls" });

  const refresh = () => {
    const o = spec.compute(values);
    clear(out);
    out.append(h("div", { class: "readouts" }, o.readouts.map((r) => h("div", { class: `readout ${r.tone ?? ""}` }, h("span", { class: "rl" }, r.label), h("span", { class: "rv" }, r.value), r.sub ? h("span", { class: "rs" }, r.sub) : null))));
    if (o.chart) out.append(h("div", { class: "chart-wrap" }, drawChart(o.chart)));
    if (o.checks?.length) out.append(h("ul", { class: "checks" }, o.checks.map((c) => h("li", { class: c.ok ? "ok" : "no" }, `${c.ok ? "✔" : "✖"} ${c.label}`))));
    if (o.note) out.append(h("p", { class: "note" }, o.note));
    if (o.rCode) out.append(h("pre", { class: "rcode" }, o.rCode));
    lastChecksOk = (o.checks ?? []).every((c) => c.ok);
  };
  let lastChecksOk = true;

  for (const c of spec.controls) {
    const val = h("span", { class: "cv" }, "");
    const show = () => (val.textContent = c.options ? c.options[values[c.id]] : `${values[c.id]}${c.unit ? " " + c.unit : ""}`);
    const input = h("input", { type: "range", min: c.min, max: c.max, step: c.step, value: c.value, "aria-label": c.label });
    input.addEventListener("input", () => {
      values[c.id] = parseFloat(input.value);
      show();
      refresh();
    });
    show();
    controls.append(h("div", { class: "control" }, h("div", { class: "cl" }, h("span", null, c.label), val), input, c.note ? h("div", { class: "cn" }, c.note) : null));
  }
  root.append(controls, out);
  refresh();

  const attempt = () => {
    if (!lastChecksOk) {
      say("The lock doesn't budge - at least one gauge is still off. Keep adjusting.", "bad");
      return false;
    }
    return true;
  };
  if (spec.answer) root.append(answerBox(spec.answer, say, attempt, win));
  else root.append(h("button", { class: "btn primary lock", onclick: () => attempt() && (say("The lock clicks open!", "good"), win()) }, spec.lockLabel ?? "Lock it in"));
}

function buildConsole(spec: ConsoleSpec, root: HTMLElement, say: (t: string, tone?: "bad" | "good" | "info") => void, win: () => void) {
  const values: Record<string, number | string> = {};
  const code = h("div", { class: "console-code", role: "group", "aria-label": "R code" });
  for (const line of spec.code) {
    const row = h("div", { class: "cline" });
    for (const part of line) {
      if (typeof part === "string") {
        row.append(h("span", { class: "ctext", html: esc(part).replace(/(&lt;-|%&gt;%)/g, '<span class="op">$1</span>').replace(/^(\s*#.*)$/, '<span class="cmt">$1</span>') }));
        continue;
      }
      values[part.id] = part.value;
      if (part.kind === "select") {
        const sel = h("select", { class: "cinput", "aria-label": part.id }, (part.options ?? []).map((o) => h("option", { value: o, selected: o === part.value }, o)));
        sel.addEventListener("change", () => (values[part.id] = sel.value));
        row.append(sel);
      } else {
        const inp = h("input", { type: "number", step: "any", class: "cinput", value: String(part.value), style: `width:${part.width ?? 5}ch`, "aria-label": part.id });
        inp.addEventListener("input", () => (values[part.id] = parseFloat(inp.value)));
        row.append(inp);
      }
    }
    code.append(row);
  }
  const output = h("pre", { class: "console-out" }, "# press Run to evaluate");
  const run = () => {
    const r = spec.run(values);
    clear(output);
    output.append(...r.lines.map((l) => h("div", null, l)));
    for (const w of r.warnings ?? []) output.append(h("div", { class: "warn" }, `Warning message:\n${w}`));
  };
  root.append(code, h("button", { class: "btn run", onclick: run }, "▶ Run"), output, answerBox(spec.answer, say, () => true, win));
}

function buildDeduce(spec: DeduceSpec, root: HTMLElement, say: (t: string, tone?: "bad" | "good" | "info") => void, win: () => void) {
  const picked = new Set<string>();
  const cards = h("div", { class: "cards" });
  root.append(h("p", { class: "prompt" }, spec.prompt), cards);
  const notes = h("div", { class: "why" });
  const type = spec.mode === "single" ? "radio" : "checkbox";
  for (const o of spec.options) {
    const input = h("input", { type, name: spec.id, id: `o-${o.id}` });
    input.addEventListener("change", () => {
      if (spec.mode === "single") picked.clear();
      if ((input as HTMLInputElement).checked) picked.add(o.id);
      else picked.delete(o.id);
    });
    cards.append(h("label", { class: "card", for: `o-${o.id}` }, input, h("div", null, h("b", null, o.title), h("div", { class: "cbody", html: o.body }))));
  }
  root.append(
    h(
      "button",
      {
        class: "btn primary",
        onclick: () => {
          clear(notes);
          const wrong = spec.options.filter((o) => picked.has(o.id) && !o.correct);
          const missed = spec.options.filter((o) => !picked.has(o.id) && o.correct);
          if (!wrong.length && !missed.length) {
            spec.options.forEach((o) => notes.append(h("p", { class: o.correct ? "why-ok" : "why-no" }, h("b", null, `${o.title}: `), o.why)));
            say("Case closed. Your reasoning holds.", "good");
            win();
            return;
          }
          wrong.forEach((o) => notes.append(h("p", { class: "why-no" }, h("b", null, `${o.title}: `), o.why)));
          if (missed.length) notes.append(h("p", { class: "why-no" }, spec.mode === "multi" ? "You've missed at least one more." : "That isn't it."));
          say("Something doesn't add up. Re-read the evidence.", "bad");
        },
      },
      "Submit findings",
    ),
    notes,
  );
}
