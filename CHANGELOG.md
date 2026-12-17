# Registro de cambios

## Blue Fire · desarrollo sin publicar

Comparación con 4605cef en feature/blue-fire-tables.

- Se separaron el bucle, motor, IA, reglas, entrada, audio, presentación y perfiles en módulos. Se retiraron el adaptador remoto inactivo y las dependencias de interfaz generada que el juego no usaba.
- Se corrigieron el recorte de mesa en teléfonos, la captura del puntero, la finalización de las caídas, los contactos coincidentes, el turno de la última bola y las decisiones de saque. Se conserva la cámara cenital fija y se elimina su movimiento decorativo.
- El salón recibió arte, logotipo y tipografías locales. Se introdujeron bandejas de selección, miniaturas bajo demanda y previsualizaciones para 16 mesas y 9 tacos. La compra exige saldo y confirmación. El equipo no altera las físicas.
- Se sumaron Experto, escapes por banda, Duelo Maestro y Academia. Hay cuatro niveles de calidad y mezcla independiente de volumen, ambiente y efectos.
- El esquema local 2 valida datos y conserva el inventario previo. Las cifras de muestra se separan de los resultados nuevos. Se añadieron historial, rachas, copas e hitos y se eliminaron rivales, clasificaciones y temporizadores ficticios.
- Se prepararon pruebas de Node y navegador, recursos offline con hashes y configuración de alojamiento estático. Un experimento local comprueba un turno sin tráfico de red.
