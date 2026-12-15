import { chromium } from "playwright-core";
const b = await chromium.launch({ channel: "msedge" });
const ctx = await b.newContext({ viewport: { width: 320, height: 640 } });
await ctx.addCookies([{ name: "cookie_consent", value: "x", url: "http://localhost:3000" }]);
const p = await ctx.newPage();
for (const path of ["/es/volunteer", "/es/donate", "/es/projects"]) {
  await p.goto("http://localhost:3000" + path, { waitUntil: "networkidle" });
  const r = await p.evaluate(() => {
    const small = [...document.querySelectorAll("a, button, input[type=checkbox], input[type=radio], select")]
      .filter((el) => {
        if (el.closest(".hp") || (el.closest("p, li, td, dd") && el.tagName === "A" && !el.className)) return false;
        const b = el.getBoundingClientRect();
        if (b.width === 0 || b.height === 0) return false;
        const t = (el.closest("label") ?? el).getBoundingClientRect();
        return Math.max(b.height, t.height) < 24 || Math.max(b.width, t.width) < 24;
      })
      .map((el) => `${el.tagName}${el.type ? "[" + el.type + "]" : ""} "${(el.textContent || el.name || "").trim().slice(0, 30)}" ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)} parent=${el.parentElement.tagName}.${el.parentElement.className}`);
    const wide = [...document.querySelectorAll("body *")].filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1)
      .map((el) => `${el.tagName}.${el.className} name=${el.name ?? ""} type=${el.type ?? ""} w=${Math.round(el.getBoundingClientRect().width)}`).slice(0, 5);
    return { small, wide };
  });
  console.log(path, JSON.stringify(r, null, 1));
}
await b.close();
