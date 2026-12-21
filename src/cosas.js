import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { PI } = Math;

// Letreros pintados: una sola lámina con todos (2 columnas x 8 filas); la primera celda de abajo es blanca
const LETREROS = [
  ['BODEGA', '#ffe600', '#e8213c'], ['POLLERÍA', '#e8213c', '#ffe600'], ['CHIFA', '#c4142f', '#ffd400'], ['CEVICHERÍA', '#1277d6', '#ffffff'],
  ['PELUQUERÍA', '#ff2e88', '#ffffff'], ['¡GRAN TONO!', '#12061f', '#38ff8e'], ['SÁBADO CHICHA', '#12061f', '#ff4fa3'], ['¡SUBE, SUBE!', '#ffe600', '#1b1030'],
  ['TODO AVENIDA', '#1b1030', '#ffe600'], ['ANTICUCHOS', '#ff7a1a', '#ffffff'], ['HELADOS', '#ffe600', '#1277d6'], ['MERCADO', '#18b85a', '#ffffff'],
  ['EMOLIENTE', '#ffffff', '#0f8f3f'], ['HAY PAN', '#ffffff', '#e8213c'],
];
const lamina = document.createElement('canvas');
lamina.width = lamina.height = 1024;
export const letreros = new THREE.CanvasTexture(lamina);
letreros.colorSpace = THREE.SRGBColorSpace;
letreros.anisotropy = 4;
function pintar() {
  const c = lamina.getContext('2d');
  c.fillStyle = '#fff';
  c.fillRect(0, 0, 1024, 1024);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  LETREROS.forEach(([t, fondo, tinta], i) => {
    const x = i % 2 * 512, y = (i >> 1) * 128;
    c.fillStyle = fondo; c.fillRect(x, y, 512, 128);
    c.strokeStyle = tinta; c.lineWidth = 8; c.strokeRect(x + 10, y + 10, 492, 108);
    c.fillStyle = tinta; c.font = '72px "Bowlby One", Impact, sans-serif'; c.fillText(t, x + 256, y + 70, 450);
  });
  letreros.needsUpdate = true;
}
pintar();
document.fonts.load('72px "Bowlby One"', 'BODEGAÍ').then(pintar, () => {});
function L(texto, w, h, x, y, z, ry = 0) {
  const i = LETREROS.findIndex(l => l[0] === texto), g = new THREE.PlaneGeometry(w, h).toNonIndexed(), u = g.attributes.uv;
  for (let k = 0; k < u.count; k++) u.setXY(k, (i % 2 + u.getX(k)) / 2, 1 - ((i >> 1) + 1 - u.getY(k)) / 8);
  g.userData.letrero = true;
  return pieza(g, '#ffffff', x, y, z, 0, ry);
}
function pieza(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.userData.letrero) for (let i = 0, u = g.attributes.uv; i < u.count; i++) u.setXY(i, .25, 1 / 16); // celda blanca
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
  const c = new THREE.Color(color), a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const B = (c, w, h, d, ...p) => pieza(new THREE.BoxGeometry(w, h, d), c, ...p);
const C = (c, a, b, h, n, ...p) => pieza(new THREE.CylinderGeometry(a, b, h, n), c, ...p);
const S = (c, r, x, y, z, sx = 1, sy = 1, sz = 1, d = 1) => pieza(new THREE.IcosahedronGeometry(r, d).scale(sx, sy, sz), c, x, y, z);
const rueda = (r, x, z, g = r * .6) => C('#1b1030', r, r, g, 8, x, r, z, 0, 0, PI / 2);

const ROSA = '#ff2e88', AMA = '#ffe600', VER = '#2bd66f', CEL = '#21d0ff', NAR = '#ff8a1f', BLA = '#fff6e0', NEG = '#1b1030', PIEL = '#b8734a', ROJO = '#ff3b30', MOR = '#8b3dff';

