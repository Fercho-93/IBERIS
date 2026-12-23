# IBERIS — Documento de diseño

> Criaturas inspiradas en la fauna ibérica que cuidas, entrenas y llevas al combate.
> Mezcla de mascota virtual (cuidado diario), entrenamiento con minijuegos y combates por turnos.

## 1. Concepto

Adoptas una criatura basada en un animal de la fauna española (lince ibérico, búho real, toro…), con proporciones naturales y rasgos reconocibles como los pinceles negros del lince, los penachos y ojos naranjas del búho o los cuernos del toro.

El juego tiene **tres grandes bloques**:

| Bloque | Qué haces | Qué consigues |
|---|---|---|
| 🏡 **Cuidar** | Dar de comer, jugar, lavar, dormir, curar | Una criatura feliz y sana. El ánimo afecta al combate |
| 🏋️ **Entrenar** | Minijuegos de memoria, precisión, lógica y fuerza | Sube estadísticas y experiencia |
| ⚔️ **Combatir** | Combates por turnos contra rivales y criaturas de otras personas | Experiencia, récord de victorias y, en el futuro, rankings |

Los tres bloques están conectados: **cuidar bien** da ventaja en combate (+10 %), **entrenar** sube las estadísticas
que se usan al luchar, y tanto entrenar como combatir **gastan energía y hambre**, lo que te devuelve al cuidado.

## 2. Criaturas

### Gestos y caricias (v0.5)

Al adoptar, toca un retrato para ver la postura de juego. En el paisaje, mueve el dedo para atraer la atención de
la criatura y tócala para acariciarla. Cada caricia recibe una respuesta mientras está despierta. La primera
suma hasta dos puntos de alegría y la siguiente puede sumar pasado un minuto. El guardado recuerda ese intervalo.
Dormir bloquea las caricias. El jugador puede reducir el movimiento desde los ajustes de accesibilidad del sistema.

El primer minijuego de Entrenar es exclusivo de la especie y mejora el atributo del especial.
Los cuatro juegos comunes permiten trabajar los demás atributos y practicar el principal de otra forma.
Las estadísticas y las reglas de daño siguen siendo las mismas en práctica y en salas privadas.

### Estadísticas
- **Fuerza** 💪 — daño de los ataques básicos (y del especial del toro).
- **Agilidad** 🌀 — quién ataca primero y probabilidad de esquivar (especial del lince).
- **Mente** 🧠 — potencia del especial del búho.
- **Defensa** 🛡️ — reduce el daño recibido y aumenta los PS.

### Necesidades (0–100)
Comida, energía, alegría, higiene y salud cambian con el tiempo real. En juego, las carencias prolongadas reducen
la salud. Por debajo de 30 la criatura enferma y se bloquean el entrenamiento y el combate hasta curarla.
Al regresar tras más de cinco minutos, el refugio limita el desgaste a una hora, conserva la salud y deja una
reserva de 25 en las demás necesidades si ya alcanzaban ese valor. Dormir recupera energía. La criatura no muere.
La [guía del Cuaderno de campo](cuidados/README.md) explica los gestos, los encargos y el ensayo libre.

### Evolución por etapas
| Etapa | Nivel | Cambio |
|---|---|---|
| Cría | 1–4 | Tamaño pequeño |
| Joven | 5–9 | Nueva silueta y tono según el entrenamiento |
| Adulto | 10+ | Final del crecimiento de las patillas, penachos o cuernos |

El atributo con más puntos ganados en minijuegos determina el tono desde el nivel 5.
Fuerza da un tono cobre, Agilidad dorado, Mente ceniza y Defensa umbrío. En empate se conserva el color natural.
Se restan las estadísticas iniciales y los puntos automáticos de cada nivel. El tono se actualiza al cambiar
de especialidad, incluso en la arena. El álbum permite comparar las tres etapas sin cambiar la partida.

### Carácter y vínculo (v0.6)

Cada criatura recibe al azar un carácter al nacer o al cargar por primera vez una partida anterior.
Se guarda en el dispositivo y determina el ritmo de sus gestos, qué dice y qué disfruta más.
Una criatura inquieta prefiere jugar, una afectuosa busca caricias y una curiosa disfruta del entrenamiento.

El vínculo sube hasta 100. Acariciar, lavar y acostar suman 2 puntos. Comer, jugar, entrenar y combatir suman 3.
Curar suma 4. La actividad favorita da 2 puntos más. Cada acción puntúa una vez por minuto y los intentos
bloqueados no cuentan. A partir de 20 puntos, si está feliz, la criatura saluda al abrir el juego.
A los 50 y 80 puntos, el entrenamiento pasa a consumir 11 y 10 de energía respectivamente.

