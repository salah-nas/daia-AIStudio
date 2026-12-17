# Arquitectura de Rack & Roll

El cliente se compila con Vite y funciona sin servidor de aplicación. El HTML contiene las vistas y los paneles. Los módulos JavaScript mantienen el estado, la simulación y el dibujo. La configuración de Vite está escrita en TypeScript. El directorio backups no forma parte del grafo de importaciones.

|Módulo|Responsabilidad y límites|
|---|---|
|src/boot.js|Conecta eventos, tiempo, visibilidad, ajuste del lienzo y registro del servicio offline|
|src/config.js y src/catalog.js|Constantes del juego, acabados, tacos, precios y operación de equipar sin alterar reglas ni fuerzas|
|src/physics/world.js|Geometría, bolas, impulso, avance por subpasos y trazado de guía. Recibe efectos opcionales|
|src/game/match.js|Triángulo, turnos, decisiones de saque, faltas, grupo, declaración de la 8 y resultado|
|src/game/cup.js|Secuencia local de niveles y resultado por ronda|
|src/ai/opponent.js|Selección del objetivo, visibilidad, salida a banda, posición y simulaciones exploratorias|
|src/input/controls.js|Coordenadas puntero → mesa, captura, cancelación, efecto, potencia, giro y atajos|
|src/rendering/|Mesa, materiales, tacos, bandeja, calidad, partículas y confeti en Canvas 2D|
|src/ui/|Pantallas, historial, guía, paneles con foco y tienda|
|src/audio/sound.js|Síntesis Web Audio y ganancia separada de efectos y ambiente|
|src/storage/profile.js|Esquema 2, validación, migración, historial, XP y recompensas|
|scripts/|Generador de la caché estática y plantilla del service worker|

## Ciclo de una partida

El menú inicia el modo y reinicia cualquier plan anterior de la IA. El estado pasa por BALL_IN_HAND, AIM, SHOOTING y SIMULATING. Al detenerse todas las bolas, incluidas las que caen, se evalúan los sucesos del tiro y la elegibilidad para la 8 que se guardó al golpear. CHOICE espera una decisión. AI_THINKING calcula el siguiente tiro. GAME_OVER muestra el resultado y acredita una sola vez. La práctica y el reto tienen su propia evaluación. La copa reutiliza duelos completos.

El bucle de dibujo usa requestAnimationFrame y la simulación consume pasos fijos de 1/60 s. La calidad afecta a la presentación. El perfil Experto reparte entre ticks hasta tres simulaciones de máximo 480 pasos cada una sobre copias de las bolas. Al ocultar la pestaña se cancela el gesto activo y se pausa el juego. Hay referencias mutuas entre IA y partida. Extraer un contexto explícito es aconsejable antes de separar el motor para un servidor.

## Datos

Se conserva la clave `salon_ocho_save_v1`. El campo version diferencia el esquema. Las listas de artículos, dificultad, ciudad y estado de cofre se cruzan con catálogos conocidos. Se comprueban enteros, límites y pertenencia antes de equipar. El historial conserva hasta 20 resultados. Las victorias antiguas se guardan en legacyWins porque incluían 15 de muestra. El valor antiguo de récord 5 se trata como muestra. Las compras válidas, saldo y nivel migran. Una combinación personalizada se guarda sin desbloquear las decoraciones de una mesa comercial.

Un JSON ilegible o una versión más reciente desactivan la escritura. Un fallo de cuota deja el progreso en memoria. Los datos no están cifrados ni sincronizados entre dispositivos. En HTTPS y localhost, Web Locks permite jugar en una sola pestaña por origen y perfil. Las siguientes esperan y cargan los datos al tomar el turno. El reloj local sirve a la recompensa diaria y a los cofres. No es una autoridad para competiciones. Evitar sesiones concurrentes de compra sobre el mismo origen.

## Extensión

Para añadir una mesa, mantener la geometría común, declarar el artículo y motivo, verificar la vista previa y ejecutar las pruebas de catálogo y resolución. Para cambiar el tiro, empezar con una prueba de Physics.step sin efectos, validar el estado de turno y después revisar guías, IA y controles. No conectar el historial local a un marcador competitivo.