const persona = (falda, chompa, sombrero) => [
  C(falda, .2, .42, .62, 9, 0, .42), C('#5c2d1a', .07, .07, .14, 5, -.1, .06), C('#5c2d1a', .07, .07, .14, 5, .1, .06),
  C(chompa, .17, .24, .45, 8, 0, .93), C(chompa, .06, .06, .42, 5, -.27, .92, 0, 0, 0, -.4), C(chompa, .06, .06, .42, 5, .27, .92, 0, 0, 0, .4),
  S(PIEL, .17, 0, 1.3, 0), C(sombrero, .29, .29, .04, 10, 0, 1.41), C(sombrero, .13, .17, .2, 10, 0, 1.52),
  C(NEG, .03, .02, .45, 4, -.1, 1.08, -.17), C(NEG, .03, .02, .45, 4, .1, 1.08, -.17)];
const bandera = (x, y, z, k = 1) => [C('#e8e0f0', .05 * k, .05 * k, 2.6 * k, 5, x, y + 1.3 * k, z), ...[ROJO, '#ffffff', ROJO].map((c, i) => B(c, .5 * k, 1 * k, .04, x + (.3 + i * .5) * k, y + 2.05 * k, z))];
const torito = (x, y, z, k = 1, c = ROJO) => [S(c, .22 * k, x, y + .34 * k, z, .85, .85, 1.35), S(c, .13 * k, x, y + .52 * k, z + .3 * k, 1, 1, 1.1), ...[-1, 1].flatMap(l => [C(BLA, .008 * k, .03 * k, .17 * k, 4, x + l * .11 * k, y + .67 * k, z + .3 * k, 0, 0, -l * .5), ...[-.17, .17].map(q => C(c, .055 * k, .065 * k, .24 * k, 5, x + l * .11 * k, y + .12 * k, z + q * k))]), C(AMA, .2 * k, .2 * k, .05 * k, 8, x, y + .36 * k, z, PI / 2), S(AMA, .05 * k, x, y + .56 * k, z, 1, 1, 1, 0)];
const cartel = (t, y) => [B(NEG, 6.3, 1.6, .2, 0, y, 4.15), L(t, 6.1, 1.42, 0, y, 4.27)];
const casa = (muro, puerta, n) => [
  B(muro, 8, 3.2 * n, 8, 0, 1.6 * n), B('#6b4a8a', 8.3, .25, 8.3, 0, 3.2 * n),
  ...Array.from({ length: n - 1 }, (_, i) => B('#6b4a8a', 8.2, .18, 8.2, 0, 3.2 * (i + 1))),
  B(puerta, 1.4, 2.3, .15, -2, 1.15, 4.02), B(NEG, 2.6, 1.5, .15, 1.6, 1.7, 4.02),
  ...Array.from({ length: n - 1 }, (_, i) => [B(AMA, 1.7, 1.4, .15, -2, 3.2 * (i + 1) + 1.6, 4.02), B(AMA, 1.7, 1.4, .15, 2, 3.2 * (i + 1) + 1.6, 4.02), B(AMA, .15, 1.4, 1.7, 4.02, 3.2 * (i + 1) + 1.6, 0), B(AMA, .15, 1.4, 1.7, -4.02, 3.2 * (i + 1) + 1.6, 0)]).flat(),
  // fierros de "algún día el otro piso"
  ...[[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]].map(([x, z]) => B('#ff9a5c', .16, 1.5, .16, x, 3.2 * n + .8, z)),
  C(CEL, .8, .8, 1.3, 9, 1.8, 3.2 * n + .8, -1.5)];

