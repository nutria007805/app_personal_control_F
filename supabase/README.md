# Supabase (Mi Finanzas)

Proyecto Supabase debe ser **nuevo e independiente** (no usar el de Sabrofood).

## Pasos (ejecutar tú en Supabase)

1. Entra a tu proyecto en https://supabase.com
2. Ve a **SQL Editor** → **New query**
3. Copia y ejecuta el contenido de `migrations/0001_init_schema.sql`
4. Verifica que termine sin error
5. Nueva query: copia y ejecuta `migrations/0002_rls_policies.sql`
6. Verifica que termine sin error

## Qué crea

- Tablas: `profiles`, `accounts`, `categories`, `incomes`, `expenses`, `budgets`, `savings_goals`, `savings_movements`, `reserves`, `reserve_movements`, `pets`, `pet_food_purchases`
- Columnas de sync en todas: `id (uuid)`, `user_id`, `created_at`, `updated_at`, `version`, `deleted_at` (según tabla)
- Índices por `(user_id, updated_at)` y por fechas/estado
- Trigger para actualizar `updated_at` y aumentar `version` en cada `UPDATE`
- RLS habilitado + políticas `auth.uid() = user_id` (select/insert/update/delete) en todas las tablas
- **Sin políticas públicas**

## Variables de entorno (en tu PC)

Crea `.env.local` (no se commitea) con:

```bash
VITE_SUPABASE_URL=...      # Project Settings -> API -> Project URL
VITE_SUPABASE_ANON_KEY=... # Project Settings -> API -> anon public
```

**Nunca** uses `service_role_key` en el frontend.
