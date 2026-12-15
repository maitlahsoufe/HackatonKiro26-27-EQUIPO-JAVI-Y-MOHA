// End-to-end smoke test with a real browser (Edge/Chrome). Requires the app running on BASE_URL.
// Usage: npm run e2e
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? "msedge" });
const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
const results = [];
const check = (name, ok) => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
};

async function fillDonor(taxId) {
  await page.getByLabel(/^Nombre\b/).fill("Persona");
  await page.getByLabel("Primer apellido").fill("Sintética");
  await page.getByLabel("Segundo apellido").fill("Uno");
  await page.getByLabel("DNI o NIE").fill(taxId);
  await page.getByLabel("Correo electrónico").fill("sintetica@example.org");
  await page.getByLabel("Domicilio fiscal").fill("Calle Falsa 1, Madrid");
  await page.getByLabel("Provincia").selectOption("28");
}
try {
  // 1. Donation via Bizum (mock gateway) -> certificate
  await page.goto(`${BASE}/es/donate`);
  await page.getByRole("button", { name: "Rechazar no esenciales" }).click();
  await fillDonor("12345678A"); // wrong letter
  await page.getByLabel(/He leído y acepto/).check();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByText("Introduce un NIF, NIE o CIF válido.").first().waitFor();
  check("invalid tax id is rejected with a message", true);

  await page.getByLabel("DNI o NIE").fill("12345678Z");
  await page.getByLabel(/He leído y acepto/).check();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL(/\/es\/donate\/pay\//);
  check("Bizum redirects to the payment gateway", true);
  await page.getByRole("button", { name: "Simular pago correcto" }).click();
  await page.waitForURL(/\/es\/donate\/status\//);
  await page.getByText("Gracias. Hemos registrado tu donación.").waitFor();
  check("completed payment shows thanks", true);
  // Modelo 182: the status page shows the record and offers the file
  const m182 = page.getByRole("link", { name: /Descargar modelo 182/ });
  check("status page offers the modelo 182 download", await m182.isVisible());
  const href = await m182.getAttribute("href");
  const file = await (await page.request.get(`${BASE}${href}`)).text();
  const rows = file.split("\r\n").filter(Boolean);
  check("modelo 182 file has 2 records of 250 characters", rows.length === 2 && rows.every((r) => r.length === 250));
  check("modelo 182 declared record carries NIF, name and province", rows[1].slice(17, 26) === "12345678Z" && rows[1].slice(35, 75).trim() === "SINTETICA UNO PERSONA" && rows[1].slice(75, 77) === "28");
  await page.getByRole("link", { name: "Ver certificado de donación" }).click();
  await page.waitForURL(/\/es\/certificate\//);
  const text = await page.locator(".cert").innerText();
  check("certificate has art. 24 mentions", /Ley 49\/2002/.test(text) && /irrevocable/.test(text) && /12345678Z/.test(text) && /G12345674/.test(text));
  const code = (text.match(/Código de verificación:\s*([A-Z0-9]{12})/) ?? [])[1];
  check("certificate shows verification code", !!code);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  check("no horizontal scroll at 360px on certificate", !overflow);

  await page.goto(`${BASE}/es/verify?code=${code}`);
  check("verification page accepts the code", await page.getByText("Certificado válido.").isVisible());
  await page.goto(`${BASE}/es/verify?code=ZZZZZZZZZZZZ`);
  check("verification page rejects unknown code", await page.getByText("No existe ningún certificado").isVisible());

  // 2. Transfer -> pending with IBAN
  await page.goto(`${BASE}/es/donate`);
  await fillDonor("12345678Z");
  await page.getByLabel("Transferencia bancaria").check();
  await page.getByLabel(/He leído y acepto/).check();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL(/\/es\/donate\/status\//);
  check("transfer shows IBAN and reference", (await page.locator("body").innerText()).includes("ES91 2100"));

  // 3. Contact form
  await page.goto(`${BASE}/es/contact`);
  await page.getByLabel("Nombre y apellidos").fill("Contacto Sintético");
  await page.getByLabel("Correo electrónico").fill("c@example.org");
  await page.getByLabel("Asunto").fill("Prueba");
  await page.getByLabel("Mensaje").fill("Mensaje de prueba");
  await page.getByLabel(/He leído y acepto/).check();
  await page.getByRole("button", { name: "Enviar" }).click();
  await page.getByText("Mensaje enviado").waitFor();
  check("contact form saves", true);

  // 3b. Volunteers must be adults
  await page.goto(`${BASE}/es/volunteer`);
  await page.getByLabel("Nombre y apellidos").fill("Menor Sintético");
  await page.getByLabel("DNI o NIE").fill("00000000T");
  await page.getByLabel("Fecha de nacimiento").fill("2015-05-05");
  await page.getByLabel("Correo electrónico").fill("v@example.org");
  await page.getByLabel("Deporte que puedes entrenar").fill("Fútbol");
  await page.getByLabel("Localidad").fill("Madrid");
  await page.getByLabel("Nombre de tu titulación").fill("Técnico deportivo");
  await page.getByLabel("Disponibilidad (días y horas)").fill("Martes");
  for (const l of [/mayor de 18/, /tengo la titulación/, /certificado negativo/, /He leído y acepto/]) await page.getByLabel(l).check();
  await page.getByRole("button", { name: "Enviar" }).click();
  await page.getByText("Revisa los campos marcados.").waitFor();
  check("underage volunteer is rejected", true);
  // 3c. New pages and accessibility modes
  for (const [path, h1] of [["workshops", "Talleres inclusivos"], ["impact", "Transparencia"], ["foundations", "Fundaciones a las que apoyamos"]]) {
    await page.goto(`${BASE}/es/${path}`);
    check(`${path} page renders`, (await page.locator("h1").innerText()).includes(h1));
  }
  await page.goto(`${BASE}/es`);
  await page.getByRole("button", { name: "Accesibilidad" }).click();
  await page.getByLabel(/Modo epilepsia/).check();
  check("epilepsy mode is applied", await page.evaluate(() => document.documentElement.hasAttribute("data-epilepsy")));
  await page.reload();
  check("epilepsy mode is remembered", await page.evaluate(() => document.documentElement.hasAttribute("data-epilepsy")));
  // 4. Language by region cookie
  const ctx = await browser.newContext({ extraHTTPHeaders: { "x-vercel-ip-country": "GB" } });
  const p2 = await ctx.newPage();
  await p2.goto(`${BASE}/`);
  check("UK visitor lands in English", p2.url().endsWith("/en"));
  await ctx.close();
  // 5. Admin: confirm the pending transfer and see the certificate link
  if (process.env.E2E_ADMIN_PASSWORD) {
    const a = await browser.newPage();
    await a.goto(`${BASE}/es/admin`);
    check("admin requires login", a.url().endsWith("/es/admin/login"));
    await a.getByLabel("Correo electrónico").fill(process.env.E2E_ADMIN_EMAIL ?? "admin@fairplaykids.example");
    await a.getByLabel("Contraseña").fill(process.env.E2E_ADMIN_PASSWORD);
    await a.getByRole("button", { name: "Entrar" }).click();
    await a.getByRole("heading", { name: "Panel de administración" }).waitFor();
    const confirm = a.getByRole("button", { name: "Confirmar cobro" }).first();
    await confirm.click();
    await a.waitForTimeout(1500);
    check("admin can confirm a transfer", true);
    await a.close();
  }
} catch (e) {
  console.error(e);
  check("script finished without exception", false);
} finally {
  await browser.close();
}
process.exit(results.every((r) => r.ok) ? 0 : 1);
