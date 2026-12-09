# QA Manual (FASE 11/12) - Mi Finanzas

Checklist para validar seguridad, sync y funcionamiento real. Ejecutar en entorno con tu proyecto Supabase configurado.

## 1) Seguridad RLS (Supabase)

Objetivo: un usuario no puede ver/modificar datos de otro.

1. Crear/usar 2 usuarios (A y B) en Supabase Auth.
2. Iniciar sesión en la app como A y crear datos (ingreso/gasto).
3. Iniciar sesión como B y confirmar que no aparecen datos de A.
4. En Supabase SQL Editor (rol admin del proyecto), verificar RLS:

```sql
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;
```

Resultado esperado: `rowsecurity = true` en todas las tablas de datos.

## 2) Offline + reconexión

1. Con sesión iniciada, desconectar internet.
2. Crear un gasto y confirmar un ingreso.
3. Verificar que la UI los muestra y el estado de sync indica pendiente/offline.
4. Reconectar internet y forzar refresh/sync.
5. Verificar que pasa a sincronizado y los datos quedan en Supabase.

## 3) Sync entre 2 dispositivos (mismo usuario)

1. Iniciar misma cuenta en PC y celular.
2. Crear un registro en PC.
3. Esperar sync/recargar en celular.
4. Confirmar que aparece el mismo registro.

## 4) Conflicto simultáneo (mismo registro)

1. En ambos dispositivos, desconectar red.
2. Editar el mismo ingreso/gasto en ambos (valores distintos).
3. Reconectar ambos.
4. Verificar resultado:
   - No debe perderse silenciosamente.
   - Puede prevalecer una versión y registrarse conflicto en IndexedDB (`conflicts`).
5. Revisar en DevTools (IndexedDB > `mi_finanzas_db` > `conflicts`).

## 5) Ingresos esperados vs confirmados

1. Generar ingresos 2027 (sáb/dom).
2. Confirmar que aparecen como `expected`.
3. Verificar que NO suman al saldo real hasta confirmarlos.
4. Confirmar uno y verificar que el saldo real cambia.

## 6) Reglas de negocio

- Reservas/ahorros no deben contarse como gasto de consumo.
- Exportación CSV/JSON descarga archivo.
- Restauración JSON pide confirmación y valida formato.
- Tras restaurar, validar datos en UI.

## 7) PWA / caché

- Instalar PWA en Linux y celular.
- Tras una actualización de código, si no se ven cambios: `Ctrl+Shift+R` o limpiar caché del sitio.

## Limitaciones conocidas a vigilar

- No hay UI de resolución de conflictos (solo registro local).
- Restauración JSON no re-encola automáticamente para push remoto (usar con cuidado en multi-dispositivo).
