// Generates the original vector illustrations used on the site (no third-party images, no real people).
// Usage: node scripts/gen-illustrations.mjs  -> writes public/img/*.svg
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "img");
mkdirSync(OUT, { recursive: true });

const NAVY = "#2e1065";
const SKIN = { a: "#ffdbac", b: "#e0a56b", c: "#a86b3c", d: "#6f4426" };
const HAIR = { black: "#22160f", brown: "#6b3f1d", blond: "#f2b632", red: "#c2410c" };

/** One child, drawn around the hip point (x, y). Points are relative to the hip. */
function kid({ x, y, skin, hair, hairStyle = "short", shirt, shorts, arms, legs, scale = 1, flip = false, number }) {
  const [la, ra] = arms;
  const [ll, rl] = legs;
  const sx = flip ? -1 : 1;
  const line = (x1, y1, x2, y2, c, w) =>
    `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
  const cap = `<path d="M-23 -88c0-18 10-26 23-26s23 8 23 26c-8-9-14-12-23-12s-15 3-23 12z" fill="${hair}"/>`;
  const hairBack =
    hairStyle === "long"
      ? `<path d="M-25 -88c0-22 11-30 25-30s25 8 25 30v30c0 7-8 8-10 2l-2-20h-26l-2 20c-2 6-10 5-10-2z" fill="${hair}"/>`
      : "";
  const hairFront =
    hairStyle === "curly"
      ? `<g fill="${hair}"><circle cx="-14" cy="-104" r="13"/><circle cx="0" cy="-110" r="14"/><circle cx="14" cy="-104" r="13"/><circle cx="-21" cy="-92" r="9"/><circle cx="21" cy="-92" r="9"/></g>`
      : cap;
  return `<g transform="translate(${x} ${y}) scale(${sx * scale} ${scale})">
    ${line(-8, 0, ll[0], ll[1], skin, 13)}${line(8, 0, rl[0], rl[1], skin, 13)}
    <ellipse cx="${ll[0] + 3}" cy="${ll[1] + 4}" rx="13" ry="7" fill="${NAVY}"/>
    <ellipse cx="${rl[0] + 3}" cy="${rl[1] + 4}" rx="13" ry="7" fill="${NAVY}"/>
    <rect x="-20" y="-14" width="40" height="26" rx="8" fill="${shorts}"/>
    ${line(-19, -50, la[0], la[1], skin, 11)}${line(19, -50, ra[0], ra[1], skin, 11)}
    <rect x="-21" y="-66" width="42" height="62" rx="14" fill="${shirt}"/>
    ${number ? `<text x="0" y="-30" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="22" fill="#fff" transform="scale(${sx} 1)">${number}</text>` : ""}
    <rect x="-7" y="-72" width="14" height="10" rx="4" fill="${skin}"/>
    ${hairBack}<circle cx="0" cy="-86" r="23" fill="${skin}"/>
    ${hairFront}
    <circle cx="-8" cy="-84" r="2.6" fill="${NAVY}"/><circle cx="8" cy="-84" r="2.6" fill="${NAVY}"/>
    <path d="M-8 -75q8 8 16 0" stroke="${NAVY}" stroke-width="2.6" stroke-linecap="round" fill="none"/>
  </g>`;
}

/** A child in a sports wheelchair with raised arms, drawn around the seat point (x, y). */
function wheelchairKid({ x, y, skin, hair, shirt, scale = 1 }) {
  const stroke = (d, w, c = NAVY) => `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <circle cx="0" cy="44" r="38" fill="#fff" fill-opacity=".35" stroke="${NAVY}" stroke-width="6"/>
    <circle cx="0" cy="44" r="6" fill="${NAVY}"/>
    ${stroke("M0 44L0 8M0 44L34 44M0 44L-24 70M0 44L-30 18", 2.5)}
    ${stroke("M-34 0H32", 10)}${stroke("M-34 -2L-40 -66", 7)}${stroke("M32 0L50 54", 7)}
    <circle cx="52" cy="76" r="11" fill="#fff" stroke="${NAVY}" stroke-width="5"/>
    ${stroke("M0 -4H36L42 48", 13, skin)}
    <ellipse cx="46" cy="56" rx="13" ry="7" fill="${NAVY}"/>
    ${stroke("M-14 -50L-40 -108", 11, skin)}${stroke("M16 -50L40 -106", 11, skin)}
    <rect x="-26" y="-72" width="46" height="70" rx="14" fill="${shirt}"/>
    <rect x="-8" y="-78" width="14" height="10" rx="4" fill="${skin}"/>
    <circle cx="-2" cy="-98" r="23" fill="${skin}"/>
    <path d="M-25 -100c0-18 10-26 23-26s23 8 23 26c-8-9-14-12-23-12s-15 3-23 12z" fill="${hair}"/>
    <circle cx="-10" cy="-96" r="2.6" fill="${NAVY}"/><circle cx="6" cy="-96" r="2.6" fill="${NAVY}"/>
    <path d="M-10 -87q8 8 16 0" stroke="${NAVY}" stroke-width="2.6" stroke-linecap="round" fill="none"/>
  </g>`;
}
function ball(x, y, r = 22) {
  return `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#fff" stroke="${NAVY}" stroke-width="3"/>
    <path d="M0 ${-r * 0.45}l${r * 0.43} ${r * 0.31}-${r * 0.16} ${r * 0.5}h-${r * 0.54}l-${r * 0.16}-${r * 0.5}z" fill="${NAVY}"/>
    <path d="M0 ${-r * 0.45}V${-r}M${r * 0.43} ${-r * 0.14}l${r * 0.5}-${r * 0.2}M${r * 0.27} ${r * 0.36}l${r * 0.3} ${r * 0.45}M-${r * 0.27} ${r * 0.36}l-${r * 0.3} ${r * 0.45}M-${r * 0.43} -${r * 0.14}l-${r * 0.5}-${r * 0.2}" stroke="${NAVY}" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
}

