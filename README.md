# IBERIS

Juego de mascotas virtuales basadas en la fauna ibérica: **cuida** a tu criatura, **entrénala** con minijuegos y
**combate en tiempo real** contra las criaturas de otras personas. Objetivo: app móvil para Google Play y App Store.

## Cómo jugar

Necesitas [Node.js](https://nodejs.org) 18 o superior.

```bash
npm install
npm start          # abre http://localhost:3000
```

Para probar un combate online en tu ordenador, abre `http://localhost:3000` en dos ventanas (una de ellas en modo
incógnito, para que cada una tenga su propia criatura) y pulsa **Buscar rival** en las dos.
Para probar desde el móvil en la misma red wifi, abre `http://IP-DE-TU-ORDENADOR:3000`.

Sin servidor también puedes abrir `index.html` directamente: funciona todo menos el combate online.

- **Cuidar:** comer, jugar, lavar, dormir y curar. Las necesidades bajan con el tiempo real.
- **Entrenar:** minijuegos de memoria, precisión, lógica y fuerza que suben las estadísticas.
- **Combatir:** online contra otras personas (rival aleatorio o sala privada con código) o práctica contra la máquina.

## Pruebas

```bash
npm test           # pruebas del servidor de combates
```

## Estructura

```
index.html            Pantallas y estructura
css/style.css         Estilos (pensado para móvil)
js/data.js            Especies, tipos y utilidades (compartido con el servidor)
js/engine.js          Motor de combate (compartido con el servidor)
js/state.js           Estado, paso del tiempo, guardado y rivales de la máquina
js/sprites.js         Dibujos SVG de las criaturas y sus expresiones
js/training.js        Minijuegos de entrenamiento
js/battle.js          Interfaz de combate y combate contra la máquina
js/online.js          Combate online (cliente)
js/vendor/            Librería cliente de Socket.io
server/index.js       Servidor de combates en tiempo real
test/                 Pruebas automáticas
docs/DISENO.md        Documento de diseño, arquitectura y hoja de ruta
```
