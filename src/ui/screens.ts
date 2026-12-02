// Screens: title, plant map (hub), room, and ending. A tiny router swaps what's inside #app.
import { ACHIEVEMENTS, CASES, FINALE, PROLOGUE, SEALED } from "../cases";
import type { Case, Hotspot } from "../game/types";
import { rankFor, state } from "../game/state";
import { dripSvg, sceneSvg } from "./art";
import { playLines, toast } from "./dialogue";
import { clear, h } from "./dom";
import { openNotebook, puzzleIndex } from "./notebook";
import { openPuzzle } from "./puzzle";

const app = () => document.getElementById("app")!;

function award(id: string) {
  if (state.achieve(id)) toast(`🏆 ${ACHIEVEMENTS[id].name}: ${ACHIEVEMENTS[id].text}`, "trophy");
}

const caseDone = (c: Case) => state.has(`case:${c.id}`);
const caseOpen = (i: number) => i === 0 || caseDone(CASES[i - 1]);
const puzzlesIn = (c: Case) => c.hotspots.filter((hs) => hs.puzzle);
const solvedIn = (c: Case) => puzzlesIn(c).filter((hs) => state.has(`puzzle:${hs.puzzle!.id}`)).length;

// ---- Title ------------------------------------------------------------------------------------------------------------
export function showTitle() {
  const root = app();
  clear(root);
  const started = state.get().flags.length > 0;
  root.append(
    h(
      "main",
      { class: "title" },
      h("div", { class: "title-art", html: dripSvg(110) }),
      h("h1", null, "DRIP"),
      h("h2", null, "Escape from Plant Nine"),
      h("p", { class: "tag" }, "A water-chemistry mystery. Wake up as a droplet in a sealed treatment plant, crack the Operator's puzzles, and learn the tidywater R package along the way."),
      h(
        "div",
        { class: "title-actions" },
        h("button", { class: "btn primary big", onclick: async () => {
          if (!state.has("seen:prologue")) {
            await playLines(PROLOGUE);
            state.set("seen:prologue");
          }
          showMap();
        } }, started ? "Continue" : "Begin investigation"),
        h("button", { class: "btn ghost", onclick: showHowTo }, "How to play"),
        started ? h("button", { class: "btn ghost", onclick: () => confirm("Erase all progress and start over?") && (state.reset(), showTitle()) }, "New game") : null,
      ),
      h("p", { class: "credit" }, "Chemistry engine ported from ", h("a", { href: "https://github.com/BrownandCaldwell-Public/tidywater", target: "_blank", rel: "noopener" }, "tidywater"), " and checked against it in the test suite."),
    ),
  );
}

function showHowTo() {
  const modal = h(
    "div",
    { class: "modal", role: "dialog", "aria-modal": "true" },
    h(
      "div",
      { class: "modal-card" },
      h("div", { class: "modal-head" }, h("h2", null, "How to play"), h("button", { class: "icon-btn", "aria-label": "Close", onclick: () => modal.remove() }, "✕")),
      h("div", { class: "learned", html: `
        <p><b>Explore.</b> Each wing of the plant is a room. Tap the glowing objects: notes are clues, gadgets are puzzles, doors lead on once the room's mystery is solved.</p>
        <p><b>Solve.</b> Puzzles are small simulations: sliders, charts, and mock R consoles that run the real tidywater equations. Some end in a code lock, so you'll have to calculate, not guess.</p>
        <p><b>Learn.</b> Every solved puzzle adds a Field Guide entry and the R code to your Script Book. That's your cheat sheet for real tidywater work.</p>
        <p><b>Hints cost clarity.</b> Each puzzle is worth 3 ★. Each hint costs one. Your rank goes from Murky Droplet to Crystal Clear.</p>
        <p><b>Story.</b> Collect all four Seals to open the Distribution Gate. Three more wings are sealed for now.</p>` }),
    ),
  );
  document.body.append(modal);
}

