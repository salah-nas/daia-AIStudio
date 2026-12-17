# Plan de desarrollo

Mantener en cada hito la cámara cenital fija de 90°, mesa y troneras completas, rotación del taco en torno a la blanca, guías, barra lateral, efecto, teclado, ratón y tacto. Sin zoom ni movimiento de cámara. Seguridad y estabilidad preceden a estética y expansión.

|Fase / prioridad|Depende de|Criterio verificable|
|---|---|---|
|0 Diagnóstico P0|base|Auditoría, capturas y medición inicial|
|1 Foundation P0|0|Datos validados, sin conexión insegura ni acciones ficticias|
|2 Arquitectura P0|0|Separar simulación y presentación con pruebas ejecutables|
|3 Blue Fire P1|2|Sala original, menú legible y navegación móvil|
|4 Graphics P1|2|Materiales diferenciados, cámara fija y seis troneras visibles|
|5 Real Physics P0|2|Casos de contacto, efectos, apertura, última bola, 8, entradas y repetibilidad|
|6 Pro AI P1|5|Dificultades, alternativas defensivas y estrategia medible|
|7 Elite P1|1,4|Compra única, equipo, migración y persistencia de diseños|
|8 Pro Arena P2|5,6|Tutorial, registro de resultados, retos y torneo verificables|
|9 Rendimiento P1|3,4|Medir cargas, móvil horizontal, reducción de movimiento, navegadores reales|
|10 Global Release P1|1–9|Build estático reproducible, pruebas, licencias y revisión de seguridad|
|11 Online P3|10|Servidor aislado autoritativo con reconexión y pruebas de abuso antes de integrar|

## Estado tras la implementación

|Fase|Trabajo verificado|Siguiente criterio pendiente|
|---|---|---|
|0|Base 4605cef medida y documentada|Actualizar la referencia si cambia el motor|
|1|Perfil, recompensas, navegación y datos locales validados|Traspaso automático del perfil comprobado con Web Locks. Pendiente compatibilidad en HTTP sin Web Locks|
|2|Módulos ES y pruebas desacopladas de físicas|Aislar reglas del singleton UI y de los efectos|
|3|Salón, identidad, tipografías, adaptación móvil|Pruebas de accesibilidad con usuarios y dispositivos|
|4|16 marcos con motivos, tacos, bolas, luz y cachés|Medir picos en hardware móvil y ajustar calidad automática|
|5|Casos de contacto, caída, efecto, faltas y 8|Calibración real, casos extremos y variantes reglamentarias|
|6|Cuatro dificultades, tiros a banda y simulación en Experto|Medir tasas de acierto y mejorar estrategia defensiva|
|7|Equipo, taller, compras y persistencia|Compra conservada al cambiar de pestaña. Pendientes migraciones futuras|
|8|Guía, torneo local, reto, logros e historial|Final de las tres rondas verificado en navegador. Pendientes retos adicionales|
|9|Mediciones, seis resoluciones y tres motores de navegador|Dispositivos físicos, lector de pantalla y memoria en sesiones largas|
|10|Build estático, manifiesto, copia offline, configuración y documentación|Pruebas HTTPS en alojamiento aprobado y revisión de derechos. Sin publicar|
|11|Plan y experimento de una intención aislada|Backend, sesiones, sincronización y validación de una partida completa. Sin servicios activos|

Hitos orientativos sin publicar. 2.0 Foundation, 2.1 Blue Fire, 2.2 Real Physics, 2.3 Pro Arena, 2.4 Elite, 2.5 Global Release y 3.0 Online. La validación en teléfonos físicos y el cierre de la fase 10 preceden a cualquier salida pública. [Informe de trabajo](PROGRESS.md).
