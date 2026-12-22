# IBERIS

Juego de mascotas virtuales basadas en la fauna ibérica: **cuida** a tu criatura, **entrénala** con minijuegos y
**combate en tiempo real** contra las criaturas de otras personas. Objetivo: app móvil para Google Play y App Store.

## Cómo jugar

Necesitas [Node.js](https://nodejs.org) 24 o superior.

```bash
npm install
npm start          # abre http://localhost:3000
```

Para probar un combate online en tu ordenador, abre `http://localhost:3000` en dos ventanas (una de ellas en modo
incógnito, para que cada una tenga su propia criatura) y pulsa **Buscar rival** en las dos.
Para probar desde el móvil en la misma red wifi, abre `http://IP-DE-TU-ORDENADOR:3000`.

Sin servidor también puedes abrir `index.html` directamente: funciona todo menos el combate online.

- **Cuidar:** toca a tu compañero para acariciarlo. También puedes darle de comer, jugar, lavarlo, dejarlo dormir y curarlo. Las necesidades bajan con el tiempo real.
- **Entrenar:** el primer minijuego potencia el ataque especial de tu especie. El lince destaca en Precisión, el búho en Memoria y el toro en Fuerza. Los cuatro juegos siguen disponibles.
- **Combatir:** online contra otras personas (rival aleatorio o sala privada con código) o práctica contra la máquina.

## App de iPhone

El proyecto de Xcode está en `ios/` (Capacitor). En un Mac con Xcode:

```bash
npm run ios        # prepara el juego y abre Xcode
```

Guía completa (probar en tu iPhone, servidor, TestFlight, App Store): [docs/IOS.md](docs/IOS.md).
Cada vez que se sube código, GitHub compila la app en un Mac y la abre en el simulador de iPhone (pestaña *Actions*).

## Pruebas

```bash
npm test           # pruebas de criaturas y del servidor de combates
```

## Estructura

```
index.html            Pantallas y estructura
css/style.css         Estilos (pensado para móvil)
js/config.js          Configuración (dirección del servidor en producción)
js/native.js          Funciones del iPhone: vibración, notificaciones, guardado
js/data.js            Especies, tipos y utilidades (compartido con el servidor)
js/engine.js          Motor de combate (compartido con el servidor)
js/state.js           Estado, paso del tiempo, guardado y rivales de la máquina
js/sprites.js         Ilustraciones de las criaturas, paisajes e iconos
img/                  Ilustraciones (especie-etapa-estado.webp) y paisajes (fondo-*.webp)
css/fonts/            Tipografías Alegreya y Alegreya Sans (licencia libre OFL)
js/poses.js           Articulaciones de cada ilustración
js/animation.js       Gestos, caricias y reacciones en el lienzo 2D
js/training.js        Minijuegos de entrenamiento
js/battle.js          Interfaz de combate y combate contra la máquina
js/online.js          Combate online (cliente)
js/vendor/            Librería cliente de Socket.io
ios/                  Proyecto de Xcode de la app de iPhone
scripts/build-web.js  Copia el juego a www/ para meterlo en la app
server/index.js       Servidor de combates en tiempo real
test/                 Pruebas automáticas
docs/DISENO.md        Documento de diseño, arquitectura y hoja de ruta
docs/IOS.md           Guía de la app de iOS y publicación en el App Store
```
