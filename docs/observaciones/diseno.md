> **Estado:** resuelto
> **Última revisión:** 2026-12-20

## Observaciones originales

Ahora mismo tengo muchas observaciones en el diseno y el flujo.

![imagen](imagenes/imagen-20261220-200721.png)

Primeramente el tema de que no se tiene un bbuen flujo, hay muchos botones solo al empezar.

Llenar los campos me toma mucho tiempo, pero es por que me hace pensar en por ejemplo, el detalled e cumplimiento para una rutina de ejercicio.

En mi cabeza la listo como:

    - Dormir bien
    - Comer bien
    - Tener tiempo

![imagen](imagenes/imagen-20261220-200939.png)

Ademas tenemos que llenar 3 campos, parece mas como si me estuvieran estudiante un formulario clinico, y ojo entiendo que estos campos nos basamos en los antecedentes de diferentes estudios, pero es un tanto complicado,  el campo de plan , si entonces tambien se un tanto dificil, ya que por ejemplo si tengo varias alternantivas? ahora mismo o lo puedo poner, tendria que ponerlo ![imagen](imagenes/imagen-20261220-201218.png)


La redaccion tambien no deberia de mencionarse asi, por ejemplo WOOP, ni yo mismo se que es WOOP, se que es del estudio ese que nos hace definir esos 3 campos pero no esta bien que sea asi, aunque el sistema lo use yo, ni otra persona.


Igual ns que paso tambien, pero lo cree y se mostro por un momento pero despues se elimino

![imagen](imagenes/imagen-20261220-201431.png)
![imagen](imagenes/imagen-20261220-201440.png)
bueno aparecio nuevamente ahora si esta
![imagen](imagenes/imagen-20261220-201511.png)

---

## Checklist de trabajo

- [x] **Fix de cámara (`fitView`) y nodos que desaparecían**: Re-encuadrar automáticamente al sumar nodos y migrar ambos canvas a `useNodesState` + `onNodesChange` preservando `measured` + `initialWidth`/`initialHeight` para evitar que ReactFlow v12 los oculte con `visibility: hidden`.
- [x] **Creación sin fricción (unificada en inline en el canvas)**: Eliminado el modal y la barra flotante; tanto el doble clic en el mapa como `+ Nueva meta` y `Crear dependiente` abren la tarjeta editable inline (`DraftGoalNode`) directo en el canvas.
- [x] **Eliminar jerga académica de la UI**: Quitar `WOOP`, `Hito finito` y `Plan Si-Entonces` en toda la interfaz; usar lenguaje humano natural (`Meta única`, `¿Para qué te importa?`, `Planes B si se complica`).
- [x] **Edición posterior en el inspector con múltiples Planes B**: Permitir editar `¿Para qué te importa?`, etiquetas y una lista de varias alternativas de Plan B desde el panel lateral del nodo (`PATCH /api/goals/:id`).
- [x] **Fix de calidad borrosa en hover**: Quitado `scale(1.025)` en `.tech-tile:hover` dentro del viewport con zoom de ReactFlow (reemplazado por elevación nítida con sombra/borde).
