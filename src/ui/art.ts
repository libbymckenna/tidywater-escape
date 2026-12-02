// Hand-built SVG art for the rooms and for Drip. Everything is vector so it scales to desktop and phone alike.
import type { Theme } from "../game/types";

const defs = `
<defs>
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#08141f"/><stop offset="1" stop-color="#10303f"/></linearGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1c27"/><stop offset="1" stop-color="#050d14"/></linearGradient>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b9fc9" stop-opacity=".85"/><stop offset="1" stop-color="#0d4c6b" stop-opacity=".9"/></linearGradient>
  <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7fe6ff" stop-opacity=".55"/><stop offset="1" stop-color="#7fe6ff" stop-opacity="0"/></radialGradient>
  <radialGradient id="amberglow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffc857" stop-opacity=".5"/><stop offset="1" stop-color="#ffc857" stop-opacity="0"/></radialGradient>
</defs>`;

const base = `<rect width="1000" height="560" fill="url(#wall)"/><rect y="400" width="1000" height="160" fill="url(#floor)"/><line x1="0" y1="400" x2="1000" y2="400" stroke="#1d4a5e" stroke-width="2"/>`;

const pipe = (x1: number, y1: number, x2: number, y2: number, w = 14) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#16384a" stroke-width="${w}" stroke-linecap="round"/><line x1="${x1}" y1="${y1 - w / 4}" x2="${x2}" y2="${y2 - w / 4}" stroke="#2a6078" stroke-width="2" stroke-linecap="round"/>`;

