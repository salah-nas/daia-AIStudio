# Modelo y límites

El tiempo avanza en ticks de 1/60 s. El acumulador limita a 100 ms el tiempo recuperable por fotograma. Longitudes internas sobre un paño de 1000 × 500, radio 13,5. Velocidad en unidades por tick. No hay conversión certificada a metros ni datos de calibración de una mesa física.

- Golpe de potencia p entre 0,05 y 1 con velocidad 1,5 + 34,5 p^1,45. Deslizamiento inicial durante redondeo(28 p) ticks. Pérdida escalar por tick de 0,12 al deslizar y 0,07 al rodar, saturada en cero. Parada a 0,035.
- Subpasos = techo de velocidad máxima / (0,12 R), entre 10 y 35. A 36 son 23. Integración por subpaso, tres pasadas de contactos de bolas, luego segmentos de banda. No es detección continua exacta. La rotación visual usa distancia/R y ejes ortonormalizados.
- Masas unitarias, normal n de A hacia B, u=(vB−vA)·n. Si u<0, impulso j=−(1+0,95)u/2, A recibe −jn y B +jn. Se conserva momento del par aislado sin fricción ni efecto y se disipa energía normal. Corrección posicional de 0,502 del solape por bola. Centros coincidentes usan +X.
- Banda con restitución máxima 0,78, reducida 0,0025 por unidad de rapidez normal hasta 0,76. Captura a radio de tronera menos 1,5. La guía usa las mismas aberturas, segmentos ampliados por R y centros a 2R. La flecha de rebote es orientativa, sin potencia ni efecto lateral.
- Retroceso y corrido introducen tras el primer contacto un impulso diferido proporcional a −0,60 × efecto vertical × velocidad inicial × alineación. El lateral se atenúa a 0,985 por tick y a 0,48 tras banda, con acoplamiento tangencial de factor 0,40. Aproximaciones arcade, sin modelo completo de torque ni garantía de balance energético con efecto.
- Las pruebas repiten el mismo estado inicial. La distribución aleatoria del triángulo y las decisiones de IA no forman parte del determinismo del integrador.

## Variante de salón

Contraste con [Rules of Play de la WPA, sección 4](https://wpapool.com/rules/) (documento con fecha efectiva 21-10-2026). El saque requiere bola o cuatro objetivas distintas en banda. Una 8 limpia permite reponer y seguir o repetir. Con falta decide el rival y la blanca queda tras la línea al reponer. La elegibilidad para la 8 se fija al golpear. Sin declaración, con falta o en tronera distinta se pierde.

Diferencias deliberadas: inicia J1, 30 s, solo se declara la 8, sin declaración de defensivo, grupo por primera bola legal, dos opciones en saque ilegal, blanca automáticamente en mano tras la línea en falta de saque normal, reposición local de objetivas fuera de mesa. Sin arbitraje de pies, salto, doble contacto de taco o mesa estancada. Práctica libre sin reloj. Reto de seis bolas en ocho tiros con penalización extra por falta y reposición de objetivos embolsados en falta.
