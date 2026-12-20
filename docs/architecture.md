# Rumbo — Arquitectura Técnica y Plan del MVP

Este documento define la estructura técnica, el stack elegido y el orden de implementación para **Rumbo v1**.

La decisión central es aislar el dominio en un paquete de **TypeScript puro (`packages/core`)** sin dependencias de frameworks ni bases de datos, permitiendo servir primero una **Web App *mobile-first* (PWA)** sincronizada y abrir la puerta a futuros clientes (React Native/Expo o Tauri) o módulos adicionales sin reescribir la lógica de negocio.

---

## 1. Estructura del Monorepo

```text
Rumbo/
├── docs/                  # Fundamentos, modelo de dominio y arquitectura
├── prototypes/            # Wireframes y experimentos desechables
├── packages/
│   └── core/              # Dominio puro en TypeScript + tests unitarios (Vitest)
├── apps/
│   ├── api/               # Backend HTTP (Hono) + SQLite (Drizzle ORM)
│   └── web/               # Frontend React + Vite + Tailwind + React Flow (PWA)
├── package.json           # Scripts raíz y configuración de npm workspaces
└── tsconfig.base.json     # Configuración estricta compartida de TypeScript
```

---

## 2. Stack Tecnológico (v1)

| Capa | Tecnología | Por Qué se Elige |
|------|------------|------------------|
| **Núcleo (`packages/core`)** | TypeScript estricto + Vitest | Cero dependencias externas. Valida invariantes del grafo (DAG), calcula riesgo heredado y conflictos, y se reutiliza en cualquier cliente. |
| **API (`apps/api`)** | Node.js + Hono + Drizzle ORM + SQLite | Tipado fuerte, liviano y sin infraestructura pesada para empezar. Permite sincronizar PC y celular desde el día 1 y migrar luego a PostgreSQL/Turso con cambios mínimos. |
| **Web / Móvil (`apps/web`)** | React + Vite + Tailwind CSS + React Flow (`@xyflow/react`) + PWA | Interfaz *mobile-first* instalable en el teléfono y amplia en escritorio. React Flow resuelve el lienzo interactivo del mapa (*Tech Tree*). |
| **Gestor de paquetes** | npm workspaces (incluido con Node 22) | Monorepo estándar sin dependencias globales adicionales. |

---

## 3. Reglas de Dependencia (Arquitectura Limpia)

```mermaid
flowchart TD
    Web["apps/web (React + React Flow + PWA)"] --> Core["packages/core (Dominio puro TS)"]
    Api["apps/api (Hono + Drizzle + SQLite)"] --> Core
```

- `packages/core` **nunca** importa código de `apps/web`, `apps/api`, React ni Drizzle.
- Toda validación de invariantes (ciclos en `requiere`, estados válidos por tipo de meta, causas de diagnóstico) se ejecuta en `packages/core`.
- Las extensiones futuras (ej. módulo de rutinas o gastos) se conectarán como paquetes separados apoyados sobre `packages/core`.

---

## 4. Orden de Implementación del MVP

1. **Corte 1 — `packages/core`:** entidades tipadas, grafo DAG, cálculo de riesgo heredado y conflictos activos, ciclos y diagnóstico de 4 causas + suite de tests unitarios.
2. **Corte 2 — `apps/api`:** esquema SQLite con Drizzle (`goals`, `relations`, `cycle_logs`, `tags`) y endpoints REST conectados a `packages/core`.
3. **Corte 3 — `apps/web`:** identidad visual propia + vistas *mobile-first* (*Tu Semana*, *Crear Meta*, *Diagnóstico sin Culpa* y *Mapa Tech Tree* en React Flow) + manifest PWA.

---

## Próximo Paso

Construir y verificar el **Corte 1 (`packages/core`)** con pruebas unitarias sobre cada invariante del modelo de dominio.
