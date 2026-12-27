'use strict';
// Ekipa spod sklepu: trzech gości, ich zajęcia i gadanie. Postacie są zmyślone.
const MENELE = (() => {
  const V = THREE.Vector3, SA = 1.281, SC = Math.cos(SA), SS = Math.sin(SA), W = (u, v) => [120.7 + u * SC - v * SS, 61.3 + u * SS + v * SC], R = LUDZIE.RUCH, kat = a => Math.atan2(Math.sin(a), Math.cos(a));
  const DANE = [
    { id: 'stiven', imie: 'Stiven', u: 14.7, v: -10.3, h: 1.75, ton: 128, flaszka: 'piwo', robi: 'pije', wys: 1.01 },
    { id: 'kyt', imie: 'Kyt', u: 17.5, v: -8.0, h: .45, ton: 82, flaszka: 'wino', robi: 'rzyga', wys: .985 },
    { id: 'antek', imie: 'Antek', u: 16.9, v: -12.1, h: 2.35, ton: 100, flaszka: 'wodka', robi: 'lezy', wys: .97 }
  ];
  const ROZM = KWESTIE.rozmowy.map(([a, b, c, d]) => [DANE.findIndex(n => n.id === a), b, DANE.findIndex(n => n.id === c), d]);
  const L = []; let mowi = null, cisza = 1.5, plamy = null, kap = [], kapN = 0, rozm = null, dym, dymT, bylo = false, ostatniDzw = 0; const v1 = new V(), v2 = new V();
  function start() {
    dym = $('dymek'); dymT = $('dymekT'); const S = new THREE.MeshStandardMaterial({ color: '#a59a3a', roughness: .35 }); plamy = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.0085, 1), S, 260); plamy.frustumCulled = false; plamy.count = 0; scena.add(plamy); for (let i = 0; i < 260; i++) kap.push({ z: 0 });
    for (const d of DANE) { const [x, z] = W(d.u, d.v), c = new LUDZIE.Czlowiek(d.id), y = naziemia(x, z, 1e4), n = { ...d, x, z, y, c, h0: d.h, gada: 0, t: rnd() * 5, d: 1e9, wst: 0, odRz: 0, rz: 0, rzN: 14 + rnd() * 14, rzD: 2.5, ost: [], witany: 0, blisko: false, pot: 0, faza: rnd() * 9, leci: 0 }; c.obj.position.set(x, y, z); c.obj.rotation.y = d.h; c.obj.scale.setScalar(d.wys); const b = LUDZIE.butelka(d.flaszka); c.rzecz = b; c.obj.add(b); scena.add(c.obj); poza(n, -1); L.push(n); }
    rekwizyty();
  }
  function rekwizyty() {
    const g = new THREE.Group(), kl0 = (x, z) => naziemia(x, z, 1e4); g.name = 'rekwizyty'; const [cx, cz] = W(15.9, -9.5), cy = kl0(cx, cz), sk = new THREE.Group(); // skrzynka piwa
    for (const [a, b, x, z] of [[.40, .02, 0, .15], [.40, .02, 0, -.15], [.02, .32, .2, 0], [.02, .32, -.2, 0]]) { el(sk, box(a, .07, b), '#b3261e', x, .05, z); el(sk, box(a, .06, b), '#b3261e', x, .23, z); } el(sk, box(.4, .02, .3), '#8f1d17', 0, .015, 0); for (const x of [-.2, .2]) for (const z of [-.15, .15]) el(sk, box(.03, .27, .03), '#b3261e', x, .135, z); sk.position.set(cx, cy, cz); sk.rotation.y = .5; for (let i = 0; i < 7; i++) { const b = LUDZIE.butelka('piwo'); b.position.set(-.14 + (i % 4) * .092, .115, -.07 + (i >> 2) * .1); sk.add(b); } g.add(sk);
    for (const [u, v, t, r] of [[16.2, -11.2, 'piwo', .4], [17.6, -11.4, 'piwo', 2.1], [15.5, -11.7, 'wodka', 1.2], [18.2, -9.6, 'wino', 3], [14.1, -9.2, 'piwo', 5]]) { const [x, z] = W(u, v), b = LUDZIE.butelka(t); b.position.set(x, kl0(x, z) + .034, z); b.rotation.set(0, r, Math.PI / 2, 'YXZ'); g.add(b); }
    for (const [u, v, r, k] of [[18.55, -7.75, .42, '#8f8636'], [18.25, -8.15, .22, '#a0953c'], [18.75, -8.2, .15, '#857a30']]) { const [x, z] = W(u, v), s = new THREE.Shape(); for (let i = 0; i < 72; i++) { const a = i / 72 * 6.283, q = r * (.72 + .28 * Math.sin(a * 3 + r * 40) + .16 * Math.sin(a * 7 + r * 9)); i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshStandardMaterial({ color: k, roughness: .28, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -8, transparent: true, opacity: .93 })); m.rotation.x = -Math.PI / 2; m.position.set(x, kl0(x, z) + .015, z); m.receiveShadow = true; g.add(m); }
    scena.add(g); MENELE.rek = g;
  }
  // kwestie nagrane żywym głosem (m w glosy.json) lecą pierwsze, po jednym razie, potem losowo
  const byly = new Set(), swieza = l => { const o = l.filter(t => NAGR.get(t)?.m && !byly.has(t)), x = o.length && wyb(o); if (x) byly.add(x); return x; };
  const losuj = (n, l) => { const o = l.filter(x => !n.ost.includes(x)), x = swieza(l) || wyb(o.length ? o : l); n.ost.push(x); if (n.ost.length > Math.min(9, l.length - 1)) n.ost.shift(); return x; };
  function powiedz(n, t) { mowi = n; n.odRz++; n.gada = 1.1 + t.length * .056; n.gadaT = 0; dymT.textContent = t; dym.querySelector('b').textContent = n.imie; dym.hidden = false; nagranie(n, t); }
  // nagrane głosy: pliki z glosy.json, a czego nie nagrano, to postać tylko zamruczy
  const NAGR = new Map(), RZYG = []; let rzyg = null, rzygN = 0, poRz = false, byloR = [], graj = null, pobrane = false;
  async function pobierz() { if (pobrane) return; pobrane = true; await paczka('glosy.json'); }
  async function paczka(n) { try { const l = await (await fetch(n)).json(); let k = 0; for (const p in l.pliki) { if (++k % 6 === 0) await new Promise(r => setTimeout(r)); const q = l.pliki[p], b = atob(q.b), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); q.r ? RZYG.push(u.buffer) : NAGR.set(q.t, { b: u.buffer, m: q.m, d: q.d }); } } catch (e) { console.warn('Brak nagrań', e); } }
  function cicho() { if (graj) { try { graj.s.stop(); } catch (e) { } graj = null; } }
  async function nagranie(n, t) {
    cicho(); n.obw = null; const b = await dekoduj(t); if (!b) return AC && belkot(n, t); if (mowi !== n || dymT.textContent !== t) return;
    const o = obwiednia(b); cicho(); graj = pusc1(b, n, AC.mowa); n.obw = o; n.gadaT = 0; n.gada = b.duration + .35;
  }
  async function dekoduj(t) { const q = NAGR.get(t); if (!AC || !q?.b) return null; try { return await AC.decodeAudioData(q.b.slice(0)); } catch (e) { return null; } }
  function obwiednia(b) {
    const x = b.getChannelData(0), k = b.sampleRate / 25 | 0, o = new Float32Array(Math.ceil(x.length / k)); let mx = .001; for (let i = 0; i < o.length; i++) { let e = 0; for (let j = i * k; j < Math.min(x.length, i * k + k); j += 4) e += x[j] * x[j]; o[i] = Math.sqrt(e); mx = Math.max(mx, o[i]); } for (let i = 0; i < o.length; i++) o[i] = Math.min(1, o[i] / mx * 1.4);
    return o;
  }
  function pusc1(b, n, cel) { const s = AC.createBufferSource(), a = AC.createGain(), p = AC.createStereoPanner(), q = { s, a, p, n }; s.buffer = b; s.connect(a).connect(p).connect(cel); ustaw(q); s.start(); return q; }
  // pozostali mieszkańcy: p to postać z polami x, z, mow, mowT; wazne() mówi, czy dalej trwa ta sama kwestia
  async function glos(p, t, wazne) { p.c.obw = null; if (graj && graj.n !== p && L.includes(graj.n) && mowi) return; cicho(); const b = await dekoduj(t); if (!b || !wazne()) return; const o = obwiednia(b); cicho(); graj = pusc1(b, p, AC.mowa); p.c.obw = o; p.mowT = 0; p.mow = b.duration + .3; }
  // bohater: jego głos nie zależy od kierunku
  let linT = null; const linia = () => { if (linT) return linT; const a = AC.createBiquadFilter(), b = AC.createBiquadFilter(), c = AC.createGain(); a.type = 'highpass'; a.frequency.value = 420; b.type = 'lowpass'; b.frequency.value = 3100; c.gain.value = 1.5; a.connect(b).connect(c).connect(AC.mowa); return linT = a; }; // głos w słuchawce telefonu
  let moj = null; const JA = { ja: true }; async function ja(t, tel) { if (moj) { try { moj.s.stop(); } catch (e) { } moj = null; } if (!t || !NAGR.has(t)) return; const b = await dekoduj(t); if (!b) return; if (moj) try { moj.s.stop(); } catch (e) { } const q = moj = pusc1(b, JA, tel ? linia() : AC.mowa); q.s.onended = () => { if (moj === q) moj = null; }; }
  const dlug = t => NAGR.get(t)?.d || 0, utnij = p => { if (graj && graj.n === p) cicho(); };
  // nagrany odgłos wymiotowania (r w glosy.json): kolejne nagrania na zmianę, postać pochyla się tak długo, jak trwa dźwięk
  async function odglos(n) {
    rzyg = null; if (!AC || !RZYG.length || n.d > 40) return; let b; try { b = await AC.decodeAudioData(RZYG[rzygN++ % RZYG.length].slice(0)); } catch (e) { return; } if (!n.rz) return;
    const s = AC.createBufferSource(), a = AC.createGain(), p = AC.createStereoPanner(); s.buffer = b; s.connect(a).connect(p).connect(AC.mowa); const x = b.getChannelData(0), k = b.sampleRate / 25 | 0, o = Array.from({ length: x.length / k | 0 }, (_, i) => { let m = 0; for (let j = i * k; j < i * k + k; j += 8) m = Math.max(m, Math.abs(x[j])); return m; }); rzyg = { s, a, p, n, o }; n.rzD = lim(b.duration + .2, 1.8, 9); kierunek(); s.start(AC.currentTime + .35);
  }
  function kierunek() { for (const q of [graj, rzyg]) if (q) ustaw(q); }
  function ustaw({ n, a, p }) { if (n.ja) { a.gain.value = .85; return; } const d = Math.hypot(n.x - g.x, n.z - g.z), k = Math.atan2(n.x - g.x, n.z - g.z) - (g.h - mysz.x); a.gain.value = 1.5 / (1 + (d / 3.2) ** 2); p.pan.value = lim(-Math.sin(k) * Math.min(1, d / 2) * .75, -1, 1); }
  const usta = n => n.obw ? n.obw[n.gadaT * 25 | 0] || 0 : null;
  function belkot(n, t) { // pijackie mamrotanie: każda sylaba to krótki dźwięk przepuszczony przez dwa formanty
    if (!AC) return; const s = (t.match(/[aeiouyąęó]+/gi) || []).slice(0, 34), D = Math.hypot(n.x - g.x, n.z - g.z), gl = .5 / (1 + D * .22); let k = AC.currentTime + .05; for (const x of s) { const o = AC.createOscillator(), a = AC.createGain(), f1 = AC.createBiquadFilter(), f2 = AC.createBiquadFilter(), d = .085 + rnd() * .075, w = x[0].toLowerCase(), F = { a: [750, 1250], ą: [600, 950], e: [520, 1750], ę: [500, 1600], i: [300, 2200], y: [380, 1600], o: [500, 900], ó: [330, 750], u: [330, 750] }[w] || [500, 1200], p = n.ton * (.86 + rnd() * .3); o.type = 'sawtooth'; o.frequency.setValueAtTime(p * 1.06, k); o.frequency.linearRampToValueAtTime(p * .9, k + d); f1.type = f2.type = 'bandpass'; f1.frequency.value = F[0]; f2.frequency.value = F[1]; f1.Q.value = 5; f2.Q.value = 7; a.gain.setValueAtTime(.0001, k); a.gain.linearRampToValueAtTime(gl, k + .02); a.gain.linearRampToValueAtTime(.0001, k + d); o.connect(f1).connect(a); o.connect(f2).connect(a); a.connect(AC.mowa); o.start(k); o.stop(k + d + .02); k += d + (rnd() < .16 ? .13 : .012); }
  }
  function chlust(n) { if (!AC) return; const D = Math.hypot(n.x - g.x, n.z - g.z); if (D > 30) return; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), a = AC.createGain(), k = AC.currentTime, G = .55 / (1 + D * .25); s.buffer = AC.szum; f.type = 'bandpass'; f.frequency.setValueAtTime(520, k); f.frequency.linearRampToValueAtTime(260, k + 1.2); f.Q.value = 1.4; a.gain.setValueAtTime(.001, k); a.gain.linearRampToValueAtTime(G, k + .12); a.gain.linearRampToValueAtTime(.001, k + 1.5); s.connect(f).connect(a).connect(AC.out); s.start(k, rnd()); s.stop(k + 1.6); ton('sawtooth', 105, 62, .9, .16 / (1 + D * .25)); }
  function krok(dt) {
    if (!L.length) return; const D0 = Math.hypot(L[0].x - g.x, L[0].z - g.z), wid = D0 < 340; if (MENELE.rek) MENELE.rek.visible = D0 < 220; plamy.visible = D0 < 130; let naj = null, nd = 1e9;
    for (const n of L) {
      const dx = g.x - n.x, dz = g.z - n.z, d = n.d = Math.hypot(dx, dz); n.c.obj.visible = wid; if (!wid) continue; n.t += dt; const widzi = d < 5.2 && Math.abs(g.y - n.y) < 3; if (d < nd) { nd = d; naj = n; }
      if (widzi) { n.c.patrz = n.c.patrz || new V(); v1.set(g.x, g.y + (g.pieszo ? 1.62 : 1.55), g.z).sub(n.c.obj.position).applyAxisAngle(GORA, -n.c.obj.rotation.y).divideScalar(n.wys); n.c.patrz.copy(v1); } else n.c.patrz = null;
      n.gada -= dt; n.gadaT = (n.gadaT || 0) + dt; n.pot -= dt; const gada = mowi === n && n.gada > 0;
      let cel = n.h0; if (n.robi !== 'lezy' && widzi && !n.leci) cel = Math.atan2(dx, dz); const r = kat(cel - n.c.obj.rotation.y); n.obr = Math.abs(r) > .5 || n.obr && Math.abs(r) > .08; if (n.obr) n.c.obj.rotation.y += Math.max(-2.2 * dt, Math.min(2.2 * dt, r));
      if (d < 60 || (n.kl = (n.kl || 0) + 1) % 6 === 0) poza(n, dt, widzi, gada);
      // zderzenia z graczem
      const rr = n.robi === 'lezy' ? .62 : .48; if ((AUTA.autem() ? AUTA.odl(n.x, n.z) : d) < rr && g.gleba <= 0 && Math.abs(g.y - n.y) < 1.4) { if (!g.pieszo && Math.abs(g.v) > 4) { gleba(['Potrącenie pod sklepem', n.imie + ' nawet nie poczuł.']); n.pot = 0; } const q = d || 1; if (AUTA.autem()) { const o = AUTA.obrys(g, n.x, n.z, rr); if (o) AUTA.przepchnij({ x: -o.x, z: -o.z, d: o.d }); } else { g.x = n.x + dx / q * rr; g.z = n.z + dz / q * rr; } if (n.pot <= 0 && !n.leci) { n.pot = 6; powiedz(n, losuj(n, n.potL)); cisza = 3; } }
    }
    krople(dt); if (D0 < 120) pobierz(); kierunek(); if (!wid) { dym.hidden = true; mowi = rozm = null; bylo = false; if (graj && L.includes(graj.n)) cicho(); return; }
    // kto teraz mówi: najbliższy, czasem dwóch rozmawia między sobą
    if (mowi && mowi.gada <= 0) { mowi = null; cisza = 1 + rnd() * 2; if (rozm) { const [k, t] = rozm; rozm = null; powiedz(L[k], t); } }
    const wSkl = MARKET.wSrodku, blisko = !wSkl && nd < 4.4 && Math.abs(g.y - naj.y) < 3; if (!mowi && blisko && !naj.leci && (cisza -= dt * (naj.witany ? 1 : 4)) < 0) { const zn = poRz && rnd() < .6, q = zn ? ROZM[0] : wyb(ROZM.filter(x => !byloR.includes(x))); poRz = false; if ((zn || naj.witany > 1 && rnd() < .24) && !L[q[0]].leci && !L[q[2]].leci) { byloR.push(q); if (byloR.length > 4) byloR.shift(); rozm = [q[2], q[3]]; powiedz(L[q[0]], q[1]); } else if (!naj.leci) { naj.witany++; powiedz(naj, losuj(naj, naj.tL)); } }
    if (bylo && nd > 7 && !wSkl && !mowi && naj.witany) { powiedz(naj, swieza(naj.pa) || wyb(naj.pa)); for (const n of L) n.witany = 0; } if (blisko) bylo = true; else if (nd > 7 && (!mowi || nd > 18)) bylo = false;
    if (mowi) { const n = mowi; dym.hidden = n.d > 16 || wSkl; const p = v2.copy(n.c.oczy).multiplyScalar(n.wys).applyAxisAngle(GORA, n.c.obj.rotation.y).add(n.c.obj.position); p.y += n.robi === 'lezy' ? .42 : .34; kam.updateMatrixWorld(); p.project(kam); const za = p.z > 1 || n.d > 16, x = lim(p.x, -.72, .72), y = lim(p.y, -.3, .62); const pw = dym.offsetWidth / 2 + 10, X = (za ? .5 : (x + 1) / 2) * innerWidth; dym.style.left = lim(X, pw, Math.max(pw, innerWidth - pw - 105)) + 'px'; dym.style.top = (za ? 34 : (1 - y) * 50) + '%'; } else dym.hidden = true;
  }
  function poza(n, dt, widzi, gada) {
    const c = n.c; n.leci = 0; let k = 7;
    if (n.robi === 'lezy') { n.wst += ((widzi && n.d < 4.4 || gada ? 1 : 0) - n.wst) * Math.min(1, dt * 2.2); R.lezy(c, n.t, { wstaje: n.wst }); if (gada) LUDZIE.gada(c, n.gadaT, 1.2, null, usta(n)); }
    else {
      // rzyga raz na 45-80 s, nigdy w pół rozmowy, a gdy stoisz przy nim, to dopiero po dwóch kwestiach
      if (n.robi === 'rzyga' && !n.rz && dt > 0 && (n.rzN -= dt) < 0 && !mowi && !rozm && (n.odRz > 1 || n.d > 4.4 || L.some(q => q.d < n.d))) { n.rz = 1; n.rzS = 0; n.rzD = 2.5; n.odRz = 0; n.rzN = 45 + rnd() * 35; odglos(n); }
      if (n.rz) { n.rzS += dt; k = 6; const m = R.wymiotuj(c, n.rzS, { but: 1, los: 1, dl: n.rzD }); n.leci = 1; if (m > .55 && n.rzS < n.rzD + .2) { if (!n.chl) { n.chl = true; if (!rzyg) chlust(n); } if (!rzyg || rzyg.o[(n.rzS - .35) * 25 | 0] > .22) sika(n, m); } if (n.rzS > n.rzD + 2.2) { n.rz = 0; n.chl = false; rzyg = null; poRz = true; cisza = Math.min(cisza, .5); } }
      else if (gada) { R.stoj(c, n.t, { los: n.ton, chwiej: 1.6 }); c.cel({ rP: [-.24, 1.05, .22], lP: [-1, -.55, -.25], uP: [.05, 1, .25, 1], cP: [1.15] }); LUDZIE.gada(c, n.gadaT, 1.2, 'L', usta(n)); }
      else { R.pij(c, n.t, { los: n.ton * .1, chwiej: 1.6 }); if (c.pije > .3) c.patrz = null; }
    }
    if (n.leci) c.patrz = null; c.klatka(dt < 0 ? -1 : Math.min(dt, .05), k);
  }
  function sika(n, m) { for (let i = 0; i < 5; i++) { const q = kap[kapN++ % kap.length], h = n.c.obj.rotation.y, p = v1.copy(n.c.usta).multiplyScalar(n.wys).applyAxisAngle(GORA, h).add(n.c.obj.position); q.x = p.x; q.y = p.y - .02; q.zz = p.z; const s = 1.1 + rnd() * .6; q.vx = Math.sin(h) * s + (rnd() - .5) * .25; q.vz = Math.cos(h) * s + (rnd() - .5) * .25; q.vy = -.2 + rnd() * .3; q.z = 1.6; q.r = .6 + rnd() ** 3 * 1.6; const e0 = rnd() * .035; q.x += q.vx * e0; q.y += q.vy * e0; q.zz += q.vz * e0; q.dno = n.y + .01; } }
  function krople(dt) { let k = 0; for (const q of kap) { if (q.z <= 0) continue; q.z -= dt; let pl = 1; if (q.y > q.dno) { q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y = Math.max(q.dno, q.y + q.vy * dt); q.zz += q.vz * dt; } else pl = .35; const w = pl < 1 ? 2.4 : 1; KM.makeScale(q.r * w, q.r * pl * (pl < 1 ? 1 : 2.4 + Math.min(3, -Math.min(q.vy, 0))), q.r * w).setPosition(q.x, q.y, q.zz); plamy.setMatrixAt(k++, KM); } plamy.count = k; if (k) plamy.instanceMatrix.needsUpdate = true; }
  const KM = new THREE.Matrix4();
  for (const d of DANE) { const k = KWESTIE[d.id]; d.tL = k.t; d.potL = k.pot; d.dzw = k.dzw; d.pa = k.pa; }
  // dzwonek pod sklepem budzi ekipę
  function dzwonek() { const n = L.filter(n => n.d < 11).sort((a, b) => a.d - b.d)[0]; if (n && czas > ostatniDzw && !n.leci) { ostatniDzw = czas + 4; powiedz(n, losuj(n, n.dzw)); } }
  const obok = () => !MARKET.wSrodku && L.some(n => n.d < 7);
  return { obok, slychac: () => !!(mowi && mowi.gada > 0 && mowi.d < 25 || moj || graj && !L.includes(graj.n) && graj.n.mow > 0), glos, ja, dlug, utnij, paczka, NAGR, RZYG, gra: () => graj, start, krok, dzwonek, L, W, powiedz, poza };
})();
