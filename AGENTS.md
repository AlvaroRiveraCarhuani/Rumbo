# Rumbo — Guía para Agentes

Rumbo es un monorepo con arquitectura hexagonal para gestión de metas personales como grafo de dependencias:

- `packages/core/` — Dominio puro, reglas y casos de uso (`@rumbo/core`).
- `apps/api/` — Backend HTTP y persistencia SQLite (`@rumbo/api`).
- `apps/web/` — Frontend React + Vite + ReactFlow (`@rumbo/web`).
- `docs/` — Fundamentos de producto (`docs/foundations.md`), arquitectura y notas de diseño (`docs/notes/`).
- `prototypes/` — Laboratorio de prototipos HTML interactivos antes de pasar a `apps/web`.

## Cierres inmediatos de capas temporales (regla de UI)

Toda capa temporal (menú, popover, dropdown, panel lateral, drawer o modal) debe cerrarse al hacer clic fuera y con `Escape`.
Usar el hook `useDismiss` de `apps/web/src/hooks/use-dismiss.ts` y no sumar listeners manuales `mousedown`/`keydown`:

```tsx
useDismiss(open, () => setOpen(false), [wrapperRef]);
```

- Pasar un ref por cada elemento de la capa (incluido el botón que la abre) para que el disparador solo haga toggle.
- Para modales, pasar el ref del diálogo; el fondo del portal cuenta como clic fuera.
- Para cerrar solo con `Escape`, usar `{ outside: false }`; para cerrar solo con clic fuera, usar `{ escape: false }`.
- Ejemplos: `ExerciseModuleView.tsx`, `StopwatchTakeover.tsx`, `SettingsModal.tsx`, `GlobalDependenciesBar.tsx`, `GoalWorkspaceView.tsx`, `FocusModuleView.tsx`.

## Enrutamiento de reglas locales (leer SOLO cuando aplica)

- **Prototipos (relojes, instrumentos, layouts o módulos nuevos):** leer primero `prototypes/README.md` y el `README.md` de la subcarpeta correspondiente (por ejemplo `prototypes/instrumentos/README.md`).
- **Temas visuales de producción (`ThemePack`):** los assets reales viven en `apps/web/public/themes/` (NO en `prototypes/`). Leer `apps/web/public/themes/reglas-diseno-temas.md` antes de crear o modificar un tema. Los temas nuevos se diseñan con los conectores de diseño **drawing**, **Penpot** y **Blum Studio** (flujo obligatorio en §7 de esas reglas).
- **Observaciones de uso real:** seguir el protocolo en `docs/observaciones/README.md`.
