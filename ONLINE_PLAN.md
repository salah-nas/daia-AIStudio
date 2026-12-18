# Competición futura

Actualmente el navegador ejecuta todos los modos. No hay cuentas, tráfico de partidas, emparejamiento, amigos conectados ni clasificación remota. Publicar los archivos estáticos permite acceder al juego local desde Internet. Hace falta un servicio independiente para competir entre dispositivos.

## Experimento verificable sin red

`experiments/turn.js` recibe del entorno de confianza una instantánea en reposo, el actor autorizado, el número de turno, su vencimiento y la obligación de cantar la 8. Solo acepta una intención con turno, ángulo, fuerza, dos componentes de efecto y tronera. Usa la física compartida sobre una copia y devuelve las bolas y los sucesos cuando paran. No otorga saldo ni decide ganadores. Una vez aceptada la acción, la misma instancia rechaza reenvíos. Las pruebas se ejecutan con `node --test tests/turn.test.js`. El cliente de producción no importa el experimento.

Este ensayo es de un único tiro, en memoria y síncrono. No contiene autenticación, transporte, una base de datos, gestión de salas ni el árbitro completo de una partida. La identidad y el reloj son entradas de confianza del ensayo. No se debe exponer directamente a Internet.

## Diseño propuesto

1. Extraer de match.js una máquina de estados pura sin audio, almacenamiento, DOM ni dependencias de IA. Fijar versión del motor, semilla de triángulo, reglamento y pruebas de repetición por versión.
2. Un servicio Node.js y TypeScript recibe conexiones WSS sobre TLS. Validar origen, sesión de corta duración, pertenencia a la sala y límites de tamaño y frecuencia. Proteger las rutas HTTP de cambios entre sitios. Guardar credenciales solo en el servidor, con rotación y revocación.
3. Empezar por salas privadas con código aleatorio con caducidad e intentos limitados. Vincular cada asiento a una identidad. Añadir cola pública por región y habilidad tras validar capacidad y abuso.
4. Un responsable único por sala valida turno, reloj, fase, posición de blanca, grupo, declaración y potencia. Ejecuta simulaciones acotadas fuera del bucle de red. Decide faltas y ganadores. Nunca aceptar desde el cliente posiciones finales, premios, saldo o puntos.
5. Combinar el envío de intenciones con instantáneas numeradas. Enviar solo tiros es ligero pero puede acumular diferencias entre motores. Enviar todos los fotogramas aumenta consumo y dependencia de latencia. La versión híbrida confirma el tiro, permite reproducción local y corrige con la instantánea del servidor al detenerse. La predicción de la guía no interviene en la decisión.
6. Reanudar con un token rotatorio, última secuencia confirmada y estado completo si faltan eventos. El reloj oficial sigue en el servidor. Definir plazo de gracia y política de abandono, registrar los motivos y probar cortes durante tiro y reconexiones duplicadas.
7. Guardar en PostgreSQL perfiles, partidos, eventos, revisiones y movimientos económicos. Una transacción con clave única por partida y beneficiario evita abonos duplicados. Construir historial y clasificación a partir de resultados validados. Mantener el progreso local separado. Considerar Redis solo si la asignación de salas requiere coordinación entre procesos.
8. Antes de una beta privada, probar carga, pérdida, desorden y repetición de mensajes, disparos inválidos y caída del proceso. Medir latencia por región, cola de simulación, divergencias y coste. Preparar copias recuperables, borrado de cuenta, moderación, registro mínimo y supervisión.

Para operar harán falta alojamiento del servicio, dominio TLS, base de datos, autenticación, presupuesto aprobado y revisión de privacidad y protección de menores. Este trabajo no contrata servicios ni habilita una beta.
