# Mi Finanzas

Aplicación personal de gestión financiera (uso individual), **offline-first** y multiplataforma (PWA).

- **Frontend:** React + TypeScript + Vite + Tailwind CSS + shadcn/ui + Lucide + Recharts
- **PWA:** instalable en Linux y celular (service worker + manifest vía `vite-plugin-pwa`)
- **Local:** IndexedDB (Dexie.js)
- **Backend (sync):** Supabase (PostgreSQL + Auth + RLS) — proyecto independiente
- **Moneda:** CLP (pesos chilenos, enteros; sin floats)

> Estado: **FASE 2 completada** (base del proyecto). La lógica financiera y la sincronización se implementan en las fases siguientes.

## Requisitos

- Node.js 20+ (probado con Node 26) y npm
- Linux / navegador moderno (Chrome/Chromium/Firefox)

## Desarrollo local

```bash
npm install
npm run dev
```

Abrir la URL que muestra Vite (por defecto `http://localhost:5173`).

## Build de producción

```bash
npm run build
npm run preview
```

## Variables de entorno

Copia `.env.example` a `.env.local` y completa los valores (cuando se configure Supabase en FASE 3):

```bash
cp .env.example .env.local
```

- `VITE_SUPABASE_URL`: URL del proyecto Supabase
- `VITE_SUPABASE_ANON_KEY`: anon/public key

**Nunca** uses ni expongas la `service_role_key` en el frontend.

## Estructura

Ver `AGENTS.md` del proyecto y el plan en la documentación de fases. Resumen:

- `src/components/` componentes por módulo (dashboard, income, expenses, budgets, savings, shared)
- `src/pages/` páginas/rutas
- `src/services/finance/` cálculos puros (CLP enteros)
- `src/services/sync/` motor de sincronización (outbox, push/pull, conflictos)
- `src/services/supabase/` cliente y auth
- `src/database/` esquema IndexedDB (Dexie)
- `src/offline/` cola de operaciones pendientes
- `supabase/migrations/` SQL para ejecutar en Supabase (schema + RLS)

## Supabase (FASE 3, manual)

1. Crear un proyecto nuevo en https://supabase.com (independiente).
2. Ejecutar en el SQL Editor, en orden:
   - `supabase/migrations/0001_init_schema.sql`
   - `supabase/migrations/0002_rls_policies.sql`
3. Configurar `.env.local` con URL y anon key.

## Seguridad

- RLS en todas las tablas con datos personales (`auth.uid() = user_id`).
- Sin políticas públicas de lectura/escritura.
- Sin contraseñas en IndexedDB.
- Validación en frontend y constraints en DB.

## Licencia

Uso personal.
