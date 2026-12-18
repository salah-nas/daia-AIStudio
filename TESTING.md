# Comprobaciones reproducibles

Usar Node.js 24 y npm con el lock versionado. Los tests del motor se ejecutan sin navegador con node:test. Playwright prueba el resultado de Vite en un servidor temporal de bucle local, puerto 4175. La opción de Vite que evita el bloqueo de proyecto permite mantener otro preview en un puerto distinto. No se reutiliza un servidor preexistente para las pruebas.

```bash
npm ci
npm audit
npm run lint
npm test
npm run build
npx playwright install chromium firefox webkit
npm run test:e2e
PW_BROWSER=firefox npm run test:e2e
PW_BROWSER=webkit npm run test:e2e
npm run measure
```

En PowerShell, establecer por ejemplo `$env:PW_BROWSER="firefox"` antes de `npm run test:e2e`. Para volver al motor predeterminado usar `Remove-Item Env:PW_BROWSER`. En Linux un equipo de pruebas puede requerir bibliotecas adicionales de Playwright. CHROMIUM_PATH selecciona un Chromium local, que por defecto se busca también en /usr/bin/chromium. PW_EXECUTABLE permite indicar la ruta de un Firefox o WebKit compatible con Playwright. La medición usa Chromium y el puerto 4176. La [plantilla de integración](docs/blue-fire-ci.yml.example) describe estos pasos para GitHub Actions y solo la rama de trabajo. No está activada ni se han ejecutado trabajos de pago.

## Resultados de esta iteración

Se comprobó la instalación limpia en un directorio temporal con el lock del proyecto. Node 24.22.3, npm 11.19.1, Vite 8.4.4 y Playwright 1.66.0. ESLint analiza JavaScript y tsc comprueba la configuración TypeScript. No se ha convertido todo el motor a TypeScript. npm audit comunicó cero vulnerabilidades conocidas. Se ejecutaron 39 pruebas automáticas de Node, todas correctas.

|Conjunto|Qué comprueba|
|---|---|
|world|Momento, pérdida de energía, choque oblicuo, saque máximo, contactos múltiples, parada, efecto, caída, solape y guía. Repite el tiro a pasos agrupados para 30, 60 y 144 Hz|
|rules|Grupo, saque válido o inválido, decisiones, falta, blanca en mano, tiempo, última bola, tronera y derrota por 8 prematura|
|ai y duels|Cuatro dificultades, declaración y búsqueda a banda. Partidas completas con semilla fija desde el triángulo hasta el resultado|
|storage, cup y catalog|Migración, perfil, regalo, copas, artículos válidos, saldo, compra única y taller|
|turn|Un único tiro aislado, identidad, caducidad, número, límites, declaración y rechazo de reenvío|

Los cuatro duelos usan una estrategia automatizada para J1 y el motor de IA normal para J2. En cada uno se resolvió la 8 declarada. Hubo 15 tiros en Fácil, 20 en Medio, 23 en Difícil y 15 en Experto. La IA jugó 3, 6, 12 y 8 tiros respectivamente. Las semillas permiten reproducir fallos. Cuatro resultados no bastan para estimar la dificultad estadística.

## Navegador

Las 11 pruebas de tests/e2e/play.spec.js se ejecutaron sobre la compilación, en Linux sin interfaz gráfica. Se registran excepciones, consola de error, respuestas HTTP fallidas y solicitudes fallidas. El informe de un fallo incluye una captura. Se probaron compra y cancelación, saldo, miniaturas, inspección de tacos, inventario, taller, recarga, modos, pausa con tienda, ajustes, giro táctil, academia, torneo, regalo, cofre, guardado ilegible y recarga offline. En el reto se completó el recorrido hasta resultados e historial mediante cuatro faltas reales. Se comprobó el arranque y reinicio del torneo en navegador y la secuencia completa de rondas con pruebas de lógica.

Resoluciones verificadas con el lienzo y controles dentro de pantalla en 2560×1440, 1920×1080, 1366×768, 1280×720, 844×390 y 390×844. En la prueba táctil Firefox usa puntero táctil y viewport estrecho porque su motor no admite isMobile. WebKit en Linux empleó las bibliotecas de ejecución en el espacio temporal de pruebas. Los resultados por motor y las capturas están en [PROGRESS.md](PROGRESS.md). No equivale a certificar Safari de iOS, Android ni hardware físico.

## Rendimiento

Producción local en Chromium Linux sin interfaz. Se dejó estabilizar cada vista 1,6 segundos y se contaron callbacks requestAnimationFrame durante 2,5 segundos. Las muestras finales se repitieron sin otras suites activas.

|Vista|Base 4605cef|Final 1|Final 2|
|---|---:|---:|---:|
|Menú 1280×720|36,7|60,0|60,3|
|Práctica 1280×720|60,4|59,5|60,0|
|Práctica 844×390|60,3|59,6|60,3|
|Práctica 390×844|60,3|60,2|60,2|

Antes de optimizar la composición hubo una lectura intermedia de 48,6 en práctica de escritorio. Las lecturas varían con la carga. No miden imágenes enviadas a una pantalla real, latencia de entrada ni mínimos durante un saque. El directorio dist pasó de aproximadamente 11 MiB a 1,4 MiB de espacio ocupado, incluidos iconos instalables. Las capturas y el histórico quedan fuera del build.

## Pendiente antes de un lanzamiento

Probar en dispositivos físicos, lector de pantalla, pantalla pequeña con zoom, perfilado de memoria y tiempo por fotograma durante saques, torneo ganado de principio a fin en navegador, actualización entre dos versiones instaladas y restauración en alojamiento HTTPS. Revisar concurrencia de dos pestañas y accesibilidad de todos los controles de precisión.

En otra ejecución de verificación del nuevo script npm run measure, servido por la vista previa de Vite, se midieron 53,47 en menú, 54,30 en práctica de escritorio, 60,21 en horizontal y 59,67 en vertical. Las dos columnas finales de la tabla proceden del servidor HTTP estático usado también para la referencia. Los resultados no garantizan una tasa estable de 60 FPS.

## Comprobaciones de continuidad

El recorrido adicional de Chromium abre dos pestañas del mismo origen, compra Glacier en la primera, cierra esa pestaña y cambia la dificultad en la segunda. Comprueba el taco equipado y las 320 monedas restantes. Otro caso prepara el efecto del saque mediante teclado.

Con `node scripts/check-cup.mjs` se ejecutan las tres rondas en Chromium local desde la posición previa a la bola 8. El escenario prepara las dos bolas y usa la física y los controles del juego para resolver el tiro. Verifica los tres resultados y el trofeo después de recargar. Los duelos de motor siguen cubriendo partidas desde el saque inicial.
