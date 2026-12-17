# GymLog · 17 de diciembre de 2026

## 1. Importación desde Excel

Base verificada 31f7c8fa. El ZIP GymLog-UX era anterior. Se compararon los objetos de main con los archivos fuente locales y la compilación previa antes de editar.

En Rutina → Pegar rutina, copia desde Excel once columnas consecutivas, con o sin encabezados, separadas por tabuladores. El orden es Día, Sesión, Grupo, Ejercicio principal, Alternativa, Series obj., Reps obj., Descanso, Peso ideal inicio, Unidad y Progresión sugerida. Conserva celdas vacías y escribe el día en cada fila. Para un día de descanso usa el día y Descanso en Sesión, dejando las otras nueve celdas vacías. Revisa cada día antes de guardar.

El máximo de cada rango de series y pausas se usa como objetivo editable. El objeto opcional Move.source conserva los detalles originales, incluidos valores decimales, unidades, alternativas y notas. Las pausas se aplican en segundos. El peso inicial y las indicaciones por lado o por tiempo se muestran como referencia hasta la fase de métricas. Las versiones previas de los respaldos no necesitan ese campo.

Pruebas superadas con npm run build, node import.test.js (local privado), node excel.test.js y Playwright en Chromium y WebKit con ambos temas. Se comprobó la cancelación, el rechazo de una tabla incompleta, la corrección, el guardado y la restauración de los metadatos. Falta prueba en iPhone físico con portapapeles de Excel.

Próxima prioridad: integrar unidades y medidas al registrar y calcular volumen, conservando la compatibilidad con sesiones anteriores.

## 2. Registro de carga y tiempo

Base cf21e499. Se verificaron los archivos de main, docs y GymLog-noche-1.zip antes de editar. Las plantillas leen las medidas desde Excel o el editor. Las sesiones guardan una copia de measure, pair e initialKg. Los registros antiguos siguen en kg totales y repeticiones. El calendario y los resúmenes separan tiempo y volumen. Las pausas siguen el objetivo editable y los ejercicios cronometrados admiten registro manual de segundos.

Pasaron npm run build, node import.test.js (privado), node excel.test.js, node measures.test.js y Playwright en Chromium y WebKit. La sesión sintética de prueba sumó 500 kg, 36 repeticiones y 30 segundos, también después de restaurar el JSON. Se probaron los dos temas, la reapertura offline y una pausa de 75 segundos. Falta validación física en iPhone.

Siguiente mejora prevista: alternativas, notas de progresión y memoria de grupos musculares.