const scenes: Record<Theme, string> = {
  intake: `${base}
    ${pipe(0, 70, 1000, 70, 18)}${pipe(120, 70, 120, 400, 12)}${pipe(880, 70, 880, 400, 12)}
    <g stroke="#1d4a5e" stroke-width="3" fill="#0a2230"><rect x="300" y="110" width="110" height="170" rx="6"/><rect x="590" y="110" width="110" height="170" rx="6"/></g>
    <circle cx="355" cy="195" r="120" fill="url(#glow)"/><circle cx="645" cy="195" r="120" fill="url(#glow)"/>
    <g fill="#d8f6ff" opacity=".25"><rect x="304" y="114" width="102" height="162"/><rect x="594" y="114" width="102" height="162"/></g>
    <g stroke="#1d4a5e" stroke-width="3"><line x1="355" y1="110" x2="355" y2="280"/><line x1="300" y1="195" x2="410" y2="195"/><line x1="645" y1="110" x2="645" y2="280"/><line x1="590" y1="195" x2="700" y2="195"/></g>
    <path d="M0 470 C 150 455, 300 485, 450 470 S 750 455, 1000 472 L1000 560 L0 560Z" fill="url(#water)" opacity=".5"/>
    <rect x="180" y="330" width="460" height="22" rx="4" fill="#173b4d"/><rect x="200" y="352" width="14" height="60" fill="#173b4d"/><rect x="606" y="352" width="14" height="60" fill="#173b4d"/>
    <g fill="#8fe3ff" opacity=".7"><path d="M250 330 l8 -34 h18 l8 34z"/><circle cx="400" cy="312" r="18"/><rect x="474" y="298" width="16" height="32"/></g>
    <rect x="700" y="300" width="130" height="60" rx="6" fill="#0a2230" stroke="#2a6078" stroke-width="3"/><rect x="712" y="312" width="106" height="36" fill="#0e4b5c"/>
    <g fill="#5be1ff"><rect x="720" y="320" width="50" height="4"/><rect x="720" y="330" width="80" height="4"/><rect x="720" y="340" width="34" height="4"/></g>`,

  crypt: `${base}
    <g fill="#0c2430" stroke="#1d4a5e" stroke-width="3"><path d="M0 400 V150 Q100 20 200 150 V400Z"/><path d="M800 400 V150 Q900 20 1000 150 V400Z"/></g>
    <g fill="none" stroke="#1d4a5e" stroke-width="3"><path d="M200 400 V120 Q350 -40 500 120 V400"/><path d="M500 400 V120 Q650 -40 800 120 V400"/></g>
    <circle cx="500" cy="220" r="160" fill="url(#glow)" opacity=".5"/>
    <g fill="#14323f" stroke="#3a7894" stroke-width="3"><rect x="150" y="360" width="200" height="60" rx="8"/><rect x="400" y="380" width="200" height="60" rx="8"/><rect x="650" y="360" width="200" height="60" rx="8"/></g>
    <g fill="#8fe3ff" font-family="Georgia,serif" font-size="30" text-anchor="middle" opacity=".8"><text x="250" y="402">H₂CO₃</text><text x="500" y="422">HCO₃⁻</text><text x="750" y="402">CO₃²⁻</text></g>
    <g fill="#ffc857"><circle cx="90" cy="250" r="9"/><circle cx="910" cy="250" r="9"/></g><circle cx="90" cy="250" r="60" fill="url(#amberglow)"/><circle cx="910" cy="250" r="60" fill="url(#amberglow)"/>
    <g fill="#5be1ff" opacity=".8"><circle cx="330" cy="120" r="4"><animate attributeName="cy" values="110;390;110" dur="3.4s" repeatCount="indefinite"/></circle><circle cx="680" cy="100" r="4"><animate attributeName="cy" values="100;380;100" dur="2.9s" repeatCount="indefinite"/></circle></g>`,

  floc: `${base}
    ${pipe(0, 60, 1000, 60, 18)}${pipe(200, 60, 200, 200, 12)}
    <g fill="#0e2a39" stroke="#2a6078" stroke-width="3"><rect x="60" y="130" width="120" height="270" rx="10"/><rect x="820" y="140" width="130" height="260" rx="10"/></g>
    <text x="120" y="250" fill="#ffc857" font-family="monospace" font-size="26" text-anchor="middle">ALUM</text><text x="885" y="260" fill="#ff9d6e" font-family="monospace" font-size="24" text-anchor="middle">FeCl₃</text>
    <rect x="240" y="320" width="520" height="24" rx="4" fill="#173b4d"/>
    <g stroke="#8fe3ff" stroke-width="3" fill="#2b9fc9" fill-opacity=".35"><path d="M270 240 h56 l-6 80 h-44z"/><path d="M360 240 h56 l-6 80 h-44z"/><path d="M450 240 h56 l-6 80 h-44z"/><path d="M540 240 h56 l-6 80 h-44z"/><path d="M630 240 h56 l-6 80 h-44z"/></g>
    <g fill="#e6faff" opacity=".7"><circle cx="298" cy="285" r="4"/><circle cx="310" cy="300" r="3"/><circle cx="388" cy="290" r="5"/><circle cx="478" cy="278" r="4"/><circle cx="568" cy="296" r="6"/><circle cx="658" cy="286" r="3"/></g>
    <g stroke="#2a6078" stroke-width="5"><line x1="298" y1="180" x2="298" y2="300"/><line x1="388" y1="180" x2="388" y2="300"/><line x1="478" y1="180" x2="478" y2="300"/></g><rect x="260" y="170" width="440" height="14" rx="5" fill="#173b4d"/>
    <circle cx="500" cy="230" r="140" fill="url(#glow)" opacity=".35"/>`,

  carbon: `${base}
    ${pipe(0, 50, 1000, 50, 20)}
    <g fill="#071218" stroke="#2a6078" stroke-width="3"><rect x="90" y="110" width="170" height="300" rx="40"/><rect x="415" y="110" width="170" height="300" rx="40"/><rect x="740" y="110" width="170" height="300" rx="40"/></g>
    <g fill="#13262f" opacity=".9"><rect x="104" y="250" width="142" height="150" rx="30"/><rect x="429" y="250" width="142" height="150" rx="30"/><rect x="754" y="250" width="142" height="150" rx="30"/></g>
    <g fill="#8fe3ff" opacity=".35"><circle cx="130" cy="300" r="3"/><circle cx="175" cy="340" r="2"/><circle cx="215" cy="290" r="3"/><circle cx="450" cy="320" r="3"/><circle cx="520" cy="300" r="2"/><circle cx="545" cy="350" r="3"/><circle cx="780" cy="330" r="3"/><circle cx="850" cy="300" r="2"/><circle cx="870" cy="350" r="3"/></g>
    <g stroke="#5be1ff" stroke-width="3" fill="#0a2230"><circle cx="175" cy="170" r="30"/><circle cx="500" cy="170" r="30"/><circle cx="825" cy="170" r="30"/></g>
    <g stroke="#ffc857" stroke-width="3"><line x1="175" y1="170" x2="190" y2="155"/><line x1="500" y1="170" x2="488" y2="150"/><line x1="825" y1="170" x2="846" y2="176"/></g>
    ${pipe(175, 50, 175, 110, 12)}${pipe(500, 50, 500, 110, 12)}${pipe(825, 50, 825, 110, 12)}
    <circle cx="500" cy="300" r="170" fill="url(#glow)" opacity=".25"/>`,

  gate: `${base}
    <g fill="#0b1d29" stroke="#2a6078" stroke-width="4"><rect x="620" y="60" width="300" height="340" rx="150"/></g>
    <circle cx="770" cy="230" r="120" fill="#0a2230" stroke="#4fd8ff" stroke-width="6"/><circle cx="770" cy="230" r="120" fill="url(#glow)"/>
    <g stroke="#4fd8ff" stroke-width="6"><line x1="770" y1="110" x2="770" y2="350"/><line x1="650" y1="230" x2="890" y2="230"/><line x1="685" y1="145" x2="855" y2="315"/><line x1="855" y1="145" x2="685" y2="315"/></g>
    <circle cx="770" cy="230" r="22" fill="#ffc857"/>
    <g fill="#0e2a39" stroke="#2a6078" stroke-width="3"><rect x="130" y="180" width="200" height="190" rx="10"/></g>
    <g fill="#5be1ff"><rect x="150" y="205" width="160" height="12" rx="3"/><rect x="150" y="232" width="110" height="10" rx="3"/></g><circle cx="170" cy="310" r="12" fill="#ff7a90"/><circle cx="215" cy="310" r="12" fill="#ffc857"/><circle cx="260" cy="310" r="12" fill="#6be59a"/>
    <path d="M0 470 C 200 455, 400 485, 600 470 S 850 455, 1000 472 L1000 560 L0 560Z" fill="url(#water)" opacity=".4"/>`,
};

