// Equivalente WGSL de markings.js. Las marcas permanecen en las coordenadas
// de la piel antes de aplicar la pose del esqueleto.
IB.gpuMarkings = `
  const charcoal = vec3f(0.216, 0.178, 0.187);

  fn mottles(uv: vec2f) -> f32 {
    var texel = uv + 0.126 * sin(uv.yx * 1.48 + uv * 0.4);
    // fract conserva la alternancia también en las filas negativas.
    texel.x += 0.51 * (2.0 * fract(floor(texel.y) * 0.5));
    let pos = floor(texel);
    var hash = fract(pos.xyx * vec3f(0.1831, 0.1477, 0.1862));
    hash += vec3f(dot(hash, hash.yzx + vec3f(17.39)));
    let seed = fract((hash.xxy + hash.yzz) * hash.zyx);
    var delta = fract(texel) - vec2f(0.5) - (seed.xy - vec2f(0.5)) * 0.381;
    delta.x += delta.y * (seed.z * 0.606 - 0.256);
    delta.y += 0.24 * abs(delta.x) - 0.034;
    let size = 0.59 + seed.z * 0.487;
    var d = length(delta * vec2f(4.11, 3.82)) + 0.135 * paint.g + 0.089 * paint.b;
    d += 0.083 * cos(delta.x * 33.0 + 1.8 * seed.x) * delta.y * 4.0;
    return ink(d - size);
  }

  fn hide(coat: vec3f, p: vec3f, ox: bool) -> vec3f {
    var base = coat;
    let x = abs(p.x);
    if (!ox) {
      // Manchas oblicuas de tamaño irregular. Conservar el claro del pecho.
      let uv = vec2f(x + 0.48 * p.z + 8.0 * sin(p.y * 0.026) + 12.0 * sign(p.x), p.y - 0.34 * x);
      let dark = mottles(uv / vec2f(23.0, 26.0));
      let side = smoothstep(13.0, 47.0, x) + 1.0 - smoothstep(-9.0, 24.0, p.z);
      base = mix(base, charcoal * vec3f(1.0, 0.8, 0.72),
        0.91 * dark * min(1.0, side) * smoothstep(41.0, 65.0, p.y));
    }
    let dx = abs(x - select(55.0, 68.0, ox));
    let seam = select(abs(dx - 11.0 - 0.063 * (p.z - 32.0)), dx, ox);
    let split = ink((seam - select(1.28, 2.45, ox)) * 0.7) * smoothstep(18.0, 36.0, p.z);
    var toe = select(
      mix(vec3f(0.89, 0.59, 0.312), vec3f(1.0, 0.868, 0.689), smoothstep(-13.0, 36.0, p.z)),
      mix(charcoal, vec3f(0.454, 0.358, 0.305), smoothstep(9.0, 44.0, p.z)), ox);
    toe = mix(toe, select(vec3f(0.43, 0.231, 0.131), charcoal * 0.5, ox), split);
    return mix(toe, base, smoothstep(24.0, 38.0, p.y - 0.13 * p.z));
  }

  fn horn(uv: vec3f) -> vec3f {
    let t = uv.x + 0.021 * uv.y + 0.004 * paint.r;
    let age = frame.focus.z;
    var ivory = mix(vec3f(0.546, 0.291, 0.147), vec3f(0.903, 0.691, 0.413), smoothstep(0.067, 0.37, t));
    ivory = mix(ivory, vanilla, smoothstep(0.33, 0.56, t));
    // Líneas de crecimiento cada vez más juntas en la base del asta.
    let ring = pow(0.5 + 0.5 * cos(t * 97.0 + 16.0 * sin(t * 3.1)), 6.0);
    ivory *= 1.0 - (0.118 * ring + 0.039 * paint.g) * (1.0 - smoothstep(0.42, 0.694, t));
    let cap = smoothstep(0.739 - age * 0.119, 0.94 - age * 0.065, t);
    return mix(ivory, charcoal, cap);
  }

  const midnight = vec3f(0.174, 0.199, 0.294);
  const ice = vec3f(0.58, 0.764, 0.811);

  // Hileras contrapeadas de coberteras, con una punta crema y la sombra
  // que cada pluma recibe de la fila anterior.
  fn down(coat: vec3f, q: vec2f, edge: vec3f, barb: vec3f) -> vec3f {
    let row = floor(q.y);
    let col = fract(q.x + fract(row * 0.5)) - 0.5;
    let y = fract(q.y) - 0.94 * col * col;
    let shade = 1.0 - smoothstep(0.21, 0.57, y);
    var base = coat * (0.98 + 0.11 * shade);
    let arc = ink(abs(y - 0.19) - 0.095 + 0.274 * col * col);
    let tip = blade(vec2f(col, y), vec2f(0.0, 0.16), vec2f(0.023, 0.66), 0.011, 0.095);
    base = mix(base, edge, arc * 0.71);
    return mix(base, barb, tip * 0.88);
  }

  fn plumage(coat: vec3f, p: vec3f) -> vec3f {
    let x = abs(p.x);
    let y = p.y - 157.0 - frame.focus.z * 20.0;
    let front = smoothstep(21.0, 71.0, p.z);
    let breast = vec2f(x / 32.0, (y - 0.19 * x + 84.0) / 29.0);
    let warm = down(coat, breast, vanilla, vec3f(0.481, 0.317, 0.235));
    let cool = down(coat, vec2f(p.x / 31.0, y / 27.0), ice, midnight);
    let base = mix(coat, cool, (1.0 - front) * 0.58);
    return mix(base, warm, front * smoothstep(-102.0, -42.0, y));
  }

  fn covert(coat: vec3f, p: vec3f) -> vec3f {
    let q = vec2f(abs(p.x) - 90.0, p.z - 21.0);
    let pattern = vec2f(q.x - 0.24 * q.y, q.y + 0.24 * q.x);
    let v = pattern.x - 0.0047 * pow(abs(pattern.y - 9.0), 2.0);
    var base = mix(coat, midnight, smoothstep(61.0, 94.0, v));
    let feathers = vec2f(pattern.y / 29.0, (129.0 - v) / 32.0);
    base = down(base, feathers, ice, midnight);
    var tip = leaf(pattern, vec2f(38.0, 9.0), vec2f(12.0, 9.0));
    tip = max(tip, leaf(pattern, vec2f(31.0, -19.0), vec2f(7.0, 5.0)));
    tip = max(tip, leaf(pattern, vec2f(28.0, 37.0), vec2f(9.0, 6.0)));
    return mix(base, vanilla + vec3f(frame.focus.w * 0.35), tip);
  }
`;
