# IBERIS 0.26 en iPhone

## Cómo medir una sesión

Abre el [paisaje con diagnóstico](https://fercho-93.github.io/IBERIS/?v=0.26.1&perf=1#paisaje) en Safari. El enlace normal omite el contador. La medición es local y no se conserva ni se transmite.

- El primer número indica cuántas veces por segundo se ha dibujado el paisaje y el segundo, el objetivo actual. El contador emplea el intervalo entre dibujos. La presentación física de la pantalla y el tiempo interno de la GPU requieren instrumentos del dispositivo.
- El **p95** es el tiempo que abarca el 95 % de los intervalos más rápidos. A 60 fps, el presupuesto para cada imagen es de 16,7 ms. Un p95 de 33 ms indica que al menos parte del recorrido tarda cerca de dos refrescos. Las ventanas duran unos dos segundos y se reinician al cambiar de objetivo o al volver de una pausa larga.
- La cifra en píxeles indica el lado de la superficie WebGL del espíritu. En el modelo clásico se muestra el ancho del fondo.

1. Anota el modelo, la versión de iOS, el brillo y el estado del ahorro de energía. Empieza sin cargar el teléfono y con el dispositivo frío. Deja que termine la primera carga.
2. Durante diez minutos alterna giros del lince y del toro, desvíos del búho y caricias. Repite con luz de día y de noche. Registra fps, p95 y resolución al principio y al final. Incluye una sesión de control con la misma ruta y la versión anterior.
3. Deja al animal quieto y después dormido. Abre Ajustes, activa el sonido, juega un entrenamiento y entra en combate de práctica. Comprueba la respuesta al tacto cerca de los bordes en vertical y horizontal. Bloquea el teléfono y vuelve a abrir el juego. Verifica el progreso de las acciones completadas.
4. En la app instalada, registra energía y tiempos de fotograma en un iPhone con Instruments. Repite la ruta con y sin ahorro de energía. Comprueba la vibración, las interrupciones y el cambio del [estado térmico de iOS](https://developer.apple.com/documentation/foundation/processinfo/thermalstate-swift.property). Usa las mismas condiciones para comparar las sesiones.

Las pruebas de escritorio cubren el funcionamiento del juego. Para evaluar autonomía, temperatura y estabilidad de los 60 fps hace falta medir una sesión en el dispositivo.

## Presupuesto gráfico

El paisaje activo y el visor durante los gestos buscan 60 fps. En reposo bajan a 30 y durante el sueño a 20. El ajuste automático reduce primero el detalle ante retrasos sostenidos. Para recuperar un nivel espera al menos cuatro segundos de fluidez con el objetivo de 60. El reloj de la simulación sigue avanzando en segundos.

| Detalle | Espíritu WebGL | Lienzo de composición | Escala máxima del fondo | Partículas de luz |
| --- | ---: | ---: | ---: | ---: |
| Alto | 704 px | 832 px | 2 | 26 |
| Medio | 544 px | 640 px | 1,5 | 17 |
| Bajo | 416 px | 448 px | 1 | 9 |

En el nivel bajo, el fondo del paisaje de los espíritus se actualiza unas 15 veces por segundo. Un toque nuevo o un cambio de tamaño fuerzan su repintado inmediato. El personaje y la franja de hierba que recibe las sombras y las pisadas se dibujan en cada fotograma. Al ampliar el paisaje se oculta la pantalla que queda detrás y se conserva la posición de desplazamiento.

La app nativa también limita la carga cuando iOS avisa de calor o ahorro de energía. El nivel térmico grave limita a 30 fps y el crítico a 20. Safari se adapta mediante el intervalo observado entre dibujos. Las escenas cubiertas o fuera de pantalla dejan de dibujarse.

Los fondos pintados ya contienen la iluminación estática. Un atlas de muestras de cielo y suelo de los tres hábitats aproxima la luz reflejada en el animal. La sombra se proyecta desde su silueta y los apoyos añaden oclusión suave. Con la cámara fija se evita recalcular mapas de sombras en cascada y cubos de reflejos. El acabado usa una tabla de color 3D, niebla por distancia y viñeta. El brillo suave se reserva para Témpera y Arcilla con detalle alto.

Las mallas tienen dos niveles de triángulos. Mantienen los huesos al cambiar de nivel. La posición usa precisión completa y los demás atributos del vértice se compactan en un registro total de 24 bytes, antes 52. La hierba del render clásico usa instancias. Los lienzos de flores se reutilizan y las huellas y fragmentos tienen un límite de 24 y 64 por escena.

El pincel se carga de forma asíncrona cuando WebGL expone [ASTC](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_compressed_texture_astc). Incluye nueve niveles de 256 a 1 píxel en 57 936 bytes. Si falta la extensión o falla la descarga, el juego genera el pincel RGB con mipmaps. Para regenerar el archivo después de cambiar la pincelada, ejecuta `node scripts/pack-brush.js /ruta/a/astcenc` con astcenc 5.7.1.

## Movimiento y controles

Las transiciones entre descanso, giro, paso y vuelo mezclan poses procedurales. La criatura del paisaje calcula el apoyo de cada pie en el terreno. En la arena se animan los combatientes sobre su propia base. Las hojas y la tierra siguen trayectorias con rebote interpoladas a 60 Hz. El polvo carece de colisión. El escenario carece de plataformas y el combate termina por agotamiento, por lo que se omiten el margen de salto al abandonar una plataforma, el ragdoll y un motor general de cuerpos rígidos.

El combate acepta una orden durante los últimos 160 ms de la animación si el turno la permite. La pausa visual de 36 a 60 ms y el leve desplazamiento de la cámara se desactivan con movimiento reducido. El servidor conserva el plazo del turno. Los entrenamientos pausan sus relojes al ocultarse y tienen tolerancias específicas según el gesto.

Los efectos se activan en **Ajustes**. El sonido usa paneo estéreo, reflexiones precalculadas por hábitat y hasta cinco canales. Tras seis segundos de inactividad se suspende. La app instalada añade [Core Haptics con apagado automático](https://developer.apple.com/documentation/corehaptics/chhapticengine/isautoshutdownenabled) y una copia de la partida en Preferences. En Pages el progreso se guarda en el navegador al completar acciones y al salir. Otra pestaña con una partida desactualizada recarga la copia vigente al volver.
