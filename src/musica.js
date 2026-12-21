// Cumbia chicha hecha con osciladores: güiro, bombo, congas, bajo, órgano a contratiempo y guitarra con eco.
let ctx, todo, musica, ruido, eco, activo = true, sonando = false, sig = 0, paso = 0;
const TEMPO = 60 / 104 / 4;
const hz = n => 440 * 2 ** ((n - 69) / 12);
const ACORDES = [[45, [57, 60, 64]], [43, [55, 59, 62]], [41, [57, 60, 65]], [40, [56, 59, 64]]]; // Am G F E
const _ = 0;
const MELODIA = [
  [[69, _, 72, _, 76, _, 74, 72, 74, _, _, _, 69, _, _, _], [67, _, 71, _, 74, _, 72, 71, 72, _, 71, _, 67, _, _, _], [65, _, 69, _, 72, _, 77, _, 76, _, 74, _, 72, _, _, _], [68, _, 71, _, 76, _, 74, 71, 68, _, 71, _, 64, _, _, _]],
  [[76, 76, _, 76, 74, _, 72, _, 74, _, 72, _, 69, _, _, _], [74, 74, _, 74, 72, _, 71, _, 72, _, 71, _, 67, _, _, _], [72, 72, _, 72, 69, _, 65, _, 69, _, 72, _, 77, _, 76, _], [76, _, 74, _, 71, _, 68, _, 64, _, 68, _, 71, _, 76, _]],
];

export function despertar() {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      todo = ctx.createDynamicsCompressor();
      todo.connect(ctx.destination);
      musica = ctx.createGain();
      musica.gain.value = activo ? .5 : 0;
      musica.connect(todo);
      eco = ctx.createDelay(1);
      eco.delayTime.value = TEMPO * 3;
      const r = ctx.createGain();
      r.gain.value = .33;
      eco.connect(r).connect(eco);
      eco.connect(musica);
      ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = ruido.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    ctx.resume();
  } catch { ctx = null; }
}
// El botón apaga solo la música: los efectos van directo a "todo"
export function silenciar(v) { activo = !v; if (ctx) musica.gain.value = activo ? .5 : 0; }
export function tocar(si) { sonando = si; if (ctx && si) { sig = ctx.currentTime + .06; } }

function osc(tipo, f, t, d, v, sal, f2) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + .006);
  g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g);
  for (const s of [].concat(sal)) g.connect(s);
  o.start(t);
  o.stop(t + d + .02);
}
function raspa(t, d, v, f) {
  const s = ctx.createBufferSource(), p = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = ruido;
  p.type = 'bandpass';
  p.frequency.value = f;
  p.Q.value = 1.4;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(.001, t + d);
  s.connect(p).connect(g).connect(musica);
  s.start(t, Math.random() * .5, d + .02);
}
export function seguir() { // se llama en cada cuadro; programa un poquito por adelantado
  if (!ctx || !sonando) return;
  if (sig < ctx.currentTime - .3) sig = ctx.currentTime + .05;
  while (sig < ctx.currentTime + .16) {
    const p = paso % 16, compas = floor(paso / 16), [raiz, acorde] = ACORDES[compas % 4], vuelta = floor(compas / 4), t = sig;
    if (p % 4 === 0) raspa(t, .17, .3, 4200);
    if (p % 4 === 2 || p % 4 === 3) raspa(t, .05, .22, 5600);
    if (p === 0 || p === 8) osc('sine', 130, t, .2, .9, musica, 45);
    if (p === 6 || p === 7 || p === 14) osc('sine', p === 7 ? 260 : 330, t, .14, .35, musica, p === 7 ? 190 : 250);
    if (p === 0 || p === 8 || p === 12) osc('triangle', hz(raiz - (p ? -7 : 0)), t, p ? .24 : .4, .75, musica);
    if (p % 4 === 2) for (const n of acorde) osc('square', hz(n), t, .09, .055, musica);
    if (vuelta % 4 !== 0) {
      const n = MELODIA[vuelta % 2][compas % 4][p];
      if (n) { osc('sawtooth', hz(n), t, .24, .13, [musica, eco]); osc('square', hz(n) * 1.006, t, .2, .05, musica); }
    }
    paso++;
    sig += TEMPO;
  }
}
const floor = Math.floor;

export function pop(rel, racha) { // rel: tamaño del objeto respecto a la bola
  if (!ctx) return;
  const n = [0, 3, 5, 7, 10, 12, 15, 17][racha % 8] - Math.round(rel * 14);
  osc('triangle', hz(76 + n), ctx.currentTime, .13, .22, todo, hz(83 + n));
}
export function golpe(v) { if (ctx) osc('sine', 120, ctx.currentTime, .22, .5 * v, todo, 40); }
export function fanfarria() { if (ctx) [69, 72, 76, 81].forEach((n, i) => osc('square', hz(n), ctx.currentTime + i * .08, .22, .1, todo)); }
