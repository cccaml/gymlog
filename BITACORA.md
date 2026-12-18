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

## 3. Alternativas y memoria de grupos

Base 46616cb9 verificada contra main, docs y GymLog-noche-2.zip. La alternativa y la nota de progresión se pueden editar incluso sin Excel. Cambiar a la alternativa requiere confirmar el objetivo y solo afecta a la sesión. Las series completadas se conservan y las pendientes se transfieren. La memoria de grupos se actualiza al guardar y se incluye en el respaldo.

Pasaron npm run build, node import.test.js (privado), excel.test.js, measures.test.js, alternatives.test.js y test.js con Chromium y WebKit, modos claro y oscuro. Se probaron cancelación, cambio tras la primera serie, carga independiente, conservación de volumen, nota personalizada después de restaurar, memoria del grupo tras recargar y rutina original intacta. Falta prueba en iPhone físico.

Siguiente mejora prevista: uso con una mano, reanudar la sesión en el último ejercicio seleccionado y restaurar respaldos previos.

## 4. Recuperación de sesión y controles con una mano · 17 de diciembre de 2026

Base afe85242 verificada con main, docs y el ZIP de la fase 3. Se guarda el índice al seleccionar ejercicio y al registrar series en Dexie. La barra inferior permite abrir la lista y registrar, avanzar o finalizar. Un punto en Hoy indica una sesión abierta.

Pasaron npm run build, node import.test.js (privado), excel.test.js, measures.test.js, alternatives.test.js y Playwright en Chromium y WebKit a 402 × 874, claro y oscuro. Se verificaron los controles táctiles, la recarga sin conexión fuera de orden y la restauración de respaldos actual y v1. La prueba v1 reveló que al completar la última serie se perdía la selección tras recargar. Se corrigió y se repitieron las pruebas. Falta probar en un iPhone físico.

Siguiente paso previsto para la fase 5 — comprobar la actualización desde una versión anterior, documentar los pasos y consolidar el ZIP con el resultado de Pages.

## Ciclos de ocho días y metas por ejercicio · 18 de diciembre de 2026

Base e7d686ef. Programación por fecha local con dosificación opcional, aplazamiento reversible, calendario, sesiones y respaldo. Las metas orientativas dejan el registro bajo control del usuario.

Pasaron la compilación, importación privada, Excel, medidas, alternativas, cycle.test.js y test.js en Chromium y WebKit. Comprobados 84 días simulados, cambio de año, ambos temas, ciclo de ocho posiciones, fecha futura, aplazar y deshacer, reabrir offline y restaurar JSON. Pendiente iPhone físico.

## Importación desde el teléfono · 18 de diciembre de 2026

Reproducidos los errores de día en una versión semanal anterior. Se reconoce el ciclo a partir de las celdas leídas, incluso con comillas, acentos descompuestos o espacios especiales. La pantalla permite abrir TXT o TSV y revisar el texto. La nueva caché se activa tras descargar todos los recursos sin recargar sesiones abiertas.

Pasaron compilación, pruebas de importación, Excel, medidas, alternativas, ciclo y Playwright en Chromium y WebKit. Se verificaron actualización desde la versión semanal, lectura de archivo, restauración y recarga sin conexión. Falta confirmar en iPhone físico.

## Fecha del ciclo y registro del día · 18 de diciembre de 2026

Rutina permite cambiar el día 1 sin reimportar. La primera vuelta comienza en la fecha elegida y se reinician los aplazamientos. Hoy separa las sesiones distintas ya guardadas. Calendario muestra el plan de la fecha seleccionada y los registros por separado.

Compilación y pruebas de importación, Excel, unidades, ciclo y alternativas correctas. test.js y date.test.js pasaron en Chromium y WebKit a 402 × 874, con verificación de ambos temas, calendario, persistencia tras recargar y conservación del registro anterior. Pendiente validación en dispositivo físico.

## Sesiones de prueba · 18 de diciembre de 2026

Calendario permite excluir una sesión terminada sin borrarla. Se puede volver a contar desde la misma fecha. Las pruebas siguen en el respaldo, fuera del cálculo de volumen, grupos, cumplimiento, marcas, precarga y sugerencias.

Pasaron compilación, importación, ciclo, Excel, medidas, alternativas, precarga y pruebas de interfaz en Chromium y WebKit. Se comprobó exclusión, recarga y reversión en date.test.js. Falta comprobar en iPhone físico.

## Corrección del registro · 18 de diciembre de 2026

Editar ejercicio en la sesión y el calendario permite corregir nombre, grupo, peso total o por unidad, valores de las series registradas y RIR. Se mantiene la plantilla, las marcas temporales y el estado de calentamiento. El cambio de unidad requiere revisar manualmente los kilos.

Pasaron compilación, importación, Excel, ciclo, medidas, alternativas, test.js, date.test.js y correction.test.js. Se comprobó la edición antes y después de finalizar, cancelar, recargar y recalcular el volumen en Chromium y WebKit. Pendiente iPhone físico.

## Actualizar desde la app · 18 de diciembre de 2026

Ajustes muestra la versión y permite buscar actualizaciones. Al volver al primer plano se comprueba si hay una versión descargada. Se aplica por decisión del usuario, con aviso durante un entrenamiento. IndexedDB y el formato de respaldo permanecen intactos.

Pasaron compilación, importación, Excel, ciclo, medidas, alternativas y test.js. En Chromium y WebKit se pasó de la compilación anterior a la nueva y se simuló otra actualización con una sesión abierta. Se verificaron cancelación, aplicación y reanudación sin conexión con la rutina y la primera serie conservadas. Falta comprobar el comportamiento de la app instalada en un iPhone físico.

## Informe de progreso · 18 de diciembre de 2026

Progreso permite revisar ventanas móviles de siete u ocho días, navegar a periodos anteriores y copiar un informe para consulta. Incluye gráfica de series, volumen, RIR y la última referencia compatible por ejercicio. Solo usa sesiones finalizadas y series efectivas. La copia excluye notas privadas, peso corporal y sesiones de prueba.

Pasaron compilación, importación, Excel, ciclo, medidas, alternativas, review-data.test.js y Playwright en Chromium y WebKit (test.js, review.test.js, update.test.js). Se comprobó persistencia al actualizar, lectura sin red, ambos temas, copia o selección manual y comparación entre años. Pendiente iPhone físico.

## Hoy durante y después del entrenamiento · 18 de diciembre de 2026

Al finalizar la sesión prevista, Hoy muestra tres días del calendario, con descansos y ejercicios desplegables. Ver plan de hoy recupera la plantilla. Se puede copiar el nombre desde la lista, el ejercicio activo, el resumen, los próximos días y el historial. El descanso queda arriba entre pestañas y permite repetir al terminar. Se reutiliza la hora de fin local sin alarmas externas ni cambios de almacenamiento.

Pasaron build, importación, Excel, medidas, alternativas, ciclo y datos de progreso. Chromium y WebKit pasaron test.js, flow.test.js y update.test.js con recarga offline y conservación de datos. Se probaron ambos temas y sistema. Chromium también pasó corrección, fecha e informe. La prueba de copia de nombre simula el portapapeles. Pendiente la verificación en iPhone físico.
