# GymLog · Tinta y mandarina

## Publicación sin herramientas de desarrollo

1. Descomprime el ZIP. La carpeta docs contiene la aplicación lista. No abras index.html con doble clic. El modo instalable necesita HTTPS o localhost.
2. En https://github.com/new crea un repositorio público llamado gymlog con un README. Con GitHub Free el código será visible. No subas tus respaldos ni archivos personales.
3. Desde el computador abre el repositorio y elige Add file → Upload files. Arrastra la carpeta docs completa, incluyendo assets. Confirma con Commit changes. Comprueba que el repositorio muestre docs/index.html y docs/sw.js.
4. Abre Settings → Pages → Deploy from a branch → main → /docs → Save. Espera el despliegue y abre Visit site. La URL normal es https://TU-USUARIO.github.io/gymlog/.
5. Abre esa URL en Safari del iPhone. Pulsa Compartir → Agregar a Inicio, activa Abrir como app web si aparece y toca Agregar. Abre el icono con internet antes de registrar datos. En Ajustes verifica «Lista para usar sin conexión». Cierra y vuelve a abrir desde el icono con modo avión. Usa siempre esa misma instalación para registrar tus sesiones.
6. Si vas a cambiar de teléfono, eliminar la app o cambiar de dirección, exporta primero y verifica el archivo. Los datos quedan en el almacenamiento local del navegador, sin sincronización. Para evitar compartir el mismo origen web con código que no controlas, aloja solo proyectos de confianza en ese dominio.

## Primera sesión

En Rutina → Pegar rutina prueba este formato. Los encabezados deben llevar el día completo en español y cada ejercicio debe terminar con series x repeticiones. Los días omitidos se conservan.

```text
Lunes - Empuje
Press banca 3x8-10
Fondos 3x12
Martes - Pierna
Sentadilla 4x8
Miércoles - Descanso
```

Revisa los grupos musculares y confirma. Los cambios aplican desde hoy sin cambiar una sesión abierta. En Hoy puedes elegir otro día o entrenar libremente. El botón de los tres puntos abre la lista de ejercicios. Para subir uno, selecciónalo y vuelve a abrir la lista. Cambiar un ejercicio con series registradas conserva esas series y agrega el sustituto. Saltar deja lo ya registrado.

En la tabla toca los kg o las repeticiones para modificarlos. C distingue calentamiento y RIR indica repeticiones en reserva. Déjalo en blanco si no te interesa. Registrar guarda la serie. Toca el visto bueno de una serie guardada para corregirla durante la sesión. En el primer entrenamiento el peso se replica a las siguientes series vacías. En los siguientes se carga cada serie de la sesión anterior. Usa el mismo nombre para mantener tu historial. El reloj abre notas y últimas sesiones. La pausa se calcula por hora de fin para resistir bloqueos. No hay alarma garantizada con la pantalla bloqueada.

## Estadísticas

El calendario usa la fecha local de inicio. Una serie marcada cuenta como asistencia. Los días previstos se consideran perdidos al terminar el día. Entrenar otro día registra la fecha real sin mover la planificación. El cumplimiento mide los días previstos con asistencia sobre los días previstos ya evaluables. Los días extra no aumentan ese porcentaje.

Cada serie efectiva suma una unidad a su grupo principal. Se excluyen calentamientos del volumen, récords y reparto. El volumen suma kg × repeticiones de cada serie. Para ejercicios de peso corporal registra solo el lastre o cero. El peso corporal tiene su propia curva. Toca la gráfica para leer un punto. Los filtros usan meses calendario. La comparación abarca el mes hasta hoy y el anterior hasta el mismo día o su último día. La proyección de fuerza usa peso × (1 + repeticiones / 30) para 2–10 reps y la carga real para una. Si todas las series previstas llegan al límite superior con la misma carga, la sugerencia opcional es sumar 2,5 kg. No cambia automáticamente el peso.

## Recuperación

Ajustes → Exportar JSON. Guarda el archivo en Archivos o iCloud Drive y comprueba que existe. El aviso cuenta desde que se inicia la descarga porque la app no puede confirmar el destino. Para importar selecciona un JSON de GymLog, revisa cantidades y confirma. La importación sustituye todo. Haz otra copia antes. El JSON contiene datos personales sin cifrar.

## Cómo está construido

React divide la interfaz en componentes. TypeScript controla que una serie, un día y un ejercicio tengan los campos esperados. Vite convierte el código en los archivos web de dist. La interfaz usa Manrope variable alojada localmente con licencia OFL. La fuente del sistema queda como alternativa. Los iconos vienen de Lucide y las gráficas son SVG locales.

- model.ts reúne tipos, catálogo, interpretación del texto y funciones de historial. La planificación guarda una versión por fecha de cambio. Las sesiones copian los datos del ejercicio para mantener el pasado. Los nombres normalizados identifican ejercicios.
- main.tsx controla la sesión y los formularios. Dexie simplifica IndexedDB. La tabla state guarda preferencias y planificación. logs guarda una sesión por clave de inicio. Una transacción hace que los cambios se confirmen juntos. El contador de revisión protege frente a escrituras de pestañas desactualizadas.
- reports.tsx calcula métricas a partir de las series. Zod valida la estructura de los archivos antes de restaurar. Las gráficas se calculan en memoria.
- cache.js genera el service worker. Este guarda los archivos de la app en caché durante la instalación. La base de datos se gestiona por separado. El manifiesto proporciona iconos y modo independiente.
- test.js usa Playwright para abrir la versión compilada en un navegador aislado, probar las tres fases y descartar sus datos. El flujo de GitHub Actions comprueba el código si subes el proyecto completo.

