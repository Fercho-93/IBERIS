# Criaturas pequeñas en iPhone

La [guía de rendimiento de la versión 0.26](rendimiento-ios.md) recoge los niveles de resolución actuales y la comprobación en un dispositivo real.

## Decisiones de otros equipos

- **Sky: Children of the Light** nació para [iPhone y iPad](https://developer.apple.com/news/?id=zm47it7t). El equipo calcula la luz del entorno alrededor del jugador y suaviza los reflejos según la rugosidad de cada material. [Demostración técnica de thatgamecompany en GDC](https://www.linkedin.com/posts/gdc-festival-of-gaming_gdcrewind-gdc2026-activity-7414803047219875841-4qzG).
- **Clash of Clans y Clash Royale**. En sus modelos de alta resolución, Supercell usa pocas variaciones del color base y ajusta la rugosidad para conseguir reflejos suaves incluso en el metal. Los degradados guían la vista a la cara. [Entrevista de Adobe al equipo artístico](https://www.adobe.com/products/substance3d/magazine/supercell-helsinki-creating-stylized-content-for-clash-of-clans-and-clash-royale.html).
- **Gibbon: Beyond the Trees**. Broken Rules estudió el movimiento de los gibones y probó distintas respuestas al toque. Mantener el dedo corresponde al agarre y soltarlo inicia el salto. [Entrevista de Apple al estudio](https://developer.apple.com/news/?id=0yia4yw7).

## Aplicación en IBERIS 0.20

Los tres espíritus comparten la cámara y la luz de cada paisaje. Cada uno tiene una malla y un esqueleto propios. En Témpera, la pincelada se fija en la superficie antes de mover los huesos. El relieve fino modula la normal, y una segunda pasada marca el contorno y las oclusiones de contacto. Tinta agrupa la iluminación en bandas y Arcilla ensancha el reflejo. El visor permite pasar de un acabado a otro sin volver a empezar el gesto.

Cuando el paisaje detecta una caída sostenida de la frecuencia de dibujo, la superficie del personaje pasa de 704 a 448 píxeles por lado. El motor cambia qué triángulos dibuja y sigue usando los mismos huesos y puntos de apoyo. El lince pasa de 26 156 a 8 558 triángulos, el búho de 46 680 a 15 408 y el toro de 38 272 a 13 388. Estos recuentos describen la geometría, sin medir la velocidad ni el consumo de un iPhone.

## Cómo revisar las criaturas en el móvil

1. **Silueta.** Comparar las tres especies en negro a tamaño de juego, de frente, de perfil y al caminar. Dejar aire entre los dos brazos y el tronco. Comprobar que los pies cortos se distinguen en la hierba.
2. **Superficie.** Probar pelaje mate, plumas satinadas y cuernos de reflejo ancho. Reservar el destello más intenso para la mirada. Girar lentamente y comprobar que la textura acompaña a la piel.
3. **Luz.** Usar los colores del cielo y del suelo del claro como aproximación económica a la luz ambiental. Revisar la sombra bajo cada pie al cargar el peso y al despegar.
4. **Respuesta.** Al acariciar, orientar primero la mirada, luego la cabeza y por último las orejas. Verificar que la reacción empieza al contacto.

Para la versión web, probar texturas con [niveles de detalle progresivos](https://developer.apple.com/documentation/metal/improving-texture-sampling-quality-and-performance-with-mipmaps) y medir la [regularidad de los fotogramas](https://developer.apple.com/documentation/Metal/improving-your-games-graphics-performance-and-settings) en Safari y desde la pantalla de inicio. Son criterios de Apple para Metal aplicables al evaluar WebGL.
