# Rumbo — Modelo de Dominio

Este documento define las entidades, estados, relaciones y reglas de negocio del núcleo de **Rumbo**, de forma independiente a cualquier lenguaje de programación, base de datos o diseño visual.

El dominio combina dos estructuras complementarias:
1. **Un grafo dirigido con conexiones tipadas** (estructura de metas y relaciones).
2. **Un historial de ciclos** (evolución temporal, progreso y diagnóstico sin culpa).

---

## 1. Entidades Principales

| Entidad | Propósito | Campos Mínimos (Obligatorios) | Campos Opcionales |
|---------|-----------|-------------------------------|-------------------|
| **Meta (`Goal`)** | Nodo central del grafo. Representa un objetivo personal finito o recurrente. | `id`, `título`, `tipo` (`finita` \| `recurrente`), `estado` | `etiquetas`, `claridad` (criterio de cumplimiento), `compromiso` (por qué), `plan_si_entonces` (WOOP), `cadencia` (semanal/mensual), `meta_objetivo` (ej. 4/semana), `notas` |
| **Conexión (`Relation`)** | Arista dirigida entre dos metas (`origen → destino`). | `id`, `origen_id`, `destino_id`, `tipo` (`requiere` \| `aporta_a` \| `compite_con`) | `recurso_compartido` (`tiempo` \| `energía` \| `dinero`, cuando `tipo = compite_con`), `nota` |
| **Registro de Ciclo (`CycleLog`)** | Foto de un período concreto (semana o mes) para una meta recurrente. | `id`, `meta_id`, `periodo`, `resultado` (`cumplido` \| `parcial` \| `no_cumplido`) | `progreso` (ej. `3/4`), `diagnostico` (solo si `no_cumplido` o `parcial`) |
| **Diagnóstico (`Diagnosis`)** | Explicación confirmada por el usuario cuando un ciclo no se cumple. | `causa_raiz` (una de las 4 universales) | `meta_bloqueadora_id` (si aplica), `recurso_faltante`, `accion_tomada` (`mantener` \| `recalibrar` \| `pausar` \| `enlazar_bloqueador`), `nota` |
| **Etiqueta (`Tag`)** | Agrupación visual libre (no es una carpeta rígida). | `id`, `nombre`, `color` | Presets iniciales: `Finanzas`, `Salud`, `Estudio`, `Trabajo`, `Personal` (editables) |

---

## 2. Estados de una Meta

Toda meta tiene un **estado propio** y, además, señales derivadas calculadas automáticamente desde el grafo.

### Estados Propios (5 estados)

| Estado | Significado | Aplica a |
|--------|-------------|----------|
| **Bloqueada** | A la espera de que se complete o estabilice al menos una meta previa (`requiere`). | Finita / Recurrente |
| **Activa** | En curso y encaminada. Visible en la vista de foco semanal. | Finita / Recurrente |
| **En riesgo** | Falló uno o más ciclos recientes o el usuario marcó inestabilidad propia. | Finita / Recurrente |
| **Pausada** | Detenida voluntariamente sin penalización para proteger foco o energía. | Finita / Recurrente |
| **Completada** | Condición de cierre alcanzada. | Solo Finita |

### Señales Derivadas (Calculadas por el Grafo — Cero Trabajo Manual)

Para evitar doble trabajo manual y no sobreescribir estados reales, el grafo calcula señales automáticas sobre cada meta:

- **Riesgo heredado:** Si una meta `B` depende de `A` (`A ──requiere──▶ B`) y `A` está `En riesgo` o `Pausada`, `B` muestra una alerta visual de *"cimiento en riesgo"* sin alterar su estado propio. Cuando `A` vuelve a `Activa` o `Completada`, la alerta desaparece sola.
- **Conflicto activo:** Si `A` y `B` están conectadas por `compite_con` y ambas están `Activas` simultáneamente, se muestra un aviso de competencia por recurso (`tiempo`, `energía` o `dinero`).

---

## 3. Tipos de Conexión y Reglas del Grafo

