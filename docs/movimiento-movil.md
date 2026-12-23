# Cómo se mueven y aprenden los espíritus de IBERIS

## Decisión de tecnología

En la versión 0.25 seguimos usando **WebGL 2, JavaScript y Capacitor**. La app de iPhone ya ejecuta el juego en [WKWebView mediante Capacitor](https://capacitorjs.com/docs/ios). La misma lógica de movimiento sirve en el navegador. El proyecto incluye iOS y la versión web. Para distribuir una app Android aún habría que preparar y probar el proyecto nativo de esa plataforma.

El objetivo es que un apoyo tenga peso, que se entienda dónde mira cada personaje y que la reacción empiece al tocarlo. Los tres espíritus conservan sus proporciones de personajes bípedos. La marcha y los gestos toman referencias distintas según la función de cada parte del cuerpo.

1. **Reloj.** Usar el tiempo de [`requestAnimationFrame`](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame). En el hábitat, dividir los intervalos largos de los espíritus en pasos de hasta 1/60 s. Así se puede detectar el apoyo que ocurrió entre dos imágenes. Al volver del segundo plano se descarta la pausa.
2. **Esqueleto.** La CPU calcula el rumbo, los apoyos, las rotaciones y la flexión de las extremidades. La GPU mezcla los pesos de los huesos al dibujar, siguiendo el principio de [deformación por esqueleto descrito por Khronos](https://github.khronos.org/glTF-Tutorials/gltfTutorial/gltfTutorial_020_Skins.html). Aquí las mallas se generan localmente. Los puntos de contacto, las curvas temporales y los muelles amortiguados bastan para los gestos actuales.
3. **Detalle.** Las pupilas y los reflejos se dibujan dentro del contorno del ojo. El párpado lo va cubriendo y la pupila conserva su forma. La mandíbula se articula sobre la cabeza. Estos cambios se comparten entre Témpera, Tinta y Arcilla.
4. **Coste gráfico.** El motor mantiene dos niveles de geometría y puede bajar la superficie WebGL de 704 a 448 píxeles por lado. [MDN recomienda ajustar la resolución interna y evitar lecturas síncronas frecuentes](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices). Para detectar una caricia se muestrea una zona de 5 × 5 del lienzo compuesto al comenzar y al comprobar el final de un arrastre. Durante el recorrido se usan los puntos proyectados del esqueleto.

Recuento local de las mallas de la versión 0.24, a partir de sus índices y articulaciones.

| Espíritu | Huesos | Triángulos en detalle alto | Triángulos en detalle bajo |
|---|---:|---:|---:|
| Ascua | 23 | 26 156 | 8 558 |
| Selene | 36 | 46 608 | 15 096 |
| Brezal | 29 | 37 600 | 12 620 |

Ascua y Brezal ganan una articulación por brazo para separar el codo de la muñeca. Se conservan los triángulos de la versión 0.23. Hace falta medir el coste total en dispositivo.

## Cómo se ajustó el paso en la versión 0.24

En dos entrevistas sobre la animación de Pokémon, el equipo de Creatures explica cómo adapta [la marcha al carácter y la anatomía](https://recruit.creatures.co.jp/cr_people/nzih4t8lw3xy/) y cómo usa [el ritmo para expresar el peso](https://recruit.creatures.co.jp/cr_people/3dcg_animator_oy/). En IBERIS se aplican esos criterios con parámetros propios. El lince recupera la altura con más elasticidad, el toro pasa más tiempo sobre cada pezuña y el búho usa las alas para equilibrarse al pivotar.

En recta se midió el avance del cuerpo entre dos apoyos alternos, en unidades del modelo. La simulación se hizo a 60 Hz con el personaje de perfil, ritmo 1, profundidad 0,72 y un claro de 393 × 506 píxeles. La comparación usa la parte del trayecto a velocidad estable.

| Espíritu | Avance por paso en 0.23 | Avance por paso en 0.24 | Pasos/s en 0.23 | Pasos/s en 0.24 |
|---|---:|---:|---:|---:|
| Ascua | 41,8 | 65,6 | 4,62 | 2,94 |
| Brezal | 34,7 | 55,1 | 3,53 | 2,22 |

El cuerpo conserva su velocidad de avance. El pie de apoyo queda fijo en el terreno mientras la rodilla del otro se flexiona. Si el usuario cambia de rumbo a mitad de paso, la pata exterior puede tener que recorrer un arco mayor. El motor estima la extensión de esa pierna y adelanta el relevo. Al frenar, limita la proyección de la siguiente huella al espacio que queda hasta el destino.

Las [pruebas de apoyos](../test/apoyos.test.js) repiten la marcha a 15, 60 y 120 Hz en una recta más larga. Las [pruebas de brazos](../test/brazos.test.js) comprueban que la mano pase por detrás del hombro sin invadir la rodilla. Las [pruebas de Selene](../test/equilibrio-buho.test.js) miden la posición de las alas y la recuperación del pecho al aterrizar.

## Respuesta a un cambio de rumbo en la versión 0.25

El giro hacia un destino es más rápido que el giro de reposo. La mirada conserva 45 ms de ventaja en los cambios grandes de dirección. Para que las patas tengan espacio al pivotar, el motor anticipa el desplazamiento del pie de apoyo en ambos ejes del suelo. Ascua y Brezal avanzan un 27 % más rápido en recta con una longitud de paso similar a la de la versión 0.24.

Las [pruebas de giro](../test/apoyos.test.js) simulan un toque al otro lado de un claro de 393 × 506 píxeles. Con la criatura de espaldas al destino y a ritmo 1, se mide el tiempo hasta que el rumbo queda a menos de 10° del objetivo. A 60 Hz, Ascua tarda 0,78 s, Brezal 1,00 s y Selene 0,70 s.

Selene puede cambiar de destino durante el despegue y el planeo. La nueva trayectoria parte de la posición y la velocidad actuales, mantiene la fase de las alas y acaba con velocidad horizontal cero. Una vez iniciada la frenada, termina de apoyar las garras antes de salir hacia el último punto indicado.

## Qué observar en cada personaje

**Al caminar.** Antes de levantar un pie se carga el otro. Se adelanta la mano opuesta y la muñeca tarda un poco más que el hombro en invertir el sentido. El estudio de [Collins, Adamczyk y Kuo sobre el balanceo de los brazos](https://pubmed.ncbi.nlm.nih.gov/19640879/) sirve como referencia para estos bípedos. Los tiempos y ángulos del juego se han ajustado a sus brazos cortos y sus cabezas grandes.

**Ascua, el lince.** La cabeza compensa parte de la subida y bajada del tronco. Los estudios en gatos domésticos describen el [desfase entre el movimiento de la cabeza y el de los hombros](https://pmc.ncbi.nlm.nih.gov/articles/PMC4986613/) y una [secuencia de entornamiento y cierre lento de los ojos](https://pubmed.ncbi.nlm.nih.gov/33020542/). Son analogías para el personaje. Al acariciarlo despacio relaja los párpados. Al comer se mueve la barbilla y asoma la lengua. Durante el Mordisco la boca se cierra al aplicar el daño.

**Selene, el búho.** La mirada se orienta sobre todo con el cuello. Se ha tomado como referencia la [búsqueda visual en lechuzas](https://www.frontiersin.org/journals/integrative-neuroscience/articles/10.3389/fnint.2015.00011/full). Al adormecerse sube el párpado inferior, un gesto descrito en [el estudio comparativo del parpadeo de las aves](https://www.mdpi.com/2076-2615/13/23/3656). Al subir el ala se pliegan el codo y la muñeca. Al frenar abre las plumas y presenta una garra antes que la otra. El [estudio de tres rapaces en planeo](https://pubmed.ncbi.nlm.nih.gov/34255986/) orienta el trabajo del hombro y la torsión del ala. La recuperación y la toma de tierra son decisiones de animación.

**Brezal, el toro.** Tarda más en trasladar el peso y cede menos al contacto. La pupila tiene la forma oval horizontal observada en [bovinos adultos](https://pubmed.ncbi.nlm.nih.gov/10915888/). Mastica más despacio que Ascua, con una pequeña componente lateral. La [investigación sobre masticación y lateralidad en ganado](https://pubmed.ncbi.nlm.nih.gov/2273146/) sirve de referencia cualitativa. Las frecuencias son parámetros de animación.

## Del dedo a la postura

- **Coronilla.** Cede el cuello, baja el centro del cuerpo y se orienta la oreja más próxima. En la mejilla se levanta la barbilla y se ladea la cabeza.
- **Cuerpo.** El pecho acompaña la mano y la cadera compensa con los pies plantados. El sentido del gesto se transforma según el ángulo de cámara para que siga funcionando de perfil y de espaldas.
- **Velocidad.** Se mide en anchos de criatura por segundo. Un roce rápido mantiene los ojos más abiertos. Al retirar la mano se suaviza el retorno a la postura de reposo.
- **Interrupciones.** Se captura un solo puntero. Salir de la criatura durante el arrastre, perder la captura o cambiar de pantalla permite cancelar. El cuidado se confirma una vez al soltar. Se conservan el toque simple y la activación del botón con teclado. Véanse [Pointer Events](https://www.w3.org/TR/pointerevents3/) y [cancelación de acciones con puntero](https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html).
- **Visor de estilos.** Un deslizamiento rápido deja un giro breve. Si se detiene el dedo antes de soltar, se conserva el encuadre. Con [movimiento reducido](https://webkit.org/blog/7551/responsive-design-for-motion/) el giro es manual y la pose permanece fija.

## Entrenamiento y progresión

Cada criatura nace con su propia distribución de Fuerza, Agilidad, Mente y Defensa. Los cuatro juegos comunes dan acceso a todos los atributos. El primer reto cambia con la especie y entrena el atributo del ataque especial.

| Especie | Reto propio | Qué se practica | Efecto |
|---|---|---|---|
| Lince | Rastro fugaz | Seguir el rumbo en doce cruces de huellas, con reloj opcional | Agilidad para Zarpazo veloz |
| Búho | Constelaciones | Recordar, reflejar y girar figuras de dos a cinco estrellas | Mente para Ulular hipnótico |
| Toro | Empuje | Soltar un tronco con el impulso justo para que ruede hasta la meta | Fuerza para Embestida |

En Empuje, el tronco rueda con distinta fricción sobre tierra, hierba, arena y arcilla. La cuña permite frenar antes de llegar al límite. La opción **Por toques** permite ajustar el impulso. La [guía del circuito](circuito.md) explica las cuatro disciplinas comunes y cómo se usan sus atributos en la arena.

Cada reto entrega una puntuación de 0 a 1. En ensayo se muestra sobre 100 y se omiten las recompensas. En entrenamiento, al alcanzar el 30 %, el 60 % o el 90 % se ganan respectivamente 1, 2 o 3 puntos. Se suman de 5 a 20 XP y se mantiene el punto de especialidad por subida de nivel. La sesión terminada consume 6 de comida y 10, 11 o 12 de energía según el vínculo. Salir antes del resultado no cobra ni premia la sesión.

Para una especie nueva, definir su base y especial en `IB.SPECIES`, registrar su juego en `IB.retos[especie]` y cargarlo antes de la interfaz. El juego debe entregar una puntuación, un texto de resultado y una función de limpieza. La aplicación centraliza las recompensas en `IB.train`. Mientras no haya reto propio, siguen disponibles los cuatro comunes.

## Verificación en móvil

Las pruebas automáticas comprueban apoyos y gestos con diferentes cadencias simuladas. Las partidas de prueba en Chromium y WebKit verifican el flujo web. Para valorar el resultado en un iPhone real quedan estas comprobaciones.

1. En **Evoluciones → Explorar**, cambiar de destino a mitad de camino y observar las plantas de los pies. Repetir de frente, de perfil y de espaldas. En el búho, comprobar el final del vuelo.
2. Alternar día y noche, sostener una caricia y comparar con un roce rápido. Interrumpir el gesto con una notificación o al cambiar de aplicación. Revisar la respuesta háptica y que el vínculo no se sume dos veces.
3. Medir tiempos de fotograma en el perfilador durante un minuto de marcha, vuelo y caricias. Registrar mediana, percentil 95 y cambios de resolución. Como objetivos de diseño, 16,7 ms por imagen a 60 Hz y 33,3 ms a 30 Hz. Repetir con ahorro de batería y tras varios minutos de uso.
4. Con movimiento reducido, completar cada reto y comprobar que el resultado persiste al volver a abrir la app. Revisar también el acceso con VoiceOver.
