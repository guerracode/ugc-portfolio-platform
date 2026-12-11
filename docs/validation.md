# Validación local del MVP

Entorno: Windows/PowerShell, Node 24.19.0, pnpm 10.34.9. Sin login ni recursos remotos.

| Comprobación | Resultado |
| --- | --- |
| Instalación de dependencias | Correcta, lockfile generado, sin advertencias de peers/engines |
| `pnpm typecheck` | Correcto en los cuatro paquetes ejecutables |
| `pnpm test` | 18 pruebas aprobadas con D1 efímero de Miniflare |
| `pnpm build` | Next 16.4.6 exportó `/` y página 404 a `out` |
| `pnpm db:migrate` | 0001 aplicada con `--local` |
| `pnpm db:seed` | Cinco inserciones ficticias con `--local` |
| Wrangler API por HTTP | `/health` y `/api/public/portfolios/caro-demo`: 200 |
| CORS por HTTP | Origen local permitido devuelto correctamente |
| Wrangler Static Assets por HTTP | `/`: 200, HTML inicial incluye estado de carga |

La suite comprueba contrato público, campos privados, aislamiento entre tenants, restricciones SQL de referencias cruzadas, borradores/archivados, tenant vacío, slugs inválidos/inyección, rechazo de escrituras, CORS, errores genéricos y retirada de publicación sin caché HTTP.

Para el build de validación se establecieron `NEXT_PUBLIC_API_URL=http://localhost:8787` y `NEXT_PUBLIC_PORTFOLIO_SLUG=caro-demo` en el proceso. Para replicarlo de forma persistente usar `.env.local` como indica el README.

## Revalidación por terminal y HTTP

Se repitieron `typecheck`, `test` y `build`: todos aprobaron con salida 0. Resultado actual: **18/18 pruebas**, un archivo Vitest. La instalación congelada, migraciones y seed locales se verificaron en la revisión precedente: lockfile intacto, sin migraciones pendientes y seed idempotente correcto.

Se agregó `scripts/validate-local.mjs`. Ejecutar desde la raíz con `node scripts/validate-local.mjs` mientras ambos servidores locales estén activos. Usa Node 24, el contrato Zod real y aserciones HTTP; no abre un navegador ni modifica datos. Resultado: salida 0.

| Comprobación HTTP | Resultado |
| --- | --- |
| GET /health | 200, cuerpo exacto `{"status":"ok"}` |
| GET portafolio caro-demo | 200, contrato Zod válido, proyecto ficticio presente |
| Query tenant_id=other | 200, respuesta idéntica: no cambia el tenant |
| Cuatro slugs inválidos, incluida inyección | 400, `Invalid slug` |
| Portafolio inexistente | 404, `Portfolio not found` |
| POST público | 404, sin ruta de escritura |
| Origen CORS permitido | `http://localhost:3000`, sin credenciales |
| Origen ajeno | Sin `Access-Control-Allow-Origin` |
| Preflight GET | 204, métodos GET/HEAD/OPTIONS |
| Caché del portafolio | `Cache-Control: no-store` |
| Landing / | 200, tipo HTML, doctype/head/body/lang=es presentes |
| HTML servido vs exportación actual | Coincidencia exacta con out/index.html |
| Siete scripts externos del HTML | Todos 200, tipo JavaScript y contenido no vacío |

Once solicitudes a la API comprobadas. El 500 genérico, borradores/archivados, segundo tenant y FK cruzadas se verifican en la suite con D1 efímero; no se dañó la API persistente para provocar un 500 por HTTP. La revisión de consultas/proyección, fixtures privados y búsqueda de marcadores internos en JSON/HTML/scripts no encontró campos privados ni claves R2 expuestos. No constituye auditoría exhaustiva ni comprueba permisos de un bucket remoto.

## SEO: incompleto para producción

| Elemento en HTML estático | Resultado |
| --- | --- |
| title | Estudio UGC · Portafolio demo |
| description | Una muestra ficticia de historias, proyectos y contenido UGC. |
| canonical | Ausente |
| Open Graph | Ausente |
| robots meta | Ausente |
| Proyectos y encabezado principal | Ausentes; HTML inicial muestra carga |

Título, descripción y lenguaje son adecuados para el demo. Faltan dominio canónico real, metadatos sociales e imagen aprobada y una política explícita de indexación. La ausencia de robots meta no bloquea la indexación ni invalida el HTML. No se inventó un canonical para localhost.

Los proyectos dependen de JavaScript y disponibilidad de la API. Consumidores que no ejecuten JavaScript solo reciben el shell y metadatos genéricos. Un 404 de la API no cambia el 200 del documento; no hay rutas ni metadatos por proyecto. Antes de producción, decidir entre prerenderizar contenido público en build con reconstrucción al publicar/retirar, o SSR mediante un adaptador validado. No se verificó indexación efectiva.

## Cambios, límites y veredicto

No se detectaron fallos funcionales que exigieran cambios de producción. Se añadió la comprobación HTTP reproducible y se actualizó este informe; dependencias, migraciones, bindings y panel permanecen sin cambios.

**Se puede avanzar al siguiente módulo como MVP local**, con SEO de producción e hidratación visual pendientes. No es una certificación para lanzamiento público. Descargar los scripts y validar la API no demuestra ejecución/hidratación en navegador.

No se usó Computer Use ni navegador gráfico en esta revalidación. No hubo operaciones remotas ni despliegues. Dominios, entrega de objetos R2 y vinext siguen sin validación remota. R2 está preparado como binding local sin rutas públicas.
