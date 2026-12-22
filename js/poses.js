// IBERIS — articulaciones sobre los WebP originales de 640 × 640.
// Cada pieza indica el eje de giro y el contorno de corte. Las orejas
// siguen a la cabeza. Las alas, patas y cola giran respecto al tronco.
// Ojos: centro, radios y pendiente en grados. Boca: origen de las migas.
IB.poses = {
  lince: {
    normal: {
      head: [386, 266, 'M205 0H620V338L500 318Q463 255 416 264L363 308L237 246Z'],
      ear: [323, 147, 'M235 0H402L383 112L281 203H226Z'],
      tail: [175, 553, 'M0 450H146L172 525L182 594H0Z'],
      eyes: [[397,184,19,14,14], [469,175,12,15,-9]], mouth: [454,246],
    },
    feliz: {
      head: [407, 404, 'M277 74H620V443L485 448L454 431L405 476Q314 429 306 294Z'],
      ear: [349, 301, 'M234 130H432L407 265L310 354L280 250Z'],
      tail: [103, 163, 'M0 0H190L171 138Q102 149 71 195L0 183Z'],
      foot: [431, 490, 'M385 514L442 450L485 436L640 458V592H533L464 542Z'],
      eyes: [[444,343,21,16,12], [515,330,11,15,12]], mouth: [499,418],
    },
    triste: {
      head: [345, 281, 'M145 0H630V380L416 332L317 339L246 275L235 191Z'],
      ear: [309, 168, 'M146 98H364L353 159L255 212L177 191Z'],
      eyes: [[391,244,20,12,15], [458,247,11,12,-28]], mouth: [421,321],
    },
    enfermo: { eyes: [[457,536,19,10,0], [539,529,13,11,-22]], mouth: [506,590] },
    dormido: { ear: [379,405,'M314 210H466L438 409L342 444L340 355Z'] },
  },
  buho: {
    normal: {
      head: [375, 222, 'M160 0H570V288L465 260Q385 290 256 238L160 202Z'],
      eyes: [[403,167,22,21,-4], [471,165,11,18,0]], mouth: [467,223],
    },
    feliz: {
      head: [381, 230, 'M265 0H590V230L489 266Q382 288 274 243L269 215Z'],
      wing: [286, 303, 'M0 99H260L272 244Q353 289 229 437L158 458L127 497H0Z'],
      farWing: [490, 319, 'M507 212H640V570H460L471 449Q523 329 485 269Z'],
      eyes: [[408,169,22,21,-4], [474,168,11,18,0]], mouth: [469,223],
    },
    triste: {
      head: [403, 348, 'M237 60H585V416L461 435Q361 416 329 287Z'],
      eyes: [[437,317,21,16,13], [494,331,11,8,-40]], mouth: [463,380],
    },
    enfermo: { eyes: [[467,362,20,11,19], [529,371,9,7,-38]], mouth: [506,423] },
    dormido: {},
  },
  toro: {
    normal: {
      head: [460, 151, 'M300 0H640V261L494 220Q404 183 388 122L300 156Z'],
      ear: [413, 89, 'M301 20L401 22L421 106L347 136L291 108Z'],
      tail: [107, 241, 'M0 135L137 190L114 283L96 370L81 505H0Z'],
      eyes: [[471,103,15,9,12]], mouth: [543,199],
    },
    feliz: {
      head: [456, 158, 'M242 0H640V246L485 216Q396 191 369 156L260 190Z'],
      ear: [393, 119, 'M242 40L378 53L404 132L361 164L279 174Z'],
      tail: [211, 227, 'M0 63H221L196 250L162 302H0Z'],
      foot: [492, 380, 'M454 403L513 322L640 359V582H500L467 544L467 458Z'],
      eyes: [[451,121,16,10,4]], mouth: [531,198],
    },
    triste: {
      head: [486, 335, 'M338 390Q436 272 504 237L640 238V540H428L413 380Z'],
      ear: [423, 331, 'M313 351L424 288L443 340L370 395Z'],
      eyes: [[471,372,15,8,31]], mouth: [495,475],
    },
    enfermo: { eyes: [[469,514,16,7,12]], mouth: [531,622] },
    dormido: { ear: [474,374,'M464 352L540 315L618 334L574 426L480 408Z'] },
  },
};

