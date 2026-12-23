// Objetos del valle. Las sombras y los reflejos son formas de color
// para poder repetir cada ilustración sin compartir identificadores SVG.
(() => {
  const destello = (x, y, escala = 1) => `
    <path transform="translate(${x} ${y}) scale(${escala})" d="M0-8Q1-1 6 0Q1 1 0 8Q-1 1-6 0Q-1-1 0-8Z"
      fill="#fffbd0" stroke="#df982d" stroke-width="1.8"/>`;

  const burbuja = (x, y, r) => `
    <g transform="translate(${x} ${y}) scale(${r / 12})">
      <circle r="12" fill="#b0ebfa" fill-opacity=".85" stroke="#295373" stroke-width="2.1"/>
      <path d="M-10 2Q1 11 10-3A10.4 10.4 0 0 1-10 2" fill="#72bbdd"/>
      <path d="M-8-3Q-6-9 0-9" stroke="#fffef2" stroke-width="3.1"/>
      <path d="M4 8Q7 7 8 4" stroke="#e1fff9" stroke-width="1.7"/>
      <circle cx="4" cy="-7" r="1.5" fill="#fffef2"/>
    </g>`;

  const masa = `
    <path d="M32 5C25 5 25 18 20 20C16 22 4 19 3 26C2 32 14 36 14 40C15 45 9 54 15 57
      C21 61 27 52 32 52C38 52 44 61 50 56C55 52 49 44 50 39C51 35 62 32 61 25
      C60 19 48 22 44 20C39 18 39 5 32 5Z" fill="#bf602c" stroke="#65351e" stroke-width="2.6"/>
    <path d="M32 6C26 6 26 19 20 21S5 20 4 26C4 31 16 34 17 39C18 43 12 51 17 53
      C21 55 27 47 32 47C38 47 44 55 48 52C51 49 45 42 47 37C49 33 60 30 60 25
      C58 21 49 24 44 21C38 19 38 6 32 6Z" fill="#efa33d"/>
    <path d="M8 26Q8 23 19 23C26 23 27 9 32 9C37 10 34 21 42 23Q53 24 55 26
      C47 25 41 35 37 39C31 45 26 41 20 47Q24 35 16 31Z" fill="#ffcb64"/>
    <path d="M10 26Q18 27 23 24M29 17Q30 12 32 12" stroke="#fff2b0" stroke-width="3"/>
    <path d="M18 45Q23 40 27 41M38 43Q43 43 46 48" stroke="#dc7a2c" stroke-width="2.1"/>`;

  const objetos = {
    bocado: `${masa}
      <path d="M26 30l3-3M33 35l3-3M37 26l2 1" stroke="#c06a27" stroke-width="3.6"/>
      <path d="M26 29l3-3M33 34l3-3M37 25l2 1" stroke="#ffefae" stroke-width="2.6"/>
      ${destello(50, 11, .75)}`,

    mitad: `
      <path d="M38 6C32 5 31 18 26 20C22 22 11 19 9 26C8 32 20 36 20 41C21 45 15 54 21 57
        C27 61 34 52 39 52L42 46L39 40L42 36L40 30L43 25L40 19L42 15Z"
        fill="#c2652d" stroke="#65351e" stroke-width="2.6"/>
      <path d="M37 7C32 8 33 20 26 22C20 24 12 21 10 26C11 31 22 33 23 39
        C24 44 18 51 23 53C27 55 31 48 37 47L35 25Z" fill="#f3a43c"/>
      <path d="M14 26C32 27 30 19 35 13L33 38Q29 39 25 43Q27 33 14 26Z" fill="#ffcd69"/>
      <path d="M38 7L42 15L40 20L43 25L40 30L42 36L39 40L42 46L39 52
        Q33 47 34 40L32 36L35 31L33 25L36 20L35 15Z" fill="#ffebb0" stroke="#9e5429" stroke-width="1.6"/>
      <path d="M15 26Q22 26 26 24M25 32l3-2" stroke="#fff6c1" stroke-width="2.7"/>
      <path d="M38 24l-1 2M37 35l1 1M37 44l1 2" stroke="#d69244" stroke-width="2.3"/>
      <g fill="#ffd47a" stroke="#864321" stroke-width="1.9">
        <path d="M50 20l5 2-1 5-6-1Z"/><circle cx="47" cy="35" r="2.1"/>
        <path d="M51 43l5-3 3 4-4 4Z"/><circle cx="47" cy="54" r="1.8"/>
      </g>`,

    hoja: `
      <path d="M12 47C15 42 4 40 7 33C9 28 16 35 17 31C18 28 9 22 15 17
        C19 14 23 22 26 20C29 18 23 10 29 8C35 6 35 14 39 13C43 12 46 2 54 6
        C61 11 52 19 50 22C48 25 58 24 57 30C56 37 45 33 44 36C43 39 51 42 47 47
        C43 52 35 44 32 46C28 49 36 53 30 56C24 59 19 47 12 47Z"
        fill="#d16b2e" stroke="#663921" stroke-width="2.6"/>
      <path d="M14 45Q17 40 9 35Q14 36 18 34C24 31 12 23 17 20Q22 26 28 22
        Q31 20 30 11C34 18 39 18 44 12Q50 6 54 8C44 15 32 34 14 45Z" fill="#f4a444"/>
      <path d="M16 45C29 36 38 25 49 15Q44 24 46 27L53 30Q38 28 40 38L44 45
        Q31 38 28 45L28 52Q23 45 16 45Z" fill="#b64d26"/>
      <path d="M6 57C13 44 32 39 50 12M25 38Q23 30 18 24M25 38Q32 37 38 41
        M36 27L33 18M36 27L46 29M17 44L13 39" stroke="#813e21" stroke-width="2.6"/>
      <path d="M7 56C13 44 30 39 49 12" stroke="#ffd476" stroke-width="1.7"/>`,

    pelota: `
      <circle cx="32" cy="32" r="28" fill="#bc7843" stroke="#60391f" stroke-width="2.7"/>
      <path d="M5 31A27 27 0 0 1 52 14Q60 30 41 45Q18 59 6 40Z" fill="#e1a65d"/>
      <path d="M9 29C13 9 33 3 44 10C50 16 36 21 31 30C25 41 6 43 9 29Z" fill="#f5c984"/>
      <path d="M7 43C24 38 42 23 48 10Q54 14 57 22C49 37 32 49 16 55Q10 51 7 43Z"
        fill="#ad432b" stroke="#793522" stroke-width="2"/>
      <path d="M9 44C24 39 42 25 48 12L52 16Q38 38 11 47Z" fill="#d9683d"/>
      <path d="M12 47Q39 36 51 15" stroke="#ffca84" stroke-width="1.7" stroke-dasharray="3 4"/>
      <path d="M15 20Q19 13 27 11" stroke="#fff0bd" stroke-width="3.3"/>
      <path d="M14 28l2 1M22 22l1-2M32 15l2 1M29 24l-2 2M17 34l1-1M46 45l2-2M36 53l2-1M54 33l-1 2"
        stroke="#99502d" stroke-width="2.6"/>
      <path d="M21 27l1 1M37 19l1-1M43 49l1-1" stroke="#ffdb9a" stroke-width="2.5"/>`,

    flor: `
      <path d="M12 59Q8 36 17 19Q28-1 41 16" stroke="#274c3c" stroke-width="5.6"/>
      <path d="M12 59Q8 36 17 19Q28-1 41 16" stroke="#87b151" stroke-width="2.7"/>
      <path d="M12 52Q2 46 4 30Q16 38 12 52ZM13 55Q15 41 30 39Q27 52 13 55Z"
        fill="#7fac49" stroke="#31523c" stroke-width="2.2"/>
      <path d="M12 51L7 38M14 54L24 45" stroke="#dbe981" stroke-width="1.5"/>
      <path d="M24 37Q29 48 37 43Q42 55 49 45Q56 49 60 41Q43 26 24 37Z"
        fill="#3c4c9a" stroke="#233966" stroke-width="2.5"/>
      <path d="M38 38l-3 10M44 41v10M50 41l2 7" stroke="#ffcf5d" stroke-width="3"/>
      <path d="M23 37C30 33 24 12 40 12C55 11 51 30 61 40Q56 44 50 38
        Q42 48 35 37Q29 42 23 37Z" fill="#5879cb" stroke="#233966" stroke-width="2.6"/>
      <path d="M27 37C32 31 30 14 40 15Q35 20 34 34Q31 38 27 37Z" fill="#98c9fa"/>
      <path d="M36 36Q39 17 42 17Q46 18 47 37Q41 44 36 36Z" fill="#779feb"/>
      <path d="M34 22Q31 26 31 29M40 22L39 29" stroke="#c0ebff" stroke-width="2.5"/>
      <path d="M29 18Q38 4 50 15L45 15L44 20L39 16L33 20L34 16Z"
        fill="#90b952" stroke="#2e523d" stroke-width="2"/>`,

    luciernaga: `
      <circle cx="32" cy="40" r="24" fill="#ffed65" fill-opacity=".14"/>
      <circle cx="32" cy="41" r="18" fill="#ffeb50" fill-opacity=".27"/>
      <path d="M29 16Q30 8 23 5M35 16Q34 8 41 5" stroke="#153830" stroke-width="3.1"/>
      <path d="M29 16Q30 8 23 5M35 16Q34 8 41 5" stroke="#bce58a" stroke-width="1.2"/>
      <path d="M22 4l1 1M42 4l-1 1" stroke="#ffde61" stroke-width="4"/>
      <path d="M32 19C45 19 47 52 32 55C17 52 19 19 32 19Z" fill="#29604c" stroke="#15382e" stroke-width="2.6"/>
      <path d="M23 36Q32 41 41 36C42 58 22 58 23 36Z" fill="#ffc739"/>
      <ellipse cx="32" cy="44" rx="6.8" ry="7.6" fill="#fff68a"/>
      <ellipse cx="30" cy="43" rx="2.6" ry="3.2" fill="#fffef1"/>
      ${[1, -1].map(d => `
        <g transform="translate(32 0) scale(${d} 1)">
          <path d="M2 25C8 11 27 9 28 20C29 31 11 29 2 25Z"
            fill="#c7edce" fill-opacity=".92" stroke="#285647" stroke-width="2"/>
          <path d="M3 25Q23 22 24 33C24 44 9 40 3 25Z"
            fill="#8fc8ad" stroke="#285647" stroke-width="2"/>
          <path d="M7 24Q16 19 22 20M9 28L18 34" stroke="#faffde" stroke-width="2.4"/>
        </g>`).join('')}
      <ellipse cx="32" cy="19" rx="7.8" ry="7.4" fill="#2a5742" stroke="#123630" stroke-width="2.4"/>
      <path d="M29 17Q31 14 34 16" stroke="#96cd82" stroke-width="2.5"/>
      <path d="M26 29Q32 31 38 29" stroke="#b6ce64" stroke-width="2.5"/>
      ${destello(50, 49, .72)}`,

    brillo: `
      <circle cx="32" cy="32" r="26" fill="#ffffbe" fill-opacity=".29"/>
      ${destello(24, 34, 2.25)}${destello(45, 18, 1.24)}${destello(46, 46, 1)}
      <circle cx="11" cy="19" r="2.8" fill="#ffdd6c"/>
      <circle cx="36" cy="53" r="2.6" fill="#fff5bd"/>`,

    briznas: `
      <path d="M25 51C9 44 6 32 6 22Q20 24 27 35Q22 19 29 6Q42 22 35 40
        Q46 19 58 22Q56 42 38 51Z" fill="#699044" stroke="#304221" stroke-width="3"/>
      <path d="M29 11Q29 32 34 35Q38 22 29 11M11 26Q25 32 25 43M41 39Q49 24 55 25"
        fill="#cfe471" stroke="#bedc6d" stroke-width="2"/>
      <path d="M12 54Q31 40 52 41Q43 56 12 54Z" fill="#d2a236" stroke="#62391f" stroke-width="2.6"/>
      <path d="M8 57Q21 49 40 47" stroke="#6b4828" stroke-width="3"/>
      <path d="M24 49Q30 46 41 45" stroke="#ffed96" stroke-width="2"/>
      <path d="M12 15l4 4M43 18l3-6M41 56l6 1M54 46l4-2" stroke="#c28d33" stroke-width="4"/>`,

    polen: `
      <g fill="#e69f25" stroke="#764416" stroke-width="2.7">
        <circle cx="13" cy="27" r="7"/><circle cx="49" cy="26" r="8"/>
        <circle cx="40" cy="14" r="4"/><circle cx="24" cy="16" r="8"/>
        <circle cx="50" cy="49" r="5"/><circle cx="9" cy="44" r="3"/>
        <circle cx="32" cy="48" r="10"/><circle cx="17" cy="52" r="4"/>
      </g>
      <path d="M14 30Q17 22 23 25C24 10 39 15 38 22Q54 22 50 36
        Q44 46 35 41Q30 50 21 43C15 45 9 37 14 30Z" fill="#ffd245" stroke="#a26719" stroke-width="2.7"/>
      <path d="M18 33Q21 27 27 28Q27 21 32 21M40 28l2 1M25 38h3M21 14l2-1M30 53h3"
        stroke="#fff49d" stroke-width="3.7"/>
      ${destello(52, 11, .8)}${destello(13, 14, .57)}`,

    barro: `
      <path d="M8 42C-1 33 11 31 16 30C20 28 6 17 13 15C19 12 25 24 30 23
        C35 23 32 8 40 10C48 11 39 26 43 28C47 30 56 21 59 27C63 33 51 36 55 40
        C65 46 56 53 46 51C40 50 37 58 28 56C24 55 23 49 17 50C6 52 2 46 8 42Z"
        fill="#744128" stroke="#43291e" stroke-width="2.6"/>
      <path d="M11 40Q3 35 18 32C24 31 13 19 15 18Q25 30 32 26Q38 24 39 14
        C44 15 35 28 41 31C46 35 55 27 56 29C57 32 48 35 47 41Q21 50 11 40Z" fill="#ab6739"/>
      <path d="M15 40Q26 29 36 33Q43 36 49 35C39 47 29 38 15 40Z" fill="#c88551"/>
      <path d="M13 36L16 35M24 35Q29 32 34 33M38 19l2-5M31 48h5" stroke="#ecc08a" stroke-width="2.6"/>
      <g fill="#985834" stroke="#502f20" stroke-width="1.9">
        <circle cx="25" cy="9" r="3.2"/><circle cx="53" cy="16" r="2.6"/>
        <ellipse cx="10" cy="56" rx="4" ry="2.4"/><circle cx="47" cy="57" r="2"/>
      </g>`,

    espuma: `${burbuja(13, 23, 8)}${burbuja(33, 18, 14)}${burbuja(54, 14, 5)}
      ${burbuja(16, 43, 13)}${burbuja(48, 37, 13)}${burbuja(48, 54, 6)}${burbuja(31, 42, 17)}
      <path d="M23 16Q26 17 28 22Q29 17 33 16Q29 15 28 10Q26 15 23 16Z" fill="#fff"/>`,

    luz: `
      <ellipse cx="32" cy="33" rx="28" ry="27" fill="#dfff63" fill-opacity=".16"/>
      <path d="M15 49C4 28 23 20 34 17C43 14 47 11 48 6C55 22 54 41 38 49
        Q26 55 15 49Z" fill="#457739" stroke="#214934" stroke-width="2.8"/>
      <path d="M15 47Q4 29 33 19Q45 15 48 9Q47 27 15 47Z" fill="#9dca4d"/>
      <path d="M22 48Q40 35 49 17Q49 40 32 47Z" fill="#6ba344"/>
      <path d="M17 37Q19 25 39 20Q21 30 17 37Z" fill="#e9f886"/>
      <path d="M9 58C15 44 36 38 46 17M21 44Q20 38 24 33M29 38Q35 38 40 35"
        stroke="#32522f" stroke-width="4"/>
      <path d="M9 58C15 44 36 38 46 17M21 44Q20 38 24 33M29 38Q35 38 40 35"
        stroke="#fff48b" stroke-width="2.1"/>
      ${destello(17, 13, 1.14)}${destello(49, 45, 1.18)}${destello(33, 55, .63)}
      <circle cx="30" cy="10" r="2.6" fill="#ffe471"/><circle cx="56" cy="33" r="2" fill="#fff9af"/>`
  };

  window.careArt = name => Object.hasOwn(objetos, name)
    ? `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round">${objetos[name]}</svg>`
    : '';
})();
