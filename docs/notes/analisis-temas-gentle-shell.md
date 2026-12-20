# Qué aprender del sistema de temas de `gentle-shell-gpui` para Rumbo

`gentle-shell-gpui` es una aplicación de escritorio en Rust (otro mundo distinto al nuestro), pero su sistema de temas está diseñado con mucho cuidado. Este documento traduce las **5 ideas útiles** de su código a lenguaje claro para decidir qué adaptar a los `ThemePack` de Rumbo (`apps/web/src/themes/types.ts`).

---

## Resumen rápido

| # | Idea | Problema que resuelve en Rumbo | Prioridad sugerida |
|---|------|--------------------------------|--------------------|
| 1 | **Colores base vs. decoraciones** | Poder apagar animaciones/fondos sin romper el tema, y crear temas nuevos con solo 3 colores. | Alta |
| 2 | **Contraste automático (WCAG AA)** | Evitar que el texto de los nodos quede ilegible encima de mapas o fotos. | Alta |
| 3 | **Fondo compuesto por capas** | Hacer que el fondo se sienta vivo (imagen + velo + partículas) y dejar que el usuario suba su propia foto. | Media |
| 4 | **Fondo que reacciona a la app** | Hacer que el mundo del tema refleje el progreso real del Árbol Tecnológico. | Baja (futuro) |
| 5 | **Temas como paquetes portables** | Permitir importar o compartir temas en un solo archivo sin tocar código. | Baja (futuro) |

---

## 1. Separar "colores base" de "mundo visual" (y derivar el resto)

### El problema
Hoy, crear un tema nuevo suele exigir definir decenas de colores a mano (bordes, texto apagado, selección, superficies). Además, si el usuario quiere una interfaz sin distracciones, hay que apagar el fondo y las animaciones sin romper los colores.

### Cómo lo hace `gentle-shell-gpui`
- Un tema mínimo solo necesita **3 colores**:
  - `bg` (fondo principal)
  - `text` (texto principal)
  - `accent` (color de acento)
- Todos los demás tonos (`muted`, `border`, `raised`, `selection`) se **calculan mezclando esos 3 colores** automáticamente. Si el creador quiere ajustar alguno a mano, puede sobrescribirlo.
- El fondo decorativo (imagen, movimiento, partículas) es completamente opcional y tiene un interruptor global (`shown` / `hidden`). Si se apaga, la app conserva la paleta y descarta todo lo decorativo.

### Cómo aplicaría en Rumbo
Cada `ThemePack` tendría un núcleo mínimo de colores + una capa opcional de mundo. El botón de "modo foco" o "sin decoraciones" podría apagar fondo y partículas en cualquier tema sin código especial por tema.

---

## 2. Contraste garantizado por código (legibilidad obligatoria)

### El problema
En Rumbo, los nodos y etiquetas flotan sobre fondos ilustrados (como el mapa de *Cartografía*). Si alguien diseña un tema con colores bonitos pero poco contraste, el usuario no puede leer sus metas.

### Cómo lo hace `gentle-shell-gpui`
- Antes de pintar la interfaz, el sistema mide la relación de contraste entre texto y fondo.
- Si un color de texto cae por debajo del estándar de legibilidad (**4.5:1** para texto normal, **3:1** para elementos de interfaz), el código lo aclara u oscurece automáticamente lo justo hasta que sea legible.
- Además, incluye pruebas automatizadas que verifican todos los temas contra fondos extremos (negro puro, blanco puro, colores brillantes).

### Cómo aplicaría en Rumbo
Una función pequeña en `apps/web/src/themes/` que valide o ajuste los tokens de cada tema, acompañada de un test automatizado que falle si un tema nuevo rompe la legibilidad.

---

## 3. Fondo compuesto por capas + foto propia del usuario

### El problema
Un fondo que es solo "una imagen" o "un gradiente" suele tener dos extremos malos: o queda plano y aburrido, o la imagen es tan cargada que compite visualmente con los nodos del árbol.

