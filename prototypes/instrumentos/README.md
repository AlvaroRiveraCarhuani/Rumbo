# Instrumentos Físicos — Estándar de Diseño

Cada archivo en este directorio representa **un único objeto físico interactivo** (cronómetro, reloj de arena, dial mecánico, flip clock, manómetro, etc.) que el usuario puede abrir y evaluar de forma aislada en el navegador.

## Referencias obligatorias de calidad

Antes de diseñar o construir un instrumento nuevo, inspeccionar el nivel de acabado de los existentes:

- `cronometro-clasico.html` — Relojería mecánica analógica (esfera detallada, sub-esfera, manecillas con sombra, materiales metálicos y profundidad).
- `cronometro-deportivo.html` — Cronógrafo digital físico (carcasa moldeada, pantalla LCD de 7 segmentos con segmentos fantasma, cordón con física Verlet).
- `cronometro-moderno.html` — Diseño industrial minimalista contemporáneo (estética Braun / Dieter Rams / Apple Clock, superficies mate sin neón, tipografía precisa).

## Reglas para agentes al crear un instrumento nuevo

1. **Un objeto por archivo:** no incluir drawers de tareas, estadísticas ni formularios complejos. Solo el objeto protagonista, sus controles físicos naturales y un selector discreto de fondo/variante (por ejemplo `Atelier`, `Cartografía`, `Oscuro`).
2. **Calidad de objeto físico, nunca ícono plano:** prohibido entregar SVG planos de 20 líneas tipo clipart. Cada material (vidrio, latón, madera, aluminio anodizado, plástico mate, papel/placas) debe tener capas de iluminación, reflejos especulares, sombras de contacto y volumen real.
3. **Movimiento y física creíbles:** las animaciones deben responder a mecánica real (inercia, gravedad, caída de arena, golpe de placa abatible, barrido de aguja, clic táctil).
4. **Cero dependencias externas pesadas:** HTML/CSS/SVG/Canvas/JS autocontenido, listo para abrir con doble clic.
5. **Integración futura limpia:** separar el estado del tiempo (motor) del render visual del objeto, para poder portar el componente a `apps/web` sin reescribir la lógica.
6. **Verificación visual obligatoria (render + inspección):** nunca dar por terminado un instrumento físico solo validando sintaxis JS. Renderizarlo en navegador headless (Chromium/Playwright), inspeccionar capturas en distintos estados/fondos (claro y oscuro) y corregir defectos de recorte, contraste o textura antes de entregarlo.

## Contrato de entrega para portar a `apps/web`

Cuando un agente implemente estos instrumentos en producción (`apps/web/src/modules/focus/` o similar), debe respetar este contrato:

- **Separación Motor ↔ Carátula:** cada instrumento se porta como componente presentacional puro que recibe `{ mode, durationSec, remainingSec, elapsedSec, running, edition, soundEnabled }` y expone callbacks mínimos (`onStart`, `onAnnul`, `onFinishFlowtime`, `onSetDurationBeforeStart`). Nunca acoplar persistencia ni tareas dentro del reloj.
- **Revelación progresiva (*Progressive Disclosure*):** el escenario de foco muestra solo el instrumento protagonista y la acción mínima (`Empezar` o `Anular`). Configuración, ediciones, formato (`25/5`, `50/10`, `90/20`, `Flowtime`) y diagnóstico viven en popovers/drawers discretos, con *Zen Idle* (ocultar controles tras ~3.5 s de inactividad durante el foco).
- **Atomicidad Pomodoro:** nunca permitir pausar ni arrastrar la duración mientras un bloque Pomodoro está corriendo. Solo en `Flowtime` existe cierre libre (`Terminar bloque`).
- **Acústica propia por instrumento:**
  - `flip-clock.html` (`SF-04`): golpe mecánico de placa en 3 capas (pestillo + impacto PVC + resonancia de chasis, por defecto solo al cambiar el minuto).
  - `reloj-arena.html` (`HG-25`): física real de autómata celular de granos + susurro mineral continuo de arena + cuenco resonante al asentarse el último grano (giro de 180° solo al completar bloque, nunca manual a mitad de foco).
  - `dial-braun.html` (`DN-60`): trinquete mecánico al girar antes de iniciar (bloqueado en marcha) + pulso suave al cambiar de minuto + alarma triple estilo Braun.