### Tipos (hábitats) y ventajas
Triángulo: **Dehesa › Monte › Noche › Dehesa** (el ataque especial hace ×1,5 al tipo débil y ×0,75 al fuerte).

### Especies del prototipo
| Especie | Tipo | Punto fuerte | Básico | Especial |
|---|---|---|---|---|
| Lince ibérico | Monte | Agilidad | Mordisco | Zarpazo veloz |
| Búho real | Noche | Mente | Picotazo | Ulular hipnótico |
| Toro | Dehesa | Fuerza | Topetazo | Embestida |

### Próximas especies (propuesta)
- **Águila imperial ibérica** — tipo nuevo *Cielo*.
- **Lobo ibérico** — Monte, equilibrado, ataque en manada.
- **Oso pardo cantábrico** — Monte, mucha defensa.
- **Cabra montés** — Roca/Monte, agilidad en terreno difícil.
- **Quebrantahuesos** — Cielo, legendario.
- **Flamenco** — tipo *Agua* (Doñana, marismas).
- **Tortuga mora**, **camaleón común**, **gato montés**, **urogallo**, **meloncillo**, **desmán ibérico** (rareza).

Al ampliar especies conviene pasar a 5–6 tipos (Monte, Noche, Dehesa, Cielo, Agua, Roca) con su propia tabla.

## 3. Entrenamiento (minijuegos)

Cada sesión terminada gasta entre 10 y 12 de energía y 6 de comida, y da de 0 a 3 puntos en una
estadística según la puntuación, además de 5 a 20 XP. Consulta la [guía de movimiento y entrenamiento](movimiento-movil.md)
para los controles, las reglas de puntuación y la incorporación de nuevas especies.

| Minijuego | Habilidad | Estadística |
|---|---|---|
| Rastro fugaz (lince) | Encontrar la huella entre marcas del monte cada vez más deprisa | Agilidad |
| Constelaciones (búho) | Reconstruir la posición de las estrellas en cualquier orden | Mente |
| Empuje (toro) | Dosificar el impulso para que el tronco se detenga entre dos banderas | Fuerza |
| 🧠 Memoria | Repetir secuencias de colores que van creciendo | Mente |
| 🎯 Precisión | Parar una aguja dentro de una zona que se estrecha | Agilidad |
| 🧩 Lógica | Series numéricas y cálculo contrarreloj (30 s) | Defensa |
| 💪 Fuerza | Golpear el tronco lo más rápido posible (8 s) | Fuerza |

Otras posibilidades para futuras especies incluyen encontrar parejas, resolver un laberinto, seguir un ritmo
y estimar cuántos animales hay en una escena.

## 4. Combate

- Por turnos, 1 contra 1. Tres acciones: **ataque básico**, **ataque especial** (más potente, usa el tipo, se recarga
  durante 2 turnos) y **defender** (siempre va primero, reduce el daño a la mitad y recupera un 5 % de PS).
- Ataca primero quien tenga más agilidad.
- Daño ≈ poder × (1 + estadística/8) × 10/(10 + defensa rival) × tipo × crítico × ánimo × aleatorio(0,85–1,15).
- Ganar da más experiencia cuanto más nivel tenga el rival.

### Combates online en tiempo real (ya funciona)
- Cada persona entra con **su propia criatura** (sus estadísticas, nivel y ánimo).
- Dos formas de encontrar rival: **Buscar rival** (emparejamiento aleatorio) o **sala privada** con un código de
  5 caracteres para jugar con un amigo.
- **Turnos simultáneos:** los dos eligen movimiento a la vez (30 s por turno). Cuando ambos han elegido, el servidor
  resuelve el turno y los dos móviles ven la misma animación.
- Si alguien no elige a tiempo se le asigna un ataque básico; tras 3 turnos seguidos sin elegir pierde por inactividad.
  Si alguien se desconecta o abandona, el otro gana.
- El servidor es la **autoridad**: los móviles solo envían el movimiento elegido, y el daño se calcula en el servidor
  con el mismo motor (`js/engine.js`) que usa la app sin conexión.
- Ganar online da algo más de experiencia que ganar a la máquina.

Pendiente para la versión de las stores:
- **Cuentas de usuario** y criaturas guardadas en el servidor. Ahora las estadísticas vienen del móvil (el servidor
  solo comprueba que sean razonables), así que un jugador con conocimientos podría inflarlas.
