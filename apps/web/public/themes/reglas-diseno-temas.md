# Reglas para diseñar un mundo (tema) de Rumbo

Estas reglas se aplican cada vez que el usuario pide un tema o mundo nuevo para Rumbo
(por ejemplo: medieval, pirata, espacial, selva, cibernético, etc.).

Antes de tocar el código de la app, el tema se presenta como una **hoja de diseño**
en `apps/web/public/themes/<slug>/design.html` para que el usuario lo valide.

Desde diciembre de 2026, todo tema nuevo se diseña con las herramientas conectadas de
diseño (**drawing**, **Penpot** y **Blum Studio**). El flujo obligatorio está en §7.

---

## 1. Estructura de archivos por tema

Cada mundo incluye obligatoriamente **dos estéticas completas**: **Modo Claro (día)** y
**Modo Oscuro (noche)**, con su propio fondo, paleta y atmósfera — nunca un simple
cambio de inversión de colores.

```text
apps/web/public/themes/<slug>/
├── design.html          # Hoja de diseño interactiva (con selector Claro / Oscuro)
├── bg-light.svg         # Fondo de día / modo claro (SVG, JPG o WebP propio)
├── bg-dark.svg          # Fondo de noche / modo oscuro (estética nocturna distinta)
└── icons/
    ├── brand.svg        # Marca principal del mundo
    ├── <categoria>-1.svg
    ├── <categoria>-2.svg
    └── ...
```

- Cada icono vive en **su propio archivo SVG** dentro de `icons/`.
- El HTML usa rutas relativas (`./bg-light.svg`, `./bg-dark.svg`, `./icons/...`) para que
  funcione servido desde `apps/web/public/`.
- No se implementa el tema en `apps/web/src/themes/` hasta que el usuario valide la hoja
  en ambos modos (claro y oscuro).

---

## 2. Doble modo obligatorio: Claro (día) y Oscuro (noche)

Un tema **NO está completo** si solo tiene modo claro o solo modo oscuro.

- **Estética diferenciada:** el modo claro y el modo oscuro representan dos momentos o
  atmósferas distintas del mismo mundo.
  - *Ejemplo (Medieval):* día soleado de pergamino cálido, estandartes y polvo dorado en
    el aire vs. noche de cielo estrellado, fogatas del campamento encendidas, luna y brasas
    flotando.
- **Dos fondos independientes:** `bg-light.*` y `bg-dark.*` deben dibujarse/generarse por
  separado para que cada modo se sienta auténtico.
- **Dos paletas de tokens CSS:** definir todos los colores (fondo, superficies, texto,
  primario, acento, bordes y estados semánticos) para ambos modos.
- **Contraste garantizado:** el texto principal sobre tarjetas y paneles debe mantener
  al menos **4.5:1 (WCAG AA)** y los elementos de interfaz/bordes **3:1** en ambos modos.
- **Animación coherente con el modo:** las partículas, brillos o halos deben adaptar su
  color y carácter al pasar de claro a oscuro, y las partículas deben tener la forma de
  algo propio del mundo (ver §3).

---

## 3. Catálogo obligatorio de iconos (2 variantes por categoría)

Todos los iconos deben pertenecer 100 % al universo del tema (nada de iconos ajenos al
mundo) y cubrir tanto metas comunes como metas menos habituales.

**Regla de 2 variantes:** cada categoría debe tener **exactamente 2 iconos distintos**
para dar variedad visual cuando el usuario tiene varias metas en la misma área y permitir
asignación más precisa según el título de la meta.

### A. Marca del mundo (1 icono)
- `brand.svg`: emblema principal del mundo junto al nombre "Rumbo".

### B. Categorías principales — metas comunes (6 categorías × 2 = 12 iconos)