// ---- Plant map (hub) --------------------------------------------------------------------------------------------------
export function showMap() {
  const root = app();
  clear(root);
  const stars = state.totalStars();
  const total = puzzleIndex().size * 3;
  const cards = CASES.map((c, i) => {
    const open = caseOpen(i);
    const done = caseDone(c);
    return h(
      "button",
      { class: `wing ${done ? "done" : open ? "open" : "locked"}`, disabled: !open, onclick: () => showRoom(c) },
      h("div", { class: "wing-no" }, done ? c.seal.icon : String(c.number)),
      h("div", { class: "wing-body" }, h("h3", null, c.name), h("p", null, c.tagline), h("div", { class: "chips" }, c.fns.map((f) => h("span", { class: "chip" }, `${f}()`)))),
      h("div", { class: "wing-status" }, done ? "Cleared ✔" : open ? `${solvedIn(c)}/${puzzlesIn(c).length}` : "🔒"),
    );
  });
  const allSeals = CASES.every(caseDone);
  const gate = h(
    "button",
    { class: `wing gate ${allSeals ? (state.has("case:gate") ? "done" : "open") : "locked"}`, disabled: !allSeals, onclick: () => showRoom(FINALE) },
    h("div", { class: "wing-no" }, "🚪"),
    h("div", { class: "wing-body" }, h("h3", null, FINALE.name), h("p", null, allSeals ? FINALE.tagline : "Needs all four Seals."), h("div", { class: "seals" }, CASES.map((c) => h("span", { class: `seal ${caseDone(c) ? "got" : ""}`, title: c.seal.name }, caseDone(c) ? c.seal.icon : "◌")))),
    h("div", { class: "wing-status" }, state.has("case:gate") ? "Open ✔" : allSeals ? "Ready" : "🔒"),
  );
  const sealed = SEALED.map((w) =>
    h("div", { class: "wing sealed", "aria-disabled": "true" }, h("div", { class: "wing-no" }, "🔒"), h("div", { class: "wing-body" }, h("h3", null, w.name), h("p", null, `${w.tagline} (sealed: coming soon)`), h("div", { class: "chips" }, w.fns.map((f) => h("span", { class: "chip dim" }, `${f}()`)))), h("div", { class: "wing-status" }, "Wing " + w.number)),
  );
  root.append(
    h(
      "main",
      { class: "map" },
      h(
        "header",
        { class: "topbar" },
        h("div", { class: "brand", html: dripSvg(36) + "<span>Plant Nine</span>" }),
        h("div", { class: "rank-pill", title: "Clarity rank" }, `${rankFor(stars).name} · ${stars}/${total} ★`),
        h("button", { class: "btn ghost small", onclick: () => openNotebook() }, "📓 Notebook"),
        h("button", { class: "btn ghost small", onclick: showTitle }, "Menu"),
      ),
      h("p", { class: "map-intro" }, "Water flows left to right through the plant, and so should you. Each wing teaches a family of tidywater functions."),
      h("div", { class: "wings" }, cards, gate, h("h4", { class: "sealed-head" }, "Sealed wings (in development)"), sealed),
    ),
  );
}

