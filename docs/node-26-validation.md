# Validaci?n de Node 26 ? 2026-11-18

Entorno local Windows/PowerShell: Node v26.13.1 y pnpm 10.34.9.

- Instalaci?n con pnpm install --frozen-lockfile: aprobada, sin cambiar dependencias ni lockfile.
- pnpm typecheck: aprobado.
- pnpm test: 84/84 pruebas, 4 archivos aprobados.
- pnpm build: API y ambas aplicaciones Next aprobadas; 689 m?dulos en Worker, sin herramientas de pruebas en runtime.

package.json admite ^24.19.0 || ^26.13.1; .nvmrc recomienda 26.13.1. No se actualizan librer?as ni se modifican migraciones, autenticaci?n o datos. Los informes hist?ricos conservan la versi?n usada originalmente.

Node ejecuta herramientas locales; Cloudflare Workers contin?a ejecut?ndose en workerd con su configuraci?n de compatibilidad existente. No hubo despliegues ni operaciones remotas. Esta validaci?n no sustituye las pruebas visuales pendientes del CMS.

Fuentes oficiales: [Node 26 LTS](https://nodejs.org/en/blog/release/v26.13.0), [soporte de Wrangler](https://developers.cloudflare.com/workers/wrangler/install-and-update/).
