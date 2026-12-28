'use strict';
// Ludzie: model ze skórą na szkielecie, pozy liczone na żywo (ręce i nogi same dosięgają celu).
const LUDZIE = (() => {
  const V = THREE.Vector3, Q = THREE.Quaternion, E = new THREE.Euler(0, 0, 0, 'YXZ'), S2 = Math.SQRT1_2, M4 = new THREE.Matrix4();
  const lim = (v, a, b) => Math.min(Math.max(v, a), b), PI = Math.PI, gl = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  let SZ = null, KO, ST, NR = {}; const MO = {};
  const baj = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
  const geo = c => { const g = new THREE.BufferGeometry(), p = baj(c.p, Int16Array), P = new Float32Array(p.length), a = baj(c.ao, Uint8Array), A = new Uint8Array(a.length * 3); for (let i = 0; i < p.length; i++) P[i] = p[i] / 16000; for (let i = 0; i < a.length; i++) A[i * 3] = A[i * 3 + 1] = A[i * 3 + 2] = a[i]; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const n0 = baj(c.nn, Int8Array), N = new Float32Array(n0.length); for (let i = 0; i < N.length; i++) N[i] = n0[i] / 127; g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(baj(c.uv, Uint16Array), 2, true)); g.setAttribute('color', new THREE.BufferAttribute(A, 3, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(baj(c.wi, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(baj(c.ww, Uint8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(baj(c.f, Uint16Array), 1)); return g; };
  const teks = async n => { const map = await new THREE.TextureLoader().loadAsync('ludzie/' + n + '.jpg'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return map; }, j = async n => (await fetch('ludzie/' + n)).json();
  // warianty: ta sama bryła w innym ubraniu, np. { chlop: ['', '_b'] }
  async function wczytajWies(w) { await Promise.all(Object.keys(w).map(async n => { const d = await j(n + '.json'), a = ubranie(geo(d.blisko), n), b = ubranie(geo(d.daleko), n); await Promise.all(w[n].map(async q => { MO[n + q] = { cialo: a, dal: b, map: await teks(n + q) }; })); })); }
  // końce palców przypięte omyłkowo do dłoni zostawały w miejscu, gdy pięść się zaciskała (kolce); trafiają do ostatnich paliczków
  function palce(g) { const p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, S2 = Math.SQRT1_2, J = SZ.st.dlonL; for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)); if (x < .55) continue; const u = (x - p.getY(i) - J[0] + J[1]) * S2; if (u < .095 || u < .115 && p.getZ(i) - J[2] > .05) continue; const k = p.getX(i) > 0 ? 'L' : 'P', z = NR['dlon' + k], d = NR[(u < .115 ? 'palce' : 'palce2') + k]; for (let j = 0; j < 4; j++) if (si.getComponent(i, j) === z && sw.getComponent(i, j) > 0) si.setComponent(i, j, d); } si.needsUpdate = true; return g; }
  // punkt przy dłoni w pozie wyjściowej; u: wzdłuż palców, n: grzbiet (+) i wnętrze (-), t: w stronę kciuka
  const naDloni = (z, u, n, t) => { const J = SZ.st.dlonL; return new V(z * (J[0] + (u + n) * S2), J[1] + (n - u) * S2, J[2] + t); };
  // prawa dłoń gracza: środkowy palec odcięty od reszty i zaślepiony po bokach, kciuk na własnej kości
  function srodkowy(g) {
    const J = SZ.st.dlonL, U0 = .084, T0 = 0, T1 = .0222, A = g.attributes, n0 = A.position.count, K = { ...NR }, W = {}; for (const [k, w] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['skinIndex', 4], ['skinWeight', 4]]) W[k] = { a: Array.from(A[k].array), w, n: A[k].normalized, T: A[k].array.constructor };
    const u = i => (-W.position.a[i * 3] - W.position.a[i * 3 + 1] - J[0] + J[1]) * S2, t = i => W.position.a[i * 3 + 2] - J[2], dl = i => W.position.a[i * 3] < -.45, I = Array.from(g.index.array), M = [], R = [], P0 = W.position.a;
    // który to palec: osobne paliczki rozpoznaje po spójności, a wspólną nasadę dzieli po drodze liczonej głównie w poprzek dłoni
    const zl = [], ZL = new Map(); for (let i = 0; i < n0; i++) { const k = dl(i) && P0.slice(i * 3, i * 3 + 3).map(q => Math.round(q * 8000)).join(); if (!k) { zl.push(i); continue; } if (!ZL.has(k)) ZL.set(k, i); zl.push(ZL.get(k)); }
    const N = new Map(), kol = []; for (let i = 0; i < I.length; i += 3) for (let j = 0; j < 3; j++) { const a = zl[I[i + j]], b = zl[I[i + (j + 1) % 3]]; if (a === b || !dl(a) || !dl(b) || u(a) < U0 - .012 || u(b) < U0 - .012 || t(a) > .05 || t(b) > .05) continue; for (const [x, y] of [[a, b], [b, a]]) { if (!N.has(x)) N.set(x, []); N.get(x).push(y); } }
    const kos0 = new Map(), et = new Map(); for (const i of N.keys()) if (u(i) > .145) { kos0.set(i, 0); et.set(i, t(i) > T0 && t(i) < T1 ? 1 : t(i) < T0 ? 0 : 2); kol.push(i); }
    while (kol.length) { let m = 0; for (let i = 1; i < kol.length; i++) if (kos0.get(kol[i]) < kos0.get(kol[m])) m = i; const a = kol.splice(m, 1)[0]; for (const b of N.get(a)) { const k = kos0.get(a) + Math.abs(t(a) - t(b)) * 8 + Math.abs(u(a) - u(b)) * .4 + .0002; if (k < (kos0.get(b) ?? 1e9) - 1e-9) { if (!kol.includes(b)) kol.push(b); kos0.set(b, k); et.set(b, et.get(a)); } } }
    for (let i = 0; i < I.length; i += 3) { const q = [I[i], I[i + 1], I[i + 2]]; let m = q.every(dl); if (m) { const a = (u(q[0]) + u(q[1]) + u(q[2])) / 3; m = a > U0 && q.filter(i => et.get(zl[i]) === 1).length > 1; } (m ? M : R).push(q); }
    const kopia = i => { for (const k in W) { const { a, w } = W[k]; for (let j = 0; j < w; j++) a.push(a[i * w + j]); } return W.position.a.length / 3 - 1; };
    const kos = (i, z, d) => { for (let j = 0; j < 4; j++) if (W.skinIndex.a[i * 4 + j] === z) W.skinIndex.a[i * 4 + j] = d; }, wR = new Set(R.flat()), no = new Map(); for (const i of new Set(M.flat())) no.set(i, wR.has(i) ? kopia(i) : i);
    // brzegi cięcia: krawędzie, które ma tylko jedna strona
    const kr = new Map(); for (const q of M) for (let j = 0; j < 3; j++) { const a = q[j], b = q[(j + 1) % 3], A1 = zl[a], B1 = zl[b]; kr.has(B1 + ',' + A1) ? kr.delete(B1 + ',' + A1) : kr.set(A1 + ',' + B1, [a, b]); }
    const boki = [[], []]; for (const [a, b] of kr.values()) if (u(a) > U0 + .006 || u(b) > U0 + .006) boki[(t(a) + t(b)) / 2 > (T0 + T1) / 2 ? 1 : 0].push([a, b]);
    const nM = M.map(q => q.map(i => no.get(i))), nR = R.slice(), ust = (i, z, z1) => { W.normal.a[i * 3] = W.normal.a[i * 3 + 1] = 0; W.normal.a[i * 3 + 2] = z; };
    boki.forEach((E, b) => { if (!E.length) return; const z = b ? 1 : -1, sr = [0, 0, 0]; for (const [a, c] of E) for (let j = 0; j < 3; j++) sr[j] += (W.position.a[a * 3 + j] + W.position.a[c * 3 + j]) / 2 / E.length;
      for (const mid of [true, false]) { const m = new Map(), v = i => { if (!m.has(i)) { const k = kopia(i); ust(k, mid ? z : -z); if (mid) { kos(k, K.palceP, K.srodP); kos(k, K.palce2P, K.srod2P); } m.set(i, k); } return m.get(i); }, s = kopia(E[0][0]); for (let j = 0; j < 3; j++) W.position.a[s * 3 + j] = sr[j]; ust(s, mid ? z : -z); for (let j = 0; j < 4; j++) { W.skinIndex.a[s * 4 + j] = j ? 0 : mid ? K.srodP : K.palceP; W.skinWeight.a[s * 4 + j] = j ? 0 : 255; } for (const [a, c] of E) (mid ? nM : nR).push(mid ? [v(c), v(a), s] : [v(a), v(c), s]); } });
    for (const i of no.values()) { kos(i, K.palceP, K.srodP); kos(i, K.palce2P, K.srod2P); }
    for (let i = 0; i < n0; i++) if (dl(i)) { const w = gl(.036, .056, t(i)) * gl(.012, .04, u(i)) * (1 - gl(.112, .118, u(i))); if (w < .01) continue; const q = W.skinWeight.a, o = i * 4; let mi = 0; for (let j = 1; j < 4; j++) if (q[o + j] < q[o + mi]) mi = j; for (let j = 0; j < 4; j++) q[o + j] = Math.round(q[o + j] * (1 - w)); q[o + mi] = Math.round(255 * w); W.skinIndex.a[o + mi] = K.kciukP; }
    // wygładzenie ząbków po cięciu: brzegi palców równane do płaszczyzn między nimi
    const mV = new Set(nM.flat()), zP = (i, d) => { W.position.a[i * 3 + 2] = J[2] + d; }; for (const i of mV) { const x = gl(U0 + .004, U0 + .016, u(i)), d = lim(t(i), T0 + .0012, T1 - .0012); zP(i, t(i) + (d - t(i)) * x); }
    const o = new THREE.BufferGeometry(); for (const k in W) o.setAttribute(k, new THREE.BufferAttribute(new W[k].T(W[k].a), W[k].w, W[k].n)); o.setIndex([...nR, ...nM].flat()); return o;
  }
  async function wczytaj(kto) {
    if (!SZ) { await GLOWY.wczytaj(); SZ = await j('szkielet.json'); KO = SZ.kosci; ST = KO.map(k => new V(...SZ.st[k])); KO.push('srodP', 'srod2P', 'kciukP'); ST.push(ST[KO.indexOf('palceP')].clone(), ST[KO.indexOf('palce2P')].clone(), naDloni(-1, .045, -.012, .036)); KO.forEach((k, i) => NR[k] = i); }
    await Promise.all(kto.map(async n => {
      const [d, map] = await Promise.all([j(n + '.json'), teks(n)]);
      MO[n] = { cialo: n === 'gracz' ? srodkowy(palce(geo(d.cialo))) : palce(geo(d.cialo)), glowa: geo(d.glowa), map };
    }));
  }
  // pozycja = nazwane liczby; każda pora ruchu wypełnia cel, a postać płynnie do niego dochodzi
  // długość dwóch kroków przy danej prędkości: kto idzie wolniej, stawia krótsze kroki
  const KROK = (v, s = 1) => { const b = gl(2.3, 3.8, v); return Math.max(.35, 1.17 * Math.pow(Math.max(v, .05), .55) * s) * (1 - b) + 2.38 * b; };
  // ---------- twarze: tułów ze wspólnego modelu, a głowa osobno wyrzeźbiona (glowy.js); do tego własna fryzura, zarost i czapka ----------
  const nrT = {}; const KTO = n => /^(babcia|dziadek)/.test(n) ? { st: 1, k: n[0] === 'b' } : /^(mloda|kobieta)/.test(n) ? { k: 1, mlo: n[1] === 'l' } : /^(chlopiec|dziewczynka)/.test(n) ? { dz: 1, k: n[0] === 'd' } : { m: 1, mlo: /^mlody/.test(n), ks: /^ksiadz/.test(n) };
  const rej = (u, v) => { const w = 1 - v; return w < .322 ? 1 : w < .68 ? u < .371 ? 2 : u < .871 ? 3 : 4 : u < .322 ? 5 : u < .674 && w < .835 ? 6 : u < .84 ? w < .825 ? 7 : 8 : 9; }; // 1 góra ubrania, 3 twarz, 6 czapka, 8 włosy, 9 oczy i usta w środku
  function ubranie(g, n) { // koszula odsunięta od spodni, bez ciemnych plam i bez gołego boku (w teksturze skóra rękawa trafiała też na tułów)
    const p = g.attributes.position, nn = g.attributes.normal, t = g.attributes.uv, c = g.attributes.color, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, kr = /^(chlop|mloda|chlopiec|dziewczynka)$/.test(n);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); if (rej(t.getX(i), t.getY(i)) !== 1) continue; let tl = 0; for (let j = 0; j < 4; j++) if (si.getComponent(i, j) < 4) tl += sw.getComponent(i, j);
      if (tl > .5) { const a = Math.max(c.getX(i), .72); c.setXYZ(i, a, a, a); if (kr) { const X = t.getX(i) * 512, Y = (1 - t.getY(i)) * 512, C = Math.round(X / 250) * 250, m = 99 - .87 * Math.abs(Y - 90), d = X - C; if (Math.abs(d) < m) t.setX(i, (C + (d < 0 ? -m : m)) / 512); } }
      if (Math.abs(x) > .27 || y > 1.36) continue; const w = .017 * (1 - gl(1.20, 1.36, y)); p.setXYZ(i, x + nn.getX(i) * w, y, p.getZ(i) + nn.getZ(i) * w); } return g; }
  const WLOSY = { cz: [.018, .014, .012], cb: [.045, .026, .016], br: [.10, .055, .028], jb: [.21, .125, .06], bl: [.46, .31, .14], ru: [.33, .105, .03], si: [.27, .262, .255], bi: [.54, .53, .515] };
  // które głowy do kogo pasują
  const GL = { chlop: ['m1', 'm6', 'm4', 'm9', 'm2', 'm8'], mlody: ['m3', 'm7', 'm5', 'm10', 'm2'], kobieta: ['k3', 'k5', 'k4', 'k2'], mloda: ['k1', 'k6', 'k2', 'k4'], babcia: ['b1', 'b3', 'b2', 'b4'], dziadek: ['d1', 'd3', 'd2', 'd4'], robotnik: ['m9', 'm1', 'm6', 'm4', 'm8', 'm2'], chlopiec: ['c3', 'c2', 'c4', 'c1'], dziewczynka: ['c1', 'c4', 'c2'], ksiadz: ['d4', 'm2'], szef: ['m6'] }, uzyte = {}, dziewcz = ['kucyk', 'warkocze', 'grzywka'];
  // tułów bez starej głowy; szyja i głowa przychodzą z glowy.js
  function bezGlowy(g) { if (g._b) return g._b; const A = g.attributes, p = A.position, t = A.uv, ix = g.index, F = [], no = new Map(), zl = i => { if (p.getY(i) < 1.445) return false; const r = rej(t.getX(i), t.getY(i)); return r === 3 || r > 5; };
    for (let i = 0; i < ix.count; i += 3) { const q = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (q.some(zl)) continue; for (const a of q) { if (!no.has(a)) no.set(a, no.size); F.push(no.get(a)); } }
    const o = new THREE.BufferGeometry(), K = [...no.keys()]; for (const k in A) { const a = A[k], w = a.itemSize, B = new a.array.constructor(K.length * w); K.forEach((v, j) => { for (let l = 0; l < w; l++) B[j * w + l] = a.array[v * w + l]; }); o.setAttribute(k, new THREE.BufferAttribute(B, w, a.normalized)); } o.setIndex(new THREE.BufferAttribute(new Uint16Array(F), 1)); o._r = K.map(i => rej(t.getX(i), t.getY(i))); return g._b = o; }
  const sred = new Map(); function plamka(map) { // jednolite miejsce skóry na teksturze ciała: z niego barwi się głowa w dalekim modelu
    if (sred.has(map)) return sred.get(map); const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d', { willReadFrequently: true }), im = map.image, U = .935, Vv = .5, W = im.width, H = im.height; x.drawImage(im, Math.round(U * W) - 2, Math.round((1 - Vv) * H) - 2, 4, 4, 0, 0, 4, 4); const d = x.getImageData(1, 1, 2, 2).data, k = [0, 1, 2].map(j => Math.max(.02, ((d[j] + d[j + 4] + d[j + 8] + d[j + 12]) / 1020) ** 2.2)), o = { uv: [U, Vv], k }; sred.set(map, o); return o; }
  function sklej(L) { const p = [], n = [], c = [], q = new THREE.Color(); for (let [g, k] of L) { g = g.index ? g.toNonIndexed() : g; const a = g.attributes; p.push(...a.position.array); n.push(...a.normal.array); q.set(k); for (let i = 0; i < a.position.count; i++) c.push(q.r, q.g, q.b); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return o; }
  let matD = null;
  function twarz(n, m, los, wz = {}) {
    let zi = los * 12.9898 + n.length; const r = () => { zi = (Math.abs(Math.sin(zi * 1.7 + 4.1) * 43758.5453)) % 1000 + .137; return zi % 1; }, N = () => lim((r() + r() + r() - 1.5) * 1.55, -1.6, 1.6), w = L => { let s = L.reduce((a, q) => a + q[1], 0) * r(); for (const [a, b] of L) if ((s -= b) <= 0) return a; return L[0][0]; }, wy = L => L[Math.floor(r() * L.length)];
    const K = KTO(n), typ = n.replace(/\d?(_.)?$/, ''), rob = typ === 'robotnik', L = GL[typ] || GL.chlop, mi = Math.min(...L.map(q => uzyte[q] || 0)), g = wz.g || wy(L.filter(q => (uzyte[q] || 0) === mi)); uzyte[g] = (uzyte[g] || 0) + 1; // najpierw te twarze, których jest najmniej
    const cz = GLOWY.style(g, 'c'), ma = q => cz.includes(q); let c = wz.c;
    if (c === undefined) c = n === 'babcia' || typ === 'babcia' && !/2/.test(n) ? 'chusta' : typ === 'babcia' ? (r() < .3 ? 'beret' : null) : typ === 'dziadek' ? (r() < .78 ? 'kaszkiet' : null) : n.startsWith('robotnik2') ? 'daszek' : rob ? 'kask' : K.ks || K.dz || K.k || typ === 'szef' ? null : r() < (K.mlo ? .40 : .32) ? wy(cz.filter(q => q !== 'kask')) : null; if (c && !ma(c)) c = ma('kaszkiet') ? 'kaszkiet' : cz[0] || null;
    const F = GLOWY.style(g, 'w'), pod = F.filter(q => q.endsWith('+')), nad = F.filter(q => !q.endsWith('+') && (!K.dz || dziewcz.includes(q) === !!K.k)); let wl = wz.w !== undefined ? wz.w : c === 'chusta' ? null : c && pod.length ? wy(pod) : wy(nad.length ? nad : F);
    const Zr = GLOWY.style(g, 'z'), z = wz.z !== undefined ? wz.z : Zr.length && !K.ks && r() < (K.st ? .62 : K.mlo ? .42 : .58) ? wy(Zr) : null;
    const jas = .84 + r() * .32, kw = WLOSY[wz.k || w(K.st ? [['si', 4], ['bi', 4], ['cb', .5]] : K.ks ? [['si', 3], ['cb', 2]] : K.mlo || K.dz ? [['cz', 2], ['cb', 3], ['br', 3.5], ['jb', 3], ['bl', 3], ['ru', 1]] : [['cz', 1.6], ['cb', 3], ['br', 3], ['jb', 2], ['si', K.k ? .8 : 2.2], ['ru', .8], ['bl', K.k ? 2.6 : .7]])].map((q, i, a) => q * (jas + (r() - .5) * .08));
    const op = 1 + N() * .09, sk = [op * (1 + N() * .02), op * (1 + N() * .04), op * (1 + N() * .055)], pl = K.k && !K.st && !K.dz ? .75 + r() * .4 : K.st && K.k ? .8 + r() * .35 : 0, oko = w([[[.090, .165, .245], 4], [[.135, .17, .17], 2.5], [[.115, .062, .028], 4], [[.13, .125, .055], 2]]);
    const kc = new THREE.Color(wz.kc || (c === 'kask' ? wy(['#c79a14', '#c9c7c0', '#b94f12']) : c === 'chusta' ? wy(['#a8343c', '#2f4f86', '#3f6b4a', '#7d4a2c', '#c9b48a', '#5f3a6b']) : c === 'kaszkiet' ? wy(['#6d675b', '#4c4a47', '#76634a', '#525a50']) : c === 'zimowa' ? wy(['#27324a', '#6e2226', '#3c4a3a', '#8d8a82', '#1f1f22']) : c === 'kapelusz' ? wy(['#5b4632', '#3c3a37']) : wy(['#1f2a44', '#2b2b2d', '#7a1d1d', '#3f5a35', '#8a7a58', '#c9c5ba']))).toArray();
    const o = { g, w: wl, z, c, skora: sk.map(q => q * 1.16), oko, wlos: kw, brew: kw.map(q => q * (K.st ? .9 : .62)), broda: kw.map((q, i) => q * [.92, .84, .80][i]), czap: kc, sx: (wz.sx || (typ === 'szef' ? 1.07 : 1)) + N() * .022, dal: plamka(m.map), szy: K.dz ? 1.42 : K.k ? 1.13 : 1.10 };
    const barw = b => { const q = b.clone(), C = q.attributes.color, a = new Float32Array(C.count * 3); for (let i = 0; i < C.count; i++) { const R = b._r[i], k = R === 4 || R === 3 ? sk : R === 1 && pl ? [pl, pl, pl] : [1, 1, 1]; for (let j = 0; j < 3; j++) a[i * 3 + j] = C.array[i * 3 + j] / 255 * k[j]; } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
    // okulary jadą z głową
    let dod = null; const E3 = GLOWY.oczy(o), s4 = ST[4]; if (wz.oku ?? (c !== 'chusta' && (!K.dz && r() < (K.st ? .32 : K.ks ? .8 : .12) || K.dz && r() < .07))) { const Dd = [], prz = q => q.translate(-s4.x, -s4.y, -s4.z), kO = w([['#1a1a1c', 4], ['#5a3a20', 2], ['#8d8f94', 3], ['#7a1f24', 1], ['#23406a', 1]]), X = E3[0] + .0006, Y = E3[1] - .003, Zz = E3[2] + .0225, kw2 = r() < .5, R = .0198 + r() * .0028, bok = GLOWY.D[g].d.b * o.sx + .003;
      for (const q of [-1, 1]) { const t = kw2 ? new THREE.TorusGeometry(R, .0017, 5, 4).rotateZ(PI / 4).scale(1.12, .92, 1) : new THREE.TorusGeometry(R, .0014, 5, 20); Dd.push([prz(t.translate(q * X, Y, Zz)), kO]); const a = [q * (X + R), Y, Zz - .002], b = [q * bok, Y, .002], l = Math.hypot(b[0] - a[0], b[2] - a[2]); Dd.push([prz(new THREE.BoxGeometry(.0024, .0034, l).rotateY(Math.atan2(a[0] - b[0], a[2] - b[2])).translate((a[0] + b[0]) / 2, Y + .003, (a[2] + b[2]) / 2)), kO]); } Dd.push([prz(new THREE.BoxGeometry(Math.max(.006, 2 * (X - R)), .0024, .0024).translate(0, Y + .004, Zz + .003)), kO]);
      matD = matD || GRAF.zanik(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide }), 150, 178); dod = new THREE.Mesh(sklej(Dd), matD); dod.castShadow = true; }
    const T = ST.map(q => q); for (const [k, s] of [['L', 1], ['P', -1]]) T[NR['oko' + k]] = T[NR['pow' + k]] = new V(s * E3[0], E3[1], E3[2]);
    return { cialo: barw(bezGlowy(m.cialo)), dal: m.dal ? GLOWY.zloz(o, true, barw(bezGlowy(m.dal))) : null, glowa: GLOWY.zloz(o, false), dod, T, ust: new V(...GLOWY.usta(o)), opis: o };
  }
  const POLA = { mP: 3, mR: 3, led: 3, kl: 3, sz: 3, gl: 3, szcz: 1, pow: 1, oko: 2, rL: 3, rP: 3, lL: 3, lP: 3, uL: 4, uP: 4, dL: 3, dP: 3, cL: 1, cP: 1, nL: 3, nP: 3, sL: 2, sP: 2, kL: 3, kP: 3 }, OD = {}; let ILE = 0; for (const k in POLA) { OD[k] = ILE; ILE += POLA[k]; }
  const NOGI = new Uint8Array(ILE); for (const k of ['mP', 'nL', 'nP', 'sL', 'sP', 'kL', 'kP']) NOGI.fill(1, OD[k], OD[k] + POLA[k]);
  const STOJ = { mP: [0, .955, 0], mR: [0, 0, 0], led: [0, 0, 0], kl: [0, 0, 0], sz: [.05, 0, 0], gl: [-.03, 0, 0], szcz: [0], pow: [.12], oko: [0, 0], rL: [.27, .92, .06], rP: [-.27, .92, .06], lL: [.55, -.2, -1], lP: [-.55, -.2, -1], uL: [0, 0, 1, 0], uP: [0, 0, 1, 0], dL: [0, 0, 0], dP: [0, 0, 0], cL: [.35], cP: [.35], nL: [.125, .085, -.01], nP: [-.125, .085, -.03], sL: [0, .16], sP: [0, -.16], kL: [.12, 0, 1], kP: [-.12, 0, 1] };
  const wez = (o = {}) => { const a = new Float32Array(ILE); for (const k in POLA) { const w = o[k] || STOJ[k]; for (let i = 0; i < POLA[k]; i++) a[OD[k] + i] = w[i]; } return a; };
  const t1 = new V(), t2 = new V(), t3 = new V(), m1 = new THREE.Matrix4(), q1 = new Q(), q2 = new Q(), q3 = new Q(), OS = { x: new V(1, 0, 0), z: new V(0, 0, 1) }, OSU = new V(-S2, -S2, 0), OSN = new V(-S2, S2, 0);
  function baza(d, f, w) { t1.copy(d).normalize(); t2.copy(f).addScaledVector(t1, -f.dot(t1)); if (t2.lengthSq() < 1e-8) t2.set(t1.y, -t1.x, .01).addScaledVector(t1, -(t1.y * t1.x - t1.x * t1.y + .01 * t1.z)); t2.normalize(); t3.crossVectors(t1, t2); return w.setFromRotationMatrix(m1.makeBasis(t1, t2, t3)); }
  let B0 = null; const inwersje = () => { const r = {}; for (const s of ['L', 'P']) { const z = s === 'L' ? 1 : -1; r['r' + s] = baza(new V(z * S2, -S2, 0), OS.z, new Q()).invert(); r['u' + s] = baza(t3.clone().subVectors(ST[NR['lyd' + s]], ST[NR['udo' + s]]), new V(0, 0, -1), new Q()).invert(); r['l' + s] = baza(new V().subVectors(ST[NR['stopa' + s]], ST[NR['lyd' + s]]), new V(0, 0, -1), new Q()).invert(); } return r; };
  class Czlowiek {
    constructor(n, los, wz) {
      B0 = B0 || inwersje(); const m0 = MO[n], tw = m0.dal ? twarz(n, m0, los ?? ((nrT[n] = (nrT[n] || 0) + 1) * 7.31 + 3), wz) : null, m = tw ? { ...m0, ...tw } : m0; this.nazwa = n; this.obj = new THREE.Group(); this.kosci = KO.map(() => { const b = new THREE.Bone(); return b; }); this.sk = new THREE.Skeleton(this.kosci, KO.map(() => new THREE.Matrix4())); this.sk.computeBoneTexture(); this.sk.update = function () { this.boneTexture.needsUpdate = true; };
      this.p = KO.map((k, i) => ST[i].clone()); this.q = KO.map(() => new Q()); this.a = wez(); this.c = wez(); this.usta = new V(0, 1.61, .1); this.oczy = new V(0, 1.68, .1); this.patrz = null; this.wp = 0; this.lt = 0; this.lg = 0; this.wys = 1; this.mr = 0; this.mrT = Math.random() * 4;
      const mt = o => new THREE.MeshStandardMaterial({ map: m.map, vertexColors: true, roughness: .86, metalness: 0, ...o });
      this.gs = 1; for (const c of m.dal ? ['cialo', 'dal'] : ['cialo', 'glowa']) { const s = this[c] = new THREE.SkinnedMesh(m[c], m.dal ? m0.mat || (m0.mat = GRAF.zanik(mt({ roughness: .82 }), 150, 178)) : mt(c === 'glowa' ? { roughness: .72 } : {})); s.bindMode = 'detached'; s.bind(this.sk, new THREE.Matrix4()); s.bindMatrixInverse.identity(); s.castShadow = s.receiveShadow = true; s.boundingSphere = new THREE.Sphere(new V(0, .9, 0), 1.7); this.obj.add(s); }
      this.S = tw?.T || ST; this.ust0 = tw?.ust || new V(0, 1.608, .108); this.nowa = !!tw; this.gow = null; if (tw) { const s = this.gow = new THREE.SkinnedMesh(tw.glowa, GLOWY.materialy(q => GRAF.zanik(q, 150, 178))); this.opis = tw.opis; s.bindMode = 'detached'; s.bind(this.sk, new THREE.Matrix4()); s.bindMatrixInverse.identity(); s.castShadow = s.receiveShadow = true; s.boundingSphere = new THREE.Sphere(new V(0, .9, 0), 1.7); this.cialo.add(s); } // głowa wisi pod ciałem, więc znika razem z nim
      this.glo = tw?.dod || null; if (this.glo) this.obj.add(this.glo);
    }
    cel(o) { for (const k in o) { const w = o[k], b = OD[k]; for (let i = 0; i < POLA[k]; i++) this.c[b + i] = w[i]; } return this; }
    zeruj() { this.c.set(BAZA || (BAZA = wez())); return this; }
    ma(k, i = 0) { return this.a[OD[k] + i]; }
    klatka(dt, k = 9, kn = k) { // kn: jak szybko nogi i miednica dochodzą do celu; przy chodzie prawie od razu, żeby stopa nie ślizgała się po ziemi
      const a = this.a, c = this.c, w = dt < 0 ? 1 : 1 - Math.exp(-k * dt), wn = dt < 0 ? 1 : 1 - Math.exp(-kn * dt); for (let i = 0; i < ILE; i++) a[i] += (c[i] - a[i]) * (NOGI[i] ? wn : w);
      const { p, q, S: ST } = this, v = (n, o) => o.set(a[OD[n]], a[OD[n] + 1], a[OD[n] + 2]), eu = (n, o) => o.setFromEuler(E.set(a[OD[n]], a[OD[n] + 1], a[OD[n] + 2])), od = (i, r) => p[i].subVectors(ST[i], ST[r]).applyQuaternion(q[r]).add(p[r]);
      v('mP', p[0]); eu('mR', q[0]); od(1, 0); q[1].copy(q[0]).multiply(eu('led', q1)); od(2, 1); q[2].copy(q[1]).multiply(eu('kl', q1)); od(3, 2); q[3].copy(q[2]).multiply(eu('sz', q1));
      // patrzenie: szyja, głowa i oczy dzielą się obrotem
      this.wp += ((this.patrz ? 1 : 0) - this.wp) * (dt < 0 ? 1 : 1 - Math.exp(-5 * dt)); let ot = 0, og = 0;
      if (this.patrz) { t1.copy(this.patrz).sub(this.oczy).applyQuaternion(q1.copy(q[3]).invert()); ot = lim(Math.atan2(t1.x, t1.z), -1.9, 1.9); og = lim(-Math.atan2(t1.y, Math.hypot(t1.x, t1.z)), -.9, .9); this.lt += (ot - this.lt) * (dt < 0 ? 1 : 1 - Math.exp(-6 * dt)); this.lg += (og - this.lg) * (dt < 0 ? 1 : 1 - Math.exp(-6 * dt)); }
      const L = lim(this.lt, -1.25, 1.25) * this.wp, Gg = lim(this.lg, -.7, .75) * this.wp; q[3].multiply(q1.setFromEuler(E.set(Gg * .35, L * .4, 0))); od(4, 3); q[4].copy(q[3]).multiply(eu('gl', q1)).multiply(q2.setFromEuler(E.set(Gg * .65, L * .6, 0)));
      od(5, 4); q[5].copy(q[4]).multiply(q1.setFromAxisAngle(OS.x, a[OD.szcz])); this.mrT -= Math.abs(dt); if (this.mrT < 0) this.mrT = 1.5 + Math.random() * 4; const mr = this.mrT < .16 ? 1 : 0; this.mr = mr;
      for (const [k, s] of [['L', 1], ['P', -1]]) { const o = NR['oko' + k], w = NR['pow' + k]; od(o, 4); q[o].copy(q[4]).multiply(q1.setFromEuler(E.set(lim(a[OD.oko + 1] + (this.lg - Gg) * this.wp, -.4, .4), lim(a[OD.oko] + (this.lt * this.wp - L), -.5, .5), 0))); od(w, 4); q[w].copy(q[4]).multiply(q1.setFromAxisAngle(OS.x, this.nowa ? Math.max(a[OD.pow], mr) * .92 - .42 : Math.max(a[OD.pow], mr) * 1.12 - .22)); }
      const gs = this.gs * (this.nowa ? 1.075 : 1); this.usta.copy(this.ust0).sub(ST[4]).multiplyScalar(gs).applyQuaternion(q[4]).add(p[4]); this.oczy.set(0, 1.68, .09).sub(ST[4]).applyQuaternion(q[4]).add(p[4]);
      for (const k of ['L', 'P']) this.reka(k), this.noga(k);
      this.kosc(gs);
      if (this.glo) { this.glo.quaternion.copy(q[4]); this.glo.position.copy(p[4]); this.glo.scale.setScalar(gs); }
      if (this.rzecz) { const h = this.rzecz.dl || 'P', i = NR['dlon' + h]; this.chwyt(h, this.rzecz.position); this.rzecz.quaternion.copy(q[i]).multiply(QZ); }
    }
    kosc(gs = this.gs * (this.nowa ? 1.075 : 1)) { const { p, q, S: ST } = this;
      const B = this.sk.boneMatrices; for (let i = 0; i < KO.length; i++) { m1.makeRotationFromQuaternion(q[i]); t1.copy(ST[i]).applyQuaternion(q[i]); const W = gs !== 1 && GLO.has(i) ? gs : 1; if (W === 1) m1.setPosition(p[i].x - t1.x, p[i].y - t1.y, p[i].z - t1.z); else { m1.scale(t2.set(W, W, W)); m1.setPosition(p[4].x + (p[i].x - p[4].x) * W - t1.x * W, p[4].y + (p[i].y - p[4].y) * W - t1.y * W, p[4].z + (p[i].z - p[4].z) * W - t1.z * W); } m1.toArray(B, i * 16); }
    }
    // same ręce jeszcze raz, od razu w podanym miejscu: gdy narzędzie trzyma się kamery, a kamera znana jest dopiero po ruchu ciała
    // pd: kierunek przedramienia, z którego liczy się obrót dłoni; stały, więc chwyt wychodzi dokładnie i nic nie drży
    rece(pd, kt = 'LP') { for (const n of ['r', 'u', 'l', 'd', 'c']) for (const k of kt) { const o = OD[n + k]; for (let i = 0; i < POLA[n + k]; i++) this.a[o + i] = this.c[o + i]; } this.pd = pd; for (const k of kt) this.reka(k); this.pd = null; this.kosc(); }
    // o ile środek zamkniętej dłoni leży od nadgarstka, gdy trzyma się drążka o kierunku u, a przedramię idzie wzdłuż pd
    static odDloni(k, u, pd, o, w = .078, n = .036) { T0.copy(u).normalize(); wPoprzek(pd, T0, b1); baza(b1, T0, q3).multiply(B0['r' + k]); return o.set((k === 'L' ? 1 : -1) * S2 * (w - n), -S2 * (w + n), .004).applyQuaternion(q3); }
    chwyt(k, o, w = .078, n = .036) { const i = NR['dlon' + k], z = k === 'L' ? 1 : -1; return o.set(z * S2 * (w - n), -S2 * (w + n), .004).applyQuaternion(this.q[i]).add(this.p[i]); }
    staw(b, A1, l1, l2, T, bie, i1, i2, r1, r2) { // dwie kości do celu
      const { p, q } = this; d.subVectors(T, A1); let D = d.length(); D = lim(D, .08, (l1 + l2) * .9985); d.normalize(); const c = lim((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1); b1.copy(bie).addScaledVector(d, -bie.dot(d)); if (b1.lengthSq() < 1e-6) b1.set(0, .1, .9); b1.normalize();
      p[i1].copy(A1); p[i2].copy(A1).addScaledVector(d, l1 * c).addScaledVector(b1, l1 * Math.sqrt(1 - c * c)); p[b].copy(A1).addScaledVector(d, D); f1.copy(b1).negate();
      baza(d1.subVectors(p[i2], p[i1]), f1, q[i1]).multiply(r1); baza(d1.subVectors(p[b], p[i2]), f1, q[i2]).multiply(r2);
    }
    reka(k) {
      const { p, q, a } = this, z = k === 'L' ? 1 : -1, R = NR['ram' + k], F = NR['przed' + k], H = NR['dlon' + k], C1 = NR['palce' + k], C2 = NR['palce2' + k], g = OD['u' + k]; b0.subVectors(ST[R], ST[2]).applyQuaternion(q[2]).add(p[2]);
      T0.set(a[OD['r' + k]], a[OD['r' + k] + 1], a[OD['r' + k] + 2]); L0.set(a[OD['l' + k]], a[OD['l' + k] + 1], a[OD['l' + k] + 2]); this.staw(H, b0, .285, .255, T0, L0, R, F, B0['r' + k], B0['r' + k]);
      q[H].copy(q[F]).multiply(q1.setFromEuler(E.set(a[OD['d' + k]], a[OD['d' + k] + 1], a[OD['d' + k] + 2]))); const w = lim(a[g + 3], 0, 1);
      if (this.gest?.w > .01 && k === 'P') { baza(this.gest.d, this.gest.k, q3).multiply(B0.rP); q[H].slerp(q3, this.gest.w); d1.subVectors(p[H], p[F]).normalize(); t1.set(-S2, -S2, 0).applyQuaternion(q[H]); q2.setFromUnitVectors(t1, d1).multiply(q[H]); q[F].slerp(q2, .55 * this.gest.w); }
      else if (w > .01) { d1.subVectors(p[H], p[F]).normalize(); T0.set(a[g], a[g + 1], a[g + 2]).normalize(); if (this.pd) wPoprzek(this.pd[k], T0, b1); else b1.copy(d1).addScaledVector(T0, -d1.dot(T0)); if (b1.lengthSq() < .02) b1.set(0, 0, 1).addScaledVector(T0, -T0.z); baza(b1, T0, q3).multiply(B0['r' + k]); q[H].slerp(q3, w); t1.set(z * S2, -S2, 0).applyQuaternion(q[H]); q2.setFromUnitVectors(t1, d1).multiply(q[H]); q[F].slerp(q2, .55 * w); }
      const c = a[OD['c' + k]]; for (const [i, r, m] of [[C1, H, 1], [C2, C1, 1.05]]) { p[i].subVectors(ST[i], ST[r]).applyQuaternion(q[r]).add(p[r]); q[i].copy(q[r]).multiply(q1.setFromAxisAngle(OS.z, -z * c * m)); }
      if (this.gest && k === 'P') { // środkowy palec i kciuk gracza; f: 0 jak reszta dłoni, 1 = wyprostowany środkowy
        const f = this.gest.f, S1 = NR.srodP, S3 = NR.srod2P, T = NR.kciukP, cs = c * (1 - f) + this.gest.zg * f; for (const [i, r, m] of [[S1, H, 1], [S3, S1, 1.05]]) { p[i].subVectors(ST[i], ST[r]).applyQuaternion(q[r]).add(p[r]); q[i].copy(q[r]).multiply(q1.setFromAxisAngle(OS.z, cs * m)); }
        p[T].subVectors(ST[T], ST[H]).applyQuaternion(q[H]).add(p[H]); const K = this.gest.kc; q[T].copy(q[H]).multiply(q1.setFromAxisAngle(OSU, K[0] * f)).multiply(q2.setFromAxisAngle(OS.z, K[1] * f)).multiply(q2.setFromAxisAngle(OSN, K[2] * f));
      }
    }
    noga(k) {
      const { p, q, a } = this, U = NR['udo' + k], Y = NR['lyd' + k], F = NR['stopa' + k]; b0.subVectors(ST[U], ST[0]).applyQuaternion(q[0]).add(p[0]); T0.set(a[OD['n' + k]], a[OD['n' + k] + 1], a[OD['n' + k] + 2]); L0.set(a[OD['k' + k]], a[OD['k' + k] + 1], a[OD['k' + k] + 2]);
      this.staw(F, b0, .4205, .4205, T0, L0, U, Y, B0['u' + k], B0['l' + k]); q[F].setFromEuler(E.set(a[OD['s' + k]], a[OD['s' + k] + 1], 0));
    }
  }
  // część kierunku a prostopadła do drążka u; gdy przedramię leży prawie wzdłuż drążka, płynnie dochodzi kierunek zapasowy
  const w1 = new V(), wPoprzek = (a, u, o) => { o.copy(a).normalize(); o.addScaledVector(u, -o.dot(u)); const k = .5 - o.length(); if (k > 0) { w1.set(0, .5 + .5 * Math.abs(u.z), .5 - .4 * Math.abs(u.z)); w1.addScaledVector(u, -w1.dot(u)); o.addScaledVector(w1, k * 1.2); } return o; };
  const GLO = { has: i => KO[i] === 'glowa' || KO[i] === 'szczeka' || KO[i].startsWith('oko') || KO[i].startsWith('pow') };
  let BAZA = null; const QZ = new Q().setFromUnitVectors(new V(0, 1, 0), new V(0, 0, 1)), d = new V(), d1 = new V(), f1 = new V(), b0 = new V(), b1 = new V(), T0 = new V(), L0 = new V();

  // ---------- ruchy ----------
  const sin = Math.sin, cos = Math.cos;
  const RUCH = {
    stoj(c, t, o = {}) { const s = o.los || 0, h = o.chwiej ?? 1, a = sin(t * .9 + s) * .018 * h, b = sin(t * .63 + s * 2) * .02 * h, od = sin(t * 1.7 + s) * .006; c.zeruj().cel({ mP: [a, .948 + od * .3, b], mR: [.02, sin(t * .4 + s) * .06, -a * 1.2], led: [.05, 0, a * 2], kl: [.07 + od, 0, a * 1.5], sz: [.12, 0, 0], gl: [-.08, sin(t * .5 + s) * .12, a * 2], rL: [.265 + a, .915, .05 + b], rP: [-.265 + a, .915, .05 + b] }); },
    // chód: pięta dotyka ziemi, stopa się kładzie, ciało przechodzi nad prostą nogą, a na końcu pięta się unosi i palce wybijają
    idz(c, f, v, o = {}) {
      const bi = gl(2.3, 3.8, Math.abs(v)); if (bi > .999) return RUCH.bieg(c, f, v, o);
      const k = o.kier || 0, sk = sin(k), ck = cos(k), pi = o.pijany ?? 1, sty = o.styl || {}, A = 2 * PI, pod = .62, dl = Math.min(Math.abs(v) / Math.max(o.cz || 1, .1), 1.6), m = lim(dl / 1.25, .25, 1.1), w = {}, WYB = .92 * m, PI0 = .30 * m; let gora = 9;
      const st = u => { // kostka względem miejsca, gdzie stopa leży płasko: [z, y, kąt]
        if (u < .09) { const r = PI0 * (1 - u / .09); return [-.05 + .05 * cos(r) - .085 * sin(r), .085 * cos(r) + .05 * sin(r), -r]; }
        const e = lim((u - .33) / (pod - .33), 0, 1), r = WYB * e * e * (1.6 - .6 * e); return [.125 - .125 * cos(r) + .085 * sin(r), .085 * cos(r) + .125 * sin(r), r]; };
      for (const [n, s, x] of [['L', 0, 1], ['P', .5, -1]]) { let u = (f + s) % 1; if (u < 0) u += 1; let z, y, r;
        if (u < pod) { const [a, b, q] = st(u); z = dl * (.29 - u) + a; y = b; r = q; }
        else { const e = (u - pod) / (1 - pod), [a0, y0, r0] = st(pod - 1e-4), [a1, y1, r1] = st(0), z0 = dl * (.29 - pod) + a0, z1 = dl * .29 + a1, h = e * e * (3 - 2 * e), v0 = -dl * (1 - pod) * .35; z = z0 + (z1 - z0) * h + v0 * e * (1 - e) * (1 - e) + .10 * m * e * e * (1 - e); y = y0 + (y1 - y0) * h + sin(Math.min(1, e * 1.25) * PI) * .028 * m; r = r0 + (r1 - r0) * gl(0, .72, e); }
        if (u < pod + .02) { const d = z + .02; gora = Math.min(gora, y + Math.sqrt(Math.max(.2, .8385 ** 2 - d * d)) + .045); }
        w['n' + n] = [x * (.078 + .02 * pi) + z * sk, y, z * ck - .02]; w['s' + n] = [r * ck, x * .13]; w['k' + n] = [x * .10, 0, 1]; }
      const h = cos(f * A), a = sin(f * A), h2 = cos(f * 2 * A - 1.0), kol = pi * sin(f * A * .5 + 1) * .045, B = (sty.bok ?? 1) * m, pr = sty.prosto || 0, my = Math.min(.948 - .017 * m * h2, gora) - .004;
      w.mP = [a * .020 * B + kol * .5, my, 0]; w.mR = [.02, h * .085 * m, -a * .035 * B]; w.led = [.02 + .02 * m + pr, -h * .09 * m, a * .035 * B + kol]; w.kl = [.03 + pr, -h * .10 * m, a * .012 * B + kol]; w.sz = [.06, h * .05 * m, 0]; w.gl = [-.05 - pr, h * .055 * m, -kol]; w.pow = [.12];
      // ręce: wahadło od barku, z przodu łokieć zgina się mocniej
      const zam = .36 * m * (sty.reka ?? 1); for (const [n, x] of [['L', 1], ['P', -1]]) { const q = -cos(f * A - .25) * x * ck, t = q * zam + .05, l = .536 - .024 * Math.max(0, q) * m; w['r' + n] = [x * (.235 - .014 * Math.max(0, q)) + a * .014 * B + kol, 1.424 + (my - .97) - l * cos(t), .005 + l * sin(t)]; w['l' + n] = [x * .30, -.15, -1]; w['d' + n] = [0, 0, 0]; } w.cL = [.50]; w.cP = [.50];
      c.zeruj().cel(w);
      if (bi > .001) { const p = Float32Array.from(c.c); RUCH.bieg(c, f, v, o); for (let i = 0; i < ILE; i++) c.c[i] = p[i] + (c.c[i] - p[i]) * bi; }
    },
    // bieg: stopa jedzie po ziemi wstecz, potem wraca łukiem
    bieg(c, f, v, o = {}) {
      const bi = gl(2.3, 3.8, Math.abs(v)), k = o.kier || 0, sk = sin(k), ck = cos(k), pod = .63 - .25 * bi, L = Math.min(Math.abs(v) * pod / Math.max(o.cz || 1, .1), 1.05), pi = o.pijany ?? 1, w = { }, A = 2 * PI;
      for (const [n, s, x] of [['L', 0, 1], ['P', .5, -1]]) { let u = (f + s) % 1; if (u < 0) u += 1; let z, y = 0, r = 0; if (u < pod) { const e = u / pod; z = L * (.5 - e); r = e < .16 ? -.32 * (1 - e / .16) * (1 - bi) : e > .58 ? (e - .58) / .42 * (.62 + .25 * bi) : 0; y = Math.max(0, r) * .115; } else { const e = (u - pod) / (1 - pod), q = e * e * (3 - 2 * e); z = L * (q - .5); y = sin(e * PI) * (.075 + .30 * bi) + (1 - e) * .07; r = (1 - e) * (.62 + .5 * bi) - e * .32 * (1 - bi); if (bi) z -= sin(e * PI) * .10 * bi; } w['n' + n] = [x * (.085 + .02 * pi) + z * sk, .085 + y, z * ck - .02]; w['s' + n] = [r * ck, x * .14]; }
      const h = cos(f * A), h2 = cos(f * 2 * A), a = sin(f * A), kol = pi * sin(f * A * .5 + 1) * .045; w.mP = [a * .022 + kol * .5, .925 - .03 * bi - (.018 + .022 * bi) * h2, 0]; w.mR = [.04 + .12 * bi, h * .10, a * .03]; w.led = [.05 + .08 * bi, -h * .10, -a * .03 + kol]; w.kl = [.07 + .06 * bi, -h * .12, kol]; w.sz = [.08 - .06 * bi, h * .05, 0]; w.gl = [-.06 - .12 * bi, h * .06, -kol]; w.pow = [.12];
      const zz = .19 + .10 * bi; for (const [n, x] of [['L', 1], ['P', -1]]) { const q = -h * x * ck; w['r' + n] = [x * (.265 - .05 * bi) + kol, .925 + .20 * bi + Math.abs(q) * (.035 + .07 * bi) + Math.max(0, q) * .06, .05 + .06 * bi + q * zz]; w['l' + n] = [x * .45, -.2, -1]; } w.cL = [.45 + .9 * bi]; w.cP = [.45 + .9 * bi]; c.zeruj().cel(w);
    },
    skok(c, vy) { RUCH.stoj(c, 0); const g = lim(vy / 4, -1, 1); c.cel({ nL: [.12, .20, .06 + g * .05], nP: [-.12, .26, -.12], sL: [.35, .1], sP: [.6, -.1], rL: [.42, 1.12, .12], rP: [-.42, 1.12, .12], led: [.12, 0, 0] }); },
    // butelka: unosi do ust i pociąga; u = 0..1 jak wysoko
    pij(c, t, o = {}) {
      RUCH.stoj(c, t, o); const T = 7.5, x = (t + (o.los || 0) * 3) % T, u = gl(1.2, 2.2, x) * (1 - gl(5.2, 6.1, x)), b = gl(2.2, 2.7, x) * (1 - gl(4.9, 5.3, x)), m = c.usta, dz = -.05 - .45 * b, l = Math.hypot(dz, 1), dy = dz / l, dZ = -1 / l; c.pije = b;
      const Hx = m.x - .02, Hy = m.y - dy * .165, Hz = m.z - dZ * .165; const r = [-.24, 1.04, .22]; c.cel({ rP: [r[0] + (Hx - .075 - r[0]) * u, r[1] + (Hy - .035 - r[1]) * u, r[2] + (Hz - .01 - r[2]) * u], lP: [-1, -.55 + .3 * u, -.25], uP: [.05 * (1 - u), (1 - u) + dy * u, .25 * (1 - u) + dZ * u, 1], cP: [1.15], gl: [-.08 - .42 * b, sin(t * .5) * .1 * (1 - u), 0], sz: [.12 - .2 * b, 0, 0], kl: [.07 - .10 * b, 0, 0], szcz: [.10 * b + .03 * u], pow: [.15 + .55 * b] });
    },
    // łopata trzymana oburącz: P u góry, L niżej; koniec trzonka wskazuje c.lop
    kopie(c, t, o = {}) { const T = 3.4, x = (t + (o.los || 0)) % T, w = gl(0, .5, x) * (1 - gl(.9, 1.3, x)), n = gl(1.2, 1.9, x) * (1 - gl(2.7, 3.3, x)), rz = gl(1.9, 2.25, x) * (1 - gl(2.5, 3.2, x)); RUCH.stoj(c, t, { chwiej: .3 });
      c.cel({ mP: [0, .90 - .05 * w, -.08], mR: [.22 + .16 * w - .10 * n, -.5 * rz, 0], led: [.26 + .14 * w - .14 * n, -.25 * rz, 0], kl: [.22 + .1 * w - .1 * n, -.2 * rz, 0], gl: [.06, .1 * rz, 0], rP: [-.14 + .02 * n, .98 - .10 * w + .10 * n, .26], rL: [.10 - .34 * rz, .56 - .12 * w + .42 * n, .50 + .10 * n], lP: [-1, .1, -.5], lL: [1, -.2, -.4], cP: [1.25], cL: [1.25], nL: [.16, .085, .16], nP: [-.17, .085, -.20], sP: [.1, -.2], kL: [.2, 0, 1], kP: [-.2, 0, 1] }); return x; },
    oparty(c, t, o = {}) { RUCH.stoj(c, t, { ...o, chwiej: .7 }); c.cel({ mR: [.10, .05, .03], led: [.10, 0, 0], kl: [.12, 0, 0], rP: [-.06, 1.12, .33], rL: [.05, 1.15, .335], lP: [-1, -.5, -.2], lL: [1, -.5, -.2], cP: [.9], cL: [.9], uP: [0, -1, .1, .7], uL: [0, -1, .1, .7], nP: [-.13, .085, .10], nL: [.13, .085, -.05] }); },
    wymiotuj(c, t, o = {}) { // zwraca 0..1: jak mocno leci
      const D = o.dl || 2.5, x = t % (D + 2.7), n = gl(.5, 1.1, x) * (1 - gl(D, D + .5, x)), sz = sin(t * 21) * .02 * n; RUCH.stoj(c, t, { ...o, chwiej: 1.4 });
      c.cel({ mP: [0, .90, -.16], mR: [.42 + .07 * n, 0, 0], led: [.38 + .10 * n + sz, 0, 0], kl: [.32 + .10 * n + sz, 0, 0], sz: [.10 - .15 * n, 0, 0], gl: [-.10 - .28 * n, sin(t * .8) * .08 * (1 - n), 0], szcz: [.08 + .42 * n], pow: [.45 + .5 * n], rL: [.15, .60, .16], lL: [1, .1, -.3], dL: [0, 0, 0], cL: [.75], rP: o.but ? [-.34, .72, .02] : [-.15, .60, .16], lP: [-1, .1, -.3], uP: [.1, 1, .3, o.but ? 1 : 0], cP: [o.but ? 1.15 : .75], nL: [.19, .085, .04], nP: [-.19, .085, -.02], kL: [.3, 0, 1], kP: [-.3, 0, 1] }); return n;
    },
    lezy(c, t, o = {}) { // na plecach; u = 1 gdy unosi głowę, żeby coś powiedzieć
      const od = sin(t * 1.25), u = o.wstaje || 0, r = sin(t * .11 + 1) * .25 * (1 - u); c.zeruj().cel({ mP: [0, .125, 0], mR: [-1.53, 0, 0], led: [.04 + .22 * u + od * .012, 0, 0], kl: [.05 + .26 * u + od * .02, 0, 0], sz: [.10 + .22 * u, r * .5, 0], gl: [.02 + .15 * u, r, 0], szcz: [(.16 + .06 * od) * (1 - u)], pow: [1 - .72 * u], rL: [.06, .29 + od * .012, -.10], lL: [1, .1, .3], dL: [0, 0, 0], cL: [.45], rP: [-.56, .085, -.18], lP: [-.4, .2, -1], uP: [-.35, .05, .9, 1], cP: [1.0], nL: [.20, .09, .53], sL: [-.55, .3], kL: [.35, 1, 0], nP: [-.17, .075, .83], sP: [-1.35, -.45], kP: [-.5, 1, 0] });
    },
    siedzi(c, t, h = .45, o = {}) { const a = sin(t * .8 + (o.los || 0)) * .02; c.zeruj().cel({ mP: [a, h + .09, 0], mR: [-.10, 0, 0], led: [.25, 0, a], kl: [.28, 0, a], sz: [.05, 0, 0], gl: [-.15, sin(t * .4) * .2, 0], rL: [.17, h + .17, .36], rP: [-.17, h + .17, .36], lL: [1, 0, -.6], lP: [-1, 0, -.6], cL: [.6], cP: [.6], nL: [.17, .085, .46], nP: [-.15, .085, .40], sL: [0, .2], sP: [0, -.2], kL: [.2, .6, 1], kP: [-.2, .6, 1] }); },
    rower(c, k, o = {}) { // k = kąt korby
      const w = {}, sk = o.skret || 0; [['P', -1, 0], ['L', 1, PI]].forEach(([n, x, d]) => { const a = k + d, py = .32 - cos(a) * .17, pz = -.05 + sin(a) * .17, r = .18 + .22 * sin(a - .6); w['n' + n] = [x * .125, py + .105 + Math.max(0, r) * .03, pz - .075]; w['s' + n] = [r, x * .04]; w['k' + n] = [x * .10, .25, 1]; });
      c.zeruj().cel({ ...w, mP: [sin(k) * .008, 1.005, -.255], mR: [.13, sin(k) * .03, sin(k) * .02], led: [.04, 0, 0], kl: [.10, 0, -sin(k) * .015], sz: [-.02, 0, 0], gl: [-.12, sk * .4, 0], rL: [.285, 1.168, .283 - sk * .02], rP: [-.285, 1.168, .283 + sk * .02], lL: [.9, -.5, -.4], lP: [-.9, -.5, -.4], uL: [-1, .05, 0, 1], uP: [1, .05, 0, 1], cL: [1.12], cP: [1.12] });
    },
    leci(c, t) { RUCH.stoj(c, t); c.cel({ rL: [.62, 1.55 + sin(t * 19) * .12, .1], rP: [-.62, 1.55 - sin(t * 19) * .12, .1], lL: [.3, -1, -.3], lP: [-.3, -1, -.3], cL: [.1], cP: [.1], nL: [.20, .12, .10], nP: [-.24, .18, -.12], szcz: [.45], pow: [0] }); }
  };
  // gadanie: usta i gestykulacja dokładane do dowolnej pozy
  function gada(c, t, s = 1, reka = 'L', ob = null) { if (ob === null && c.obw) ob = c.obw[t * 25 | 0] || 0; const m = ob === null ? Math.max(0, sin(t * 17) * .5 + sin(t * 11.3) * .5 + .15) : ob * 1.35; c.c[OD.szcz] = Math.max(c.c[OD.szcz], m * .24 * s); if (reka) { const x = reka === 'L' ? 1 : -1, w = .5 + .5 * sin(t * 2.3); c.cel({ ['r' + reka]: [x * (.28 + .10 * w), 1.10 + .13 * w + sin(t * 5.1) * .04, .27 + .06 * w], ['l' + reka]: [x, -.5, -.5], ['c' + reka]: [.25 + .25 * w], ['d' + reka]: [0, 0, 0] }); } c.c[OD.gl + 2] += sin(t * 3.1) * .05; c.c[OD.gl] += sin(t * 5.3) * .035; }
  // butelka: oś y od dna do szyjki, środek w dłoni
  function butelka(ty = 'piwo') {
    const g = new THREE.Group(), P = { piwo: [[0, -.09], [.030, -.088], [.031, -.08], [.031, .045], [.026, .075], [.0145, .105], [.013, .145], [.0148, .147], [.0148, .158], [.011, .160]], wodka: [[0, -.10], [.034, -.098], [.035, -.09], [.035, .06], [.030, .085], [.0145, .105], [.0135, .145], [.016, .147], [.016, .165], [0, .166]], wino: [[0, -.10], [.036, -.098], [.037, -.09], [.037, .065], [.031, .095], [.015, .120], [.0138, .185], [.016, .188], [.016, .198], [.011, .2]] }[ty];
    const sz = new THREE.MeshStandardMaterial({ color: { piwo: '#5b3412', wodka: '#dfe9ea', wino: '#23402a' }[ty], roughness: .12, metalness: .1, transparent: true, opacity: ty === 'wodka' ? .55 : .93 }); const m = new THREE.Mesh(new THREE.LatheGeometry(P.map(a => new THREE.Vector2(...a)), 18), sz); m.castShadow = true; g.add(m);
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = { piwo: '#e8d9a8', wodka: '#f2f2ee', wino: '#e9d7b8' }[ty]; x.fillRect(0, 0, 256, 128); x.fillStyle = { piwo: '#8a1c1c', wodka: '#1b3c8c', wino: '#6a1430' }[ty]; x.fillRect(0, 0, 256, 16); x.fillRect(0, 112, 256, 16); x.textAlign = 'center'; for (const o of [64, 192]) { x.font = '900 25px Arial'; x.fillText({ piwo: 'MOCNE', wodka: 'CZYSTA', wino: 'JABOL' }[ty], o, 58); x.font = '700 14px Arial'; x.fillText({ piwo: 'z Łętowni 9%', wodka: 'jak sumienie', wino: 'rocznik środa' }[ty], o, 84); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const r = P[2][0] + .0008; const e = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .075, 18, 1, true), new THREE.MeshStandardMaterial({ map: t, roughness: .8 })); e.position.y = -.018; g.add(e); return g;
  }
  return { wczytaj, wczytajWies, OD, Czlowiek, RUCH, KROK, gada, butelka, NR, MO };
})();
