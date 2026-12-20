# Rumbo — Fundamentos de Producto y Dominio

Rumbo es una aplicación de gestión de metas personales que modela los objetivos de una persona como un **grafo de dependencias interconectado** (similar al árbol tecnológico de un juego de estrategia), en lugar de listas o carpetas aisladas. Permite visualizar qué metas base desbloquean a otras, qué acciones diarias impulsan múltiples objetivos a la vez y cómo diagnosticar y recalibrar el plan cuando un ciclo falla, evitando el abandono.

---

## Tesis Central del Producto

La mayoría de los gestores de metas fallan porque modelan la vida como silos desconectados (salud, finanzas, estudio) y tratan al usuario como un operador que debe tildar casillas todos los días. Rumbo separa el **diferenciador de dominio** de las **restricciones de experiencia de usuario (UX)**:

| Capa | Principio | Qué significa en Rumbo |
|------|-----------|------------------------|
| **Núcleo de Dominio 1** | **Red de Metas (Árbol Tecnológico)** | Las metas se conectan mediante relaciones explícitas: prerrequisitos (*A desbloquea B*), multifinalidad (*una acción alimenta A y B*) y conflictos por recursos finitos (tiempo, dinero, energía). |
| **Núcleo de Dominio 2** | **Diagnóstico con Humano en el Bucle** | Cuando un ciclo no se cumple, Rumbo nunca adivina ni asume causas (evitando falsos positivos). Pregunta en un toque qué ocurrió, vincula bloqueos recurrentes con metas previas y ayuda a recalibrar el plan. |
| **Restricción de UX** | **Baja Fricción de Mantenimiento** | Condición obligatoria para evitar el abandono, no un diferenciador en sí mismo. El grafo completo sirve para estrategia; la vista diaria/semanal muestra solo los nodos activos y desbloqueados. |

### La Metáfora del Árbol Tecnológico (y su Matiz en la Vida Real)

Al igual que un árbol tecnológico en *Age of Mythology* o *Terra Invicta*, Rumbo hace visibles los prerrequisitos y la convergencia entre ramas para enfocarse solo en lo que ya está desbloqueado. Sin embargo, a diferencia de un juego:

1. **Los nodos base pueden decaer:** En la vida real, los cimientos (descanso, presupuesto, ejercicio) no quedan desbloqueados para siempre; descuidarlos pone en riesgo las metas que dependen de ellos.
2. **Vista de estrategia vs. vista de ejecución:** Un grafo de 100 nodos es útil para planificar, pero paralizante para el día a día. La ejecución debe filtrarse únicamente a los nodos activos del ciclo actual.

---

## El Problema que Resolvemos

| Problema | Ejemplo Concreto | Por Qué Fallan las Herramientas Actuales |
|----------|------------------|------------------------------------------|
| **Metas en silos ocultan dependencias** | Intentar invertir mensualmente en IBKR sin haber estabilizado antes el presupuesto y excedente mensual. | Carpetas o etiquetas separadas (`#Dinero`, `#Salud`) nunca muestran que una meta bloquea a otra. |
| **Documentos pasivos que quedan obsoletos** | Anotar metas en páginas de Notion u Obsidian. | Las notas estáticas no tienen estado, cadencia ni ciclo de retroalimentación; mantener plantillas reemplaza a la ejecución. |
| **El bucle del "el próximo mes"** | Perder una ventana mensual de inversión lleva a postergarla indefinidamente. | Los contadores binarios de rachas generan culpa y marcan "fallo" sin ayudar a diagnosticar ni renegociar el plan. |
| **Fatiga de registro** | Registrar 15 hábitos/rutinas diarias a medida que crecen las metas. | Llevar el sistema se vuelve un segundo trabajo; hasta ~80 % de los usuarios abandona apps de hábitos en las primeras semanas. |

---

## Fundamentos Científicos Adoptados

Rumbo apoya su modelo de dominio en tres marcos consolidados de psicología conductual:

| Marco | Referencia Principal | Concepto Adoptado en Rumbo |
|-------|----------------------|----------------------------|
| **Goal-Setting Theory** | Locke & Latham (2002), *American Psychologist* | Toda meta bien definida requiere cinco elementos: **Claridad** (objetivo medible), **Desafío Realista**, **Compromiso** (*por qué* explícito), **Feedback** (revisión periódica) y **Descomposición** (sub-metas o pasos). |
| **Goal Systems Theory** | Kruglanski et al. (2002), *Advances in Experimental Social Psychology*; Oxford Univ. Press (2023) | Metas y medios forman una red cognitiva con **Facilitación/Prerrequisitos**, **Multifinalidad** (una acción impulsa varias metas) y **Contrafinalidad/Conflicto** (una meta sabotea a otra). |
| **Implementation Intentions & WOOP** | Gollwitzer (planes *Si-Entonces*); Oettingen (*Mental Contrasting* / WOOP) | Cerrar la brecha entre intención y acción declarando de antemano **obstáculos probables** y **planes de respaldo Si-Entonces** (ej. *"Si llega el día 5 sin el excedente completo, invertir el mínimo y revisar presupuesto"*). |

