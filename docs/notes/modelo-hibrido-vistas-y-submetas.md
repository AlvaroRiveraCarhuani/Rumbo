# Modelo Híbrido de Rumbo: 3 Vistas, Submetas y Cadencias

Poner todas las metas, pasos intermedios y conexiones en un único canvas termina convirtiendo la app en una "bola de pelos" (estilo grafo 3D de Obsidian). Este documento define un **modelo híbrido** que separa **estrategia (red)**, **profundidad (submetas de A → B)** y **ejecución diaria (lista limpia)**, manteniendo el dominio alineado con [foundations.md](../foundations.md).

---

## La arquitectura en 3 niveles

```text
┌─────────────────────────────────────────────────────────────────────┐
│  1. RED GLOBAL (Canvas estratégico)                                 │
│     • Solo metas principales (sin pasos internos).                  │
│     • Ordenadas por ramas para minimizar cruces (sin títulos raros).│
│     • Por defecto muestra solo "requiere"; "aporta" y "compite"     │
│       se iluminan al enfocar un nodo o activar el filtro.           │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ Click en una meta
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│  2. VISTA ENFOCADA (Zoom a una meta: de A hacia B)                  │
│     • Izquierda / arriba: qué la sostiene o bloquea (vecinos).      │
│     • Centro: sus SUBMETAS / PASOS internos (5K → 10K → 15K → 21K). │
│     • Derecha / abajo: qué desbloquea o con qué compite.            │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ Día a día
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│  3. FOCO DEL CICLO (Ejecución — lista simple, SIN canvas)           │
│     • Solo metas activas del período actual (esta semana / mes).    │
│     • Check-in rápido (Cumplido / Parcial / No cumplido) en 1 toque.│
│     • Excluye bloqueadas, pausadas y completadas.                   │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Meta en la red vs. Submeta interna (Locke & Latham)

Para evitar que el canvas explote, no todo paso intermedio es un nodo global. La regla es simple:

| Pregunta | Es **Meta en la red global** | Es **Submeta interna (paso de A → B)** |
|----------|------------------------------|----------------------------------------|
| **¿Afecta a otras metas distintas?** | Sí (ej. *Dormir 7.5h* sostiene *Entrenar fuerza* y *Estudio*). | No, solo sirve para completar esta meta concreta. |
| **¿Tiene su propia cadencia o conflicto de recursos?** | Sí (ej. *Entrenar fuerza* es semanal y compite por tiempo). | No, es un hito o paso dentro del camino de la meta padre. |
| **Ejemplo con *Correr 21K*** | *Dormir 7.5h* → *Entrenar fuerza* → *Correr 21K* | Dentro de *Correr 21K*: `Correr 5K` → `Correr 10K` → `Correr 15K` → `Inscribirse` |
| **¿Dónde aparece?** | En la Red Global y en la Vista Enfocada. | Solo dentro de la Vista Enfocada (en la red global la tarjeta solo muestra progreso, ej. `2/4 pasos`). |

---

## Tipos de metas y cadencias

Las personas no solo tienen hábitos semanales o hitos de una sola vez. Para evitar listas cerradas rígidas (sin caer en reglas complejas tipo cron), las metas recurrentes usan un **intervalo simple (`cada N unidad`)**:

| Tipo | Cadencia (`every` + `unit`) | Cuándo se usa | Ejemplo |
|------|-----------------------------|---------------|---------|
| **Finita (`finite`)** | Sin cadencia (cierra una vez) | Proyecto o hito único con condición de cierre. | *Aprobar certificación técnica*, *Fondo de emergencia 6 meses* |
| **Recurrente — Preset Semanal** | `1 week` | Hábitos o rutinas frecuentes. | *Dormir 7.5h*, *Entrenar fuerza* |
| **Recurrente — Preset Mensual** | `1 month` | Compromisos de ciclo mensual. | *Controlar presupuesto*, *Invertir en IBKR* |
| **Recurrente — Preset Trimestral** | `3 months` | Revisiones o metas de mediano plazo. | *Rebalancear cartera*, *Revisión de carrera* |
| **Recurrente — Preset Anual** | `1 year` | Objetivos que se repiten una vez al año. | *Correr una maratón al año*, *Chequeo médico anual* |
| **Recurrente — Personalizada** | `N` + `days \| weeks \| months \| years` | Cualquier ritmo propio (combinable con `targetCount`). | *Cada 2 semanas (quincenal)*, *Cada 6 meses*, *3 veces cada 2 semanas* |

---

## Qué corregir en el Canvas y el Flujo de Creación

Para que construir y leer la red sea cómodo desde el primer uso:

1. **Sin títulos forzados en las filas:** eliminar etiquetas artificiales como *"I Puerto Base"* o *"IV Legado"* que mezclan metas sueltas con cimientos. Agrupar por **ramas/áreas** y alinear cada hijo debajo de su padre.
2. **Conexiones limpias (anti-Obsidian):**
   - `requiere`: siempre visible (esqueleto del árbol).
   - `aporta` y `compite`: visibles al pasar el mouse o seleccionar un nodo (o mediante toggle opcional).
3. **Creación natural desde el grafo:**
   - Botón rápido en cada nodo para **crear una meta dependiente** o **agregar una submeta** sin llenar un modal largo.
   - Corregir el bug actual donde una meta nueva con prerrequisito ya completado nace marcada como `blocked`.
4. **Conexiones editables en el mapa:**
   - Puntos de anclaje más grandes y claros al pasar sobre una tarjeta.
   - Click directo sobre cualquier flecha para cambiar su tipo (`requiere` / `aporta` / `compite`) o eliminarla sin abrir menús ocultos.

---

## Checklist para validar antes de pasar a código

- [ ] ¿Te hace sentido la separación entre **Meta en la red** y **Submeta interna**?
- [ ] ¿Las **3 vistas** (Red Global, Vista Enfocada, Foco del Ciclo) cubren cómo imaginás usar Rumbo?
- [ ] ¿Falta algún tipo de meta o cadencia además de `finita` + `semanal / mensual / trimestral / anual`?

## Próximo paso

Una vez validado este documento, el orden recomendado de implementación es:
1. Actualizar el modelo de dominio en `packages/core` (submetas + cadencias `quarterly`/`annual`).
2. Limpiar el layout del canvas (orden por ramas sin cruces + `aporta`/`compite` bajo foco + sacar títulos artificiales).
3. Mejorar el flujo de creación y edición directa de conexiones + Vista Enfocada con submetas.
4. Retomar las mejoras de `ThemePack` (A + B de [analisis-temas-gentle-shell.md](./analisis-temas-gentle-shell.md)).
