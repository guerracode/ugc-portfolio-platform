# CMS local — proyectos, categorías y biblioteca multimedia

Actualización QA 2026-11-18: ver [reporte de multimedia y recuperación](qa-report-2026-11-18.md), [procedimientos de recuperación](recovery.md) y [checklist visual pendiente](manual-qa-checklist.md). Se añade 0004_maintenance.sql sin cambiar migraciones aplicadas.

## Alcance y configuración

Conserva Hono 4.13.19, Better Auth 1.7.25, Next 16.4.6, TypeScript 5.9.3 y D1/R2 del monorepo. Se añade `file-type` **22.3.0** (Node >=22) y Zod 4.6.7 como dependencia directa de API. Se verifican tipos/build en Node **24.19.0** y el flujo real en workerd. No se sustituye la autenticación ni se modifica 0001/0002. Ejecutar `pnpm db:migrate` aplica **0003_cms.sql solo en local**.

| Configuración servidor | Inicial | Notas |
| --- | --- | --- |
| tenants.storage_limit_bytes | 8000000000 | 8 GB decimales por tenant, no 8 GiB. Solo administración de base, no editable desde navegador |
| MAX_VIDEO_BYTES | 100000000 | Puede reducirse; el contrato tiene techo de 100 MB para esta fase |
| MAX_IMAGE_BYTES | 15000000 | Fotos y miniaturas; configurable hasta el techo del contrato |
| Parte binaria | 8388608 | 8 MiB; las partes no finales superan el mínimo R2 de 5 MiB |
| Autorización de carga | 15 minutos | Ligada a sesión y tenant; no puede transferirse a otra sesión |

Para cambiar una cuota ficticia mediante operación administrativa local:

```powershell
pnpm --filter @ugc/api exec wrangler d1 execute DB --local --command "UPDATE tenants SET storage_limit_bytes=8000000000 WHERE slug='creator-1-demo'"
```

Reducir el límite no elimina archivos existentes. Si el uso supera el nuevo límite, no habrá nuevas reservas hasta liberar espacio. Cuotas no modificables desde la API pública ni desde los formularios privados.

## Autorización y API

La sesión de Better Auth resuelve `users`, la selección del servidor y la membresía vigente. Las rutas `/api/private/cms/*` no aceptan tenant_id ni claves R2. Cada acción comprueba rol: owner/editor escriben; viewer solo lee; solo owner cambia el perfil del tenant. Todas las mutaciones usan POST, Origin exacto, SameSite y cookies HttpOnly existentes. JSON estricto salvo la ruta binaria exacta, que exige application/octet-stream y conserva CSRF. El límite de JSON es 16 KiB; el binario se limita realmente a 8 MiB, incluso sin Content-Length fiable.

| Ruta relativa a /api/private/cms | Método | Función |
| --- | --- | --- |
| /overview | GET | Proyectos, categorías, biblioteca y uso/reservas de cuota |
| /profile | POST | Nombre, presentación, biografía y publicación del perfil (owner) |
| /projects | POST | Crear proyecto |
| /projects/:id | POST | Editar, publicar/ocultar/archivar y ordenar por sortOrder |
| /projects/:id/delete | POST | Eliminar proyecto y vínculo de miniatura |
| /categories | POST | Crear categoría |
| /categories/:id | POST | Editar categoría |
| /categories/:id/delete | POST | Eliminar y quitar referencias en proyectos |
| /uploads | POST | Reservar cuota e iniciar autorización multipart |
| /uploads/:id/parts/:part | POST binario | Parte secuencial validada |
| /uploads/:id/complete | POST | Completar y verificar tamaño R2 |
| /uploads/:id | GET | Consultar confirmación/estado solo desde la sesión autorizada, sin claves R2 |
| /media/:id/content | GET | Vista previa privada con sesión y soporte Range |
| /media/:id/delete | POST | Tombstone, abort/delete R2, desvinculación y liberación de cuota |
| /cleanup | POST | Reconciliar hasta 50 cargas fallidas/caducadas del tenant por llamada |

Referencias a categorías, medio principal y miniatura se validan con el tenant. FK compuestas refuerzan el aislamiento. Publicar un proyecto no publica el perfil completo. Los borradores nunca aparecen en el endpoint público. La biblioteca conserva archivos listos sin proyecto porque son recursos reutilizables, no huérfanos: se eliminan explícitamente desde el panel. Eliminar un proyecto no borra archivos compartidos por otros proyectos.

## Subida elegida y alternativa directa

Se usa el binding R2 local sin credenciales S3. El panel divide el archivo en partes de 8 MiB. La API reserva el tamaño completo antes de llamar R2, genera IDs/claves aleatorios y crea el multipart. El navegador solo recibe un ID opaco, tamaño de parte y caducidad; no el object_key ni el multipart_id. Cada parte exige sesión, tenant y número siguiente correctos. Una actualización condicional D1 permite un único escritor; no se permiten replays, reordenamiento ni sobrescritura de un archivo listo.

