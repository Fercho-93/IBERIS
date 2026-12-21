// Copia los archivos del juego a www/, que es lo que Capacitor mete dentro de la app.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const out = path.join(root, 'www');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
for (const item of ['index.html', 'css', 'js', 'img']) fs.cpSync(path.join(root, item), path.join(out, item), { recursive: true });
// Sello de versión para saber qué versión estás viendo (commit y fecha).
const sha = (process.env.GITHUB_SHA || '').slice(0, 7);
const fecha = new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'short' });
const pkg = require('../package.json');
fs.appendFileSync(path.join(out, 'js', 'config.js'), `IB.CONFIG.version = ${JSON.stringify(`v${pkg.version}${sha ? ' · ' + sha : ''} · ${fecha}`)};\n`);
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('Juego copiado a www/');
