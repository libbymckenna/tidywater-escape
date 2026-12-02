import type { ChartSpec } from "../game/types";
import { svg } from "./dom";

const W = 600;
const H = 300;
const M = { l: 52, r: 16, t: 14, b: 44 };

function niceTicks(min: number, max: number, n = 5): number[] {
  const span = max - min;
  const raw = span / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-6; v += step) out.push(Number(v.toPrecision(10)));
  return out;
}

const fmt = (v: number) => (Math.abs(v) >= 1000 ? `${v / 1000}k` : String(Number(v.toPrecision(4))));

export function drawChart(spec: ChartSpec): SVGSVGElement {
  const root = svg("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart", role: "img", "aria-label": `${spec.yLabel} versus ${spec.xLabel}` });
  const sx = (x: number) => M.l + ((x - spec.xmin) / (spec.xmax - spec.xmin)) * (W - M.l - M.r);
  const ty = (y: number) => (spec.logY ? Math.log10(Math.max(y, 1e-12)) : y);
  const y0 = ty(spec.ymin);
  const y1 = ty(spec.ymax);
  const sy = (y: number) => H - M.b - ((ty(y) - y0) / (y1 - y0)) * (H - M.t - M.b);

  // grid + ticks
  for (const t of niceTicks(spec.xmin, spec.xmax)) {
    root.append(svg("line", { x1: sx(t), x2: sx(t), y1: M.t, y2: H - M.b, class: "grid" }));
    root.append(svg("text", { x: sx(t), y: H - M.b + 16, class: "tick", "text-anchor": "middle" }, fmt(t)));
  }
  const yticks = spec.logY
    ? Array.from({ length: Math.round(y1 - y0) + 1 }, (_, i) => 10 ** (Math.round(y0) + i)).filter((v) => v >= spec.ymin && v <= spec.ymax)
    : niceTicks(spec.ymin, spec.ymax);
  for (const t of yticks) {
    root.append(svg("line", { x1: M.l, x2: W - M.r, y1: sy(t), y2: sy(t), class: "grid" }));
    root.append(svg("text", { x: M.l - 8, y: sy(t) + 4, class: "tick", "text-anchor": "end" }, fmt(t)));
  }
  root.append(svg("line", { x1: M.l, x2: W - M.r, y1: H - M.b, y2: H - M.b, class: "axis" }));
  root.append(svg("line", { x1: M.l, x2: M.l, y1: M.t, y2: H - M.b, class: "axis" }));
  root.append(svg("text", { x: (M.l + W - M.r) / 2, y: H - 6, class: "axislabel", "text-anchor": "middle" }, spec.xLabel));
  const yl = svg("text", { x: 14, y: (M.t + H - M.b) / 2, class: "axislabel", "text-anchor": "middle", transform: `rotate(-90 14 ${(M.t + H - M.b) / 2})` }, spec.yLabel);
  root.append(yl);

  for (const v of spec.vlines ?? []) {
    if (v.x < spec.xmin || v.x > spec.xmax) continue;
    root.append(svg("line", { x1: sx(v.x), x2: sx(v.x), y1: M.t, y2: H - M.b, class: "refline", stroke: v.color ?? "var(--amber)" }));
    root.append(svg("text", { x: sx(v.x) + 4, y: M.t + 12, class: "reflabel", fill: v.color ?? "var(--amber)" }, v.label));
  }
  for (const hl of spec.hlines ?? []) {
    root.append(svg("line", { x1: M.l, x2: W - M.r, y1: sy(hl.y), y2: sy(hl.y), class: "refline", stroke: hl.color ?? "var(--amber)" }));
    root.append(svg("text", { x: W - M.r - 4, y: sy(hl.y) - 4, class: "reflabel", fill: hl.color ?? "var(--amber)", "text-anchor": "end" }, hl.label));
  }

  for (const s of spec.series) {
    const d = s.points
      .filter(([, y]) => y >= spec.ymin * 0.999 && Number.isFinite(y))
      .map(([x, y], i) => `${i ? "L" : "M"}${sx(x).toFixed(1)},${sy(Math.min(Math.max(y, spec.ymin), spec.ymax)).toFixed(1)}`)
      .join(" ");
    root.append(svg("path", { d, class: "series", stroke: s.color, "stroke-dasharray": s.dash ? "6 5" : "none" }));
  }

  // legend
  spec.series.forEach((s, i) => {
    const x = M.l + 10 + i * 130;
    root.append(svg("line", { x1: x, x2: x + 18, y1: M.t + 10, y2: M.t + 10, stroke: s.color, "stroke-width": 3, "stroke-dasharray": s.dash ? "5 3" : "none" }));
    root.append(svg("text", { x: x + 24, y: M.t + 14, class: "legend" }, s.name));
  });
  return root;
}