El Worker recibe partes acotadas, no un archivo de 100 MB en memoria. La puerta de enlace es necesaria para este entorno local basado únicamente en bindings y permite imponer tamaño real antes de escribir. Se evaluaron las [URLs prefirmadas oficiales](https://developers.cloudflare.com/r2/api/s3/presigned-urls/): el binding no firma URLs S3 y los PUT prefirmados no proporcionan una política POST content-length-range. No se inventan credenciales ni se habilita un bucket público.

Para producción de mayor tráfico, opción pendiente: partes multipart prefirmadas directamente a R2, claves por intento, firmas breves limitadas por parte y tamaño, reserva previa y comprobación final de bytes/metadatos desde servidor. Requiere credenciales S3 privadas, CORS del bucket, validación de límites y medición de abuso/limpieza; no se activó ni se contrató. El flujo actual sí transporta los bytes por Worker: no se presenta como carga directa a R2.

## Validación de contenido

Se admiten JPEG (.jpg/.jpeg), PNG, WebP, MP4 y WebM. Extensión, tipo declarado, propósito y tamaño se validan con Zod. Antes del detector general, una lista mínima de firmas rechaza archivos ajenos, incluidos ZIP/SVG/HTML; evita que el detector explore archivos comprimidos declarados como imágenes. `file-type` comprueba el tipo obtenido de los bytes del primer bloque. Los bytes de cada parte deben coincidir exactamente con el tamaño esperado según la reserva; complete comprueba otra vez el tamaño de R2. Miniaturas deben ser imágenes.

La detección de firmas **no garantiza que el archivo completo sea decodificable ni inocuo**. No hay transcodificación, antivirus ni análisis exhaustivo de contenedores/códecs. Es un límite de seguridad previo a producción, documentado y no ocultado. Las pruebas multipart usan fixtures sintéticos para medir protocolo/tamaño; no equivalen a validar reproducción de vídeos reales de 100 MB.

## Cuota y fallos parciales

El trigger BEFORE INSERT suma los bytes de todos los registros del tenant, incluidos inicialización, reservas, fallos y eliminaciones pendientes. D1 serializa la inserción: dos reservas simultáneas no pueden pasar ambas si superan la cuota. Tamaño, tenant y clave son inmutables. No se libera cuota porque el cliente diga que canceló o terminó.

Estados: initializing → pending → writing → pending → completing → ready. Fallos quedan en failed o completing; eliminación pasa a deleting. Leases evitan limpiar mientras una operación tiene autorización activa. La rutina retoma estados vencidos, aborta multipart, borra el objeto, elimina referencias y finalmente borra el registro. Fallos de R2 dejan un tombstone no publicable y mantienen cuota; fallos D1 tras complete dejan objeto privado con reserva hasta reconciliar. Repetir limpieza es seguro. Los detalles de infraestructura no se envían al cliente.

La limpieza funciona desde el panel y el CLI local. Se añadió un handler scheduled probado sin configurar Cron Triggers; no hay scheduler remoto activo. La reclamación de borrado vuelve a comprobar la caducidad de forma atómica y usa lease/operation_id exclusivo. El CLI puede poner objetos huérfanos finalizados en cuarentena de doble observación; ver [recuperación](recovery.md). Existe una ventana de crash entre crear un multipart y persistir su ID; se intenta abortar en el catch, pero no hay transacción distribuida R2/D1. El binding no enumera multipart desconocidos: validar lifecycle y reconciliación S3 antes de producción. No se configuraron recursos remotos para ello.

## Publicación y originales privados

Nunca se hace público el bucket. La vista previa privada requiere la sesión en cada petición. El endpoint `GET /api/public/media/:id` comprueba tenant publicado, proyecto publicado que referencia el medio o miniatura, estado ready y publicación del medio antes de leer R2. No acepta object_key. Devuelve MIME validado, nosniff, Range/206 y no-store. Ocultar proyecto/perfil o eliminar el medio invalida la entrega en la siguiente solicitud, salvo que otro proyecto publicado siga usando ese medio.

Se conserva `GET /api/public/portfolios/:slug` y sus campos; media.url apunta a la entrega controlada, y se añade thumbnail opcional. Se admite HTTP únicamente para localhost en el contrato compartido; producción requiere HTTPS. Las URLs legacy ya existentes se conservan por compatibilidad; el CMS no permite introducirlas ni arbitrarias. Los originales permanecen privados en reposo; publicar autoriza a servir esos bytes, sin crear derivados. No se puede revocar una copia ya descargada por un visitante.

## Verificación y pendientes

Ejecutar `pnpm typecheck`, `pnpm test`, `pnpm build`. El build genera el Worker local, inspecciona su grafo y compila las dos aplicaciones Next. Con API/admin activos, `pnpm --filter @ugc/api cms:smoke` rota solo cuentas ficticias por stdin, prueba el CRUD/carga R2 y elimina sus recursos de prueba. No imprime ni persiste contraseñas. Puede requerir esperar un minuto si se alcanzó el límite de login; no desactivar rate limiting.

La interfaz tiene formularios responsive, permisos, publicación/ocultación, orden numérico, selector de miniaturas, vistas previas y contador de espacio. **Interacción e hidratación visual pendientes**: no se usó navegador gráfico ni Computer Use. Validaciones de R2, cuotas y respuestas sí están automatizadas; ver [reporte](cms-validation.md).

No está listo para producción. Pendientes: revisión visual/accesibilidad, archivos representativos grandes y reproducción, límites de concurrencia/memoria/CPU del plan real, límites de peticiones y número de archivos, verificación de contenedores/antimalware, limpieza periódica/lifecycle/S3, auditoría integral y seguimiento de picomatch. No hay costes externos activados, cambios remotos ni procesamiento automático de vídeo.
