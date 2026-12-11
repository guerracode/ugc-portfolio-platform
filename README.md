# UGC Portfolio Platform

MVP local: API compartida, D1 multi-tenant, R2, landing Next.js independiente y CMS privado con Better Auth. Incluye proyectos, categorías y biblioteca de fotos, vídeos y miniaturas. La API pública sigue siendo de solo lectura.

## CMS local (fase 3)

Revisión QA y multimedia: [resultados verificables](docs/qa-report-2026-11-18.md), [recuperación local](docs/recovery.md) y [checklist visual/móvil pendiente](docs/manual-qa-checklist.md). Se probaron por HTTP medios sintéticos, incluido MP4 de 99,5 MB, sin afirmar reproducción visual.

Con Node 26.13.1 (o Node 24.19+) y las cuentas ficticias de la fase 2:

```powershell
pnpm install --frozen-lockfile
pnpm db:migrate
pnpm dev
```

Entrar en http://localhost:3001. Si hay un solo portafolio se abre automáticamente; si hay varios, se elige uno con validación del servidor. «Nuevo proyecto» guía la selección o subida de un archivo, sus detalles y su publicación. «Fotos y vídeos» almacena archivos privados reutilizables; «Mi perfil» controla la presentación y visibilidad de la página. Ver la [guía breve del panel](docs/admin-guide.md).

Owner y editor pueden gestionar contenido; viewer solo consulta. Publicar primero el perfil (owner) y después los proyectos deseados. La cuota es **8 GB decimales** por tenant, incluidos archivos reservados y pendientes de limpieza. Vídeos: máximo **100 MB**; imágenes/miniaturas: **15 MB** por defecto. Subidas locales en partes de 8 MiB, sin credenciales R2 en el navegador.

```powershell
pnpm typecheck
pnpm test
pnpm build
# Con API y admin activos: rota solo las cuatro contraseñas ficticias y prueba HTTP/R2.
pnpm --filter @ugc/api cms:smoke
```

`build` ahora genera también un bundle local del Worker e inspecciona su grafo; nunca despliega. Si otro proyecto usa el puerto 3000, detenerlo o cambiar explícitamente puerto y origen de desarrollo de la landing, sin ampliar CORS con comodines. Ver [flujo de subida, estados, cuotas y límites](docs/cms.md), [optimización manual](docs/media-optimization.md) y [revisión de picomatch](docs/picomatch-review.md).

## Autenticación y panel local (fase 2)

Requiere Node 26.13.1 (o Node 24.19+) y pnpm 10.34.9. Además de la instalación de abajo, ejecutar:

```powershell
pnpm --filter @ugc/api auth:init-local
pnpm db:migrate
pnpm --filter @ugc/api auth:create-local
pnpm dev
```

`auth:init-local` genera el secreto en `.dev.vars`, ignorado por Git. `auth:create-local` crea cuatro identidades ficticias y muestra contraseñas aleatorias una sola vez, sin guardarlas en archivos ni seeds. Guardarlas en un gestor de contraseñas. No ejecutar mientras se comparte/graba la terminal.

Panel: http://localhost:3001. Las cuentas usan `creator-1@example.invalid` hasta `creator-4@example.invalid`. Cada una tiene su tenant en borrador y un proyecto ficticio privado. Si ya existen, `pnpm --filter @ugc/api auth:create-local --rotate` reemplaza las contraseñas locales y revoca las sesiones. No modifica cuentas reales ni recursos remotos.

El root `dev` inicia API, landing y admin; `build` compila el Worker y ambas aplicaciones Next. Ver [seguridad, variables, pruebas y límites de la fase 2](docs/authentication.md).

## Requisitos e instalación

Versi?n recomendada: Node **26.13.1 LTS**, fijada en `.nvmrc`, y pnpm **10.34.9** en Windows/PowerShell. Tambi?n se conserva compatibilidad con Node **24.19+**. Los informes anteriores documentan sus versiones de ejecuci?n originales. El repositorio inicial estaba vacío. No hace falta instalar pnpm globalmente; los ejemplos usan su versión fijada mediante npx.

