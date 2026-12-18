# Preparación de publicación

**Estado privado de desarrollo.** No se ha desplegado el videojuego ni asociado un dominio. La vista previa de trabajo sirve la compilación local.

## Elección de alojamiento

|Alternativa|Encaje|Consideración|
|---|---|---|
|Netlify|Recomendada para dist estático|netlify.toml reúne compilación, cabeceras, permisos y caché. Desactivar transformaciones que alteren el contenido firmado por hash|
|Vercel|Compatible con Vite|Replicar la política de cabeceras y conservar la estructura de archivos|
|GitHub Pages|Sencillo para una subruta|La base relativa permite el subdirectorio. Hay menor control de cabeceras. Revisar alcance y ruta del service worker|
|Servidor HTTPS propio|Control completo de MIME, versión y registros|Gestionar certificados, correcciones del servidor y recuperación|

## Validación antes de publicar

1. Revisar origen y rama con `git branch --show-current`. La única rama de trabajo es `feature/blue-fire-tables`. Usar Node 24, `npm ci`, `npm audit`, `npm run lint`, `npm test`, `npm run build` y la [matriz de navegador](TESTING.md). No hacen falta claves o variables en producción. DISABLE_HMR es opcional en desarrollo.
2. Servir únicamente `dist/`. Nunca incluir el repositorio, archivos de entorno, experimentos o backups. Probar con `npm run preview`. No usar el servidor de Vite en producción.
3. Tras autorización explícita, seleccionar la revisión aprobada, comprobar el coste y configurar el sitio estático con Node 24, compilación `npm run build` y salida `dist`. Mantener desactivado el despliegue automático si no se ha acordado. Comprobar HTTPS, redirección HTTP, cabeceras y tipos MIME de módulos, manifiesto, fuentes, iconos y worker. Sustituir la ruta relativa de og:image por una URL pública absoluta al conocer el dominio definitivo.
4. Verificar de nuevo el flujo completo sobre un dominio de pruebas aprobado. Validar caché fría y caliente, nueva versión con pestañas anteriores abiertas, instalación, uso sin red, restauración, consola y solicitudes de red. Mantener disponible la compilación anterior para revertir como unidad junto con su sw.js.
5. Confirmar derechos sobre ilustraciones, tipografías, marcas y sonidos. Revisar política de privacidad y almacenamiento local, edades, requisitos de accesibilidad y condiciones del proveedor según jurisdicción. El juego no envía analítica, credenciales ni datos del perfil. El alojamiento puede registrar IP y solicitudes, lo que requiere política propia.

## Caché y seguridad

Vite genera rutas relativas y nombres con hash para los recursos de assets. Se recomienda un año e immutable solo para estas rutas. El HTML y sw.js deben revalidarse. La política en netlify.toml limita scripts, fuentes, imágenes, conexiones y workers al propio origen, bloquea enmarcado, objetos, cámara, micrófono y ubicación. Permite estilos inline heredados. Una futura mejora es trasladarlos a hojas de estilo. El servidor de pruebas local no aplica las cabeceras de Netlify.

El manifiesto y los iconos de 192 y 512 px acompañan al build. Al instalar, sw.js solicita exclusivamente los recursos de esa versión con integridad SHA-256, sin credenciales ni redirecciones. En HTTPS o localhost, tras completarse la instalación, se puede recargar la raíz o index.html sin red. Las URL con parámetros no se interceptan. Los archivos de caché y el perfil son independientes. El navegador puede expulsar la caché. Las actualizaciones esperan a que se cierren las pestañas de la versión anterior. El código de desarrollo y la URL autenticada de vista previa de Codex no registran el worker. No asumir que todos los dispositivos ofrecen instalación.

Los datos del navegador no son garantía de identidad o integridad competitiva. Antes de habilitar cuentas, revisar [ONLINE_PLAN.md](ONLINE_PLAN.md). No se ha comprobado el funcionamiento en el alojamiento final.
