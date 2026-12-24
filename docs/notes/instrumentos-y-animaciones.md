# Instrumentos táctiles y animaciones en Rumbo

Principio guía: cada animación o instrumento físico debe responder a un evento o necesidad real del dominio, evitando ruido visual o gamificación punitiva.

## 1. Instrumentos táctiles por tipo de meta *(foco actual)*

Extender la línea de los cronómetros prototipados (`prototypes/cronometro-clasico.html`, `cronometro-deportivo.html`, `cronometro-moderno.html`) hacia instrumentos físicos reutilizables según el dominio de la meta:

- **Reloj de Deep Work / Pomodoro mecánico**: dial físico (estilo temporizador Braun o reloj de arena) para metas de estudio, lectura o foco profundo.
- **Manómetro / dial analógico de avance**: indicador de progreso físico para metas finitas o financieras (fondo de emergencia, metas de ahorro).
- **Selector táctil de energía / check-in**: perilla o brújula simple para registrar el estado del ciclo en un toque, sin formularios extensos.

## 2. Animaciones con significado en el Grafo (Árbol Tecnológico)

Evolucionar más allá de las capas ambientales de fondo (`AmbientLayer`) para animar transiciones de estado del grafo:

- **Pulso de desbloqueo**: al completar un prerrequisito, un pulso recorre la arista e ilumina las metas recién desbloqueadas.
- **Señal de mantenimiento / decaimiento**: respiración lenta o pérdida sutil de saturación en nodos base (sueño, ejercicio, presupuesto) que llevan tiempo sin mantenimiento, sin alertas punitivas.
- **Inmersión al Workspace**: transición espacial suave al entrar desde un nodo del grafo hacia `GoalWorkspaceView`.

## 3. Feedback físico en Progreso y Marcas Clave

- **Sello temático al superar un PR** (`BenchmarksSection`): feedback sobrio adaptado al `ThemePack` activo (sello de lacre en *Cartografía*, runa en *Medieval*, destello preciso en *Atelier*).
- **Trazado animado del recorrido** (`ProgressSection`): dibujo progresivo del camino 2.5D y de la curva de tendencia al registrar una nueva entrada.