```powershell
npx --yes pnpm@10.34.9 install --frozen-lockfile
Copy-Item apps/portfolio-caro/.env.example apps/portfolio-caro/.env.local
npx --yes pnpm@10.34.9 db:migrate
npx --yes pnpm@10.34.9 db:seed
npx --yes pnpm@10.34.9 dev
```

- Landing: http://localhost:3000
- Liveness: http://localhost:8787/health (no comprueba disponibilidad de D1/R2).
- Portafolio ficticio: http://localhost:8787/api/public/portfolios/caro-demo
- `db:migrate`, `db:seed`, `dev` y `preview` usan **solo recursos locales**. No requieren una cuenta ni login de Cloudflare. La persistencia de Wrangler queda en `apps/api/.wrangler`.
- El seed es idempotente por ID y nunca forma parte de las migraciones. No usar datos personales reales.

En terminales separadas, si se prefiere:

```powershell
npx --yes pnpm@10.34.9 --filter @ugc/api dev
npx --yes pnpm@10.34.9 --filter @ugc/portfolio-caro dev
```

## Estructura

```text
apps/api                 Hono + Worker + bindings y pruebas
apps/admin               CMS compartido y pantalla de acceso
apps/portfolio-caro      App Router + Tailwind; diseño propio
packages/shared          Contrato Zod y tipos públicos, sin UI
packages/database        Consultas D1, migraciones y seed ficticio
docs/architecture.md     Decisiones, compatibilidad y pendientes
```

## Verificación local

```powershell
npx --yes pnpm@10.34.9 typecheck
npx --yes pnpm@10.34.9 test
npx --yes pnpm@10.34.9 build
npx --yes pnpm@10.34.9 --filter @ugc/portfolio-caro preview
```

El build lee `.env.local` y genera `apps/portfolio-caro/out`. `preview` sirve esa exportación con Workers Static Assets en el puerto 3000; cerrar antes el servidor Next si usa ese puerto. La API debe seguir ejecutándose. Las pruebas usan Miniflare y D1 efímero real (SQLite/workerd), no mocks SQL ni recursos remotos.

## Variables y bindings

| Nombre | Lugar | Propósito |
| --- | --- | --- |
| `DB` | `apps/api/wrangler.jsonc` | Binding D1 privado del Worker |
| `MEDIA` | mismo archivo | Binding R2 privado; reservado, sin lectura/escritura pública |
| `PUBLIC_ORIGINS` | `vars` de la API | Orígenes exactos separados por comas. Local: `http://localhost:3000` |
| `NEXT_PUBLIC_API_URL` | `.env.local` de la landing o entorno del build | URL pública de la API; obligatoria para cargar contenido |
| `NEXT_PUBLIC_PORTFOLIO_SLUG` | mismo entorno | Slug público; valor demo `caro-demo` |

Las variables `NEXT_PUBLIC_*` quedan incorporadas al JavaScript en el build y requieren recompilar al cambiarlas. No contienen secretos. La landing no tiene bindings D1/R2. No se necesitan claves S3/R2. Nunca poner tokens de Cloudflare ni credenciales en estas variables. CORS limita navegadores, **no constituye autenticación**.

## Contrato público

`GET /api/public/portfolios/:slug` devuelve `slug`, `displayName`, `headline`, `bio`, `categories`, `items`, `brands` y `services`. El esquema Zod de `packages/shared` es la fuente del contrato y valida ambos extremos.

- `200`: tenant publicado, incluso si sus listas están vacías.
- `400`: slug inválido (máximo 80 caracteres, minúsculas, números y guiones).
- `404`: inexistente, borrador o archivado, con el mismo mensaje.
- `500`: error genérico, sin detalles SQL ni bindings.
- Publicación independiente para categorías, piezas, medios, marcas y servicios. Un medio/categoría sin publicar se devuelve como `null` aunque la pieza esté publicada.
- No devuelve IDs internos, miembros, usuarios, dominios, precios internos, notas ni claves R2. No hay rutas de escritura.
- `Cache-Control: no-store` evita que una retirada de publicación siga en una caché HTTP compartida.

## Migraciones