export function sceneSvg(theme: Theme): string {
  return `<svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" class="scene-art" aria-hidden="true">${defs}${scenes[theme]}</svg>`;
}

/** Drip, the hero droplet. Eyes blink via CSS. */
export const dripSvg = (size = 64) => `
<svg viewBox="0 0 64 80" width="${size}" height="${size * 1.25}" class="drip-svg" aria-hidden="true">
  <defs><linearGradient id="dripg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9eeaff"/><stop offset="1" stop-color="#1f8fc0"/></linearGradient></defs>
  <path d="M32 4 C 32 4, 6 36, 6 54 a26 26 0 0 0 52 0 C 58 36, 32 4, 32 4Z" fill="url(#dripg)" stroke="#d9f8ff" stroke-width="2"/>
  <ellipse cx="22" cy="44" rx="5" ry="8" fill="#fff" opacity=".35"/>
  <g class="eyes"><ellipse cx="24" cy="52" rx="5" ry="6" fill="#fff"/><ellipse cx="40" cy="52" rx="5" ry="6" fill="#fff"/><circle cx="25" cy="53" r="2.6" fill="#08202c"/><circle cx="41" cy="53" r="2.6" fill="#08202c"/></g>
  <path d="M26 66 q6 5 12 0" fill="none" stroke="#08202c" stroke-width="2.4" stroke-linecap="round"/>
</svg>`;