// ---- Room -------------------------------------------------------------------------------------------------------------
export async function showRoom(c: Case) {
  const root = app();
  clear(root);
  const drip = h("div", { class: "drip", html: dripSvg(54), style: "left:6%; top:72%" });
  const sceneEl = h("div", { class: "scene", html: sceneSvg(c.theme) }, drip);

  const hotspotState = (hs: Hotspot) => ({
    locked: !state.hasAll(hs.requires),
    done: hs.kind === "puzzle" ? state.has(`puzzle:${hs.puzzle!.id}`) : hs.kind === "note" ? state.has(`note:${hs.id}:${c.id}`) : false,
  });

  const list = h("ul", { class: "hs-list" });
  const buttons: HTMLElement[] = [];

  const refreshStates = () => {
    clear(list);
    c.hotspots.forEach((hs, i) => {
      const s = hotspotState(hs);
      const cls = `hs ${hs.kind} ${s.locked ? "locked" : ""} ${s.done ? "done" : ""}`;
      buttons[i].className = cls;
      list.append(h("li", null, h("button", { class: `hs-item ${s.locked ? "locked" : ""} ${s.done ? "done" : ""}`, onclick: () => activate(hs, i) }, `${hs.icon} ${hs.label}${s.done ? " ✔" : s.locked ? " 🔒" : ""}`)));
    });
    const puzzlesDone = solvedIn(c);
    progress.textContent = `${puzzlesDone}/${puzzlesIn(c).length} puzzles`;
  };

  const activate = async (hs: Hotspot, i: number) => {
    drip.style.left = `${hs.x - 3}%`;
    drip.style.top = `${hs.y + 10}%`;
    const s = hotspotState(hs);
    if (s.locked) {
      toast(hs.lockedMsg ?? "Something is missing...");
      return;
    }
    await new Promise((r) => setTimeout(r, 450));
    if (hs.kind === "note") {
      state.set(`note:${hs.id}:${c.id}`);
      showNote(hs, refreshStates);
    } else if (hs.kind === "puzzle") {
      openPuzzle(hs.puzzle!, c.id, async () => {
        refreshStates();
        if (state.achieve("first")) toast(`🏆 ${ACHIEVEMENTS.first.name}: ${ACHIEVEMENTS.first.text}`, "trophy");
        if ((state.get().hintsUsed[hs.puzzle!.id] ?? 0) === 0) award("clear");
      });
    } else if (hs.kind === "exit") {
      await finishCase(c);
    }
    void i;
  };

  c.hotspots.forEach((hs, i) => {
    const b = h("button", { class: "hs", style: `left:${hs.x}%; top:${hs.y}%`, "aria-label": hs.label, onclick: () => activate(hs, i) }, h("span", { class: "ico" }, hs.icon), h("span", { class: "lbl" }, hs.label));
    buttons.push(b);
    sceneEl.append(b);
  });

  const progress = h("span", { class: "progress" });
  root.append(
    h(
      "main",
      { class: "room" },
      h("header", { class: "topbar" }, h("button", { class: "btn ghost small", onclick: showMap }, "◂ Plant map"), h("div", { class: "room-title" }, c.number === 99 ? null : h("b", null, `Wing ${c.number} `), c.name), progress, h("button", { class: "btn ghost small", onclick: () => openNotebook() }, "📓 Notebook")),
      sceneEl,
      h("p", { class: "room-tag" }, c.tagline),
      h("details", { class: "hs-details", open: true }, h("summary", null, "Things to examine"), list),
    ),
  );
  refreshStates();

  if (!state.has(`intro:${c.id}`)) {
    state.set(`intro:${c.id}`);
    await playLines(c.intro);
  }
}

function showNote(hs: Hotspot, onClose: () => void) {
  const modal = h(
    "div",
    { class: "modal", role: "dialog", "aria-modal": "true" },
    h("div", { class: "modal-card note-card" }, h("div", { class: "modal-head" }, h("h2", null, `${hs.icon} ${hs.note!.title}`), h("button", { class: "icon-btn", "aria-label": "Close", onclick: () => (modal.remove(), onClose()) }, "✕")), h("div", { class: "learned note", html: hs.note!.body }), h("p", { class: "tip" }, "Saved to your notebook's Clues tab.")),
  );
  document.body.append(modal);
}

async function finishCase(c: Case) {
  if (!state.has(`case:${c.id}`)) {
    state.set(`case:${c.id}`);
    await playLines(c.outro);
    const trophy = { "0": "ghost", "1": "buffer", "2": "floc", "3": "carbon", gate: "gate" }[c.id];
    if (trophy) award(trophy);
  }
  if (c.id === "gate") showEnding();
  else showMap();
}

// ---- Ending -----------------------------------------------------------------------------------------------------------
export function showEnding() {
  const root = app();
  clear(root);
  const stars = state.totalStars();
  root.append(
    h(
      "main",
      { class: "title ending" },
      h("div", { class: "title-art", html: dripSvg(110) }),
      h("h1", null, "The Gate is open"),
      h("h2", null, "Chapter 1 complete"),
      h("p", { class: "tag" }, `Drip steps into the distribution system. Somewhere in the old mains, the Operator is waiting, and three sealed wings (Chlorine, Corrosion, Blending) are still ticking.`),
      h("div", { class: "rank" }, h("div", { class: "rank-name" }, rankFor(stars).name), h("div", null, `${stars} / ${puzzleIndex().size * 3} ★ clarity`)),
      h("div", { class: "title-actions" }, h("button", { class: "btn primary big", onclick: () => openNotebook("script") }, "Open the Script Book"), h("button", { class: "btn ghost", onclick: showMap }, "Back to the plant"), h("button", { class: "btn ghost", onclick: showTitle }, "Menu")),
    ),
  );
}
