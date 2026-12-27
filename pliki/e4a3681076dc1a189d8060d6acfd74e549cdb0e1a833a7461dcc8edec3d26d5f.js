'use strict';
// Głowy mieszkańców: 28 osobno wyrzeźbionych czaszek i twarzy, każda z własną skórą, a do nich fryzury, brwi, zarost i czapki.
const GLOWY = (() => {
  const D = {}, mat = {}, TX = {}; const lim = (v, a, b) => Math.min(Math.max(v, a), b), li = v => Math.pow(v / 255, 2.2);
  const baj = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
  const roz = (g, k) => { const L = D[g][k]; if (!L) return null; if (L.P) return L; L.P = baj(L.p, Int16Array); L.N = baj(L.n, Int8Array); L.U = baj(L.u, Uint16Array); L.I = baj(L.i, Uint8Array); L.W = baj(L.w, Uint8Array); L.R = baj(L.r, Uint8Array); L.A = baj(L.a, Uint8Array); L.F = baj(L.f, Uint16Array); L.O = L.o ? baj(L.o, Uint8Array) : null; L.C = L.c ? baj(L.c, Uint8Array) : null; for (const q of 'pnuiwrafoc') delete L[q]; return L; };
  async function wczytaj(kat = 'ludzie/') {
    const tl = new THREE.TextureLoader(), t = async (n, w) => { const m = await tl.loadAsync(kat + n); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; if (w) m.wrapS = m.wrapT = THREE.RepeatWrapping; return m; };
    const [d, a, w] = await Promise.all([fetch(kat + 'glowy.json').then(r => r.json()), t('glowy.webp'), t('wlos.webp', 1)]); Object.assign(D, d); TX.skora = a; TX.wlos = w;
  }
  // o: g głowa, w fryzura, z zarost, c czapka, skora i pozostałe barwy w skali liniowej, sx szerokość; dal: { uv, k } miejsce na teksturze ciała, z którego barwi się daleki model
  const KW = .22, KT = .56, KC = .58;
  function czesci(o, d) { const n = x => d ? x.toUpperCase() : x, L = [n('s')]; if (!d) L.push('b'); if (o.w) L.push(n('w:' + o.w)); if (o.z) L.push(n('z:' + o.z)); if (o.c) L.push(n('c:' + o.c)); return L.map(k => roz(o.g, k)).filter(Boolean); }
  function barwa(o, r, i) { return r === 0 ? o.skora[i] : r === 2 ? o.oko[i] / .30 : r === 4 ? lim(o.wlos[i] / KW, .04, 4.4) : r === 5 ? lim(o.brew[i] / KW, .04, 3.6) : r === 6 ? lim(o.broda[i] / KW, .04, 4.4) : r === 7 ? o.czap[i] / KT : 1; }
  function zloz(o, d, cialo) { // skleja części w jedną siatkę; przy dalekim modelu razem z ciałem
    const L = czesci(o, d), wl = x => x.R[0] >= 4 && x.R[0] <= 6; L.sort((a, b) => wl(a) - wl(b)); const e = D[o.g].d.e; let n = 0, m = 0, mS = 0; for (const q of L) { n += q.R.length; m += q.F.length; if (!wl(q)) mS += q.F.length; }
    const cn = cialo ? cialo.attributes.position.count : 0, cm = cialo ? cialo.index.count : 0, k = cialo ? 3 : 4, P = new Float32Array((n + cn) * 3), N = new Float32Array((n + cn) * 3), U = new Float32Array((n + cn) * 2), C = new Float32Array((n + cn) * k), I = new Uint8Array((n + cn) * 4), W = new Uint8Array((n + cn) * 4), F = new Uint16Array(m + cm); let v = 0, f = 0;
    if (cialo) { const a = cialo.attributes; P.set(a.position.array); N.set(a.normal.array); for (let i = 0; i < cn; i++) { U[i * 2] = a.uv.getX(i); U[i * 2 + 1] = a.uv.getY(i); } C.set(a.color.array); I.set(a.skinIndex.array); W.set(a.skinWeight.array); F.set(cialo.index.array); v = cn; f = cm; }
    const sx = o.sx || 1; for (const q of L) { const c = q.R.length;
      for (let i = 0; i < c; i++) { const j = v + i, r = q.R[i], x = q.P[i * 3] / 16000, y = q.P[i * 3 + 1] / 16000, bi = q.I[i * 4]; let xx = x * sx; if (bi >= 22 && q.W[i * 4] > 200) xx = x + (x > 0 ? 1 : -1) * e[0] * (sx - 1); const sk = 1 + (sx - 1) * Math.min(1, Math.max(0, (y - 1.52) / .05)); if (sk !== sx) xx = x * sk; let zz = q.P[i * 3 + 2] / 16000; if (o.szy && r !== 7 && y < 1.60) { const t = Math.min(1, (1.60 - y) / .06), kk = 1 + (o.szy - 1) * t * t * (3 - 2 * t) * (Math.abs(x) < .075 ? 1 : .3); xx *= kk; zz = -.022 + (zz + .022) * kk; } P[j * 3] = xx; P[j * 3 + 1] = y; P[j * 3 + 2] = zz; for (let l = 0; l < 3; l++) N[j * 3 + l] = q.N[i * 3 + l] / 127; for (let l = 0; l < 4; l++) { I[j * 4 + l] = q.I[i * 4 + l]; W[j * 4 + l] = q.W[i * 4 + l]; }
        const ao = q.O ? (q.O[i] / 255) ** 1.4 : 1; if (d) { U[j * 2] = o.dal.uv[0]; U[j * 2 + 1] = o.dal.uv[1]; for (let l = 0; l < 3; l++) { const b = r === 0 ? li(q.C[i * 3 + l]) * o.skora[l] : r === 7 ? o.czap[l] * ao : (r === 6 ? o.broda : o.wlos)[l] * ao; C[j * k + l] = b / o.dal.k[l]; } }
        else { U[j * 2] = q.U[i * 2] / 65535; U[j * 2 + 1] = q.U[i * 2 + 1] / 65535; if (r >= 4 && r <= 6) { U[j * 2] = (U[j * 2] - .5) * 8; U[j * 2 + 1] = (U[j * 2 + 1] - .5) * 8; } for (let l = 0; l < 3; l++) C[j * k + l] = barwa(o, r, l) * ao; C[j * k + 3] = q.A[i] / 255; } }
      for (let i = 0; i < q.F.length; i++) F[f + i] = q.F[i] + v; v += c; f += q.F.length; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, k)); g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); g.setIndex(new THREE.BufferAttribute(F, 1)); if (!d) { g.addGroup(0, mS, 0); g.addGroup(mS, m - mS, 1); } return g;
  }
  function materialy(ob = m => m) { return mat.L || (mat.L = [ob(new THREE.MeshStandardMaterial({ map: TX.skora, vertexColors: true, roughness: .66 })), ob(new THREE.MeshStandardMaterial({ map: TX.wlos, vertexColors: true, roughness: .62, alphaTest: .5, side: THREE.DoubleSide }))]); }
  const oczy = o => { const e = D[o.g].d.e; return [e[0] * (o.sx || 1), e[1], e[2]]; }, usta = o => D[o.g].d.u, style = (g, k) => Object.keys(D[g]).filter(q => q.startsWith(k + ':')).map(q => q.slice(2));
  return { wczytaj, zloz, materialy, oczy, usta, style, D, TX };
})();
