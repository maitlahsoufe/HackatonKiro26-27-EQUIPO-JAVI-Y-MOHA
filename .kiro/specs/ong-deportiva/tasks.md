# Implementation Plan: Fair Play Kids

## Overview

Plan de implementación de la plataforma web de una ONG deportiva: donaciones, certificados, voluntariado, derechos del donante, simulador IRPF y soporte multilenguaje. Stack: Next.js + TypeScript + SQLite + next-intl + Vitest. Cada tarea indica entre paréntesis los requisitos (R) que cubre.

## Tasks

- [x] 1. Scaffold Next.js + TypeScript + SQLite + next-intl + Vitest (R14)
- [x] 2. Esquema SQL, migración inicial y seed sintético (R1, R2, R3, R15)
- [x] 3. Validación Zod y validador NIF/NIE/CIF con tests (R2)
- [x] 4. Layout accesible, cabecera, pie con enlaces legales, selector de idioma (R10, R11, R14)
- [x] 5. Middleware de idioma por región con tests del mapa país -> idioma (R10)
- [x] 6. Páginas legales y banner de cookies (R11)
- [x] 7. Home y página de proyectos (R9.1)
- [x] 8. Flujo de donación: formulario, donante, donación `PENDING` y consentimiento (R2, R3, R11.3)
- [x] 9. Proveedor de pago `mock` (webhook pendiente); transferencia con IBAN y referencia (R3.3, R3.4)
- [ ] 10. Adaptadores `stripe` y `redsys` (Bizum, Google Pay, Apple Pay) (R3.4)
- [x] 11. Formularios de contacto, voluntariado y solicitud de equipos con anti-spam (R7, R8, R9.2)
- [x] 12. Panel admin: login, ficha de entidad, listados enmascarados, confirmar transferencias (R1, R13)
- [x] 13. Certificado individual imprimible, numeración y verificación pública (R4)
- [ ] 14. Certificado anual (hecho), PDF e histórico por donante (pendientes) (R5)
- [ ] 15. Derechos del donante: solicitud registrada (hecho); procesado de acceso, exportación y supresión (pendiente) (R12)
- [ ] 16. Simulador IRPF (R6.1). Exportación del modelo 182 hecha en la tarea 19
- [ ] 17. Revisión de accesibilidad y responsive; README con checklist
- [x] 19. Modelo 182: datos del donante, registro por donación, descarga individual y del ejercicio, tests (R16)
- [x] 20. Destino de la donación, página de transparencia con gráficas y mapa (R17)
- [x] 21. Talleres inclusivos e inscripción (R18)
- [x] 22. Fundaciones colaboradoras y consentimiento para compartir datos (R19)
- [x] 23. Voluntariado: mayores de edad con titulación (R20)
- [x] 24. Modos de accesibilidad: epilepsia, TDAH, lectura fácil, contraste, voz (R21)
- [x] 25. Nueva identidad visual, paleta y logotipo (R22). Pendiente: sustituir el logotipo provisional por el PNG oficial
- [ ] 18. Pitch de 3 minutos

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2", "3"] },
    { "id": 2, "tasks": ["4", "5"] },
    { "id": 3, "tasks": ["6", "7", "8"] },
    { "id": 4, "tasks": ["9", "11", "12"] },
    { "id": 5, "tasks": ["10", "13"] },
    { "id": 6, "tasks": ["14", "15", "16"] },
    { "id": 7, "tasks": ["17"] },
    { "id": 8, "tasks": ["19", "20", "21", "22", "23", "24", "25"] },
    { "id": 9, "tasks": ["18"] }
  ]
}
```

## Notes

- Las tareas 14 y 15 están parcialmente hechas; el texto de cada una indica qué falta.
- La tarea 10 requiere credenciales de Stripe y Redsys; mientras tanto se usa el proveedor `mock`.
- Los datos de prueba son sintéticos (R15).
