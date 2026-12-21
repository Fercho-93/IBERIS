# IBERIS — Documento de diseño

> Criaturas inspiradas en la fauna ibérica que cuidas, entrenas y llevas al combate.
> Mezcla de mascota virtual (cuidado diario), entrenamiento con minijuegos y combates por turnos.

## 1. Concepto

Adoptas una criatura basada en un animal de la fauna española (lince ibérico, búho real, toro…), con estética
*chibi* propia: cabeza grande, ojos expresivos y rasgos reconocibles del animal real (los pinceles negros del lince,
los penachos y ojos naranjas del búho, los cuernos del toro).

El juego tiene **tres grandes bloques**:

| Bloque | Qué haces | Qué consigues |
|---|---|---|
| 🏡 **Cuidar** | Dar de comer, jugar, lavar, dormir, curar | Una criatura feliz y sana. El ánimo afecta al combate |
| 🏋️ **Entrenar** | Minijuegos de memoria, precisión, lógica y fuerza | Sube estadísticas y experiencia |
| ⚔️ **Combatir** | Combates por turnos contra rivales y criaturas de otras personas | Experiencia, récord de victorias y, en el futuro, rankings |

Los tres bloques están conectados: **cuidar bien** da ventaja en combate (+10 %), **entrenar** sube las estadísticas
que se usan al luchar, y tanto entrenar como combatir **gastan energía y hambre**, lo que te devuelve al cuidado.

## 2. Criaturas

### Estadísticas
- **Fuerza** 💪 — daño de los ataques básicos (y del especial del toro).
- **Agilidad** 🌀 — quién ataca primero y probabilidad de esquivar (especial del lince).
- **Mente** 🧠 — potencia del especial del búho.
- **Defensa** 🛡️ — reduce el daño recibido y aumenta los PS.

### Necesidades (0–100)
Hambre, Energía, Alegría, Higiene y Salud. Bajan con el tiempo real, también con el juego cerrado (máx. 24 h de
cálculo). Si el hambre, la higiene o la energía se quedan muy bajas, baja la salud; con salud < 30 la criatura enferma
y no puede entrenar ni combatir hasta curarla. **No muere**: la idea es que el castigo sea suave para no frustrar.

### Evolución por etapas
| Etapa | Nivel | Cambio |
|---|---|---|
| Cría | 1–4 | Tamaño pequeño |
| Joven | 5–9 | Crece |
| Adulto | 10+ | Tamaño completo y rasgos más marcados (cuernos, penachos) |

Futuro: formas adultas distintas según cómo lo hayas entrenado (p. ej. un lince entrenado en Mente evoluciona a una
variante diferente que uno entrenado en Fuerza).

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

Cada minijuego dura menos de un minuto, gasta 12 de energía y 6 de hambre, y da de 0 a 3 puntos en una
estadística según la puntuación (★☆☆ … ★★★) más experiencia.

| Minijuego | Habilidad | Estadística |
|---|---|---|
| 🧠 Memoria | Repetir secuencias de colores que van creciendo | Mente |
| 🎯 Precisión | Parar una aguja dentro de una zona que se estrecha | Agilidad |
| 🧩 Lógica | Series numéricas y cálculo contrarreloj (30 s) | Defensa |
| 💪 Fuerza | Golpear el tronco lo más rápido posible (8 s) | Fuerza |

Ideas para más minijuegos: encontrar parejas, puzle deslizante, "¿cuál es diferente?", ritmo/música, laberinto,
seguir el rastro del animal (atención), contar animales en una escena (estimación rápida).

## 4. Combate

- Por turnos, 1 contra 1. Tres acciones: **ataque básico**, **ataque especial** (más potente, usa el tipo, se recarga
  durante 2 turnos) y **defender** (siempre va primero, reduce el daño a la mitad y recupera un 5 % de PS).
- Ataca primero quien tenga más agilidad.
- Daño ≈ poder × (1 + estadística/8) × 10/(10 + defensa rival) × tipo × crítico × ánimo × aleatorio(0,85–1,15).
- Ganar da más experiencia cuanto más nivel tenga el rival.

### Combates contra otras personas
- **Prototipo (ya funciona):** cada jugador tiene un *código de criatura*. Si un amigo pega tu código, lucha contra tu
  criatura controlada por la máquina (combate asíncrono, sin servidor).
- **Siguiente fase:** combates en tiempo real con un servidor (WebSockets o un servicio tipo Firebase/Supabase),
  cuentas de usuario, salas con código, ranking semanal y validación de las estadísticas en el servidor para evitar
  trampas (ahora el código se puede manipular).

## 5. Plataforma y tecnología

- Prototipo web (HTML, CSS y JavaScript sin dependencias), pensado para el móvil. Se abre con `index.html` y se puede
  publicar gratis con GitHub Pages.
- Guardado en el propio navegador (`localStorage`).
- Más adelante: convertir en PWA instalable y con notificaciones ("¡Lucero tiene hambre!"), y valorar una app nativa.

## 6. Hoja de ruta

1. ✅ Prototipo: 3 especies, cuidado, 4 minijuegos, combate contra la máquina y contra códigos de amigos.
2. Más especies y tipos; evoluciones ramificadas según el entrenamiento.
3. Objetos y economía (bellotas como moneda, comida especial, accesorios).
4. Multijugador en tiempo real con servidor y ranking.
5. PWA con notificaciones; sonido y música.
6. Contenido educativo: ficha de cada animal real (hábitat, estado de conservación), en colaboración con el contenido del juego.
