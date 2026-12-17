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
