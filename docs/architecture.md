# Arquitectura y compatibilidad

Evolución vigente: [CMS local, cuotas y R2](cms.md). La fase 3 conserva monorepo, autenticación, tenant por sesión y separación visual de las landings; añade una migración incremental y biblioteca privada.

## Decisión inicial

Una API Worker/Hono comparte D1 y R2. Cada landing es una aplicación separada con su propio diseño y despliegue. Solo se comparten contratos y acceso técnico a datos, nunca un tema visual. En la fase 2 `apps/admin` incorpora el panel compartido de lectura; ver [autenticación](authentication.md). Las decisiones siguientes describen la base de la fase 1.

La resolución pública usa slug único global y condición `published`. Todas las consultas están preparadas y sus valores se envían con `.bind()`. Las consultas de hijos unen `tenant_id` con el tenant resuelto y revisan su publicación. Las cinco lecturas se realizan con `DB.batch` para obtener una vista consistente. El mapper y Zod limitan la salida. FK compuestas y pruebas de cruces refuerzan el aislamiento; D1 no sustituye la autorización de aplicación.

El binding R2 está preparado sin credenciales cliente. No existe endpoint de objetos. `media.public_url` solo se devuelve para medios publicados y admite HTTPS; deberá apuntar exclusivamente a derivados aprobados en un dominio de medios público. Marcar un medio privado no revoca una URL que ya se hizo pública en un CDN: la futura administración deberá retirar el objeto público y gestionar su caché. Un bucket que contenga originales privados no debe hacerse público completo.

## Versiones consultadas y fijadas

Consulta de registro npm y documentación oficial: 2026-11-16 (fecha local). El lockfile conserva el árbol exacto.

| Herramienta | Versión usada | Evaluación |
| --- | --- | --- |
| Node | 24.19.0 local | Cumple Next >=20.9 y Wrangler >=22.12 |
| pnpm | 10.34.9 | Rama 10 fijada; pnpm global ausente |
| TypeScript | 5.9.3 | Rama 5 fijada; se evitó adoptar automáticamente TS 7 |
| Next / React | 16.4.6 / 19.3.1 | Peer React 19 admitido por Next; build local verificado |
| Tailwind / plugin PostCSS | 4.3.5 / 4.3.5 | Build CSS con Next |
| Hono / Zod | 4.13.19 / 4.6.7 | Contratos y rutas comprobados localmente |
| Wrangler | 4.163.0 | D1 local, bundling Worker y Static Assets |
| Vitest / Miniflare | 4.1.12 / 4.20260730.0 | Pruebas con D1 efímero; runtime de pruebas independiente del empaquetado de Wrangler |
| vinext | 1.4.6 consultada, no instalada | Requiere Node >=22, Vite ^8 y React ^19.3.1; sin validación de ejecución en este proyecto |

## vinext

La documentación oficial declara soporte App Router, RSC y Workers, pero advierte que no es reemplazo universal y señala brechas en Cache Components/PPR, optimización de fuentes/imágenes y módulos nativos. Cumplir engines y peers no demuestra equivalencia en ejecución. Se pospone su adopción: este MVP no requiere SSR y puede usar `next build` con `output: 'export'`, servido como Workers Static Assets. No se ejecutó `vinext check` ni un despliegue de vinext, y no se presenta esta decisión como un fallo demostrado de esa herramienta.

Antes de adoptarlo: instalarlo en una rama aislada siguiendo su asistente oficial, ejecutar `vinext check`, comprobar build y runtime local workerd, navegación, hidratación, metadatos, Tailwind y variables de build. SSR/RSC, caché y acceso a bindings deberán probarse si se incorporan. Un canary remoto requerirá autorización.

## Fuentes oficiales

- [vinext: estado, limitaciones y migración](https://github.com/cloudflare/vinext)
- [Next.js: exportación estática y restricciones](https://nextjs.org/docs/app/guides/static-exports)
- [Workers Static Assets: configuración](https://developers.cloudflare.com/workers/static-assets/binding/)
- [D1: consultas preparadas y parámetros](https://developers.cloudflare.com/d1/worker-api/prepared-statements/)
- [D1: batch transaccional](https://developers.cloudflare.com/d1/worker-api/d1-database/)
- [D1: claves foráneas](https://developers.cloudflare.com/d1/sql-api/foreign-keys/)
- [Hono: pruebas de aplicaciones](https://hono.dev/docs/guides/testing)

Las versiones exactas se verificaron además mediante `npm view <paquete> version engines peerDependencies --json`. No se creó ni modificó infraestructura remota.
