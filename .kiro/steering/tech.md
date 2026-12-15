# Stack y convenciones

- Monorepo npm workspaces en `src/`: `src/web` (Next.js, App Router, TypeScript estricto) y la lógica de servidor en Server Actions y `src/web/server/*`.
- Base de datos: SQLite con better-sqlite3 y migraciones SQL versionadas en server/migrations.ts. Consultas siempre parametrizadas.
- i18n: `next-intl`. Todos los textos en `messages/<locale>.json`, nunca en el JSX.
- Validación de entradas en la frontera con Zod. 
- Pagos detrás de la interfaz `PaymentProvider` (`mock`, `stripe`, `redsys`). La demo usa `mock`.
- Secretos solo en variables de entorno. Mantener `.env.example` sin valores reales. `.env` en `.gitignore`.
- Tests con Vitest para la lógica de dominio (certificados, importes, validación NIF). Cada requisito tiene al menos un test o una prueba manual descrita en tasks.md.
- Commits pequeños. No añadir dependencias sin motivo.
