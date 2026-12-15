# Fair Play Kids (prototipo)

Web de una ONG ficticia que da subvenciones y entrenadores voluntarios a equipos deportivos con pocos recursos. Permite donar, hacerse voluntario, contactar y emite el certificado fiscal de donación (art. 24, Ley 49/2002).

Todos los datos de la demo son sintéticos. Los textos legales son un borrador orientativo.

## Requisitos

Node.js 20 o superior. No necesita Docker ni servidor de base de datos: usa SQLite (archivo local `data/app.db`).

## Arranque

```powershell
cd src/web
npm install
copy .env.example .env.local     # y rellena SESSION_SECRET (32+ caracteres aleatorios)
$env:ADMIN_PASSWORD = "elige-una-contraseña"
npm run seed                     # crea la base de datos con datos ficticios
npm run dev                      # http://localhost:3000
```

Si no defines `ADMIN_PASSWORD`, el seed genera una contraseña aleatoria y la muestra una vez.
El panel está en `/es/admin` (usuario `admin@fairplaykids.example`, o el valor de `ADMIN_EMAIL`).

## Pruebas

```powershell
npm test          # unidad: NIF/CIF, idioma por región, donaciones y certificados
npm run typecheck
npm run lint
npm run e2e       # navegador real (Edge) con la app en marcha; E2E_ADMIN_PASSWORD activa el paso del panel
```

## Qué incluye

| Área | Estado |
|---|---|
| Home, proyectos, donar, voluntariado, contacto, solicitud de ayuda de equipos | Hecho |
| Donaciones: transferencia, Bizum, Google Pay, Apple Pay | Hecho con pasarela simulada (`PAYMENT_PROVIDER=mock`). Falta conectar Redsys/Stripe |
| Base de datos: donantes, donaciones, certificados, consentimientos, voluntarios, contactos | Hecho (SQLite) |
| Certificado individual imprimible, verificación pública por código | Hecho |
| Certificado anual por ejercicio | Hecho (desde el panel) |
| Idioma por región (es, ca, eu, gl, en) | Hecho. Aviso legal, privacidad y cookies solo traducidos a es y en |
| Aviso legal, privacidad, cookies, banner de cookies, consentimiento con versión | Hecho |
| Panel admin: ficha de la entidad, confirmar transferencias, emitir certificados, listados enmascarados | Hecho |
| Derechos del donante (formulario de solicitud) | Se registra la solicitud. Falta el procesado automático |
| Modelo 182: datos pedidos en la donación, registro y descarga por donación, fichero del ejercicio en el panel | Hecho (revisar con el programa de ayuda de la AEAT antes de presentar) |
| Talleres, fundaciones, transparencia (gráficas y mapa), destino de la donación | Hecho (datos ficticios) |
| Voluntariado solo para mayores de edad con titulación | Hecho |
| Modos de accesibilidad: epilepsia, TDAH, lectura fácil, alto contraste, texto grande, lectura en voz alta | Hecho |
| PDF, donaciones periódicas automáticas, simulador IRPF | Pendiente |

## Idioma por región

`proxy.ts` elige el idioma en la primera visita: cookie `NEXT_LOCALE` si existe, si no el país de la petición (`x-vercel-ip-country`, `cf-ipcountry` o `cloudfront-viewer-country`) y `Accept-Language` como apoyo (en España distingue ca, eu, gl). Sin datos, español. En local no hay cabecera de país, así que se usa solo `Accept-Language`.

## Lista de comprobación de accesibilidad (WCAG 2.1 AA)

- [x] Navegación completa con teclado, foco visible y enlace "Saltar al contenido"
- [x] Etiquetas en todos los campos, errores con `role="alert"` y `aria-invalid`
- [x] `lang` del documento según el idioma activo, un `h1` por página
- [x] Contraste de color calculado para texto 4,5:1 (tema verde `#0b5d3b` sobre blanco)
- [x] `prefers-reduced-motion` y `prefers-contrast` respetados
- [x] Banner de cookies con los tres botones al mismo peso
- [ ] Revisión con lector de pantalla (NVDA) pendiente
- [ ] Auditoría automática (axe/Lighthouse) pendiente

## Lista de comprobación responsive

- [x] Diseño desde 320 px sin scroll horizontal (comprobado a 360 px en el certificado con `npm run e2e`)
- [x] Objetivos táctiles de al menos 44 px
- [x] Tablas del panel apiladas en móvil
- [x] Certificado con estilos de impresión
- [ ] Revisión visual en tableta pendiente

## Seguridad y protección de datos

- Secretos solo en `.env.local` (ignorado por git). `.env.example` no tiene valores reales.
- Validación con Zod en cada acción. Consultas SQL parametrizadas.
- Honeypot y límite de intentos por IP en formularios y en el login.
- Contraseñas con bcrypt. Sesión de admin en cookie `httpOnly` firmada con HMAC.
- Listados del panel con NIF y correo parcialmente ocultos.
- Los datos de tarjeta no pasan por este servidor.
- Límite conocido: el limitador de intentos vive en memoria de un solo proceso.

## Pasar a producción

1. Conectar un proveedor real tras la interfaz `PaymentProvider` (`server/payments`). Redsys cubre Bizum, Google Pay y Apple Pay. Stripe no ofrece Bizum.
2. Webhook firmado que llame a `completeDonation` y `issueCertificate`.
3. Pasar la base a PostgreSQL si se necesita más de un servidor.
4. Revisión jurídica de los textos legales y alta de la entidad real.

## Imágenes
Las ilustraciones de public/img son originales (SVG, sin personas reales) y se generan con 
ode scripts/gen-illustrations.mjs.

## Logotipo
Guarda el logotipo oficial como `public/img/logo.png` (cuadrado, símbolo centrado y nombre debajo). La cabecera recorta el símbolo y el pie muestra el logotipo entero. Mientras no exista se usa un logotipo vectorial provisional (`public/img/logo.svg`).
