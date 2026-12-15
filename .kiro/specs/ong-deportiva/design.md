# Diseño

## Arquitectura
Next.js (App Router, TypeScript) con renderizado en servidor y Server Actions para los formularios. SQLite con `better-sqlite3` y migraciones SQL propias (`server/migrations.ts`). `next-intl` para i18n. Decisión: SQLite porque no requiere servidor (sin Docker en el equipo) y Prisma 7 exige configuración extra. El acceso a datos está aislado en `server/` para migrar a PostgreSQL.

```
src/web/
  app/[locale]/            páginas públicas (home, proyectos, donar, voluntariado, contacto, legal)
  app/[locale]/admin/      panel protegido
  app/api/                 donations, webhooks/payments, contact, volunteers, team-requests
  server/
    db.ts                  cliente Prisma
    payments/              PaymentProvider + mock, stripe, redsys
    certificates/          numeración, contenido legal, verificación
    validation/            Zod, validador NIF/NIE/CIF
    i18n/region.ts         país -> idioma
  messages/                es.json ca.json eu.json gl.json en.json
  middleware.ts            elección de idioma por región
server/migrations.ts   esquema SQL versionado
```

## Modelo de datos
- `Entity` (id, name, taxId, law49Regime, address, iban, bizumPhone)
- `Donor` (id, kind PERSON|COMPANY, fullName, taxId UNIQUE, email, phone?, address, locale, createdAt, deletedAt?)
- `Donation` (id, donorId, amountCents, currency, method TRANSFER|BIZUM|GOOGLE_PAY|APPLE_PAY, status, recurrence NONE|MONTHLY|YEARLY, reference UNIQUE, providerRef?, donatedAt)
- `Certificate` (id, number UNIQUE, donationId UNIQUE?, donorId, year?, kind SINGLE|ANNUAL, verifyCode UNIQUE, issuedAt)
- `ConsentRecord` (id, subjectType, subjectId, purpose, documentVersion, acceptedAt, ipHash)
- `VolunteerApplication`, `ContactMessage`, `TeamRequest`
- `AdminUser` (id, email UNIQUE, passwordHash, role)
- `DataRequest` (id, donorId, type ACCESS|EXPORT|ERASE, status)

## Pagos
`PaymentProvider.createCheckout(donation) -> { clientSecret | redirectUrl }` y `verifyWebhook(req) -> { reference, status }`.
- Google Pay y Apple Pay: Payment Request / Payment Element del proveedor (Stripe o Redsys).
- Bizum: Redsys (Stripe no lo ofrece). El proveedor `redsys` firma el formulario con HMAC SHA-256.
- Transferencia: sin proveedor. Se genera referencia `ID-AAAA-NNNNNN` y el admin confirma.
- `mock`: simula cada método para la demo sin claves.

Decisión: una sola interfaz permite cambiar de proveedor sin tocar el dominio. Se prefiere Redsys para producción en España, porque cubre Bizum, Google Pay y Apple Pay.

## Idioma por región
`middleware.ts`: si no hay cookie `NEXT_LOCALE`, se lee país (`x-vercel-ip-country`, `cf-ipcountry`). Mapa país -> idioma (ES -> es, AD -> ca, GB/US/IE -> en, etc.). Para regiones de España donde la cabecera de país no basta, se usa `Accept-Language` (ca, eu, gl). Si falla, `es`.

## Certificado
Número `CERT-AAAA-NNNNNN` por secuencia en transacción. Código de verificación aleatorio de 12 caracteres. Página `/[locale]/certificates/[id]` imprimible y `/verify/[code]` pública con datos mínimos.

## Seguridad
Zod en cada handler, límite de peticiones por IP, cabeceras CSP/HSTS, sesión admin con cookie `httpOnly` y `SameSite=Lax`, hash argon2, webhook con firma, `.env` fuera del repositorio.

## Modelo 182
- `server/model182.ts` genera el fichero de ancho fijo: un registro tipo 1 (declarante) y un registro tipo 2 por donante y porcentaje. Funciones puras de formato (`alpha`, `num`, `taxIdField`, `percentField`) y reglas fiscales (`deductionPercentage`, `isRecurrent`) con tests que comprueban longitud 250 y la posición de cada campo.
- Los datos salen de la tabla `donor` (apellidos, provincia) y de `entity` (persona de contacto y teléfono). La migración 2 los añade.
- Descarga: `GET /api/model182/[token]` (token público de la donación, solo `COMPLETED`) y `GET /api/admin/model182?year=` (sesión de administrador). Codificación ISO-8859-1.

## Accesibilidad por modos
- `AccessibilityPanel` guarda las preferencias en `localStorage` (`fpk-a11y`) y pone atributos `data-*` en `<html>`. Un script mínimo en `<head>` los aplica antes del primer pintado. Los estilos de cada modo están en `globals.css`.

## Transparencia
- `content/impact.ts` contiene datos ficticios. Las gráficas son HTML/CSS (barras, `conic-gradient`) y un mapa de cuadrículas por comunidad, todo con alternativa en tabla.
