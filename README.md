# Mi Finanzas

Aplicación personal de gestión financiera (uso individual), **offline-first** y multiplataforma (PWA).

- **Frontend:** React + TypeScript + Vite + Tailwind CSS + Lucide + Recharts
- **PWA:** instalable en Linux y celular (service worker + manifest con `vite-plugin-pwa`)
- **Local:** IndexedDB (Dexie.js)
- **Backend (sync):** Supabase (PostgreSQL + Auth + RLS) — proyecto independiente
- **Moneda:** CLP (pesos chilenos, enteros; sin floats)

## Estado

Proyecto funcional en base MVP (fases 1-12 implementadas en el repo).

Incluye:
- Login/registro/recuperación con Supabase Auth (email/password).
- Dashboard (saldo real, reservado, ahorrado, libre).
- Ingresos (esperado/confirmado/cancelado) + generación sáb/dom 2027.
- Gastos y presupuestos (alertas 80%/100%).
- Ahorros (metas + aportes/retiros).
- Cuentas y reservas (aportes/liberaciones).
- Mascotas (compras de alimento y cobertura estimada).
- Calendario mensual de ingresos.
- Estadísticas (Recharts) + exportación CSV.
- Respaldo/restauración JSON + CSV.
- Base de sync offline-first (outbox + push/pull + control de versión/conflictos).

## Requisitos

- Node.js 20+ (probado con Node 26) y npm
- Linux / navegador moderno (Chrome/Chromium/Firefox)
- Proyecto Supabase (nuevo e independiente)

## Instalación (desarrollo)

```bash
npm install
cp .env.example .env.local
# editar .env.local con tus valores de Supabase
npm run dev
```

Abrir: `http://localhost:5173`

## Variables de entorno

Archivo local: `.env.local` (NO se commitea)

```env
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_ANON_KEY=TU_ANON_PUBLIC_KEY
```

**Importante:**
- Usa solo la URL base del proyecto (`https://...supabase.co`), sin `/rest/v1`.
- **Nunca** uses `service_role_key` en frontend.
- Reinicia `npm run dev` después de cambiar `.env.local`.

## Supabase (configuración manual)

1. Crear proyecto nuevo en Supabase (independiente).
2. En **SQL Editor** ejecutar en orden:
   - `supabase/migrations/0001_init_schema.sql`
   - `supabase/migrations/0002_rls_policies.sql`
3. En **Authentication > Providers > Email** configurar según tu preferencia:
   - Para uso personal/pruebas rápidas, puedes desactivar “Confirm email”.
4. Tomar credenciales en **Project Settings > API**:
   - Project URL -> `VITE_SUPABASE_URL`
   - anon public key -> `VITE_SUPABASE_ANON_KEY`

## Uso (flujo recomendado)

1. Inicia sesión en `/login`.
2. Ve a **Ingresos** y genera “sáb/dom 2027” (opcional).
3. Confirma ingresos reales (los esperados no suman al saldo).
4. Registra gastos y configura presupuestos mensuales.
5. Registra ahorros y reservas (no son gasto de consumo).
6. Revisa Dashboard y Estadísticas.
7. Exporta respaldos JSON periódicamente.

## Instalación como PWA

### Linux (Chrome/Chromium)
1. Abre la app en el navegador.
2. Menú del navegador -> “Instalar app” / “Install app”.
3. Quedará como aplicación independiente.

### Android (Chrome)
1. Abre la URL de la app.
2. Menú ⋮ -> “Agregar a pantalla principal” / “Instalar app”.

> Nota: para probar PWA localmente usa `npm run build && npm run preview`.
> El service worker cachea recursos: si no ves cambios, usa `Ctrl+Shift+R`.

## Scripts

```bash
npm run dev        # desarrollo
npm run build      # typecheck + build producción
npm run preview    # servir build local
npm run test       # tests (vitest)
npm run lint       # oxlint
```

## Estructura del proyecto

- `src/components/` UI por módulos
- `src/pages/` páginas/rutas
- `src/services/finance/` cálculos puros (CLP enteros)
- `src/services/sync/` motor sync (outbox, push/pull, conflictos)
- `src/services/supabase/` cliente/auth
- `src/database/` Dexie (IndexedDB)
- `src/offline/` cola outbox
- `src/utils/` utilidades (fechas, dinero, backup, csv)
- `supabase/migrations/` SQL esquema + RLS

## Seguridad

- RLS habilitado en tablas de datos personales.
- Políticas por propietario: `auth.uid() = user_id`.
- Sin políticas públicas de lectura/escritura.
- No se guarda `service_role_key` en frontend.
- Contraseñas manejadas por Supabase Auth (no en IndexedDB).

## Respaldo y restauración

- Exporta JSON completo y CSV (gastos/ingresos).
- Importación JSON valida formato antes de aplicar.
- La restauración pide confirmación.
- Recomendación: exportar JSON antes de restaurar.

## Limitaciones conocidas (actuales)

- Sync/conflictos tienen base implementada, pero falta UI de resolución de conflictos.
- La restauración JSON importa a IndexedDB local; falta estrategia de re-encolado seguro para sincronizar todo restaurado en multi-dispositivo.
- Falta validación E2E manual completa de 2 dispositivos en tiempo real (documentada en checklist de FASE 11).
- Bundle JS grande por Recharts (warning de build).
- `npm audit` reporta vulnerabilidades de dependencias (revisar/actualizar con cuidado).

## Pruebas

Automáticas (local):
```bash
npm run test
npm run build
```

Cobertura actual (unitaria/local): balance, CLP, calendario 2027, días laborales, presupuestos, validación de respaldo, outbox/offline y reglas de conflicto.

## Licencia

Uso personal.