- ✅ Reconexión: si se corta la red o se bloquea el iPhone, hay 20 s para volver al mismo combate.
- Emparejamiento por nivel parecido, ranking/ligas y lista de amigos.

## 5. Plataforma y arquitectura

**Objetivo: app móvil publicada en Google Play y App Store.**

```
 App (móvil)                                   Servidor de combates (Node.js)
 ┌───────────────────────────────┐             ┌──────────────────────────────┐
 │ Interfaz HTML/CSS/JS           │  WebSocket  │ Socket.io: cola, salas,      │
 │ Cuidado, minijuegos, práctica  │◀──────────▶│ turnos, temporizador         │
 │ js/engine.js (motor combate)   │ (Socket.io) │ js/engine.js (mismo motor)   │
 │ Guardado local                 │             │ Futuro: cuentas + base datos │
 └───────────────────────────────┘             └──────────────────────────────┘
   empaquetada con Capacitor → Android (.aab) e iOS (.ipa)
```

- **App:** el juego está hecho con tecnología web. Se empaquetará con **Capacitor**, que lo convierte en una app
  nativa de Android e iOS publicable en las stores y da acceso a notificaciones, vibración, etc. Ventaja: se
  aprovecha todo lo hecho y un único código sirve para los dos sistemas.
- **Servidor:** Node.js + Socket.io (`server/index.js`). Se puede alojar en Render, Railway, Fly.io o un VPS.
  Para producción tiene que ir por `https://` (las stores no permiten conexiones sin cifrar).
- **Cuentas y datos (siguiente fase):** base de datos (p. ej. PostgreSQL, o un servicio como Supabase) con usuarios,
  criaturas, récords y ranking; inicio de sesión con Google y Apple (Apple lo exige si hay otros inicios de sesión).
- **Requisitos de publicación:** cuenta de Google Play Developer (pago único de 25 $) y Apple Developer Program
  (99 $/año); para compilar iOS hace falta un Mac con Xcode (o un servicio de compilación en la nube). Política de
  privacidad, clasificación por edades y, si el público incluye menores, cumplir las normas para apps infantiles.

## 6. Hoja de ruta

1. ✅ Prototipo: 3 especies, cuidado, 4 minijuegos y combate contra la máquina.
2. ✅ Combates online en tiempo real (servidor autoritativo, emparejamiento y salas privadas).
3. ✅ App de iOS con Capacitor (ver `docs/IOS.md`). Pendiente: probar en iPhone real, servidor con https, TestFlight.
4. Cuentas de usuario y criaturas guardadas en el servidor (antitrampas), reconexión y ranking.
5. Más especies y tipos; evoluciones ramificadas según el entrenamiento.
6. Objetos y economía (bellotas como moneda, comida especial, accesorios).
7. Recordatorio local opcional al día siguiente, sonido y música.
8. Publicación en Google Play y App Store.
9. Contenido educativo: ficha de cada animal real (hábitat, estado de conservación).

## Dirección artística (desde v0.4)

- Estilo de ilustración naturalista con animales con proporciones reales, línea limpia, colores suaves y paisajes ibéricos (monte, bosque de montaña y dehesa).
- Cinco estados por animal: feliz, normal, triste, dormido y enfermo. El estado se lee en la postura, sin símbolos ni caras humanas.
- Todas las ilustraciones miran a la derecha y comparten escala; en combate el rival se refleja.
- Interfaz de papel: panel claro bajo el paisaje, tipografía Alegreya, iconos de línea propios (sin emojis).
- Hay 45 ilustraciones de criaturas, con cinco estados por etapa y especie. Los paisajes se oscurecen al dormir.

### Cómo animar otra especie

En `js/poses.js` cada postura define los pivotes y contornos de sus partes móviles sobre el lienzo de 640 × 640. Las poses de joven y adulto se normalizan desde 320 × 320.
El eje de cada pieza cae dentro de la unión con el cuerpo. Deja espacio entre el contorno y las extremidades
vecinas. Las orejas heredan el giro de la cabeza. Un objeto vacío permite animar sólo la respiración.
Si cambia el dibujo de una etapa habrá que definir sus propios puntos de articulación.

En `js/animation.js` el lienzo reutiliza los recortes durante toda la postura. Los efectos de los ataques
siguen los eventos del motor. El reflejo del rival se aplica al conjunto en CSS. Comprueba los cinco estados,
los dos lados de la arena, el cambio de postura durante los cuidados y el modo de movimiento reducido.
