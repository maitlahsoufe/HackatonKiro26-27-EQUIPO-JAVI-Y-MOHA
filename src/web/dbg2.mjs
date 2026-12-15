import { chromium } from "playwright-core";
const BASE = "http://localhost:3000";
const b = await chromium.launch({ channel: "msedge" });
const p = await b.newPage({ viewport: { width: 1100, height: 900 } });
p.setDefaultTimeout(20000);
p.on("pageerror", (e) => console.log("PAGEERR", e.message.slice(0, 300)));
const res = [];
const check = (n, ok) => { res.push(ok); console.log(ok ? "PASS" : "FAIL", n); };

async function donate({ method, amount, monthly }) {
  await p.goto(`${BASE}/es/donate`);
  await p.getByRole("button", { name: "Rechazar no esenciales" }).click({ timeout: 6000 }).catch(() => {});
  await p.getByLabel(/^Nombre\b/).fill("Persona");
  await p.getByLabel("Primer apellido").fill("Sintetica");
  await p.getByLabel("DNI o NIE").fill("98765432M");
  await p.getByLabel("Correo electrónico").fill("p@example.org");
  await p.getByLabel("Domicilio fiscal").fill("Calle 1");
  await p.getByLabel("Código postal").fill("28001");
  await p.getByLabel("Provincia").selectOption("28");
  if (amount) { await p.getByText("Otra cantidad").click(); await p.getByLabel(/Importe en euros/).fill(String(amount)); }
  if (monthly) await p.locator("input[name=mode][value=TEMPORARY]").check({ force: true });
  await p.getByLabel(method).check();
  await p.getByLabel(/He leído y acepto/).check();
  await p.getByRole("button", { name: "Continuar" }).click();
}

try {
  const tokens = new Set();
  const statusUrls = [];
  for (const [method, amount, monthly] of [["Bizum", 20], ["Google Pay", 30, true], ["Apple Pay", 15]]) {
    await donate({ method, amount, monthly });
    await p.waitForURL(/\/donate\/pay\//, { timeout: 60000 }).catch(async () => { console.log("URL", p.url()); console.log((await p.locator("main").innerText()).slice(0, 300)); throw new Error("stuck"); });
    await p.getByRole("button", { name: "Simular pago correcto" }).click();
    await p.waitForURL(/\/donate\/status\//);
    statusUrls.push(p.url());
    const href = await p.getByRole("link", { name: /Descargar certificado|PDF/i }).first().getAttribute("href");
    tokens.add(href);
    check(`${method}: pago completado con enlace de certificado`, !!href);
  }
  check("las 3 donaciones comparten el mismo certificado/PDF", tokens.size === 1);
  const pdfHref = [...tokens][0];
  const r = await p.request.get(`${BASE}${pdfHref}`);
  const buf = await r.body();
  check("el PDF se descarga y es válido", r.status() === 200 && buf.slice(0, 4).toString() === "%PDF");

  await donate({ method: "Transferencia bancaria", amount: 40 });
  await p.waitForURL(/\/donate\/status\//);
  check("transferencia muestra IBAN", (await p.locator("body").innerText()).includes("ES91 2100"));

  // admin
  const a = await b.newPage({ viewport: { width: 1100, height: 900 } });
  a.setDefaultTimeout(20000);
  await a.goto(`${BASE}/es/admin/login`);
  await a.getByRole("button", { name: "Rechazar no esenciales" }).click({ timeout: 6000 }).catch(() => {});
  await a.getByLabel("Correo electrónico").fill("admin@fairplaykids.example");
  await a.getByLabel("Contraseña").fill("TestPass-12345");
  await a.getByRole("button", { name: "Entrar" }).click();
  await a.getByRole("heading", { name: "Panel de administración" }).waitFor();
  check("login de admin", true);
  await a.getByRole("button", { name: "Confirmar cobro" }).first().click();
  await a.waitForTimeout(1500);
  check("admin confirma transferencia", (await a.getByRole("button", { name: "Confirmar cobro" }).count()) === 0);
  const rowsBefore = await a.locator("tr", { hasText: "Sintetica" }).count();
  // manual donation
  await a.getByLabel(/^Donante/).first().selectOption({ index: 1 });
  await a.getByLabel(/Importe en euros/).last().fill("12");
  await a.getByRole("button", { name: "Registrar donación" }).click();
  await a.getByText("Donación registrada").waitFor();
  check("admin registra donación manual", true);
  // refund
  const refunds = a.getByRole("button", { name: "Marcar como devuelta" });
  const n1 = await refunds.count();
  await refunds.first().click();
  await a.waitForTimeout(1500);
  check("admin marca donación como devuelta", (await a.getByRole("button", { name: "Marcar como devuelta" }).count()) === n1 - 1);
  const subs = a.getByRole("button", { name: "Cancelar cuota" });
  if (await subs.count()) { const n = await subs.count(); await subs.first().click(); await a.waitForTimeout(1500); check("admin cancela cuota", (await a.getByRole("button", { name: "Cancelar cuota" }).count()) === n - 1); }
  // all cert links in admin
  const noCert = await a.getByRole("button", { name: "Emitir certificado" }).count();
  console.log("botones 'Emitir certificado' en donaciones:", noCert);
} catch (e) {
  console.error(e.message.slice(0, 600));
  check("sin excepción", false);
}
await b.close();
process.exit(res.every(Boolean) ? 0 : 1);
