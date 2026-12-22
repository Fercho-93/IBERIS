# Cómo conservar el dibujo al animar una criatura

## Qué han documentado otros equipos

- **Raramagi**. Su equipo animó las ilustraciones con Live2D. El hombro inicia el gesto, le sigue el brazo y la muñeca llega al final. El ritmo varía con la personalidad y el reparto del peso. [Entrevista con los animadores](https://www.live2d.com/en/business/interview/raramagi/).
- **Unruly Heroes**. Magic Design Studios usó las mallas de Spine para sugerir volumen y exagerar las poses rápidas. [Testimonio del estudio](https://en.esotericsoftware.com/spine-showcase) y [versión para iPhone y iPad](https://apps.apple.com/us/app/unruly-heroes/id1521243180).
- **Umamusume**. Cygames pintó los colores de sombra y delimitó dónde aparecen las sombras faciales y la luz de borde. También ajustó el contorno por separado para que la iluminación respetara el dibujo. [Crónica ilustrada de la conferencia técnica de Cygames](https://game.watch.impress.co.jp/docs/kikaku/1366154.html).
- **Guilty Gear Xrd**. Como referencia de animación 3D, Junya Motomura explica cómo el equipo modificaba la forma del modelo en las poses clave para conservar la expresividad del dibujo. [Presentación de GDC, páginas 25 a 29](https://media.gdcvault.com/gdc2015/presentations/Motomura_Junya_GuiltyGearXrd.pdf#page=25).

## Criterio para IBERIS

En **Bocetos vivos de la versión 0.19** probamos una malla con volumen en WebGL 2. La [lámina original](../img/bocetos.png) aporta la textura. El movimiento de cada hueso se transmite a las partes que dependen de él. Limitamos el giro en torno a la vista de tres cuartos. Un giro completo exigiría diseñar también los perfiles y el dorso que el dibujo deja ocultos.

Recomiendo conservar este sistema propio mientras evaluamos el parecido. Si el trabajo de preparar cada criatura se vuelve costoso, conviene probar una misma animación en dos editores antes de migrar.

- **Live2D Cubism** para gestos de cara y giros cortos. Al publicar hay que revisar las [condiciones y exenciones del SDK](https://www.live2d.com/en/sdk/license/).
- **Spine** para combinar secuencias de combate y articulaciones. Hay que comprobar qué permite la [licencia del editor](https://esotericsoftware.com/spine-purchase) al [distribuir el juego](https://esotericsoftware.com/spine-runtimes-license).

## Pruebas visuales recomendadas

1. Igualar encuadre y escala. Alternar boceto y reposo sobre fondo claro. Revisar el espacio entre las orejas de Foscal, las puntas de Veluria y las ramas de Robledán.
2. Detener el gesto al arrancar, en su máxima extensión y al recuperar el equilibrio. Buscar pies que resbalen, plumas cortadas, pupilas deformadas y colas que atraviesen el cuerpo.
3. En el teléfono, seguir al personaje con el dedo sobre el paisaje. Observar si mantiene la mirada y si la sombra acompaña el salto. Repetir tras salir y volver a la aplicación.
