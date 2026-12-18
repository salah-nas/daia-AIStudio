# Rack & Roll · informe de desarrollo Blue Fire

Trabajo sobre la rama `feature/blue-fire-tables`, a partir de `4605cef`. No se ha modificado main, fusionado ramas ni publicado una versión. El juego es local. La última entrega funcional es la fase 8 con guía y copa, seguida de la validación de rendimiento de la fase 9. Está en curso la fase 10 de preparación para publicación. La fase 11 solo tiene diseño y un experimento de un turno sin conexión.

## Resultado visible

|Referencia de partida|Blue Fire|
|---|---|
|![Menú anterior](docs/evidence/beforemenu.jpg)|![Nuevo salón](docs/evidence/salon.jpg)|
|![Mesa inicial](docs/evidence/beforegame.jpg)|![Práctica y tiro preparado](docs/evidence/aim.jpg)|
|![Antes en horizontal](docs/evidence/before844.jpg)|![Apuntado horizontal](docs/evidence/aim844.jpg)|

Capturas reales de Chromium en Linux. La base está en colocación de la blanca y el resultado en apuntado. El cambio de tamaño se comprueba por los márgenes de los controles y las seis troneras. En vertical, [antes](docs/evidence/before390.jpg) y [después](docs/evidence/aim390.jpg), se recomienda girar para apuntar con más espacio.

|Colección|Personalización|
|---|---|
|![Marcos y paños](docs/evidence/mesas.jpg)|![Vista previa antes de compra](docs/evidence/preview.jpg)|
|![Tacos del club](docs/evidence/tacos.jpg)|![Dragon Inferno](docs/evidence/dragon.jpg)|

También se capturaron el [salón móvil](docs/evidence/salon390.jpg) y la [tienda móvil](docs/evidence/mesas390.jpg). El resto de la colección se descubre desplazando el panel.

## Estado por fase y archivos principales

|Fase|Estado y evidencia|Archivos|
|---|---|---|
|0 · Diagnóstico|Completado. Base de errores, capturas, compilación y rendimiento|AGENTS.md, AUDIT.md, ROADMAP.md|
|1 · Foundation|Correcciones aplicadas. Datos sin validar, saldos de muestra y botones ficticios sustituidos por perfil, hitos e historial locales|src/storage/profile.js, src/ui/screens.js|
|2 · Arquitectura|Motor extraído del HTML. La separación del árbitro y la IA puede continuar|index.html, src/boot.js, src/config.js, src/game, src/input, src/audio, src/physics, src/rendering, src/ui, src/styles|
|3 · Blue Fire|Implementada y revisada en pantallas grandes y estrechas|src/blue-fire.css, src/assets/club, public/blue-eight.svg, public/fonts|
|4 · Gráficos|Cámara fija, iluminación, paños, bandas con motivos, sombras, tacos en caché, polvo y partículas|src/rendering/table.js, materials.js, cues.js, effects.js, quality.js|
|5 · Física y reglas|Casos críticos probados. Integrador existente con correcciones en contactos, caídas, guía, última bola, saque y declaración de la 8|src/physics/world.js, src/game/match.js, PHYSICS.md, tests/world.test.js, tests/rules.test.js|
|6 · IA|Cuatro dificultades y simulación acotada para Experto. Falta calibrar con más partidas|src/ai/opponent.js, tests/ai.test.js, tests/duels.test.js|
|7 · Colección|16 mesas, 9 tacos, inventario, taller, confirmación y persistencia. Seis mesas y dos tacos incluidos para perfiles nuevos|src/catalog.js, src/config.js, src/ui/shop.js, tests/catalog.test.js, tests/storage.test.js|
|8 · Arena|Práctica guiada opcional, torneo IA de tres rondas, reto de precisión, dos jugadores y recompensas. Carrera y contrarreloj pendientes|src/game/cup.js, src/ui/academy.js, src/ui/dialogs.js, tests/cup.test.js|
|9 · Rendimiento|Medido en Linux. Menú, composición, miniaturas y pausa optimizados. Falta hardware físico|scripts/measure.mjs, playwright.config.js, tests/e2e/play.spec.js|
|10 · Lanzamiento|Build reproducible, manifiesto, iconos y recarga offline probada. Alojamiento y CI remotos sin activar|vite.config.ts, package.json, package-lock.json, scripts/offline.mjs, scripts/worker.js, public/manifest.webmanifest, netlify.toml, docs/blue-fire-ci.yml.example|
|11 · Online|Solo ensayo técnico desconectado. Sin servidores ni sesiones|experiments/turn.js, tests/turn.test.js, ONLINE_PLAN.md|

