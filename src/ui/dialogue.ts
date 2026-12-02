import type { Line, Speaker } from "../game/types";
import { dripSvg } from "./art";
import { h } from "./dom";

const BADGE: Record<Speaker, { name: string; cls: string }> = {
  SCADA: { name: "SCADA", cls: "scada" },
  Operator: { name: "The Operator", cls: "operator" },
  Drip: { name: "Drip", cls: "s-drip" },
  Narrator: { name: "", cls: "narrator" },
};

/** Plays a conversation with a typewriter effect. Click, tap, Space or Enter advances; resolves when finished. */
export function playLines(lines: Line[]): Promise<void> {
  return new Promise((resolve) => {
    let i = 0;
    let timer = 0;
    let full = "";
    let typing = false;
    const textEl = h("p", { class: "dlg-text" });
    const nameEl = h("div", { class: "dlg-name" });
    const portrait = h("div", { class: "dlg-portrait" });
    const next = h("button", { class: "dlg-next", "aria-label": "Continue" }, "Next ▸");
    const panel = h("div", { class: "dlg-panel" }, portrait, h("div", { class: "dlg-main" }, nameEl, textEl, next));
    const overlay = h("div", { class: "dialogue", role: "dialog", "aria-live": "polite", tabindex: "0" }, panel);
    document.body.append(overlay);
    overlay.focus();

    const finish = () => {
      window.clearInterval(timer);
      document.removeEventListener("keydown", onKey);
      overlay.remove();
      resolve();
    };
    const show = () => {
      const l = lines[i];
      const b = BADGE[l.who];
      panel.className = `dlg-panel ${b.cls}`;
      nameEl.textContent = b.name;
      portrait.innerHTML = l.who === "Drip" ? dripSvg(54) : l.who === "SCADA" ? '<div class="scada-eye"></div>' : l.who === "Operator" ? "📓" : "";
      full = l.text;
      textEl.textContent = "";
      typing = true;
      let n = 0;
      window.clearInterval(timer);
      timer = window.setInterval(() => {
        n += 2;
        textEl.textContent = full.slice(0, n);
        if (n >= full.length) {
          window.clearInterval(timer);
          typing = false;
        }
      }, 16);
      next.textContent = i === lines.length - 1 ? "Done ▸" : "Next ▸";
    };
    const advance = () => {
      if (typing) {
        window.clearInterval(timer);
        textEl.textContent = full;
        typing = false;
        return;
      }
      if (++i >= lines.length) finish();
      else show();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        advance();
      } else if (e.key === "Escape") finish();
    };
    overlay.addEventListener("click", advance);
    document.addEventListener("keydown", onKey);
    show();
  });
}

export function toast(text: string, kind: "info" | "trophy" = "info") {
  const el = h("div", { class: `toast ${kind}`, role: "status" }, text);
  document.body.append(el);
  window.setTimeout(() => el.classList.add("out"), 2600);
  window.setTimeout(() => el.remove(), 3200);
}