| Categoría | Variante 1 (enfoque A) | Variante 2 (enfoque B) |
|-----------|------------------------|------------------------|
| **Salud y cuerpo** | Fuerza / deporte / entrenamiento | Descanso / sueño / recuperación |
| **Alimentación y bienestar** | Cocina / nutrición | Hidratación / cuidado físico |
| **Finanzas y dinero** | Presupuesto / ahorro | Inversión / patrimonio |
| **Estudio y aprendizaje** | Libros / cursos / teoría | Idiomas / práctica / certificación |
| **Trabajo y carrera** | Proyecto / portafolio / oficio | Liderazgo / crecimiento / rol |
| **Hábitos y disciplina** | Constancia / rutina diaria | Enfoque / orden / precisión |

### C. Categorías extra — metas menos comunes (6 categorías × 2 = 12 iconos)

| Categoría | Variante 1 (enfoque A) | Variante 2 (enfoque B) |
|-----------|------------------------|------------------------|
| **Viajes y aventura** | Expedición / destino | Mapa / cultura / exploración |
| **Creatividad y arte** | Escritura / dibujo / diseño | Música / artesanía / creación |
| **Relaciones y comunidad** | Familia / amigos / vínculo | Mentoría / ayuda / comunidad |
| **Hogar y vida personal** | Hogar / orden / espacio | Trámites / mantenimiento / gestión |
| **Mente y calma** | Meditación / reflexión | Ocio sano / lectura libre / desconexión |
| **Fallback (meta genérica)** | Meta finita / hito único | Meta recurrente / ciclo continuo |

**Total mínimo por mundo:** `1 marca + 24 iconos de metas = 25 archivos SVG`.

### Reglas técnicas de los SVG
- Lienzo `24×24`, `fill="none"`, `stroke="currentColor"`, `stroke-width="1.7"`, puntas y
  uniones redondeadas (`stroke-linecap="round"`, `stroke-linejoin="round"`).
- Usar `currentColor` (o variables compatibles) para que **el mismo SVG se lea perfecto
  tanto en modo claro como en modo oscuro**.
- Un archivo por icono, nombres en minúsculas y con guiones (sin espacios ni tildes).
- Dibujados a mano para el mundo: no reutilizar iconos de otro tema.
- Incluir en la hoja la **tabla de reglas de asignación** (palabras clave / etiqueta /
  tipo de meta → cuál de las 2 variantes se elige).

---

## 4. Secciones obligatorias de `design.html`

La hoja debe incluir un **botón global `Claro / Oscuro`** siempre accesible (ej. fijo en
la cabecera) que cambie toda la hoja en vivo entre ambos modos, y presentar estas
secciones en orden:

1. **Cabecera**
   - Nombre del mundo, subtítulo breve, marca (`brand.svg`) y logo "Rumbo".
   - Selector interactivo **Modo Claro (día) / Modo Oscuro (noche)**.
2. **Fondos (Día y Noche)**
   - Vista previa del fondo activo con el velo central que calma la lectura.
   - Mini comparativa lado a lado (Claro vs. Oscuro) para ver ambas atmósferas.
