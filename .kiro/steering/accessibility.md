# Accesibilidad y responsive (WCAG 2.1 AA, obligatorio en cada pantalla)

- Uso completo con teclado, foco visible, enlace "saltar al contenido".
- Contraste mínimo 4,5:1 en texto y 3:1 en componentes.
- Todo campo con `<label>` asociado, errores enlazados con `aria-describedby` y anunciados con `role="alert"`.
- `<html lang>` según el idioma activo. Un solo `<h1>` por página y jerarquía de encabezados sin saltos.
- Imágenes con `alt` (o `alt=""` si son decorativas).
- Diseño mobile-first desde 320 px, sin scroll horizontal. Objetivos táctiles de al menos 44x44 px.
- Respetar `prefers-reduced-motion` y `prefers-contrast`. Texto escalable hasta 200 %.
- Tablas con `<th scope>` y alternativa apilada en móvil.
- Certificado imprimible con CSS `@media print`.