const star = (x, y, s, c) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0-10l3 6.5 7 .8-5.2 4.8 1.5 7-6.3-3.6-6.3 3.6 1.5-7L-10-2.7l7-.8z" fill="${c}"/>`;
const dots = (list) => list.map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join("");

const svg = (w, h, title, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}">${body}</svg>\n`;

// ---------- Hero: three children celebrating on the pitch ----------
const hero = svg(
  640,
  560,
  "Tres niños y niñas celebrando con un balón en un campo de fútbol",
  `
  <ellipse cx="320" cy="500" rx="300" ry="52" fill="#0b7a5a"/>
  <ellipse cx="320" cy="492" rx="300" ry="46" fill="#12a679"/>
  <path d="M60 492q260-26 520 0" stroke="#fff" stroke-opacity=".55" stroke-width="4" fill="none"/>
  <circle cx="320" cy="258" r="212" fill="#ffc933"/>
  <circle cx="320" cy="258" r="212" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-dasharray="2 14" stroke-linecap="round"/>
  <path d="M120 150h400" stroke="none"/>
  ${dots([[96, 96, 9, "#14b8a6"], [548, 120, 12, "#6d28d9"], [540, 330, 8, "#e8456b"], [78, 330, 11, "#0f766e"], [470, 52, 7, "#fff"]])}
  ${star(150, 70, 1.6, "#fff")}${star(520, 210, 1.3, "#14b8a6")}${star(70, 214, 1.1, "#6d28d9")}${star(420, 40, 1, "#e8456b")}
  ${kid({ x: 128, y: 410, skin: SKIN.c, hair: HAIR.black, hairStyle: "curly", shirt: "#6d28d9", shorts: NAVY, number: "7", arms: [[-62, -112], [60, -108]], legs: [[-18, 72], [20, 72]], scale: 0.95 })}
  ${kid({ x: 262, y: 396, skin: SKIN.a, hair: HAIR.blond, shirt: "#14b8a6", shorts: NAVY, number: "10", arms: [[-58, -20], [52, -84]], legs: [[-26, 82], [46, 40]], scale: 1.1 })}
  ${kid({ x: 396, y: 410, skin: SKIN.b, hair: HAIR.brown, hairStyle: "long", shirt: "#0f766e", shorts: NAVY, number: "9", arms: [[-60, -108], [62, -104]], legs: [[-18, 72], [22, 72]], scale: 0.95 })}
  ${wheelchairKid({ x: 520, y: 400, skin: SKIN.d, hair: HAIR.black, shirt: "#e8456b" })}
  ${ball(330, 482, 24)}
  <g transform="translate(494 120) rotate(8)"><rect width="116" height="62" rx="18" fill="#fff"/><path d="M26 22c0-8 14-8 14 0 0 8-14 14-14 14s-14-6-14-14c0-8 14-8 14 0z" transform="translate(12 6)" fill="#e8456b"/>
  <text x="62" y="26" font-family="Arial,sans-serif" font-weight="800" font-size="15" fill="${NAVY}">+128</text><text x="62" y="46" font-family="Arial,sans-serif" font-size="12" fill="#3a4470">equipos</text></g>
`,
);

