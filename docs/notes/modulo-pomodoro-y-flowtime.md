# Módulo de Foco: Pomodoro y Flowtime

Documento de diseño para el instrumento de foco profundo en Rumbo.

## Principios rectores

1. **Dominio separado de la carátula:** el valor del Pomodoro está en el contrato de atención con una sola tarea, el registro de interrupciones y la calibración *estimado vs. real*. El reloj es una carátula física intercambiable sobre el mismo motor.
2. **Revelación progresiva (*Progressive Disclosure*):** la pantalla inicial debe ser un santuario minimalista, nunca un formulario. Al abrir, solo se ve el instrumento protagonista, una línea sutil opcional de tarea y el botón principal (`Empezar`). Modos avanzados (`25/5`, `50/10`, `90/20`, `Flowtime`), apariencia, sonido y diagnóstico viven ocultos detrás de controles discretos.
3. **Respeto a la atomicidad en Pomodoro:** la duración se elige **antes** de iniciar. Mientras un bloque Pomodoro está corriendo **no se puede pausar ni arrastrar el tiempo**; si se interrumpe, se anula de forma honesta (no suma `X`, pero guarda el motivo).
4. **Identidad acústica por instrumento:** cada instrumento físico tiene su sonido mecánico propio (por ejemplo, el golpe seco y resonante de placa abatible en el *Flip Clock*, o sonido sutil de arena en el reloj de arena), separado de:
   - **Sonido ambiente de fondo** (lluvia, ruido marrón, bosque, chimenea, música).
   - **Señal de cierre de bloque** (campana o cuenco sobrio).

---

## Capacidades avanzadas nativas (inspiradas en referencias tipo Pomofox, sin paywall)

Todas estas funciones se integran de forma nativa en Rumbo, reveladas progresivamente solo cuando el usuario las abre:

- **Estilos de reloj físicos intercambiables:** comenzando por **Flip Clock** (instrumento principal en pulido) y expandible a otros instrumentos probados en `prototypes/instrumentos/`.
- **Atmósferas y fondos propios (`ThemePack` + `AmbientLayer`):** integración directa con los temas de producción de Rumbo (`apps/web/public/themes/`).
- **Paletas y tipografías personalizables** acordes al tema activo.
- **Sonidos ambiente de fondo** (ruido marrón, lluvia suave, bosque, chimenea) y reproducción de playlists (YouTube/música).
- **Sonidos mecánicos y alarmas de cierre** acordes a cada instrumento.
- **Indicadores visuales de ciclo / marcas `X`** adaptados al estilo del tema.
- **Reloj flotante y modo Picture-in-Picture (PiP)** para mantener el bloque visible sobre otras ventanas.
- **Auto-ocultamiento por inactividad (*Zen Idle*):** tras unos segundos sin mover el cursor ni hacer scroll durante el foco, todos los controles se desvanecen dejando solo la tarea y el reloj.
- **Diagnóstico y estadísticas reales de foco:** *estimado vs. real*, tiempo de foco íntegro, proporción de interrupciones **internas vs. externas**, bandeja de estacionamiento y bloques anulados como dato honesto.

---

## Modos soportados

| Modo | Comportamiento del reloj | Descanso | Regla de corte |
|---|---|---|---|
| **25 / 5** *(defecto)* | Cuenta regresiva (25 min) | 5 min corto · 15 min largo cada 4 | Bloque indivisible (sin pausa; anular no suma `X`) |
| **50 / 10** | Cuenta regresiva (50 min) | 10 min corto · 20 min largo cada 4 | Bloque indivisible (sin pausa; anular no suma `X`) |
| **90 / 20** | Cuenta regresiva (90 min) | 20 min corto · 30 min largo cada 4 | Bloque indivisible (sin pausa; anular no suma `X`) |
| **Flowtime** | Cuenta progresiva desde `00:00` | Proporcional al foco (~1/5) | Sin corte fijo: el usuario cierra cuando cae la atención |

---

## Flujo completo de una sesión

1. **Entrada limpia (sin formulario):** el reloj aparece listo (`25:00`). Opcionalmente el usuario toca la línea sutil para declarar su tarea (o elige una con estimación desde el drawer de Tareas) y pulsa **Empezar**.
2. **Bloque de foco:** la duración queda bloqueada; los controles se ocultan tras inactividad (*Zen Idle*). Permite capturar interrupciones **Interna / Externa** sin frenar el reloj (caen a la *Bandeja de estacionamiento*). En Pomodoro solo existe **Anular** con motivo honesto; en Flowtime existe **Terminar → Descanso**.
3. **Descanso (corto, largo cada 4 o proporcional):** cambio sutil de atmósfera, marca automática de una `X` válida, recordatorio sobrio de descanso real lejos del móvil y acceso rápido a la bandeja de estacionamiento.
4. **Diagnóstico y revisión:** consulta bajo demanda de *estimado vs. real*, ratio de interrupciones internas vs. externas, ítems estacionados (pasar a tarea o descartar) y bloques anulados.