`0001_initial.sql` crea las tablas originales y `0002_auth.sql` añade autenticación. Ambas permanecen intactas. `0003_cms.sql` incorpora metadatos, reservas de cuota, partes y miniaturas. Agregar cambios como nuevas migraciones numeradas; no editar una ya aplicada. Los comandos locales se ejecutan desde `apps/api` para compartir persistencia con `wrangler dev`.

`users` contiene identidades globales y `tenant_members` su pertenencia; el resto de tablas de contenido usa `tenant_id`. Las FK compuestas evitan referencias a medios/categorías de otro tenant. No existe RLS en esta implementación: toda futura consulta privada deberá resolver el tenant a partir de una identidad autenticada y membresía verificada, nunca desde un `tenant_id` elegido por el cliente.

## Despliegue — requiere autorización previa

**No se ejecutó ningún despliegue ni creación de recursos remotos.** Las configuraciones contienen placeholders explícitos; no son IDs reales. `remote: false` conserva locales los bindings en desarrollo. `workers_dev: false` requiere configurar una ruta/dominio explícito antes de publicar una URL accesible.

Tras autorizarlo y seleccionar cuenta, entornos y dominios, ejecutar manualmente los siguientes comandos, uno a uno. `wrangler login`, la creación de recursos, las migraciones remotas y los deploys pertenecen a esa fase autorizada:

```powershell
npx --yes pnpm@10.34.9 --filter @ugc/api exec wrangler login
npx --yes pnpm@10.34.9 --filter @ugc/api exec wrangler d1 create ugc-platform
npx --yes pnpm@10.34.9 --filter @ugc/api exec wrangler r2 bucket create ugc-media
```

Copiar el `database_id` real devuelto a `apps/api/wrangler.jsonc`, verificar `database_name`, poner `bucket_name: "ugc-media"`, configurar los orígenes HTTPS de las landings en `PUBLIC_ORIGINS` y agregar `routes` para la API y cada landing (o habilitar explícitamente `workers_dev` si se decide usarlo). Mantener `remote: false` para desarrollo local. No subir el seed demo a producción.

```powershell
npx --yes pnpm@10.34.9 --filter @ugc/api exec wrangler d1 migrations apply DB --remote
npx --yes pnpm@10.34.9 --filter @ugc/api deploy
$env:NEXT_PUBLIC_API_URL = 'https://API_DOMAIN_REPLACE_ME'
$env:NEXT_PUBLIC_PORTFOLIO_SLUG = 'PUBLISHED_SLUG_REPLACE_ME'
npx --yes pnpm@10.34.9 build
npx --yes pnpm@10.34.9 --filter @ugc/portfolio-caro deploy
```

Sustituir los dos valores de build anteriores por la URL real y un slug válido publicado. Cada nueva landing tendrá nombre Worker, dominio, configuración de build y UI propios. El contenido inicial de producción se definirá mediante un procedimiento autorizado posterior; no se creó un CMS ni una ruta pública para cargarlo.

## Decisiones y pendientes

Next.js usa exportación estática; no se adoptó vinext ni se afirma compatibilidad total. La landing obtiene contenido desde el navegador: el HTML inicial incluye el shell y estado de carga, no los proyectos. Si SEO por pieza o SSR se vuelve requisito, reevaluar el adaptador. Ver [arquitectura y documentación oficial](docs/architecture.md).

Pendiente: validar infraestructura y dominios reales, servir medios aprobados mediante un dominio público controlado manteniendo privados los originales, recuperación/verificación de cuentas, MFA, permisos de escritura del panel, uploads firmados desde servidor, cuotas, paginación, observabilidad y estrategia de backups. Los comandos de despliegue anteriores documentan la fase pública original; no constituyen configuración ni autorización para publicar autenticación. Ver los requisitos de producción en `docs/authentication.md`.

## Portafolio Daniela ? Editorial Collage

Aplicaci?n independiente en `apps/portfolio-daniela`. Abrir http://localhost:3002 tras `pnpm dev`. [Configuraci?n, CMS, fotograf?as y pendientes](docs/portfolio-daniela.md).