// ---------- Card illustrations (480x320) ----------
const cardBg = (c1, c2) =>
  `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="480" height="320" rx="0" fill="url(#g)"/>`;

const equipment = svg(
  480,
  320,
  "Camiseta, botas y balón de un equipo infantil",
  `${cardBg("#ffe39a", "#ffc933")}
  ${dots([[60, 60, 10, "#fff"], [420, 80, 14, "#14b8a6"], [400, 260, 9, "#6d28d9"]])}
  <ellipse cx="240" cy="276" rx="190" ry="22" fill="#000" opacity=".12"/>
  <path d="M150 80l50-24c12 22 68 22 80 0l50 24 36 54-44 24-12-22v136H170V136l-12 22-44-24z" fill="#6d28d9"/>
  <path d="M200 56c12 22 68 22 80 0" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>
  <text x="240" y="190" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="64" fill="#fff">10</text>
  ${ball(120, 252, 34)}
  <g transform="translate(330 232)"><path d="M0 0h70c14 0 22 10 22 24v8H0z" fill="${NAVY}"/><path d="M0 0l-6-34h30l10 34z" fill="#14b8a6"/><path d="M10 32h82" stroke="#fff" stroke-width="5" stroke-dasharray="4 8" stroke-linecap="round"/></g>`,
);

const travel = svg(
  480,
  320,
  "Autobús con niños y niñas camino de un torneo",
  `${cardBg("#bfe6ff", "#7cc4ff")}
  <circle cx="400" cy="62" r="34" fill="#ffe39a"/>
  <g fill="#fff"><ellipse cx="90" cy="70" rx="46" ry="16"/><ellipse cx="124" cy="60" rx="30" ry="14"/><ellipse cx="300" cy="104" rx="40" ry="13"/></g>
  <rect y="248" width="480" height="72" fill="#4b5675"/><path d="M0 284h480" stroke="#fff" stroke-width="5" stroke-dasharray="26 22"/>
  <rect x="50" y="112" width="380" height="140" rx="26" fill="#14b8a6"/>
  <rect x="50" y="196" width="380" height="14" fill="#6d28d9"/>
  ${[0, 1, 2, 3, 4].map((i) => `<rect x="${78 + i * 66}" y="132" width="52" height="52" rx="12" fill="#e9f6ff"/>`).join("")}
  <circle cx="104" cy="158" r="16" fill="${SKIN.c}"/><circle cx="170" cy="158" r="16" fill="${SKIN.a}"/><circle cx="236" cy="158" r="16" fill="${SKIN.b}"/><circle cx="302" cy="158" r="16" fill="${SKIN.d}"/>
  <path d="M96 150c4-10 18-10 22 0z" fill="${HAIR.black}"/><path d="M162 150c4-10 18-10 22 0z" fill="${HAIR.blond}"/><path d="M228 150c4-10 18-10 22 0z" fill="${HAIR.brown}"/>
  <path d="M366 132h48c8 0 14 6 14 14v38h-62z" fill="#e9f6ff"/>
  <circle cx="130" cy="256" r="28" fill="${NAVY}"/><circle cx="130" cy="256" r="12" fill="#cfd6f5"/><circle cx="350" cy="256" r="28" fill="${NAVY}"/><circle cx="350" cy="256" r="12" fill="#cfd6f5"/>
  ${ball(240, 90, 20)}`,
);

const fees = svg(
  480,
  320,
  "Carné federativo con un visto y monedas",
  `${cardBg("#c9f2e3", "#7fdcbc")}
  ${dots([[70, 250, 12, "#fff"], [430, 70, 10, "#ffc933"], [60, 80, 8, "#6d28d9"]])}
  <g transform="rotate(-6 240 160)"><rect x="100" y="70" width="280" height="180" rx="22" fill="#fff"/><rect x="100" y="70" width="280" height="48" rx="22" fill="#6d28d9"/><rect x="100" y="96" width="280" height="22" fill="#6d28d9"/>
  <text x="124" y="102" font-family="Arial,sans-serif" font-weight="800" font-size="20" fill="#fff">LICENCIA 2026</text>
  <circle cx="156" cy="170" r="30" fill="${SKIN.b}"/><path d="M130 160c4-24 48-24 52 0z" fill="${HAIR.brown}"/><rect x="218" y="150" width="130" height="12" rx="6" fill="#d7defa"/><rect x="218" y="176" width="90" height="12" rx="6" fill="#d7defa"/><rect x="124" y="214" width="224" height="12" rx="6" fill="#eef1fd"/></g>
  <circle cx="352" cy="232" r="42" fill="#12a679"/><path d="M332 232l14 14 26-30" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="92" cy="226" r="22" fill="#ffc933" stroke="#e5a900" stroke-width="4"/><text x="92" y="234" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="22" fill="#a67700">€</text>`,
);

