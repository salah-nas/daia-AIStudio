# Sistema visual Blue Fire

El salón presenta la mesa a la altura de los ojos, con luz cálida suspendida y una corona de fuego azul. La partida cambia a proyección cenital fija. El marco y la luz ambiental rodean la acción. El paño queda limpio de textos promocionales, llamas y paneles superpuestos.

|Función|Recurso|Uso|
|---|---|---|
|Fondo|#040d1d|Salón, tarjetas, pantallas de espera|
|Hielo|#85e7ff|Selección y navegación|
|Oro|#ffdb82|Inicio principal y premios|
|Contorno|#2e6590|Separación del fondo|
|Playball|Marca y titulares de exhibición|No emplear para cifras|
|Barlow Condensed|Acciones y modos|Texto corto en alto contraste|
|Plus Jakarta Sans|Instrucciones y datos|Cifras tabulares donde cambia el saldo o el reloj|

La base vive en src/styles/base.css. Las reglas específicas de edición están en src/blue-fire.css. El salón usa dos columnas en escritorio y distribución desplazable en teléfonos. El HUD sitúa turno, grupo y reloj fuera del lienzo. La barra de potencia permanece vertical y el área de controles se redistribuye al girar. El tablero lógico completo, incluida la bandeja, ocupa 1240 × 620. El área de juego mide 1000 × 500 y nunca se estira para rellenar un teléfono vertical.

Las 16 mesas combinan 8 paños, materiales de marco, contornos de tronera, reflejos y motivos de banda propios. Los 9 tacos usan ilustraciones originales en Canvas y un sprite en caché por diseño. Las miniaturas usan el mismo dibujo con menos detalle. El taller aplica combinaciones sin la decoración de colección. Las etiquetas de precio, propiedad y selección complementan el color.

|Calidad|Límite de píxeles por píxel CSS|Partículas máximas|Detalles|
|---|---|---|---|
|Baja|1|0|Sin oclusión, sombra de bola ni ambiente de sala|
|Media|1,5|55|Sombras, oclusión y tiza|
|Alta|2|110|Estelas, polvo y contraste de posprocesado|
|Ultra|2,5|180|Reflejos adicionales entre bolas|

Se respeta la preferencia del sistema para reducir movimiento. Se suprimen estelas, partículas, polvo, confeti y transiciones decorativas intensas. Se conservan los movimientos necesarios para jugar. Los paneles usan foco visible y el panel superior bloquea el fondo.

## Procedencia

El logotipo blue-eight.svg y el arte de sala salon.webp son propios de esta edición. La sala es una ilustración generada para este proyecto. Las cinco portadas de modos son conversiones WebP del arte que ya contenía el repositorio. Los originales se conservan en backups/art. Los tres archivos de fuente latina se empaquetaron desde Fontsource y conservan sus licencias SIL OFL en public/fonts. El sonido se sintetiza localmente. Antes de publicar hay que confirmar titularidad de los recursos heredados y disponibilidad comercial del nombre.