## Desarrollo opcional con Node.js 24

```sh
npm ci
npm run dev
```

Para probar el modo sin conexión usa la compilación de producción.

```sh
npm run build
npx playwright install chromium webkit
npm test
WEBKIT=1 npm test
npm run preview
```

En PowerShell usa $env:WEBKIT="1" antes de npm test para WebKit. En Linux pueden hacer falta las bibliotecas del navegador. Para actualizar Pages reemplaza el contenido de docs con el de dist después de compilar y sube los cambios. Mantén la URL. Cierra todas las ventanas de GymLog y abre de nuevo con internet para activar una actualización.

## Unidades y carga inicial

Dentro de cada ejercicio de Rutina, toca el resumen de unidades para editar la medida, la carga y el peso inicial. Los datos de Excel se usan por defecto. La pausa se expresa en segundos y puede cambiarse en Pausa s. El último registro con las mismas unidades tiene prioridad sobre el peso inicial.

- Con kg c/u se registra el peso de una mancuerna y se cuentan dos para el volumen. Si usas una sola, elige kg totales.
- En repeticiones por lado se registra un lado. Se cuentan los dos lados para el total de repeticiones y el volumen, y una serie para el grupo muscular.
- En segundos se escribe la duración realizada. El descanso se mide aparte. Progreso muestra la mejor serie y el tiempo acumulado sin calcular volumen ni 1RM para ese ejercicio.

Los cambios de unidad aplican a las sesiones nuevas. Cada combinación de ejercicio y unidades tiene su propio historial de progreso.

## Alternativas, progresión y memoria de grupos

En Rutina abre un día y toca Alternativa y progresión en el ejercicio. Se pueden editar o vaciar los textos importados de Excel. En Hoy, toca Tu progresión para consultar la nota. También aparece en Progreso al seleccionar el ejercicio y reemplaza la recomendación automática para ese registro.

Si la máquina está ocupada, toca Cambiar a… y revisa la alternativa antes de confirmar. Solo se pasan las series efectivas pendientes. El historial de carga de la alternativa tiene prioridad. Si no hay historial ni configuración de la alternativa, el peso inicial es cero. Verifica especialmente la medida y la carga al cambiar de equipo. La rutina habitual no se modifica.

Los grupos guardados se recuerdan en el dispositivo y viajan en el respaldo JSON. Un grupo válido escrito en Excel tiene prioridad. Si falta, se usa la clasificación recordada antes de recurrir a la detección automática del texto simple.

## Retomar un entrenamiento

En Hoy, toca el botón de lista junto a Registrar serie para cambiar de ejercicio. Puedes volver a Hoy desde otra pestaña siguiendo el punto de la barra inferior. GymLog recuerda la selección en el teléfono aunque todavía no hayas marcado una serie en ese ejercicio. Las series cuentan al registrarlas. Si cierras con cambios sin confirmar, vuelve a revisarlos.

Al restaurar un respaldo anterior sin posición guardada, GymLog abre el primer ejercicio pendiente que no hayas saltado. Si ya completaste todos, abre el primero para revisar la sesión.

## Ciclo de ocho días

En Rutina → Pegar rutina usa las 11 columnas de Excel. En la primera columna sustituye los nombres de la semana por Día 1 a Día 8. Incluye los ocho días. Para descansar escribe Descanso en la segunda columna y deja vacías las otras nueve. Elige la fecha inicial en la revisión. Al guardar se reemplaza la programación desde hoy. Antes de la fecha elegida aparecerá Ciclo programado.

Con el ajuste automático, la primera vuelta limita cada ejercicio a dos series. En la sexta se hace la mitad del número base, redondeando hacia abajo con mínimo una. El resto usa el volumen base. El ciclo continúa hasta que cambies de plan. Puedes desmarcar el ajuste al importar.

En Hoy, Aplazar a mañana desplaza la sesión y las siguientes. Se puede deshacer el mismo día antes de registrar. Si no pulsas el botón, el calendario sigue avanzando por fecha. Entrenar otro día es una sesión puntual. La meta sugerida usa la última sesión compatible y el RIR registrado. No cambia el peso ni marca series. Para volver a una semana importa una programación con los nombres de los días de lunes a domingo.

Para actualizar, exporta un JSON desde la app instalada, ábrela con conexión, cierra todas las ventanas de GymLog y vuelve a abrirla. En Pegar rutina debe aparecer la indicación de Día 1 a Día 8. Evita desinstalar o borrar los datos del sitio.

## Actualizaciones desde el ícono

Usa siempre la misma instalación. En Ajustes → Buscar actualizaciones, pulsa Aplicar actualización cuando esté lista. Confirma primero los valores que estés editando. Si todavía no aparece este menú, abre la app con conexión, deja que descargue el cambio, ciérrala por completo y ábrela de nuevo. No borres los datos ni desinstales la app para actualizar. Exporta JSON periódicamente a Archivos para tener una copia independiente del dispositivo.
