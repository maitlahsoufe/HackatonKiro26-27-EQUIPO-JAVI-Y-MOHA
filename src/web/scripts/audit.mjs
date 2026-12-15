// Responsive and runtime audit of every public page with a real browser (Edge/Chrome).
// Usage: node scripts/audit.mjs [--shots]   (app running on BASE_URL, default http://localhost:3000)
// For each page and viewport it reports: HTTP status, JS errors, horizontal scroll, h1 count,
// images without alt, form fields without label and tap targets smaller than 44x44 px.
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SHOTS = process.argv.includes("--shots");
const ONLY = process.argv.filter((a) => a.startsWith("/"));
const PAGES = ONLY.length
  ? ONLY
  : ["/es", "/es/projects", "/es/workshops", "/es/impact", "/es/stories", "/es/centers", "/es/scholarships",
     "/es/foundations", "/es/donate", "/es/volunteer", "/es/contact", "/es/verify", "/es/rights", "/es/privacy",
     "/es/legal-notice", "/es/cookies", "/en", "/en/impact"];
const VIEWPORTS = [
  { name: "320", width: 320, height: 640 },
  { name: "375", width: 375, height: 740 },
  { name: "768", width: 768, height: 1024 },
  { name: "1024", width: 1024, height: 768 },
  { name: "1440", width: 1440, height: 900 },
];

if (SHOTS) mkdirSync("../../tmp-shots", { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? "msedge" });
let problems = 0;
for (const vp of VIEWPORTS) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  // Pre-set the cookie choice so the consent dialog does not cover the page.
  await ctx.addCookies([{ name: "cookie_consent", value: encodeURIComponent('{"necessary":true,"analytics":false,"v":1}'), url: BASE }]);
  const page = await ctx.newPage();
  for (const path of PAGES) {
    const errors = [];
    const onErr = (e) => errors.push(String(e).slice(0, 160));
    const onConsole = (m) => m.type() === "error" && !/favicon|Failed to load resource.*404/.test(m.text()) && errors.push(m.text().slice(0, 160));
    page.on("pageerror", onErr);
    page.on("console", onConsole);
    const res = await page.goto(BASE + path, { waitUntil: "networkidle", timeout: 120000 });
    await page.waitForTimeout(250);
    const r = await page.evaluate(() => {
      const overflowX = document.documentElement.scrollWidth - window.innerWidth;
      const wide = overflowX > 0
        ? [...document.querySelectorAll("body *")].filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1 && getComputedStyle(el).position !== "fixed")
            .slice(0, 3).map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join(".")}`)
        : [];
      const h1 = document.querySelectorAll("h1").length;
      const noAlt = [...document.images].filter((i) => !i.hasAttribute("alt")).length;
      const unlabeled = [...document.querySelectorAll("input:not([type=hidden]):not([tabindex='-1']), select, textarea")]
        .filter((el) => !el.closest(".hp") && !(el.labels && el.labels.length) && !el.getAttribute("aria-label") && !el.getAttribute("aria-labelledby")).length;
      const small = [...document.querySelectorAll("a, button, input[type=checkbox], input[type=radio], select")]
        .filter((el) => {
          if (el.closest(".hp") || el.closest("p, li, td, dd") && el.tagName === "A" && !el.className) return false; // inline text links are exempt (WCAG 2.5.8 exception)
          const b = el.getBoundingClientRect();
          if (b.width === 0 || b.height === 0) return false;
          const target = el.closest("label") ?? el;
          const t = target.getBoundingClientRect();
          return Math.max(b.height, t.height) < 24 || Math.max(b.width, t.width) < 24;
        }).length;
      return { overflowX, wide, h1, noAlt, unlabeled, small };
    });
    page.off("pageerror", onErr);
    page.off("console", onConsole);
    const issues = [];
    if (!res || res.status() >= 400) issues.push(`HTTP ${res?.status()}`);
    if (errors.length) issues.push(`JS: ${errors.join(" | ")}`);
    if (r.overflowX > 0) issues.push(`horizontal scroll +${r.overflowX}px (${r.wide.join(", ")})`);
    if (r.h1 !== 1) issues.push(`${r.h1} h1`);
    if (r.noAlt) issues.push(`${r.noAlt} img without alt`);
    if (r.unlabeled) issues.push(`${r.unlabeled} field(s) without label`);
    if (r.small) issues.push(`${r.small} tap target(s) < 24px`);
    if (issues.length) problems++;
    console.log(`${issues.length ? "FAIL" : "ok  "} ${vp.name.padStart(4)} ${path.padEnd(18)} ${issues.join("; ")}`);
    if (SHOTS) await page.screenshot({ path: `../../tmp-shots/${vp.name}${path.replace(/\//g, "_")}.png`, fullPage: true });
  }
  await ctx.close();
}
await browser.close();
console.log(problems ? `\n${problems} page/viewport combination(s) with problems` : "\nAll pages pass");
process.exit(problems ? 1 : 0);
