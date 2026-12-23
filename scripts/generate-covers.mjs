// تولید تصاویر شاخص SVG برای اخبار نمونه (بدون وابستگی به منابع خارجی).
// اجرا: node scripts/generate-covers.mjs
import { mkdirSync, writeFileSync } from "node:fs";

const W = 960, H = 600;
const out = new URL("../public/images/", import.meta.url);
mkdirSync(out, { recursive: true });

const grid = (c) => {
  let s = "";
  for (let x = 0; x <= W; x += 40) s += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="${c}" stroke-opacity="${x % 200 === 0 ? 0.28 : 0.12}"/>`;
  for (let y = 0; y <= H; y += 40) s += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${c}" stroke-opacity="${y % 200 === 0 ? 0.28 : 0.12}"/>`;
  return s;
};
const dim = (x1, y, x2, c) =>
  `<g stroke="${c}" stroke-width="2" fill="none"><line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"/><line x1="${x1}" y1="${y - 10}" x2="${x1}" y2="${y + 10}"/><line x1="${x2}" y1="${y - 10}" x2="${x2}" y2="${y + 10}"/></g>`;
const gear = (cx, cy, r, teeth, fill, hole) => {
  const pts = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = (i / (teeth * 2)) * Math.PI * 2, a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.82;
    pts.push([cx + Math.cos(a0) * rr, cy + Math.sin(a0) * rr], [cx + Math.cos(a1 - 0.001) * rr, cy + Math.sin(a1 - 0.001) * rr]);
  }
  return `<polygon points="${pts.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ")}" fill="${fill}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.32}" fill="${hole}"/>`;
};

const covers = {
  "news-forum": { bg: "#0B3B57", fg: "#E6F0F2", ac: "#E9A21A", tl: "#2FB7C0", art: (p) => {
    let people = "";
    [[300, 330, 1], [480, 300, 1.25], [660, 330, 1]].forEach(([x, y, s], i) => {
      people += `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="0" r="34" fill="${i === 1 ? p.ac : p.tl}"/><path d="M-70 120 A70 70 0 0 1 70 120 Z" fill="${i === 1 ? p.ac : p.tl}"/></g>`;
    });
    return `<rect x="190" y="440" width="580" height="22" rx="4" fill="${p.fg}" fill-opacity=".9"/>${people}${dim(190, 500, 770, p.fg)}`;
  } },
  "news-ict": { bg: "#0A2233", fg: "#E6F0F2", ac: "#2FB7C0", tl: "#E9A21A", art: (p) => {
    let racks = "";
    [220, 400, 580].forEach((x, i) => {
      racks += `<rect x="${x}" y="130" width="150" height="340" rx="8" fill="none" stroke="${p.fg}" stroke-width="3"/>`;
      for (let r = 0; r < 6; r++) racks += `<rect x="${x + 16}" y="${150 + r * 52}" width="118" height="36" rx="4" fill="${p.ac}" fill-opacity="${0.25 + ((r + i) % 3) * 0.2}"/><circle cx="${x + 36}" cy="${168 + r * 52}" r="5" fill="${(r + i) % 2 ? p.tl : p.fg}"/>`;
    });
    return `${racks}<path d="M295 130 V90 H475 V130 M655 130 V90 H475" fill="none" stroke="${p.tl}" stroke-width="3"/><circle cx="475" cy="90" r="9" fill="${p.tl}"/>${dim(220, 520, 730, p.fg)}`;
  } },
  "news-registration": { bg: "#0E7C86", fg: "#F4F7F8", ac: "#E9A21A", tl: "#0B3B57", art: (p) => {
    let cells = "";
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) cells += `<rect x="${250 + c * 80}" y="${230 + r * 62}" width="64" height="48" rx="6" fill="${p.fg}" fill-opacity="${(r * 6 + c) % 5 === 0 ? 0.95 : 0.22}"/>`;
    return `<rect x="220" y="110" width="520" height="400" rx="14" fill="${p.tl}" fill-opacity=".55" stroke="${p.fg}" stroke-width="3"/><rect x="220" y="110" width="520" height="70" rx="14" fill="${p.tl}"/><circle cx="290" cy="110" r="12" fill="${p.ac}"/><circle cx="670" cy="110" r="12" fill="${p.ac}"/>${cells}<path d="M565 355 l22 22 l44 -52" fill="none" stroke="${p.ac}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`;
  } },
  "news-factory": { bg: "#123B4A", fg: "#E6F0F2", ac: "#E9A21A", tl: "#2FB7C0", art: (p) => {
    let roof = `M150 470 V300`;
    for (let i = 0; i < 5; i++) roof += ` L${150 + i * 110} 220 V300 L${260 + i * 110} 300`;
    roof += ` V470 Z`;
    return `<path d="${roof}" fill="${p.fg}" fill-opacity=".14" stroke="${p.fg}" stroke-width="3" stroke-linejoin="round"/><rect x="700" y="130" width="46" height="170" fill="${p.tl}"/><rect x="694" y="118" width="58" height="16" fill="${p.ac}"/>${gear(300, 400, 70, 10, p.ac, "#123B4A")}${gear(430, 360, 46, 8, p.tl, "#123B4A")}<rect x="150" y="470" width="660" height="10" fill="${p.fg}"/>${dim(150, 520, 810, p.fg)}`;
  } },
  "news-call": { bg: "#E9A21A", fg: "#0A2233", ac: "#0B3B57", tl: "#FFFFFF", art: (p) => {
    let arcs = "";
    [70, 120, 170].forEach((r, i) => (arcs += `<path d="M${560 + r * 0.2} ${300 - r} A${r} ${r} 0 0 1 ${560 + r * 0.2} ${300 + r}" fill="none" stroke="${p.fg}" stroke-width="${10 - i * 2}" stroke-linecap="round"/>`));
    return `<path d="M270 240 H380 L560 140 V460 L380 360 H270 Z" fill="${p.ac}"/><rect x="215" y="240" width="70" height="120" rx="10" fill="${p.fg}"/><path d="M320 360 L350 470 H410 L390 360" fill="${p.fg}"/>${arcs}${dim(215, 520, 740, p.fg)}`;
  } },
  "news-safety": { bg: "#0B3B57", fg: "#E6F0F2", ac: "#E9A21A", tl: "#2FB7C0", art: (p) => `<path d="M310 340 A170 170 0 0 1 650 340 Z" fill="${p.ac}"/><rect x="450" y="150" width="60" height="190" rx="10" fill="${p.ac}" stroke="#0B3B57" stroke-width="6"/><rect x="270" y="340" width="420" height="40" rx="14" fill="${p.ac}"/><path d="M480 420 l110 40 v60 c0 60 -60 90 -110 110 c-50 -20 -110 -50 -110 -110 v-60 Z" transform="translate(0 -50) scale(.9) translate(53 0)" fill="${p.tl}" fill-opacity=".9"/><path d="M440 470 l30 30 l56 -64" fill="none" stroke="${p.bg ?? "#0B3B57"}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" transform="translate(5 10)"/>` },
};

for (const [name, c] of Object.entries(covers)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-hidden="true"><rect width="${W}" height="${H}" fill="${c.bg}"/>${grid(c.fg)}${c.art({ ...c })}</svg>\n`;
  writeFileSync(new URL(`${name}.svg`, out), svg);
  console.log("✔", name);
}
