# Daniela Morales ? Editorial Collage

Aplicaci?n independiente apps/portfolio-daniela, Next 16.4.6 / React 19.3.1 / Tailwind 4.3.5. Misma infraestructura y contrato p?blico; sin API ni dashboard duplicados ni librer?as de animaci?n. No se modificaron datos de Caro.

## Abrir localmente

Desde la ra?z: pnpm install --frozen-lockfile y pnpm dev. Daniela: http://localhost:3002. Tambi?n puede iniciarse sola con pnpm --filter @ugc/portfolio-daniela dev (API necesaria en 8787). Puerto a?adido de forma expl?cita a PUBLIC_ORIGINS; autenticaci?n y or?genes privados intactos. Si la API no recarga su configuraci?n, reiniciarla.

## CMS y contenido pendiente

Se cre? exclusivamente en D1 local el tenant daniela-morales en borrador mediante packages/database/seeds/daniela-local.sql. El seed es idempotente y no a?ade credenciales ni membres?as ni publica contenido. La aplicaci?n consulta GET /api/public/portfolios/daniela-morales y valida Zod; un perfil en borrador responde 404 y muestra estado vac?o. Nunca lee endpoints privados.

Para administrar el tenant falta identificar la cuenta local autorizada de Daniela y asociar su users.id en tenant_members con rol owner, mediante una operaci?n local parametrizada y sin reutilizar por suposici?n cuentas de otras creadoras. No se asign? creator-1 ni se cambiaron sus permisos. Publicar perfil/proyectos desde el CMS existente tras esa asociaci?n. No crear cuenta real todav?a.

Categor?as publicadas crean filtros; proyectos publicados alimentan colaboraciones, video y fotograf?a seg?n media.kind. Marcas y servicios solo aparecen con datos p?blicos. No se inventan m?tricas ni testimonios. Biograf?a, contacto, redes y testimonios requieren contenido aprobado antes de habilitarlos; no hay formularios falsos ni enlaces a cuentas supuestas.

## Im?genes

La referencia adjunta se usa como direcci?n art?stica, nunca como fondo. Las ilustraciones SVG originales de posici?n est?n rotuladas como pendientes. Para fidelidad final entregar el retrato con c?mara, dos fotograf?as secundarias y retrato de sobre m? con autorizaci?n. Sustituir portrait.svg y detail.svg por archivos optimizados individuales y ajustar sus rutas, dimensiones y textos alternativos en app/page.tsx. Actualmente las dos tomas secundarias comparten una ilustraci?n: no son fotograf?as de Daniela. No afirmar fidelidad fotogr?fica hasta recibir originales.

## SEO y rendimiento

Hero, identidad, proceso, sobre m? y contacto generan HTML est?tico. Metadatos title, description y Open Graph propios. Sin URL aprobada no hay canonical inventado y robots indica noindex,nofollow. Configurar NEXT_PUBLIC_SITE_URL ?nicamente con el dominio aprobado y reconstruir para canonical y robots indexables. Falta OG fotogr?fica autorizada.

Proyectos se cargan en el cliente para conservar actualizaci?n y revocaci?n de permisos sin congelar archivos publicados en builds; su contenido no aparece en el HTML inicial. Pendiente estrategia SSR o regeneraci?n controlada si se requiere indexar cada proyecto. No se a?adieron fuentes remotas: serif del sistema, cuya apariencia puede variar por dispositivo. Medios usan carga diferida y videos preload none. Animaci?n CSS de entrada, parallax limitado con requestAnimationFrame y respeto a prefers-reduced-motion.

## QA manual pendiente

No se utiliz? navegador gr?fico ni Computer Use. No se verific? visualmente ni se afirma ausencia de desbordamiento en dispositivos. Probar 375, 768, 1024 y 1440 px: sin scroll horizontal, t?tulo/CTA legibles y sin corte, nav con teclado, foco visible, reduced motion, collage con fotos definitivas, filtros, errores/reintento y vac?o. Verificar reproducci?n, contraste sobre las fotos reales y comportamiento del alto 100svh en Safari m?vil.

## Restricciones

Sin despliegues, recursos remotos, dominios comprados ni uso de datos privados. Membres?a, fotograf?as originales y contenido aprobado pendientes: base editorial funcional, no lanzamiento final.
