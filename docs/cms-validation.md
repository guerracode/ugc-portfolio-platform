# Reporte de validación del CMS local

Informe histórico de la fase inicial (59 tests). La revisión vigente del 18 de noviembre, con pruebas grandes y limpieza concurrente, está en [qa-report-2026-11-18.md](qa-report-2026-11-18.md). El aviso de picomatch que aquí figuraba activo fue retirado upstream el 18; no se ocultó en configuración.

## Resultado

| Área | Evidencia |
| --- | --- |
| Typecheck | Aprobado con Node 24.19.0 y pnpm 10.34.9 |
| Tests | **59/59 aprobados**, tres archivos: 18 públicos + 19 autenticación + 22 CMS |
| Build API | Bundle local generado; 686 módulos, cero entradas picomatch/Vitest |
| Build Next | Landing y admin exportan correctamente |
| Migración | 0003_cms.sql aplicada exclusivamente con --local; 0001/0002 no editadas |
| Cuota concurrente | Dos reservas simultáneas que excederían el límite: una acepta y otra devuelve 409 |
| Carga multipart | Parte de 8 MiB + parte final pequeña completadas y bytes recuperados correctamente |
| Worker real por HTTP | CRUD, carga PNG, complete, preview y eliminación R2 aprobados |
| Autenticación por HTTP | Cuatro cuentas ficticias: sesión, selección, denegación cruzada/CSRF y logout aprobados |
| Auditoría | Un aviso alto pendiente en picomatch; no ocultado |
| Visual / navegador | **Pendiente**; no se utilizó Computer Use ni navegador gráfico |

Los 22 casos CMS cubren permisos y rol viewer, CRUD/orden/visibilidad, referencias cruzadas, claves arbitrarias, cuota simultánea, seis combinaciones de metadatos inválidos, firmas/tamaño real/límites de partes, replays y transferencia de autorización, dos partes reales en R2, expiración, escritor concurrente, fallo R2 de parte, entrega pública/rangos/retirada de publicación, eliminación/desvinculación, fallo R2 al borrar, fallo D1 después de complete, fallo de inicialización y CSRF.

La prueba HTTP `pnpm --filter @ugc/api cms:smoke` se ejecutó con el Worker real en localhost:8787 y panel en localhost:3001, utilizando un PNG ficticio. Crea y elimina su categoría/proyecto/medio; no publica el perfil ni conserva esos objetos. Las credenciales ficticias se rotan y pasan por stdin, sin archivos ni salida de contraseñas. Para acceso manual posterior, generar nuevas claves locales mediante `auth:create-local --rotate` y guardarlas una vez en un gestor.

Se corrigió el separador SQL del soporte de pruebas para reconocer triggers completos y el manejo de HTTPException 413: antes se enmascaraba como error genérico 500. El Worker se reinició tras añadir las dependencias nuevas. No hubo cambios de autenticación ni relajación de CORS/CSRF. El contrato público mantiene sus campos y añade thumbnail opcional y entrega de medios controlada; la suite pública permanece aprobada.

## Alcance de seguridad y límites

Originales privados en R2, validación por bytes, cuotas reservadas atómicas y tombstones se verificaron localmente. El grafo de build y el sourcemap real de Wrangler no incluyen picomatch/Vitest. Riesgo residual y entradas relevantes en [picomatch-review.md](picomatch-review.md).

No se declara listo para producción. Falta verificar vídeos reales/códecs y reproducción, cargas máximas de 100 MB en el plan elegido, estrés de memoria/CPU/concurrencia, límites de número de archivos y tasa, limpieza programada y lifecycle/reconciliación S3, análisis integral de archivos y UX/accesibilidad/hidratación visual. Detectar firmas es heurístico: no garantiza validez completa ni ausencia de malware. No se procesan vídeos automáticamente.

La limpieza local es manual desde el panel; los multipart cuyo ID se pierda en una ventana de crash necesitan lifecycle/reconciliación adicional antes de producción. Los recursos listos sin proyectos siguen siendo archivos de biblioteca, consumen cuota y se pueden borrar explícitamente. No se promete una transacción distribuida R2/D1.

No hubo despliegues, recursos remotos, contratación, claves R2 en frontend ni datos de creadoras reales. Manual de funcionamiento en [cms.md](cms.md) y [optimización manual](media-optimization.md).
