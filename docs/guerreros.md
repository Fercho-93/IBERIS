# IBERIS · Diseño de las criaturas guerreras

La postura, la anatomía y el pelaje o plumaje deben sugerir cómo lucha cada criatura, incluso en reposo. Las criaturas van sin ropa, armaduras ni accesorios.

## Decisiones para las tres especies

El lince y el toro se sostienen sobre dos piernas. Los brazos quedan libres y las manos se distinguen de los pies. El búho conserva las alas. La [guía de diseño de Rivals of Aether II](https://rivals2.com/workshop/knowledge-base/character-creation/character-creation-styleguide/) recomienda simplificar la anatomía, destacar las extremidades y conservar los rasgos que permiten reconocer al animal.

| Criatura | Qué debe leerse en la silueta | Acento de color |
| --- | --- | --- |
| Lince ibérico | Guardia ágil, pinceles en las orejas y mechones en las mejillas | Pecho crema sobre pelaje moteado |
| Toro | Peso, hombros anchos y melena abundante | Cuernos claros sobre melena oscura |
| Búho real | Penachos altos y alas con plumas superpuestas | Ojos ámbar entre plumas oscuras |

## Pelaje y plumaje en móvil

IBERIS usa los mismos esqueletos propios, pesos de los huesos y dos niveles de detalle tanto en WebGPU como en WebGL 2.

- Modelar **mechones opacos** donde cambien el contorno y vincularlos al [mismo esqueleto que el cuerpo](https://rivals2.com/workshop/knowledge-base/character-creation/character-model-overiew/). Reservar las texturas para el pelo corto y el detalle fino, como recomienda [Android Developers](https://developer.android.com/games/optimize/geometry).
- Orientar las **pinceladas** según crece el pelo. Diferenciar el brillo del pelo, las plumas y los cuernos [por material](https://rivals2.com/workshop/knowledge-base/character-creation/texture-your-character/). Agrupar luces y sombras como en [Guilty Gear Xrd](https://media.gdcvault.com/gdc2015/presentations/Motomura_Junya_GuiltyGearXrd.pdf#page=13) y ajustar su color a la hora del día.

## Lo que cambia en la versión 0.15

Los mechones del lince y del toro tienen dos coordenadas que recorren el pelo desde la raíz hasta la punta y de un borde al otro. Se guardan en dos bytes por vértice, dentro del mismo búfer que la piel. La textura y el brillo siguen la curva al moverse. El búho usa la dirección de las plumas y no necesita esas coordenadas.

Estos son los triángulos del modelo adulto con el nivel de detalle reducido, el que usa el juego en combate y cuando detecta varios fotogramas lentos en el paisaje. Los valores se obtienen de la longitud del índice `coarse` dividida entre tres. No miden la velocidad del móvil ni el consumo de batería.

| Criatura | 0.14 | 0.15 |
| --- | ---: | ---: |
| Lince | 19.692 | 18.396 |
| Toro | 18.264 | 15.732 |
| Búho | 20.256 | 15.792 |

## WebGPU en la versión 0.16

En **Cuidar**, junto a la versión, se ve el motor activo. Cuando aparece ⇄ puedes tocarlo para cambiar entre WebGPU y WebGL 2 sin perder la pose ni la partida. La selección dura hasta recargar. El navegador sigue usando WebGL 2 mientras prepara WebGPU. Si falta un adaptador acelerado, falla la compilación o se pierde el dispositivo, la partida puede continuar con WebGL 2 y, si tampoco está disponible, con la animación 2D.

- El sombreador WGSL articula la malla, calcula su profundidad desde el sol y aplica esa misma proyección al cuerpo, el suelo y la hierba. El mapa de sombras mide 1024 × 1024 y la figura usa suavizado de bordes con cuatro muestras.
- Las fibras del lince y del toro nacen sobre los mechones existentes. Sus raíces comparten los pesos del esqueleto y las puntas se mueven con el viento del claro. El reflejo se orienta según el pelo o las plumas del búho.
- El paisaje conserva las capas pintadas y la máscara de contacto de las caricias. En combate, en los retratos y al reducir la calidad del paisaje se usan menos triángulos y muestras de sombra y se omiten las fibras individuales.

Para reproducir la comparación, abrir el mismo paisaje y elegir la misma hora y postura. El parámetro `?gpu=webgl` desactiva WebGPU. Con `?gpu=webgpu` se admite también un adaptador de software para pruebas. Si el navegador no ofrece la API, ese parámetro no la habilita. Comprobar la etiqueta tras volver de segundo plano y al abrir la aplicación instalada.

## Alternativas para móvil

Para mantener la distribución en GitHub Pages conviene distinguir el motor de las funciones gráficas disponibles en el navegador. [Godot 4](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html) exporta a la web con WebGL 2 y su renderizador de compatibilidad. [Unity 6](https://docs.unity3d.com/6000.0/Documentation/Manual/webgl-browsercompatibility.html) también admite navegadores móviles con requisitos de compatibilidad. Una migración tendría sentido si necesitáramos sus editores de animación o un flujo de producción de modelos más amplio. Para mejorar el pelo podemos aprovechar directamente las mallas y el motor de IBERIS.

Si falta densidad en primeros planos, probar [láminas con textura de pelo](https://dev.epicgames.com/documentation/unreal-engine/groom-platform-support-in-unreal-engine) en zonas concretas. Las [capas de pelaje y láminas de borde](https://hhoppe.com/proj/fur/) también aportan volumen, pero al superponer transparencias la GPU puede [procesar el mismo píxel varias veces](https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/finding-and-fixing-hidden-performance-problems-in-mobile-games-with-arm-performance-studio).

Referencias sobre la implementación de WebGPU en [Safari 26](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/) y [Chrome para Android](https://developer.chrome.com/blog/new-in-webgpu-121). [Three.js](https://threejs.org/manual/pages/webgpurenderer) ofrece otra vía para mantener compatibilidad con WebGL 2, aunque habría que adaptar los sombreadores propios a su sistema de materiales.

## Prueba para cada nueva criatura

1. Elegir dos rasgos de la fauna de origen y una postura de guardia que refleje su carácter.
2. Revisar la silueta en negro, de frente, de perfil y de espaldas, al tamaño del combate en móvil. Comprobar que se reconoce sin color ni efectos, siguiendo el [criterio de claridad de Riot Games](https://www.leagueoflegends.com/es-es/news/dev/clarity-in-league/).
3. Revisar las tres edades con luz de día, ocaso y noche. Al girar, atacar y dormir, comprobar que el pelo y las plumas siguen el cuerpo y dejan ver la expresión.
4. Comparar la versión publicada y el prototipo en el mismo móvil físico, a igual resolución, con una criatura en el paisaje y dos en combate. Registrar la mediana y el percentil 95 del tiempo por fotograma tras varios minutos de juego. Valorar si la mejora sigue siendo visible a tamaño real y si aparecen tirones.
