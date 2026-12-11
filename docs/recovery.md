# Recuperación y mantenimiento local

La migración **0004_maintenance.sql** añade candidatos huérfanos, cursor y lease de mantenimiento. No modifica las migraciones anteriores. Aplicar con `pnpm db:migrate` (script --local).

## Operación local

Desde la raíz, con Node 24:

```powershell
# Solo observar: no modifica D1 ni elimina objetos.
pnpm --filter @ugc/api media:maintain-local
# Limpiar cargas fallidas/caducadas y registrar candidatos huérfanos.
pnpm --filter @ugc/api media:maintain-local --apply
# Además, eliminar huérfanos que superen las dos observaciones de seguridad.
pnpm --filter @ugc/api media:maintain-local --apply --delete-orphans
```

El CLI comprueba configuración local y `remote:false` antes de crear el proxy. No requiere una sesión de creadora, no recibe claves arbitrarias y no publica endpoints de mantenimiento. Nunca usar como sustituto de un procedimiento revisado de producción. Su salida son contadores, no secretos.

Desde el panel, «Fotos y vídeos → Limpiar cargas pendientes» solo actúa sobre el tenant autorizado y conserva las cargas activas. Cada invocación procesa hasta 50 cargas. Puede necesitar repetirse si queda una cola grande. Las vistas previas y archivos listos sin proyectos son biblioteca válida; no se borran automáticamente por falta de referencias.

## Reglas que evitan pérdida de archivos

1. Una lista de candidatos no otorga permiso de borrado. El UPDATE de reclamación vuelve a comprobar estado, caducidad y lease. Un candidato que ya pasó a ready se conserva.
2. El borrado tiene un lease exclusivo de 15 minutos y un operation_id. Dos procesos no pueden reclamarlo simultáneamente. El DELETE D1 exige el mismo operation_id; un proceso tardío no libera la reserva de otro.
3. R2 se aborta/elimina primero. Solo después se quitan referencias y reserva D1 en lote. Ante un error conocido se conserva el tombstone y se libera su lease para reintento; un crash sin catch conserva el lease hasta vencer.
4. Una carga writing/completing con lease vigente no se limpia. No adelantar su reloj ni modificar manualmente estados para forzar un borrado.
5. Los objetos finalizados sin registro se observan solo dentro del prefijo y formato aleatorio administrado `originals/UUID/UUID`. Deben tener al menos 24 horas y permanecer con el mismo ETag en dos observaciones separadas por 24 horas. Antes de borrar se vuelve a consultar D1 y R2. Por defecto solo se observan; `--delete-orphans` es explícito.
6. El protocolo de la aplicación registra la clave en D1 antes de escribir R2 y nunca la reutiliza ni cambia. No hacer importaciones ni sobrescrituras externas con esas claves mientras se ejecuta mantenimiento. El binding no ofrece delete condicional por ETag: las herramientas externas quedan fuera de esta garantía y requieren coordinación administrativa.
7. El escaneo usa páginas de 100 objetos y un cursor persistente. Una tabla de candidatos cuya escritura final falló después de borrar R2 se limpia en pasadas posteriores sin borrar otros objetos.

## Casos de recuperación

| Situación | Comportamiento y acción |
| --- | --- |
| Respuesta de parte perdida, pero commit confirmado | El panel consulta `/uploads/:id`; avanza sin reenviar la parte |
| Fallo antes del commit y estado pending | Reintento acotado de la misma parte; el servidor sigue rechazando sobrescrituras |
| Estado writing aún activo | Se consulta brevemente; si sigue incierto se informa, sin bucles infinitos |
| Socket cortado / archivo inválido | Failed o lease pendiente, sin publicación y sin liberar cuota prematuramente; limpiar después |
| Complete realizado, respuesta perdida | Ready confirma el éxito; no repetir el multipart a ciegas |
| R2 completó, D1 no confirmó | Completing conserva reserva y privacidad. Al vencer el lease, la limpieza elimina el objeto; no se promociona sin verificación |
| Borrado R2 falló | Deleting conserva cuota y bloquea entrega. Repetir limpieza cuando vuelva el servicio |
| D1 falló tras borrar R2 | Tombstone se retoma; delete/abort idempotente y referencias se reconcilian |
| Objeto finalizado sin registro D1 | Cuarentena por edad/ETag, doble observación y comprobación final antes del borrado explícito |

Los reintentos del panel usan el File original de la operación en curso. **No se implementa reanudación tras cerrar o recargar la página**. Revisar primero la biblioteca para evitar subir una segunda copia si el servidor terminó la primera. No se promete exactly-once ante pérdida de la respuesta de inicialización o de una escritura de proyecto; ante incertidumbre actualizar la lista antes de repetir.

## Multipart sin ID persistido

Si el proceso muere entre crear un multipart en R2 y guardar su ID en D1, se intenta abortar en el catch cuando aún existe el handle. Un crash fuera del catch puede dejar un multipart no enumerado por el binding. El escaneo anterior solo trata objetos finalizados, no multipart desconocidos. Antes de producción se necesita comprobar el lifecycle del bucket y/o reconciliación S3 de multipart. [R2 documenta expiración multipart predeterminada de siete días](https://developers.cloudflare.com/r2/buckets/object-lifecycles/); no se verificó ni se cambió una cuenta remota.

## Ejecución periódica futura

El Worker ya tiene un handler `scheduled` que pasa `runMaintenance(env,{apply:true})` a `ctx.waitUntil`, sin borrado automático de huérfanos y con leases. **No hay Cron Trigger en wrangler.jsonc ni en una cuenta remota.** El handler se prueba localmente con D1/R2 efímeros. [Contrato oficial de scheduled](https://developers.cloudflare.com/workers/runtime-apis/handlers/scheduled/).

Para una prueba manual local, cerrar primero la API existente y ejecutar:

```powershell
pnpm --filter @ugc/api exec wrangler dev --local --test-scheduled --port 8787
# En otra terminal; solo endpoint de prueba de Wrangler local:
Invoke-WebRequest -UseBasicParsing http://localhost:8787/__scheduled
```

No exponer el servidor de desarrollo a redes no confiables. La futura activación de cron requiere autorización, revisión de costes/cuotas del plan, frecuencia, alertas, reintentos y lifecycle. Cada pasada está acotada; no garantiza vaciar toda la cola de una vez. No se ha activado remotamente.
