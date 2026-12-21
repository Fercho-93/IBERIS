// IBERIS — datos base del juego (especies, tipos, utilidades)
// Se usa tanto en el navegador/app como en el servidor (Node).
var IB = typeof window !== 'undefined' ? (window.IB = window.IB || {}) : {};

IB.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
IB.clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
IB.randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
IB.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Tipos (hábitats). Triángulo de ventajas:
// Dehesa > Monte > Noche > Dehesa
IB.TYPES = {
  monte: { nombre: 'Monte', color: '#5f8d3e' },
  noche: { nombre: 'Noche', color: '#5e548e' },
  dehesa: { nombre: 'Dehesa', color: '#b5652a' },
};
IB.TYPE_ADV = { dehesa: 'monte', monte: 'noche', noche: 'dehesa' }; // clave gana a valor

IB.STAT_NAMES = { fuerza: 'Fuerza', agilidad: 'Agilidad', mente: 'Mente', defensa: 'Defensa' };
IB.STAGE_NAMES = { cria: 'Cría', joven: 'Joven', adulto: 'Adulto' };

IB.SPECIES = {
  lince: {
    nombre: 'Lince ibérico',
    tipo: 'monte',
    paisaje: 'monte',
    sugerido: 'Lucero',
    desc: 'Ágil y astuto. Golpea primero y esquiva mucho.',
    base: { fuerza: 4, agilidad: 7, mente: 5, defensa: 4 },
    basico: 'Mordisco',
    especial: { nombre: 'Zarpazo veloz', stat: 'agilidad' },
    rivales: ['Pinto', 'Rayo', 'Sombra', 'Jara', 'Doñana'],
  },
  buho: {
    nombre: 'Búho real',
    tipo: 'noche',
    paisaje: 'bosque',
    sugerido: 'Ulises',
    desc: 'Sabio y misterioso. Su mente es su mejor arma.',
    base: { fuerza: 3, agilidad: 5, mente: 8, defensa: 4 },
    basico: 'Picotazo',
    especial: { nombre: 'Ulular hipnótico', stat: 'mente' },
    rivales: ['Noctua', 'Ojazos', 'Brisa', 'Lunar', 'Plumón'],
  },
  toro: {
    nombre: 'Toro',
    tipo: 'dehesa',
    paisaje: 'dehesa',
    sugerido: 'Trueno',
    desc: 'Fuerte y resistente. Lento, pero cada golpe cuenta.',
    base: { fuerza: 8, agilidad: 3, mente: 3, defensa: 6 },
    basico: 'Topetazo',
    especial: { nombre: 'Embestida', stat: 'fuerza' },
    rivales: ['Tizón', 'Roble', 'Morlaco', 'Encina', 'Pedernal'],
  },
};

if (typeof module !== 'undefined' && module.exports) module.exports = IB;
