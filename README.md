# IBERIS

Juego de mascotas virtuales basadas en la fauna ibérica: **cuida** a tu criatura, **entrénala** con minijuegos y
**combate** contra otras.

## Cómo jugar

Abre `index.html` en el navegador (no necesita instalar nada). La partida se guarda en el propio navegador.

- **Cuidar:** comer, jugar, lavar, dormir y curar. Las necesidades bajan con el tiempo real.
- **Entrenar:** minijuegos de memoria, precisión, lógica y fuerza que suben las estadísticas.
- **Combatir:** combates por turnos contra rivales, o contra la criatura de un amigo usando su código.

Especies disponibles: lince ibérico, búho real y toro.

## Estructura

```
index.html        Pantallas y estructura
css/style.css     Estilos (pensado para móvil)
js/data.js        Especies, tipos y utilidades
js/state.js       Estado, paso del tiempo, guardado, rivales y códigos
js/sprites.js     Dibujos SVG de las criaturas y sus expresiones
js/training.js    Minijuegos de entrenamiento
js/battle.js      Sistema de combate
js/main.js        Interfaz y flujo del juego
docs/DISENO.md    Documento de diseño y hoja de ruta
```
