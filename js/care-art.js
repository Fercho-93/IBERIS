// Los objetos se dibujan en coordenadas del escenario.
(() => {
  const objetos = {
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

  };

  window.careArt = name => Object.hasOwn(objetos, name)
    ? `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round">${objetos[name]}</svg>`
    : '';
})();
