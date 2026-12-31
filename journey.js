// Aqtöbe Mūra — «Дала жолы»: 4500 жылды бір жолмен жүріп өту. Three.js сахнасы.
import * as THREE from 'three';

const ZONE = 320, Z0 = -40, NZ = 5, ZEND = Z0 - ZONE * NZ, ZDOOR = ZEND - 70;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ── шу (value noise) ──
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
}
const fbm = (x, y) => { let a = 0, f = 1, w = .5; for (let i = 0; i < 4; i++) { a += w * vnoise(x * f, y * f); f *= 2; w *= .5; } return a; };
const heightAt = (x, z) => {
  const ax = Math.abs(x);
  const near = (fbm(x * .03, z * .03) - .5) * .9;
  const hills = Math.pow(fbm(x * .006 + 7, z * .006), 1.6) * 70 * smooth(45, 220, ax);
  return near * smooth(4, 14, ax) + hills;
};

// ── аспан кілттері: түн → таң → күн → кеш ──
const C = h => new THREE.Color(h);
const SKY = [
  { zen: C('#070A16'), hor: C('#2A2B45'), sun: C('#F6C46A'), el: -6, li: .25, fog: C('#1B1D2E'), st: 1 },   // басталар алдындағы түн
  { zen: C('#283456'), hor: C('#E9A36A'), sun: C('#FFC07A'), el: 4, li: .75, fog: C('#B9897A'), st: .25 },   // I таң
  { zen: C('#3F6BA6'), hor: C('#F1D6A8'), sun: C('#FFE2AE'), el: 16, li: 1.05, fog: C('#D9C9AE'), st: 0 },  // II ерте таң
  { zen: C('#2F7DC4'), hor: C('#CFE4EC'), sun: C('#FFF6E2'), el: 48, li: 1.3, fog: C('#C7D9DF'), st: 0 },   // III түс
  { zen: C('#4C73A3'), hor: C('#E9C48C'), sun: C('#FFD9A0'), el: 22, li: 1.1, fog: C('#D6BC93'), st: 0 },   // IV түстен кейін
  { zen: C('#121A3C'), hor: C('#D8714E'), sun: C('#FF9A5C'), el: 1.5, li: .62, fog: C('#6F5266'), st: .55 }, // V ымырт
];
function skyAt(t) { // t: 0..5
  const i = Math.min(SKY.length - 2, Math.floor(t)), f = smooth(0, 1, t - i), a = SKY[i], b = SKY[i + 1];
  return { zen: a.zen.clone().lerp(b.zen, f), hor: a.hor.clone().lerp(b.hor, f), sun: a.sun.clone().lerp(b.sun, f), el: lerp(a.el, b.el, f), li: lerp(a.li, b.li, f), fog: a.fog.clone().lerp(b.fog, f), st: lerp(a.st, b.st, f) };
}

