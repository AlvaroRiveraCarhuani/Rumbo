# Nivel 2: Workspace de Meta, Plan Semanal Rotativo y Grafo Único

Este documento consolida las decisiones de diseño tomadas tras probar el flujo real de metas recurrentes (`Cocinar`, `Ejercicio`, `Dormir`) en Rumbo. Resuelve dos problemas estructurales detectados en uso real: el vacío operativo al entrar a una meta recurrente y la duplicación de conceptos entre la Red Global y el mini-grafo interno de submetas.

---

## Resumen de decisiones

| Área | Decisión adoptada | Qué problema resuelve |
|------|-------------------|-----------------------|
| **Arquitectura de niveles** | **2 niveles de foco:** Nivel 1 = Red Global (único grafo de dependencias); Nivel 2 = Workspace dedicado de la meta (sin segundo mapa de nodos). | Mantiene el foco profundo por meta y elimina el doble grafo desconectado. |
| **Anti-duplicación (`Dormir`)** | Las dependencias globales se enlazan o crean desde una barra superior dentro del Nivel 2 con búsqueda en tiempo real sobre metas existentes. | Evita crear `Dormir` dentro de `Ejercicio` y otro `Dormir` en la Red Global. |
| **Estructura del plan y módulos** | Una primitiva base de **bloques** para metas estándar (`module: 'generic'`) combinada con **módulos enchufables** por dominio (`module: 'exercise'`, y a futuro `'study'`), resueltos en Nivel 2 sin contaminar el grafo global. | Mantiene baja fricción por defecto en metas generales y habilita experiencias dedicadas (como el cockpit de Ejercicio) cuando una meta continua lo requiere. |
| **Rotación y evolución** | **Plantillas rotativas** (`1` por defecto o `N` nombradas que rotan automáticamente `1 → 2 → 1 → 2`) + ajustes puntuales para la semana actual sin alterar la plantilla. | Permite intercalar menús o rutinas, improvisar una semana y escalar el plan base sin perder historial. |
| **Sin presets rígidos** | Sin contenido precargado de relleno. Las metas recurrentes abren en su Plan semanal con chips de días activos `[L][M][X][J][V][S][D]` + `Flexible`; las únicas abren en Hitos/Pasos (con Plan semanal opcional). | Elimina texto muerto que el usuario debe borrar y evita columnas vacías innecesarias. |
| **Ejecución diaria** | Vista unificada **Hoy / Esta semana** con check opcional por bloque (nunca penaliza ni marca `En riesgo` automáticamente si no se tilda). | Ordena el día a día respetando el principio de cero culpa y cero suposiciones silenciosas. |
| **Recursos del Nivel 2** | Notas + links externos (con vista previa/embed para YouTube) + imágenes subidas o pegadas (`Ctrl+V`) guardadas en disco local del backend, adjuntables a la meta o a un bloque concreto. | Permite centralizar rutinas visuales, videos de técnica y recetas sin inflar SQLite. |
| **Personalización futura** | Preferencia en futura pantalla de Configuración (`⚙️`) para alternar entre mostrar casillas opcionales en bloques o usar la vista diaria en modo solo guía visual. | Soporta ambos estilos de seguimiento sobre exactamente el mismo modelo de dominio. |

---

## Cómo funcionan los 2 niveles

