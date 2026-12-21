import '@fontsource/bowlby-one/latin-400.css';
import '@fontsource/rubik/latin-700.css';
import './estilo.css';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TIPOS, T, lana } from './cosas.js';
import * as M from './musica.js';

const $ = id => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const { PI, sin, cos, min, max, abs, hypot, floor, exp, sqrt, random, round, sign } = Math;
const mezcla = (a, b, t) => a + (b - a) * t, entre = (v, a, b) => max(a, min(b, v));
const DURACION = 180, CUADRA = 46, BORDE = 262, CABE = .85, CLAVE = 'bolaza-record';
const lienzo = $('escena');

// ---------- Escena ----------
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true });
renderer.shadowMap.enabled = true;
const escena = new THREE.Scene();
escena.fog = new THREE.Fog('#ff4d8d', 60, 420);
const camara = new THREE.PerspectiveCamera(58, 1, .05, 2000);
const sol = new THREE.DirectionalLight('#ffe2b0', 3.1), relleno = new THREE.HemisphereLight('#ff9ad5', '#5a2bd0', 2.1);
sol.castShadow = true;
sol.shadow.mapSize.set(1536, 1536);
escena.add(sol, sol.target, relleno);

// Cielo de afiche: rayos que salen del sol
const cielo = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: 0 } },
  vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 d; uniform float t;
    void main(){
      vec3 n = normalize(d); vec2 p = vec2(n.x, n.y - .1) / max(.05, -n.z);
      float frente = smoothstep(-.1, .25, -n.z), r = length(p), a = atan(p.y, p.x);
      float f = fract(a * 14. / 6.28318 + t * .02), w = .012 / max(r, .05);
      float rayo = smoothstep(.25 - w, .25 + w, abs(f - .5));
      vec3 base = mix(vec3(1., .30, .45), vec3(.16, .02, .36), smoothstep(-.05, .75, n.y));
      vec3 claro = mix(vec3(1., .56, .12), vec3(.62, .06, .52), smoothstep(-.05, .7, n.y));
      vec3 c = mix(base, claro, rayo * frente);
      c = mix(c, vec3(1., .9, .1), frente * (1. - smoothstep(.2, .206, r)));
      gl_FragColor = vec4(pow(c, vec3(2.2)), 1.);
      #include <colorspace_fragment>
    }`,
}));
cielo.renderOrder = 10; // al final, solo donde quedó vacío
cielo.frustumCulled = false;
escena.add(cielo);

// Piso: mar, playa, pistas, veredas y plaza en un solo material (una capa, para gráficas modestas)
{
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = c => {
    c.vertexShader = 'varying vec2 vS;\n' + c.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS = position.xz;');
    c.fragmentShader = `varying vec2 vS;
      vec3 tono(int h){ vec3 c = vec3(float((h >> 16) & 255), float((h >> 8) & 255), float(h & 255)) / 255.; return pow(c, vec3(2.2)); }
      float menor(float v, float lim){ float w = max(fwidth(v), .0001); return 1. - smoothstep(lim - w * .7, lim + w * .7, v); }
      ` + c.fragmentShader.replace('#include <color_fragment>', `
      float r = length(vS);
      vec2 q = abs(fract(vS / ${CUADRA}.) - .5) * ${CUADRA}.;        // distancia al eje de cada pista
      vec2 b = abs(fract(vS / ${CUADRA}. + .5) - .5) * ${CUADRA}.;   // distancia al centro de la manzana
      vec3 k = mix(tono(0x7a35b8), tono(0xa34fd6), menor(max(b.x, b.y), 15.5) * menor(r, 246.));
      k = mix(k, tono(0x33195c), menor(min(q.x, q.y), 6.));
      vec2 g = step(fract(vS.yx / 8.), vec2(.42)) * step(vec2(7.5), q.yx);
      k = mix(k, tono(0xffe600), max(menor(q.x, .18) * g.x, menor(q.y, .18) * g.y));
      vec2 l = floor((vS + 16.) / 2.);
      k = mix(k, mix(tono(0xff6fb0), tono(0xff9a4d), mod(l.x + l.y, 2.)), menor(max(abs(vS.x), abs(vS.y)), 16.));
      k = mix(tono(0xffc46b), k, menor(r, ${BORDE + 12}.));
      diffuseColor.rgb = mix(tono(0x1ba8d8), k, menor(r, ${BORDE + 26}.));`);
  };
  const piso = new THREE.Mesh(new THREE.CircleGeometry(900, 48).rotateX(-PI / 2), m);
  piso.receiveShadow = true;
  piso.renderOrder = 5; // después de los objetos: no se pinta lo que ellos tapan
  escena.add(piso);
}
{ // cerros lejanos
  const l = [];
  for (let i = 0; i < 30; i++) { const a = i / 30 * PI * 2, h = 50 + (i * 37 % 50); l.push(new THREE.ConeGeometry(48 + i % 4 * 9, h, 6).translate(cos(a) * 470, h / 2 - 6, sin(a) * 470)); }
  escena.add(new THREE.Mesh(mergeGeometries(l), new THREE.MeshLambertMaterial({ color: '#8a2fb0', flatShading: true })));
}

// ---------- La bola ----------
const bola = new THREE.Group(), ovillo = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 26), new THREE.MeshLambertMaterial({ map: lana() }));
ovillo.castShadow = true;
bola.add(ovillo);
escena.add(bola);

// ---------- Objetos: una malla instanciada por tipo suelta y otra pegada a la bola ----------
const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const CUANTOS = { chapa: 90, limon: 80, aji: 70, papa: 60, gaseosa: 75, pollo: 55, cuy: 60, pelota: 45, gallina: 55, cono: 50, jaba: 45, gas: 40, silla: 50, perro: 40, senora: 60, causa: 60, llama: 36, carretilla: 40, mototaxi: 46, arbol: 80, auto: 40, kiosko: 34, combi: 34, palmera: 46, micro: 20, casa1: 60, casa2: 60, casa3: 60, huaca: 9, edificio: 14, iglesia: 6, rueda: 5, cerro: 1 };
const sueltos = TIPOS.map(t => {
  const m = new THREE.InstancedMesh(t.geo, mat, CUANTOS[t.id]);
  m.frustumCulled = false;
  m.receiveShadow = t.s > 1;
  escena.add(m);
  return m;
});
const pegados = TIPOS.map(t => {
  const m = new THREE.InstancedMesh(t.geo, mat, CUANTOS[t.id]);
  m.frustumCulled = false;
  bola.add(m);
  return m;
});

let objetos, moviles, rejilla, rejillaG, cerro, cuenta; // rejilla: menudencias; rejillaG: lo grande, lo que estorba
const CELDA = 12, llave = (x, z) => (floor(x / CELDA) + 500) * 1000 + floor(z / CELDA) + 500;
const mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), pt = V(), et = V(), ARRIBA = V(0, 1, 0);
function colocar(o) {
  mt.compose(pt.set(o.x, o.y || 0, o.z), qt.setFromAxisAngle(ARRIBA, o.a), et.setScalar(o.k));
  (o.m ??= new Float32Array(16)).set(mt.elements);
}
// Solo se dibuja lo que está a la vista y se alcanza a ver
const tronco = new THREE.Frustum(), bulto = new THREE.Sphere(), n16 = new Int32Array(TIPOS.length);
function filtrar() {
  tronco.setFromProjectionMatrix(mt.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse));
  n16.fill(0);
  const c = camara.position;
  for (const o of objetos) {
    if (o.ido) continue;
    const dx = o.x - c.x, dz = o.z - c.z, d2 = dx * dx + dz * dz;
    if (o.s * o.s < d2 * 5e-5) continue;
    bulto.center.set(o.x, o.h / 2, o.z);
    bulto.radius = max(o.r * 1.5, o.h * .6) + Rv * .5; // margen para que no desaparezcan sombras en el borde
    if (!tronco.intersectsSphere(bulto)) continue;
    sueltos[o.t.i].instanceMatrix.array.set(o.m, n16[o.t.i]++ * 16);
  }
  sueltos.forEach((m, i) => {
    m.count = n16[i];
    m.visible = m.count > 0;
    m.castShadow = TIPOS[i].s > Rv * .16;
    const a = m.instanceMatrix;
    a.clearUpdateRanges();
    a.addUpdateRange(0, m.count * 16);
    a.needsUpdate = m.count > 0;
  });
}
// Lo que quedó enterrado bajo la lana ya no se dibuja
function enterrar() {
  pegados.forEach((m, i) => {
    let n = 0;
    for (let k = 0; k < m.count; k++) {
      m.getMatrixAt(k, mt);
      pt.set(0, TIPOS[i].h / 2, 0).applyMatrix4(mt);
      if (pt.length() + max(TIPOS[i].r, TIPOS[i].h / 2) * 1.2 < Rv * .985) continue;
      if (n !== k) m.setMatrixAt(n, mt);
      n++;
    }
    if (n !== m.count) { m.count = n; m.instanceMatrix.needsUpdate = true; }
  });
}
function* cerca(x, z, r, rejilla = rejillaG) {
  for (let i = floor((x - r) / CELDA); i <= floor((x + r) / CELDA); i++) for (let j = floor((z - r) / CELDA); j <= floor((z + r) / CELDA); j++) {
    const l = rejilla.get((i + 500) * 1000 + j + 500);
    if (l) yield* l;
  }
}
function libre(x, z, r, menudo) {
  if (hypot(x, z + 222) < 34 + r) return false; // el cerro
  for (const o of cerca(x, z, r + 12)) if (!o.ido && hypot(o.x - x, o.z - z) < o.r + r) return false;
  if (menudo) for (const o of cerca(x, z, r + 1, rejilla)) if (hypot(o.x - x, o.z - z) < o.r + r) return false;
  return true;
}
function nuevo(id, x, z, a = random() * PI * 2, k = .85 + random() * .35) {
  const t = TIPOS[T[id]], i = cuenta[t.i];
  if (i >= CUANTOS[id]) return null;
  cuenta[t.i]++;
  const o = { t, i, x, z, a, k, s: t.s * k, r: t.r * k, h: t.h * k };
  objetos.push(o);
  if (t.anda || t.carro) { moviles.push(o); o.reloj = random() * 3; } else {
    const l = llave(x, z), g = t.s > .9 ? rejillaG : rejilla;
    if (!g.has(l)) g.set(l, []);
    g.get(l).push(o);
  }
  colocar(o);
  return o;
}
function regar(id, r0, r1, n = CUANTOS[id]) { // reparte en un anillo alrededor de la plaza
  const t = TIPOS[T[id]];
  for (let i = 0, k = 0; k < n && i < n * 30; i++) {
    const a = random() * PI * 2, r = sqrt(mezcla(r0 * r0, r1 * r1, random())), x = cos(a) * r, z = sin(a) * r;
    if (libre(x, z, t.r * 1.15, true) && nuevo(id, x, z)) k++;
  }
}
function fundar() {
  objetos = []; moviles = []; rejilla = new Map(); rejillaG = new Map(); cuenta = TIPOS.map(() => 0);
  for (const m of pegados) m.count = 0;
  cerro = nuevo('cerro', 0, -222, 0, 1);
  // Manzanas: monumentos lejos, casas y parques cerca
  const cuadras = [];
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
    const d = hypot(i, j);
    if (d > 0 && d * CUADRA < BORDE - 26 && hypot(i * CUADRA, j * CUADRA + 222) > 50) cuadras.push({ x: i * CUADRA, z: j * CUADRA, d: d + random() * .7 });
  }
  cuadras.sort((a, b) => b.d - a.d);
  const grandes = ['iglesia', 'rueda', 'huaca', 'edificio', 'edificio', 'huaca', 'iglesia', 'edificio', 'rueda', 'edificio', 'huaca'];
  cuadras.forEach((c, n) => {
    const giro = floor(random() * 4) * PI / 2;
    if (n % 2 === 0 && n < 66) nuevo(grandes[(n / 2) % grandes.length], c.x, c.z, giro, .9 + random() * .2);
    else if (n % 7 === 3) { for (let k = 0; k < 9; k++) { const x = c.x + (random() - .5) * 26, z = c.z + (random() - .5) * 26; if (libre(x, z, 2)) nuevo(k % 3 ? 'arbol' : 'palmera', x, z); } }
    else for (const [x, z, a] of [[-10, -10, PI], [0, -10.2, PI], [10, -10, PI], [-10, 10, 0], [0, 10.2, 0], [10, 10, 0]]) if (random() < .8) nuevo(['casa1', 'casa2', 'casa3'][floor(random() * 3)], c.x + x, c.z + z, a, .92 + random() * .12);
  });
  // Carros por las pistas
  for (const [id, n] of [['mototaxi', 46], ['auto', 40], ['combi', 34], ['micro', 20]]) for (let k = 0; k < n; k++) {
    const lejos = id === 'mototaxi' ? 3 : 5, c = (floor(random() * lejos * 2) - lejos + .5) * CUADRA, s = random() < .5 ? 1 : -1, p = (random() - .5) * 2 * (id === 'mototaxi' ? 150 : 225);
    const enX = random() < .5, o = nuevo(id, enX ? p : c - s * 3, enX ? c + s * 3 : p, enX ? s * PI / 2 : s > 0 ? 0 : PI, .95 + random() * .1);
    if (o) { o.enX = enX; o.sentido = s; o.v = TIPOS[T[id]].carro * (.7 + random() * .5); }
  }
  regar('kiosko', 24, 170); regar('arbol', 26, 190); regar('palmera', 50, 235);
  regar('carretilla', 15, 95); regar('senora', 14, 90); regar('causa', 14, 100); regar('llama', 18, 110);
  regar('silla', 8, 50); regar('perro', 9, 55); regar('gas', 8, 50); regar('jaba', 7, 42); regar('cono', 6, 42); regar('gallina', 6, 38);
  regar('pelota', 4, 28); regar('cuy', 4, 26); regar('pollo', 3.5, 24); regar('gaseosa', 3, 24);
  regar('papa', 1.5, 15); regar('aji', 1.2, 14); regar('limon', .9, 13); regar('chapa', .7, 12);
}

// ---------- Estado ----------
let estado = 'inicio', R, Rv, reloj, rumbo, racha, rachaT, comidos, tiempo = 0, nivel, atasco, robot, choqueT = 0, victoria;
const pos = V(), vel = V(), palanca = { x: 0, y: 0 }, camPos = V(), camMira = V();
let record = 0;
try { record = +localStorage.getItem(CLAVE) || 0; } catch { /* sin almacenamiento */ }
const poner = e => { estado = e; document.body.dataset.estado = e; };
const medida = r => (r * 2).toFixed(r < 5 ? 2 : 1).replace('.', ',') + ' m';
const NIVELES = [
  [.25, 'chapitas, limones y ajíes'], [.28, 'cuyes, pollos y gaseosas'], [.44, 'gallinas, conos y jabas'], [.65, 'sillas y perros calatos'],
  [1.02, 'señoras, causas y llamas'], [1.85, 'mototaxis y carretillas'], [3, 'combis, ticos y árboles'], [5.8, 'casas y micros'], [7, 'casas de tres pisos'], [11.4, 'huacas, edificios e iglesias'], [22.4, '¡el cerro!'],
];

function reiniciar() {
  fundar();
  R = Rv = .25;
  reloj = DURACION;
  rumbo = racha = rachaT = nivel = atasco = 0;
  victoria = false;
  robot = { t: 0, rodeo: 0 };
  comidos = TIPOS.map(() => 0);
  pos.set(0, R, 0);
  vel.set(0, 0, 0);
  bola.quaternion.identity();
  camPos.set(0, 1.2, 2.4);
  camMira.set(0, .3, 0);
  $('sirve').textContent = 'Te caben: ' + NIVELES[0][1];
}
const mostrar = (el, t) => { el.textContent = t; el.classList.remove('ver'); void el.offsetWidth; el.classList.add('ver'); };

const qi = new THREE.Quaternion(), qo = new THREE.Quaternion(), dir = V(), base = V();
function pegar(o) {
  o.ido = true;
  const m = pegados[o.t.i], n = m.count++;
  // Se queda en la postura en que lo tocó, apenas hundido en la bola
  qo.setFromAxisAngle(ARRIBA, o.a);
  dir.set(o.x - pos.x, (o.y || 0) + o.h / 2 - pos.y, o.z - pos.z).normalize();
  base.copy(dir).multiplyScalar(R * .96 + min(o.s, o.h / 2) * .42).y -= o.h / 2;
  qi.copy(bola.quaternion).invert();
  mt.compose(base.applyQuaternion(qi), qi.multiply(qo), et.setScalar(o.k));
  m.setMatrixAt(n, mt);
  m.instanceMatrix.needsUpdate = true;
  const rel = o.s / R;
  R = Math.cbrt(R ** 3 + mezcla(1, .42, entre((R - .8) / 3.2, 0, 1)) * o.s ** 3);
  comidos[o.t.i]++;
  if (estado !== 'jugando') return;
  racha = tiempo - rachaT < .7 ? racha + 1 : 0;
  rachaT = tiempo;
  M.pop(rel, racha);
  if (rel > .3 || racha % 4 === 0) mostrar($('pego'), o.t.uno);
  if (o.t.id === 'cerro') { victoria = true; terminar(); }
}
// Radio de la bola a la altura del objeto: a los bajitos se los traga por debajo
const alcance = h => h >= R ? R : sqrt(max(0, R * R - (R - h) ** 2));

function tocar(o) {
  if (o.ido) return;
  const dx = pos.x - o.x, dz = pos.z - o.z, d = hypot(dx, dz), a = alcance(o.h) + o.r;
  if (d > a) return;
  if (o.s < R * CABE) return pegar(o);
  const nx = d ? dx / d : 1, nz = d ? dz / d : 0, vn = vel.x * nx + vel.z * nz;
  pos.x = o.x + nx * a;
  pos.z = o.z + nz * a;
  if (vn < 0) {
    vel.x -= vn * nx * 1.35;
    vel.z -= vn * nz * 1.35;
    if (estado === 'jugando' && -vn > .35 * tope() && tiempo - choqueT > .25) { choqueT = tiempo; M.golpe(.9); }
  }
}
const tope = () => 2.1 + 6.2 * R ** .68;

function pasear(dt) {
  for (const o of moviles) {
    if (o.ido) continue;
    if (o.t.carro) {
      const c = o.enX ? 'x' : 'z';
      o[c] += o.sentido * o.v * dt;
      if (abs(o[c]) > 240) o[c] = -240 * sign(o[c]);
    } else {
      const dx = o.x - pos.x, dz = o.z - pos.z, d = hypot(dx, dz), susto = o.s < R * CABE && d < R * 3.2 + 1.5;
      o.reloj -= dt;
      if (susto) { o.a = Math.atan2(dx, dz) + sin(tiempo * 5 + o.i) * .4; o.v = o.t.anda * 1.25; }
      else if (o.reloj < 0) { o.reloj = 1 + random() * 3; o.a += (random() - .5) * 3; o.v = random() < .45 ? 0 : o.t.anda * .4; }
      o.v ??= 0;
      if (o.v) {
        const x = o.x + sin(o.a) * o.v * dt, z = o.z + cos(o.a) * o.v * dt;
        if (d < 60 && !libre(x, z, o.r * .6)) { o.a += 1.7; o.reloj = .5; } else { o.x = x; o.z = z; }
        o.y = abs(sin(tiempo * (susto ? 16 : 9) + o.i)) * o.h * .09;
      }
    }
    colocar(o);
  }
}

// Piloto de la demo (y de las pruebas de equilibrio): va por el bocado que más rinde
function piloto(dt) {
  robot.t -= dt;
  robot.rodeo -= dt;
  if (robot.t < 0 || robot.meta?.ido) {
    robot.t = .5;
    let mejor = null, nota = 0;
    for (const o of objetos) {
      if (o.ido || o.veto > tiempo || o.s > R * CABE * .97 || o.s < R * .12) continue;
      const d = hypot(o.x - pos.x, o.z - pos.z) + R * 1.5, n = (o.s / R) ** 1.6 / d;
      if (n > nota) { nota = n; mejor = o; }
    }
    if (mejor !== robot.meta) robot.desde = tiempo;
    else if (mejor && tiempo - robot.desde > 4) { mejor.veto = tiempo + 10; robot.t = 0; } // da vueltas sin alcanzarlo
    robot.meta = mejor;
  }
  if (!robot.meta) return { x: 0, y: 1 };
  if (hypot(vel.x, vel.z) < tope() * .2) atasco += dt; else atasco = max(0, atasco - dt * 2);
  if (atasco > .7) { atasco = 0; robot.rodeo = .9; robot.meta.veto = tiempo + 8; robot.t = 0; robot.lado = random() < .5 ? -1 : 1; }
  let a = Math.atan2(-(robot.meta.x - pos.x), -(robot.meta.z - pos.z)) - rumbo;
  if (robot.rodeo > 0) a += robot.lado * 1.7;
  a = Math.atan2(sin(a), cos(a));
  return { x: entre(-a * 2.2, -1, 1), y: abs(a) > 1.2 ? .12 : abs(a) > .5 ? .5 : 1 };
}

const teclas = new Set(), eje = V();
function mandar() {
  const t = (...c) => c.some(k => teclas.has(k)) ? 1 : 0;
  const x = t('ArrowRight', 'KeyD') - t('ArrowLeft', 'KeyA'), y = t('ArrowUp', 'KeyW') - t('ArrowDown', 'KeyS');
  return x || y ? { x, y } : palanca;
}
function paso(dt) {
  tiempo += dt;
  const m = estado === 'fin' ? { x: .15, y: 0 } : estado === 'inicio' || juego.auto ? piloto(dt) : mandar();
  rumbo -= m.x * dt * 2.3;
  const v = tope(), fx = -sin(rumbo), fz = -cos(rumbo), k = 1 - exp(-dt * 3.6);
  vel.x = mezcla(vel.x, fx * m.y * v * (m.y < 0 ? .6 : 1), k);
  vel.z = mezcla(vel.z, fz * m.y * v * (m.y < 0 ? .6 : 1), k);
  const ax = pos.x, az = pos.z;
  pos.x += vel.x * dt;
  pos.z += vel.z * dt;
  pasear(dt);
  for (const o of cerca(pos.x, pos.z, R + 1, rejilla)) tocar(o);
  for (const o of cerca(pos.x, pos.z, R + 13)) tocar(o);
  tocar(cerro);
  for (const o of moviles) tocar(o);
  const d = hypot(pos.x, pos.z), lim = BORDE - R * .5;
  if (d > lim) { pos.x *= lim / d; pos.z *= lim / d; }
  Rv = mezcla(Rv, R, 1 - exp(-dt * 6));
  pos.y = Rv;
  const mx = pos.x - ax, mz = pos.z - az, rec = hypot(mx, mz);
  if (rec > 1e-5) bola.quaternion.premultiply(qi.setFromAxisAngle(eje.set(mz / rec, 0, -mx / rec), rec / Rv));
  if (estado !== 'jugando') { if (estado === 'inicio' && R > 9) reiniciar(); return; }
  reloj -= dt;
  while (nivel + 1 < NIVELES.length && R >= NIVELES[nivel + 1][0]) {
    nivel++;
    $('sirve').textContent = 'Te caben: ' + NIVELES[nivel][1];
    if (nivel > 0) { mostrar($('grito'), ['', '¡Ya creciste!', '¡Habla, bola!', '¡Asu mare!', '¡Se comen gente!', '¡Bajan, bajan!', '¡Pie derecho!', '¡Chau, casas!', '¡Qué tal bolón!', '¡Bolaza!', '¡Al cerro!'][nivel]); M.fanfarria(); }
  }
  if (reloj <= 0) terminar();
}

function terminar() {
  poner('fin');
  M.fanfarria();
  const nuevoRecord = R > record && !juego.auto;
  if (nuevoRecord) { record = R; try { localStorage.setItem(CLAVE, R); } catch { /* sin almacenamiento */ } }
  $('rango').textContent = victoria ? `¡Te tragaste el cerro! Sobraron ${Math.ceil(reloj)} s` : R < .8 ? 'Bolita de naftalina' : R < 2.2 ? 'Bola de barrio' : R < 5 ? 'Bola pesada' : R < 9 ? 'Terror de las combis' : R < 16 ? 'Bolón de distrito' : 'Bolaza metropolitana';
  $('final').textContent = medida(R);
  $('record').textContent = nuevoRecord ? '¡Nuevo récord!' : record ? `Tu récord: ${medida(record)}` : '';
  $('lista').replaceChildren(...TIPOS.filter(t => comidos[t.i]).reverse().slice(0, 9).map(t => {
    const l = document.createElement('li'), n = comidos[t.i];
    l.textContent = t.id === 'cerro' ? 'El cerro entero' : `${n} ${n === 1 ? t.uno.toLowerCase() : t.varios}`;
    return l;
  }));
  $('palanca').hidden = true;
  setTimeout(() => $('otra').focus({ preventScroll: true }), 400);
}

// ---------- Cámara y dibujo ----------
let podaT = 0, relojVisto = '', metrosVistos = '';
function dibujar(dt) {
  const vertical = camara.aspect < .8, lejos = Rv * (vertical ? 7 : 5.4) + .9, alto = Rv * 2.9 + .55;
  bola.position.copy(pos);
  ovillo.scale.setScalar(Rv * .985);
  // Si una casa se mete entre la cámara y la bola, la cámara se acerca
  let k = 1;
  const cx = sin(rumbo) * lejos, cz = cos(rumbo) * lejos;
  for (let i = 3; i <= 8; i++) {
    const x = pos.x + cx * i / 8, z = pos.z + cz * i / 8, y = mezcla(pos.y, alto, i / 8);
    let tapa = false;
    for (const o of cerca(x, z, 12)) if (!o.ido && o.s > R * CABE && o.h > y && hypot(o.x - x, o.z - z) < o.r * .95 + .2) { tapa = true; break; }
    if (tapa) { k = max(.3, (i - 1) / 8); break; }
  }
  const f = 1 - exp(-dt * 5.5);
  camPos.lerp(pt.set(pos.x + cx * k, alto + (1 - k) * Rv * 1.5, pos.z + cz * k), f);
  camMira.lerp(pt.set(pos.x - sin(rumbo) * Rv * 1.6, pos.y + Rv * (estado === 'inicio' ? 1.1 : .75), pos.z - cos(rumbo) * Rv * 1.6), 1 - exp(-dt * 12));
  camara.position.copy(camPos);
  camara.lookAt(camMira);
  camara.near = max(.04, Rv * .12);
  camara.updateProjectionMatrix();
  cielo.position.copy(camPos);
  cielo.material.uniforms.t.value = tiempo;
  const a = Rv * 9 + 5;
  sol.position.set(pos.x - a * .8, a * 1.5, pos.z - a * .7);
  sol.target.position.set(pos.x - sin(rumbo) * a * .4, 0, pos.z - cos(rumbo) * a * .4);
  if (sol.shadow.camera.right !== a) { Object.assign(sol.shadow.camera, { left: -a, right: a, top: a, bottom: -a, near: .1, far: a * 5 }); sol.shadow.camera.updateProjectionMatrix(); sol.shadow.normalBias = a * .002; }
  camara.updateMatrixWorld();
  filtrar();
  if (tiempo - podaT > 1 || tiempo < podaT) { podaT = tiempo; enterrar(); }
  TIPOS.forEach((t, i) => { // lo que ya es diminuto junto a la bola no se dibuja
    pegados[i].visible = pegados[i].count > 0 && t.s > Rv * .05;
  });
  const mTxt = medida(R), s = max(0, Math.ceil(reloj)), tTxt = `${floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  if (mTxt !== metrosVistos) $('metros').textContent = metrosVistos = mTxt;
  if (tTxt !== relojVisto) { $('tiempo').textContent = relojVisto = tTxt; $('tiempo').classList.toggle('poco', s <= 20); }
  renderer.render(escena, camara);
}

