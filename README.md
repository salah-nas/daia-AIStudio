# Rack & Roll · Blue Fire Edition

Billar de bola 8 para navegador. Juega contra la IA o a dos en un mismo dispositivo. La cámara está fija a 90° y muestra la mesa entera durante el tiro. Las monedas y los objetos solo existen en este juego local.

![Salón de Rack & Roll](docs/evidence/salon.jpg)

## Probar la rama

Utiliza Node.js 24 y npm. Desde una carpeta nueva puedes obtener solo la rama de trabajo y ejecutar Vite.

```bash
git clone --single-branch --branch feature/blue-fire-tables https://github.com/salah-nas/daia-AIStudio.git
cd daia-AIStudio
git branch --show-current
npm ci
npm run dev -- --host 127.0.0.1 --port 3000 --strictPort
```

Abre [localhost:3000](http://localhost:3000/). Si el puerto está ocupado, cambia el número a uno libre. No hacen falta cuentas ni claves de API. Para probar la versión estática usa `npm run build` y `npm run preview` en la URL que imprima Vite. Servir por HTTP o HTTPS es necesario para los módulos.

## Primera partida

- En **Academia → Aprender**, coloca la blanca, sigue la guía y prueba el efecto. Puedes omitirla o repetirla. **Mesa libre** permite practicar sin reloj.
- En **Duelo 1 vs 1**, selecciona Fácil, Medio, Difícil o Experto y pulsa **Jugar ahora**. **Con amigos** alterna los dos jugadores en la misma mesa.
- En **Duelo Maestro**, gana tres partidas consecutivas contra la IA. Reiniciar, perder, recargar o salir concluye el intento. Se conservan las recompensas de los duelos completados.
- En **Precisión**, emboca seis bolas en ocho tiros. Una falta cuesta un tiro adicional. El perfil guarda la mejor puntuación.
- En **Tienda**, previsualiza mesas y amplía tacos. Confirma la compra con monedas del juego o selecciona una pieza propia para equiparla. **Inventario** filtra lo adquirido. **Taller** combina paño y marco libres. También se puede cambiar el equipo en pausa.

![Partida de práctica con guía de contacto](docs/evidence/aim.jpg)

## Controles

|Acción|Entrada|
|---|---|
|Fijar blanca|Clic o toque en posición válida. Las flechas desplazan la blanca. Mayús permite desplazarla de unidad en unidad. Intro confirma la posición actual|
|Apuntar|Mover el cursor o tocar la mesa. Flechas izquierda y derecha para girar. Mayús izquierda para precisión|
|Potencia y tiro|Arrastrar el puntero hacia atrás y soltar o usar la barra lateral. Rueda o flechas arriba y abajo para cargar y Espacio para tirar|
|Cancelar carga con ratón|Botón derecho|
|Efecto|Tocar o arrastrar el punto de la blanca lateral. Con la mesa enfocada, W/A/S/D ajustan el efecto y 0 lo centra. Centrar restablece el golpe|
|Declarar la 8|Tocar una tronera o usar 1–6 antes de tirar|
|Pausa, reinicio, sonido, captura|P, R, M, F|
|Cerrar o volver|Esc cierra un panel, sale de captura o vuelve al salón|

La pantalla horizontal ofrece más superficie de juego en un móvil. En Ajustes puedes variar sensibilidad de giro, calidad, volumen general, ambiente y efectos. Las [reglas de salón](PHYSICS.md) difieren del reglamento completo de competición.

## Datos y desarrollo

El perfil usa el almacenamiento local de ese navegador y origen. Cambiar de puerto, equipo o dominio puede mostrar otro perfil. Borrar los datos del sitio elimina el progreso. Los tiros en curso no se reanudan tras recargar. Si el guardado falla se muestra un aviso y se puede seguir jugando en memoria.

- [Estado, capturas y límites](PROGRESS.md) · [Plan por fases](ROADMAP.md) · [Cambios](CHANGELOG.md)
- [Arquitectura](ARCHITECTURE.md) · [Diseño](DESIGN_SYSTEM.md) · [Diagnóstico](AUDIT.md)
- [Pruebas](TESTING.md) · [Preparación del alojamiento](DEPLOYMENT.md) · [Posible multijugador futuro](ONLINE_PLAN.md)

El proyecto original se generó en Google AI Studio con Gemini 4 Hydrogen a partir de instrucciones preparadas con Claude. Se conserva el [relato de las primeras iteraciones](docs/ORIGEN.md). Las cifras de aquel documento son históricas. Los parámetros vigentes viven en `src/config.js`.