// Las láminas de joven y adulto miden 320 px. Normalizar los puntos al
// lienzo de 640 para compartir el motor sin remuestrear el arte en disco.
(function () {
  const scale = (point) => point.map(n => n * 2);
  function pose(parts, eyes, mouth) {
    const out = {};
    for (const [part, [x, y, path]] of Object.entries(parts)) {
      out[part] = [2 * x, 2 * y, path.replace(/\d+/g, n => 2 * Number(n))];
    }
    if (eyes) out.eyes = eyes.map(([x, y, w, h, angle]) => [2*x, 2*y, 2*w, 2*h, angle]);
    if (mouth) out.mouth = scale(mouth);
    return out;
  }

  function lynx(adult) {
    return {
      normal: pose({
        head: adult ? [195, 139, 'M113 0H319V190L249 179L219 144L192 177L120 129Z']
                    : [213, 122, 'M127 0H319V157L251 148L232 126L216 147L152 99Z'],
        ear: adult ? [167, 66, 'M110 0H197L187 54L139 107Z'] : [187, 61, 'M119 0H216L209 55L163 91Z'],
        tail: adult ? [86, 278, 'M0 228H73L80 253L95 306H0Z'] : [92, 286, 'M0 225H84L95 273L97 315H0Z'],
      }, adult ? [[206,89,9,6,13],[241,88,5,7,-9]] : [[226,86,9,7,10],[258,82,5,7,-14]], [241,126]),
      feliz: pose({
        head: adult ? [206,210,'M143 43H316V232L263 241L241 230L206 254Q154 229 161 150Z']
                    : [211,190,'M144 40H317V210L257 219L238 207L212 229Q170 210 166 144Z'],
        ear: [182,152,'M135 47H219L208 134L158 187L141 141Z'],
        tail: [54,84,'M0 0H112L90 67L36 94H0Z'],
        foot: adult ? [224,256,'M205 264L243 235L319 252V311H271L250 285Z']
                    : [222,242,'M204 249L240 221L319 235V302H268L246 268Z'],
      }, adult ? [[228,179,10,7,14],[264,173,5,7,7]] : [[231,166,9,7,12],[265,159,5,7,0]],
      adult ? [254,219] : [254,204]),
      triste: pose({ head: [184,139,'M94 0H319V200L219 186L205 160L175 184L132 92Z'] },
        adult ? [[213,126,9,6,15],[244,128,5,5,-20]] : [[205,117,9,6,15],[235,117,5,5,-22]], [227,159]),
      enfermo: pose({}, [[239,265,9,5,7],[278,262,6,5,-16]], [264,295]),
      dormido: pose({ear:[202,207,'M173 116H226L223 207L175 225Z']}),
    };
  }

  function owl(adult) {
    return {
      normal: pose({ head:[191,101,'M115 0H279V122L222 114Q182 131 123 113Z'] },
        adult ? [[209,68,11,10,0],[244,69,5,8,2]] : [[205,74,11,10,0],[239,72,5,8,0]], [233,101]),
      feliz: pose({
        head:[199,113,'M144 0H268V91L244 135Q193 138 146 127Z'],
        wing:[145,156,'M0 44H138L146 131Q187 166 116 235L70 246H0Z'],
        farWing:[249,174,'M265 96H320V299H255L239 278L224 239Q264 165 244 136Z'],
      }, adult ? [[211,101,10,9,1],[239,102,4,7,0]] : [[210,84,10,9,0],[239,84,4,7,0]], [230,117]),
      triste: pose({ head:[212,148,'M128 14H310V190L226 180Q178 155 177 66Z'] },
        adult ? [[227,131,11,9,12]] : [[221,138,10,8,16]], [231,167]),
      enfermo: pose({}, [[237,169,10,6,21],[273,172,4,5,-25]], [257,199]),
      dormido: {},
    };
  }

  function bull(adult) {
    return {
      normal: pose({
        head:[234,82,'M155 0H320V141L257 124Q206 107 190 66L157 60Z'],
        tail:adult ? [41,123,'M0 46L60 99L40 168L37 274H0Z'] : [51,115,'M0 57L73 91L54 146L45 260H0Z'],
      }, adult ? [[244,69,6,4,9]] : [[240,54,7,4,9]], adult ? [278,116] : [273,102]),
      feliz: pose({
        head:[219,81,'M130 0H320V147L242 126Q190 112 182 74L132 73Z'],
        tail:adult ? [78,117,'M0 32H89L64 122L41 152H0Z'] : [84,111,'M0 30H116L82 109L60 148H0Z'],
        foot:adult ? [245,196,'M216 210L253 168L319 199V285H242L228 261Z']
                   : [241,190,'M217 194L255 156L319 191V282H237L224 242Z'],
      }, adult ? [[229,75,6,4,5]] : [[234,60,7,4,6]], adult ? [269,116] : [275,103]),
      triste: pose({ head:[230,180,'M187 188Q194 141 240 125H320V273H208L204 213Z'] },
        adult ? [[227,199,5,4,33]] : [[229,188,5,4,29],[270,194,4,3,-23]], [244,249]),
      enfermo: pose({}, adult ? [[232,263,6,4,14]] : [[241,258,6,4,12]], [269,304]),
      dormido: {},
    };
  }

  const stages = { cria: IB.poses };
  for (const stage of ['joven', 'adulto']) {
    const adult = stage === 'adulto';
    stages[stage] = { lince: lynx(adult), buho: owl(adult), toro: bull(adult) };
  }
  IB.poseFor = (species, stage, mood) => stages[stage]?.[species]?.[mood];
})();