3. **Fondo animado (en vivo — elementos propios del mundo)**
   - **Prohibido limitarse a "puntitos flotando + zoom".** La animación debe dar vida
     a **elementos propios del universo del tema** (mínimo **2 a 3 elementos vivos**
     animados en SVG/CSS/JS), adaptados al modo **Claro** y **Oscuro**.
   - *Ejemplos según el mundo:*
     - *Iluminati:* ojos que parpadean (se abren y cierran con pausa natural), sellos
       o ruedas que rotan despacio, rayos de la pirámide que pulsan.
     - *Astral:* rueda zodiacal rotando, estrellas fugaces ocasionales, constelaciones
       que parpadean suave, anillo del planeta oscilando.
     - *Medieval:* nubes pasando lento por el cielo de día; de noche, las fogatas del
       campamento titilando junto a las casas de la aldea y brasas subiendo.
   - **Control de ubicación (obligatorio):** la animación debe integrarse con el fondo, sin
     chocar con lo que ya está dibujado.
     - Si el fondo ya tiene el elemento (rueda zodiacal, constelación, fogata de la aldea,
       montura, etc.), la animación se alinea con ese dibujo en la misma posición.
     - Si el elemento no existe en el fondo, solo se usa una zona libre: cielo, esquinas o
       bordes. Nunca se dibuja un banderín encima de una brújula o un castillo, ni una torre
       encima de otra.
     - Cada elemento animado debe leerse claro por sí solo. Si una llama parece una hoja o
       una bandera tapa la brújula, el elemento no sirve: se cambia de diseño o de sitio.
     - La vista en vivo no lleva zoom ni desplazamiento del fondo si eso desalinea los
       elementos animados respecto a los dibujos fijos.
   - Las partículas son solo un **complemento opcional**, nunca la única animación.
   - **Partículas propias del mundo (obligatorio si hay partículas):** cada partícula debe
     ser alguien o algo del universo del tema, nunca una bolita genérica de luz. Pregunta
     "¿qué cae, flota o sube en este mundo?" y dibuja exactamente eso: forma, dirección,
     movimiento y color.
     - *Ejemplos:* Drácula → gotas de sangre que caen desde arriba; Astral → estrellas de
       cuatro puntas que suben girando; Medieval → polvo dorado de día y brasas que suben
       de la fogata de noche; Iluminati → chispas de luz que suben.
     - La forma se hace con CSS (`border-radius: 50% 50% 50% 0` + rotación en los
       `@keyframes` para una gota, `clip-path` para una estrella, etc.) o con un SVG de
       máscara; nunca con un simple círculo cuando el mundo pide otra cosa.
     - El color y la dirección cambian con el modo (Claro / Oscuro), igual que el resto
       de la animación.
     - El deslizador (0–80) regula cuántas partículas hay; la forma no cambia con el
       deslizador.
   - Botón **"Animado: ON / OFF"** que pausa todas las animaciones (elementos del mundo
     y partículas) para comprobar el modo estático.
   - Deslizador de intensidad/partículas (rango `0` a `80`, valor inicial `28`) si el
     mundo incluye partículas complementarias.
4. **Paleta y tipografía (Claro y Oscuro)**
   - Muestras de color con rol y código hexadecimal para el modo activo (fondo,
     superficie, texto, primario, acento, bordes y estados semánticos).
   - Fuente de títulos y fuente de cuerpo.
5. **Iconos propios del mundo (25 SVG)**
   - Cuadrícula agrupada por **Marca**, **Categorías principales (×2)** y **Categorías
     extra (×2)**, mostrando cada SVG, su nombre y su archivo.
   - Tabla de reglas de asignación (título / etiqueta / tipo → variante 1 o 2).
6. **Propuestas de forma de nodo para el lienzo (5 variantes obligatorias)**
   - Antes de fijar una sola ficha, el agente debe diseñar **5 variantes con siluetas
     genuinamente distintas** inspiradas en el universo del tema (prohibido entregar
     5 rectángulos casi iguales cambiando solo el borde).
   - *Ejemplo (Medieval):* (1) Escudo heráldico, (2) Placa de armadura con remaches,
     (3) Pergamino enrollado con sello de lacre, (4) Medallón / moneda circular con
     título debajo, (5) Estandarte / banderín vertical.
   - Cada variante se muestra numerada (`Variante 1` a `Variante 5`) con nombre corto,
     ejemplo real de meta (icono del mundo + título + cadencia + progreso de submetas
     `2/4`) y funcionando tanto en **Modo Claro** como en **Modo Oscuro**, para que el
     usuario elija con cuál quedarse para el lienzo.
   - Todas las variantes deben mantener lectura limpia del título, hueco claro para el
     emblema de estado y espacio natural arriba/abajo para conectar flechas.
7. **Estados de meta (sobre la variante recomendada)**
   - Muestras de los 5 estados del dominio (`Activa`, `En riesgo`, `Bloqueada`,
     `Pausada`, `Completada`) mostrando cómo cambia visualmente la ficha (borde,
     emblema, opacidad, contraste) en ambos modos.
