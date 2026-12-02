// The Operator's notebook: clues you've read, concepts you've learned, a growing tidywater script book, and trophies.
import { ACHIEVEMENTS, CASES, FINALE } from "../cases";
import type { Case, PuzzleSpec } from "../game/types";
import { rankFor, state } from "../game/state";
import { clear, h } from "./dom";

const ALL: Case[] = [...CASES, FINALE];

export function puzzleIndex(): Map<string, { spec: PuzzleSpec; caseId: string; caseName: string }> {
  const m = new Map<string, { spec: PuzzleSpec; caseId: string; caseName: string }>();
  for (const c of ALL) for (const hs of c.hotspots) if (hs.puzzle) m.set(hs.puzzle.id, { spec: hs.puzzle, caseId: c.id, caseName: c.name });
  return m;
}

type Tab = "clues" | "guide" | "script" | "trophies";

export function openNotebook(start: Tab = "guide") {
  const content = h("div", { class: "nb-content" });
  const tabs = h("div", { class: "tabs", role: "tablist" });
  const modal = h("div", { class: "modal", role: "dialog", "aria-modal": "true", "aria-label": "Notebook" });
  let current: Tab = start;

  const render = () => {
    clear(tabs);
    clear(content);
    (["guide", "script", "clues", "trophies"] as Tab[]).forEach((t) => {
      const label = { guide: "Field Guide", script: "Script Book", clues: "Clues", trophies: "Trophies" }[t];
      tabs.append(h("button", { class: `tab ${t === current ? "on" : ""}`, role: "tab", "aria-selected": String(t === current), onclick: () => ((current = t), render()) }, label));
    });
    const idx = puzzleIndex();
    const s = state.get();
    if (current === "guide") {
      if (!s.learned.length) content.append(h("p", { class: "empty" }, "Nothing here yet. Solve a puzzle and the Operator's notebook will fill itself in."));
      for (const l of s.learned) {
        const p = idx.get(l.puzzle);
        if (!p) continue;
        content.append(
          h(
            "article",
            { class: "entry" },
            h("div", { class: "entry-wing" }, p.caseName),
            h("h4", null, p.spec.learned.title),
            h("div", { class: "learned", html: p.spec.learned.body }),
            h("div", { class: "chips" }, p.spec.learned.fns.map((f) => h("span", { class: "chip" }, `${f}()`))),
          ),
        );
      }
    } else if (current === "script") {
      const snippets = s.learned.map((l) => idx.get(l.puzzle)).filter((p) => p?.spec.learned.code);
      if (!snippets.length) content.append(h("p", { class: "empty" }, "Your tidywater script book is empty. Every solved puzzle adds the R code behind it."));
      for (const p of snippets) {
        const code = p!.spec.learned.code!;
        content.append(
          h(
            "article",
            { class: "entry" },
            h("h4", null, p!.spec.learned.title),
            h("pre", { class: "rcode" }, code),
            h("button", { class: "btn ghost small", onclick: (e: Event) => navigator.clipboard?.writeText(code).then(() => ((e.target as HTMLElement).textContent = "Copied ✔")) }, "Copy R code"),
          ),
        );
      }
    } else if (current === "clues") {
      const notes = ALL.flatMap((c) => c.hotspots.filter((hs) => hs.note && state.has(`note:${hs.id}:${c.id}`)).map((hs) => ({ c, hs })));
      if (!notes.length) content.append(h("p", { class: "empty" }, "No clues collected. Examine the 📖 📜 🪦 objects in each room."));
      for (const { c, hs } of notes) content.append(h("article", { class: "entry" }, h("div", { class: "entry-wing" }, c.name), h("h4", null, hs.note!.title), h("div", { class: "learned", html: hs.note!.body })));
    } else {
      const stars = state.totalStars();
      const maxStars = idx.size * 3;
      content.append(
        h("div", { class: "rank" }, h("div", { class: "rank-name" }, rankFor(stars).name), h("div", null, `${stars} / ${maxStars} ★ clarity`)),
        h("h4", null, "Achievements"),
        h("ul", { class: "trophies" }, Object.entries(ACHIEVEMENTS).map(([id, a]) => h("li", { class: s.achievements.includes(id) ? "got" : "" }, h("b", null, s.achievements.includes(id) ? `🏆 ${a.name}` : "🔒 ???"), h("span", null, s.achievements.includes(id) ? a.text : "Keep investigating.")))),
      );
    }
  };
  modal.append(h("div", { class: "modal-card wide" }, h("div", { class: "modal-head" }, h("h2", null, "📓 Operator's notebook"), h("button", { class: "icon-btn", "aria-label": "Close", onclick: () => modal.remove() }, "✕")), tabs, content));
  document.body.append(modal);
  render();
}