const coach = svg(
  480,
  320,
  "Entrenadora voluntaria con un niño practicando con el balón",
  `${cardBg("#ffd1dc", "#ff9db4")}
  ${dots([[50, 60, 10, "#fff"], [440, 60, 12, "#ffc933"], [430, 250, 9, "#6d28d9"]])}
  <ellipse cx="240" cy="296" rx="210" ry="16" fill="#0b7a5a"/><rect x="0" y="290" width="480" height="30" fill="#12a679"/>
  ${kid({ x: 150, y: 228, skin: SKIN.b, hair: HAIR.black, hairStyle: "long", shirt: NAVY, shorts: "#6d28d9", scale: 1.2, arms: [[-48, -30], [60, -62]], legs: [[-14, 64], [14, 64]] })}
  <g transform="translate(120 140)"><circle r="6" fill="#ffc933" stroke="${NAVY}" stroke-width="2"/></g>
  ${kid({ x: 340, y: 238, skin: SKIN.a, hair: HAIR.red, shirt: "#14b8a6", shorts: NAVY, number: "5", scale: 0.95, flip: true, arms: [[-50, -70], [50, -30]], legs: [[-22, 70], [34, 50]] })}
  ${ball(262, 288, 20)}
  <path d="M210 104l24-12" stroke="${NAVY}" stroke-width="4" stroke-linecap="round"/><circle cx="238" cy="90" r="9" fill="#ffc933" stroke="${NAVY}" stroke-width="3"/>`,
);

const volunteer = svg(
  640,
  520,
  "Entrenador voluntario y dos niños con una pizarra táctica",
  `
  <rect x="30" y="40" width="580" height="440" rx="48" fill="#ffffff" fill-opacity=".14"/>
  <ellipse cx="320" cy="470" rx="290" ry="30" fill="#0b7a5a"/><ellipse cx="320" cy="464" rx="290" ry="26" fill="#12a679"/>
  <g transform="translate(360 90)"><rect width="220" height="150" rx="14" fill="#fff"/><rect x="8" y="8" width="204" height="134" rx="8" fill="#12a679"/><circle cx="110" cy="75" r="26" fill="none" stroke="#fff" stroke-width="3" stroke-opacity=".8"/><path d="M110 8v134" stroke="#fff" stroke-width="3" stroke-opacity=".8"/><path d="M52 52l50 20M130 98l46-34" stroke="#ffc933" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 10"/><circle cx="52" cy="52" r="9" fill="#14b8a6"/><circle cx="130" cy="98" r="9" fill="#6d28d9"/><circle cx="176" cy="64" r="9" fill="#e8456b"/><path d="M60 150v40M160 150v40" stroke="#fff" stroke-width="8" stroke-linecap="round"/></g>
  ${kid({ x: 150, y: 372, skin: SKIN.d, hair: HAIR.black, shirt: "#ffc933", shorts: NAVY, scale: 1.3, arms: [[-56, -70], [70, -78]], legs: [[-16, 76], [18, 76]] })}
  <g transform="translate(150 372) scale(1.3)"><path d="M-6 -62l6 20 6-20" stroke="${NAVY}" stroke-width="3" fill="none"/><circle cx="0" cy="-36" r="6" fill="${NAVY}"/></g>
  ${kid({ x: 316, y: 410, skin: SKIN.a, hair: HAIR.blond, hairStyle: "curly", shirt: "#6d28d9", shorts: NAVY, number: "8", scale: .9, arms: [[-52, -90], [54, -24]], legs: [[-16, 70], [18, 70]] })}
  ${kid({ x: 450, y: 416, skin: SKIN.b, hair: HAIR.brown, hairStyle: "long", shirt: "#e8456b", shorts: NAVY, number: "3", scale: .85, flip: true, arms: [[-50, -92], [50, -30]], legs: [[-16, 70], [18, 70]] })}
  ${ball(236, 466, 20)}
  ${star(70, 90, 1.6, "#ffc933")}${star(560, 300, 1.2, "#fff")}${star(90, 250, 1, "#fff")}
`,
);

