# Diagnóstico inicial · 4605cef

Se revisaron archivos versionados, configuración, dependencias, recursos y rutas de inicio, partida y colección. No existían AGENTS.md ni AUDIT_RULES.md. La copia histórica backups/index.backup.html no se ejecuta. El punto de entrada real es index.html (más de 10 000 líneas). React devuelve un div vacío y no se monta. TypeScript no comprueba el motor incrustado. Vite duplica imágenes. La descripción de AI Studio pide acceso Gemini innecesario.

## Evidencia y prioridades

|Nivel|Hallazgo e impacto|Dificultad / riesgo de regresión|
|---|---|---|
|Crítica|Los cofres se interpolan en HTML desde almacenamiento sin validar. Adaptador WebSocket inactivo capaz de inyectar tiros sin validar si se conecta. Carga de partidas acepta números arbitrarios y el bucle de nivel puede bloquearse.|Media / alta, migrar sin perder equipo|
|Alta|Se comprueba el grupo restante después del tiro. La última bola válida puede contar como falta y una 8 sin declaración puede ganar. El segundo contacto entre bolas se confunde con doble golpe de taco.|Media / alta|
|Alta|Al perder el puntero puede quedar un tiro armado. En táctil falta actualizar el ángulo al tocar. Reiniciar durante el turno de la IA conserva su plan. La sacudida y el zoom de la 8 desplazan la mesa.|Media / alta|
|Alta|En Chromium 390×844 se recorta la mesa. A 844×390 quedan fuera potencia y pausa. Jugabilidad bloqueada.|Media / media|
|Alta|Se muestran amigos, marcadores y cuentas atrás ficticios. El perfil comienza con 15 victorias, nivel 10 y récord 5. Todos los tacos ya están desbloqueados y hay un botón ilimitado de monedas. Las cuatro barras de atributos carecen de efectos.|Media / media|
|Media|La guía usa paredes rectas aun en troneras. Centros coincidentes se ignoran. El retorno tras falta puede solaparse con la blanca. La IA elige un objetivo al azar si no ve un tiro directo.|Alta / alta|
|Media|Menú con 6 JPEG pesados, fuentes externas, fondo Canvas redibujado aunque quede oculto. La tienda solo previsualiza el equipo activo. En contraste con las referencias faltan una sala con foco sobre la mesa, patrones de marcos y variedad de acabados de tacos.|Media / baja|
|Baja|README desfasado, favicon ausente, dependencias de interfaz y servidor sin uso, múltiples capas CSS y copia de recursos sin optimizar.|Baja / baja|

## Línea de base

npm run lint y npm run build correctos. npm audit informó 0 avisos para el lock inicial. Búsqueda de patrones habituales de claves sin coincidencias, sin garantía de ausencia. Sin suite propia. En Chromium Linux sin interfaz, producción local, 1280×720, ventana de 2,5 s tras 1,6 s de espera, el navegador ejecutó 36,7 callbacks rAF/s en menú y 60,4 en práctica en reposo. Dist ocupaba 11 MiB. No caracteriza GPU física ni tiros. Sonidos Web Audio, cuatro niveles gráficos, paso fijo, práctica, duelo IA, dos jugadores y reto existentes. Conectividad competitiva inexistente. Seguimiento en PROGRESS.md.
