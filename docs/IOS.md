# IBERIS en iOS — guía paso a paso

La app de iPhone se construye con **Capacitor**: el juego (HTML/CSS/JS) va dentro de una app nativa de iOS que da
acceso a la vibración, las notificaciones y el almacenamiento del iPhone. El proyecto de Xcode está en `ios/`.

## Qué hay ya hecho

| Tema | Estado |
|---|---|
| Proyecto de Xcode (Capacitor 9, Swift Package Manager, iOS 16+) | ✅ `ios/App/App.xcodeproj` |
| Solo iPhone, en vertical, idioma español | ✅ |
| Icono (1024×1024, sin transparencia) y pantalla de arranque | ✅ |
| Notch, Dynamic Island y barra de inicio respetados | ✅ |
| Vibración (Taptic Engine) al cuidar, golpear y ganar/perder | ✅ |
| Notificaciones locales: "¡Lucero tiene hambre!" cuando sales de la app | ✅ |
| Guardado nativo (iOS puede borrar el almacenamiento web si falta espacio) | ✅ |
| Reconexión a un combate online si se bloquea la pantalla o se corta la red (20 s) | ✅ |
| Manifiesto de privacidad (`PrivacyInfo.xcprivacy`), obligatorio desde 2024 | ✅ |
| Compilación automática en un Mac de GitHub + captura en el simulador | ✅ `.github/workflows/ios.yml` |
| Servidor de combates publicado con `https://` | ⏳ |
| Firma, TestFlight y App Store | ⏳ (necesita tu cuenta de Apple) |

## 1. Lo que necesitas

1. **Cuenta de Apple Developer** (99 $/año): <https://developer.apple.com/programs/>. Como particular o como empresa
   (como empresa hace falta un número D-U-N-S y aparece el nombre de la empresa en la tienda).
2. **Un Mac con Xcode** (gratis en la Mac App Store) para probar en tu iPhone y subir la app.
   *Sin Mac:* la compilación de GitHub ya comprueba que todo compila; para firmar y subir a TestFlight desde GitHub
   se puede añadir un paso con una clave de la API de App Store Connect (ver punto 6).
3. **Node.js 24** o superior.

## 2. Abrir el proyecto en el Mac

```bash
npm install
npm run ios        # copia el juego a la app, sincroniza y abre Xcode
```

Cada vez que cambies el juego (`index.html`, `css/`, `js/`), ejecuta `npm run ios:sync` para copiarlo a la app.

## 3. Identificador de la app

El identificador (*bundle ID*) es ahora `es.iberis.app`. Tiene que ser único en todo el App Store y no se puede
cambiar después de publicar. Si quieres otro (por ejemplo `com.tunombre.iberis`), cámbialo en:
- `capacitor.config.json` → `appId`
- Xcode → target *App* → *Signing & Capabilities* → *Bundle Identifier*

## 4. Probar en tu iPhone

1. En Xcode: target *App* → *Signing & Capabilities* → marca *Automatically manage signing* y elige tu *Team*.
2. Conecta el iPhone por cable y actívale el **Modo desarrollador** (Ajustes → Privacidad y seguridad).
3. Elige tu iPhone arriba en Xcode y pulsa ▶︎.

**Probar los combates online desde el iPhone:** arranca el servidor en el Mac (`npm start`) y en la app, en
*Combatir → Servidor*, pon `http://IP-DEL-MAC:3000` (la IP está en Ajustes del Sistema → Wi-Fi → Detalles).
El iPhone pedirá permiso de **red local**: acéptalo. Necesitas dos dispositivos (o el iPhone y el simulador) para
pelear entre ellos.

## 5. Servidor de combates para producción

La app publicada tiene que conectarse a un servidor en internet con **https** (Apple no permite conexiones sin
cifrar). El servidor es `server/index.js` y se puede alojar en Render, Railway, Fly.io o un VPS (`npm start`,
variable `PORT`). Una vez publicado, pon su dirección en `js/config.js`:

```js
serverUrl: 'https://combates.tudominio.com',
```

Cuando el servidor esté en producción, se pueden quitar de `Info.plist` `NSAllowsLocalNetworking` y
`NSLocalNetworkUsageDescription`, que solo sirven para las pruebas en casa.

## 6. TestFlight (pruebas con amigos) y App Store

1. En <https://appstoreconnect.apple.com> crea la app (*Mis apps → +*) con el mismo bundle ID.
2. En Xcode: *Product → Archive* → *Distribute App* → *App Store Connect*. Sube la versión.
3. En App Store Connect → *TestFlight*: añade probadores (hasta 10 000 con un enlace público). Las primeras versiones
   para probadores externos las revisa Apple (suele tardar un día).
4. Para publicar: completa la ficha y envía a revisión.

Subir desde GitHub sin Mac (opcional): crear una clave en App Store Connect → *Usuarios y acceso → Integraciones →
API de App Store Connect*, guardarla como *secret* del repositorio y añadir al workflow un paso de firma y subida
(fastlane o `xcodebuild -exportArchive` + `xcrun altool`). Se puede montar cuando tengas la cuenta.

## 7. Lista para la revisión de Apple

- **Ficha:** nombre, subtítulo, descripción, palabras clave, categoría *Juegos → Simulación* (o *Familia*),
  capturas de iPhone de 6,9" (1320×2868) — se pueden sacar del simulador *iPhone 17 Pro Max*.
- **Política de privacidad:** obligatoria, en una URL pública. Ahora mismo la app no recoge datos personales; el
  combate online envía el nombre, la especie y las estadísticas de la criatura al servidor.
- **"Etiquetas de privacidad"** en App Store Connect: hoy, *no se recogen datos*. Cambiará cuando haya cuentas.
- **Clasificación por edad:** cuestionario en App Store Connect; con violencia de dibujos animados leve suele salir 9+.
  Si quieres entrar en la categoría *Niños*, hay normas extra (sin publicidad de terceros, control parental antes de
  enlaces o compras…).
- **Cifrado:** ya declarado en `Info.plist` (`ITSAppUsesNonExemptEncryption = NO`, solo usa https estándar).
- **Cuentas de usuario (futuro):** si se añade inicio de sesión con Google u otros, Apple exige ofrecer también
  **Iniciar sesión con Apple**, y la app debe permitir **borrar la cuenta** desde dentro.
- **Funcionalidad mínima (norma 4.2):** Apple rechaza apps que sean solo una web metida en una app. IBERIS tiene
  juego completo sin conexión, notificaciones y vibración nativas, así que cumple; conviene seguir añadiendo
  funciones nativas (widgets, Game Center para rankings, sonido).

## 8. Próximas mejoras propias de iOS

- **Game Center:** rankings y logros de combate sin crear cuentas propias.
- **Widget** en la pantalla de inicio con el estado de la criatura.
- **Notificaciones push** desde el servidor ("¡Te han retado a un combate!").
- **Compras dentro de la app** (si se monetiza), con StoreKit.