```mermaid
flowchart LR
    Presupuesto["Controlar presupuesto (Recurrente)"] -->|"requiere (DAG)"| IBKR["Invertir en IBKR (Recurrente)"]
    Cocinar["Cocinar en casa (Recurrente)"] -.->|"aporta_a"| Presupuesto
    Cocinar -.->|"aporta_a"| Entrenar["Entrenar fuerza (Recurrente)"]
    Dormir["Dormir 7.5h (Recurrente)"] -->|"requiere (DAG)"| Entrenar
    Dormir x-.-x|"compite_con (tiempo/energía)"| Estudio["Certificación técnica (Finita)"]
```

| Tipo de Conexión | Dirección | Regla de Negocio |
|------------------|-----------|------------------|
| **`requiere`** | `Base → Dependiente` | **Grafo Acíclico Dirigido (DAG):** no se permiten ciclos (`A → B → A`). Si `Base` es finita, desbloquea a `Dependiente` al pasar a `Completada`. Si `Base` es recurrente, la sostiene mientras esté `Activa`. |
| **`aporta_a`** | `Medio → Meta` | Sinergia / multifinalidad. No bloquea ni impide ciclos; sirve para visualizar acciones de alto impacto que empujan varias metas a la vez. |
| **`compite_con`** | `Meta A ↔ Meta B` | Indica competencia por un recurso finito (`tiempo`, `energía`, `dinero`). Ayuda a prevenir visión de túnel y sobrecarga. |

---

## 4. Ciclo de Seguimiento y Diagnóstico sin Culpa

Al cerrar un ciclo (o durante el check-in semanal), el usuario registra el resultado en un toque:

1. **`Cumplido`:** el ciclo se cierra en verde.
2. **`Parcial`:** reconoce avance incompleto (ej. `3/4` sesiones) evitando la trampa binaria de todo-o-nada.
3. **`No cumplido`:** el sistema nunca asume la causa. Solicita confirmar una de **4 causas raíz universales**:

| Causa Raíz | Qué Indica | Acción Sugerida de Recalibración |
|------------|------------|----------------------------------|
| **Olvido / Disparador** | Faltó un recordatorio o momento claro, no capacidad. | Reprogramar ventana o ajustar disparador (sin tocar metas previas). |
| **Bloqueado por otra meta** | Un cimiento o prerrequisito falló. | Seleccionar una meta existente o crear un nuevo nodo base y enlazarlo con `requiere`. |
| **Falta de recurso finito** | Faltó `tiempo`, `energía` o `dinero` en el período. | Revisar conflictos activos (`compite_con`) o pausar un frente temporalmente. |
| **Meta mal calibrada** | El objetivo era irreal o cambió la prioridad. | Ajustar criterio/objetivo, pausar o archivar sin penalización. |

---

## 5. Invariantes del Dominio (Reglas que Nunca se Rompen)

- [ ] No pueden existir ciclos en relaciones de tipo `requiere` (validación DAG obligatoria).
- [ ] Una meta `recurrente` nunca pasa al estado `Completada` (solo puede estar `Activa`, `En riesgo`, `Pausada` o `Bloqueada`).
- [ ] El sistema nunca modifica automáticamente el estado propio de una meta hija por un fallo aguas arriba; solo propaga **riesgo heredado**.
- [ ] El sistema nunca registra un diagnóstico automático sin confirmación explícita del usuario.
- [ ] Las vistas de ejecución diaria/semanal excluyen por defecto metas `Bloqueadas`, `Pausadas` y `Completadas`.

---

## 6. Alcance v1 vs. Expansión Futura

- **En v1 (núcleo):** red de metas, estados, ciclos, check-in semanal y diagnóstico de 4 causas.
- **Fuera de v1 (extensible después):** módulos especializados de detalle diario (ej. registro de series/pesos de gimnasio o contabilidad de gastos hormiga). El diseño modular permitirá conectar extensiones en el futuro sin recargar el núcleo inicial.

---

## Próximo Paso

Definir la **Arquitectura Técnica y Alcance del MVP** (plataforma objetivo, stack tecnológico y primer corte funcional construible).