8. **Animación del mundo**
   - Lista de los **elementos propios animados** (qué se mueve, cada cuánto y qué
     cambia entre Modo Claro y Modo Oscuro) y cómo se pausa todo al pasar a Estático.
9. **Tokens CSS del tema**
   - Bloque de tokens para `:root[data-mode="light"]` y `:root[data-mode="dark"]`.

---

## 5. Fondo y legibilidad

- El fondo mantiene el **centro despejado y calmado** (con velo suave hacia el color de
  fondo) para que los nodos y flechas de Rumbo se lean sin esfuerzo, reservando el
detalle ilustrativo para los bordes y esquinas.
- La animación respeta siempre el interruptor global Animado/Estático de Rumbo.

### 5.1 Posición de los dibujos del fondo (obligatorio)

Cada dibujo del fondo (ventana, teclado, tarjeta, riel, indicadores, etc.) es una pieza con
sitio propio. Antes de dibujar, definir una cuadrícula de ranuras y respetarla:

- **Una sola caja de dibujo:** todos los fondos usan formato 16:9 (1600 × 900) y la misma caja
  interior con margen de 96 px por lado (x = 96..1504, y = 96..804). Ninguna pieza sale de esa
  caja.
- **Respeto a marcos y márgenes estructurales:** si el fondo tiene un marco o margen (marco del
  CRT, margen perforado, borde, riel), ninguna pieza lo cruza. Dejar al menos **24 px libres**
  entre la pieza y cualquier línea de marco o margen.
- **Ranuras fijas, una pieza por ranura:** esquina superior izquierda, esquina superior derecha,
  esquina inferior izquierda y esquina inferior derecha. Máximo una pieza principal por esquina
  (como mucho un grupo de piezas afines, por ejemplo indicadores + zócalos). Nunca una pieza en
  el centro despejado.
- **Mismo margen para todas:** las piezas de una misma esquina se alinean a la misma línea
  (por ejemplo, todas a x = 96 o todas a x = 1504). Nada de piezas a distancias distintas del
  borde.
- **Piezas completas:** ninguna pieza se corta por el borde del lienzo ni queda a menos de 24 px
  de él.
- **Separación entre piezas:** al menos 24 px entre piezas vecinas.
- **Coordenadas compartidas con la animación:** si un elemento animado va sobre un dibujo del
  fondo, ambos usan la misma cuadrícula: fondo 1600 × 900 y escena animada 640 × 360 (factor
  2.5), `preserveAspectRatio="xMidYMid slice"` en los dos y contenedor 16:9. La coordenada del
  fondo se divide entre 2.5 para la escena.
- **Sin texto ni líneas fijas donde luego dibuja la capa animada:** si la animación escribe
  texto o mueve una pieza (prompt, cursor, aguja), el fondo dibuja solo el soporte (ventana
  vacía, riel, ranura). No se pintan renglones ni marcas fijas que queden debajo de la capa viva
  formando dos retículas.
- **Verificación:** antes de presentar la hoja, comprobar en ambos fondos que cada pieza
  cumple la caja, su ranura, el margen y la separación, y que cada elemento animado cae sobre
  su soporte dibujado o en una ranura libre.

---

## 6. Cómo mostrar y validar un tema

1. Crear la carpeta `apps/web/public/themes/<slug>/` con `design.html`, ambos fondos
   (`bg-light.*`, `bg-dark.*`) y los 25 SVGs en `icons/`.
