# Preparar vídeos y miniaturas manualmente

El CMS no procesa medios automáticamente. Preparar los archivos localmente antes de subirlos, conservando una copia de trabajo fuera de R2. No usar datos reales en pruebas del sistema.

- Vídeo: MP4 H.264 + AAC, resolución 1080p o menor según el destino, 24/30 fps y audio moderado. WebM también se admite, pero la reproducción de códecs específicos depende del navegador. MOV/HEIC/GIF/SVG no se admiten en esta fase.
- Mantener vídeos por debajo de 100 MB decimales; para un portafolio, intentar piezas cortas de 10–30 MB cuando la calidad lo permita. El límite es sobre el archivo final completo, no por parte.
- Imágenes/miniaturas: JPEG, PNG o WebP, hasta 15 MB. Una miniatura de 1280×720 o 1080×1920 normalmente necesita mucho menos. Añadir descripción accesible.
- Quitar metadatos de localización, información personal y pistas innecesarias antes de publicar. Verificar derechos de uso de imagen/música de forma independiente.

Si ya se dispone de FFmpeg local, ejemplos manuales (no ejecutados por la plataforma):

```powershell
ffmpeg -i entrada.mp4 -map_metadata -1 -vf "scale=1920:1080:force_original_aspect_ratio=decrease" -r 30 -c:v libx264 -preset medium -crf 24 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart salida.mp4
ffmpeg -ss 1 -i salida.mp4 -frames:v 1 -vf "scale=1280:-2" -q:v 3 -map_metadata -1 miniatura.jpg
```

Reproducir el resultado completo, revisar orientación/audio y comprobar tamaño antes de subir. CRF no garantiza un tamaño final: si supera el límite, reducir duración/resolución o ajustar calidad y volver a comprobar. Estos comandos requieren FFmpeg local. La revisión QA utilizó una herramienta portátil aislada sobre medios sintéticos; no se añadió al runtime ni se contrató un servicio. Ver [reproducción del QA](qa-report-2026-11-18.md).
