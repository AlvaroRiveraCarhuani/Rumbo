# Prototipos de Rumbo

Este directorio es el laboratorio de diseño interactivo de Rumbo. Todo lo que vive aquí es independiente de `apps/web` y puede abrirse directamente en el navegador.

> Nota: los temas visuales de producción (`ThemePack`) NO viven aquí; sus assets reales y reglas están en `apps/web/public/themes/`.

## Estructura

- `instrumentos/` — **1 archivo = 1 objeto físico** (cronómetros, relojes, diales, manómetros). Cada instrumento se diseña, pule y prueba de forma aislada antes de integrarse en un módulo. Leer `instrumentos/README.md` antes de crear uno nuevo.
- `modulos/` — Pantallas y flujos completos en diseño activo que integran uno o más instrumentos (por ejemplo `modulos/foco/`).
- `exploraciones/` — Experimentos visuales transversales (laboratorio de temas, capas de enfoque, pruebas de atmósfera).
- `completados/` — Prototipos ya aprobados o graduados a `apps/web` que se conservan como referencia visual. No son trabajo activo.
- `assets/` — Imágenes de apoyo usadas por prototipos (referenciar con ruta relativa según profundidad, ej. `../assets/...`).

## Ciclo de vida de un prototipo

1. **En diseño:** nace en `instrumentos/` (si es un objeto físico) o en `modulos/<nombre>/` (si es un flujo/pantalla).
2. **Graduado a producción:** una vez implementado en `apps/web`, el prototipo aprobado pasa a `completados/` como referencia.
3. **Descartado:** los borradores o variantes que no gustaron o quedaron obsoletos **se eliminan directamente** (Git conserva el historial si alguna vez hace falta).

## Regla de oro para agentes

Nunca mezclar el diseño visual de varios instrumentos nuevos dentro de un solo archivo de layout. Primero se crea cada instrumento como prototipo standalone en `instrumentos/` con el estándar definido en `instrumentos/README.md`, y recién cuando el usuario aprueba el objeto se integra en `modulos/`.
