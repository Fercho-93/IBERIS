// IBERIS — dibujos SVG de las criaturas (estilo chibi), con expresiones según el ánimo
(function () {
  const INK = '#2a2220';

  function eye(mood, x, y, r, iris, sclera) {
    if (mood === 'dormido')
      return `<path d="M${x - r} ${y} q${r} ${r * 0.9} ${2 * r} 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    if (mood === 'feliz')
      return `<path d="M${x - r} ${y + 3} q${r} ${-r * 1.4} ${2 * r} 0" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    let s = '';
    if (sclera) s += `<circle cx="${x}" cy="${y}" r="${r + 2.5}" fill="#fff"/>`;
    if (iris) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${iris}"/>`;
    s += `<circle cx="${x}" cy="${y + 1}" r="${iris ? r * 0.55 : r}" fill="${INK}"/>`;
    s += `<circle cx="${x + r * 0.3}" cy="${y - r * 0.35}" r="${Math.max(2, r * 0.28)}" fill="#fff"/>`;
    return s;
  }

  function eyes(mood, lx, rx, y, r, iris, sclera, browColor = INK) {
    let s = eye(mood, lx, y, r, iris, sclera) + eye(mood, rx, y, r, iris, sclera);
    if (mood === 'triste' || mood === 'enfermo') {
      const by = y - r - 6;
      s += `<path d="M${lx - r} ${by + 2} L${lx + r} ${by - 5}" stroke="${browColor}" stroke-width="3" stroke-linecap="round"/>`;
      s += `<path d="M${rx + r} ${by + 2} L${rx - r} ${by - 5}" stroke="${browColor}" stroke-width="3" stroke-linecap="round"/>`;
    }
    return s;
  }

  function mouth(mood, x, y, w = 9, color = INK) {
    const st = `stroke="${color}" stroke-width="3" fill="none" stroke-linecap="round"`;
    if (mood === 'feliz') return `<path d="M${x - w} ${y} q${w} ${w * 1.1} ${2 * w} 0 z" fill="#c0504d" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>`;
    if (mood === 'triste' || mood === 'enfermo') return `<path d="M${x - w * 0.8} ${y + 4} q${w * 0.8} ${-w * 0.8} ${w * 1.6} 0" ${st}/>`;
    if (mood === 'dormido') return `<ellipse cx="${x}" cy="${y + 2}" rx="3" ry="4" fill="${color}"/>`;
    return `<path d="M${x - w} ${y} q${w / 2} ${w / 2} ${w} 0 q${w / 2} ${w / 2} ${w} 0" ${st}/>`;
  }

  const blush = (mood, lx, rx, y) =>
    mood === 'feliz' || mood === 'normal'
      ? `<ellipse cx="${lx}" cy="${y}" rx="8" ry="5" fill="#f08a8a" opacity=".55"/><ellipse cx="${rx}" cy="${y}" rx="8" ry="5" fill="#f08a8a" opacity=".55"/>`
      : '';

  const BODIES = {
    lince: (m, st) => `
      <path d="M138 152 q34 -4 34 -34" stroke="#d39a5c" stroke-width="15" fill="none" stroke-linecap="round"/>
      <path d="M171 126 q1 -6 1 -9" stroke="${INK}" stroke-width="15" stroke-linecap="round"/>
      <ellipse cx="100" cy="148" rx="48" ry="36" fill="#d9a066"/>
      <ellipse cx="100" cy="158" rx="28" ry="22" fill="#f3e2c7"/>
      <circle cx="66" cy="140" r="4" fill="#7a4a2a"/><circle cx="74" cy="160" r="3.5" fill="#7a4a2a"/>
      <circle cx="134" cy="138" r="4" fill="#7a4a2a"/><circle cx="128" cy="158" r="3.5" fill="#7a4a2a"/><circle cx="140" cy="152" r="3" fill="#7a4a2a"/>
      <ellipse cx="78" cy="181" rx="15" ry="8" fill="#e8bd86"/><ellipse cx="122" cy="181" rx="15" ry="8" fill="#e8bd86"/>
      <path d="M54 72 L46 18 L88 52 Z" fill="#d9a066"/><path d="M58 64 L52 30 L78 52 Z" fill="#f2b8a0"/>
      <path d="M146 72 L154 18 L112 52 Z" fill="#d9a066"/><path d="M142 64 L148 30 L122 52 Z" fill="#f2b8a0"/>
      <path d="M46 19 L43 ${st === 'adulto' ? -4 : 2}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      <path d="M154 19 L157 ${st === 'adulto' ? -4 : 2}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      <path d="M54 92 L22 122 L46 116 L32 138 L64 118 Z" fill="#f3e2c7"/>
      <path d="M146 92 L178 122 L154 116 L168 138 L136 118 Z" fill="#f3e2c7"/>
      <path d="M40 116 L50 108 M44 128 L56 118" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
      <path d="M160 116 L150 108 M156 128 L144 118" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="100" cy="88" rx="52" ry="46" fill="#e0aa6e"/>
      <circle cx="70" cy="60" r="3" fill="#7a4a2a"/><circle cx="82" cy="52" r="2.5" fill="#7a4a2a"/>
      <circle cx="130" cy="60" r="3" fill="#7a4a2a"/><circle cx="118" cy="52" r="2.5" fill="#7a4a2a"/>
      <path d="M100 46 L100 62" stroke="#7a4a2a" stroke-width="3" stroke-linecap="round"/>
      ${blush(m, 66, 134, 104)}
      <ellipse cx="100" cy="110" rx="22" ry="15" fill="#f6ead6"/>
      ${eyes(m, 78, 122, 88, 9, '#b8c440')}
      <path d="M93 101 h14 l-7 7 z" fill="#6b3e2e"/>
      ${mouth(m, 100, 113, 7)}`,

    buho: (m, st) => `
      <ellipse cx="52" cy="128" rx="18" ry="40" fill="#6e4523" transform="rotate(14 52 128)"/>
      <ellipse cx="148" cy="128" rx="18" ry="40" fill="#6e4523" transform="rotate(-14 148 128)"/>
      <path d="M60 72 L${st === 'adulto' ? 42 : 48} 22 L84 58 Z" fill="#6e4523"/>
      <path d="M140 72 L${st === 'adulto' ? 158 : 152} 22 L116 58 Z" fill="#6e4523"/>
      <ellipse cx="100" cy="118" rx="56" ry="66" fill="#8b5a2b"/>
      <ellipse cx="100" cy="142" rx="36" ry="38" fill="#e3c08d"/>
      <path d="M84 132 l6 6 l6 -6 M104 132 l6 6 l6 -6 M94 148 l6 6 l6 -6 M80 152 l5 5 l5 -5 M110 152 l5 5 l5 -5 M94 164 l6 6 l6 -6" stroke="#8b5a2b" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <circle cx="78" cy="90" r="27" fill="#c99a62"/><circle cx="122" cy="90" r="27" fill="#c99a62"/>
      ${eyes(m, 78, 122, 90, 15, '#ff8c1a', false, '#4a2e15')}
      <path d="M92 104 L108 104 L100 122 Z" fill="#3d2b1f"/>
      ${m === 'feliz' ? '<ellipse cx="58" cy="112" rx="8" ry="5" fill="#f08a8a" opacity=".55"/><ellipse cx="142" cy="112" rx="8" ry="5" fill="#f08a8a" opacity=".55"/>' : ''}
      ${m === 'triste' || m === 'enfermo' ? '<path d="M94 128 q6 -5 12 0" stroke="#4a2e15" stroke-width="2.5" fill="none" stroke-linecap="round"/>' : ''}
      <g fill="#e0a030"><circle cx="82" cy="184" r="5"/><circle cx="90" cy="185" r="5"/><circle cx="98" cy="184" r="5"/>
      <circle cx="104" cy="184" r="5"/><circle cx="112" cy="185" r="5"/><circle cx="120" cy="184" r="5"/></g>`,

    toro: (m, st) => `
      <path d="M150 140 q26 6 22 34" stroke="#3a2a25" stroke-width="5" fill="none" stroke-linecap="round"/>
      <ellipse cx="172" cy="176" rx="6" ry="9" fill="${INK}"/>
      <ellipse cx="100" cy="146" rx="56" ry="38" fill="#3a2a25"/>
      <ellipse cx="100" cy="154" rx="30" ry="22" fill="#4f3a32"/>
      <rect x="62" y="166" width="22" height="18" rx="8" fill="#3a2a25"/><rect x="116" y="166" width="22" height="18" rx="8" fill="#3a2a25"/>
      <rect x="62" y="178" width="22" height="8" rx="3" fill="${INK}"/><rect x="116" y="178" width="22" height="8" rx="3" fill="${INK}"/>
      <path d="M60 70 q-${st === 'cria' ? 22 : 32} -4 -${st === 'cria' ? 24 : 34} -${st === 'cria' ? 26 : 40} q14 20 42 26 Z" fill="#f1e6cf"/>
      <path d="M140 70 q${st === 'cria' ? 22 : 32} -4 ${st === 'cria' ? 24 : 34} -${st === 'cria' ? 26 : 40} q-14 20 -42 26 Z" fill="#f1e6cf"/>
      <ellipse cx="44" cy="92" rx="16" ry="8" fill="#4a352e" transform="rotate(-20 44 92)"/>
      <ellipse cx="156" cy="92" rx="16" ry="8" fill="#4a352e" transform="rotate(20 156 92)"/>
      <ellipse cx="100" cy="90" rx="50" ry="44" fill="#4a352e"/>
      <circle cx="90" cy="50" r="9" fill="#2e211d"/><circle cx="102" cy="47" r="10" fill="#2e211d"/><circle cx="113" cy="51" r="8" fill="#2e211d"/>
      ${eyes(m, 80, 120, 82, 8, null, true, '#f1e6cf')}
      <ellipse cx="100" cy="114" rx="31" ry="21" fill="#a8877a"/>
      <ellipse cx="88" cy="110" rx="5" ry="7" fill="#3a2a25"/><ellipse cx="112" cy="110" rx="5" ry="7" fill="#3a2a25"/>
      ${blush(m, 62, 138, 100)}
      ${mouth(m, 100, 122, 8, '#3a2a25')}`,
  };

  function extras(mood) {
    if (mood === 'dormido')
      return `<g class="zzz" fill="#5e548e" font-weight="700" font-family="system-ui,sans-serif"><text x="150" y="50" font-size="22">Z</text><text x="168" y="30" font-size="16">z</text><text x="180" y="16" font-size="12">z</text></g>`;
    if (mood === 'enfermo')
      return `<path d="M160 52 q8 12 0 18 q-8 -6 0 -18z" fill="#6fb3e0"/><g fill="#7cb342" opacity=".9"><circle cx="38" cy="40" r="5"/><circle cx="28" cy="54" r="3"/></g>`;
    if (mood === 'feliz')
      return `<g class="sparkle" fill="#f4c430"><path d="M28 40 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4z"/><path d="M172 28 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3z"/></g>`;
    return '';
  }

  IB.sprite = (especie, mood = 'normal', stage = 'cria') => {
    const s = stage === 'cria' ? 0.78 : stage === 'joven' ? 0.9 : 1;
    return `<svg viewBox="0 -10 200 210" class="sprite mood-${mood}" role="img" aria-label="${IB.SPECIES[especie].nombre}">
      <ellipse cx="100" cy="190" rx="${58 * s}" ry="8" fill="rgba(0,0,0,.15)"/>
      <g class="body" style="transform-origin:100px 188px;transform:scale(${s})">${BODIES[especie](mood, stage)}</g>
      ${extras(mood)}</svg>`;
  };
})();
