# Checklist manual pendiente — escritorio, móvil y multimedia

**Estado: sin ejecutar en navegador.** Terminal/HTTP, bytes y decodificación CLI están comprobados por separado. Completar con fecha, navegador/versión, dispositivo, resultado y evidencia; no marcar como aprobado solo porque el build pasa.

## Preparación

- [ ] API local 8787, panel 3001 y migraciones al día; usar únicamente cuentas y medios ficticios.
- [ ] Tener las cuatro cuentas `creator-N@example.invalid`. Si se perdieron contraseñas, el comando local `auth:create-local --rotate` las reemplaza y revoca sus sesiones; guardar salida en gestor, nunca en incidencias o capturas.
- [ ] Probar identidades distintas en perfiles/contenedores de navegador separados. Cuatro pestañas del mismo perfil comparten la cookie y no representan cuatro usuarias independientes.
- [ ] Usar MP4 H.264/AAC corto, variante 99,5 MB y JPG/PNG/WebP de `.wrangler/qa-media`. Para escenarios representativos, añadir solo material sintético propio de mayor duración/bitrate.

## Acceso y aislamiento

- [ ] Login correcto y cierre de sesión; botón ocupado, errores y expiración comprensibles.
- [ ] Con un portafolio se abre automáticamente; con varios solo aparecen membresías válidas.
- [ ] Owner/editor pueden gestionar contenido; viewer no ve botones de escritura. Solo owner activa o edita el perfil.
- [ ] Cambiar de portafolio no muestra archivos, portadas ni formularios del anterior.
- [ ] Una URL de vista previa de otra creadora no entrega bytes. Logout impide cargar de nuevo una vista previa privada, incluso al volver atrás.
- [ ] Un formulario abierto cuando la membresía o sesión se revoca falla de forma segura y no conserva acciones de escritura funcionales.

## Crear, editar, ordenar y publicar

- [ ] Inicio explica diferencia entre archivo privado y proyecto público; los tres pasos llevan al apartado correcto.
- [ ] Nuevo proyecto: subir o seleccionar, continuar, título/descripción/categoría, portada de vídeo, revisión y borrador/publicación.
- [ ] Atrás conserva datos; cerrar con cambios pide confirmación. Cancelar conserva el editor; confirmar lo cierra y mantiene los archivos subidos en biblioteca.
- [ ] No se exige introducir slugs, IDs, claves ni rutas. Validar títulos con acentos, espacios y emojis.
- [ ] Crear/editar categoría, seleccionarla y eliminarla sin eliminar proyectos. Nombres largos no rompen las tarjetas.
- [ ] La portada elegida se muestra antes del play en el portafolio. No se permite seleccionar un vídeo como portada.
- [ ] Cambiar orden numérico cambia el orden público; empates tienen orden estable.
- [ ] Una página oculta no presenta borradores como públicos. Editor no recibe instrucciones que supongan poder activar el perfil del owner.
- [ ] Publicar, ocultar y volver a publicar modifica la entrega en solicitudes nuevas. Un medio compartido sigue visible si otro proyecto publicado lo usa.
- [ ] Eliminar proyecto conserva biblioteca; eliminar archivo pide confirmación y quita las referencias y miniaturas asociadas.

## Subidas, conexión y almacenamiento

- [ ] Selección por archivo y arrastrar/soltar en escritorio; selector de archivos/galería del sistema en móvil.
- [ ] Progreso avanza por partes confirmadas, no dice completado antes del cierre R2; la fase de preparación y guardado es clara.
- [ ] Carga pequeña, mediana y 99,5 MB; límites y formatos incompatibles dan mensajes legibles.
- [ ] Cortar conexión durante una parte y tras terminarla. Verificar reintentos acotados, sin sobrescritura y sin duplicar partes.
- [ ] Cerrar/recargar durante la carga: no afirmar reanudación automática; reserva y archivo pendiente aparecen al regresar y se pueden limpiar cuando sea seguro.
- [ ] Dos sesiones suben simultáneamente cerca de la cuota: solo se acepta el espacio disponible; contador se refresca tras fallo.
- [ ] Sin conexión / API caída: carga y login dejan de esperar por timeout, muestran error y permiten recuperar el flujo.
- [ ] Cargas fallidas/caducadas se limpian; una carga activa y un archivo listo nunca desaparecen por la limpieza automática.

## Reproducción visual — todavía no comprobada

- [ ] MP4 corto: imagen, audio, sincronía, duración, pausa y reproducción hasta el final.
- [ ] Buscar al principio/mitad/final; confirmar controles nativos y nuevas respuestas 206 en la pestaña de red.
- [ ] MP4 de 99,5 MB: reproducción progresiva, sin esperar descarga completa cuando el navegador lo permite. El padding no sustituye una prueba de vídeo real de alto bitrate.
- [ ] Probar H.264/AAC en Chrome/Edge, Firefox y Safari/iOS disponibles; WebM donde esté soportado. Registrar incompatibilidad de códec real por separado del MIME del contenedor.
- [ ] Fotos y portadas se ven con proporción/orientación adecuadas; ninguna tarjeta reproduce audio inesperadamente.
- [ ] Publicado se reproduce sin sesión; privado no. Un vídeo ya descargado no puede revocarse retroactivamente: comprobar solicitudes nuevas, no copias locales.

## Responsive y accesibilidad

- [ ] Escritorio 1280/1440 px; tablet 768 px; móvil 320/375/390 px, vertical y horizontal.
- [ ] Sin scroll horizontal de página; navegación móvil intencionalmente desplazable, CTA y botones de eliminación alcanzables.
- [ ] Teclado completo: foco visible, orden coherente, apertura/cierre del diálogo, foco dentro del diálogo y vuelta al control invocador.
- [ ] Zoom 200 %, texto largo, contraste, lectores de pantalla, etiquetas de progreso y anuncios de carga/error/éxito.
- [ ] Diálogo con teclado móvil abierto: título/campos/footer accesibles sin quedar tapados. Escape/cancelación durante carga no permite operaciones cruzadas.
- [ ] Verificar objetivos táctiles y tamaños de texto en un dispositivo real; los media queries compilados no prueban ergonomía.

## Registro del resultado

| Caso | Fecha / responsable | Navegador / dispositivo | Resultado / incidencia |
| --- | --- | --- | --- |
| Acceso y cuatro identidades | Pendiente | Pendiente | Pendiente |
| Proyecto completo y portada | Pendiente | Pendiente | Pendiente |
| Vídeo corto / grande / búsqueda | Pendiente | Pendiente | Pendiente |
| Cortes de red / cuota simultánea | Pendiente | Pendiente | Pendiente |
| Escritorio / tablet / móvil | Pendiente | Pendiente | Pendiente |
| Teclado / lector / zoom | Pendiente | Pendiente | Pendiente |