// ---------- Controles ----------
function empezar() {
  M.despertar();
  M.tocar(true);
  reiniciar();
  poner('jugando');
  mostrar($('grito'), '¡Dale, causa!');
  document.activeElement?.blur();
}
function pausar() { if (estado === 'jugando') { poner('pausa'); M.tocar(false); teclas.clear(); soltar(); } }
function seguir() { if (estado === 'pausa') { poner('jugando'); M.tocar(true); document.activeElement?.blur(); } }
$('jugar').onclick = $('otra').onclick = empezar;
$('pausa').onclick = pausar;
$('seguir').onclick = seguir;
$('sonido').onclick = e => {
  const si = e.currentTarget.getAttribute('aria-pressed') !== 'true';
  e.currentTarget.setAttribute('aria-pressed', si);
  M.silenciar(!si);
  e.currentTarget.blur();
};
addEventListener('blur', pausar);
document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });

let dedo = null;
function soltar() { dedo = null; palanca.x = palanca.y = 0; $('palanca').hidden = true; }
lienzo.addEventListener('pointerdown', e => {
  if (estado !== 'jugando') return;
  dedo = { id: e.pointerId, x: e.clientX, y: e.clientY };
  if (e.pointerType === 'mouse') { dedo.x = innerWidth / 2; dedo.y = innerHeight * .62; dirigir(e); return; } // con mouse se apunta desde la bola
  $('palanca').hidden = false;
  $('palanca').style.left = e.clientX + 'px';
  $('palanca').style.top = e.clientY + 'px';
  $('palanca').firstElementChild.style.transform = '';
});
function dirigir(e) {
  if (dedo?.id !== e.pointerId) return;
  const max1 = e.pointerType === 'mouse' ? min(innerWidth, innerHeight) * .32 : 56;
  let x = (e.clientX - dedo.x) / max1, y = (e.clientY - dedo.y) / max1;
  const l = hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  palanca.x = abs(x) < .12 ? 0 : x;
  palanca.y = -y;
  $('palanca').firstElementChild.style.transform = `translate(${x * 56}px, ${y * 56}px)`;
}
addEventListener('pointermove', dirigir);
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (dedo?.id === e.pointerId) soltar(); });
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') return estado === 'pausa' ? seguir() : pausar();
  if (e.code.startsWith('Arrow')) e.preventDefault();
  teclas.add(e.code);
});
addEventListener('keyup', e => teclas.delete(e.code));

