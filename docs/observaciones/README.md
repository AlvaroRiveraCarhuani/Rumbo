# Protocolo de Observaciones de Uso Real

Este directorio guarda notas reales de uso y pruebas de Rumbo para mantener continuidad entre sesiones y agentes.

## Cómo funciona

1. **Captura libre (usuario):** Crea o edita un `.md` en esta carpeta y escribe tus observaciones tal como salen (sin perder tiempo formateando). Las capturas de pantalla van en `imagenes/` (ignorada en Git para no inflar el repositorio).
2. **Triage y checklist (agente):** Cuando revisamos un archivo de observaciones, el agente:
   - Agrega un bloque corto al inicio con el estado actual: `pendiente` | `en progreso` | `resuelto`.
   - Conserva el texto original del usuario sin borrarlo.
   - Agrega al final una sección `## Checklist de trabajo` con las tareas concretas derivadas y el hash del commit o evidencia cuando cada punto queda resuelto.
3. **Cierre:** Cuando todos los puntos están verificados, el encabezado cambia a `Estado: resuelto` para que ninguna sesión futura vuelva a tratar esa observación como pendiente.