```text
┌──────────────────────────────────────────────────────────────────────┐
│  NIVEL 1 — RED GLOBAL (Estrategia, único grafo de dependencias)     │
│  • Metas principales conectadas por: requiere / aporta / compite.   │
│  • Creación rápida inline en el canvas (DraftGoalNode).             │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │ Entrar a una meta
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│  NIVEL 2 — WORKSPACE DE LA META (Foco profundo, sin segundo mapa)   │
│  1. Barra de conexiones globales (arriba):                          │
│     • Qué la sostiene / qué desbloquea / con qué compite.           │
│     • Buscador anti-duplicados: enlaza meta global existente o      │
│       crea una nueva meta global conectada desde aquí mismo.        │
│  2. Foco principal según tipo de meta:                              │
│     • Recurrente -> Plan semanal (chips de días activos + bloques   │
│       + selector/rotación de plantillas 1-2-1-2 + ajuste semanal).  │
│     • Única -> Hitos/Pasos ordenados (+ Plan semanal opcional).     │
│  3. Recursos: imágenes locales (upload/Ctrl+V), videos (YouTube),   │
│     links y notas (a nivel meta o colgados de un bloque concreto).  │
│  4. Contexto, Planes B y diagnóstico de 4 causas.                   │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │ Día a día
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│  FOCO DEL CICLO — VISTA "HOY / ESTA SEMANA"                         │
│  • Reúne los bloques activos del día/semana de todas las metas.     │
│  • Check opcional por bloque (configurable en futura ⚙️).           │
│  • Cero penalización automática por no tildar.                      │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Modelo conceptual del Plan Semanal Rotativo

Para evitar duplicar esquemas por área (`Cocinar`, `Ejercicio`, `Estudio`), toda meta puede definir:

1. **Plantillas de plan (`planTemplates`):**
   - Por defecto existe una plantilla única (se repite todas las semanas sin complejidad extra).
   - Al agregar una segunda o tercera plantilla (ej. `Menú 1` y `Menú 2`, o `Rutina A` y `Rutina B`), el sistema rota automáticamente ciclo a ciclo (`1 → 2 → 1 → 2`), permitiendo también elegir manualmente una plantilla puntual para la semana actual (ej. `Semana rápida / Plan B`).
2. **Días activos y bloques (`PlanBlock`):**
   - Cada plantilla selecciona sus días activos con chips `[L][M][X][J][V][S][D]` más la opción `Flexible` (para bloques sin día fijo en la semana).
   - En pantalla solo se muestran las columnas de los días encendidos, evitando columnas vacías.
   - Cada bloque tiene: `día` (o `flexible`), `horario` (opcional, ej. `13:00`), `título` (ej. `Almuerzo`), `ítems` (ej. `Pollo al horno`, `Arroz integral`) y `recursos` adjuntos opcionales.
3. **Ajuste puntual vs. cambio permanente (`CyclePlanOverride`):**
   - Editar un bloque en la semana en curso aplica solo a esa semana (las semanas pasadas permanecen congeladas en el historial y la siguiente vuelve a la plantilla correspondiente).
   - Si el cambio es permanente (ej. pasar de 1 a 2 comidas diarias o sumar jueves), el usuario actualiza la plantilla base y el cambio aplica hacia adelante.

### Ejemplo práctico con `Cocinar`

- **Semana 1 (`Menú 1`):** días activos `L, M, X`. Bloque `13:00 Almuerzo` en cada día con sus comidas y fotos/recetas adjuntas.
- **Semana 2 (`Menú 2`, rotación automática):** otros platos para `L, M, X`. Si el miércoles hay viaje, se quita el miércoles solo en esta semana.
- **Semana 3 (`Menú 1`):** vuelve `Menú 1` intacto con `L, M, X`. Si el usuario decide escalar a 2 comidas diarias, actualiza `Menú 1` (o ambas plantillas) agregando `20:00 Cena`.

---

## Recursos y almacenamiento local

- **Notas y links:** almacenados como datos estructurados en SQLite (`apps/api/rumbo.db`). Los enlaces de YouTube muestran vista previa / embed en el frontend.
- **Imágenes locales:** se aceptan por selección de archivo o pegado directo (`Ctrl+V`). El backend (`apps/api`) las guarda en una carpeta local en disco y almacena únicamente la referencia/ruta en SQLite para mantener la base rápida y liviana.
- **Alcance del recurso:** cada recurso puede pertenecer a la meta completa o estar vinculado a un `PlanBlock` específico (ej. foto de rutina en `Lunes 18:00 Tren superior`).

---

## Experimento futuro anotado: Opción 2 (Mini-grafo interno conectado)

> **Estado:** Posible experimento futuro (descartado para esta iteración en favor del Workspace de Nivel 2, pero documentado para evaluar más adelante).

Si en el futuro se detecta que ciertas metas complejas sí necesitan diagramar árboles ramificados en 2D dentro del Nivel 2, la variante a probar consiste en:

1. **Coexistencia dentro del Nivel 2:** agregar una pestaña o vista opcional de `Mini-grafo` junto al `Plan semanal` y `Recursos` (sin forzarla como pantalla inicial vacía).
2. **Referencias vivas a la Red Global:** al crear un nodo dentro del mini-grafo (ej. escribir `Dormir` dentro de `Ejercicio`), buscar en tiempo real metas globales existentes y ofrecer enlazarlas como **nodo-referencia** (enlace vivo al nodo global, con indicador visual distinto, nunca una copia duplicada).
3. **Promoción en 1 clic (`Promover a Red Global`):** cualquier submeta local que crezca o resulte transversal a otras metas puede convertirse en una Meta Global real manteniendo automáticamente su relación (`requiere` o `aporta_a`) con la meta padre.

### Criterio para decidir si probar este experimento

- Probarlo solo si, tras usar el Workspace de Nivel 2 en la práctica, los hitos lineales + Red Global resultan insuficientes para modelar dependencias ramificadas internas dentro de una misma meta.

---

## Evolución a Módulos de Meta Enchufables (Resolución Arquitectónica)

Tras validar en uso real la meta continua de **Ejercicio**, se adopta formalmente la estrategia modular anticipada en [domain-model.md](../domain-model.md) y [architecture.md](../architecture.md):

- **Núcleo compartido (`@rumbo/core`):** cada meta declara opcionalmente `module?: 'generic' | 'exercise'` (retrocompatible: omitido equivale a `'generic'`). El grafo global, las dependencias, los estados y el diagnóstico de 4 causas se mantienen intactos y comunes a todos los módulos.
- **Nivel 2 polimórfico (`apps/web/src/modules/registry.ts`):**
  - `generic`: abre `GoalWorkspaceView` (plan semanal, recursos, progreso y conexiones).
  - `exercise`: abre `ExerciseModuleView` directo al entrenamiento (visor de rutinas multi-imagen por día con zoom/pan/`Ctrl+V`/`← →`, vista editorial limpia sin checklists, nota libre, dock inferior mínimo con tiempos guardados personalizables y **Cronómetro en foco total** con inicio manual y los 3 estilos artesanales —Moderno, Clásico, Deportivo— elegibles desde Configuración estilo Obsidian `⚙`). Plan semanal, Progreso y Conexiones viven como vistas secundarias reutilizadas.

---

## Preferencias de usuario anotadas para Configuración (`⚙️`)

- **`showBlockCheckboxes` (por defecto `true`):**
  - `true`: muestra casillas opcionales en cada bloque de `Hoy / Esta semana` y del Plan semanal para llevar control fino y asistir el cierre de semana.
  - `false`: oculta las casillas y convierte la vista en una guía visual limpia; el seguimiento ocurre solo mediante cierre de ciclo o reporte de bloqueo a nivel meta.

---

## Plan de implementación sugerido (por cortes)

1. **Corte 1 — Dominio y persistencia (`@rumbo/core` + `apps/api`):**
   - Modelar `PlanTemplate`, `PlanBlock`, rotación secuencial/manual, `CyclePlanInstance` (ajustes por semana + check opcional sin auto-penalización) y `GoalResource` (notas, links, imágenes en disco local).
2. **Corte 2 — Nivel 2: Workspace de Meta (`apps/web`):**
   - Reemplazar la entrada directa al mini-grafo vacío por el Workspace enfocado de Nivel 2: barra superior de dependencias globales con buscador anti-duplicados, Plan semanal con chips `[L][M][X][J][V][S][D]` + `Flexible`, plantillas rotativas (`1-2-1-2`), hitos y recursos (upload/`Ctrl+V` + embed YouTube).
3. **Corte 3 — Vista "Hoy / Esta semana" y preferencias (`apps/web`):**
   - Evolucionar `CycleFocusView` para mostrar los bloques activos de hoy/esta semana de todas las metas con check opcional + sugerencia de cierre de ciclo + base de preferencia `showBlockCheckboxes` para Configuración (`⚙️`).

## Checklist de validación

- [ ] Al abrir una meta recurrente nueva (`Cocinar`), el usuario puede activar `L, M, X` y agregar bloques con horario e ítems en menos de 30 segundos, sin texto de relleno.
- [ ] Al crear una segunda plantilla (`Menú 2`), el sistema alterna automáticamente `1 → 2 → 1 → 2` semana a semana y permite editar un día solo para la semana actual.
- [ ] Al escribir `Dormir` en las dependencias desde el Nivel 2 de `Ejercicio`, el buscador encuentra `Dormir bien` y la enlaza sin duplicar nodos.
- [ ] Un bloque sin tildar nunca cambia automáticamente el estado de la meta a `En riesgo`.
- [ ] Se pueden pegar imágenes (`Ctrl+V`) y links de YouTube tanto en la meta como en un bloque concreto.