let nitidez = 1.5, media = 16;
function encuadrar() {
  renderer.setPixelRatio(min(devicePixelRatio, nitidez));
  renderer.setSize(innerWidth, innerHeight, false);
  camara.aspect = innerWidth / innerHeight;
  camara.fov = camara.aspect < .8 ? 70 : 58;
}
addEventListener('resize', encuadrar);

// ---------- Inicio ----------
const juego = { auto: false };
if (import.meta.env.DEV) window.juego = Object.assign(juego, {
  empezar, pos, paso, dibujar, renderer, sol, escena, cielo, crecer: r => { R = r; },
  simular(seg) { for (let i = 0; i < seg * 30 && estado === 'jugando'; i++) paso(1 / 30); return this.ver(); },
  ver: () => ({ estado, R: +R.toFixed(2), reloj: round(reloj), nivel, comidos: comidos.reduce((a, b) => a + b, 0), rumbo, x: round(pos.x), z: round(pos.z), info: { ...renderer.info.render } }),
});
encuadrar();
reiniciar();
let antes = performance.now();
renderer.setAnimationLoop(ahora => {
  const dt = min(.05, max(.001, (ahora - antes) / 1000));
  antes = ahora;
  media = mezcla(media, dt * 1000, .02);
  if (media > 21 && nitidez > 1) { nitidez = max(1, nitidez - .25); media = 16; encuadrar(); } // si va lento, baja la resolución
  if (estado !== 'pausa') paso(dt);
  M.seguir();
  dibujar(dt);
});
