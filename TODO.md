# RutinaPro — criterios de resultado

## 1. Aplicación interna, autenticación y privacidad
- Los clientes del gimnasio NO tienen acceso a la aplicación. Solo la usan el administrador y los entrenadores.
- No hay registro público ni cuentas/login de clientes; solo el administrador crea cuentas de entrenadores.
- Todas las páginas están protegidas. Cada entrenador ve únicamente sus propios clientes y rutinas.
- Login con email y contraseña. El administrador puede crear, desactivar, eliminar o restablecer el acceso a entrenadores.
- Guardar los mínimos datos personales del cliente (nombre o alias, objetivo, nivel, limitaciones). Incluir aviso de protección de datos (RGPD).
- No generar enlaces públicos ni compartir automáticamente. La app nunca envía nada directamente al cliente.

## 2. Fichas de clientes y trabajo del entrenador
- El entrenador puede gestionar fichas con nombre o alias; edad, sexo, altura y peso opcionales; objetivo (pérdida de grasa, hipertrofia, fuerza, resistencia, salud general, rehabilitación suave); nivel (principiante, intermedio, avanzado); 2–6 días disponibles/semana; duración de sesión (30, 45, 60 o 90 minutos); material (máquinas, mancuernas, barra, poleas, kettlebells, peso corporal, cardio); lesiones o limitaciones por zona y ejercicios a evitar; notas libres del entrenador.
- El flujo es Nuevo cliente → rellenar ficha → Generar → Ajustar → Exportar, rápido y usable en pocos clics entre sesiones, con objetivo inferior a 2 minutos.
- El entrenador puede duplicar la rutina de un cliente para otro. Conservar historial de rutinas por cliente con fecha y versión.

## 3. Generador, revisión y edición de rutinas
- Modo automático: con la ficha, generar rutina semanal completa con un clic.
- Modo semiautomático: entrenador elige tipo de split (full body, torso/pierna, push/pull/legs, etc.), grupos musculares prioritarios y volumen; la app propone rutina para revisión.
- Elegir split según días disponibles y nivel. Equilibrar grupos musculares y patrones de movimiento (empuje, tirón, bisagra de cadera, sentadilla, core).
- Series, repeticiones y descansos según objetivo (ej.: fuerza 3–5 reps y descanso largo; hipertrofia 8–12; resistencia 15+).
- Excluir ejercicios incompatibles con el material o las lesiones y los ejercicios a evitar. Las validaciones deben seguir vigentes al editar, sustituir y regenerar; nunca incluir ejercicios prohibidos por lesión.
- Incluir calentamiento y vuelta a la calma, así como progresión sugerida de cuatro semanas (aumento de carga o repeticiones).
- La IA puede redactar notas técnicas y variantes si está disponible; las reglas validan el resultado. La lógica de ejercicios no es aleatoria pura.
- Edición manual de cualquier ejercicio mediante alternativas del mismo grupo muscular; reordenar ejercicios; ajustar series, repeticiones, descanso y notas; botón «Regenerar solo este día» y botón «Regenerar toda la rutina».
- Plantillas propias del entrenador.

## 4. Biblioteca de ejercicios
- Base inicial de al menos 150 ejercicios; cada ejercicio contiene nombre, grupo muscular principal y secundarios, patrón de movimiento, material necesario, nivel, contraindicaciones por zona lesionada y breve descripción técnica.
- Administrador puede añadir, editar y desactivar ejercicios y opcionalmente adjuntar enlace a vídeo.

## 5. Exportación local al cliente, sin compartir desde la app
- Exportar rutina a PDF con diseño limpio y marca del gimnasio (logo y colores configurables por el administrador).
- Vista imprimible y botón «Copiar como texto» formateado para WhatsApp o email.
- No enviar mensajes al cliente ni crear enlaces públicos/de compartición.

## 6. Panel y marca del administrador
- Administrador dispone de lista de entrenadores con alta, baja, eliminación y restablecimiento de contraseña.
- Administrador ve el número de rutinas generadas por entrenador y por mes.
- Administrador configura marca del gimnasio: logo y colores.

## 7. Experiencia, límites y muestra
- Interfaz responsive, moderna, clara, rápida y en español, usable en ordenador y tablet.
- Cargar datos de ejemplo: 1 administrador, 2 entrenadores, 5 clientes y 3 rutinas generadas.
- Mostrar exactamente el aviso: «Las rutinas son orientativas y deben ser revisadas por un entrenador cualificado».
- Fuera de alcance: portal/app para clientes, pagos, reservas de clases o seguimiento en tiempo real.
- No ofrecer consejos médicos ni nutricionales.
- Usar un stack moderno y sencillo de mantener, con base de datos y apto para despliegue en línea. La publicación es una operación separada de este prototipo interno.