// ---------- Prosthetic running blade ----------
const prosthetic = svg(
  480,
  320,
  "Prótesis deportiva de carrera sobre una pista de atletismo",
  `${cardBg("#ddd6fe", "#a78bfa")}
  <circle cx="400" cy="62" r="30" fill="#fde68a"/>
  <g fill="#fff"><ellipse cx="90" cy="64" rx="44" ry="15"/><ellipse cx="124" cy="54" rx="28" ry="13"/></g>
  <rect y="236" width="480" height="84" fill="#be123c"/>
  <path d="M0 262h480M0 288h480" stroke="#fff" stroke-width="4" stroke-dasharray="1 0" opacity=".8"/>
  <g transform="translate(150 40)">
    <path d="M62 8c-18 0-30 12-30 30v34c0 10 8 16 18 16h26c10 0 18-6 18-16V38c0-18-12-30-32-30z" fill="${SKIN.b}"/>
    <rect x="28" y="70" width="80" height="26" rx="12" fill="#2e1065"/>
    <path d="M68 96c0 70 10 108 62 126" stroke="#0f172a" stroke-width="20" stroke-linecap="round" fill="none"/>
    <path d="M68 96c0 70 10 108 62 126" stroke="#14b8a6" stroke-width="6" stroke-linecap="round" fill="none" stroke-dasharray="2 12"/>
    <rect x="112" y="214" width="46" height="14" rx="7" fill="#0f172a"/>
  </g>
  <g transform="translate(330 150)"><circle r="34" fill="#fbbf24" stroke="#b45309" stroke-width="5"/><path d="M-12 -4l8 8 16-18" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
  <circle cx="80" cy="200" r="9" fill="#fff"/><circle cx="420" cy="230" r="12" fill="#14b8a6"/>`,
);

// ---------- Logo stand-in (the official logo is a PNG supplied by the entity: public/img/logo.png) ----------
function logoGroup() {
  const small = (x, y, shirt, skin, hair, style = "short") =>
    kid({ x, y, skin, hair, hairStyle: style, shirt, shorts: "#2e1065", scale: 0.3, arms: [[-48, -90], [48, -60]], legs: [[-16, 60], [16, 60]] });
  return `
  <path d="M30 120A70 70 0 1 1 168 84" stroke="#6d28d9" stroke-width="7" stroke-linecap="round" fill="none"/>
  <path d="M42 112A58 58 0 0 1 120 46" stroke="#0f766e" stroke-width="3" stroke-linecap="round" fill="none"/>
  <circle cx="118" cy="30" r="9" fill="#6d28d9"/>
  ${small(52, 124, "#0f766e", SKIN.a, HAIR.black, "long")}
  ${small(74, 130, "#6d28d9", SKIN.b, HAIR.brown)}
  ${kid({ x: 100, y: 112, skin: SKIN.a, hair: HAIR.brown, hairStyle: "long", shirt: "#6d28d9", shorts: "#6d28d9", scale: 0.42, arms: [[-60, -100], [64, -120]], legs: [[-30, 70], [34, 50]] })}
  ${small(128, 128, "#0f766e", SKIN.c, HAIR.black)}
  ${wheelchairKid({ x: 150, y: 124, skin: SKIN.a, hair: HAIR.brown, shirt: "#6d28d9", scale: 0.26 })}
  <g transform="translate(158 40)"><path d="M0 -12c-8 0-12 5-12 11 0 6 4 9 8 14l-9 14 6 4 9-12 9 12 6-4-9-14c4-5 8-8 8-14 0-6-4-11-12-11z" fill="#7c3aed"/></g>
  <path d="M26 150c18 6 32 14 44 30-20 4-40-4-56-24zM174 150c-18 6-32 14-44 30 20 4 40-4 56-24z" fill="#0f766e"/>`;
}
const logo = svg(200, 200, "Logotipo de Fair Play Kids", `<rect width="200" height="200" fill="#fff"/>${logoGroup()}`);
const logoFull = svg(
  240,
  290,
  "Logotipo de Fair Play Kids: deporte, igualdad, inclusión",
  `<rect width="240" height="290" fill="#fff"/><g transform="translate(20 0)">${logoGroup()}</g>
  <text x="120" y="226" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="26" fill="#6d28d9">FAIR PLAY <tspan fill="#0f766e">KIDS</tspan></text>
  <text x="120" y="252" text-anchor="middle" font-family="Arial,sans-serif" font-size="11.5" fill="#1e1b4b">DEPORTE · IGUALDAD · INCLUSIÓN</text>`,
);

for (const [name, content] of Object.entries({ hero, equipment, travel, fees, coach, volunteer, prosthetic, logo, "logo-full": logoFull })) {
  writeFileSync(join(OUT, `${name}.svg`), content, "utf8");
}
console.log("Illustrations written to", OUT);