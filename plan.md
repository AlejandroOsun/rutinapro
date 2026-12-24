# Plan de implementación — RutinaPro

## Alcance y flujo
Aplicación web interna en español para el administrador y los entrenadores del gimnasio. Sin cuentas de clientes, portal público de clientes, registro abierto, mensajería saliente ni publicación de rutinas a enlaces públicos. Flujo principal: crear/seleccionar cliente → revisar ficha y limitaciones → proponer rutina mediante reglas reproducibles → ajustar y revisar → imprimir, copiar o generar PDF localmente. El prototipo no se publica desde esta entrega. Los ejemplos de acceso están destinados solo a la vista previa y deben cambiarse antes de cualquier despliegue real.

## Enfoque de implementación
- Starter web administrado React 19 + TypeScript, Vite, Express, tRPC y Drizzle sobre la base MySQL-compatible aprovisionada para el proyecto. Mantener un solo origen y rutas API relativas.
- Autenticación propia email/contraseña solicitada explícitamente: cuentas de empleado únicamente; sin alta pública. Passwords con derivación criptográfica segura; sesiones aleatorias revocables guardadas como hashes; cookie `HttpOnly`, `Secure`, `SameSite=None` para vista previa HTTPS embebida; tokens CSRF en las mutaciones. Separar rol `admin` y `trainer`; comprobar rol y propietario en cada procedimiento y operación de cliente/rutina, no solo en el cliente web.
- Persistir personal interno, sesiones, clientes, ejercicios, rutinas/versiones, plantillas y marca con tablas nuevas y migraciones aditivas. Semillas idempotentes y no destructivas: 1 admin, 2 entrenadores, 5 fichas, biblioteca de al menos 150 movimientos y 3 rutinas; no volver a imponer datos de muestra tras la primera siembra.
- Generación determinista y revisable, basada en días, nivel, duración, objetivo, equipo y limitaciones. Selección por patrones musculares balanceados, rangos de series/repeticiones/descansos por objetivo, exclusión tanto por contraindicación como por material, y progresión de cuatro semanas. No se depende de IA generativa para garantizar seguridad; notas y variantes editables por el entrenador. Revalidar los ejercicios después de generar, regenerar, sustituir y guardar.
- Interfaz: panel, clientes y ficha, generador/editor, biblioteca, plantillas/historial, administración de entrenadores/uso y configuración de marca. Datos personales opcionales minimizados. Exportación mediante vista de impresión del navegador, copiar a portapapeles y `Imprimir → guardar como PDF`, sin compartir ni enviar.
- Mostrar tanto aviso RGPD como el texto exacto: «Las rutinas son orientativas y deben ser revisadas por un entrenador cualificado». No proporcionar diagnóstico, tratamiento médico ni nutrición; las limitaciones se usan como exclusiones conservadoras y se muestran para revisión humana.

## Diseño
- **Movimiento:** editorial deportivo contemporáneo, con rigor de software profesional para gimnasio, no estética de aplicación de consumo.
- **Principios:** (1) acción frecuente a un clic, (2) densidad legible para uso entre sesiones, (3) estados y restricciones visibles, (4) jerarquía clara de datos y acciones destructivas.
- **Color:** carbón tinta y marfil cálido como estructura serena; lima eléctrica como firma para acciones, progreso y estado activo; rojos discretos reservados para alertas de limitación.
- **Layout:** navegación lateral persistente en escritorio, cabecera ligera y espacio de trabajo por paneles; en tablet la navegación se comprime y el contenido pasa a columna única con acciones fijas contextuales. Evitar una portada centrada genérica.
- **Motivos:** marca geométrica «RP» que evoca discos/barra, carriles de microprogreso por semanas, etiquetas compactas de patrón/equipo.
- **Interacciones y movimiento:** feedback inmediato y suave en edición/guardado, foco visible y sin animaciones decorativas largas; reduce-motion respetado; operaciones peligrosas confirmadas claramente.
- **Tipografía:** Space Grotesk para titulares/números y DM Sans para lectura/interfaz; escalas breves con cuerpo de al menos 14 px y etiquetas secundarias legibles.
- **Esencia:** «El área de trabajo del entrenador para pasar de una ficha real a una rutina revisada en minutos». Personalidad: precisa, activa, confiable.
- **Voz:** directa, concreta, profesional. Ejemplos: «Rutina lista para revisar» y «Una alternativa compatible, misma prioridad muscular».
- **Logotipo/color firma:** ligadura geométrica RP con dos discos y barra; lima ácido como color propio de RutinaPro.

## Estructura
- `client/src/pages/` interfaz principal, pantalla de acceso y vistas de panel, fichas, editor, biblioteca, plantillas y administración.
- `client/src/components/rutinapro/` formularios y componentes de dominio; `client/src/lib/` cliente tRPC y token CSRF.
- `client/public/` icono RP y manifiesto `manus-routes.json` servido por Vite.
- `server/_core/` Express, tRPC y contexto; `server/staff-auth.ts` sesiones, cookies y hashing.
- `server/routers.ts` conecta los procedimientos de `server/app-routers.ts`, donde viven sesión, administración, biblioteca y espacios de entrenador.
- `server/seed-demo.ts` siembra idempotente; `shared/` contiene tipos, catálogo y motor determinista de rutinas.
- `drizzle/` esquema SQL y migraciones aditivas.
- `plan.md` decisiones; `TODO.md` criterios completos por resultado.

## Entrega de esta fase
Primera versión funcional en Preview administrada, con la base y autenticación implementadas, muestra no productiva de datos, experiencia de entrenador usable en ordenador/tablet, reglas/revisión y salidas locales. No se activa publicación automática ni manual en esta fase; publicar queda como paso independiente con confirmación cuando el usuario lo solicite.