Se conservan los originales gráficos heredados y el código de fondo retirado bajo backups. Las dependencias de interfaz y servidor que no utilizaba la aplicación se retiraron. El cambio completo se consulta con `git diff --stat 4605cef HEAD`.

## Pruebas y correcciones

- Instalación limpia, compilación, análisis estático y 39 pruebas de Node correctos. npm audit comunicó cero vulnerabilidades conocidas. La búsqueda de patrones comunes no encontró claves en los archivos revisados.
- Playwright pasó 11 de 11 pruebas en Chromium 156, 11 de 11 en Firefox 162 y 11 de 11 en WebKit 27.2 en Linux. Los recorridos vigilaban excepciones, consola y solicitudes fallidas. Se comprobó el HTML servido por HTTP contra el índice generado y se verificó la carga de las imágenes y las tres fuentes.
- Se corrigió el panel de tienda bloqueado por la pausa, se esperó al ajuste real de la mesa al girar y se redujo el coste de las tarjetas que hacían expirar dos pruebas en WebKit. En la IA se ajustó el escape a una banda para tener en cuenta la pérdida de velocidad.
- Un reto terminó en el navegador con cuatro faltas. Cuatro duelos completos de motor, uno por nivel, llegaron a una 8 legal con 73 tiros en total. Se probó la lógica de victoria de la copa por separado. Falta un recorrido de tres victorias desde el navegador.
- El build pasó de 11 a 1,4 MiB aproximadamente. El menú subió de 36,7 a unas 60 llamadas de animación por segundo en las dos muestras comparables. En otra medición con Vite se observaron 53,5. [Resultados, método y límites](TESTING.md).

## Decisiones y riesgos

Se mantiene Canvas 2D con profundidad simulada y geometría cenital idéntica en la colección. Se mantuvo la curva de potencia y el modelo de física de salón. La cámara no se mueve durante un golpe. El juego no reproduce todo el reglamento de torneo y no está calibrado contra una mesa de laboratorio. Ver [modelo físico](PHYSICS.md).

Los precios son decisiones de diseño en monedas locales. Las cifras antiguas de victorias incluían resultados iniciales ficticios y se guardan por separado. No se traslada el valor inicial 5 del récord a las estadísticas nuevas. El saldo y los objetos válidos se migran. Se conserva el progreso por navegador y origen. La nueva protección entre pestañas requiere Web Locks. En entornos que carecen de esta API conviene usar una sola pestaña.

La compatibilidad en dispositivos físicos, revisión de derechos, accesibilidad completa y pruebas de actualización en HTTPS siguen abiertas. La caché offline del build se desactiva en la URL de vista previa autenticada. No hay publicación automática ni servicios contratados.

## Continuar desde aquí

1. Seguir las [instrucciones de instalación y controles](README.md) y confirmar la rama. Para probar rápido, entrar en **Academia → Aprender**, hacer el saque y abrir **Pausa → Mesa y tacos**.
2. Como siguiente validación, repetir el recorrido en un iPhone con Safari y un Android de gama media. Medir carga, fotogramas durante el saque, giro, controles, pausa, inventario y memoria durante varias partidas. Registrar versión, dispositivo y resultado.
3. Completar la prueba de torneo en navegador, migración entre dos builds y validación de las cabeceras sobre un alojamiento autorizado. Revisar la [hoja de ruta](ROADMAP.md) y los [requisitos de publicación](DEPLOYMENT.md) antes de cualquier lanzamiento.

## Continuación sobre 8db79a2

Se reprodujo una pérdida de compras al cambiar la dificultad desde otra pestaña. La segunda pestaña espera el cierre de la primera mediante Web Locks y carga el último perfil antes de iniciar el juego. La prueba de regresión compra Glacier, transfiere el perfil, cambia la dificultad y verifica que quedan 320 monedas. [Captura móvil](docs/evidence/session-mobile.jpg).

Las flechas también colocan la blanca durante la bola en mano. Mayús permite desplazamientos finos. W/A/S/D ajustan el punto de contacto y 0 lo centra con la mesa enfocada. Se probó además una actualización de la copia offline entre dos compilaciones en Chromium local. La versión anterior terminó de usarse, la caché antigua se retiró y la nueva inició práctica sin conexión con la dificultad guardada.

El recorrido de copa desde las tres posiciones finales verificó una copa, tres victorias y tres entradas de historial al recargar. Los duelos de motor cubren el trayecto desde el saque.
