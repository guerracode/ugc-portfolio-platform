## Latest revision: portrait editorial

The collage has been replaced by a single dominant portrait, left-aligned editorial typography, a translucent ivory veil and a circular DM seal. Original selfie shown in the latest reference is still needed as a standalone authorized photograph for an exact photographic match; the supplied camera portrait is used meanwhile. Lifestyle and beauty files remain available but are not displayed in this hero. Site-wide ivory/blush/plum palette is preserved.

Validation for this revision: application typecheck, 5 tests and static build passed. Visual browser verification remains pending.

# Hero — Ivory / Blush

Componente independiente `app/hero.tsx`, estilos encapsulados por clases `dm-*` en `app/hero.css`. No modifica las otras secciones ni la infraestructura.

Las tres fotografías adjuntas fueron proporcionadas para esta implementación. Se generaron WebP con transparencia y sin metadatos EXIF mediante Sharp ya instalado; no se añadieron dependencias ni se usó la captura del diseño.

| Archivo | Origen adjunto | Uso |
| --- | --- | --- |
| public/images/daniela-camera.webp | 43f18dcc77187d9424f41cdca9e69a84.png | Protagonista con cámara, proporción 482 × 799 |
| public/images/daniela-lifestyle.webp | 0f52155dedf6d76baaa685471a1d928c.png | Momento en el espejo, 450 × 798 |
| public/images/daniela-beauty.webp | 804bc5c2fd35b9b2e7d8d6d9fb8fc9d1.png | Cuidado de piel, 456 × 800 |

No faltan archivos para este hero. Para pantallas de alta densidad conviene entregar las mismas fotografías a mayor resolución: el retrato recibido solo tiene 482 px de ancho. Las transparencias y bordes se conservan tal como se entregaron. Las dos tomas secundarias tienen encuadre editorial; no se altera la proporción del retrato principal.

Faltan las URLs aprobadas de Instagram/TikTok u otras redes. `socials` permanece vacío, sin botones inactivos ni enlaces inventados; añadir allí únicamente los enlaces oficiales. El contacto interno sigue disponible desde la navegación.

## Validación

- Typecheck del monorepo aprobado.
- 88 pruebas aprobadas: 84 API y 4 de la aplicación (comprobaciones de estructura; no pruebas visuales).
- Build de Daniela aprobado con exportación estática.
- Sin nuevas dependencias ni cambios de API, D1, R2, autenticación o dashboard.
- Sin navegador gráfico: revisión visual, overflow real, contraste sobre fotos y superposiciones pendientes a 375, 768, 1024 y 1440 px, incluyendo pantallas bajas y zoom al 200 %. Los estilos incorporan ajustes móvil/tablet, limitación de tamaño tipográfico por altura, foco visible y reduced motion; esto no sustituye esa revisión manual.

Abrir http://localhost:3002 con `pnpm --filter @ugc/portfolio-daniela dev`. Si ya está abierto, recargar; no iniciar una segunda instancia en el mismo puerto.
