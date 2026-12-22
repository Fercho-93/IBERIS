# IBERIS · Diseño de las criaturas guerreras

La postura debe sugerir cómo lucha cada criatura, incluso en reposo. Esta revisión se centra en la estética. Las físicas y el comportamiento de cada especie se revisarán en otra fase.

## Decisiones para las tres especies

El lince y el toro se sostienen sobre dos piernas. Los brazos quedan libres y las manos se distinguen de los pies. El búho conserva las alas. La [guía de diseño de Rivals of Aether II](https://rivals2.com/workshop/knowledge-base/character-creation/character-creation-styleguide/) recomienda simplificar la anatomía, destacar las extremidades y conservar los rasgos que permiten reconocer al animal.

| Criatura | Qué debe leerse en la silueta | Acento de color |
| --- | --- | --- |
| Lince ibérico | Agilidad, orejas con pinceles y garras visibles en guardia | Pañuelo verde azulado sobre el pelaje cálido |
| Toro | Peso, cuernos y hombros anchos reforzados por las hombreras | Tela roja |
| Búho real | Alas plegadas que caen como un manto | Broche azul |

## Cómo llevarlo al juego

La [guía de modelado de Rivals of Aether II](https://rivals2.com/workshop/knowledge-base/character-creation/character-model-overiew/) describe un flujo de Blender a Unreal mediante FBX y piezas vinculadas a un mismo esqueleto. En IBERIS mantenemos WebGL 2, glMatrix y las mallas procedimentales con esqueletos propios. El criterio compartido es que el equipo acompañe al cuerpo al cambiar de postura.

La [guía de texturas de Rivals of Aether II](https://rivals2.com/workshop/knowledge-base/character-creation/texture-your-character/) combina mapas de contorno, rugosidad, metal y sombreado. En IBERIS cada parte de la malla lleva un identificador de material que permite reservar los reflejos más marcados para las piezas de metal y las gemas.

Arc System Works explica en [su presentación de Guilty Gear Xrd para GDC](https://media.gdcvault.com/gdc2015/presentations/Motomura_Junya_GuiltyGearXrd.pdf#page=13) cómo combinó Unreal Engine 3, modelos 3D y sombreadores propios para conseguir la luz de una ilustración. En IBERIS agrupamos los tonos de luz y sombra en el sombreador de WebGL y suavizamos la transición con la luz del paisaje. El brillo más intenso debe dejar visibles los ojos y la expresión.

## Prueba para cada nueva criatura

1. Elegir dos rasgos de la fauna de origen y una postura de guardia que refleje su carácter.
2. Revisar la silueta en negro, de frente, de perfil y de espaldas, al tamaño del combate en móvil. Comprobar que se reconoce sin color ni efectos, siguiendo el [criterio de claridad de Riot Games](https://www.leagueoflegends.com/es-es/news/dev/clarity-in-league/).
3. Añadir un acento de color y comprobar las tres edades con luz de día, ocaso y noche. Si un adorno tapa la cara o confunde la posición de las extremidades, simplificarlo.
