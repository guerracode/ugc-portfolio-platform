# Autenticación y panel local

Estado QA vigente: [reporte del 18 de noviembre](qa-report-2026-11-18.md). Picomatch sigue fuera del runtime; el registro retiró el aviso el 18, sin una actualización local de esa versión ni exclusiones de audit.

Este documento describe la base de la fase 2. La [fase 3 de CMS](cms.md) añade CRUD y carga de medios a owner/editor conservando estas sesiones y controles; viewer continúa en lectura. Los recuentos y afirmaciones de solo lectura de esta fase son históricos.

## Elección y compatibilidad

Better Auth **1.7.25**, fijado en lockfile, gestiona hashing de contraseñas, firma de cookies, expiración, renovación y revocación de sesiones. No se implementó criptografía ni un protocolo de sesión propio. El adaptador D1 nativo evita introducir Drizzle u otro servicio. No se requiere cuenta externa ni contratación.

Se consultaron `npm view better-auth version peerDependencies` y las fuentes oficiales: [D1 nativo desde 1.5](https://better-auth.com/blog/1-5), [contraseña y logout](https://better-auth.com/docs/authentication/email-password), [opciones](https://better-auth.com/docs/reference/options), [seguridad](https://better-auth.com/docs/reference/security), [rate limit](https://better-auth.com/docs/concepts/rate-limit). Peers admiten Next 16, React 19 y Vitest 4 instalados. La configuración añade `nodejs_compat` al Worker y se prueba tanto con D1 Miniflare como con Wrangler local. Node 24.19.0 sigue siendo la versión del proyecto; Node 26 del sistema no se toma como validación de soporte.

## Flujo y límites de exposición

- Solo se exponen `POST /api/auth/sign-in/email` y `POST /api/auth/sign-out`. Registro, cambio de contraseña, enlaces de cuenta y `get-session` no se publican. La respuesta de login se reduce a `{ok:true}` y conserva Set-Cookie; nunca entrega el token al JavaScript del panel.
- `GET /api/private/me` devuelve perfil mínimo y exclusivamente sus membresías. Una identidad sin enlace de aplicación obtiene 403; sin sesión o con sesión caducada obtiene 401.
- `POST /api/private/select-tenant` acepta un slug candidato. El servidor busca la membresía y guarda el tenant validado asociado al ID de sesión; no usa `tenant_id` ni roles del navegador.
- `GET /api/private/dashboard` une la selección con la membresía vigente. Perfil y contenido propio incluyen borradores, sin claves R2, notas internas, hashes ni tokens. Membresía y contenido se leen en un lote D1 consistente. Sin selección válida responde 403.
- `owner`, `editor` y `viewer` pueden leer su tenant. Ningún rol puede editar contenido en esta fase. Cambiar de tenant solo cambia el contexto de la sesión; no añade membresías. Revocar una membresía elimina su selección mediante FK y bloquea nuevas lecturas.
- Logout revoca la sesión en D1 y elimina su cookie; el token anterior deja de autorizar.

## Cookies, CSRF y CORS

Cookies gestionadas por Better Auth: HttpOnly, SameSite=Lax, Path=/, host-only. Secure es obligatorio en modo producción; HTTP se admite únicamente con `AUTH_ENV=local` y ambos orígenes en `localhost`. No se amplía el dominio de la cookie a las landings.

Toda mutación de autenticación/selección exige `Origin` exactamente igual a `ADMIN_ORIGIN`, JSON y ausencia de `Sec-Fetch-Site: cross-site`. Better Auth mantiene además sus controles de origen y CSRF activos. No se configuró `disableCSRFCheck`. Las peticiones CLI también deben aportar el Origin correcto. CORS privado permite credenciales solo al origen exacto del panel. CORS público conserva la lista independiente de landings, sin credenciales.

Las rutas privadas y auth usan `no-store`; las sesiones se consultan en D1, sin caché de cookie. Instancias de la librería se reutilizan por binding/configuración; no se cachean decisiones de sesión ni membresía. Límite de login: cinco solicitudes por minuto; persistencia del contador en D1. En local se comparte el contador. En Workers producción se confía exclusivamente en `cf-connecting-ip`, no en X-Forwarded-For aportado por el cliente.

## Esquema

`0001_initial.sql` no se modifica. `0002_auth.sql` añade `auth_user`, `auth_session`, `auth_account`, `auth_verification`, `auth_rate_limit`, `auth_identity_links` y `admin_tenant_selection`, con índices y FK. Las fechas de Better Auth siguen su adaptación SQLite. La suite compara las tablas/columnas contra el plan de migración de la versión instalada.

`users` sigue siendo la identidad de aplicación, `auth_identity_links` vincula explícitamente el ID de Better Auth con `users.id` y `tenant_members` autoriza. No se enlazan cuentas por coincidencia de email. Las identidades existentes sin enlace no reciben acceso automático.

## Instalación local segura

Desde la raíz, con Node 24:

```powershell
pnpm install --frozen-lockfile
pnpm --filter @ugc/api auth:init-local
pnpm db:migrate
pnpm db:seed
pnpm --filter @ugc/api auth:create-local
pnpm dev
```

El init genera el secreto criptográficamente aleatorio, sin imprimirlo, en `apps/api/.dev.vars` ignorado por Git. No sobrescribe un archivo existente. No subir ni copiar este archivo al cliente. Reiniciar la API si se genera con el servidor en ejecución.

La herramienta de cuentas usa Better Auth del lado servidor con `getPlatformProxy` de Wrangler y la misma persistencia local. No existe endpoint de aprovisionamiento. Crea cuatro emails `creator-N@example.invalid`, identidades de aplicación, tenants `creator-N-demo` en borrador, membresía owner y un proyecto ficticio por tenant. Las contraseñas se generan aleatoriamente y se muestran una vez, sin archivo ni seed. Guardarlas directamente en un gestor. Si ya existen, la herramienta rechaza recrearlas. Para recuperar acceso local:

```powershell
pnpm --filter @ugc/api auth:create-local --rotate
```

`--rotate` solo funciona en configuración localhost, reemplaza las cuatro contraseñas ficticias mediante el hasher de la librería y revoca sus sesiones. No sirve para cuentas reales. No persistir ni compartir la salida de estas herramientas.

## Variables

| Variable | Lugar | Valor local / restricción |
| --- | --- | --- |
| AUTH_SECRET | API .dev.vars | Aleatorio, mínimo 32 caracteres; nunca NEXT_PUBLIC |
| AUTH_ENV | API vars | local; cualquier otro modo exige producción explícita y HTTPS |
| AUTH_BASE_URL | API vars | http://localhost:8787, origen fijo |
| ADMIN_ORIGIN | API vars | http://localhost:3001, sin comodines |
| PUBLIC_ORIGINS | API vars | http://localhost:3000, separado del panel |
| NEXT_PUBLIC_API_URL | Admin build/dev | URL pública de API; fallback localhost:8787 para este desarrollo local |

El panel está en http://localhost:3001 y solo prerenderiza el shell de acceso. No es un documento SSR privado: todas las lecturas protegidas pasan por la API. Credenciales se envían por cookie, sin tokens en localStorage ni variables públicas. Perfil y selección desaparecen al cerrar sesión desde el panel.

## Pruebas

```powershell
pnpm typecheck
pnpm test
pnpm build
```

La suite original de 18 tests permanece. Se añaden 19 tests: esquema, no autenticado, cookie falsificada, owner/editor/viewer, cruces y selección múltiple, revocación de membresía, prohibición de edición, CSRF, CORS, endpoints de registro cerrados, hashes, caducidad, identidad sin enlace, logout, contraseña incorrecta/rate limit, cookies Secure de producción y fallo cerrado sin secreto. Se usan D1 efímero y contraseñas aleatorias, sin fixtures con credenciales permanentes.

Con API y admin activos, desde `apps/api`, esta comprobación rota únicamente las cuatro credenciales ficticias y las pasa al test por stdin sin imprimirlas ni guardarlas:

```powershell
node tools/create-local-accounts.mts --rotate --json | node tools/smoke-auth.mjs
```

Valida las cuatro cuentas mediante HTTP en el Worker real: login, cookie, perfil, selección, borrador, denegación cruzada/CSRF, logout y reutilización rechazada; comprueba HTML del panel. Después usar `--rotate` sin pipe para obtener nuevas claves locales si se desea iniciar sesión manualmente. Un límite de login 429 exige esperar el minuto antes de repetir, sin desactivar controles.

## Pendientes antes de producción

La auditoría conserva un aviso alto sin parche publicado en picomatch, dependiente de las herramientas de pruebas. Ver [resultados y alcance](auth-validation.md). La fase sigue abierta por este seguimiento y la prueba visual pendiente, aunque los flujos locales automatizados estén validados.

Este trabajo es local. Falta decidir dominios HTTPS del API/panel dentro del mismo sitio para SameSite=Lax, secretos de producción y política de altas controladas, recuperación/verificación por correo, MFA, telemetría sin secretos, limpieza de sesiones/contadores y protección operativa frente a abuso. No habilitar un registro público simplemente exponiendo todas las rutas de Better Auth. No hay contratación ni proveedor externo activado.

Hidratación, navegación e interacción visual en navegador quedan pendientes: no se usó Computer Use ni navegador gráfico. Build y flujo HTTP real sí se validan. No se implementan edición, subida de vídeos ni CMS. Las limitaciones SEO de las landings de fase 1 continúan independientes de este panel no indexable.
