'use strict';
// Świat z danych pomiarowych GUGiK i OSM: teren doczytywany kawałkami, zdjęcia lotnicze, drogi, domy, drzewa.
const M = window.MAPA, TR = window.TEREN, DOTYK = matchMedia('(pointer:coarse)').matches;
const C = TR.c, W = TR.w, H = TR.h, HB = TR.z, X0 = TR.x0, Z0 = TR.z0, X1 = X0 + (W - 1) * C, Z1 = Z0 + (H - 1) * C;
const wys = (i, j) => TR.min + HB[j * W + i] * TR.s;
const los = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const kolor = h => new THREE.Color(h), zacisk = (v, a, b) => Math.min(Math.max(v, a), b), gladko = (a, b, x) => { x = zacisk((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const GR = { x0: X0 + 60, x1: X1 - 60, z0: Z0 + 60, z1: Z1 - 60 };
function teren(x, z) {
  const u = zacisk((x - X0) / C, 0, W - 1.001), v = zacisk((z - Z0) / C, 0, H - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, b = wys(i + 1, j), c = wys(i, j + 1);
  if (f + g <= 1) { const a = wys(i, j); return a + (b - a) * f + (c - a) * g; }
  const d = wys(i + 1, j + 1); return d + (c - d) * (1 - f) + (b - d) * (1 - g);
}
const KW = (X1 - X0) / 10, KH = (Z1 - Z0) / 10;
// zwarty las (bez skrajów i kęp): tylko on z daleka staje się bryłą, reszta drzew stoi osobno
const KL2 = new Uint8Array(TR.korony.length); { const K = TR.korony; for (let j = 1; j < KH - 1; j++) for (let i = 1; i < KW - 1; i++) { let m = 255; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) m = Math.min(m, K[(j + a) * KW + i + b]); KL2[j * KW + i] = m; } }
function korona(x, z, K = TR.korony) { const u = zacisk((x - X0) / 10 - .5, 0, KW - 1.001), v = zacisk((z - Z0) / 10 - .5, 0, KH - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, q = j * KW + i; return ((K[q] * (1 - f) + K[q + 1] * f) * (1 - g) + (K[q + KW] * (1 - f) + K[q + KW + 1] * f) * g) / 5; }
const lasTu = (x, z) => korona(x, z) > 4;
const TW = (X1 - X0) / 2, trawaTu = (x, z) => TR.trawa[(zacisk((z - Z0) / 2, 0, (Z1 - Z0) / 2 - 1) | 0) * TW + (zacisk((x - X0) / 2, 0, TW - 1) | 0)];

// ---------- drogi: k 0 ekspresowa, 1 główna, 2 lokalna, 3 dojazd, 4 polna, 5 ścieżka; m 0 asfalt, 1 beton, 2 kostka, 3 żwir, 4 grunt ----------
const drogi = M.drogi.map(r => { const p = []; let x = 0, z = 0, y = 0; for (let i = 5; i < r.length; i += 3) { x += r[i]; z += r[i + 1]; y += r[i + 2]; p.push([x / 100, z / 100, y / 100]); } if (r[0] === 5) for (const q of p) { const t = teren(q[0], q[1]) + .05; q[2] = r[3] ? Math.max(q[2], t) : t; } return { k: r[0], w: r[1] / 10, m: r[2], b: r[3], ow: r[4], p }; });
for (const d of drogi) if (d.k === 1 && d.w === 5 && Math.abs(d.p[0][0]) < 800 && Math.abs(d.p[0][1]) < 400) d.w = 6; // w centrum jezdnia ma na zdjęciach 6 m
const SK = 25, siatka = new Map(), klucz = (x, z) => Math.floor(x / SK) * 10007 + Math.floor(z / SK);
const doSiatki = (S, x0, z0, x1, z1, o) => { for (let x = Math.floor(x0 / SK); x <= Math.floor(x1 / SK); x++) for (let z = Math.floor(z0 / SK); z <= Math.floor(z1 / SK); z++) { const k = x * 10007 + z; S.has(k) ? S.get(k).push(o) : S.set(k, [o]); } };
for (const d of drogi) for (let i = 1; i < d.p.length; i++) { const [ax, az, ay] = d.p[i - 1], [bx, bz, by] = d.p[i]; doSiatki(siatka, Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), { ax, az, ay, bx, bz, by, k: d.k, m: d.m, pol: d.w / 2, most: ay - teren(ax, az) > .9 || by - teren(bx, bz) > .9 }); }
function droga(x, z, yr) { // najbliższa krawędź drogi (d<0: na drodze); yr wybiera poziom przy wiaduktach: liczy się jezdnia pod kołami, nie ta w dole
  let best = { d: 99, e: 99, k: -1, m: 4 };
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const s of siatka.get(klucz(x + a * SK, z + b * SK)) || []) {
    const dx = s.bx - s.ax, dz = s.bz - s.az, t = zacisk(((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1), 0, 1), px = s.ax + dx * t, pz = s.az + dz * t, d = Math.hypot(x - px, z - pz) - s.pol, y = s.ay + (s.by - s.ay) * t;
    if (yr !== undefined && y > yr + 1.3) continue;
    const e = yr !== undefined && s.most ? d - .5 : d /* płyta mostu wystaje za jezdnię */, w = yr !== undefined && e < 0 && best.e < 0 ? y - best.y : 0; if (w < -1.2) continue;
    if (w > 1.2 || e < best.e && !(best.e < 0 && best.k < s.k) || e < 0 && s.k < best.k) best = { d, e, k: s.k, m: s.m, px, pz, dx, dz, y, pol: s.pol, most: s.most };
  }
  return best;
}
function grunt(x, z, yr) { const t = teren(x, z), d = droga(x, z, yr), y = d.e < 0 ? Math.max(d.y, t) : t; return d.k === 1 && d.d > -.5 && d.d < 5 ? Math.max(y, CHODNIK(x, z, yr)) : y; }
// barierka mostu: o ile i w którą stronę odsunąć coś o promieniu r, żeby nie wypadło z płyty
function barierka(x, z, y, r) {
  let b = null; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (const s of siatka.get(klucz(x + a * SK, z + c * SK)) || []) {
    if (s.k === 5) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, t = zacisk(((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1), 0, 1), h = s.ay + (s.by - s.ay) * t; if (Math.abs(h - y) > 1.3) continue;
    const px = s.ax + dx * t, pz = s.az + dz * t, l = Math.hypot(x - px, z - pz), d = l - s.pol; if (!b || d < b.d) b = { d, l, px, pz, h, most: s.most };
  }
  if (!b || !b.most || b.d <= -r || b.d > .4 || b.h - teren(b.px, b.pz) < .9) return null; const d = Math.min(b.d + r, b.l); return { x: (b.px - x) / (b.l || 1), z: (b.pz - z) / (b.l || 1), d };
}

const wezly = [], wKlucz = new Map();
const wezel = p => { const k = p[0] + ',' + p[1]; let n = wKlucz.get(k); if (n === undefined) { n = wezly.length; wKlucz.set(k, n); wezly.push({ x: p[0], z: p[1], y: p[2], e: [], k: 9 }); } return n; };
for (const d of drogi) for (let i = 1; i < d.p.length; i++) {
  const a = wezel(d.p[i - 1]), b = wezel(d.p[i]); if (a === b) continue; const l = Math.hypot(wezly[a].x - wezly[b].x, wezly[a].z - wezly[b].z);
  wezly[a].e.push({ n: b, l, k: d.k, w: d.w, m: d.m, b: d.b }); wezly[b].e.push({ n: a, l, k: d.k, w: d.w, m: d.m, b: d.b, pod: d.ow }); for (const n of [a, b]) wezly[n].k = Math.min(wezly[n].k, d.k);
}
function trasyDo(cel) {
  const t = new Float64Array(wezly.length).fill(1e9), m = new Float64Array(wezly.length), nast = new Int32Array(wezly.length).fill(-1), q = [[0, cel]]; t[cel] = 0;
  const wloz = e => { let i = q.push(e) - 1; while (i) { const p = i - 1 >> 1; if (q[p][0] <= q[i][0]) break;[q[p], q[i]] = [q[i], q[p]]; i = p; } };
  const zdejmij = () => { const r = q[0], e = q.pop(); if (q.length) { q[0] = e; let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= q.length) break; if (c + 1 < q.length && q[c + 1][0] < q[c][0]) c++; if (q[i][0] <= q[c][0]) break;[q[c], q[i]] = [q[i], q[c]]; i = c; } } return r; };
  while (q.length) { const [d, u] = zdejmij(); if (d > t[u]) continue; for (const e of wezly[u].e) { if (e.k === 0) continue; const sl = Math.max(0, (wezly[u].y - wezly[e.n].y) / Math.max(e.l, 1)), c = d + e.l / 9 * (1 + 4 * sl) * (e.k > 3 ? 1.7 : 1); if (c < t[e.n]) { t[e.n] = c; m[e.n] = m[u] + e.l; nast[e.n] = u; wloz([c, e.n]); } } }
  return { cel, t, m, nast };
}
let glowne = wezly.map((n, i) => i).filter(i => wezly[i].k > 0);
const najblizszy = (x, z, zb = glowne) => { let b = -1, bd = 1e9; for (const i of zb) { const d = (wezly[i].x - x) ** 2 + (wezly[i].z - z) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
const MIEJSCA = {}; for (const [k, n, x, z] of M.miejsca) MIEJSCA[k] = { n, x, z };
{ const s = trasyDo(najblizszy(MIEJSCA.sklep.x, MIEJSCA.sklep.z)); glowne = glowne.filter(i => s.t[i] < 1e8); }

// ---------- budynki: [ziemia, ziemiaMin, rodzaj, kondygnacje, czesci: cx,cz,kat,dl,szer,okap,kalenica,dach,r,g,b ...] ----------
const domy = [], dSiatka = new Map();
M.domy.forEach((q, i) => {
  if (!q) return; // skan wziął płytę mostu za budynek
  const D = { i, wy: M.wyg[i], gr: q[0] / 100, gmin: q[1] / 100, ty: q[2], n: q[3], cz: [] };
  for (let o = 4; o < q.length; o += 11) { const a = q[o + 2] / 1e4, b = { x: q[o] / 100, z: q[o + 1] / 100, a, w: q[o + 3] / 100, d: q[o + 4] / 100, ev: q[o + 5] / 100, ri: q[o + 6] / 100, t: q[o + 7], kol: [q[o + 8], q[o + 9], q[o + 10]], c: Math.cos(a), s: Math.sin(a), D }; b.top = b.ri; D.cz.push(b); const r = (Math.abs(b.w) + b.d) / 2 + 1; doSiatki(dSiatka, b.x - r, b.z - r, b.x + r, b.z + r, b); }
  D.x = D.cz[0].x; D.z = D.cz[0].z; domy.push(D);
});
function wDomu(x, z, zapas, bez) { for (const b of dSiatka.get(klucz(x, z)) || []) { if (b === bez || b.wyl) continue; const dx = x - b.x, dz = z - b.z, u = dx * b.c + dz * b.s, v = -dx * b.s + dz * b.c, pu = b.w / 2 + zapas - Math.abs(u), pv = b.d / 2 + zapas - Math.abs(v); if (pu > 0 && pv > 0) return { b, u, v, pu, pv }; } }

// ---------- przeszkody dla gracza: płoty, żywopłoty, słupy, znaki, ławki ----------
// Mają te same wymiary, z których powstał ich rysunek. Osobno od budynków, bo mieszkańcy i ruch chodzą po swoich trasach.
// mie: miękkie (krzaczek, plastikowy słupek): człowieka zatrzyma, auto tylko zwolni. b.npc: bryła zgrubna, gracz zderza się z dokładniejszymi
const pSiatka = new Map(), ZAW = []; let zawN = 0;
const zaw = (x, z, a, w, d, y0, y1, mie = 0) => ZAW.push([x, z, a, w, d, y0, y1, mie]);
function dokonczZaw() {
  for (const [x, z, a, w, d, y0, y1, mie] of ZAW.splice(0)) {
    const t = teren(x, z); if (y1 - t < .46 || y0 - t > 1.25 || y1 - t > 60) continue; const c = Math.cos(a), s = Math.sin(a), W = Math.max(w, .08), E = Math.max(d, .08), p = Math.max(0, W / 2 - .06), q = Math.max(0, E / 2 - .06);
    const w1 = (X, Z) => { for (const G of [dSiatka, pSiatka]) for (const b of G.get(klucz(X, Z)) || []) if (!b.npc && !b.mie && b.top > y1 - .3 && [[p, q], [-p, q], [p, -q], [-p, -q]].every(([u, v]) => { const dx = x + u * c - v * s - b.x, dz = z + u * s + v * c - b.z; return Math.abs(dx * b.c + dz * b.s) < b.w / 2 + .02 && Math.abs(-dx * b.s + dz * b.c) < b.d / 2 + .02; })) return true; return false; };
    if (w1(x, z)) continue; const b = { x, z, a, w: W, d: E, ev: y1, ri: y1, top: y1, t: 0, c, s, D: null, mie }, r = Math.hypot(W, E) / 2 + 1; doSiatki(pSiatka, x - r, z - r, x + r, z + r, b); zawN++;
  }
}
// jak wDomu, ale ze wszystkim, o co gracz może się oprzeć
function zawada(x, z, zapas, bez, mie = 1, groby = 1) {
  if (ZAW.length) dokonczZaw(); const k = klucz(x, z);
  for (const G of [dSiatka, pSiatka]) for (const b of G.get(k) || []) { if (b === bez || b.wyl || b.npc || b.mie && !mie || b.grob && !groby) continue; const dx = x - b.x, dz = z - b.z, u = dx * b.c + dz * b.s, v = -dx * b.s + dz * b.c, pu = b.w / 2 + zapas - Math.abs(u), pv = b.d / 2 + zapas - Math.abs(v); if (pu > 0 && pv > 0) return { b, u, v, pu, pv }; }
}

// ---------- drzewa ----------
const DC = 64, DW = Math.ceil((X1 - X0) / DC), DH = Math.ceil((Z1 - Z0) / DC), DR = window.DRZEWA, dStart = new Uint32Array(DW * DH + 1);
for (let i = 0; i < DW * DH; i++) dStart[i + 1] = dStart[i] + DR.ile[i];
const drzewo = (i, c) => { const o = i * 4, b = DR.b; return { x: X0 + (c % DW) * DC + b[o] / 4, z: Z0 + (c / DW | 0) * DC + b[o + 1] / 4, h: b[o + 2] / 5, t: b[o + 3] & 3, j: b[o + 3] >> 2 & 7 }; };
const dOsob = new Uint8Array(DR.n); for (let c = 0; c < DW * DH; c++) for (let n = dStart[c]; n < dStart[c + 1]; n++) { const d = drzewo(n, c); dOsob[n] = d.t !== 2 && korona(d.x, d.z, KL2) < 6 ? 1 : 0; }
function drzewaBlisko(x, z, r, fn) { const a = Math.max(0, (x - r - X0) / DC | 0), b = Math.min(DW - 1, (x + r - X0) / DC | 0), c = Math.max(0, (z - r - Z0) / DC | 0), d = Math.min(DH - 1, (z + r - Z0) / DC | 0); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const k = j * DW + i; for (let n = dStart[k]; n < dStart[k + 1]; n++) if (DR.b[n * 4 + 2]) fn(drzewo(n, k), n); } }

// ---------- tekstury malowane w kodzie ----------
function plotno(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
function tex(c, rep = true) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
const szum = (g, w, h, n, k, r = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = k(Math.random()); const x = Math.random() * w, y = Math.random() * h, s = Math.random() * r + .5; for (const X of [x, x - w]) for (const Y of [y, y - h]) g.fillRect(X, Y, s, s); } };
const szary = (v, a = 1) => `rgba(${v | 0},${v | 0},${v * .97 | 0},${a})`;
// atlas stolarki 4x4: okna, drzwi, bramy
const ATLAS = () => plotno(1024, 1024, g => {
  const pole = (n, fn) => { g.save(); g.translate(n % 4 * 256, (n >> 2) * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); fn(); g.restore(); };
  const szyba = (x, y, w, h, fir) => { GRAF.szklo(g, x, y, w, h); const q = g.createLinearGradient(x, y, x + w * .3, y + h); q.addColorStop(0, '#20272c'); q.addColorStop(.3, '#323c43'); q.addColorStop(1, '#1b2125'); g.fillStyle = q; g.fillRect(x, y, w, h); if (fir) { g.fillStyle = 'rgba(214,210,198,.42)'; g.fillRect(x, y, w, h * .30); for (let i = 0; i < w; i += 7) { g.fillStyle = `rgba(226,224,214,${.10 + Math.random() * .26})`; g.fillRect(x + i, y, 4, h * (i < w * .28 || i > w * .72 ? 1 : .34)); } } };
  const okno = (kol, sk, fir) => { g.fillStyle = kol; g.fillRect(0, 0, 256, 256); const n = 256 / sk; for (let i = 0; i < sk; i++) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(i * n + 13, 13, n - 26, 230); szyba(i * n + 18, 18, n - 36, 220, fir); } g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 252); };
  pole(0, () => okno('#f3f3ef', 2, true)); pole(1, () => okno('#f3f3ef', 2, false)); pole(2, () => okno('#8a5a34', 2, true)); pole(3, () => okno('#f3f3ef', 1, true));
  const drz = (k1, k2) => { g.fillStyle = k1; g.fillRect(0, 0, 256, 256); g.fillStyle = k2; g.fillRect(16, 10, 224, 246); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 5; for (const [x, y, w, h] of [[42, 36, 74, 90], [140, 36, 74, 90], [42, 150, 74, 84], [140, 150, 74, 84]]) g.strokeRect(x, y, w, h); g.fillStyle = '#d9d4c4'; g.fillRect(214, 128, 16, 7); };
  pole(4, () => { drz('#eee', '#6d4125'); szyba(46, 40, 66, 82); szyba(144, 40, 66, 82); }); pole(5, () => { drz('#d8d8d8', '#3e4348'); szyba(110, 30, 36, 196); });
  pole(6, () => { g.fillStyle = '#e9e7e1'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 42) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, 256, 4); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(0, y + 4, 256, 3); } });
  pole(7, () => { for (let x = 0; x < 256; x += 21) { const v = Math.random() * 30; g.fillStyle = `rgb(${92 + v | 0},${64 + v | 0},${42 + v | 0})`; g.fillRect(x, 0, 20, 256); } g.strokeStyle = '#3a2817'; g.lineWidth = 12; g.strokeRect(6, 6, 244, 250); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(8, 250); g.lineTo(122, 10); g.moveTo(248, 250); g.lineTo(134, 10); g.stroke(); });
  pole(8, () => okno('#7a5f45', 2, false)); pole(9, () => { g.fillStyle = '#4c3a2a'; g.fillRect(0, 0, 256, 256); szyba(24, 20, 208, 224); g.strokeStyle = '#33271c'; g.lineWidth = 6; for (let i = 1; i < 4; i++) { g.strokeRect(24, 20, i * 52, 224); g.strokeRect(24, 20, 208, i * 56); } });
  pole(10, () => { g.fillStyle = '#44484c'; g.fillRect(0, 0, 256, 256); szyba(12, 14, 110, 230); szyba(134, 14, 110, 230); for (const [x, k] of [[24, '#c8412f'], [66, '#e0b030'], [150, '#3b7f4a'], [196, '#d8d8d0']]) { g.fillStyle = k; g.globalAlpha = .7; g.fillRect(x, 130, 34, 80); g.globalAlpha = 1; } });
  pole(11, () => { g.fillStyle = '#b3231d'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 50) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y, 256, 5); } for (let x = 24; x < 230; x += 72) szyba(x, 62, 58, 36); });
  const tab = (n, t, tlo, k, r = 62) => pole(n, () => { g.fillStyle = tlo; g.fillRect(0, 0, 256, 256); g.fillStyle = k; g.font = `800 ${r}px Overpass,Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(128, 128); g.scale(1, 3.2); g.fillText(t, 0, 3, 236); g.restore(); });
  tab(12, 'SKLEP', '#1d6b3a', '#fff'); tab(13, 'OSP ŁĘTOWNIA', '#b3231d', '#fff', 40); tab(14, 'ŁĘTOWNIA', '#0b7a3c', '#fff', 46);
  pole(15, () => { g.fillStyle = '#e8e6df'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#ffcd00'; g.fillRect(0, 0, 256, 46); g.strokeStyle = '#55585c'; g.lineWidth = 3; for (let y = 50; y < 256; y += 34) for (let x = 0; x < 256; x += 42) g.strokeRect(x, y, 42, 34); g.fillStyle = '#222'; g.fillRect(100, 100, 60, 60); });
});
const LAMPY = []; // głowice latarni: [x, y, z, siła]
// okno, w którym wieczorem pali się światło (b: barwa), albo ciemne
const OKNO = (x, z, y, sz = .52) => { const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233 + y * 37.719) * 43758.5453) % 1; if (h > sz) return null; const c = new THREE.Color(); c.r = 1; c.g = 1; c.b = .942 + .036 * (h / sz); return c; };
const SLON = new THREE.Vector3(.52, .74, .43).normalize(); // jak cienie na zdjęciach lotniczych: słońce od południowego wschodu
class Siatka { // zbieracz trójkątów: pozycja, uv, kolor
  constructor() { this.p = []; this.u = []; this.c = []; }
  t(a, b, c, k, ua = [0, 0], ub = [0, 0], uc = [0, 0]) { this.p.push(...a, ...b, ...c); this.u.push(...ua, ...ub, ...uc); for (let i = 0; i < 3; i++) this.c.push(k.r, k.g, k.b); }
  q(a, b, c, d, k, u) { u = u || [[0, 0], [1, 0], [1, 1], [0, 1]]; this.t(a, b, c, k, u[0], u[1], u[2]); this.t(a, c, d, k, u[0], u[2], u[3]); }
  qg(a, b, c, d, k, l, u) { this.q(a, b, c, d, k, u); const n = this.c.length; for (const i of [2, 4, 5]) { const o = n - 18 + i * 3; this.c[o] = l.r; this.c[o + 1] = l.g; this.c[o + 2] = l.b; } } // k na dole, l u góry
  box(x, y, z, a, w, h, d, k) { const c = Math.cos(a), s = Math.sin(a), P = (u, v, e) => [x + u * c - e * s, y + v, z + u * s + e * c], w2 = w / 2, d2 = d / 2, R = [[-w2, -d2], [w2, -d2], [w2, d2], [-w2, d2]]; R.forEach((r, i) => { const q = R[(i + 1) % 4]; this.q(P(r[0], 0, r[1]), P(q[0], 0, q[1]), P(q[0], h, q[1]), P(r[0], h, r[1]), k); }); this.q(...R.map(r => P(r[0], h, r[1])), k); this.q(...R.map(r => P(r[0], 0, r[1])), k); }
  geo(gora) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); if (gora) { const n = new Float32Array(this.p.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); } else g.computeVertexNormals(); return g; }
}
const Lm = o => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, forceSinglePass: true, ...o });

// płaskie liście, drogi i trawa: normalna zawsze w górę, bez odwracania od tyłu
const NORM = 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;';
const plaski = m => GRAF.lata(m, 'plaski', s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', NORM); });

const WT = 1.35; // jak blisko łatka terenu dzieli się na gęstsze
const Swiat = {
  scena: null, daleko: new THREE.Scene(), stat: {},
  async start(scena, postep) {
    this.scena = scena; const kr = async (n, t) => { postep(n, t); await new Promise(r => setTimeout(r, 10)); };
    await kr(.58, 'Maluję tynki i liście'); await GRAF.wczytaj(); await kr(.62, 'Rozkładam pola'); this.teren(); this.horyzont();
    await kr(.7, 'Leję asfalt'); this.budujDrogi(); await kr(.78, 'Stawiam domy'); this.budujDomy(); await kr(.9, 'Sadzę drzewa'); this.budujDrzewa(); await kr(.95, 'Ciągnę prąd'); this.budujResztę(); await kr(.97, 'Maluję remizę'); this.budujCentrum();
  },
  // --- teren: drzewo czwórkowe łatek 32x32, im dalej, tym rzadsze ---
  teren() {
    { // normalne całej okolicy w jednej teksturze: gładkie cienie na zboczach niezależnie od gęstości siatki
      const a = new Uint8Array(W * H * 2); for (let j = 0, q = 0; j < H; j++) { const g = Math.max(0, j - 1) * W, d = Math.min(H - 1, j + 1) * W, w = j * W; for (let i = 0; i < W; i++, q += 2) { const l = i ? i - 1 : 0, r = i < W - 1 ? i + 1 : i, X = (HB[w + l] * 2 + HB[g + l] + HB[d + l] - HB[w + r] * 2 - HB[g + r] - HB[d + r]) * TR.s / (8 * C), Z = (HB[g + i] * 2 + HB[g + l] + HB[g + r] - HB[d + i] * 2 - HB[d + l] - HB[d + r]) * TR.s / (8 * C), m = 127 / Math.sqrt(X * X + Z * Z + 1); a[q] = X * m + 127.5; a[q + 1] = Z * m + 127.5; } }
      const t = this.texNor = new THREE.DataTexture(a, W, H, THREE.RGFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
    }
    this.matT = (map, x, z, sx, sz) => { const m = new THREE.MeshLambertMaterial(); m.uF = { value: 0 }; return GRAF.lata(m, 'teren', s => {
      Object.assign(s.uniforms, { uK: GRAF.uK, uF: m.uF, uM: { value: map }, uC: { value: this.texCalosc }, uN: { value: this.texNor }, uD: { value: GRAF.T.ziemia }, uMA: GRAF.uMA, uMN: GRAF.uMN, uMS: GRAF.uMS, uO: { value: new THREE.Vector4(x, z, 1 / sx, 1 / sz) }, uG: { value: new THREE.Vector4(X0, Z0, 1 / (X1 - X0), 1 / (Z1 - Z0)) } });
      GRAF.wst(s, 'vertexShader', '#include <common>', 'attribute float kor;attribute vec2 mor;uniform vec3 uK;varying vec3 vW;varying float vK;'); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position;float dk=distance(position.xz,uK.xz);transformed.y+=mor.x*smoothstep(mor.y*.72,mor.y*.99,dk)+kor*smoothstep(850.,1000.,dk);vW=transformed;vK=kor;');
      GRAF.wst(s, 'fragmentShader', '#include <common>', 'uniform sampler2D uM,uC,uD,uN;uniform vec4 uO,uG;uniform float uF;varying vec3 vW;varying float vK;' + GRAF.BARWA + GRAF.PROB);
      s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `vec2 uw=(vW.xz-uG.xy)*uG.zw;float dd=distance(vW,cameraPosition);vec3 o=texture2D(uC,uw).rgb;if(uF>0.)o=mix(o,texture2D(uM,(vW.xz-uO.xy)*uO.zw,mix(2.4,0.,smoothstep(5.,70.,dd))).rgb,uF*(1.-smoothstep(480.,600.,dd)));
        float zi;o=barwa(o,1.-smoothstep(400.,1400.,dd)*.5,zi);vec3 d1=texture2D(uD,vW.xz*.33).rgb,d2=texture2D(uD,vW.zx*.047+.3).rgb,d3=texture2D(uD,vW.xz*.0063).rgb;
        if(vW.x>-692.&&vW.x<-460.&&vW.z>112.&&vW.z<208.){float dp=vW.x+527.,pl=smoothstep(0.,3.5,vW.z-122.-max(0.,-dp)*.215)*smoothstep(0.,6.,min(205.,207.-max(0.,vW.x+552.)*.66)-vW.z)*smoothstep(-690.,-680.,vW.x)*smoothstep(-461.,-471.,vW.x);o=mix(o,vec3(.335,.285,.225)*(.72+.62*d2.g)*(.80+.45*d3.b),pl*.86);zi*=1.-pl;} // plac tartaku: ubita, piaskowa ziemia bez cieni ze zdjęcia
        if(vW.x>-394.&&vW.x<-305.&&vW.z>123.&&vW.z<171.){vec2 q=vW.xz;float e=99.;${SKLAD.PLAC.map((a, i) => { const b = SKLAD.PLAC[(i + 1) % SKLAD.PLAC.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = -(b[1] - a[1]) / l, m = (b[0] - a[0]) / l; return `e=min(e,dot(q,vec2(${n.toFixed(4)},${m.toFixed(4)}))+(${(-n * a[0] - m * a[1]).toFixed(3)}));`; }).join('')}float pl=smoothstep(-.4,1.6,e+(d1.g-.5)*2.2),pc=smoothstep(.42,.60,d2.g*.6+d3.g*.4);o=mix(o,mix(vec3(.47,.455,.42),vec3(.36,.345,.315),pc)*(.80+.40*d2.b)*(.86+.28*d3.r),pl*.92);zi*=1.-pl;} // plac składu: jasny beton i ubity żwir
        ${KOMIS.glsl()}        ${WARSZTAT.glsl()}        ${MLEKO.glsl()}        ${PARKING.glsl()} // parking przy kościele
        // z koloru zdjęcia wynika materiał: trawa, ściernisko, goła ziemia, żwir albo ściółka pod drzewami; na styku wygrywa to, co wystaje wyżej
        float bl=1.-smoothstep(38.,80.,dd),las=smoothstep(4.,9.,vK)*(1.-pk),de=mix(mix(d1.g*.6+d2.g*.4,d1.r*.62+d2.r*.38,zi),.5,pk);vec2 nT=vec2(0.);
        o=mix(o,mix(vec3(.088,.070,.045),vec3(.058,.074,.030),smoothstep(.42,.60,d3.r*.5+d2.b*.5))*(.35+(d1.g*.6+d2.g*.4)*1.3),las*(1.-smoothstep(700.,980.,dd))*.92);
        vec3 od=o*mix(1.,.30+de*1.40,(1.-smoothstep(10.,170.,dd))*.75)*(.90+.2*d3.b);
        if(bl>.01&&pk<.99){float mx=max(o.r,max(o.g,o.b)),mi=min(o.r,min(o.g,o.b)),sa=(mx-mi)/max(mx,.01),L=dot(o,vec3(.3,.59,.11)),ku=d2.g*.6+d3.g*.4,W[5];
          float zz=clamp(zi+(d2.r-.45)*.9*zi*(1.-zi)*4.,0.,1.);W[0]=zz*(1.-las);W[3]=(1.-zz)*(1.-las)*(1.-smoothstep(.22,.36,sa+(ku-.5)*.12));float re=(1.-zz)*(1.-las)-W[3];W[1]=re*smoothstep(.13,.27,L+(ku-.5)*.22);W[2]=re-W[1];W[4]=las;
          vec2 dx=dFdx(vW.xz),dy=dFdy(vW.xz);float pl=smoothstep(.44,.56,texture2D(uD,vW.xz*.021+.1).b),su=0.;int ia=0,ib=1;for(int i=1;i<5;i++)if(W[i]>W[ia])ia=i;ib=ia==0?1:0;for(int i=0;i<5;i++)if(i!=ia&&W[i]>W[ib])ib=i;float wa=W[ia],wb=W[ib];int la=ia==4?5:ia,lb=ib==4?5:ib;
          vec3 k=vec3(0.),sr=uMS[la],kb=vec3(0.);vec2 nb=vec2(0.);float ha=0.,hb=0.;probka(la,vW.xz,ia==0?1.5:ia==3?1.15:1.8,pl,dx,dy,k,nT,ha);
          if(wb>.04){probka(lb,vW.xz,ib==0?1.5:ib==3?1.15:1.8,pl,dx,dy,kb,nb,hb);ha=wa*1.6+ha*.7;hb=wb*1.6+hb*.7;float m=max(ha,hb)-.22;ha=max(0.,ha-m);hb=max(0.,hb-m);k=k*ha+kb*hb;nT=nT*ha+nb*hb;sr=sr*ha+uMS[lb]*hb;su=ha+hb;}else su=1.;
          if(su>0.){k/=su;sr/=su;nT/=su;k*=mix(vec3(1.),vec3(.80,.77,.72),ia==3?wa:ib==3?wb:0.);float l1=dot(sr,vec3(.3,.59,.11));vec3 a=o*k/sr,b=k*mix(1.,L/l1,.55);b=mix(b,k*mix(1.,L/l1,.35)*vec3(1.05,1.16,.92),W[0]);od=mix(od,mix(a,b,.62)*(.84+.32*d3.b)*(.88+.24*d2.b),bl*(1.-pk));nT*=bl*(1.-pk);}}
        o=od;diffuseColor.rgb=o;`)
        .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec2 qn=(texture2D(uN,uw).rg*255.-127.5)/127.;vec3 nw=vec3(qn.x,sqrt(max(.01,1.-dot(qn,qn))),qn.y);nw.xz+=nT*1.1+(vec2(d2.r,d2.g)-.5)*.16*(1.-pk)*(1.-smoothstep(30.,160.,dd));vec3 normal=normalize((viewMatrix*vec4(nw,0.)).xyz);vec3 nonPerturbedNormal=normal;'); }); };
    this.matC = this.matT(this.texCalosc, X0, Z0, X1 - X0, Z1 - Z0);
    const N = 33, idx = []; for (let j = 0; j < N + 1; j++) for (let i = 0; i < N + 1; i++) { const a = j * (N + 2) + i, b = a + 1, c = a + N + 2, d = c + 1; idx.push(a, c, b, b, c, d); } this.idxT = new THREE.BufferAttribute(new Uint16Array(idx), 1);
    this.korzenie = []; for (let x = X0; x < X1; x += 640) for (let z = Z0; z < Z1; z += 640) this.korzenie.push(this.wezelT(x, z, 640));
  },
  wezelT(x, z, s) { return { x, z, s, m: null, d: null }; },
  latka(n) {
    const N = 35, st = n.s / 32, p = new Float32Array(N * N * 3), nr = new Int8Array(N * N * 4), kr = new Float32Array(N * N), mr = new Float32Array(N * N * 2), kon = n.s * 2 * WT, wy = (i, j) => wys(Math.min(W - 1, Math.round((n.x + i * st - X0) / C)), Math.min(H - 1, Math.round((n.z + j * st - Z0) / C))); let mn = 1e9, mx = -1e9; const e = Math.max(st, 2.5);
    for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++, q++) {
      const ii = zacisk(i - 1, 0, 32), jj = zacisk(j - 1, 0, 32), x = n.x + ii * st, z = n.z + jj * st, sp = ii !== i - 1 || jj !== j - 1, gi = Math.min(W - 1, Math.round((x - X0) / C)), gj = Math.min(H - 1, Math.round((z - Z0) / C)), y = wys(gi, gj);
      p[q * 3] = x; p[q * 3 + 1] = sp ? y - st * 1.6 - 1 : y; p[q * 3 + 2] = z; mn = Math.min(mn, y); mx = Math.max(mx, y); kr[q] = korona(x, z, KL2); { const o = ii & 1, r = jj & 1; mr[q * 2] = (o ? r ? (wy(ii + 1, jj - 1) + wy(ii - 1, jj + 1)) / 2 : (wy(ii - 1, jj) + wy(ii + 1, jj)) / 2 : r ? (wy(ii, jj - 1) + wy(ii, jj + 1)) / 2 : y) - y; mr[q * 2 + 1] = n.s < 640 ? kon : 1e6; }
      const k = Math.max(1, Math.round(e / C)), a = Math.max(0, gi - k), b = Math.min(W - 1, gi + k), c = Math.max(0, gj - k), d = Math.min(H - 1, gj + k), nx = (wys(a, gj) - wys(b, gj)) / ((b - a) * C), nz = (wys(gi, c) - wys(gi, d)) / ((d - c) * C), l = 127 / Math.hypot(nx, 1, nz); nr[q * 4] = nx * l; nr[q * 4 + 1] = l; nr[q * 4 + 2] = nz * l;
    }
    const g = new THREE.BufferGeometry(); g.setIndex(this.idxT); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('kor', new THREE.BufferAttribute(kr, 1)); g.setAttribute('mor', new THREE.BufferAttribute(mr, 2));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(n.x + n.s / 2, (mn + mx) / 2 + 8, n.z + n.s / 2), Math.hypot(n.s * .71, (mx - mn) / 2 + 24)); const m = n.m = new THREE.Mesh(g, this.matC); m.matrixAutoUpdate = false; m.receiveShadow = true; m.visible = false; this.scena.add(m);
  },
  odT(n, x, z) { return Math.hypot(Math.max(n.x - x, 0, x - n.x - n.s), Math.max(n.z - z, 0, z - n.z - n.s)); },
  idzT(n, x, z) {
    const pokaz = v => { if (n.m) n.m.visible = v; };
    if (n.s > 80 && this.odT(n, x, z) < n.s * WT) {
      if (!n.d) { n.d = []; const h = n.s / 2; for (const a of [0, h]) for (const b of [0, h]) n.d.push(this.wezelT(n.x + a, n.z + b, h)); }
      let ok = true; for (const c of n.d) if (!c.m) { if (this.budz > 0) { this.latka(c); this.budz--; } else ok = false; }
      if (ok || !n.m) { pokaz(false); for (const c of n.d) this.idzT(c, x, z); return; }
    } else if (n.d) { for (const c of n.d) this.usunT(c); n.d = null; }
    if (!n.m) this.latka(n); pokaz(true); if (n.d) for (const c of n.d) if (c.m) this.ukryjT(c);
    n.m.material = n.s <= 320 ? this.kafel(n.x, n.z) : this.matC;
  },
  ukryjT(n) { if (n.m) n.m.visible = false; if (n.d) n.d.forEach(c => this.ukryjT(c)); },
  usunT(n) { if (n.m) { this.scena.remove(n.m); n.m.geometry.dispose(); n.m = null; } if (n.d) n.d.forEach(c => this.usunT(c)); n.d = null; },
  kafle: new Map(), nowe: [], laduje: 0,
  kafel(x, z) { const i = Math.floor((x - X0) / 320), j = Math.floor((z - Z0) / 320), k = i + '_' + j; let q = this.kafle.get(k); if (!q) { q = { i, j, m: null, st: 0 }; this.kafle.set(k, q); } return q.m || this.matC; },
  aktKafle(x, z) {
    const R = 640; for (const q of this.kafle.values()) { const d = Math.hypot(Math.max(X0 + q.i * 320 - x, 0, x - X0 - q.i * 320 - 320), Math.max(Z0 + q.j * 320 - z, 0, z - Z0 - q.j * 320 - 320)); q.o = d; if (d > R + 200 && q.m) { q.m.t.dispose(); q.m.dispose(); q.m = null; q.st = 0; } }
    while (this.laduje < 3) { let b = null; for (const q of this.kafle.values()) if (!q.st && q.o < R && (!b || q.o < b.o)) b = q; if (!b) break; b.st = 1; this.laduje++; this.wczytaj(b.i, b.j).then(t => { b.m = this.matT(t, X0 + b.i * 320, Z0 + b.j * 320, 320, 320); b.m.t = t; b.st = 2; this.nowe.push(b.m); }).catch(() => { b.st = 3; setTimeout(() => { b.st = 0; }, 5000); }).finally(() => { this.laduje--; }); }
  },
  plansze: new Map(), // jedna plansza zdjęć to 4x2 kafle; wycinam z niej potrzebny
  async wczytaj(i, j) {
    const u = 'zdjecia/p_' + (i >> 2) + '_' + (j >> 1) + '.jpg'; if (!this.plansze.has(u)) { const p = fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.blob(); }); p.catch(() => this.plansze.delete(u)); this.plansze.set(u, p); }
    const b = await createImageBitmap(await this.plansze.get(u), (i & 3) * 1024, (j & 1) * 1024, 1024, 1024); return this.porcjami(b);
  },
  // zdjęcie idzie na kartę graficzną w ośmiu paskach, po jednym na klatkę: wysłane naraz zabierało kilkanaście milisekund i obraz przycinał przy wjeździe w nowy kafel
  paski: [],
  async porcjami(b) {
    const n = 8, h = 1024 / n, op = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, P = await Promise.all(Array.from({ length: n }, (_, k) => createImageBitmap(b, 0, k * h, 1024, h, op))); b.close();
    return new Promise(ok => this.paski.push({ P, h, k: 0, ok }));
  },
  pasek() {
    const q = this.paski[0]; if (!q) return; const gl = R.getContext(), T2 = gl.TEXTURE_2D;
    if (!q.t) { q.x = gl.createTexture(); R.state.bindTexture(T2, q.x); gl.texStorage2D(T2, 11, gl.SRGB8_ALPHA8, 1024, 1024); gl.texParameteri(T2, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T2, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(T2, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const e = R.extensions.get('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(T2, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(DOTYK ? 4 : 12, R.capabilities.getMaxAnisotropy()));
      const t = q.t = new THREE.Texture(); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; R.properties.get(t).__webglTexture = q.x; t.addEventListener('dispose', () => { gl.deleteTexture(q.x); R.properties.remove(t); }); } else R.state.bindTexture(T2, q.x);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texSubImage2D(T2, 0, 0, q.k * q.h, gl.RGBA, gl.UNSIGNED_BYTE, q.P[q.k]); q.P[q.k].close(); if (++q.k === q.P.length) { gl.generateMipmap(T2); this.paski.shift(); q.ok(q.t); } R.state.unbindTexture();
  },
  // --- góry na horyzoncie (Babia Góra, Gorce) i niebo ---
  horyzont() {
    const D = window.DALEKO, n = D.n, g = new THREE.BufferGeometry(), p = new Float32Array(n * n * 3), u = new Float32Array(n * n * 2), ix = [];
    for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) { const x = D.x0 + i * D.c, z = D.z0 + j * D.c, w = Math.min(x - X0, X1 - x, z - Z0, Z1 - z); p[q * 3] = x; p[q * 3 + 1] = D.h[q] - (w > 260 ? 130 : w > 0 ? 22 : 3); p[q * 3 + 2] = z; u[q * 2] = i / (n - 1); u[q * 2 + 1] = j / (n - 1); if (i < n - 1 && j < n - 1) ix.push(q, q + n, q + 1, q + 1, q + n, q + n + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: this.texDaleko })); this.daleko.add(m);
    this.niebo = new THREE.Mesh(new THREE.SphereGeometry(40000, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, s: { value: new THREE.Vector3().copy(SLON) }, hz: { value: new THREE.Vector3() }, ze: { value: new THREE.Vector3(.25, .40, .61) }, ks: { value: new THREE.Vector3(1, .93, .80) }, ch: { value: 1 }, no: { value: 0 }, mo: { value: new THREE.Vector3(-.5, .6, .4).normalize() } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform float t,ch,no;uniform vec3 s,hz,ze,ks,mo;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*n(p);p=p*2.03+7.;a*=.5;}return r;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hz,ze,pow(y,.62));float su=max(dot(v,s),0.);if(no>.01){vec2 sp=vec2(atan(v.z,v.x)*95.,asin(clamp(v.y,-1.,1.))*120.),si=floor(sp),sf=fract(sp)-.5;float r1=h(si),r2=h(si+31.);sf-=(vec2(r2,h(si+77.))-.5)*.7;float g=step(.925,r1)*smoothstep(.16,.0,length(sf*vec2(max(.25,sqrt(1.-v.y*v.y)),1.)))*(.35+.65*r2)*(.82+.18*sin(t*3.+r2*60.));c+=vec3(.85,.92,1.)*g*no*smoothstep(.02,.25,v.y);float m=dot(v,mo);c+=vec3(.95,.93,.84)*no*(smoothstep(.99955,.99968,m)*(.75+.25*n(v.xz*160.))+pow(max(m,0.),900.)*.20+pow(max(m,0.),40.)*.06);}c+=ks*(pow(su,1400.)*3.+pow(su,60.)*.20+pow(su,6.)*.09);if(v.y>.01){vec2 q=v.xz/(v.y+.13)*1.05+t*.0032;float w=fb(q*.45+3.),f=fb(q+w*.7)*.78+fb(q*4.3+w)*.22,e=fb(q+w*.7+s.xz*.16);float a=smoothstep(.50,.80,f+w*.16-.06)*smoothstep(.01,.20,v.y);vec3 k=mix(vec3(.47,.52,.58),vec3(.90,.89,.86),smoothstep(-.10,.13,f-e+.03));k+=vec3(.16,.13,.09)*pow(su,5.);k=k*ch*mix(vec3(1.),ks,.55)+ze*.25*no;c=mix(c,mix(hz,k,smoothstep(.02,.24,v.y)),a*.88);float ci=fb(q*vec2(.35,1.5)+9.);c=mix(c,vec3(.80,.84,.88)*ch,smoothstep(.45,.95,ci)*.30*(1.-no*.7)*smoothstep(.05,.3,v.y));}gl_FragColor=vec4(c,1.);
      }`.replace(/HZ/g, new THREE.Color(GRAF.HAZE).convertLinearToSRGB().toArray().map(q => q.toFixed(4)).join(',')) })); this.niebo.renderOrder = -5; this.daleko.add(this.niebo);
  },
  // --- drogi ---
  budujDrogi() {
    const kaw = new Map(), N = ['asfalt', 'beton', 'kostka', 'zwir', 'polna', 'sciezka', 'mur', 'stal'], bial = kolor('#fff'), bet = kolor('#a8a59c'), st = kolor('#a7adb1');
    const daj = (x, z, m) => { const k = Math.floor(x / 640) + '_' + Math.floor(z / 640); if (!kaw.has(k)) kaw.set(k, { x: (Math.floor(x / 640) + .5) * 640, z: (Math.floor(z / 640) + .5) * 640, s: {} }); const q = kaw.get(k).s; return q[m] || (q[m] = new Siatka()); };
    // przęsło mostu: gzyms z trzech stron, spód płyty, barierka z rurek; tekstura w metrach, nie rozciągnięta
    const przeslo = (A, B, L, l, co, pocz, kon) => {
      const S = daj(B.x, B.z, 6), T = daj(B.x, B.z, 7), GR = .95, u0 = (L - l) / 1.6, u1 = L / 1.6, ciem = kolor('#7f7c75');
      const pas = (K, a, b, c, d, k, v0, v1) => K.q(a, b, c, d, k, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]), P = (q, s, o, h) => { const r = s < 0 ? q.lw : q.pr; return [r[0] + q.nx * s * o, q.y + h, r[2] + q.nz * s * o]; };
      for (const s of [-1, 1]) {
        const w = (o, h) => [P(A, s, o, h), P(B, s, o, h)], [a0, b0] = w(.12, -GR), [a1, b1] = w(.12, .2), [a2, b2] = w(-.26, .2), [a3, b3] = w(-.26, -.04);
        pas(S, a0, b0, b1, a1, bet, 0, .72); pas(S, a1, b1, b2, a2, bet, .72, .95); pas(S, a2, b2, b3, a3, bet, .95, 1.1); for (const [q, t] of [[A, pocz], [B, kon]]) if (t) S.q(P(q, s, .12, -GR), P(q, s, -.26, -GR), P(q, s, -.26, .2), P(q, s, .12, .2), bet, [[0, 0], [.24, 0], [.24, .72], [0, .72]]);
        const rura = (h, g) => { const e = [[-.08 - g, h - g], [-.08 + g, h - g], [-.08 + g, h + g], [-.08 - g, h + g]].map(([o, y]) => w(o, y)); for (let i = 0; i < 4; i++) { const [a, b] = e[i], [c, d] = e[(i + 1) % 4]; T.q(a, b, d, c, st); } }; rura(1.12, .032); rura(.82, .02); rura(.52, .02);
        const n = Math.max(1, Math.round(l / co)), an = Math.atan2(B.z - A.z, B.x - A.x); for (let i = 0; i <= n; i++) { if (i === n && !kon) continue; const t = i / n, a = P(A, s, -.08, .18), b = P(B, s, -.08, .18); T.box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, an, .06, .94, .06, st); }
      }
      const [a, b, c, d] = [P(A, -1, .12, -GR), P(B, -1, .12, -GR), P(B, 1, .12, -GR), P(A, 1, .12, -GR)]; S.q(a, b, c, d, ciem, [[u0, 0], [u1, 0], [u1, 2.5], [u0, 2.5]]);
    };
    for (const d of [...drogi].sort((a, b) => b.k - a.k)) {
      const mt = d.k === 5 ? 5 : d.m, pol = d.w / 2 + (mt === 3 || mt === 4 ? .35 : .15), P = d.p, dl = mt === 4 || mt === 5 ? 7 : d.w * 2; let L = 0, pop = null, pw = null, zb = los(P[0][0]) * 5;
      for (let i = 0; i < P.length; i++) {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, [x, z, y0] = P[i], y = y0 + .012 + (5 - d.k) * .008; if (i) L += Math.hypot(x - P[i - 1][0], z - P[i - 1][1]);
        const ek = i ? i === P.length - 1 ? .12 : 0 : -.12, ex = nz * ek, ez = -nx * ek, lw = [x - nx * pol + ex, y, z - nz * pol + ez], pr = [x + nx * pol + ex, y, z + nz * pol + ez], v = L / dl + zb, most = y0 - teren(x, z) > .9 && d.k < 5;
        if (pop) {
          daj(x, z, mt).q(pop.lw, pop.pr, pr, lw, bial, [[0, pop.v], [1, pop.v], [1, v], [0, v]]);
          if (!mt && los(x * 3.7 + z) < .10) { const o0 = (los(z) - .5) * .5, sz = .10 + los(x) * .12, k = .74 + los(x + z) * .16, L2 = (p, o) => [p.x + p.nx * o * d.w, p.y + .006, p.z + p.nz * o * d.w], n = { x, z, y, nx, nz }, l = Math.hypot(x - pop.x, z - pop.z), u = zacisk((1.2 + los(z * 2) * 2.5) / l, .1, .9), w = zacisk(u * .1, 0, .2), M2 = (a, b, t) => a.map((q, j) => q + (b[j] - q) * t), kk = new THREE.Color(k, k, k), a0 = L2(pop, o0 - sz), a1 = L2(pop, o0 + sz), b0 = L2(n, o0 - sz), b1 = L2(n, o0 + sz); daj(x, z, 0).q(M2(a0, b0, w), M2(a1, b1, w), M2(a1, b1, u), M2(a0, b0, u), kk, [[.3, 0], [.62, 0], [.62, .2], [.3, .2]]); }
          if (most || pop.most) przeslo(pop, { lw, pr, x, y, z, nx, nz }, L, Math.hypot(x - pop.x, z - pop.z), d.k ? 1.9 : 2.6, !pop.pm, i === P.length - 1 || !most); // płyta, gzymsy i barierki
          else if (d.k === 0) for (const [A, B] of [[pop.lw, lw], [pop.pr, pr]]) { const T = daj(x, z, 7), up = (p, h) => [p[0], p[1] + h, p[2]]; T.q(up(A, .45), up(B, .45), up(B, .78), up(A, .78), st); T.box(B[0], B[1] - .2, B[2], 0, .1, .95, .1, st); }
          if (d.k === 0) { const F = daj(x, z, 8); for (const o of [-.42, .42, 0]) { if (!o && i % 3) continue; const q = (p, e) => [p.x + p.nx * (o * d.w + e), p.y + .012, p.z + p.nz * (o * d.w + e)], n = { x, z, y, nx, nz }; F.q(q(pop, -.08), q(pop, .08), q(n, .08), q(n, -.08), bial); } }
        }
        if (most && y0 - teren(x, z) > 3 && L - (d.fil || -99) > 32 && droga(x, z, teren(x, z) + .5).d > 1) { d.fil = L; const S = daj(x, z, 6), an = Math.atan2(nz, nx); for (const o of d.w > 7 ? [-.28, .28] : [0]) S.box(x + nx * d.w * o, teren(x, z) - 1, z + nz * d.w * o, an, 1.3, y0 - teren(x, z), 1.5, bet); S.box(x, y0 - 1.7, z, an, d.w * .8, .8, 1.7, bet); }
        pop = { lw, pr, v, most, pm: most || pop && pop.most, x, z, y, nx, nz };
      }
    }
    // łuki w narożnikach skrzyżowań i zaokrąglone końce
    for (const w of wezly) {
      if (!w.e.length || w.e.some(e => !e.k || e.b)) continue; const E = []; for (const e of w.e) { const q = wezly[e.n], l = Math.hypot(q.x - w.x, q.z - w.z) || 1; if (l > .2 && !E.some(o => o.n === e.n)) E.push({ ...e, dx: (q.x - w.x) / l, dz: (q.z - w.z) / l, a: Math.atan2(q.z - w.z, q.x - w.x) }); }
      const Y = (x, z) => { const q = droga(x, z, w.y); return Math.max(q.d < 6 ? q.y : -1e9, teren(x, z)) + .03; };
      if (E.length === 1 && E[0].k < 4 && E[0].m < 4) { const e = E[0], r = e.w / 2 + .1, S = daj(w.x, w.z, e.m), c = [w.x, w.y + .014 + (5 - e.k) * .008, w.z]; let pop = null; for (let i = 0; i <= 8; i++) { const a = e.a + 1.5708 + i * .3927, p = [w.x + Math.cos(a) * r, c[1], w.z + Math.sin(a) * r]; if (pop) S.t(c, p, pop, bial, [.5, .2], [.4, .3], [.36, .28]); pop = p; } }
      if (E.length < 3) continue; E.sort((a, b) => a.a - b.a);
      E.forEach((A, i) => {
        const B = E[(i + 1) % E.length], g = ((B.a - A.a) % 6.28319 + 6.28319) % 6.28319; if (g < .45 || g > 2.7) return; const bk = A.k > B.k ? A : B, gl = bk === A ? B : A; if (bk.k > 4 || gl.k > 3 && bk.k > 3 || gl.m > 3) return;
        const m = bk.m > 3 ? 3 : bk.m, wa = A.w / 2, wb = B.w / 2, sn = Math.sin(g), R = Math.min(bk.k < 3 ? 5 : bk.k < 4 ? 3.4 : 2.4, 6.5 * Math.tan(g / 2)), t = R / Math.tan(g / 2), qx = w.x + (wb * A.dx + wa * B.dx) / sn, qz = w.z + (wb * A.dz + wa * B.dz) / sn; if (Math.hypot(qx - w.x, qz - w.z) > 9) return;
        const hx = A.dx + B.dx, hz = A.dz + B.dz, hl = Math.hypot(hx, hz), cr = R / Math.sin(g / 2), cx = qx + hx / hl * cr, cz = qz + hz / hl * cr, a0 = Math.atan2(qz + A.dz * t - cz, qx + A.dx * t - cx); let da = Math.atan2(qz + B.dz * t - cz, qx + B.dx * t - cx) - a0; da = Math.atan2(Math.sin(da), Math.cos(da));
        const S = daj(w.x, w.z, m), cof = .35, c = [qx - hx / hl * cof, 0, qz - hz / hl * cof]; c[1] = Y(c[0], c[2]); let pop = null; const uv = p => [.5 + zacisk((p[0] - qx) * .07, -.3, .3), (p[2] - qz) * .06];
        for (let j = 0; j <= 7; j++) { const a = a0 + da * j / 7, p = [cx + Math.cos(a) * R, 0, cz + Math.sin(a) * R]; p[1] = Y(p[0], p[2]); if (pop) { const gora = (pop[2] - c[2]) * (p[0] - c[0]) - (pop[0] - c[0]) * (p[2] - c[2]) > 0, [k, l] = gora ? [pop, p] : [p, pop]; S.t(c, k, l, bial, uv(c), uv(k), uv(l)); } pop = p; }
      });
    }
    const po = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }, G = m => GRAF.zanik(m, 1500, 1900, 'alfa'), mats = N.map((n, i) => i < 6 ? G(GRAF.mat(n, { ...po, polygonOffsetFactor: -3 - (5 - i) * .3 })) : i === 6 ? GRAF.zanik(GRAF.mat('tynk'), 1500, 1900) : GRAF.zanik(Lm({}), 1500, 1900)); mats.push(G(plaski(Lm({ ...po, polygonOffsetFactor: -6, opacity: .82 }))));
    const kol = [5, 5, 5, 3, 2, 1, 0, 0, 7]; this.kDrog = []; for (const q of kaw.values()) { const g = new THREE.Group(); for (const i in q.s) { const m = new THREE.Mesh(q.s[i].geo(i < 6 || i == 8), mats[i]); m.renderOrder = kol[i]; m.receiveShadow = true; m.matrixAutoUpdate = false; g.add(m); } this.scena.add(g); this.kDrog.push({ g, x: q.x, z: q.z, r: 1900 + 453 }); }
  },
  // --- domy ---
  budujDomy() {
    const kaw = new Map(), N = ['tynk', 'cegla', 'deski', 'dachowka', 'blacha', 'gont', 'atlas', 'cien']; const daj = (x, z) => { const k = Math.floor(x / 320) + '_' + Math.floor(z / 320); if (!kaw.has(k)) kaw.set(k, { x: (Math.floor(x / 320) + .5) * 320, z: (Math.floor(z / 320) + .5) * 320, s: N.map(() => new Siatka()) }); return kaw.get(k).s; };
    const bial = kolor('#ffffff'), coko = ['#8b857b', '#77716a', '#a0917c'].map(kolor), ryn = ['#e8e8e4', '#5a4334', '#4b4e52'].map(kolor), beton = kolor('#b9b6ae'), wiezK = kolor('#6f9c8c'), gontK = kolor('#7d776e'), belka = kolor('#6a5240');
    const AT = (n, m = .012) => { const u = n % 4 / 4, v = 1 - (n >> 2) / 4; return [[u + m, v - .25 + m], [u + .25 - m, v - .25 + m], [u + .25 - m, v - m], [u + m, v - m]]; };
    const ATl = n => { const [a, b, c, d] = AT(n); return [b, a, d, c]; }; // ściany biegną od prawej do lewej, patrząc z zewnątrz
    for (const D of domy) {
      if (D.wlasny) continue; // zbudowane ręcznie w centrum.js
      const S = daj(D.x, D.z), r = n => los(D.i * 7.31 + n * 1.7), kosc = D.ty === 3 || D.ty === 4, mieszk = D.ty === 1, osp = D.ty === 5, sklep = D.ty === 6, bud = D.ty === 7, duzy = D.ty === 2;
      const W = D.wy, jW = W[0] === 2 ? 1.95 : 1.07, sm = kosc ? 2 : bud ? 1 : W[0] === 0 ? 0 : W[0] === 1 ? 1 : 2, ks = kosc ? belka : sm === 1 ? bial : new THREE.Color().setRGB(W[1] / 255, W[2] / 255, W[3] / 255, THREE.SRGBColorSpace).multiplyScalar(jW), ksD = ks.clone().multiplyScalar(.80), ksG = ks.clone().multiplyScalar(.60), dachD = r(8), kc = coko[r(3) * 3 | 0], kr = ryn[r(4) * 3 | 0], kry = [kr, kolor('#6b6d6e'), kolor('#5b3b2a')][r(15) * 3 | 0], okn = r(5) < .8 ? 0 : 2;
      const dr = droga(D.x, D.z); let drzwi = null, dN = -9;
      D.cz.forEach((b, bi) => {
        const pt = (u, y, v) => [b.x + u * b.c - v * b.s, y, b.z + u * b.s + v * b.c], w = b.w / 2, d = b.d / 2, y0 = D.gmin - .7, ev = b.ev, ri = b.ri;
        const mx = Math.max(...b.kol), barw = mx - Math.min(...b.kol) > 26, dm = kosc ? 5 : barw ? (mieszk || dachD < .6 ? 3 : 4) : mx < 105 ? (mieszk && dachD < .5 ? 3 : 4) : mieszk && mx < 165 && dachD < .4 ? 3 : 4, kd = new THREE.Color().setRGB(...(kosc ? [112, 107, 102] : b.kol).map(q => q / 255), THREE.SRGBColorSpace).multiplyScalar(kosc ? 1.5 : dm === 3 ? 1.7 : 1.35), wn = (u, v, y) => { const p = pt(u, 0, v), q = wDomu(p[0], p[2], 0, b); return q && q.b.D === D && q.b.ev > y - .4; };
        // ściany: [od,do] w układzie części, na zewnątrz n; h(u) to góra ściany
        const sciana = (A, B2, nu, nv, ha, hb, szczyt) => {
          const l = Math.hypot(B2[0] - A[0], B2[1] - A[1]); { const a1 = Math.max(D.gr + .3, ha - 1.1), b1 = Math.max(D.gr + .3, hb - 1.1); S[sm].qg(pt(A[0], y0, A[1]), pt(B2[0], y0, B2[1]), pt(B2[0], b1, B2[1]), pt(A[0], a1, A[1]), ksD, ks, [[0, y0 / 3], [l / 3, y0 / 3], [l / 3, b1 / 3], [0, a1 / 3]]); S[sm].qg(pt(A[0], a1, A[1]), pt(B2[0], b1, B2[1]), pt(B2[0], hb, B2[1]), pt(A[0], ha, A[1]), ks, szczyt ? ks : ksG, [[0, a1 / 3], [l / 3, b1 / 3], [l / 3, hb / 3], [0, ha / 3]]); }
          if (szczyt) S[sm].t(pt(A[0], ha, A[1]), pt(B2[0], hb, B2[1]), pt((A[0] + B2[0]) / 2, ri, (A[1] + B2[1]) / 2), ks, [0, ha / 3], [l / 3, hb / 3], [l / 6, ri / 3]);
          const E = (t, y, o) => pt(A[0] + (B2[0] - A[0]) * t / l + nu * o, y, A[1] + (B2[1] - A[1]) * t / l + nv * o);
          if (!bud && !(sm === 2 && !kosc)) S[0].q(E(0, y0, .04), E(l, y0, .04), E(l, D.gr + .42, .04), E(0, D.gr + .42, .04), kc, [[0, 0], [l / 2, 0], [l / 2, .4], [0, .4]]);
          const h = Math.min(ha, hb), kw = (t, y, ww, hh, n, o = .05) => S[6].q(E(t - ww / 2, y, o), E(t + ww / 2, y, o), E(t + ww / 2, y + hh, o), E(t - ww / 2, y + hh, o), n < 4 && OKNO(D.x + t, D.z + nu * 7 + nv * 3, y) || bial, ATl(n)), par = (t, y, ww) => { S[0].q(E(t - ww / 2 - .08, y, .06), E(t + ww / 2 + .08, y, .06), E(t + ww / 2 + .08, y + .02, .2), E(t - ww / 2 - .08, y + .02, .2), beton); S[0].q(E(t - ww / 2 - .08, y - .06, .2), E(t + ww / 2 + .08, y - .06, .2), E(t + ww / 2 + .08, y + .02, .2), E(t - ww / 2 - .08, y + .02, .2), beton); };
          const sr = pt((A[0] + B2[0]) / 2 + nu, 0, (A[1] + B2[1]) / 2 + nv), doDr = dr.d < 90 ? ((dr.px - b.x) * (nu * b.c - nv * b.s) + (dr.pz - b.z) * (nu * b.s + nv * b.c)) / Math.hypot(dr.px - b.x, dr.pz - b.z) : 0;
          if (l > 2.6 && !wn((A[0] + B2[0]) / 2 + nu * .5, (A[1] + B2[1]) / 2 + nv * .5, D.gr + 1) && doDr + l * .03 > dN) { dN = doDr + l * .03; drzwi = { E, l, h, sr }; }
          if (bud) { const n = Math.max(1, l / 3.4 | 0); for (let i = 0; i < n; i++) kw(l * (i + .5) / n, D.gr + 1, 1.2, 1.3, 8); return; }
          if (kosc) { const n = Math.max(1, l / 4.2 | 0); if (h - D.gr > 3.2) for (let i = 0; i < n; i++) if (!wn(A[0] + (B2[0] - A[0]) * (i + .5) / n + nu * .5, A[1] + (B2[1] - A[1]) * (i + .5) / n + nv * .5, D.gr + 3)) kw(l * (i + .5) / n, D.gr + Math.min(1.8, (h - D.gr) * .35), .95, Math.min(2.3, (h - D.gr) * .45), 9); return; }
          const gosp = !mieszk && !duzy && !osp && !sklep, n = gosp ? (l / 5 | 0) : Math.max(l > 2.4 ? 1 : 0, Math.round(l / 3.1)), pi = Math.max(1, Math.round((h - D.gr) / 2.75)); const szer = n && l / n > 3.4 ? 1.7 : 1.25;
          for (let f = 0; f < pi && f < 4; f++) for (let i = 0; i < n; i++) { const t = l * (i + .5) / n, y = D.gr + .95 + f * 2.75; if (y + 1.35 > h - .12) continue; if (r(20 + i * 3 + f * 11 + (nu + 2) * 5 + nv * 9 + bi) < (gosp ? .55 : .13)) continue; const uu = A[0] + (B2[0] - A[0]) * t / l + nu * .5, vv = A[1] + (B2[1] - A[1]) * t / l + nv * .5; if (wn(uu, vv, y + 1)) continue; const ww = gosp ? .8 : szer, hh = gosp ? .65 : 1.35; kw(t, y + (gosp ? .45 : 0), ww, hh, gosp ? 8 : okn || (r(i + f * 3 + 40) < .3 ? 1 : 0)); if (!gosp) par(t, y, ww); }
          if (szczyt && ri - Math.max(ha, hb) > 2.3 && !gosp) { const y = Math.max(ha, hb) + .25 + (h - D.gr - .4) % 2.75 * 0, m = (ri - h) > 3.2 && l > 7 ? 2 : 1; for (let i = 0; i < m; i++) { const t = l / 2 + (i - (m - 1) / 2) * 2; if (!wn(A[0] + (B2[0] - A[0]) * t / l + nu * .5, A[1] + (B2[1] - A[1]) * t / l + nv * .5, y + 1)) { kw(t, y, 1.05, 1.25, okn || 3); par(t, y, 1.05); } } }
        };
        const ty = b.t, ga = ty === 1, hv = ty === 5 ? ri : ev;
        { // przyciemnienie ziemi tuż przy ścianach
          const e = 1.25, tp = (u, v) => { const p = pt(u, 0, v); p[1] = teren(p[0], p[2]) + .035; return p; }, F = S[7]; for (const [x0, z0, x1, z1, nu, nv] of [[-w, -d, w, -d, 0, -1], [w, d, -w, d, 0, 1], [w, -d, w, d, 1, 0], [-w, d, -w, -d, -1, 0]]) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 3)), P = (t, o) => tp(x0 + (x1 - x0) * t + nu * o, z0 + (z1 - z0) * t + nv * o); for (let i = 0; i < n; i++) F.q(P(i / n, -.1), P((i + 1) / n, -.1), P((i + 1) / n, e), P(i / n, e), bial, [[.02, .5], [.02, .5], [.98, .5], [.98, .5]]); const c = tp(x1, z1), dx = (x1 - x0) / l, dz = (z1 - z0) / l, K = a => tp(x1 + (nu * Math.cos(a) + dx * Math.sin(a)) * e, z1 + (nv * Math.cos(a) + dz * Math.sin(a)) * e); for (const a of [0, .7854]) F.t(c, K(a), K(a + .7854), bial, [.06, .5], [.98, .5], [.98, .5]); }
        }
        sciana([-w, -d], [w, -d], 0, -1, ev, ev); sciana([w, d], [-w, d], 0, 1, hv, hv); sciana([w, -d], [w, d], 1, 0, ev, hv, ga); sciana([-w, d], [-w, -d], -1, 0, hv, ev, ga);
        // dach z okapem i grubością
        const T = S[dm], e = Math.min(.55, b.d * .08 + .12), sp = d > .2 ? (ri - ev) / (ty === 5 ? 2 * d : ty === 3 ? Math.min(w, d) : d) : 0, g = .17, uv = (a, l1, s0, s1) => [[a, s0], [a + l1, s0], [a + l1, s1], [a, s1]].map(q => [q[0] / 2.4, q[1] / 2.4]);
        const polac = (P, U) => { if (P.length === 4) { T.q(...P, kd, U); } else T.t(...P, kd, ...U); }, czolo = (a, c) => S[0].q([a[0], a[1] - g, a[2]], [c[0], c[1] - g, c[2]], c, a, kr);
        if (ty === 0) { const a = [[-w, -d], [w, -d], [w, d], [-w, d]].map(q => pt(q[0] * (1 + .25 / w), ev + .12, q[1] * (1 + .25 / d))); S[4].q(...a, kd, uv(0, b.w, 0, b.d)); a.forEach((q, i) => { const c = a[(i + 1) % 4]; S[0].q([q[0], q[1] - .4, q[2]], [c[0], c[1] - .4, c[2]], c, q, kr); }); }
        else if (ty === 1) { const L = Math.hypot(d + e, ri - ev + sp * e), y = ev - sp * e + g; for (const s of [-1, 1]) { const a = pt(-w - e, y, s * (d + e)), c = pt(w + e, y, s * (d + e)), k1 = pt(w + e, ri + g, 0), k2 = pt(-w - e, ri + g, 0); polac([a, c, k1, k2], uv(0, b.w + 2 * e, 0, L)); czolo(a, c); czolo(c, k1); czolo(a, k2); S[0].q([a[0], a[1] - g, a[2]], [c[0], c[1] - g, c[2]], pt(w + e, ev - .02, s * d), pt(-w - e, ev - .02, s * d), bial); } T.box(b.x, ri + g - .05, b.z, b.a, b.w + 2 * e, .11, .24, kd); if (!bud && !kosc) for (const s of [-1, 1]) { const q = pt(0, 0, s * (d + e + .05)); S[0].box(q[0], y - g - .02, q[2], b.a, b.w + 2 * e, .11, .13, kry); for (const u of bi ? [1] : [-1, 1]) { const o = pt(u * (w - .18), 0, s * (d + .08)); if (!wn(u * (w - .18), s * (d + .5), D.gr + 1)) { S[0].box(o[0], D.gmin - .1, o[2], b.a, .085, ev - D.gmin - .1, .085, kry); const p0 = pt(u * (w - .18), 0, s * (d + e / 2 + .05)); S[0].box(p0[0], ev - .32, p0[2], b.a, .08, .09, e + .1, kry); } } } }
        else if (ty === 3) { const y = ev - sp * e + g, R = Math.max(0, w - d), a = [[-w - e, -d - e], [w + e, -d - e], [w + e, d + e], [-w - e, d + e]].map(q => pt(q[0], y, q[1])), k1 = pt(-R, ri + g, 0), k2 = pt(R, ri + g, 0), L = Math.hypot(d + e, ri - ev), B2 = b.w + 2 * e, D2 = b.d + 2 * e; polac([a[0], a[1], k2, k1], [[0, 0], [B2, 0], [B2 / 2 + R, L], [B2 / 2 - R, L]].map(q => [q[0] / 2.4, q[1] / 2.4])); polac([a[2], a[3], k1, k2], [[0, 0], [B2, 0], [B2 / 2 + R, L], [B2 / 2 - R, L]].map(q => [q[0] / 2.4, q[1] / 2.4])); for (const [p, q, k] of [[a[1], a[2], k2], [a[3], a[0], k1]]) polac([p, q, k], [[0, 0], [D2 / 2.4, 0], [D2 / 4.8, L / 2.4]]); a.forEach((q, i) => czolo(q, a[(i + 1) % 4])); S[0].q(...a.map(q => [q[0], q[1] - g, q[2]]), bial); }
        else { const a = [pt(-w - e, ev - sp * e + g, -d - e), pt(w + e, ev - sp * e + g, -d - e), pt(w + e, ri + sp * e + g, d + e), pt(-w - e, ri + sp * e + g, d + e)]; polac(a, uv(0, b.w + 2 * e, 0, Math.hypot(b.d, ri - ev))); a.forEach((q, i) => czolo(q, a[(i + 1) % 4])); }
        if (ga) for (let o = 5; o < W.length; o += 6) { // lukarny z pomiaru lotniczego
          if (W[o] !== bi) continue; const f = W[o + 1], u = W[o + 2] / 100, h2 = W[o + 3] / 200, k = (ri - ev) / d, vF = Math.min(W[o + 4] / 100, d + .03), pl = ri - vF * k; let rt = Math.min(ri - .08, W[o + 5] / 100 + .3), et = Math.max(rt - h2 * .62, pl + .6); if (rt < et + .25) rt = et + h2 * .5; if (rt > ri - .02) { rt = ri - .02; et = Math.min(et, rt - .3); } if (et < pl + .35) continue;
          const vr = (ri - rt) / k, vb = Math.min(vF - .1, (ri - et) / k), Q = (a, y, v) => pt(u + a, y, f * v), o2 = .22, sl = (rt - et) / h2, ye = et - sl * o2; S[sm].q(Q(-h2, pl - .1, vF), Q(h2, pl - .1, vF), Q(h2, et, vF), Q(-h2, et, vF), ks, [[0, 0], [h2 * .66, 0], [h2 * .66, .5], [0, .5]]); S[sm].t(Q(-h2, et, vF), Q(h2, et, vF), Q(0, rt, vF), ks, [0, .5], [h2 * .66, .5], [h2 * .33, .8]);
          for (const q of [-1, 1]) { S[sm].t(Q(q * h2, pl - .1, vF), Q(q * h2, et, vF), Q(q * h2, et, vb), ks, [0, 0], [0, .5], [.6, .5]); const ze = Math.max(0, (ri - ye) / k); S[dm].q(Q(q * (h2 + o2), ye + .1, vF + .25), Q(0, rt + .1, vF + .25), Q(0, rt + .1, Math.max(0, vr - .15)), Q(q * (h2 + o2), ye + .1, Math.min(vF, ze)), kd, [[0, 0], [0, .7], [1, .7], [1, 0]]); S[0].q(Q(q * (h2 + o2), ye - .06, vF + .25), Q(0, rt - .06, vF + .25), Q(0, rt + .1, vF + .25), Q(q * (h2 + o2), ye + .1, vF + .25), kr); }
          const hO = Math.min(1.25, et - pl - .15), sO = Math.min(1.3, h2 * 1.5); if (hO > .5) { const y = et - hO - .06, a = f < 0 ? -1 : 1; S[6].q(Q(-a * sO / 2, y, vF + .05), Q(a * sO / 2, y, vF + .05), Q(a * sO / 2, y + hO, vF + .05), Q(-a * sO / 2, y + hO, vF + .05), OKNO(D.x + u, D.z + f, y, .4) || bial, AT(okn || 3)); }
        }
        if (mieszk && !bi && ty) { const u = (r(9) - .5) * w, p = pt(u, 0, d * .22), y = ri - sp * d * .22; S[1].box(p[0], y - .4, p[2], b.a, .75, ri - y + 1.25, .5, kolor('#d8cfc4')); S[0].box(p[0], ri + .85, p[2], b.a, .9, .1, .65, beton); }
      });
      if (drzwi && !kosc && !bud) { const { E, l } = drzwi, t = l * (l > 5 ? .5 + (r(11) < .5 ? -.16 : .16) : .5), kw = (t, y, ww, hh, n, o = .07) => S[6].q(E(t - ww / 2, y, o), E(t + ww / 2, y, o), E(t + ww / 2, y + hh, o), E(t - ww / 2, y + hh, o), bial, ATl(n)); if (osp) { const n = Math.max(1, Math.min(4, l / 4.6 | 0)); for (let i = 0; i < n; i++) kw(l * (i + .5) / n, D.gr, 3.5, 3.2, 11); kw(l / 2, D.gr + 3.45, Math.min(l * .7, 7), .7, 13); } else if (sklep) { kw(l / 2, D.gr + .05, Math.min(4.5, l * .7), 2.2, 10); kw(l / 2, D.gr + 2.4, Math.min(5, l * .75), .75, 12); } else if (mieszk || duzy) { kw(t, D.gr + .12, 1.15, 2.1, r(12) < .55 ? 4 : 5); const a = E(t, 0, .7), an = Math.atan2(E(l, 0, 0)[2] - E(0, 0, 0)[2], E(l, 0, 0)[0] - E(0, 0, 0)[0]); S[0].box(a[0], D.gr - .5, a[2], an, 1.7, .62, 1.3, beton); if (r(13) < .5) S[4].box(E(t, 0, .6)[0], D.gr + 2.45, E(t, 0, .6)[2], an, 1.9, .1, 1.2, kr); if (l > 9 && r(14) < .35) kw(t < l / 2 ? l - 1.9 : 1.9, D.gr, 2.5, 2.15, 6); } else kw(l / 2, D.gr, Math.min(2.9, l * .6), Math.min(2.5, drzwi.h - D.gr - .15), r(12) < .7 ? 7 : 6); }
    }
    for (const [x, z, top, kosc] of M.wieze) { // wieże kościołów z pomierzoną wysokością
      const S = daj(x, z), y = teren(x, z), h = top - y, p = kosc > 1 ? 2.5 : .8, tr = y + h * (kosc > 1 ? .56 : .6), dom = wDomu(x, z, 2), a = dom ? dom.b.a : 0; S[2].box(x, y, z, a, p * 2, tr - y, p * 2, belka); const P = (u, v, yy) => [x + u * Math.cos(a) - v * Math.sin(a), yy, z + u * Math.sin(a) + v * Math.cos(a)], pr = [[1.25, 0], [1.12, .12], [.62, .3], [.72, .44], [.6, .56], [.2, .68], [.06, 1]]; for (let i = 1; i < pr.length; i++) for (let j = 0; j < 8; j++) { const q = (o, jj) => P(Math.cos(jj * .7854 + .39) * o[0] * p, Math.sin(jj * .7854 + .39) * o[0] * p, tr + (top - tr) * o[1]); S[4].q(q(pr[i - 1], j), q(pr[i - 1], j + 1), q(pr[i], j + 1), q(pr[i], j), kosc > 1 ? wiezK : gontK); } const zl = kolor('#caa64a'); S[0].box(x, top, z, a, .09, 1.7, .09, zl); S[0].box(x, top + 1, z, a, .8, .09, .09, zl);
      if (kosc > 1) for (let i = 0; i < 4; i++) { const c = Math.cos(i * 1.5708), s = Math.sin(i * 1.5708), Q = (u, yy) => P(c * (p + .04) - s * u, s * (p + .04) + c * u, yy); S[6].q(Q(-.6, tr - 2.6), Q(.6, tr - 2.6), Q(.6, tr - .7), Q(-.6, tr - .7), bial, AT(9)); }
    }
    { const m = MIEJSCA.paczkomat, d = droga(m.x, m.z), S = daj(m.x, m.z), y = grunt(m.x, m.z), a = Math.atan2(d.pz - m.z, d.px - m.x) + 1.5708; S[0].box(m.x, y, m.z, a, 3.4, 2.2, .65, kolor('#d9d7d0')); const c = Math.cos(a), s = Math.sin(a), P = (u, h, o) => [m.x + u * c - o * s, y + h, m.z + u * s + o * c]; for (const o of [-.34, .34]) S[6].q(P(-1.7, .05, o), P(1.7, .05, o), P(1.7, 2.2, o), P(-1.7, 2.2, o), bial, AT(15)); }
    for (const [x, z, h] of M.tablice) { const S = daj(x, z), y = teren(x, z), c = Math.cos(h), s = Math.sin(h), P = (u, v, o) => [x + u * c + o * s, y + v, z - u * s + o * c]; for (const u of [-.6, .6]) S[0].box(...P(u, 0, 0), 0, .06, 2.3, .06, kolor('#9aa0a4')); S[6].q(P(-.95, 1.75, .05), P(.95, 1.75, .05), P(.95, 2.3, .05), P(-.95, 2.3, .05), bial, AT(14)); S[0].q(P(-.95, 1.75, .03), P(.95, 1.75, .03), P(.95, 2.3, .03), P(-.95, 2.3, .03), kolor('#8a8f92')); }
    const ac = ATLAS(), at = tex(ac, false), am = GRAF.maska(ac), an = GRAF.normalne(ac, 1.5), sr = plotno(4, 4, g => { g.imageSmoothingQuality = 'high'; for (let i = 0; i < 16; i++) { const q = plotno(16, 16, h => h.drawImage(ac, i % 4 * 256, (i >> 2) * 256, 256, 256, 0, 0, 16, 16)), d = q.getContext('2d').getImageData(0, 0, 16, 16).data; let a = 0, b = 0, c = 0; for (let k = 0; k < 1024; k += 4) { a += d[k]; b += d[k + 1]; c += d[k + 2]; } g.fillStyle = `rgb(${a / 256 | 0},${b / 256 | 0},${c / 256 | 0})`; g.fillRect(i % 4, i >> 2, 1, 1); } }).getContext('2d').getImageData(0, 0, 4, 4).data, KA = [...Array(16)].map((_, i) => new THREE.Color().setRGB(sr[i * 4] / 255, sr[i * 4 + 1] / 255, sr[i * 4 + 2] / 255, THREE.SRGBColorSpace));
    const cie = tex(plotno(64, 4, (g, w, h) => { for (let x = 0; x < w; x++) { const t = 1 - x / w; g.fillStyle = `rgba(16,15,11,${(t * t * .62).toFixed(3)})`; g.fillRect(x, 0, 1, h); } }), false), O1 = 560, O2 = 700, robM = (n, i) => i === 7 ? plaski(Lm({ map: cie, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -10 })) : i === 6 ? GRAF.lsni({ map: at, specularMap: am, normalMap: an, reflectivity: .8, shininess: 70, specular: '#888', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, .30) : GRAF.mat(n), mats = N.map(robM), matz = N.map((n, i) => i === 7 ? GRAF.zanik(robM(n, i), 160, 260, 'alfa') : GRAF.zanik(robM(n, i), O1, O2));
    this.matDal = GRAF.zanik(GRAF.zanik(Lm({}), O1, O2, 'rosnie'), 3700, 4300); this.kDom = [];
    for (const q of kaw.values()) {
      const g = new THREE.Group(); q.s.forEach((s, i) => { if (!s.p.length) return; const m = new THREE.Mesh(s.geo(i === 7), mats[i]); m.castShadow = i < 6; m.receiveShadow = i < 7; m.matrixAutoUpdate = false; if (i === 7) { m.renderOrder = 6; m.material = matz[7]; g.cien = m; } else m.userData.p = [mats[i], matz[i]]; g.add(m); }); this.scena.add(g);
      const f = new Siatka(), KS = [.84, 1, .66, .66, .60, .66]; q.s.forEach((s, i) => { if (i === 7) return; if (i === 6) { for (let o = 0; o < s.p.length; o += 9) { const p = s.p, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2]; let nx = ay * bz - az * by, nz = ax * by - ay * bx; const l = Math.hypot(nx, nz) || 1, e = .22, j = (o / 9) & 1 ? -1 : 1; const w = wDomu((p[o] + p[o + 3] + p[o + 6]) / 3 + nx / l * .6, (p[o + 2] + p[o + 5] + p[o + 8]) / 3 + nz / l * .6, 0) ? -1 : 1; for (let k = 0; k < 9; k += 3) f.p.push(p[o + k] + nx / l * e * w, p[o + k + 1], p[o + k + 2] + nz / l * e * w); const u = o / 9 * 6, c = KA[zacisk(Math.floor(1 / 1 * 4 * (1 - (s.u[u + 1] + s.u[u + 3] + s.u[u + 5]) / 3)), 0, 3) * 4 + zacisk(Math.floor((s.u[u] + s.u[u + 2] + s.u[u + 4]) / 3 * 4), 0, 3)]; for (let k = 0; k < 3; k++) { f.u.push(0, 0); f.c.push(c.r, c.g, c.b); } } return; } const k = KS[i], c = i === 1 ? [.36, .115, .065] : [k, k, k]; for (const v of s.p) f.p.push(v); for (const v of s.u) f.u.push(v); for (let n = 0; n < s.c.length; n++) f.c.push(s.c[n] * c[n % 3]); });
      const dm = new THREE.Mesh(f.geo(), this.matDal); dm.matrixAutoUpdate = false; dm.visible = false; this.scena.add(dm); this.kDom.push({ g, dm, x: q.x, z: q.z, r: O2 + 227, pl: O1 - 227, od: O1 - 227, rd: 4300 + 227 });
    }
  },
  budujDrzewa() { DRZ.start(this.scena, R); TRAWA.start(this.scena, this.texCalosc); ZDZBLA.start(this.scena, this.texCalosc); },
  // --- woda, słupy, przewody, kapliczki ---
  budujResztę() {
    const w = new Siatka(), kw = kolor('#fff'); for (const r of M.woda) { // lustro wody leży w najniższym miejscu koryta, a brzeg wyznacza teren
      const pol = r[0] / 20 * 1.35 + .15, Q = []; for (let i = 1; i + 3 < r.length; i += 2) { const ax = r[i] / 10, az = r[i + 1] / 10, bx = r[i + 2] / 10, bz = r[i + 3] / 10, l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / 2.2)); for (let j = i > 1 ? 1 : 0; j <= n; j++) Q.push([ax + (bx - ax) * j / n, az + (bz - az) * j / n]); }
      const K = Q.map(([x, z], i) => { const a = Q[Math.max(0, i - 2)], b = Q[Math.min(Q.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; let o = 0, m = teren(x, z) - .05; for (const q of [-2.4, -1.2, 1.2, 2.4]) { const t = teren(x + nx * q, z + nz * q) + Math.abs(q) * .03; if (t < m) { m = t; o = q; } } return { x, z, nx, nz, o }; });
      const sr = (i, f) => { let s = 0, n = 0; for (let j = Math.max(0, i - 2); j <= Math.min(K.length - 1, i + 2); j++) { s += f(K[j]); n++; } return s / n; }; K.forEach((k, i) => { const o = sr(i, q => q.o); k.X = k.x + k.nx * o; k.Z = k.z + k.nz * o; k.t = teren(k.X, k.Z); }); { const q = K.length - 1, wd = K.length && K[0].t < K[q].t ? K : [...K].reverse(); let y = -1e9; for (const k of wd) { y = k.y = Math.min(Math.max(y, k.t), k.t + .85); } } // garb w korycie spiętrza wodę w górę potoku
      let pop = null, L = 0; K.forEach((k, i) => { const y = Math.max(sr(i, q => q.y), k.y) + .16, a = [k.X - k.nx * pol, y, k.Z - k.nz * pol], b = [k.X + k.nx * pol, y, k.Z + k.nz * pol]; if (pop) { L += Math.hypot(k.X - pop.k.X, k.Z - pop.k.Z); w.q(pop.a, pop.b, b, a, kw, [[0, pop.L / 5], [1, pop.L / 5], [1, L / 5], [0, L / 5]]); } pop = { a, b, k, L }; }); }
    const wt = tex(plotno(128, 512, (c, a, b) => { c.fillStyle = '#4b4a3d'; c.fillRect(0, 0, a, b); const plam = (n, f, sx, sy, al) => { for (let i = 0; i < n; i++) { const x = Math.random() * a, y = Math.random() * b, q = .5 + Math.random(), k = f(Math.random()); for (const Y of [y - b, y, y + b]) { c.globalAlpha = al * (.4 + Math.random() * .6); c.fillStyle = k; c.beginPath(); c.ellipse(x, Y, sx * q, sy * q, 0, 0, 7); c.fill(); } } };
      plam(260, r => `rgb(${58 + r * 46 | 0},${56 + r * 40 | 0},${44 + r * 34 | 0})`, 3.2, 4, .5); plam(90, r => `rgb(${104 + r * 40 | 0},${98 + r * 36 | 0},${82 + r * 32 | 0})`, 1.8, 2.2, .45); plam(120, () => '#2c3430', 4, 26, .16); plam(150, r => r < .5 ? '#9fb2b4' : '#b4c0c0', .8, 11, .12); c.globalAlpha = 1;
      c.globalCompositeOperation = 'destination-in'; const q = c.createLinearGradient(0, 0, a, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.16, 'rgba(0,0,0,.72)'); q.addColorStop(.5, 'rgba(0,0,0,.93)'); q.addColorStop(.84, 'rgba(0,0,0,.72)'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(0, 0, a, b); })); this.wodaT = wt; const wm = new THREE.Mesh(w.geo(true), plaski(GRAF.lsni({ map: wt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, reflectivity: .34, shininess: 90, specular: '#777' }, .12))); wm.renderOrder = 1; this.scena.add(wm);
    const S = new Siatka(), bt = kolor('#a9a69e'), dr = kolor('#6e5a45'), izo = kolor('#5a3a2c'), st = kolor('#8f9599'), LN = [], sek = new Map(), dajS = (x, z) => { const a = Math.floor(x / 480), b = Math.floor(z / 480), k = a + '_' + b; if (!sek.has(k)) sek.set(k, { x: (a + .5) * 480, z: (b + .5) * 480, S: new Siatka(), L: [] }); return sek.get(k); }, drut = (a, b, zw, LN) => { let p = a; for (let i = 1; i <= 8; i++) { const t = i / 8, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - zw * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; LN.push(...p, ...q); p = q; } };
    for (const [ty, ...p] of M.linie) { let pop = null; for (let i = 0; i < p.length; i += 2) { const x = p[i] / 10, z = p[i + 1] / 10, y = teren(x, z), j = Math.min(p.length - 4, i), a = Math.atan2(p[j + 3] - p[j + 1], p[j + 2] - p[j]) + 1.5708, c = Math.cos(a), s = Math.sin(a); let zacz; if (ty) { const h = 28; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const A = (f, o) => [x + (u * c - v * s) * o, y + h * f, z + (u * s + v * c) * o], F = [[0, 2.6], [.3, 1.6], [.6, .9], [1, .3]]; for (let k = 1; k < 4; k++) { const [f0, o0] = F[k - 1], [f1, o1] = F[k], P = A(f0, o0), Q = A(f1, o1); if (k === 1) zaw(P[0], P[2], a, .5, .5, y, y + 9); S.q(P, [P[0] + .16, P[1], P[2] + .16], [Q[0] + .12, Q[1], Q[2] + .12], Q, st); const B = [x + (-v * c - u * s) * o1, y + h * f1, z + (-v * s + u * c) * o1]; S.q(P, [P[0], P[1] + .14, P[2]], [B[0], B[1] + .14, B[2]], B, st); } } for (const f of [.62, .78, .92]) S.box(x, y + h * f, z, a, 8.4, .25, .3, st); zacz = [[-4, .6], [4, .6], [-4, .76], [4, .76], [-4, .9], [4, .9]].map(([o, f]) => [x + c * o, y + h * f, z + s * o]); } else { const S = dajS(x, z).S; zaw(x, z, a, .24, .3, y, y + 9); S.box(x, y - .3, z, a, .24, 10.3, .3, bt); S.box(x, y + 9.4, z, a, 2, .12, .12, st); for (const o of [-.9, 0, .9]) S.box(x + c * o, y + 9.5 + (o ? 0 : .5), z + s * o, a, .09, .25, .09, izo); zacz = [-.9, 0, .9].map(o => [x + c * o, y + 9.75 + (o ? 0 : .5), z + s * o]); } if (pop) zacz.forEach((q, k) => drut(pop[k], q, Math.hypot(q[0] - pop[k][0], q[2] - pop[k][2]) * .02, ty ? LN : dajS(x, z).L)); pop = zacz; } }
    // słupy niskiego napięcia: brak ich w danych, więc rozstawiam typowo wzdłuż dróg między domami
    for (const d of drogi) if (!d.glowna && (d.k === 1 || d.k === 2)) { let r = 22, pop = null; const str = los(d.p[0][0]) < .5 ? 1 : -1; for (let i = 1; i < d.p.length; i++) { const [a, b] = d.p[i - 1], [c, e] = d.p[i], l = Math.hypot(c - a, e - b); while (r < l) { const o = (d.w / 2 + 1.7) * str, x = a + (c - a) * r / l - (e - b) / l * o, z = b + (e - b) * r / l + (c - a) / l * o; r += 41; let dom = false; for (let p = -1; p < 2 && !dom; p++) for (let q = -1; q < 2; q++) if (dSiatka.get(klucz(x + p * SK, z + q * SK))) { dom = true; break; } if (!dom || droga(x, z).d < 1 || wDomu(x, z, .6)) { if (!dom) pop = null; continue; } const y = teren(x, z), an = Math.atan2(e - b, c - a) + 1.5708, { S, L } = dajS(x, z); zaw(x, z, an, .2, .22, y, y + 8); S.box(x, y - .3, z, an, .2, 8.6, .22, los(x) < .6 ? bt : dr); const q = [0, 1, 2, 3].map(k => [x, y + 8.1 - k * .28, z]); if (pop) q.forEach((g, k) => drut(pop[k], g, .55, L)); pop = q; if (los(z) < .3) { S.box(x - Math.sin(an) * 0, y + 7.2, z, an, 1.6, .06, .06, st); S.box(x + Math.cos(an) * -.9 * str, y + 7.15, z + Math.sin(an) * -.9 * str, an, .5, .1, .2, bt); LAMPY.push([x + Math.cos(an) * -.9 * str, y + 7.1, z + Math.sin(an) * -.9 * str, .85]); } } r -= l; } }
    for (const [x, z] of M.kapliczki) { const S = dajS(x, z).S, y = teren(x, z), d = droga(x, z), a = Math.atan2(d.pz - z, d.px - x) + 1.5708; if (los(x) < .5) { zaw(x, z, a, .9, .9, y, y + 2.3); S.box(x, y - .2, z, a, .9, 1.4, .9, kolor('#d8d2c4')); S.box(x, y + 1.2, z, a, .7, 1.1, .7, kolor('#ece7da')); S.box(x, y + 2.3, z, a, .95, .12, .95, kolor('#7d4230')); S.box(x, y + 2.4, z, a, .07, .6, .07, dr); } else { zaw(x, z, a, .5, .5, y, y + 3); S.box(x, y - .2, z, a, .5, .7, .5, bt); S.box(x, y, z, a, .16, 3.6, .16, dr); S.box(x, y + 2.7, z, a, 1.5, .16, .16, dr); } }
    for (const [x, z, h] of M.maszty) { const y = teren(x, z); zaw(x, z, 0, 1.52, 1.52, y, y + h); for (let i = 0; i < 4; i++) S.box(x + (i & 1 ? .7 : -.7), y, z + (i & 2 ? .7 : -.7), 0, .12, h, .12, i % 2 ? st : kolor('#b8382c')); for (let k = 1; k < h / 3; k++) S.box(x, y + k * 3, z, 0, 1.5, .08, 1.5, st); }
    const ms = Lm({}), msz = GRAF.zanik(Lm({}), 900, 1150), LB = o => new THREE.LineBasicMaterial({ color: '#33373a', transparent: true, opacity: o }), lz = GRAF.zanik(LB(.65), 500, 1000, 'alfa'), linie = (L, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); return new THREE.LineSegments(g, o > .5 ? lz : LB(o)); }; this.scena.add(new THREE.Mesh(S.geo(), ms), linie(LN, .4));
    this.kSl = []; for (const q of sek.values()) { const g = new THREE.Group(); if (q.S.p.length) { const m = new THREE.Mesh(q.S.geo(), msz); m.castShadow = true; g.add(m); } if (q.L.length) g.add(linie(q.L, .65)); this.scena.add(g); this.kSl.push({ g, x: q.x, z: q.z, r: 1150 + 340 }); }
  },
  klatka: 0,
  aktualizuj(kam, dt, start) {
    const { x, z } = kam.position; GRAF.uK.value.copy(kam.position); GRAF.uT.value += dt; this.niebo.material.uniforms.t.value += dt; this.wodaT.offset.y -= dt * .25; this.klatka++; for (let i = this.paski.length > 3 || !trwa ? 3 : 1; i > 0; i--) this.pasek();
    for (const m of this.nowe) m.uF.value = start ? 1 : Math.min(1, m.uF.value + dt * .9); if (this.nowe.length) this.nowe = this.nowe.filter(m => m.uF.value < 1);
    this.budz = start ? 9999 : 6; if (start || this.klatka % 6 === 0) {
      for (const n of this.korzenie) this.idzT(n, x, z); this.aktKafle(x, z);
      for (const L of [this.kDrog, this.kDom, this.kSl]) for (const q of L) { const d = Math.hypot(q.x - x, q.z - z); q.g.visible = d < q.r; if (q.dm) { q.dm.visible = d > q.od && d < q.rd; if (q.g.cien) q.g.cien.visible = d < 487; } if (q.pl) { const k = d < q.pl ? 0 : 1; if (q.k !== k) { q.k = k; for (const m of q.g.children) if (m.userData.p) m.material = m.userData.p[k]; } } }
    }
    DRZ.akt(x, z, start); TRAWA.akt(x, z, start); ZDZBLA.akt(x, z, start);
  }
};

const MS = 4;
function rysujMape() {
  const c = document.createElement('canvas'); c.width = (X1 - X0) / MS; c.height = (Z1 - Z0) / MS; const g = c.getContext('2d'); g.drawImage(Swiat.texCalosc.image, 0, 0, c.width, c.height); g.fillStyle = 'rgba(255,255,240,.16)'; g.fillRect(0, 0, c.width, c.height);
  const X = x => (x - X0) / MS, Z = z => (z - Z0) / MS, linia = (p, k, w) => { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); p.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.stroke(); }; g.lineJoin = g.lineCap = 'round';
  for (const k of [5, 4, 3, 2, 1, 0]) for (const d of drogi) if (d.k === k) linia(d.p, ['#f08a24', '#ffe27a', '#fff', '#f2efe6', 'rgba(214,184,132,.75)', 'rgba(214,184,132,.6)'][k], [4.5, 3.4, 2.4, 1.7, 1, .8][k]);
  const br = []; for (let i = 0; i < M.granica.length; i += 2) br.push([M.granica[i], M.granica[i + 1]]); g.setLineDash([9, 6]); linia(br, '#fff', 2); g.setLineDash([]); return c;
}