// s = "tamaño" (radio efectivo), r = radio de choque, h = altura, uno/varios = nombres
export const TIPOS = [
  { id: 'chapa', s: .065, r: .07, h: .05, uno: 'Chapita', varios: 'chapitas', g: [C(AMA, .06, .075, .04, 9, 0, .02), C(ROJO, .04, .04, .01, 8, 0, .045)] },
  { id: 'limon', s: .085, r: .08, h: .15, uno: 'Limón', varios: 'limones', g: [S('#a6f02c', .075, 0, .075, 0, 1.2, 1, 1)] },
  { id: 'aji', s: .1, r: .1, h: .1, uno: 'Ají', varios: 'ajíes', g: [C(NAR, .05, .012, .22, 6, 0, .05, 0, 0, 0, PI / 2), C(VER, .012, .035, .06, 5, -.13, .05, 0, 0, 0, PI / 2)] },
  { id: 'papa', s: .11, r: .11, h: .18, uno: 'Papa', varios: 'papas', g: [S('#c98a4b', .1, 0, .09, 0, 1.3, .9, 1)] },
  { id: 'gaseosa', s: .17, r: .1, h: .5, uno: 'Gaseosa amarilla', varios: 'gaseosas', g: [C('#ffd500', .09, .09, .28, 8, 0, .14), C(CEL, .093, .093, .1, 8, 0, .16), C('#ffd500', .03, .09, .12, 8, 0, .34), C(ROJO, .035, .035, .05, 6, 0, .42)] },
  { id: 'pollo', s: .22, r: .2, h: .26, uno: 'Pollo a la brasa', varios: 'pollos a la brasa', g: [C(BLA, .27, .22, .03, 10, 0, .015), S('#b5561c', .16, 0, .15, 0, 1.25, .85, 1), C('#c96a26', .06, .035, .2, 6, .17, .14, .08, 0, 0, -1.1), C('#c96a26', .06, .035, .2, 6, .17, .14, -.08, 0, 0, -1.1)] },
  { id: 'cuy', s: .22, r: .2, h: .28, uno: 'Cuy', varios: 'cuyes', anda: 1.6, g: [S('#ff9d4d', .15, 0, .14, -.04, 1, .9, 1.5), S(BLA, .11, 0, .16, .17), S(NEG, .02, .07, .2, .25, 1, 1, 1, 0), S(NEG, .02, -.07, .2, .25, 1, 1, 1, 0), S('#ff7aa8', .025, 0, .15, .28, 1, 1, 1, 0), S('#ff9d4d', .045, .08, .27, .13, 1, 1, .5, 0), S('#ff9d4d', .045, -.08, .27, .13, 1, 1, .5, 0)] },
  { id: 'pelota', s: .25, r: .22, h: .44, uno: 'Pelota', varios: 'pelotas', g: [S('#ffffff', .22, 0, .22, 0), ...[[0, .43, 0], [.2, .26, .08], [-.2, .2, .06], [.03, .25, -.21], [0, .2, .21]].map(p => S(NEG, .065, ...p, 1, 1, 1, 0))] },
  { id: 'gallina', s: .33, r: .24, h: .6, uno: 'Gallina', varios: 'gallinas', anda: 1.8, g: [S(BLA, .2, 0, .3, 0, 1, .95, 1.3), S(BLA, .1, 0, .52, .2), C(NAR, .001, .04, .1, 4, 0, .51, .33, PI / 2), S(ROJO, .06, 0, .63, .18, .5, 1, 1, 0), S(BLA, .13, 0, .42, -.26, .4, 1.1, .8), C(NAR, .015, .015, .16, 4, .07, .08), C(NAR, .015, .015, .16, 4, -.07, .08)] },
  { id: 'cono', s: .38, r: .27, h: .75, uno: 'Cono', varios: 'conos', g: [B(NEG, .52, .06, .52, 0, .03), C('#ff6a00', .04, .2, .7, 9, 0, .4), C('#ffffff', .1, .145, .16, 9, 0, .42)] },
  { id: 'torito', s: .4, r: .3, h: .75, uno: 'Torito de Pucará', varios: 'toritos de Pucará', g: torito(0, 0, 0) },
  { id: 'jaba', s: .48, r: .42, h: .55, uno: 'Jaba de fruta', varios: 'jabas de fruta', g: [B('#3f7dff', .8, .36, .6, 0, .2), ...[[-.24, .13], [0, .15], [.24, .12], [-.24, -.14], [0, -.12], [.24, -.15]].map(([x, z], i) => S([NAR, ROSA, AMA][i % 3], .13, x, .42, z, 1, 1, 1, 0))] },
  { id: 'gas', s: .52, r: .32, h: .95, uno: 'Balón de gas', varios: 'balones de gas', g: [C(ROJO, .28, .28, .6, 10, 0, .38), C(ROJO, .14, .28, .14, 10, 0, .75), C('#ffffff', .285, .285, .12, 10, 0, .42), C(NEG, .05, .05, .14, 6, 0, .87)] },
  { id: 'silla', s: .55, r: .4, h: .95, uno: 'Silla de plástico', varios: 'sillas', g: [B(ROSA, .6, .07, .6, 0, .48), B(ROSA, .6, .5, .07, 0, .75, -.28), ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => B(ROSA, .07, .48, .07, x * .25, .24, z * .25))] },
  { id: 'perro', s: .55, r: .42, h: .85, uno: 'Perro calato', varios: 'perros calatos', anda: 2.6, g: [S('#5a4a66', .2, 0, .5, 0, .85, .9, 1.7), S('#5a4a66', .14, 0, .74, .38, .9, 1, 1.2), C('#5a4a66', .035, .07, .2, 5, 0, .72, .56, PI / 2), S('#ffb347', .08, 0, .88, .36, 1, .8, 1, 0), C('#5a4a66', .02, .05, .16, 4, .08, .88, .32), C('#5a4a66', .02, .05, .16, 4, -.08, .88, .32), C('#5a4a66', .015, .03, .36, 4, 0, .68, -.42, -.8), ...[[.1, .22], [-.1, .22], [.1, -.22], [-.1, -.22]].map(([x, z]) => C('#5a4a66', .04, .03, .42, 5, x, .21, z))] },
  { id: 'senora', s: .85, r: .42, h: 1.6, uno: 'Señora', varios: 'señoras', anda: 2.4, g: persona(ROSA, VER, '#7a4a21') },
  { id: 'causa', s: .85, r: .42, h: 1.6, uno: 'Causa', varios: 'causas', anda: 2.8, g: persona('#3f5dff', AMA, ROJO) },
  { id: 'banca', s: .95, r: .8, h: 1, uno: 'Banca de la plaza', varios: 'bancas', g: [...[-.18, 0, .18].map(z => B('#b8692e', 1.7, .06, .14, 0, .48, z)), ...[.7, .9].map(y => B('#b8692e', 1.7, .14, .06, 0, y, -.3)), ...[-.7, .7].map(x => B('#0f5c46', .1, .95, .6, x, .47, -.05))] },
  { id: 'llama', s: 1.05, r: .75, h: 2.1, uno: 'Llama', varios: 'llamas', anda: 3, g: [S(BLA, .42, 0, 1.1, 0, .9, .9, 1.5), C(BLA, .15, .21, .95, 7, 0, 1.6, .5, .15), S(BLA, .19, 0, 2.08, .66, .9, .85, 1.4), C(BLA, .02, .055, .24, 4, .1, 2.3, .56), C(BLA, .02, .055, .24, 4, -.1, 2.3, .56), S(NEG, .03, .14, 2.12, .76, 1, 1, 1, 0), S(NEG, .03, -.14, 2.12, .76, 1, 1, 1, 0), B(ROSA, .8, .1, .72, 0, 1.45), B(CEL, .82, .34, .16, 0, 1.3, .15), B(AMA, .82, .34, .16, 0, 1.3, -.15), ...[[.2, .38], [-.2, .38], [.2, -.38], [-.2, -.38]].map(([x, z]) => C(BLA, .09, .07, .8, 5, x, .4, z))] },
  { id: 'carretilla', s: 1.25, r: 1, h: 2.3, uno: 'Carretilla de emoliente', varios: 'carretillas', g: [B(VER, 1.7, .8, .9, 0, .85), B(AMA, 1.72, .2, .92, 0, 1.05), rueda(.32, -.6, .5, .1), rueda(.32, .6, .5, .1), rueda(.32, -.6, -.5, .1), rueda(.32, .6, -.5, .1), ...[-.7, .7].map(x => C('#ffffff', .03, .03, 1, 4, x, 1.7, 0)), C(ROSA, .15, 1.2, .4, 8, 0, 2.2), ...[-.5, -.17, .17, .5].map((x, i) => C([NAR, '#ffffff', CEL, ROJO][i], .1, .1, .35, 6, x, 1.42, .1)), L('EMOLIENTE', 1.65, .42, 0, .75, .47), L('ANTICUCHOS', 1.65, .42, 0, .75, -.47, PI)] },
  { id: 'heladero', s: 1.3, r: .95, h: 2.3, uno: 'Heladero', varios: 'heladeros', anda: 1.8, g: [B(AMA, 1.1, .75, 1.1, 0, .85, .55), L('HELADOS', 1.1, .5, 0, .9, 1.11), L('HELADOS', 1.05, .5, .56, .9, .55, PI / 2), L('HELADOS', 1.05, .5, -.56, .9, .55, -PI / 2), rueda(.32, -.6, .55, .08), rueda(.32, .6, .55, .08), rueda(.32, 0, -.75, .08), B(CEL, .08, .08, 1.3, 0, .55, -.25), C('#3f5dff', .16, .22, .5, 7, 0, .95, -.6), C(AMA, .17, .22, .5, 8, 0, 1.4, -.55), S(PIEL, .17, 0, 1.8, -.52), C('#ffffff', .19, .19, .12, 8, 0, 1.95, -.5), C(AMA, .05, .05, .6, 5, .2, 1.4, -.25, 1.2), C(AMA, .05, .05, .6, 5, -.2, 1.4, -.25, 1.2)] },
  { id: 'farol', s: 1.35, r: .25, h: 3.4, uno: 'Farol', varios: 'faroles', g: [C('#0f5c46', .2, .28, .4, 7, 0, .2), C('#0f5c46', .06, .09, 2.6, 6, 0, 1.6), B('#0f5c46', 1.1, .07, .07, 0, 2.75), S('#fff3a0', .2, -.5, 3, 0), S('#fff3a0', .2, .5, 3, 0), S('#fff3a0', .24, 0, 3.15, 0)] },
  { id: 'mototaxi', s: 1.6, r: 1.25, h: 2, uno: 'Mototaxi', varios: 'mototaxis', carro: 7, g: [B(ROJO, 1.5, .7, 1.5, 0, .75, -.4), B(AMA, 1.6, .12, 1.9, 0, 1.95, -.3), ...[[-.7, .5], [.7, .5], [-.7, -1.1], [.7, -1.1]].map(([x, z]) => B(NEG, .07, .95, .07, x, 1.5, z)), B(CEL, 1.52, .22, 1.52, 0, .7, -.4), C(ROJO, .12, .25, .8, 6, 0, .7, .85, -.5), B(NEG, .8, .07, .07, 0, 1.2, .9), S(AMA, .13, 0, 1, 1.12, 1, 1, 1, 0), rueda(.32, 0, 1.15, .16), rueda(.32, -.72, -.6, .16), rueda(.32, .72, -.6, .16)] },
  { id: 'puesto', s: 1.75, r: 1.5, h: 2.7, uno: 'Puesto del mercado', varios: 'puestos del mercado', g: [B('#a8602c', 2.6, .75, 1.2, 0, .4), ...[-1.25, 1.25].flatMap(x => [-.6, .8].map(z => C('#e8e0f0', .04, .04, 2.4, 4, x, 1.2, z))), B('#1277d6', 3, .06, 2.1, 0, 2.45, .1, .12), L('MERCADO', 2.6, .5, 0, .45, .62), ...[ROSA, AMA, VER, NAR, ROJO].map((c, i) => C(c, .02, .27, .42, 7, -1 + i * .5, .98, .25)), ...[AMA, VER, ROJO, MOR, NAR].map((c, i) => S(c, .19, -1 + i * .5, .86, -.25, 1, .8, 1, 0))] },
  { id: 'arbol', s: 2, r: .7, h: 4.4, uno: 'Árbol', varios: 'árboles', g: [C('#7a3f2a', .18, .28, 2, 6, 0, 1), S('#18c964', 1.15, 0, 2.9, 0), S('#4ff07a', .8, .7, 3.5, .3), S('#0fa657', .75, -.7, 3.2, -.3)] },
  { id: 'auto', s: 2.1, r: 1.6, h: 1.6, uno: 'Tico', varios: 'ticos', carro: 11, g: [B(AMA, 1.7, .7, 3.4, 0, .7), B(NEG, 1.45, .55, 1.8, 0, 1.3, -.2), B(AMA, 1.5, .1, 1.7, 0, 1.62, -.2), B('#ffffff', .8, .22, .3, 0, 1.78, -.1), rueda(.36, -.8, 1.05), rueda(.36, .8, 1.05), rueda(.36, -.8, -1.05), rueda(.36, .8, -1.05), S('#ffffff', .15, .55, .75, 1.7, 1, 1, .5, 0), S('#ffffff', .15, -.55, .75, 1.7, 1, 1, .5, 0)] },
  { id: 'kiosko', s: 2.3, r: 1.7, h: 3, uno: 'Quiosco', varios: 'quioscos', g: [B(CEL, 2.6, 2.4, 2, 0, 1.2), B(NEG, 2, 1, .1, 0, 1.55, 1), B(ROSA, 3, .15, 1.2, 0, 2.3, 1.4, .3), B(AMA, 2.8, .5, 2.2, 0, 2.65), ...[-.75, -.25, .25, .75].map((x, i) => B([ROSA, AMA, VER, NAR][i], .4, .55, .06, x, .7, 1.03))] },
  { id: 'poste', s: 2.4, r: .25, h: 7.8, uno: 'Poste con cables', varios: 'postes', g: [C('#b9a9c9', .12, .2, 7.8, 7, 0, 3.9), B('#6d4a35', 2.2, .14, .14, 0, 7.2), B('#6d4a35', 1.5, .12, .12, 0, 6.6), ...[-1, -.5, .5, 1].map(x => C('#ffffff', .05, .07, .16, 5, x, 7.35)), pieza(new THREE.TorusGeometry(.34, .05, 4, 10), NEG, .15, 6.1, .2), pieza(new THREE.TorusGeometry(.26, .05, 4, 10), NEG, .05, 6, .26, .3, .4), B('#8d8399', .45, .7, .35, -.3, 5.2, .1), B('#e8e0f0', .1, .1, 1.3, 0, 7.6, .6), B('#fff3a0', .26, .1, .5, 0, 7.55, 1.2), L('HAY PAN', .9, .3, 0, 2.2, .24)] },
  { id: 'combi', s: 2.6, r: 2, h: 2.5, uno: 'Combi', varios: 'combis', carro: 13, g: [B('#ffffff', 2, 1.9, 4.6, 0, 1.4), B(VER, 2.04, .35, 4.64, 0, 1.1), B(ROSA, 2.04, .18, 4.64, 0, .8), B(NEG, 2.06, .6, 3.3, 0, 1.85, -.3), B(NEG, 1.7, .7, .1, 0, 1.8, 2.3), B(ROJO, 1.5, .3, .5, 0, 2.5, 1.6), rueda(.42, -.9, 1.45), rueda(.42, .9, 1.45), rueda(.42, -.9, -1.45), rueda(.42, .9, -1.45), L('¡SUBE, SUBE!', 1.9, .42, 0, .95, 2.36), L('TODO AVENIDA', 3.4, .5, 1.05, 1.1, 0, PI / 2), L('TODO AVENIDA', 3.4, .5, -1.05, 1.1, 0, -PI / 2)] },
  { id: 'muro', s: 2.7, r: 1.9, h: 2.9, uno: 'Muro de concierto chicha', varios: 'muros chicha', g: [B('#ffffff', 5, 2.8, .3, 0, 1.4), B('#d9623a', 5.1, .2, .4, 0, 2.85), ...[1, -1].flatMap(l => [L('¡GRAN TONO!', 4.8, 1.25, 0, 2.05, l * .17, l > 0 ? 0 : PI), L('SÁBADO CHICHA', 4.8, 1.25, 0, .75, l * .17, l > 0 ? 0 : PI)])] },
  { id: 'pileta', s: 2.75, r: 2.2, h: 3.6, uno: 'La pileta', varios: 'piletas', g: [C('#e9b98f', 2.2, 2.3, .6, 12, 0, .3), C(CEL, 2, 2, .06, 12, 0, .6), C('#c98a5e', .3, .5, 1.6, 8, 0, 1.2), C('#e9b98f', 1.2, .3, .35, 10, 0, 2), C(CEL, 1.05, 1.05, .05, 10, 0, 2.18), C('#c98a5e', .15, .25, .8, 7, 0, 2.5), C('#e9b98f', .55, .15, .25, 8, 0, 2.95), S(CEL, .24, 0, 3.25, 0, 1, 1.5, 1), ...Array.from({ length: 8 }, (_, i) => { const a = i / 8 * PI * 2; return C('#9ff0ff', .04, .07, 1.3, 4, Math.cos(a) * 1.35, 1.4, Math.sin(a) * 1.35, Math.sin(a) * .25, 0, -Math.cos(a) * .25); })] },
  { id: 'palmera', s: 2.8, r: .6, h: 7.5, uno: 'Palmera', varios: 'palmeras', g: [C('#b8692e', .2, .34, 6.5, 6, 0, 3.25), ...[0, 1, 2, 3, 4, 5, 6].map(i => { const a = i / 7 * PI * 2; return pieza(new THREE.ConeGeometry(.42, 2.8, 4).scale(1, 1, .3), i % 2 ? '#18c964' : '#4ff07a', Math.cos(a) * 1.25, 6.5, Math.sin(a) * 1.25, 0, -a, -PI / 2 - .35); }), S(NAR, .3, 0, 6.35, 0, 1, 1, 1, 0)] },
  { id: 'micro', s: 4, r: 3, h: 3.6, uno: 'Micro', varios: 'micros', carro: 10, g: [B(NAR, 2.7, 2.8, 9, 0, 1.95), B('#ffffff', 2.74, .4, 9.04, 0, 1.2), B(MOR, 2.74, .25, 9.04, 0, .85), B(NEG, 2.76, .9, 7.6, 0, 2.5, -.3), B(NEG, 2.3, 1.1, .1, 0, 2.4, 4.5), rueda(.55, -1.2, 3), rueda(.55, 1.2, 3), rueda(.55, -1.2, -2.8), rueda(.55, 1.2, -2.8), L('TODO AVENIDA', 2.4, .6, 0, 3.15, 4.57), L('TODO AVENIDA', 5, .75, 1.4, 1.5, 0, PI / 2), L('TODO AVENIDA', 5, .75, -1.4, 1.5, 0, -PI / 2)] },
  { id: 'casa1', s: 5, r: 4.6, h: 5.2, uno: 'Casa', varios: 'casas', g: [...casa('#ff5fa2', '#5c1fbf', 1), ...cartel('BODEGA', 3.3), ...bandera(-1.5, 3.3, 0, 1.2)] },
  { id: 'casa2', s: 5.6, r: 4.7, h: 8, uno: 'Casa de dos pisos', varios: 'casas de dos pisos', g: [...casa('#21c7e8', ROSA, 2), ...cartel('POLLERÍA', 3.3), ...torito(-1, 6.5, 2.8, 1.8), ...torito(.4, 6.5, 2.8, 1.8, AMA)] },
  { id: 'casa3', s: 5.9, r: 4.8, h: 11.3, uno: 'Casa de tres pisos', varios: 'casas de tres pisos', g: [...casa('#ffb020', '#0f8f5f', 3), ...cartel('CHIFA', 3.3), ...bandera(-1.5, 9.7, 0, 1.2)] },
  { id: 'ladrillo', s: 5.5, r: 4.7, h: 8, uno: 'Casa de ladrillo', varios: 'casas de ladrillo', g: [...casa('#d9623a', '#1277d6', 2), ...cartel('PELUQUERÍA', 3.3), ...[-3.9, 3.9].flatMap(x => [-3.9, 3.9].map(z => B('#d8cbe0', .5, 6.4, .5, x, 3.2, z))), ...Array.from({ length: 6 }, (_, i) => B('#b04a28', 8.06, .06, 8.06, 0, .5 + i * 1.05)), B('#d9623a', 5, 1, .3, -1.4, 6.9, -3.8), ...bandera(1, 6.5, 2)] },
  { id: 'casona', s: 5.7, r: 4.8, h: 7.6, uno: 'Casona con balcón', varios: 'casonas con balcón', g: [B('#ffc93c', 8, 7, 8, 0, 3.5), B('#ffffff', 8.4, .35, 8.4, 0, 7.1), B('#ffffff', 8.15, .25, 8.15, 0, 3.5), ...[-3.9, 3.9].map(x => B('#ffffff', .4, 7, .4, x, 3.5, 3.9)), B('#ffffff', 2.3, 3, .12, 0, 1.5, 4.02), B('#6b2f16', 1.8, 2.7, .16, 0, 1.35, 4.05), ...[-2.4, 2.4].flatMap(x => [B('#7a3a1c', 2.3, 2.5, 1.2, x, 5, 4.5), B('#4a1f0e', 2.5, .2, 1.4, x, 6.3, 4.5), B('#4a1f0e', 2.5, .25, 1.4, x, 3.75, 4.5), ...[-.75, 0, .75].map(d => B('#ffd98a', .5, 1, .06, x + d, 5.45, 5.11)), ...[-.75, 0, .75].map(d => B('#4a1f0e', .55, .8, .06, x + d, 4.4, 5.11)), B(NEG, 1.2, 1.7, .1, x, 1.7, 4.03)]), B('#ffffff', 3, 1, .5, 0, 7.6, 3.8), L('CEVICHERÍA', 2.8, .7, 0, 3.4, 4.2), ...bandera(0, 7.2, 1, 1.1)] },
  { id: 'huaca', s: 9.5, r: 11, h: 9, uno: 'Huaca', varios: 'huacas', g: [...[0, 1, 2, 3].map(i => B(i % 2 ? '#ffb56b' : '#f0893e', 20 - i * 4.4, 2.1, 20 - i * 4.4, 0, 1.05 + i * 2.1)), B('#c95a28', 3.4, 8.6, 9, 0, 3.4, 6, -.62), B('#5c1fbf', 2, 1.6, 2, 0, 9.1)] },
  { id: 'edificio', s: 10, r: 7.4, h: 27, uno: 'Edificio', varios: 'edificios', g: [B(MOR, 12, 26, 12, 0, 13), ...[0, 1, 2, 3, 4, 5].flatMap(i => [B(i % 2 ? CEL : AMA, 12.15, 1.5, 9.6, 0, 4 + i * 3.9), B(i % 2 ? CEL : AMA, 9.6, 1.5, 12.15, 0, 4 + i * 3.9)]), B(ROSA, 8, 3, .6, 0, 28, 3)] },
  { id: 'iglesia', s: 11, r: 9.5, h: 24, uno: 'Iglesia', varios: 'iglesias', g: [B(AMA, 11, 10, 17, 0, 5, -1), ...[-5, 5].flatMap(x => [B('#fff6e0', 4.2, 16, 4.2, x, 8, 8), B(AMA, 4.6, .8, 4.6, x, 16, 8), C('#fff6e0', 1.6, 1.8, 2.6, 8, x, 17.6, 8), C(ROSA, .1, 2, 2.6, 8, x, 20.2, 8), B(AMA, .25, 1.8, .25, x, 22, 8), B(AMA, 1, .25, .25, x, 22.2, 8)]), C('#5c1fbf', 1.7, 1.7, .3, 12, 0, 8, 7.6, PI / 2), B('#5c1fbf', 3, 5, .3, 0, 2.5, 7.6), S(ROSA, 4, 0, 10, -4, 1, 1, 1, 2)] },
  { id: 'rueda', s: 12, r: 6, h: 27, uno: 'Rueda Chicago', varios: 'ruedas Chicago', g: [pieza(new THREE.TorusGeometry(11, .35, 5, 28), ROSA, 0, 14, 1), pieza(new THREE.TorusGeometry(11, .35, 5, 28), CEL, 0, 14, -1), ...[0, 1, 2, 3, 4, 5].map(i => B('#ffffff', 22, .25, .25, 0, 14, 0, 0, 0, i * PI / 6)), ...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * PI * 2; return S([AMA, VER, NAR][i % 3], 1.2, Math.cos(a) * 11, 14 + Math.sin(a) * 11 - .6, 0); }), ...[-1, 1].flatMap(s => [B(AMA, .7, 15, .7, 3.4, 7, s * 2, 0, 0, .46), B(AMA, .7, 15, .7, -3.4, 7, s * 2, 0, 0, -.46)])] },
  { id: 'cerro', s: 19, r: 30, h: 34, uno: '¡El cerro!', varios: 'cerros', g: [C('#8a3d6b', 5, 34, 32, 9, 0, 16), C('#a8527d', 3, 22, 26, 7, 9, 13, 6), ...Array.from({ length: 70 }, (_, i) => { const a = i * 2.4, k = (i % 14) / 14, R = 33 - k * 21; return B([ROSA, CEL, AMA, VER, NAR, '#ffffff'][i % 6], 3, 2.6, 3, Math.cos(a) * R, 1.3 + k * 23, Math.sin(a) * R, 0, -a); }), B('#ffffff', 1, 9, 1, 0, 36), B('#ffffff', 5.5, 1, 1, 0, 37.5)] },
].map((t, i) => {
  const geo = mergeGeometries(t.g);
  geo.computeVertexNormals();
  return { ...t, i, geo, g: undefined };
});
export const T = Object.fromEntries(TIPOS.map(t => [t.id, t.i]));
