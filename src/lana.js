import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Ovillo de lana: madejas enrolladas en distintas direcciones, una encima de otra.
// Cada madeja es una franja alrededor de la bola; dentro van las hebras, con su torsión y su pelusa.
const TINTES = ['#ff2e88', '#ffd400', '#12b8e8', '#ff7a1a', '#7a2fe0', '#18b85a', '#e8213c', '#fff0d8'];
const MADEJAS = [ // eje, corrimiento, ancho, color principal, color de las rayitas
  [[.2, 1, .1], .02, .25, 0, 1], [[1, .25, -.3], .1, .23, 2, 7], [[-.45, .3, 1], -.12, .24, 1, 4],
  [[.8, -.6, .7], .3, .22, 5, 1], [[-.7, .8, .5], -.34, .24, 3, 0], [[.5, .7, -.9], .36, .22, 4, 2],
  [[1, .9, .3], -.45, .25, 6, 7], [[-.2, -.5, .9], .5, .26, 0, 3], [[.9, -.2, .5], -.5, .26, 2, 1],
  [[.3, 1, -.4], .62, .3, 1, 6], [[.3, 1, -.4], -.62, .3, 4, 0],
];
const eje = a => new THREE.Vector3(...a).normalize();
const vec = v => `vec3(${v.toArray().map(n => n.toFixed(4)).join(',')})`;
const lineal = c => { const k = new THREE.Color(c); return `vec3(${[k.r, k.g, k.b].map(n => n.toFixed(4)).join(',')})`; };

const GLSL = `
varying vec3 vO;
uniform mat3 normalMatrix;
vec3 hEje; float hPerfil;
float azarL(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float ruidoL(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(azarL(i), azarL(i + vec2(1., 0.)), f.x), mix(azarL(i + vec2(0., 1.)), azarL(i + vec2(1., 1.)), f.x), f.y); }
vec3 lana(vec3 p){
  vec4 M[${MADEJAS.length}]; vec4 K[${MADEJAS.length}]; vec3 T[${TINTES.length}];
  ${TINTES.map((c, i) => `T[${i}] = ${lineal(c)};`).join(' ')}
  ${MADEJAS.map(([a, d, w, c, r], i) => `M[${i}] = vec4(${vec(eje(a)).slice(5, -1)}, ${d.toFixed(3)}); K[${i}] = vec4(${w.toFixed(3)}, ${c}., ${r}., 0.);`).join('\n  ')}
  vec4 m = vec4(.6, -.5, .62, 0.); vec3 k = vec3(1., 6., 7.); // fondo
  float hueco = 1., id = 20.;
  for (int i = 0; i < ${MADEJAS.length}; i++) {
    float e = abs(dot(p, M[i].xyz) - M[i].w) - K[i].x;
    if (e < 0.) { m = M[i]; k = K[i].xyz; id = float(i); hueco *= smoothstep(0., .03, -e) * .35 + .65; break; }
    hueco *= smoothstep(-.01, .09, e) * .6 + .4; // sombra que deja la madeja de encima
  }
  vec3 a = normalize(m.xyz), u = normalize(cross(a, vec3(.31, .9, .22))), v = cross(a, u);
  float s = (dot(p, a) - m.w) * 21., fi = atan(dot(p, v), dot(p, u));
  s += .22 * sin(fi * 5. + id) + .1 * sin(fi * 13. + id * 2.); // las hebras no van perfectas
  float n = floor(s), x = fract(s) * 2. - 1.;
  float lejos = smoothstep(.35, 1.1, fwidth(s));               // de lejos se funden: sin parpadeo
  float torsion = sin(fi * 96. + x * 2.1 + n * 1.7);
  float redondo = sqrt(max(0., 1. - x * x));
  float raya = step(mod(n + 40., 7.), 1.5);
  vec3 c = mix(T[int(k.y)], T[int(k.z)], raya);
  float pelusa = ruidoL(vec2(fi * 60., s * 7.)) * .6 + ruidoL(vec2(fi * 170., s * 16.)) * .4;
  float tono = mix(.36 + .64 * redondo, .85, lejos) * mix(.84 + .16 * torsion, .9, lejos) * (.8 + .4 * pelusa);
  tono *= .88 + .24 * azarL(vec2(n, id));
  hEje = a; hPerfil = x * (1. - lejos) + torsion * .22 * (1. - lejos);
  return c * tono * hueco * 1.12;
}`;

export function crearOvillo() {
  const mat = new THREE.MeshLambertMaterial();
  mat.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL)
      .replace('#include <color_fragment>', 'vec3 pO = normalize(vO); diffuseColor.rgb = lana(pO);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + normalize(normalMatrix * (hEje - pO * dot(hEje, pO) + 1e-4)) * hPerfil * .75);`);
  };
  const bola = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat);

  // Vueltas sueltas en relieve: rompen la silueta perfecta
  const vueltas = [], color = new THREE.Color();
  for (let i = 0; i < 11; i++) {
    const [a, d, , c, r] = MADEJAS[i % MADEJAS.length], n = eje(a), y = d + (((i * 7) % 5) - 2) * .075, radio = Math.sqrt(Math.max(.05, 1 - y * y));
    const puntos = Array.from({ length: 56 }, (_, k) => {
      const t = k / 56 * Math.PI * 2, y2 = y + .035 * Math.sin(t * 3 + i);
      return new THREE.Vector3(Math.cos(t) * radio, y2, Math.sin(t) * radio).normalize().multiplyScalar(1.006 + .016 * Math.sin(t * 2 + i * 1.7)).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n));
    });
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos, true), 84, .034, 5, true).toNonIndexed(), col = new Float32Array(g.attributes.position.count * 3);
    color.set(TINTES[i % 3 ? c : r]);
    for (let k = 0; k < col.length; k += 3) { // torsión pintada a lo largo de la hebra
      const f = .74 + .26 * Math.sin(g.attributes.uv.getX(k / 3) * 500 + g.attributes.uv.getY(k / 3) * 6.28);
      col.set([color.r * f, color.g * f, color.b * f], k);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    vueltas.push(g);
  }
  // Pelusa: pelitos curvos que asoman por el borde
  const pelo = [], pc = [], p = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i < 1500; i++) {
    p.randomDirection();
    t.randomDirection().multiplyScalar(.05).addScaledVector(p, .012 + Math.random() * .035);
    color.set(TINTES[i % TINTES.length]).lerp(new THREE.Color('#fff'), .35);
    const b = p.clone().multiplyScalar(1.005), m = b.clone().addScaledVector(t, .6).addScaledVector(p, .012), f = b.clone().add(t);
    pelo.push(...b.toArray(), ...m.toArray(), ...m.toArray(), ...f.toArray());
    for (let k = 0; k < 4; k++) pc.push(color.r, color.g, color.b);
  }
  const pg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pelo, 3)).setAttribute('color', new THREE.Float32BufferAttribute(pc, 3));
  bola.add(
    new THREE.Mesh(mergeGeometries(vueltas), new THREE.MeshLambertMaterial({ vertexColors: true })),
    new THREE.LineSegments(pg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .4 })));
  bola.castShadow = true;
  return bola;
}
