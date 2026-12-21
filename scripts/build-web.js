// Copia los archivos del juego a www/, que es lo que Capacitor mete dentro de la app.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const out = path.join(root, 'www');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
for (const item of ['index.html', 'css', 'js']) fs.cpSync(path.join(root, item), path.join(out, item), { recursive: true });
console.log('Juego copiado a www/');
