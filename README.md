# 🎱 Salón Ocho 8 Ball

Juego de billar americano (8 Ball) para navegador, pensado para ordenador y jugado con ratón y teclado. Está inspirado en la jugabilidad de los juegos móviles de billar online, con nombre, logotipo y estética propios.

El proyecto se ha creado **sin escribir el código a mano**: los prompts se diseñaron con ayuda de Claude y el código lo generó **Google AI Studio** con el modelo **Gemini 4 Hydrogen**.

---

## ✨ Características

- Reglas de 8 Ball (lisas, rayadas, bola 8, bola en mano, faltas).
- Física propia: colisiones bola-bola y bola-banda, fricción, efecto (spin) y sub-stepping para que las bolas no atraviesen nada a máxima potencia.
- Modos: contra la IA (3 dificultades), 2 jugadores locales y práctica.
- Gráficos con Canvas 2D: mesa realista, bolas con sombreado, taco detallado, partículas y efectos.
- Sonidos generados con Web Audio API.
- Menú principal inspirado en juegos móviles de billar, con estética clásica.
- Progresión básica (monedas, XP, personalización) guardada en `localStorage`.

---

## 🛠️ Cómo se hizo (proceso)

El desarrollo se hizo en **iteraciones**: cada fase empezó con un prompt redactado con Claude, que se pegó después en Google AI Studio (modelo **Gemini 4 Hydrogen**) para que generara o modificara el código. Al terminar, el proyecto se subió a GitHub desde **Export → Push to GitHub** de AI Studio.

### Flujo de trabajo

```
Idea → Prompt (con Claude) → Google AI Studio (Gemini 4 Hydrogen) → Probar el juego
   ↑                                                                      │
   └────────────── Detectar fallos y pedir un nuevo prompt ───────────────┘
```

### Fases

| Fase | Objetivo | Resultado |
|------|----------|-----------|
| 1. Prompt base | Crear el juego completo: reglas 8 Ball, física, controles, IA, sonido y modos | Primera versión jugable |
| 2. Mejora gráfica | Mesa más realista, bolas con sombreado, taco, efectos, iluminación y UI pulida | Aspecto visual mucho más rico |
| 3. Correcciones | Arreglar rebotes débiles a máxima potencia, reglas profesionales (WPA/BCA), bandeja lateral de bolas embolsadas y menú nuevo | Física y reglas más fieles |
| 4. Ajuste fino | Restitución de banda a 0.85 y velocidad máxima +30 % | Rebotes más vivos |
| 5. Menú principal | Menú con la estructura de un juego móvil de billar, más llamativo y moderno pero clásico, sin aspecto de plantilla genérica | Menú final |

### Prompts utilizados

Los prompts siguieron siempre la misma estructura, que recomiendo para trabajar con cualquier IA:

1. **Rol**: "Actúa como un desarrollador senior de videojuegos…".
2. **Restricciones**: Canvas 2D, sin librerías ni imágenes externas para el juego.
3. **Secciones numeradas** con requisitos concretos (reglas, física, controles, gráficos, sonido…).
4. **Qué no tocar** al iterar: "no cambies la física ni las reglas, solo el apartado visual".
5. **Entrega**: código completo y una lista breve de cambios.

Consejos que funcionaron:

- Pedir **una cosa por iteración** evita que la IA rompa lo que ya funcionaba.
- Adjuntar **capturas de referencia** ayuda mucho a replicar una estructura visual.
- Pedir que los valores ajustables estén en un objeto `CONFIG` permite retocar la física sin volver a generar el código.
- Indicar explícitamente lo que **no** se quiere (neón morado, glassmorphism, estilo SaaS) evita el aspecto genérico de diseño de IA.

---

## 🎮 Controles

| Acción | Control |
|--------|---------|
| Apuntar | Mover el ratón alrededor de la bola blanca (o flechas izq/der para ajuste fino) |
| Potencia | Mantener clic izquierdo, arrastrar hacia atrás y soltar |
| Efecto (spin) | Clic en el círculo de efecto |
| Bola en mano | Arrastrar la blanca con el ratón |
| Pausa / Reiniciar / Silenciar | `P` / `R` / `M` |
| Menú | `Esc` |

---

## 🚀 Cómo probarlo en tu ordenador

**Requisitos:** [Node.js](https://nodejs.org/) (versión LTS) y [Git](https://git-scm.com/downloads).

1. Clona el repositorio:

   ```bash
   git clone https://github.com/salah-nas/daia-AIStudio.git
   cd daia-AIStudio
   ```

2. Instala las dependencias:

   ```bash
   npm install --legacy-peer-deps
   ```

   > La opción `--legacy-peer-deps` evita un conflicto de versiones entre `esbuild` y `vite` (error `ERESOLVE`). Si el repositorio ya incluye un archivo `.npmrc`, basta con `npm install`.

3. Si el proyecto usa variables de entorno, copia el archivo de ejemplo y rellénalo:

   ```bash
   cp .env.example .env.local
   ```

   Nunca subas tu `.env.local` ni tus claves de API a GitHub.

4. Arranca el servidor de desarrollo:

   ```bash
   npm run dev
   ```

5. Abre en el navegador la dirección que aparece en la terminal (normalmente `http://localhost:5173` o `http://localhost:3000`).

Para generar la versión de producción:

```bash
npm run build
npm run preview
```

### Problemas frecuentes

| Problema | Solución |
|----------|----------|
| `npm` no se reconoce como comando | Instala Node.js y reinicia la terminal |
| Error `ERESOLVE` al instalar | Usa `npm install --legacy-peer-deps` |
| Sigue fallando la instalación | Borra `node_modules` y `package-lock.json` y repite la instalación |
| Pantalla en blanco | Abre la consola del navegador (`F12`) y revisa el error |

---

## 📁 Estructura del proyecto

```
├── public/assets/aistudio   # Recursos estáticos
├── src/                     # Código fuente del juego
├── index.html               # Punto de entrada
├── metadata.json            # Metadatos del proyecto de AI Studio
├── package.json             # Dependencias y scripts
├── tsconfig.json            # Configuración de TypeScript
├── vite.config.ts           # Configuración de Vite
└── .env.example             # Plantilla de variables de entorno
```

---

## ⚙️ Ajuste de física

Los parámetros están en el objeto `CONFIG` dentro del código fuente (`src/`):

- **Restitución de banda**: rebote contra el cojín (valor actual: `0.85`).
- **Velocidad máxima**: fuerza máxima del golpe (+30 % sobre el valor original).
- **Sub-pasos de simulación**: aumentan si las bolas atraviesan bandas a mucha velocidad.
- **Fricción**: cuánto tardan en detenerse las bolas.

---

## 🧰 Tecnologías

- TypeScript + Vite
- Canvas 2D
- Web Audio API
- `localStorage`
- Generado con **Google AI Studio** (modelo **Gemini 4 Hydrogen**)
- Prompts diseñados con **Claude**

---

## 📌 Próximas mejoras

- Multijugador online con WebSockets.
- Versión 3D con Three.js.
- Más tacos, tapetes y modos de juego.

---

## 📄 Licencia

Proyecto personal con fines educativos. Puedes añadir aquí la licencia que prefieras (por ejemplo MIT).