### Dos Tipos Fundamentales de Metas

Confundir hitos finitos con compromisos continuos rompe el seguimiento. Rumbo distingue:

- **Metas finitas:** Tienen una condición de cierre (ej. *construir fondo de emergencia de 3 meses*, *aprobar certificación X*).
- **Metas recurrentes / de mantenimiento:** Requieren cadencia continua (ej. *invertir $X al mes en IBKR*, *entrenar 4 veces por semana*, *mantener gastos bajo presupuesto*).

### Contra-evidencia y Riesgos a Evitar (*Goals Gone Wild*)

Para evitar sesgo de confirmación, Rumbo incorpora explícitamente las críticas al enfoque rígido de metas documentadas por **Ordóñez, Schweitzer, Galinsky & Bazerman (2009)** (*"Goals Gone Wild"*) y estudios sobre efectos adversos del *self-tracking* digital:

| Riesgo Documentado | Qué Ocurre en la Práctica | Salvaguarda de Diseño en Rumbo |
|--------------------|---------------------------|--------------------------------|
| **Visión de túnel** | Obsesionarse con una métrica descuida áreas no medidas (ej. ahorrar o estudiar destruyendo el descanso). | Modelar conflictos entre áreas y recursos finitos para ver el impacto en el resto de la red. |
| **Pérdida de motivación intrínseca** | Hacer la actividad solo para "cumplirle a la app" o mantener una racha. | Evitar gamificación punitiva y rachas binarias; priorizar el *por qué* y el estado real. |
| **Rigidez e inhibición del aprendizaje** | Quedar atado a un plan que ya no refleja la realidad actual. | Tratar las metas como **brújula adaptable**, con recalibración explícita sin penalización. |
| **Culpa y conductas compensatorias** | Ansiedad al "fallar" o forzarse de forma dañina para cerrar un objetivo. | Diagnosticar bloqueos sin tono punitivo y permitir pausar o reducir metas temporalmente. |

---

## Panorama Competitivo

| Categoría | Ejemplos | Fortaleza | Brecha que Ataca Rumbo |
|-----------|----------|-----------|------------------------|
| **Espacios flexibles** | Notion, Obsidian | Personalización total | Documentos pasivos; alto costo de armado y mantenimiento. |
| **Trackers de métricas/hábitos** | Strides, apps de hábitos | Registro rápido de métricas y rachas | Islas aisladas; rachas binarias frágiles. |
| **Planificadores meta-a-tarea** | Griply | Conecta metas macro con tareas y calendario | Jerarquías en árbol por área, no redes de dependencias/conflictos entre áreas ni recuperación de bloqueos. |
| **Trackers gamificados** | Habitica | Motivación externa y recompensas | No modela dependencias reales, intercambios de recursos ni recalibración de planes. |

---

## Límites del Sistema y Construcción Progresiva del Grafo

- **Sin integraciones externas obligatorias:** Rumbo no requiere conectarse a bancos ni brókeres (como IBKR) para funcionar.
- **Grafo progresivo (cero armado masivo el día 1):** Para evitar el costo de configuración de herramientas como Notion, el usuario nunca dibuja un mapa completo desde cero. El grafo crece en dos momentos:
  1. **Prevención rápida al crear:** Dos preguntas opcionales (*"¿Qué podría frenarte?"* y *"¿Depende de alguna meta que ya tienes?"*) capturan lo evidente desde el inicio.
  2. **Aprendizaje en la cancha:** Cuando ocurre un bloqueo imprevisto en un ciclo real, el usuario puede convertir ese bloqueo en una conexión permanente del grafo.
- **Sin ciclos en dependencias bloqueantes:** Se separan las **dependencias bloqueantes** (*A requiere a B*, modeladas como grafo acíclico dirigido o DAG para evitar bucles infinitos) de las relaciones de **sinergia/apoyo** (*F ayuda a A*).
- **Sin suposiciones silenciosas ante fallos:** Si se incumple un compromiso recurrente, Rumbo pregunta el motivo en un toque (*se me pasó*, *bloqueado por meta previa*, *otro*) en lugar de asumir una falla aguas arriba. Los patrones surgen solo de confirmaciones reales.

---

## Próximo Paso

Diseñar el **Modelo de Dominio** (entidades, estados, tipos de relaciones y ciclo de check-in/recalibración) sobre estos fundamentos antes de elegir stack tecnológico o pantallas.
