# Resultado de la fase local de autenticación

Este informe conserva la evidencia histórica de la fase 2. Ver [QA vigente](qa-report-2026-11-18.md) para el recuento actual y la retirada upstream del aviso de picomatch el 18 de noviembre.

Validación realizada con Node **24.19.0** (binario npm oficial ejecutado con PATH de proceso), pnpm **10.34.9**, Better Auth **1.7.25**, Hono **4.13.19**, Wrangler **4.163.0**, Next **16.4.6**, React **19.3.1** y TypeScript **5.9.3**. El Node 26 del sistema no fue usado para la validación final.

| Comprobación final | Resultado |
| --- | --- |
| Typecheck recursivo | Aprobado en los cinco paquetes, incluidos los scripts TypeScript de cuentas |
| Vitest con D1 Miniflare | **37/37 aprobados** en dos archivos: 18 públicos + 19 privados |
| Build de landing | Aprobado, exportación estática |
| Build de admin | Aprobado, shell sin contenido privado y robots noindex |
| Migración D1 local | 0002_auth.sql aplicada con --local; 0001 intacta |
| Aprovisionamiento local | Cuatro identidades ficticias, cuatro tenants en borrador, membresías owner y cuatro proyectos privados |
| Worker workerd real por HTTP | Login, cookies, perfil, selección, lectura propia, denegación cruzada/CSRF y logout para las cuatro cuentas: aprobado |
| Público por HTTP | Health y caro-demo: 200, sin sesión requerida |
| HTML del panel por HTTP | 200, pantalla de acceso presente |
| Secretos | .dev.vars ignorado; ninguna contraseña permanente en seeds; credenciales de smoke solo por stdin |

Se corrigió el import del plan de migraciones de Better Auth en la prueba y se ajustó el tiempo máximo de integración D1. Se reutiliza la inicialización de Better Auth para evitar introspecciones redundantes, manteniendo las sesiones y membresías sin caché. Las lecturas del dashboard se agruparon en D1.batch para validar autorización y contenido en la misma transacción. Typecheck detectó y permitió corregir el tipo de fila del resultado mixto. Las comprobaciones finales anteriores se ejecutaron después de estos cambios.

Las contraseñas empleadas en smoke se rotaron mediante la librería, se pasaron por stdin y no se conservaron en archivos. Para acceso manual, ejecutar la rotación local documentada y guardar la salida una sola vez en un gestor de contraseñas.

No se detectaron fallos de autorización en los casos automatizados. No equivale a una auditoría exhaustiva ni certifica producción. **La fase no se declara cerrada**: falta la validación integral de interfaz y existe un aviso de dependencia pendiente descrito abajo. No se utilizó navegador ni Computer Use. No se afirma haber probado hidratación visual, envío del formulario por un navegador ni sus reglas reales de cookies.

## Auditoría de dependencias

`pnpm audit` detectó avisos heredados en `undici` y `sharp`; se añadieron overrides fijados a **undici 7.30.1** y **sharp 0.35.5**, compatibles con Node 24, y se regeneró el lockfile. Después aprobaron de nuevo typecheck, **37/37 tests** y ambos builds; se reinició el Worker con las dependencias corregidas. La auditoría final queda con **un aviso alto**, detallado a continuación.

Permanece [GHSA-fc5q-39xc-vjpf](https://github.com/advisories/GHSA-fc5q-39xc-vjpf), severidad alta: `picomatch` hasta 4.0.7 puede bloquear el event loop al evaluar patrones extglob manipulados. El registro y el advisory oficial no ofrecen versión corregida en esta revisión. Aparece a través de Vitest/Vite; `audit --prod` también lo enumera porque Better Auth declara Vitest como peer opcional resuelto en el workspace. La búsqueda en el bundle/mapa del Worker local no encontró picomatch ni Vitest, y la aplicación no acepta patrones glob de usuarios. Esto acota la exposición observada, pero no elimina el aviso del árbol instalado. No se ocultó el aviso, no se desactivó la auditoría ni se fabricó un parche de expresiones regulares. Pendiente revisar corrección upstream y repetir auditoría antes de cerrar seguridad.

Pendientes de producción: decisiones de dominio API/panel dentro del mismo sitio, HTTPS y secretos propios; recuperación/verificación, MFA, protección operativa contra abuso y limpieza de sesiones/contadores. No se desplegó, no se crearon recursos remotos, no se usaron identidades reales y no se añadió CMS ni subida de vídeos.

Instrucciones reproducibles y explicación de seguridad: [authentication.md](authentication.md).