2. Abrir `http://localhost:5174/themes/<slug>/design.html` en el navegador.
3. Verificar en **Modo Claro** y en **Modo Oscuro** que:
   - Cargan ambos fondos y los 25 iconos sin errores ni recortes.
   - El contraste del texto y los estados es cómodo en ambos modos.
   - La animación en vivo mueve **elementos propios del mundo** (no solo puntitos),
     y el toggle `Animado ON/OFF` pausa todo limpiamente.
   - Los elementos animados están alineados con el fondo: no se superponen a dibujos
     fijos (castillo, brújula, sol, luna, planeta) y cada uno se lee claro.
   - Cada dibujo del fondo respeta la caja de margen (96 px), su ranura y 24 px de
     separación con marcos, bordes y otros dibujos; no hay piezas cortadas ni dos
     retículas superpuestas en la misma pieza.
   - Las partículas (si existen) tienen la forma y el color de algo del mundo (gotas de
     sangre, estrellas, brasas, chispas…), no puntos genéricos.
   - Las **5 variantes de forma de nodo** se ven claramente distintas y legibles en
     ambos modos para que el usuario pueda elegir su favorita.
4. Presentar la hoja al usuario y esperar su aprobación antes de conectar el tema en
   `apps/web/src/themes/`.

---

## 7. Flujo obligatorio con herramientas de diseño (diciembre 2026)

Todos los temas nuevos se diseñan con los conectores MCP de diseño, no solo con SVG
escrito a mano. El usuario agregó estos conectores a `~/.agents/mcp.json` (fuera del
repositorio; nunca copiar tokens ni claves al repo).

| Herramienta | Para qué se usa |
|-------------|-----------------|
| **drawing** | Bocetar a mano el icono/marca y texturas de referencia (capas, degradados, grano). |
| **Penpot** | Rehacer el boceto con formas vectoriales nativas y exportar los assets definitivos (fondo, iconos) en SVG/PNG. Guarda el archivo editable. |
| **Blum Studio** | Armar la lámina de presentación del tema para enseñar el resultado al usuario. |
| **navegador** | Abrir y revisar `design.html` en ambos modos antes de presentarla. |

### Pasos por tema
1. **Concepto y paleta:** definir mundo, atmósfera de día (claro) y de noche (oscuro)
   y la paleta de tokens.
2. **Boceto en drawing:** dibujar el icono/marca base (por ejemplo `/tmp/<tema>-icon.png`
   y `.svg`). Sirve de referencia visual, no es el asset final.
3. **Pieza definitiva en Penpot:** pasar el boceto a Penpot y rehacerlo con formas
   nativas. Exportar el fondo y los iconos finales.
   - `createShapeFromSvg` de Penpot **no soporta filtros SVG** (grano, turbulencias,
     desenfoques SVG) y **aplana los degradados SVG**. Para que el resultado se parezca
     al boceto, construir con formas nativas: `createEllipse`, `createRectangle`,
     `createBoard`, grupos de paths para estrellas/nervios, degradados nativos
     (`fillColorGradient`) y desenfoque nativo (`shape.blur = { value, hidden }`).
   - El grano/ruido fino no se reproduce con formas nativas; si es clave, aplicarlo
     después sobre el SVG exportado o avisarlo al usuario.
   - Guardar el archivo y el tablero en Penpot como fuente editable del tema.
4. **Lámina en Blum Studio:** armar una lámina de prueba con el icono, la paleta y el
   concepto; exportarla y enseñarla al usuario.
5. **Hoja de diseño y piloto:** montar `apps/web/public/themes/<slug>/design.html`
   con los assets exportados. Si se propone un fondo nuevo (por ejemplo `bg-dark-v2.svg`),
   dejarlo como piloto aparte y no sustituir el definitivo hasta que el usuario compare
   y valide.
6. **Validación:** revisar la hoja en `navegador` en modo Claro y Oscuro y esperar la
   aprobación del usuario.
7. **Producción:** solo tras la validación, implementar el tema en `apps/web/src/themes/`.

### Notas de operación
- La configuración de conectores (`~/.agents/mcp.json`) es local del usuario y no se
  versiona. Si un token se comparte en un chat o captura, pedir al usuario regenerarlo.
- En Penpot, `execute_code` puede requerir el `sessionId` de la sesión activa si hay
  varias sesiones conectadas.
- Los archivos finales del tema siguen viviendo en
  `apps/web/public/themes/<slug>/` (§1); las herramientas de diseño son el origen,
  no cambian la estructura que consume la app.