// ── өрнек текстурасы (қошқар мүйіз) ──
function ornamentTex(bg, fg, w = 256, h = 512) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = fg; g.lineWidth = 7; g.lineCap = 'round';
  g.strokeRect(14, 14, w - 28, h - 28); g.strokeRect(30, 30, w - 60, h - 60);
  const horn = (cx, cy, s) => {
    g.beginPath(); g.moveTo(cx, cy + s);
    g.bezierCurveTo(cx, cy, cx - s * .2, cy - s * .7, cx - s * .7, cy - s * .7); g.bezierCurveTo(cx - s * 1.15, cy - s * .7, cx - s * 1.1, cy - s * .1, cx - s * .7, cy - s * .15); g.bezierCurveTo(cx - s * .45, cy - s * .2, cx - s * .5, cy - s * .45, cx - s * .68, cy - s * .42);
    g.moveTo(cx, cy + s);
    g.bezierCurveTo(cx, cy, cx + s * .2, cy - s * .7, cx + s * .7, cy - s * .7); g.bezierCurveTo(cx + s * 1.15, cy - s * .7, cx + s * 1.1, cy - s * .1, cx + s * .7, cy - s * .15); g.bezierCurveTo(cx + s * .45, cy - s * .2, cx + s * .5, cy - s * .45, cx + s * .68, cy - s * .42);
    g.stroke();
  };
  for (let k = 0; k < 4; k++) horn(w / 2, 100 + k * 105, 46);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function softTex(inner = 'rgba(255,255,255,1)', size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, inner); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, size, size); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function cloudTex() {
  const s = 256, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d');
  for (let i = 0; i < 70; i++) {
    const x = s * (.12 + Math.random() * .76), y = s * (.42 + (Math.random() - .5) * .22 * (1 - Math.abs(x / s - .5) * 1.6)), r = s * (.03 + Math.random() * .09);
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function mount(canvas, opt) {
  const mobile = opt.mobile;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' }); }
  catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0x1b1d2e, .0042); scene.fog = fog;
  const cam = new THREE.PerspectiveCamera(mobile ? 62 : 52, 1, .1, 2600);

  // жарық
  const hemi = new THREE.HemisphereLight(0xbfd4ff, 0x6b5a3a, .6); scene.add(hemi);
  const sunL = new THREE.DirectionalLight(0xfff0d0, 1.6); scene.add(sunL); scene.add(sunL.target);

  // ── аспан ──
  const skyU = { zen: { value: C('#000') }, hor: { value: C('#000') }, sunDir: { value: new THREE.Vector3() }, sunC: { value: C('#fff') }, stars: { value: 0 }, time: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2200, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 zen,hor,sunC,sunDir; uniform float stars,time; varying vec3 vD;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453); }
      void main(){ float y = max(vD.y, 0.); vec3 c = mix(hor, zen, pow(smoothstep(0.,.55,y), .7));
        float s = max(dot(vD, sunDir), 0.); c += sunC * (pow(s, 12.)*.35 + pow(s, 220.)*1.2);
        c = mix(c, hor*.55, smoothstep(.02,-.25,vD.y));
        if(stars>0.){ vec3 q = floor(vD*420.); float r = h(q); float tw = .6+.4*sin(time*2.+r*40.); c += vec3(step(.9975, r))*stars*tw*smoothstep(.05,.35,y); }
        gl_FragColor = vec4(c,1.); }`
  }));
  scene.add(sky);

  // ── жер ──
  const GW = 900, GL = ZONE * NZ + 900;
  const gg = new THREE.PlaneGeometry(GW, GL, mobile ? 90 : 150, mobile ? 220 : 380); gg.rotateX(-Math.PI / 2);
  gg.translate(0, 0, Z0 - GL / 2 + 300);
  const gp = gg.attributes.position, cols = new Float32Array(gp.count * 3);
  const cDry = C('#B8A06A'), cGreen = C('#8E9A5A'), cRoad = C('#8B7458'), cHill = C('#A58C62'), tmp = new THREE.Color();
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i), ax = Math.abs(x);
    let y = heightAt(x, z);
    tmp.copy(cGreen).lerp(cDry, fbm(x * .02 + 3, z * .02));
    tmp.lerp(cHill, smooth(60, 200, ax) * .7);
    if (ax < 3.2) { tmp.copy(cRoad).lerp(cDry, fbm(x, z * .3) * .35); y -= .06; }
    else if (ax < 4.4) tmp.lerp(cRoad, .45);
    gp.setY(i, y); cols.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  gg.setAttribute('color', new THREE.BufferAttribute(cols, 3)); gg.computeVertexNormals();
  const ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ vertexColors: true })); scene.add(ground);

  // ── шөп: камера айналасында қайталанатын GPU шөптері ──
  const GN = mobile ? 9000 : 26000, GLEN = 150;
  const blade = new THREE.PlaneGeometry(.09, 1, 1, 3); blade.translate(0, .5, 0);
  const ig = new THREE.InstancedBufferGeometry(); ig.index = blade.index; ig.attributes.position = blade.attributes.position; ig.attributes.uv = blade.attributes.uv;
  const off = new Float32Array(GN * 4);
  for (let i = 0; i < GN; i++) { const side = Math.random() < .5 ? -1 : 1; const x = side * (3.6 + Math.pow(Math.random(), 1.4) * 52); off.set([x, Math.random() * GLEN, .35 + Math.random() * .75, Math.random() * 6.28], i * 4); }
  ig.setAttribute('off', new THREE.InstancedBufferAttribute(off, 4)); ig.instanceCount = GN;
  const grassU = { camZ: { value: 0 }, time: { value: 0 }, li: { value: 1 }, fogC: { value: C('#000') }, fogD: { value: .004 }, tip: { value: C('#D9C58A') }, base: { value: C('#5E6B3A') } };
  const grass = new THREE.Mesh(ig, new THREE.ShaderMaterial({
    uniforms: grassU, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 off; uniform float camZ,time; varying float vY; varying float vFog; varying float vR;
      void main(){ float z = camZ + 12. - mod(camZ + 12. - off.y, ${GLEN.toFixed(1)});
        vec3 p = position; p.y *= off.z; float c = cos(off.w), s = sin(off.w); p.xz = mat2(c,-s,s,c)*p.xz;
        float w = sin(time*1.7 + off.x*.25 + z*.18)*.22 + sin(time*3.1 + z*.5)*.06; p.x += w*uv.y*uv.y*off.z; p.z += w*.4*uv.y*uv.y;
        vec4 mv = modelViewMatrix*vec4(p + vec3(off.x, -.05, z), 1.); vY = uv.y; vR = fract(off.w*7.3); vFog = -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 tip,base,fogC; uniform float li,fogD; varying float vY,vFog,vR;
      void main(){ vec3 c = mix(base, tip, vY) * (0.75 + vR*.5) * li; float f = 1. - exp(-fogD*fogD*vFog*vFog); gl_FragColor = vec4(mix(c, fogC, f), 1.); }`
  }));
  grass.frustumCulled = false; scene.add(grass);

  // ── шаң бөлшектері (GPU) ──
  const DN = mobile ? 500 : 1400, dpos = new Float32Array(DN * 3);
  for (let i = 0; i < DN; i++) dpos.set([(Math.random() - .5) * 70, Math.random() * 14, Math.random() * 120], i * 3);
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dustU = { camZ: { value: 0 }, time: { value: 0 }, col: { value: C('#FFE2A8') }, op: { value: .6 }, map: { value: softTex() }, px: { value: renderer.getPixelRatio() } };
  const dust = new THREE.Points(dg, new THREE.ShaderMaterial({
    uniforms: dustU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float camZ,time,px; varying float vA;
      void main(){ vec3 p = position; p.x += sin(time*.3 + p.z)*1.5 + time*.6; p.x = mod(p.x + 35., 70.) - 35.; p.y += sin(time*.5 + p.x*.3)*.6;
        p.z = camZ + 8. - mod(camZ + 8. - p.z - time*.8, 120.); vec4 mv = modelViewMatrix*vec4(p,1.); vA = smoothstep(120.,10.,-mv.z);
        gl_PointSize = px * 70. / -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 col; uniform float op; varying float vA; void main(){ gl_FragColor = vec4(col, texture2D(map, gl_PointCoord).a*op*vA*.5); }`
  }));
  dust.frustumCulled = false; scene.add(dust);

  // ── бұлттар мен төмен тұман ──
  const cTex = cloudTex(), clouds = [];
  for (let i = 0; i < (mobile ? 12 : 22); i++) {
    const m = new THREE.SpriteMaterial({ map: cTex, transparent: true, depthWrite: false, fog: false, opacity: .8 });
    const s = new THREE.Sprite(m); const sc = 220 + Math.random() * 260; s.scale.set(sc, sc * .32, 1);
    s.position.set((Math.random() - .5) * 900, 110 + Math.random() * 140, Z0 + 200 - Math.random() * (ZONE * NZ + 700)); s.userData.v = .5 + Math.random(); clouds.push(s); scene.add(s);
  }
  const mists = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.SpriteMaterial({ map: cTex, transparent: true, depthWrite: false, opacity: 0 });
    const s = new THREE.Sprite(m); const sc = 120 + Math.random() * 120; s.scale.set(sc, 22, 1);
    s.position.set((Math.random() < .5 ? -1 : 1) * (70 + Math.random() * 160), 8 + Math.random() * 10, Z0 - ZONE * .6 - Math.random() * ZONE * 1.6); mists.push(s); scene.add(s);
  }

  // ── материалдар ──
  const M = {
    stone: new THREE.MeshStandardMaterial({ color: '#CDBFA4', roughness: .95, flatShading: true }),
    dark: new THREE.MeshStandardMaterial({ color: '#6E6256', roughness: .95, flatShading: true }),
    brick: new THREE.MeshStandardMaterial({ color: '#B98A5C', roughness: .9, flatShading: true }),
    tile: new THREE.MeshStandardMaterial({ color: '#2F8F8B', roughness: .35, metalness: .15 }),
    white: new THREE.MeshStandardMaterial({ color: '#ECE6DA', roughness: .8, flatShading: true }),
    felt: new THREE.MeshStandardMaterial({ color: '#E9E1CF', roughness: 1, flatShading: true }),
    turf: new THREE.MeshStandardMaterial({ color: '#9C9662', roughness: 1, flatShading: true }),
    gold: new THREE.MeshStandardMaterial({ color: '#E3A72F', roughness: .3, metalness: .85, emissive: '#3a2400' }),
    wood: new THREE.MeshStandardMaterial({ color: '#6B4A2E', roughness: .8 }),
    bronze: new THREE.MeshStandardMaterial({ color: '#5C4A36', roughness: .45, metalness: .7 }),
    glass: new THREE.MeshStandardMaterial({ color: '#2a2f3a', emissive: '#FFC56B', emissiveIntensity: 0, roughness: .5 }),
  };
  const box = (w, h, d, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); o.rotation.y = ry; scene.add(o); return o; };
  const cyl = (rt, rb, h, seg, m, x, y, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y + h / 2, z); scene.add(o); return o; };
  const ground_y = (x, z) => heightAt(x, z);
  const dome = (r, m, pointed = .25) => { const pts = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r * (1 + pointed * Math.pow(i / 14, 3)))); } return new THREE.Mesh(new THREE.LatheGeometry(pts, 24), m); };
  const labels = [];
  const label = (x, y, z, title, sub) => labels.push({ v: new THREE.Vector3(x, y, z), title, sub });

  // киіз үй
  function yurt(x, z, s = 1) {
    const y = ground_y(x, z), g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(3 * s, 3 * s, 2.2 * s, 18), M.felt); wall.position.y = 1.1 * s; g.add(wall);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.25 * s, 1.9 * s, 18), M.felt); roof.position.y = 2.2 * s + .95 * s; g.add(roof);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(3.02 * s, 3.02 * s, .28 * s, 18, 1, true), new THREE.MeshStandardMaterial({ color: '#A0402E', side: THREE.DoubleSide })); band.position.y = 1.7 * s; g.add(band);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1 * s, 1.5 * s, .2), M.wood); door.position.set(0, .75 * s, 3 * s); g.add(door);
    g.position.set(x, y, z); g.rotation.y = Math.atan2(-x, 0) * .2; scene.add(g); return g;
  }
  // құлпытас
  function stele(x, z, h = 2.2, m = M.stone) {
    const sh = new THREE.Shape(); sh.moveTo(-.4, 0); sh.lineTo(.4, 0); sh.lineTo(.4, h - .4); sh.quadraticCurveTo(.4, h, 0, h + .1); sh.quadraticCurveTo(-.4, h, -.4, h - .4); sh.lineTo(-.4, 0);
    const o = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .22, bevelEnabled: false }), m); o.position.set(x, ground_y(x, z), z); o.rotation.y = (Math.random() - .5) * .5; o.rotation.z = (Math.random() - .5) * .08; scene.add(o); return o;
  }
  // кесене (сегіз қырлы барабан, күмбез, пештақ)
  function kesene(x, z, s = 1, face = 1, big = false) {
    const g = new THREE.Group(), y = ground_y(x, z);
    const base = new THREE.Mesh(new THREE.BoxGeometry(9 * s, 7 * s, 9 * s), M.brick); base.position.y = 3.5 * s; g.add(base);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.9 * s, 4.1 * s, 2.6 * s, 8), M.brick); drum.position.y = 8.3 * s; g.add(drum);
    const d = dome(3.8 * s, big ? M.tile : M.brick, .45); d.position.y = 9.6 * s; g.add(d);
    // пештақ: доғалы есігі бар биік қасбет
    const pw = 11 * s, ph = 12.5 * s, sh = new THREE.Shape(); sh.moveTo(-pw / 2, 0); sh.lineTo(pw / 2, 0); sh.lineTo(pw / 2, ph); sh.lineTo(-pw / 2, ph); sh.lineTo(-pw / 2, 0);
    const hole = new THREE.Path(), aw = 2.6 * s, ah = 6.2 * s; hole.moveTo(-aw, 0); hole.lineTo(aw, 0); hole.lineTo(aw, ah); hole.quadraticCurveTo(aw, ah + 2.6 * s, 0, ah + 3.6 * s); hole.quadraticCurveTo(-aw, ah + 2.6 * s, -aw, ah); hole.lineTo(-aw, 0); sh.holes.push(hole);
    const pesh = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.6 * s, bevelEnabled: false }), M.brick); pesh.position.set(0, 0, 4.4 * s); g.add(pesh);
    const niche = new THREE.Mesh(new THREE.BoxGeometry(aw * 2, ah + 3 * s, .3), M.dark); niche.position.set(0, (ah + 3 * s) / 2, 4.3 * s); g.add(niche);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(pw + .3, .5 * s, 1.8 * s), M.tile); frame.position.set(0, ph, 5.2 * s); g.add(frame);
    [-1, 1].forEach(k => { const tw = new THREE.Mesh(new THREE.CylinderGeometry(.55 * s, .7 * s, ph + 1.5 * s, 10), M.brick); tw.position.set(k * pw / 2, (ph + 1.5 * s) / 2, 5.2 * s); g.add(tw); const tc = dome(.62 * s, M.tile, .8); tc.position.set(k * pw / 2, ph + 1.5 * s, 5.2 * s); g.add(tc); });
    g.position.set(x, y, z); g.rotation.y = face > 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(g); return g;
  }
  function kurgan(x, z, r) { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.turf); o.scale.y = .28; o.position.set(x, ground_y(x, z) - .2, z); scene.add(o); return o; }
  function balbal(x, z) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(.7, 1.8, .45), M.dark); b.position.y = .9; g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(.38, 8, 6), M.dark); h.position.y = 2.05; h.scale.set(1, 1.15, .9); g.add(h); g.position.set(x, ground_y(x, z), z); g.rotation.y = Math.PI / 2 * Math.sign(-x); scene.add(g); }

  // ── I. Ежелгі дала: қорғандар, «мұртты» тас жолақтар, балбал ──
  const z1 = Z0;
  [[-26, -40, 9], [-48, -95, 13], [22, -70, 8], [36, -150, 11], [-30, -210, 10], [55, -250, 14], [-70, -280, 16]].forEach(([x, z, r]) => kurgan(x, z1 + z, r));
  for (let k = 0; k < 2; k++) for (let i = 0; i < 18; i++) { const a = i / 18; const x = 20 + 4 + a * 30 + k * 2.5, z = z1 - 70 + 6 + Math.sin(a * 3) * 7 - k * 9 - a * 28; const s = new THREE.Mesh(new THREE.DodecahedronGeometry(.5 + Math.random() * .3), M.dark); s.position.set(x, ground_y(x, z) + .2, z); scene.add(s); }
  balbal(-9, z1 - 120); balbal(-10.5, z1 - 124);
  label(-48, 8, z1 - 95, 'Қорғандар', 'Қола және ерте темір дәуірі');
  label(28, 4, z1 - 92, '«Мұртты» қорғандар', 'Бала-Талдық, Талдық өзені');

  // ── II. Хандар мен батырлар: некрополь, құлпытастар, сағанатам ──
  const z2 = Z0 - ZONE;
  for (let i = 0; i < 26; i++) { const x = (i % 2 ? 1 : -1) * (9 + Math.random() * 16), z = z2 - 30 - Math.random() * 250; stele(x, z, 1.4 + Math.random() * 1.6, Math.random() < .3 ? M.dark : M.stone); }
  [[-22, -90], [18, -160]].forEach(([x, z]) => { // сағанатам
    const y = ground_y(x, z + z2); [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].forEach(([a, b]) => box(.5, 3, .5, M.stone, x + a, y, z2 + z + b)); box(4, .4, 4, M.stone, x, y + 3, z2 + z);
  });
  const sm1 = new THREE.Group(); { const c = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.2, 4, 12), M.stone); c.position.y = 2; sm1.add(c); const d = dome(3, M.stone, .3); d.position.y = 4; sm1.add(d); sm1.position.set(-34, ground_y(-34, z2 - 200), z2 - 200); scene.add(sm1); }
  const tomb = new THREE.Group(); { const t = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 5.5, 3, 6), M.white); t.position.y = 1.5; tomb.add(t); const t2 = new THREE.Mesh(new THREE.ConeGeometry(4.6, 6, 6), M.white); t2.position.y = 6; tomb.add(t2); tomb.position.set(30, ground_y(30, z2 - 240), z2 - 240); scene.add(tomb); }
  label(-22, 6, z2 - 90, 'Некрополь', 'Құлпытастар мен сағанатамдар');
  label(30, 12, z2 - 240, 'Хан моласы', 'Әбілқайыр хан жерленген орын');

  // ── III. Кесенелер мен жәрмеңкелер: үлкен кесене, мешіт, киіз үйлер ──
  const z3 = Z0 - ZONE * 2;
  kesene(-24, z3 - 120, 1.15, 1, true); kesene(46, z3 - 40, .7, -1);
  const msq = new THREE.Group(); { const b = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 10), M.white); b.position.y = 3; msq.add(b); const d = dome(3.6, M.tile, .35); d.position.y = 6; msq.add(d); const mn = new THREE.Mesh(new THREE.CylinderGeometry(.7, 1, 16, 10), M.white); mn.position.set(7, 8, 0); msq.add(mn); const mc = new THREE.Mesh(new THREE.ConeGeometry(1, 2.6, 10), M.tile); mc.position.set(7, 17.3, 0); msq.add(mc); msq.position.set(30, ground_y(30, z3 - 230), z3 - 230); msq.rotation.y = -Math.PI / 2; scene.add(msq); }
  [[14, -150], [20, -168], [12, -180], [26, -186], [-14, -260], [-22, -276]].forEach(([x, z], i) => yurt(x, z3 + z, .9 + (i % 3) * .12));
  label(-24, 18, z3 - 120, 'Кесене', 'Күмбез, пештақ, сегіз қырлы барабан');
  label(18, 6, z3 - 168, 'Жәрмеңке', 'Киіз үйлер, керуен жолы');
  label(30, 22, z3 - 230, 'Мешіт', 'XIX ғасыр');

  // ── IV. Жаңа заман мен соғыс: жел диірмен, телеграф бағандары, обелиск, мәңгі алау ──
  const z4 = Z0 - ZONE * 3;
  const mill = new THREE.Group(); let sails; { const t = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.8, 11, 8), M.white); t.position.y = 5.5; mill.add(t); const cap = new THREE.Mesh(new THREE.ConeGeometry(2, 2.4, 8), M.wood); cap.position.y = 12.2; mill.add(cap);
    sails = new THREE.Group(); for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.2, 7.5, .15), M.wood); s.position.y = 3.9; const a = new THREE.Group(); a.add(s); a.rotation.z = k * Math.PI / 2; sails.add(a); } sails.position.set(0, 10.5, 2.1); mill.add(sails);
    mill.position.set(-30, ground_y(-30, z4 - 60), z4 - 60); mill.rotation.y = Math.PI / 2.6; scene.add(mill); }
  for (let i = 0; i < 26; i++) { const z = z4 + 30 - i * 15; cyl(.12, .16, 7, 6, M.wood, 6.2, ground_y(6.2, z), z); box(1.6, .12, .12, M.wood, 6.2, ground_y(6.2, z) + 6.4, z); }
  const wirePts = []; for (let i = 0; i < 26; i++) { const z = z4 + 30 - i * 15; wirePts.push(new THREE.Vector3(6.9, ground_y(6.2, z) + 6.45, z)); if (i < 25) wirePts.push(new THREE.Vector3(6.9, ground_y(6.2, z - 7.5) + 6.0, z - 7.5)); }
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePts), new THREE.LineBasicMaterial({ color: '#2a2622' })));
  const obel = new THREE.Group(); { const p = new THREE.Mesh(new THREE.BoxGeometry(8, 1.2, 8), M.dark); p.position.y = .6; obel.add(p); const o = new THREE.Mesh(new THREE.CylinderGeometry(.5, 1.4, 22, 4), M.white); o.position.y = 12; o.rotation.y = Math.PI / 4; obel.add(o); const tp = new THREE.Mesh(new THREE.ConeGeometry(.5, 1.8, 4), M.gold); tp.position.y = 23.9; tp.rotation.y = Math.PI / 4; obel.add(tp); const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.3, .8, .7, 16), M.bronze); bowl.position.set(0, 1.55, 5.5); obel.add(bowl); obel.position.set(26, ground_y(26, z4 - 170), z4 - 170); scene.add(obel); }
  const factory = new THREE.Group(); { for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 26, 10), M.brick); c.position.set(k * 7, 13, 0); factory.add(c); } const hall = new THREE.Mesh(new THREE.BoxGeometry(30, 10, 14), M.dark); hall.position.set(7, 5, 12); factory.add(hall); factory.position.set(-120, ground_y(-120, z4 - 240), z4 - 240); scene.add(factory); }
  label(-30, 15, z4 - 60, 'Жел диірмен', 'XX ғасыр басы');
  label(26, 27, z4 - 170, 'Мәңгі алау', 'Ұлы Отан соғысы ескерткіштері');
  label(-113, 30, z4 - 240, 'Өнеркәсіп', 'Ақтөбе ферроқорытпа зауыты');
  // мәңгі алау: GPU бөлшектері
  const FN = mobile ? 260 : 600, fs = new Float32Array(FN * 4);
  for (let i = 0; i < FN; i++) fs.set([(Math.random() - .5) * 1.6, (Math.random() - .5) * 1.6, Math.random(), .6 + Math.random() * .8], i * 4);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FN * 3), 3)); fg.setAttribute('seed', new THREE.BufferAttribute(fs, 4));
  const fireU = { time: { value: 0 }, map: { value: softTex() }, px: { value: renderer.getPixelRatio() }, base: { value: obel.position.clone().add(new THREE.Vector3(0, 1.9, 5.5)) } };
  const fire = new THREE.Points(fg, new THREE.ShaderMaterial({
    uniforms: fireU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 seed; uniform float time,px; uniform vec3 base; varying float vL;
      void main(){ float l = fract(time*seed.w*.9 + seed.z); vL = l; vec3 p = base + vec3(seed.x*(1.-l)*.8 + sin(time*6.+seed.z*20.)*.12*l, l*3.4, seed.y*(1.-l)*.8);
        vec4 mv = modelViewMatrix*vec4(p,1.); gl_PointSize = px*(1.-l*.6)*170./-mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; varying float vL; void main(){ vec3 c = mix(vec3(1.,.85,.45), vec3(.95,.25,.05), smoothstep(.1,.7,vL)); gl_FragColor = vec4(c, texture2D(map, gl_PointCoord).a*(1.-vL)*.9); }`
  }));
  fire.frustumCulled = false; scene.add(fire);
  const fireLight = new THREE.PointLight(0xff8a3a, 0, 30, 2); fireLight.position.copy(fireU.base.value).add(new THREE.Vector3(0, 1.5, 0)); scene.add(fireLight);

  // ── V. Тәуелсіздік: биік стела, ескерткіштер аллеясы, қала шамдары ──
  const z5 = Z0 - ZONE * 4;
  const stela = new THREE.Group(); { const p = new THREE.Mesh(new THREE.CylinderGeometry(7, 8, 2, 8), M.white); p.position.y = 1; stela.add(p); const c = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.5, 34, 8), M.white); c.position.y = 19; stela.add(c); const t = dome(2.2, M.gold, .9); t.position.y = 36; stela.add(t); const r = new THREE.Mesh(new THREE.TorusGeometry(3, .22, 8, 32), M.gold); r.position.y = 39; stela.add(r); stela.position.set(-28, ground_y(-28, z5 - 120), z5 - 120); scene.add(stela); }
  for (let i = 0; i < 10; i++) { const z = z5 - 40 - i * 22, x = i % 2 ? 11 : -11; const g = new THREE.Group(); const pd = new THREE.Mesh(new THREE.BoxGeometry(2, 2.4, 2), M.dark); pd.position.y = 1.2; g.add(pd); const f = new THREE.Mesh(new THREE.CylinderGeometry(.35, .5, 2.8, 7), M.bronze); f.position.y = 3.8; g.add(f); const hd = new THREE.Mesh(new THREE.SphereGeometry(.38, 8, 6), M.bronze); hd.position.y = 5.5; g.add(hd); g.position.set(x, ground_y(x, z), z); scene.add(g); }
  // қала: шамы жанатын үйлер
  const BN = mobile ? 120 : 260, bg = new THREE.BoxGeometry(1, 1, 1), bm = new THREE.InstancedMesh(bg, M.glass, BN), mm = new THREE.Matrix4();
  for (let i = 0; i < BN; i++) { const x = (Math.random() < .5 ? -1 : 1) * (150 + Math.random() * 300), z = z5 - 120 - Math.random() * 500, h = 5 + Math.pow(Math.random(), 2.4) * 40, w = 6 + Math.random() * 10; mm.compose(new THREE.Vector3(x, ground_y(x, z) + h / 2, z), new THREE.Quaternion(), new THREE.Vector3(w, h, w)); bm.setMatrixAt(i, mm); }
  scene.add(bm);
  label(-28, 40, z5 - 120, 'Тәуелсіздік ескерткіштері', '1991 жылдан бері');
  label(11, 7, z5 - 128, 'Батырлар аллеясы', 'Ақтөбе қаласы');

  // ── соңғы порталдағы кесене есігі ──
  const gate = new THREE.Group(); const doorL = new THREE.Group(), doorR = new THREE.Group();
  { const sc = 1.5, pw = 13 * sc, ph = 15 * sc, aw = 2.4 * sc, ah = 6 * sc;
    const sh = new THREE.Shape(); sh.moveTo(-pw / 2, 0); sh.lineTo(pw / 2, 0); sh.lineTo(pw / 2, ph); sh.lineTo(-pw / 2, ph); sh.lineTo(-pw / 2, 0);
    const hole = new THREE.Path(); hole.moveTo(-aw, 0); hole.lineTo(aw, 0); hole.lineTo(aw, ah); hole.quadraticCurveTo(aw, ah + 2.4 * sc, 0, ah + 3.4 * sc); hole.quadraticCurveTo(-aw, ah + 2.4 * sc, -aw, ah); hole.lineTo(-aw, 0); sh.holes.push(hole);
    const pesh = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 2.2, bevelEnabled: false }), M.brick); pesh.position.z = -2.2; gate.add(pesh);
    // қасбеттегі көгілдір тақта белдеулері
    [ph - .6, ph * .62].forEach(y => { const t = new THREE.Mesh(new THREE.BoxGeometry(pw + .2, .7, 2.5), M.tile); t.position.set(0, y, -1.1); gate.add(t); });
    const arcF = new THREE.Mesh(new THREE.TorusGeometry(aw + .35, .35, 8, 24, Math.PI), M.tile); arcF.position.set(0, ah, .05); arcF.scale.y = 1.35; gate.add(arcF);
    [-1, 1].forEach(k => { const tw = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.15, ph + 3, 12), M.brick); tw.position.set(k * pw / 2, (ph + 3) / 2, -1.1); gate.add(tw); const tc = dome(1, M.tile, .8); tc.position.set(k * pw / 2, ph + 3, -1.1); gate.add(tc); });
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 7, 4, 8), M.brick); drum.position.set(0, ph * .7 + 2, -12); gate.add(drum);
    const dm2 = dome(6.4, M.tile, .5); dm2.position.set(0, ph * .7 + 4, -12); gate.add(dm2);
    const dTex = ornamentTex('#5A3A22', '#D9A54A');
    const dmat = new THREE.MeshStandardMaterial({ map: dTex, roughness: .7 });
    const leaf = new THREE.BoxGeometry(aw, ah + 1.6, .3);
    const l = new THREE.Mesh(leaf, dmat); l.position.set(aw / 2, (ah + 1.6) / 2, 0); doorL.add(l); doorL.position.set(-aw, 0, -1.2);
    const r = new THREE.Mesh(leaf, dmat); r.position.set(-aw / 2, (ah + 1.6) / 2, 0); doorR.add(r); doorR.position.set(aw, 0, -1.2);
    const tymp = new THREE.Mesh(new THREE.BoxGeometry(aw * 2, 4.5, .3), M.dark); tymp.position.set(0, ah + 1.6 + 2.25, -1.5); gate.add(tymp);
    gate.add(doorL, doorR);
    const ins = new THREE.Mesh(new THREE.PlaneGeometry(aw * 2 + .4, ah + 4), new THREE.MeshBasicMaterial({ color: '#07090b', fog: false })); ins.position.set(0, (ah + 4) / 2, -3.2); gate.add(ins);
    gate.position.set(0, ground_y(0, ZDOOR), ZDOOR); scene.add(gate); }
  const gateLight = new THREE.PointLight(0xffd59a, 0, 40, 2); gateLight.position.set(0, ground_y(0, ZDOOR) + 5, ZDOOR + 8); scene.add(gateLight);

  // ── шаңырақ: логотиптегі Ö әрпі, кейін ол күнге айналады ──
  const shan = new THREE.Group(); const GS = M.gold.clone(); GS.emissive.set('#C9821A');
  { const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .13, 14, 48), GS); shan.add(ring);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(.72, .05, 8, 40), GS); shan.add(inner);
    for (let k = 0; k < 2; k++) { // күлдіреуіштер: екі жұп қиылысқан доға
      [-1, 1].forEach(sg => { const a = k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
        const cv = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-ca * .72 + px * sg * .22, -sa * .72 + py * sg * .22, 0), new THREE.Vector3(px * sg * .5, py * sg * .5, .45), new THREE.Vector3(ca * .72 + px * sg * .22, sa * .72 + py * sg * .22, 0));
        shan.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 24, .05, 6), GS)); }); }
    for (let k = 0; k < 24; k++) { const u = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .5, 4), GS); const a = k / 24 * Math.PI * 2; u.position.set(Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0); u.rotation.z = a + Math.PI / 2; shan.add(u); }
  }
  scene.add(shan);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: '#FFD27A', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); scene.add(glow);

  // ── күй ──
  const st = { hero: 0, t: 0, door: 0, time: 0, w: 1, h: 1, slot: null, vis: true };
  const v3 = new THREE.Vector3(), sunDir = new THREE.Vector3();
  function resize(w, h) { st.w = w; st.h = h; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }

  function camZAt(t) { return Z0 + 30 - t * ZONE; } // t: 0..5 (дәуір бойынша)
  let last = performance.now(), raf = 0, travelled = 0, prevZ = null;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!st.vis) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now; st.time += dt;
    const T = st.time, ph = st.hero, pd = st.door;
    // аспан: батыс жақтан таң атады (I), түнгі көрініс hero кезінде
    const skyT = ph < 1 ? ph * 1 : 1 + Math.min(4, st.t * (4 / 5)) + pd * 0; // 0..5
    const S = skyAt(Math.min(5, skyT * (5 / 5)));
    // камера
    let cz = camZAt(st.t), cx = Math.sin(cz * .004) * 1.2, cy = 3 + Math.sin(T * .7) * .05;
    let lookZ = cz - 40, lookY = 2.6 + (1 - ph) * 9;
    if (pd > 0) { // портал: есікке жақындау, есік ашылады, ішке ұшу
      const a = smooth(0, .55, pd), b = smooth(.5, 1, pd);
      cz = lerp(camZAt(5), ZDOOR + 9, a); cz = lerp(cz, ZDOOR - 22, b); cx = lerp(cx, 0, a); cy = lerp(cy, 3, a); lookZ = cz - 30; lookY = lerp(2.6, 3, a);
    }
    if (prevZ !== null) travelled += Math.abs(cz - prevZ); prevZ = cz;
    cam.position.set(cx, cy + heightAt(cx, cz) * .3, cz); cam.lookAt(0, lookY, lookZ);
    // күн бағыты
    const el = THREE.MathUtils.degToRad(Math.min(S.el, 30)), az = .42;
    sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
    skyU.zen.value.copy(S.zen); skyU.hor.value.copy(S.hor); skyU.sunC.value.copy(S.sun); skyU.sunDir.value.copy(sunDir); skyU.stars.value = S.st; skyU.time.value = T;
    sky.position.copy(cam.position);
    fog.color.copy(S.hor).lerp(S.fog, .35); fog.density = lerp(.0034, .0055, S.st) + (pd > .5 ? (pd - .5) * .03 : 0);
    sunL.color.copy(S.sun); sunL.intensity = S.li * 1.5; sunL.position.copy(cam.position).addScaledVector(sunDir, 200); sunL.target.position.copy(cam.position);
    hemi.intensity = .35 + S.li * .35; hemi.color.copy(S.zen).lerp(C('#ffffff'), .5); hemi.groundColor.copy(S.hor).multiplyScalar(.5);
    grassU.camZ.value = cz; grassU.time.value = T; grassU.li.value = .45 + S.li * .5; grassU.fogC.value.copy(fog.color); grassU.fogD.value = fog.density;
    dustU.camZ.value = cz; dustU.time.value = T; dustU.col.value.copy(S.sun); dustU.op.value = .35 + (1 - Math.min(1, S.li)) * .4;
    fireU.time.value = T; fireLight.intensity = 25 + Math.sin(T * 17) * 6 + Math.sin(T * 7) * 4;
    M.glass.emissiveIntensity = S.st * 1.8;
    gateLight.intensity = smooth(.1, .5, pd) * 60; grass.visible = pd < .72; dust.visible = pd < .8;
    clouds.forEach(c => { c.position.x += c.userData.v * dt * 3; if (c.position.x > 500) c.position.x = -500; c.material.color.copy(S.hor).lerp(C('#ffffff'), .45 + S.li * .2); c.material.opacity = .2 + S.li * .4; });
    const mistA = smooth(.6, 1.2, st.t) * (1 - smooth(1.6, 2.4, st.t)); mists.forEach(m => { m.material.opacity = mistA * .55; m.material.color.copy(S.fog).lerp(C('#fff'), .3); });
    // жел диірмен қанаттары: бұрылыс = жүрілген жол / радиус (қанат ұзындығы 7.5)
    sails.rotation.z = -(travelled / 7.5) * .35 - T * .25;
    // есіктер 110° ашылады
    const open = smooth(.28, .62, pd) * THREE.MathUtils.degToRad(110);
    doorL.rotation.y = open; doorR.rotation.y = -open;
    // шаңырақ: hero кезінде логотиптегі ұяшықта, кейін көтеріліп күн орнына барады
    const sunPos = v3.copy(cam.position).addScaledVector(sunDir, 600);
    let sp = sunPos.clone(), ss = 26;
    if (ph < 1 && st.slot) {
      const r = st.slot, nx = (r.x / st.w) * 2 - 1, ny = -(r.y / st.h) * 2 + 1;
      const d = 9; const p = new THREE.Vector3(nx, ny, .5).unproject(cam).sub(cam.position).normalize();
      const dist = d / p.dot(cam.getWorldDirection(new THREE.Vector3()));
      const slotPos = cam.position.clone().addScaledVector(p, dist);
      const fov = THREE.MathUtils.degToRad(cam.fov); const worldH = 2 * d * Math.tan(fov / 2); const slotS = (r.s / st.h) * worldH / 2.7;
      const k = smooth(.05, .95, ph); const arc = Math.sin(k * Math.PI) * 6;
      sp = slotPos.clone().lerp(sunPos, k * k); sp.y += arc;
      ss = lerp(slotS, 26, k * k);
    }
    shan.position.copy(sp); shan.scale.setScalar(ss);
    shan.lookAt(cam.position); shan.rotateZ(T * .15); shan.rotateX(Math.sin(T * 2) * .03); // жеңіл тербеліс
    glow.position.copy(sp); glow.scale.setScalar(ss * (ph < 1 ? lerp(1.5, 9, smooth(.3, 1, ph)) : 9)); glow.material.opacity = ph < 1 ? smooth(.2, .9, ph) * .9 : .9 * (S.el > -2 ? 1 : .4);
    glow.material.color.copy(S.sun);
    GS.emissiveIntensity = .55 + smooth(.4, 1, ph) * 1.2;
    bm.visible = st.t > 3.55 || pd > 0; factory.visible = st.t > 2.7 || pd > 0;
    renderer.render(scene, cam);
    // жапсырмалар
    if (opt.onLabels) {
      const out = [];
      for (const L of labels) {
        const p = L.v.clone().project(cam); const dz = cam.position.z - L.v.z;
        if (p.z < 1 && dz > 8 && dz < 230 && Math.abs(p.x) < 1.1 && pd < .3) out.push({ x: (p.x + 1) / 2 * st.w, y: (1 - p.y) / 2 * st.h, a: smooth(230, 150, dz) * smooth(8, 30, dz), title: L.title, sub: L.sub });
      }
      opt.onLabels(out);
    }
  }
  raf = requestAnimationFrame(frame);
  return {
    resize,
    set(o) { Object.assign(st, o); },
    destroy() { cancelAnimationFrame(raf); renderer.dispose(); scene.traverse(o => { o.geometry && o.geometry.dispose(); }); },
  };
}