### Cómo lo hace `gentle-shell-gpui`
En lugar de una sola capa, el fondo se arma como un sándwich de 4 capas de abajo hacia arriba:

```text
┌──────────────────────────────────────────────────────────┐
│  4. Capa ambiental (partículas, brillos, clima suave)    │
├──────────────────────────────────────────────────────────┤
│  3. Velo central (calma el centro; bordes quedan vivos)  │
├──────────────────────────────────────────────────────────┤
│  2. Imagen o textura (ajuste, oscurecido, movimiento)    │
├──────────────────────────────────────────────────────────┤
│  1. Cielo / gradiente base (color de respaldo)           │
└──────────────────────────────────────────────────────────┘
```

Conceptos clave que usan en la capa 2 y 3:
- **`dim`**: cuánto se oscurece la imagen hacia el color `bg` del tema.
- **`veil` (velo)**: una capa suave que calma la zona central donde están los datos, dejando los bordes más vistosos.
- **`camera` (efecto Ken Burns)** y **`parallax`**: un zoom/paneo muy lento (ciclos de 60–180 segundos) o un desplazamiento mínimo con el mouse para dar sensación de profundidad sin marear.
- **`customBackground`**: el usuario puede elegir su propia imagen de fondo manteniendo los colores y las partículas del tema activo.

### Cómo aplicaría en Rumbo
En vez de `kind: 'image' | 'gradient'`, el fondo de un `ThemePack` puede describir estas capas de forma declarativa (gradiente base + imagen opcional + velo + capa ambiental), y sumar después la opción de que el usuario ponga su propia foto detrás del Tech Tree.

---

## 4. Animaciones que reaccionan al estado real de la app

### El problema
Las animaciones puramente decorativas a veces se sienten desconectadas de lo que el usuario está haciendo.

### Cómo lo hace `gentle-shell-gpui`
Las escenas animadas reciben datos simples del estado actual de la app (por ejemplo, cuánto contexto está usando una conversación) y cambian suavemente en respuesta.

### Cómo aplicaría en Rumbo
La capa ambiental (`AmbientLayer`) podría recibir un resumen liviano del árbol, por ejemplo:
- Porcentaje de metas completadas.
- Cantidad de metas activas hoy.
- Un destello breve al completar una meta o desbloquear un nuevo tier.

No hace falta implementarlo ahora, pero conviene dejar la puerta abierta en la firma del componente (`AmbientLayerProps`).

---

## 5. Temas como paquetes portables (futuro)

### El problema
Si un tema está hardcodeado en TypeScript, solo un desarrollador puede crear o compartir uno nuevo.

### Cómo lo hace `gentle-shell-gpui`
Cada tema vive en un archivo JSON más sus assets (imagen/escena) y la app puede exportarlo e importarlo como un solo paquete compartible.

### Cómo aplicaría en Rumbo
Para una etapa futura: separar los datos del tema (colores, nombres de tiers, configuración de fondo) en un formato JSON validable, de modo que más adelante los usuarios puedan crear y compartir sus propios mundos.

---

## Qué NO copiar de `gentle-shell-gpui`

| Qué tienen ellos | Por qué NO sirve para Rumbo |
|------------------|-----------------------------|
| Motor de escenas en QuickJS (JS embebido dentro de Rust) | En web ya corremos en el navegador: CSS, SVG y Canvas son nativos y mucho más simples. |
| Efectos de píxeles por polígonos (`flow`, `sway` en CPU) | Demasiado costoso y complejo para mantener en una app web. |
| Tabla de 16 colores ANSI y esquema de Pi | Específico de terminales; Rumbo no es una terminal. |

---

## Próximo paso sugerido

Elegir **una sola cosa** para bajar a código primero (sin mezclar todo a la vez):

- [ ] **Opción A:** Mejorar `ThemePack` con derivación de colores + validación de contraste (Ideas 1 y 2).
- [ ] **Opción B:** Reestructurar el fondo en capas (`sky` + `image` + `veil` + `AmbientLayer`) (Idea 3).
- [ ] **Opción C:** Solo leer esto con calma y decidir qué descartar antes de tocar código.
