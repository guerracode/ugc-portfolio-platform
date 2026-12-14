# Guía de despliegue en Cloudflare Workers (`workers.dev`)

Esta guía despliega toda la plataforma usando los subdominios gratuitos `*.workers.dev` de Cloudflare (**Opción 1**), sin necesidad de haber comprado un dominio propio todavía.

Cuando compres tu dominio en el futuro, solo tendrás que actualizar 3 URLs en `apps/api/wrangler.jsonc` y conectar los Custom Domains en Cloudflare.

## Arquitectura (Opción 1)

| Servicio | Worker | URL en `workers.dev` |
| --- | --- | --- |
| **API + Dashboard CMS** (mismo origen para cookies `SameSite=Lax` seguras) | `ugc-studio` (`apps/api` + `apps/admin/out`) | `https://ugc-studio.<tu-subdominio>.workers.dev` |
| **Portafolio público + `/tarifario`** | `ugc-daniela` (`apps/portfolio-daniela/out`) | `https://ugc-daniela.<tu-subdominio>.workers.dev` |

---

## Paso 1 — Iniciar sesión en Cloudflare

En PowerShell, desde la raíz del proyecto:

```powershell
pnpm --filter @ugc/api exec wrangler login
pnpm --filter @ugc/api exec wrangler whoami
```

Anota tu subdominio de `workers.dev` (por ejemplo, `guerracode`). Lo puedes ver en el panel de Cloudflare → **Workers & Pages** → a la derecha en **Your subdomain**.

---

## Paso 2 — Configurar tu subdominio en `apps/api/wrangler.jsonc`

Abre `apps/api/wrangler.jsonc` y en la sección `env.production.vars`, reemplaza `<tu-subdominio>` por tu subdominio real:

```jsonc
"vars": {
  "AUTH_ENV": "production",
  "AUTH_BASE_URL": "https://ugc-studio.TU-SUBDOMINIO.workers.dev",
  "ADMIN_ORIGIN": "https://ugc-studio.TU-SUBDOMINIO.workers.dev",
  "PUBLIC_ORIGINS": "https://ugc-daniela.TU-SUBDOMINIO.workers.dev",
  "MAX_VIDEO_BYTES": "100000000",
  "MAX_IMAGE_BYTES": "15000000"
}
```

> Si todavía no has creado la base de datos D1 (`ugc-platform`) o el bucket R2 (`ugc-media`) en tu cuenta de Cloudflare, créalos con:
> ```powershell
> pnpm --filter @ugc/api exec wrangler d1 create ugc-platform
> pnpm --filter @ugc/api exec wrangler r2 bucket create ugc-media
> ```
> Si D1 te devuelve un `database_id` diferente al de `apps/api/wrangler.jsonc`, reemplázalo en ambas secciones (`d1_databases` y `env.production.d1_databases`).

---

## Paso 3 — Aplicar las migraciones D1 en producción

```powershell
pnpm --filter @ugc/api db:migrate:prod
```

Esto aplica las migraciones `0001` a `0007` en tu base de datos remota de Cloudflare D1.

---

## Paso 4 — Configurar el secreto `AUTH_SECRET`

Genera un secreto aleatorio seguro de 32+ bytes y guárdalo en Cloudflare (nunca lo subas a Git):

```powershell
# Genera una cadena segura y cópiala:
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"

# Pégala cuando Wrangler te la pida:
pnpm --filter @ugc/api exec wrangler secret put AUTH_SECRET --env production
```

---

## Paso 5 — Compilar y desplegar API + Dashboard (`ugc-studio`)

Reemplaza `TU-SUBDOMINIO` por el tuyo:

```powershell
$env:NEXT_PUBLIC_API_URL = "https://ugc-studio.TU-SUBDOMINIO.workers.dev"
$env:NEXT_PUBLIC_PORTFOLIO_BASE_URL = "https://ugc-daniela.TU-SUBDOMINIO.workers.dev"
pnpm --filter @ugc/admin build
Remove-Item Env:NEXT_PUBLIC_API_URL, Env:NEXT_PUBLIC_PORTFOLIO_BASE_URL

pnpm --filter @ugc/api run deploy
```

> Al compilar con `NEXT_PUBLIC_API_URL="https://ugc-studio.TU-SUBDOMINIO.workers.dev"`, el Dashboard apunta exactamente al mismo origen que el Worker `ugc-studio`, manteniendo las cookies `SameSite=Lax` nativas y sobreescribiendo `.env.local`.

---

## Paso 6 — Compilar y desplegar el Portafolio de Daniela (`ugc-daniela`)

Reemplaza `TU-SUBDOMINIO` por el tuyo:

```powershell
$env:NEXT_PUBLIC_API_URL = "https://ugc-studio.TU-SUBDOMINIO.workers.dev"
$env:NEXT_PUBLIC_PORTFOLIO_SLUG = "daniela-morales"
pnpm --filter @ugc/portfolio-daniela build
Remove-Item Env:NEXT_PUBLIC_API_URL, Env:NEXT_PUBLIC_PORTFOLIO_SLUG

pnpm --filter @ugc/portfolio-daniela run deploy
```

---

## Paso 7 — Crear la cuenta de producción de Daniela

Con el mismo `AUTH_SECRET` del Paso 4 en una variable temporal de tu sesión de PowerShell:

```powershell
$env:AUTH_SECRET = "PEGA_AQUI_TU_AUTH_SECRET"
pnpm --filter @ugc/api creator:provision -- --remote --email daniela@tudominio.com --name "Daniela Morales" --slug daniela-morales --publish
Remove-Item Env:AUTH_SECRET
```

El script te mostrará una sola vez la contraseña generada para iniciar sesión en `https://ugc-studio.TU-SUBDOMINIO.workers.dev`.

---

## Verificación rápida

1. **API Health:** `https://ugc-studio.TU-SUBDOMINIO.workers.dev/health` → `{ "status": "ok" }`
2. **Dashboard:** `https://ugc-studio.TU-SUBDOMINIO.workers.dev` → inicia sesión con el correo y contraseña del Paso 7.
3. **Portafolio:** `https://ugc-daniela.TU-SUBDOMINIO.workers.dev/daniela-morales`
4. **Tarifario privado:** `https://ugc-daniela.TU-SUBDOMINIO.workers.dev/daniela-morales/tarifario`

---

## Cuando compres tu dominio propio (en el futuro)

1. En Cloudflare Dashboard → **Workers & Pages**:
   - Agrega Custom Domain `studio.tudominio.com` al Worker `ugc-studio`.
   - Agrega Custom Domain `tudominio.com` al Worker `ugc-daniela`.
2. En `apps/api/wrangler.jsonc` (`env.production.vars`), cambia las 3 URLs:
   - `AUTH_BASE_URL`: `https://studio.tudominio.com`
   - `ADMIN_ORIGIN`: `https://studio.tudominio.com`
   - `PUBLIC_ORIGINS`: `https://tudominio.com`
3. Repite los Pasos 5 y 6 con las nuevas URLs.
