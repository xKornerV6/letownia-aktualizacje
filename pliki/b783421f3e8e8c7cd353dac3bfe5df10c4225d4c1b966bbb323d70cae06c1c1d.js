'use strict';
// Telefon jak stara Nokia: klawiszowy, zielony ekranik 84×48 punktów. Ktoś dzwoni, ręka sama go wyjmuje; J odbiera, B odrzuca.
// Rozmowa: TELEFON.dzwon({ kto, l: [['ja', '…'], ['g', '…']], po, nie, brak }) — po: rozmowa do końca, nie: odrzucone, brak: nikt nie odebrał.
const TELEFON = window.TELEFON = (() => {
  const V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, sin = Math.sin, cos = Math.cos, mix = (a, b, t) => a + (b - a) * t, wyg = t => t * t * (3 - 2 * t);
  const G = new THREE.Group(), S = { stan: '', t: 0 }; let e = 0, gotowe = false, D = null, i = 0, cz = 0, sek = 0, LC, LX, LT, ekM, popE = '', dzwo = null, szum = null;
  // ---------- ekranik ----------
  const ZN = { A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E', D: '1C12111111121C', E: '1F10101E10101F', F: '1F10101E101010', G: '0E11101711110F', H: '1111111F111111', I: '0E04040404040E', J: '0702020202120C', K: '11121418141211', L: '1010101010101F', Ł: '08080A0C18080F', M: '111B1515111111', N: '11111915131111', O: '0E11111111110E', Ó: '020E111111110E', P: '1E11111E101010', R: '1E11111E141211', S: '0F10100E01011E', T: '1F040404040404', U: '1111111111110E', W: '11111115151B11', Y: '1111110A040404', Z: '1F01020408101F', Ę: '1F101E10101F03', Ą: '0E11111F111103', 0: '0E11131519110E', 1: '040C040404040E', 2: '0E11010204081F', 3: '1F02040201110E', 4: '02060A121F0202', 5: '1F101E0101110E', 6: '0608101E11110E', 7: '1F010204080808', 8: '0E11110E11110E', 9: '0E11110F01020C', ':': '000C0C000C0C00', '%': '18190204081303', '.': '00000000000C0C', '!': '04040404040004' };
  const pkt = (x, y, w = 1, h = 1) => LX.fillRect(x * 6, y * 6, w * 6 - .4, h * 6 - .4);
  const pisz = (t, y, x) => { t = t.replace(/Ń/g, 'N'); x ??= Math.round((84 - t.length * 6 + 1) / 2); for (const c of t) { const z = ZN[c]; if (z) for (let r = 0; r < 7; r++) { const b = parseInt(z.slice(r * 2, r * 2 + 2), 16); for (let k = 0; k < 5; k++) if (b >> (4 - k) & 1) pkt(x + k, y + r); } x += 6; } };
  function ekran() {
    const mig = S.stan === 'dzwoni' && S.t % 1 > .55, k1 = window.KOSZENIE?.opis(), k2 = window.MLEKO?.opis(), ml = !!k2 && (!k1 || czas % 6 < 3), kos = ml ? k2 : k1, s = S.stan === 'dzwoni' ? 'd' + mig : S.stan === 'rozm' ? 'r' + (sek | 0) : S.stan === 'koniec' ? 'k' : 'i' + (kos || '') + ml; if (s === popE) return; popE = s;
    LX.fillStyle = '#b4cc62'; LX.fillRect(0, 0, 504, 288); LX.fillStyle = 'rgba(70,86,28,.07)'; for (let y = 0; y < 48; y++) for (let x = 0; x < 84; x++) LX.fillRect(x * 6 + .5, y * 6 + .5, 5, 5); LX.fillStyle = '#141c0a';
    for (let k = 0; k < 4; k++) pkt(1, 34 - k * 7, 1 + k, 5); for (let k = 0; k < 4; k++) pkt(82 - k, 34 - k * 7, 1 + k, 5); // zasięg i bateria
    if (S.stan === 'dzwoni') { pisz(D.kto.toUpperCase().slice(0, 11), 6); if (!mig) pisz('DZWONI', 18); pisz('ODBIERZ', 39); }
    else if (S.stan === 'rozm') { pisz('ROZMOWA', 6); pisz(String(sek / 60 | 0).padStart(2, '0') + ':' + String((sek | 0) % 60).padStart(2, '0'), 18); pisz('KONIEC', 39); }
    else if (S.stan === 'koniec') { pisz('ROZMOWA', 10); pisz('ZAKOŃCZONA', 22); }
    else if (kos) { pisz(ml ? 'MLEKO' : 'KOSZENIE', 4); pisz(kos, 16); pisz(ml ? '500 ZŁ' : '200 ZŁ', 28); pisz('MENU', 39); } else { pisz('ŁĘTOWNIA', 12); pisz('MENU', 39); }
    LT.needsUpdate = true;
  }
  // ---------- budowa: 113 × 48 × 21 mm ----------
  function start() {
    const B = new KAR.Bryly(), M = DOM.mat(), il = KAR.il, H = .0565, W = .0240, gr = '#1d2c52', sr = '#aab2bb';
    const obr = (k, z, n = 44) => il(n).map(t => { const a = t * 2 * PI, q = (v, p) => Math.sign(v) * Math.abs(v) ** p, y = q(sin(a), .62) * H * (1 - (1 - k) * .42), w = W * (1 + .045 * cos(y / H * 2.1) - .03) * k; return [q(cos(a), .52) * w, y, z]; });
    B.lata('blk', [[.02, -.0105], [.80, -.0104], [.93, -.0090], [.99, -.0055], [1, 0], [.99, .0050], [.955, .0080], [.90, .0094]].map(([k, z]) => k === .02 ? il(44).map(() => [0, 0, z]) : obr(k, z)), gr); B.lata('blk', [obr(.90, .0094), obr(.86, .0099), il(44).map(() => [0, 0, .0101])], gr);
    const pl = (P, z, k, n = 'emal') => B.lata(n, [P.map(p => [p[0], p[1], z]), P.map(() => [P.reduce((a, p) => a + p[0], 0) / P.length, P.reduce((a, p) => a + p[1], 0) / P.length, z + .0002])], k), owal = (x, y, a, b, p = .5, n = 36) => il(n).map(t => { const f = t * 2 * PI, q = v => Math.sign(v) * Math.abs(v) ** p; return [x + q(cos(f)) * a, y + q(sin(f)) * b]; });
    pl(owal(0, .0245, .0192, .0185, .55), .0103, sr); pl(owal(0, .0240, .0170, .0135, .30), .0106, '#10150c', 'blk');
    const kl = (x, y, a, b, k = '#c9ced3', z = .0021) => B.jajo('emal', [x, y, .0101], [a, b, z], k, .55, 8, 18);
    kl(0, -.0030, .0092, .0036, '#7f97c4', .0026); kl(-.0150, -.0040, .0046, .0030, '#c9ced3'); kl(.0150, -.0040, .0046, .0030, '#c9ced3'); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) kl((c - 1) * .0143, -.0143 - r * .0093 + (c === 1 ? -.0012 : 0), .0060, .0034);
    for (let k = -2; k <= 2; k++) B.jajo('blk', [k * .0021, .0492 - Math.abs(k) * .0004, .0098], [.0007, .0019, .0006], '#05070c', 1, 5, 8); B.jajo('blk', [.006, H, -.001], [.0065, .0016, .0042], '#0b0f18', .7, 8, 14);
    G.add(B.grupa(M));
    LC = document.createElement('canvas'); LC.width = 504; LC.height = 288; LX = LC.getContext('2d'); LT = new THREE.CanvasTexture(LC); LT.colorSpace = THREE.SRGBColorSpace; LT.anisotropy = 8; ekM = new THREE.MeshBasicMaterial({ map: LT }); { const m = new THREE.Mesh(new THREE.PlaneGeometry(.0322, .0232), ekM); m.position.set(0, .0240, .0110); G.add(m); }
    { const c = document.createElement('canvas'); c.width = 512; c.height = 1200; const x = c.getContext('2d'), X = v => 256 + v / .048 * 512, Y = v => 600 - v / .1125 * 1200; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#eef2f6'; x.font = '900 40px Overpass,Arial'; x.fillText('NOKŁA', 256, Y(.0400) - 6); x.fillStyle = '#1b2230'; const L = ['1', '2 abc', '3 def', '4 ghi', '5 jkl', '6 mno', '7 pqrs', '8 tuv', '9 wxyz', '*', '0', '#'];
      L.forEach((t, n) => { const r = n / 3 | 0, k = n % 3, [a, b] = t.split(' '), px = X((k - 1) * .0143), py = Y(-.0143 - r * .0093 + (k === 1 ? -.0012 : 0)); x.font = '800 48px Overpass,Arial'; x.fillText(a, px - (b ? 22 : 0), py + 3); if (b) { x.font = '700 21px Overpass,Arial'; x.fillText(b, px + 21, py + 5); } }); x.font = '800 40px Overpass,Arial'; x.fillText('C', X(-.0150), Y(-.0040) + 2); x.fillText('▲▼', X(.0150), Y(-.0040) + 2); x.fillStyle = '#1a2a52'; x.fillRect(X(-.0035), Y(-.0030) - 4, X(.0035) - X(-.0035), 8);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(.048, .1125), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false })); m.position.z = .0130; G.add(m); }
    G.traverse(o => { o.frustumCulled = false; if (o.isMesh) o.castShadow = false; }); G.visible = false; czl.obj.add(G); ekran(); gotowe = true;
  }
  // ---------- dźwięki: własna melodyjka jednogłosowa, brzęczenie w kieszeni, sygnał zajętości ----------
  function melodia() {
    const sr = AC.sampleRate, N = [1319, 1568, 1976, 0, 1760, 1568, 1319, 0, 1175, 1319, 1568, 0, 1319, 0, 0, 0], kr = .118, dl = 3.1, b = AC.createBuffer(1, dl * sr | 0, sr), d = b.getChannelData(0); let f = 0;
    for (let n = 0; n < d.length; n++) { const t = n / sr, k = t / kr | 0, h = N[k] || 0, w = t % kr; if (h) { f += h / sr; const o = Math.min(1, w / .004) * Math.min(1, (kr - .012 - w) / .008); let s = 0; for (let q = 1; q < 8; q += 2) if (h * q < sr * .45) s += sin(2 * PI * f * q) / q; d[n] = s * Math.max(0, o) * .30; } else f = 0; const v = t % 1.55; if (v < .75) d[n] += (((t * 155) % 1) - .5) * .10 * Math.min(1, v * 20) * Math.min(1, (.75 - v) * 20); }
    return b;
  }
  let mel = null; function gra(tak) {
    if (!AC) return; if (tak && !dzwo) { mel = mel || melodia(); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = mel; s.loop = true; f.type = 'highpass'; f.frequency.value = 130; a.gain.value = .34; s.connect(f).connect(a).connect(AC.mowa || AC.out); s.start(); dzwo = { s, a }; } else if (!tak && dzwo) { try { dzwo.s.stop(); } catch (q) { } dzwo = null; }
  }
  function tlo(tak) { // cichy szum linii w słuchawce
    if (!AC) return; if (tak && !szum) { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = AC.szum; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .6; a.gain.value = .012; s.connect(f).connect(a).connect(AC.mowa || AC.out); s.start(); szum = s; } else if (!tak && szum) { try { szum.stop(); } catch (q) { } szum = null; }
  }
  const pik = (f, d, k = 0, v = .07) => { if (AC) ton('sine', f, f, d, v, k); };
  // ---------- przebieg ----------
  const wolne = () => gotowe && !S.stan && g.gleba <= 0 && !FABULA.blok && !TARTAK.CIUP.akt && !MARKET.trzyma && !GESTY.S.stan && !(window.KOSZENIE?.trzyma) && !(window.BUDOWA?.trzyma) && !LUDNOSC.mowi && !MENELE.obok();
  let spokoj = 0; const odstep = () => spokoj <= 0; // dwie roboty nie dzwonią jedna po drugiej
  const stan = s => { S.stan = s; S.t = 0; };
  function dzwon(d) { if (!gotowe || S.stan && S.stan !== 'patrz') return false; D = d; stan('dzwoni'); gra(true); return true; }
  function odbierz() { gra(false); tlo(true); pik(900, .06); stan('rozm'); sek = 0; i = 0; cz = .9; }
  function linia() { if (i >= D.l.length) { const f = D.po; koniec(); f?.(); return; } const [k, t] = D.l[i++], dl = MENELE.dlug(t), s = Math.max(dl ? dl + .35 : 0, 1.3 + t.length * .052); FABULA.mysl(t, s, k === 'g' ? D.kto : ''); cz = s; }
  function koniec() { tlo(false); gra(false); for (let k = 0; k < 3; k++) pik(425, .18, k * .36, .05); stan('koniec'); }
  function przerwij() { if (S.stan === 'dzwoni' || S.stan === 'rozm') { const f = D?.brak; MENELE.ja(''); tlo(false); gra(false); stan(''); f?.(); } else stan(''); }
  function klawisz(k) {
    if (!gotowe || g.gleba > 0) return; const s = S.stan;
    if (k === 'J') { if (s === 'dzwoni') odbierz(); else if (s === 'rozm') cz = 0; else if (s === 'patrz') stan(''); else if (!s) { if (TARTAK.CIUP.akt || GESTY.S.stan || window.KOSZENIE?.trzyma || window.BUDOWA?.trzyma) return FABULA.mysl('Zajęte ręce.', 2); if (MARKET.reka) MARKET.schowaj(); stan('patrz'); pik(1200, .03, 0, .03); } }
    else if (k === 'B') { if (s === 'dzwoni') { const f = D.nie; koniec(); f?.(); } else if (s === 'rozm') { const f = D.nie; MENELE.ja(''); koniec(); f?.(); } else if (s === 'patrz' && !GRACZ) { stan(''); st.mle || MLEKO.p ? KOSZENIE.zadzwon(true) : MLEKO.zadzwon(true); } }
  }
  const podp = () => { const s = S.stan; return s === 'dzwoni' ? [['J', 'Odbierz: ' + D.kto], ['B', 'Odrzuć']] : s === 'rozm' ? [['J', 'Dalej'], ['B', 'Rozłącz się']] : s === 'patrz' ? [['J', 'Schowaj telefon'], ...(GRACZ ? [] : [['B', 'Test: niech ktoś zadzwoni']])] : []; };
  function krok(dt) {
    if (!gotowe) return; if (S.stan) { S.t += dt; spokoj = 45; } else spokoj -= dt; const s = S.stan; if (s && (g.gleba > 0 || FABULA.blok)) przerwij();
    if (s === 'dzwoni' && S.t > 24) { const f = D.brak; gra(false); stan(''); f?.(); } else if (s === 'rozm') { sek += dt; if ((cz -= dt) <= 0) linia(); } else if (s === 'koniec' && S.t > 1.7) stan(''); else if (s === 'patrz' && S.t > 14) stan('');
    if (dzwo) dzwo.a.gain.value = pauza ? 0 : .34; const c = S.stan ? 1 : 0; e = c > e ? Math.min(1, e + dt / .45) : Math.max(0, e - dt / .35); if (e > 0) ekran(); if (gotowe) ekM.color.setScalar(mix(.78, 1, DOBA.noc));
  }
  // ---------- prawa ręka ----------
  const mI = new THREE.Matrix4(), a1 = new V(), a2 = new V(), of = new V(), t1 = new V(), t2 = new V(), qk = new Q(), qo = new Q(), q3 = new Q(), E4 = new THREE.Euler(), P = new V(.24, -.55, .25); let ucho = 0;
  const CEL = { dzwoni: [.085, -.095, .265], patrz: [.035, -.060, .205], koniec: [.085, -.095, .265], rozm: [.20, -.12, .03] };
  function poza() {
    if (!gotowe || e < .01) { P.set(.24, -.55, .25); ucho = 0; return; } const w = wyg(e), k = kam.matrixWorld.elements, c = czl.c, od = LUDZIE.OD, wRoz = S.stan === 'rozm' && S.t > .75, C = CEL[S.stan === 'rozm' && !wRoz ? 'dzwoni' : S.stan] || [.24, -.55, .25]; ucho += ((wRoz ? 1 : 0) - ucho) * .12; t1.set(...C); if (!wRoz && AUTA.A && S.stan) { t1.x += .135; t1.y -= .01; t1.z += .06; } P.lerp(t1, .14); // za kierownicą dalej w bok, żeby nie zasłaniać drogi
    mI.copy(czl.obj.matrixWorld).invert(); const kol = sin(czas * 1.5) * .003 + (S.stan === 'dzwoni' && S.t % 1.55 < .75 ? sin(czas * 90) * .0012 : 0), y = P.y + kol; a1.set(k[0] * P.x + k[4] * y - k[8] * P.z + k[12], k[1] * P.x + k[5] * y - k[9] * P.z + k[13], k[2] * P.x + k[6] * y - k[10] * P.z + k[14]).applyMatrix4(mI).sub(of);
    const us = (n, x) => { for (let i = 0; i < x.length; i++) c[od[n] + i] += (x[i] - c[od[n] + i]) * w; }, u = [-.10, 1, .22]; a2.set(k[0] * u[0] + k[4] * u[1] - k[8] * u[2], k[1] * u[0] + k[5] * u[1] - k[9] * u[2], k[2] * u[0] + k[6] * u[1] - k[10] * u[2]).transformDirection(mI);
    us('rP', [a1.x, a1.y, a1.z]); us('lP', [-1, -.75, -.3]); us('uP', [a2.x, a2.y, a2.z, 1]); us('cP', [.70]); us('dP', [0, 0, 0]);
  }
  function wRece() {
    if (!gotowe) return; const w = e > .01 && ucho < .9; G.visible = w; if (e < .01) return; czl.chwyt('P', of, .075, .030).sub(czl.p[LUDZIE.NR.dlonP]); if (!w) return;
    czl.obj.getWorldQuaternion(qo).invert(); qk.copy(qo).multiply(kam.getWorldQuaternion(q3)); q3.setFromEuler(E4.set(-.10, -.10 + ucho * 1.2, .06)); G.quaternion.copy(qk).multiply(q3); czl.chwyt('P', t1, .080, .034); t2.set(-.006, .022, .004).applyQuaternion(qk); G.position.copy(t1).add(t2);
  }
  return { start, krok, poza, wRece, klawisz, dzwon, przerwij, podp, wolne, odstep, G, S, get zajety() { return !!S.stan; }, get e() { return e; } };
})();
