# Un rato en el valle

Diseño de **Cuidar** y **Encargos** en IBERIS 0.27.0 · 23 de diciembre de 2026

**Cómo jugar.** Elige qué quieres hacer y deja que tu compañero complete el gesto. Por ejemplo, sujeta la hoja delante de Ascua. Al moverla la sigue con la mirada. Cuando la sueltas, salta, la atrapa y te la devuelve al otro lado. Ya has jugado. Si vuelves a moverla, es porque quieres ver qué hará esta vez.

[Jugar en el valle](../../index.html) · [Probar todos los cuidados y encargos sin guardar](index.html)

En la partida se usa el animal adoptado. Toca su barra de vínculo para consultar **Sus gustos** en **Evoluciones**. El modo de prueba abre las mismas escenas con un compañero temporal. Elige especie y actividad en los desplegables, incluso para curar o despertar. Pulsa **Por toques** para jugar sin arrastrar, también con teclado. La prueba empieza en silencio y cada cambio de actividad crea otro animal. No lee ni modifica la partida.

## Qué sabemos

- Las escenas de [Cuidar](../../js/care.js) responden a la posición del dedo. La [lógica de cuidados](../../js/care-state.js) vuelve a comprobar las necesidades al completar el intercambio. El [hábitat](../../js/habitat.js) permite acariciar directamente y recordar la zona descubierta.
- Los diseñadores de *Petz* describen cómo tanto la persona como la mascota pueden buscar un juguete e iniciar la actividad. También explican cómo combinan preferencias y variaciones. [Presentación de Adam Frank y Andrew Stern](https://www.gamedeveloper.com/design/gdc-classic-multiple-character-interaction-in-i-petz-i-games).
- [Apple recomienda manipulación directa y respuesta inmediata en iOS](https://developer.apple.com/videos/play/wwdc2014/602/?time=1439). Esto se traduce en mover el objeto con el dedo, orientar la mirada al acercarlo y mostrar el efecto en el animal antes de actualizar la barra.
- [Pokémon GO permite una alimentación rápida y describe reacciones individuales](https://pokemongo.com/news/buddyadventurelaunch?hl=es). Conviene que la interacción expresiva y la alternativa breve tengan el mismo resultado. El jugador puede estar explorando una tarde o tener solo unos segundos por la mañana.

Estas fuentes documentan precedentes. La diversión, las preferencias y las duraciones siguientes son hipótesis para probar con jugadores de IBERIS.

## Seis cuidados en el propio paisaje

### Acariciar · Descubrir dónde le gusta

**Probar durante 2–5 segundos.** El animal ofrece una zona. La primera pasada obtiene respuesta. Al dejar quieta la mano un instante, el animal se acerca por iniciativa propia. La escena reconoce una pausa de 350 ms. Una caricia rápida también cuenta.

| Compañero | Invitación | Respuesta |
| --- | --- | --- |
| Ascua | Gira una mejilla hacia tu mano | Se frota y al separarte ofrece el otro lado |
| Selene | Inclina la coronilla | Entorna los ojos y ahueca las plumas con la pausa |
| Brezal | Adelanta el pecho | Carga el peso delante y devuelve un leve empujón con el hocico |

El primer acierto deja una nota en el álbum y retira la pista visual. En la escena puedes seguir acariciando sin salir.

[Nintendo documenta caricias en zonas agradables](https://www.nintendo.com/jp/topics/article/d4c121ea-d14a-11e5-b9a1-063b7ac45a6d). [Este estudio de interacción háptica](https://www.mdpi.com/2079-9292/12/9/2069) explora la iniciativa de la mascota en realidad virtual. La pausa táctil es una adaptación propuesta para móvil.

### Jugar · Un intercambio por especie

**Probar durante 8–15 segundos.** Una devolución basta para completar la sesión. Dejar el juguete a mano para otra ronda libre. Sin contador de aciertos, derrota ni secuencia correcta.

| Compañero | Acción | Qué se puede descubrir al repetir |
| --- | --- | --- |
| Ascua | Deslizar una hoja de roble y soltarla | Cambiar de lado altera dónde la devuelve. La velocidad del gesto cambia el acecho y la altura del salto |
| Selene | Tocar dos campanillas en cualquier orden | La respuesta conserva tus dos notas y añade una tercera. Las flores se iluminan en el mismo orden para poder jugar en silencio |
| Brezal | Pasarle una pelota de corcho por un lado | El ángulo cambia la devolución. Un pase corto lo amortigua y uno largo lo sale a buscar |

El ejemplo de juguetes compartidos de [*Petz*](https://www.gamedeveloper.com/design/gdc-classic-multiple-character-interaction-in-i-petz-i-games) y el jardín musical de [*Bird Alone*](https://apps.apple.com/us/app/bird-alone/id1435827876) inspiran estas propuestas. [Rastro fugaz](../../js/reto-lince.js), [Constelaciones](../../js/reto-buho.js) y [Empuje](../../js/reto-toro.js) ya cubren perseguir un patrón, memorizar y apuntar bajo reglas de entrenamiento. Aquí el animal responde a la intención del jugador.

### Alimentar y dar de comer · Una misma merienda

**Probar durante 4–8 segundos.** Hay un pan de estrella listo. Partirlo es opcional. Al moverlo, los ojos se anticipan al cuello. Al retirarlo, la criatura espera. Al soltarlo cerca de la boca, acepta la ración y mastica. La zona de entrega sigue la cara, incluso cuando se inclina.

Ascua olfatea y da dos mordisquitos. Selene ladea la cabeza antes de usar el pico. Brezal mastica de lado. Probar si el jugador distingue cómo prefiere recibirlo cada uno. Ambas presentaciones sacian igual. Cada animal tiene una preferencia por el pan entero o partido. Acertar la añade al álbum y permite anticiparla en la siguiente merienda.

[*Toca Kitchen* permite elegir y preparar comida para descubrir las preferencias de sus personajes](https://www.tocaboca.com/apps). El pan es un objeto de fantasía del valle.

### Lavar · Seguir la huella de la aventura

**Probar durante 5–10 segundos.** Una pasada convierte el barro en espuma. Otra lo aclara. Se pueden atravesar las dos manchas de una vez. El área limpia y las gotas muestran qué falta. Tras jugar, entrenar, combatir o hacer un encargo se ven briznas sobre el lince, polen sobre el búho o barro sobre el toro. En la última pasada cada especie reacciona a su manera.

Hay dos zonas que se pueden limpiar con dos pasadas o toques por zona. Con la higiene por encima de 95 se ofrece un cepillado gratuito. [Nintendo muestra el proceso de esponja, espuma, aclarado y cepillado](https://www.nintendo.com/jp/topics/article/d4c121ea-d14a-11e5-b9a1-063b7ac45a6d).

### Curar · La hoja de luz

**Probar durante 2–4 segundos.** La hoja mágica disipa la neblina al acercarla al pecho. Al soltarla, el animal recupera la expresión y responde. Para Ascua, un destello entre las manchas. Para Selene, alas abiertas y una nota. Para Brezal, la cabeza erguida y pequeñas flores junto a las pezuñas.

Facilitar la recuperación es especialmente importante porque por debajo de 30 de salud se bloquean el combate y el entrenamiento. Sin cronómetro, consumibles, prueba de precisión ni penalización por retirar la mano. [El cuidado de estados tras un combate en Pokémon Refresh](https://press.pokemon.com/en-CA/NEW-DETAILS-AND-MORE-DIFFERENCES-BETWEEN-POKEMON-SUN-AND-POKEMON-81776) ofrece un precedente para vincular la recuperación a un gesto de cuidado.

### Dormir y despertar · La última luciérnaga

**Probar durante 3–5 segundos.** Bajar la luciérnaga a la hierba apaga el claro de forma gradual. Al devolverla al cielo entra la luz. Soltar a medio camino permite arrepentirse. Elige «A la hierba» o «Al cielo» en el modo por toques.

La criatura se acurruca mientras oscurece el valle y se estira al despertar. La partida se guarda al soltar la luciérnaga. [*Nighty Night Forest* combina el apagado de luces con sorpresas específicas de cada animal](https://foxandsheep.com/apps-for-kids/bedtime-kids-app-nighty-night-forest/).

## Encargos del valle

En [Encargos](../../js/encargos.js) hay un oficio opcional para cada especie. El jugador hace una parte y el animal termina el trabajo. El resultado se ve en el paisaje al volver. [*Tamagotchi Plaza* organiza actividades alrededor de pequeños oficios y pedidos](https://es.bandainamcoent.eu/tamagotchi/tamagotchi-plaza).

- **Ascua, guía del monte.** Aparta unas zarzas para abrir un paso. El lince cruza y acompaña a una cría de regreso.
- **Selene, mensajera.** Dobla una hoja alrededor de una carta y elige una ventana iluminada. El búho vuelve con un dibujo del destinatario.
- **Brezal, jardinero.** El toro abre un surco, tú esparces las semillas y él las cubre con el hocico. Al volver, encuentras flores.

No hay rachas, plazos, nueva moneda ni pérdida de energía. El camino del lince, la ventana elegida para el búho y el color de la primera semilla del toro permiten descubrir siete recuerdos. Cada compañero guarda su colección y deja el último recuerdo en el paisaje.

## Efectos en la partida

El carácter cambia las invitaciones y la iniciativa. Un inquieto salta con más entusiasmo, un afectuoso se acerca a la mano y un curioso sigue los objetos con más atención. La edad influye en la escala, los puntos de contacto y las invitaciones a jugar. Los efectos sobre [las necesidades](../../js/state.js) y [el vínculo](../../js/companion.js) se limitan a 0–100.

| Acción | Momento de confirmación | Efectos actuales | Vínculo base |
| --- | --- | --- | ---: |
| Acariciar | Al soltar sobre la criatura | Hasta +2 alegría una vez por minuto | +2 |
| Jugar | Al recibir la primera devolución | +25 alegría, −10 energía, −5 comida, +2 XP. Requiere al menos 10 de energía | +3 |
| Comer | Al aceptar el primer bocado | +30 comida, −4 higiene. Disponible con comida de 95 o menos | +3 |
| Lavar | Al aclarar la última zona | +45 higiene, −2 alegría | +2 |
| Curar | Al colocar la hoja | +40 salud, −5 alegría. Disponible con salud inferior a 60 | +4 |
| Dormir | Al soltar la luz abajo | +3 energía por minuto hasta 100. Despertar antes es libre | +2 |

El vínculo solo se concede una vez por actividad cada 60 segundos. La favorita aporta 2 puntos adicionales. Despertar no da vínculo. Mantener la limitación independiente de la respuesta visual. El cepillado tampoco consume alegría.

Los gestos en curso se cancelan al perder la captura o salir. La recompensa solo se concede al completar el intercambio. Si Jugar provoca una evolución, el aviso aparece junto a los XP obtenidos.

En el iPhone, mantener objetivos amplios, de al menos 44 × 44 puntos en la interfaz nativa, y alejar la zona activa de los bordes. Mostrar el objeto encima del pulgar para que se vea el punto de contacto. Usar alternativas por toques con nombres claros, teclado, formas y texto además del sonido. Respetar movimiento reducido. [Apple, controles táctiles](https://developer.apple.com/videos/play/wwdc2024/10085/), [W3C, alternativas al arrastre](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements) y [W3C, cancelación](https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html).

**Corrección de sueño en 0.27.0.** Con energía inicial 70, la criatura duerme diez minutos hasta alcanzar 100. Si vuelves tras veinte minutos, los diez minutos despierta consumen cinco puntos. [Las pruebas](../../test/care-state.test.js) verifican que el cálculo al volver del bloqueo coincide con las actualizaciones periódicas, incluida la salud.

## Propuesta de prueba con jugadores

**Primera ronda.** Probaría Jugar con Ascua para medir reciprocidad y Comer con los tres para medir la comodidad de una acción frecuente. Después probaría las caricias y el lavado. Reservaría una sesión corta para comprobar que curar y dormir son fáciles incluso con prisa.

1. Probar con 6–8 personas, alternando quién empieza con el sistema anterior y quién empieza con los gestos. Igualar personaje, carácter, necesidades y recompensas. Para comparar la primera impresión, ocultar las pistas al principio en ambas versiones. El modo de prueba sirve para ensayar los gestos. Una prueba controlada con progreso requiere simular o igualar la recompensa en ambas variantes.
2. Pedir «Dale de comer» o «Juega con él» sin explicar el gesto. Observar si la persona empieza sola, retira y vuelve a acercar el objeto, completa la tarea y explica qué provocó la reacción. Anotar los fallos de puntería y las órdenes accidentales de marcha.
3. Tras el primer intercambio de juego ofrecer **Otra vez, sin coste ni premio** y **Terminar** con el mismo peso. Contar la repetición voluntaria sobre todos los inicios. Separar abandonos y reintentos por error. Preguntar por disfrute y esfuerzo por separado. Repetir otro día para aislar el efecto de novedad.
4. En curación o sueño, observar si el jugador elige el gesto o la vía breve en la próxima ocasión natural. Comprobarlo en silencio, con una mano, con VoiceOver y con movimiento reducido. En el teléfono, interrumpir antes y después de confirmar, rotar la pantalla y añadir un segundo dedo.
5. Conservar el gesto si se entiende y se vuelve a elegir. Si al quinto uso casi todos buscan el atajo, recortar pasos o dejarlo como juego libre. Detener la integración ante pérdidas de progreso, premios dobles o un cuidado esencial inaccesible. Una muestra pequeña sirve para descubrir problemas. Las preferencias de toda la comunidad requieren una prueba posterior más amplia.

La comprobación técnica de las escenas se hizo en WebKit y Chromium de escritorio con tamaños móviles simulados. Quedan pendientes las sesiones con jugadores y la validación física en iPhone.
