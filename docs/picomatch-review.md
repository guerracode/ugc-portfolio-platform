# Revisión de GHSA-fc5q-39xc-vjpf

Actualización **2026-11-18**: [el aviso oficial](https://github.com/advisories/GHSA-fc5q-39xc-vjpf) figura **withdrawn** desde el 18 de noviembre. La auditoría actual informa cero vulnerabilidades conocidas, sin exclusiones añadidas. `picomatch` continúa en **4.0.7**: no se atribuye la desaparición del aviso a un parche o actualización que no ocurrió. Se conserva la revisión de exposición y el riesgo de evaluar patrones costosos no confiables. Los informes del 17 de noviembre reflejan el estado histórico del registro.

## Árbol instalado frente a runtime

`pnpm --filter @ugc/api why picomatch` muestra picomatch 4.0.7 bajo Vitest/Vite/tinyglobby/fdir. Vitest es devDependency de la API y peer opcional de Better Auth; por ese enlace el informe histórico `audit --prod` también lo enumeraba. Una etiqueta prod en el árbol no prueba que se ejecute en el Worker.

`node scripts/check-runtime-dependencies.mjs` empaqueta localmente el mismo entrypoint `apps/api/src/index.ts`, con condiciones Workers/browser, sin desplegar. Inspecciona el metafile y falla si detecta picomatch/Vitest entre sus entradas. La revisión QA actual contiene **689 módulos** y ninguna entrada de esas herramientas, incluido el nuevo handler scheduled. También se inspecciona el sourcemap real de Wrangler. Artefactos locales ignorados por Git: `apps/api/.wrangler/cms-audit/worker.js` y `metafile.json`. Volver a ejecutar el análisis si cambian dependencias, configuración o imports.

Conclusión de la revisión actual: **no llega al runtime del Worker evaluado**; permanece en desarrollo/pruebas. El CMS no publica un motor de glob ni importa Vitest desde código servidor. Los patrones de rutas, validación y orígenes son constantes; IDs, slugs, nombres de archivo y cuerpos del navegador no se usan como patrones picomatch. `file-type` tampoco introduce picomatch en el grafo.

## Riesgo residual y mitigación

Un config/patrón glob no confiable introducido en tareas de pruebas/build puede bloquear el proceso local o CI. No ejecutar configuraciones de contribuciones no confiables sin revisión/aislamiento; mantener patrones de inclusión bajo control del repositorio y tiempos/límites de procesos en CI. No ejecutar herramientas de test en el Worker ni convertir filtros de usuario en globs. Mantener el lockfile, inspección del bundle y auditoría visible. No se necesita ejecutar un payload ReDoS para confirmar la dependencia y no se intentó bloquear deliberadamente el equipo.

El aviso fue retirado upstream; las mitigaciones para patrones no confiables se conservan. No se probó explotación en el CMS ni esta revisión sustituye una auditoría integral. Los límites de producción se enumeran en [cms.md](cms.md).
