'use strict';
// Stacyjka i radio w autach. Kropką najeżdża się na kluczyk, pokrętło albo przycisk; klik używa, kółko myszy kręci pokrętłem.
// Silnik i radio należą do auta, a nie do gracza: auto zostawione na chodzie dalej warczy, dymi i gra.
const KOKPIT = (() => {
  const { PI, abs, sin, cos, min, max } = Math, G = THREE, wek = new G.Vector3(), kier = new G.Vector3(), poz = new G.Vector3(), mI = new G.Matrix4();
  const NST = ['', 'Remiza FM', 'Techno Jordanów', 'Phonk 34-242'], reka = { w: 0, t: 0, p: new G.Vector3(), c: new G.Vector3(), l: 0, zb: 0 }, rozr = { id: null, t: 0 };
  let cel = null, blisko = false, patrzy = false, glT = 0, gazT = 0, kolo = 0, gumaT = 0;
  const zap = () => st.zap || (st.zap = {}), rad = id => { const r = st.rad || (st.rad = {}); return r[id] || (r[id] = { w: 0, n: 1, g: 9 }); };
  const pali = id => !!zap()[id];
  function ustaw(id, tak) { if (tak) zap()[id] = 1; else delete zap()[id]; if (AUTA.A?.id === id) AUTA.czuj.obr = tak ? 900 : 0; if (rozr.id === id) rozr.id = null; }

  // ---------- części ----------
  const mt = (c, o = {}) => new G.MeshStandardMaterial({ color: c, roughness: .6, metalness: 0, ...o }), M = { cz: mt('#17181a'), ty: mt('#0c0d0f', { roughness: .35 }), gu: mt('#232528', { roughness: .8 }), chr: mt('#c4c9ce', { roughness: .25, metalness: .9 }), bia: new G.MeshBasicMaterial({ color: '#e9e6dc' }), bre: mt('#8a4a22', { roughness: .7 }) };
  let NAP = null; function napisy() { // opisy przycisków: włącznik, trzy stacje i strzałki
    if (NAP) return NAP; const c = document.createElement('canvas'); c.width = 384; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#24272b'; x.fillRect(0, 0, 384, 64); x.fillStyle = x.strokeStyle = '#f0ede2'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.arc(32, 34, 14, -.9, 4.04); x.moveTo(32, 14); x.lineTo(32, 31); x.stroke(); x.font = '900 40px Overpass,Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 1; i < 4; i++) x.fillText(i, 32 + i * 64, 35); for (const [e, d] of [[288, -1], [352, 1]]) { x.beginPath(); x.moveTo(e + 13 * d, 32); x.lineTo(e - 9 * d, 18); x.lineTo(e - 9 * d, 46); x.fill(); }
    NAP = new G.CanvasTexture(c); NAP.colorSpace = G.SRGBColorSpace; NAP.anisotropy = 8; return NAP;
  }
  const BX = new G.BoxGeometry(1, 1, 1), walec = (r, h, n = 24, r2 = r) => new G.CylinderGeometry(r, r2, h, n).rotateX(-PI / 2); // oś wzdłuż z, węższy koniec do kierowcy
  const pud = (o, m, w, h, d, x, y, z) => { const s = new G.Mesh(BX, m); s.scale.set(w, h, d); s.position.set(x, y, z); o.add(s); return s; }, bryla = (o, g1, m, x = 0, y = 0, z = 0) => { const s = new G.Mesh(g1, m); s.position.set(x, y, z); o.add(s); return s; };
  // o: { KX, yd, H0, WX } z budowy wnętrza
  function buduj(m, o) {
    const D = m.D, K = { g: new G.Group(), cele: [], stan: '' }; m.kok = K; K.g.visible = false; m.buda.add(K.g); const dodaj = (id, ob, r, dz = 0) => K.cele.push({ id, ob, r, dz });
    // stacyjka z prawej strony kolumny, widać ją przez kierownicę
    const S = new G.Group(); S.position.set(-.092, -.082, .030); m.kier.add(S); K.st = S; S.visible = false; { const r = bryla(S, new G.CylinderGeometry(.015, .020, .085, 12), M.cz, .040, .030, .035); r.rotation.z = -.92; } bryla(S, walec(.0190, .055, 28, .0215), M.cz, 0, 0, .022); K.kl = new G.Group(); S.add(K.kl);
    if (D.prad) { bryla(K.kl, walec(.0155, .006), M.chr, 0, 0, -.006); K.lam = bryla(K.kl, walec(.0135, .008), new G.MeshStandardMaterial({ color: '#1b1d20', emissive: '#e8f0ff', emissiveIntensity: .1, roughness: .4 }), 0, 0, -.008); }
    else { bryla(K.kl, walec(.0140, .005), M.chr, 0, 0, -.007); pud(K.kl, M.ty, .0026, .0165, .002, 0, 0, -.0100); K.klucz = new G.Group(); K.kl.add(K.klucz); pud(K.klucz, M.chr, .0024, .0095, .020, 0, 0, -.018); pud(K.klucz, M.ty, .0062, .0230, .026, 0, 0, -.040); const kr = bryla(K.klucz, new G.TorusGeometry(.0085, .0011, 6, 18), M.chr, 0, -.013, -.046); kr.rotation.y = .6; K.brel = new G.Group(); K.brel.position.set(0, -.020, -.046); K.klucz.add(K.brel); pud(K.brel, M.bre, .012, .026, .004, 0, -.014, 0); }
    dodaj('klucz', S, .034, -.03);
    // radio: na konsoli, a w elektryku na dolnej części ekranu
    const R = new G.Group(), dz = D.ekran ? .379 : .4025, sk = D.ekran ? 1.55 : 1.17; R.position.set(D.ekran ? 0 : -.020 * o.WX, (D.ekran ? .840 : .7545) + o.H0, dz); K.lew = new G.Vector3(.004, .705 + o.H0, .118); R.rotation.x = D.ekran ? 0 : -.05; R.scale.set(sk * o.WX, sk, sk); K.g.add(R); pud(R, M.ty, .212, .083, .008, 0, 0, .003);
    K.c = document.createElement('canvas'); K.c.width = 384; K.c.height = 84; K.x = K.c.getContext('2d'); K.t = new G.CanvasTexture(K.c); K.t.colorSpace = G.SRGBColorSpace; K.t.anisotropy = 8; const ek = bryla(R, new G.PlaneGeometry(.142, .031).rotateY(PI), new G.MeshBasicMaterial({ map: K.t }), -.024, .0195, -.0018); dodaj('ekran', ek, .03);
    K.gal = new G.Group(); K.gal.position.set(.076, .0145, -.002); R.add(K.gal); bryla(R, walec(.0205, .003, 28), M.gu, .076, .0145, -.002); bryla(K.gal, walec(.0150, .017, 28, .0168), M.gu, 0, 0, -.0085); bryla(K.gal, walec(.0125, .002, 28), M.chr, 0, 0, -.0172); pud(K.gal, M.bia, .0022, .0080, .001, 0, .0072, -.0184); dodaj('gal', K.gal, .024, -.01);
    K.prz = []; for (let i = 0; i < 6; i++) { const b = new G.Mesh(new G.PlaneGeometry(.0225, .0185).rotateY(PI), new G.MeshStandardMaterial({ map: napisy(), roughness: .6, emissive: '#ffffff', emissiveMap: napisy(), emissiveIntensity: .18 })), u = b.geometry.attributes.uv; for (let j = 0; j < 4; j++) u.setX(j, (u.getX(j) + i) / 6); const q = new G.Group(); q.position.set(.0345 - i * .0258, -.0215, -.003); q.add(b); b.position.z = -.0051; pud(q, M.gu, .0238, .0198, .010, 0, 0, 0); R.add(q); K.prz.push(q); dodaj('p' + i, q, .0155, -.004); }
    K.R = R;
  }
  function ekran(K, id) { // wyświetlacz odrysowuje się tylko przy zmianie
    const r = rad(id), gl = glT > czas, s = [r.w, r.n, r.g, gl].join(); if (s === K.stan) return; K.stan = s; const x = K.x; x.fillStyle = r.w ? '#2a1206' : '#0b0a09'; x.fillRect(0, 0, 384, 84); if (r.w) { x.fillStyle = '#ff9d3f'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = '800 37px Overpass,Arial'; x.fillText(gl ? 'GŁOŚNOŚĆ ' + r.g : NST[r.n].toUpperCase(), 14, 34, 356); for (let i = 0; i < 20; i++) { x.fillStyle = i < r.g ? '#ff9d3f' : '#5a2c10'; x.fillRect(14 + i * 18, 60, 13, 12); } } K.t.needsUpdate = true;
  }

  // ---------- używanie ----------
  const siegnij = ob => { AUTA.A.buda.worldToLocal(ob.getWorldPosition(reka.c)); reka.l = 0; reka.t = .38; };
  function kluczyk() {
    const A = AUTA.A, id = A.id, D = A.D; if (rozr.id === id) return; siegnij(A.kok.st); DZW.pstryk(); if (pali(id)) { ustaw(id, false); if (!D.prad) DZW.gasnie?.(!!D.ropa); return; }
    if (D.prad) { ustaw(id, true); return; } rozr.id = id; rozr.t = D.ropa ? 1.22 : .84; reka.t = rozr.t + .1; DZW.rozruch(id);
  }
  function stacja(n) { const id = AUTA.A.id, r = rad(id); if (n === r.n && r.w) return; r.n = n; r.w = 1; glT = 0; }
  function klik() {
    if (!AUTA.A || !cel) return false; const A = AUTA.A, K = A.kok, r = rad(A.id), c = cel; if (c.id === 'klucz') return kluczyk(), true; if (c.id === 'ekran') return false; siegnij(c.ob); DZW.pstryk(); if (c.id === 'gal' || c.id === 'p0') r.w = r.w ? 0 : 1; else { const i = +c.id[1]; stacja(i < 4 ? i : (r.n - 1 + (i === 4 ? 2 : 1)) % 3 + 1); } if (c.id[0] === 'p') c.wc = .14; K.stan = ''; return true;
  }
  function kreci(dy) { // kółko myszy albo gładzik; jeden ząbek = jeden stopień głośności
    if (!AUTA.A || !blisko) return false; kolo += dy; const n = Math.trunc(kolo / 34); if (!n) return true; kolo -= n * 34; const r = rad(AUTA.A.id), p = r.g; r.g = lim(r.g - lim(n, -3, 3), 0, 20); if (!r.w && n < 0) r.w = 1; if (r.g !== p) { glT = czas + 1.4; if (AC) DZW.tyk?.(.5); } const t = max(reka.t, .55); siegnij(AUTA.A.kok.gal); reka.t = t; return true;
  }
  function celuj() { // co jest pod kropką; liczy się odchyłka od środka części
    cel = null; blisko = patrzy = false; const A = AUTA.A, K = A?.kok; if (!K || pauza || FABULA.blok || ZEGAREK.e > .3) return; kam.getWorldDirection(kier); let b = 1; for (const c of K.cele) { wek.set(0, 0, c.dz).applyMatrix4(c.ob.matrixWorld).sub(kam.position); const t = wek.dot(kier); if (t <= 0) continue; const o = wek.addScaledVector(kier, -t).length(); if (c.id !== 'klucz') { if (o < .085) blisko = true; if (o < .15) patrzy = true; } if (o / c.r < b) { b = o / c.r; cel = c; } }
    if (cel?.id === 'klucz') blisko = false;
  }
  function podp() { // podpowiedzi pod kropką
    const A = AUTA.A; if (!A) return []; const r = rad(A.id), t = []; if (cel?.id === 'klucz') { if (rozr.id !== A.id) t.push(['Klik', A.D.prad ? pali(A.id) ? 'Wyłącz auto' : 'Włącz auto' : pali(A.id) ? 'Zgaś silnik' : 'Odpal silnik']); } else if (cel && cel.id !== 'ekran') { const i = +cel.id[1]; t.push(['Klik', cel.id === 'gal' || cel.id === 'p0' ? r.w ? 'Wyłącz radio' : 'Włącz radio' : i < 4 ? NST[i] : i === 4 ? 'Poprzednia stacja' : 'Następna stacja']); } if (blisko) t.push(['Kółko', 'Głośność']); return t;
  }
  function bezSilnika() { if (czas < gazT || rozr.id) return; gazT = czas + 6; krzyk(AUTA.A.D.prad ? 'Auto jest wyłączone' : 'Silnik jest zgaszony', AUTA.A.D.prad ? 'Najedź kropką na przycisk za kierownicą i kliknij' : 'Najedź kropką na kluczyk za kierownicą i kliknij'); }

  // ---------- dźwięk: silniki aut na chodzie i radio ----------
  const SIL = new Map(); let RA = null; // RA: źródło stacji i droga do głośników
  function silniki(gra) {
    const L = []; if (gra) for (const id in zap()) { const q = POST[id]; if (!q || AUTA.DANE[id]?.prad) continue; const d = Math.hypot(q.x - g.x, q.z - g.z); if (d < 75) L.push([d, id, q]); } L.sort((a, b) => a[0] - b[0]); const mam = new Set(L.slice(0, 3).map(l => l[1]));
    for (const [d, id, q] of L.slice(0, 3)) { let s = SIL.get(id); const D = TUNING.dane(id), ropa = !!D.ropa, Gl = D.glos || {}, nis = id === 'nissan' || !!Gl.nis; if (!s) { s = DZW.petla(ropa ? 'tdi1' : 'nissan'); if (!s) continue; s.moc *= ropa ? .95 : .62 * (Gl.g || 1); SIL.set(id, s); } const w = DZW.gdzie(q.x, q.z); DZW.na(s.s.playbackRate, ropa ? .99 + .012 * sin(czas * 7.3) : lim(860 * (Gl.n || 1) / 1120 * (nis ? 1 : .93), .5, 2) * (1 + .008 * sin(czas * 5.1))); DZW.na(s.f.frequency, 500 + 4200 * Math.exp(-w.d / 16)); DZW.na(s.p.pan, w.pan); DZW.na(s.a.gain, s.moc * [1, 1.1, 1.35, 1.45][D.wyd || 0] * (1 - lim((w.d - 45) / 28, 0, 1)) / (1 + (w.d / 6) ** 1.4)); }
    for (const [id, s] of SIL) if (!mam.has(id)) { s.koniec(.25); SIL.delete(id); }
  }
  function radia(gra) {
    let id = null, q = null; if (gra) { if (AUTA.A) { if (rad(AUTA.A.id).w) id = AUTA.A.id; } else { let b = 48; for (const k in zap()) { const p = POST[k]; if (!p || !st.rad?.[k]?.w) continue; const d = Math.hypot(p.x - g.x, p.z - g.z); if (d < b) { b = d; id = k; q = p; } } } }
    const r = id && rad(id); radio = !!id && r.n === 1; if (!AC?.radio) return; if (!RA) { const f = AC.createBiquadFilter(), n = AC.createBiquadFilter(), a = AC.createGain(), p = AC.createStereoPanner(); f.type = 'lowpass'; n.type = 'lowshelf'; n.frequency.value = 110; a.gain.value = 0; const o = AC.createDynamicsCompressor(); o.threshold.value = -9; o.knee.value = 6; o.ratio.value = 12; o.attack.value = .004; o.release.value = .12; AC.radio.connect(n).connect(f).connect(a).connect(o).connect(p).connect(AC.out); RA = { f, n, a, p, s: null, k: 0 }; }
    const k = id && r.n > 1 ? r.n : 0; if (RA.k !== k) { RA.s?.stop(AC.currentTime + .12); RA.s = k && DZW.mam ? DZW.zrodlo(k === 2 ? 'techno' : 'phonk', AC.radio) : null; RA.k = RA.s || !k ? k : 0; }
    if (!id) return DZW.na(RA.a.gain, 0, .05); const D = TUNING.dane(id), j = D.radio || 0, w = q ? DZW.gdzie(q.x, q.z) : null, mow = LUDNOSC.mowi || MENELE.slychac() ? .35 : 1;
    DZW.na(RA.f.frequency, w ? 420 + 900 * Math.exp(-w.d / 6) : [5200, 11000, 14000, 16000][j]); DZW.na(RA.n.gain, [0, 1, 6, 10][j]); DZW.na(RA.p.pan, w ? w.pan : 0); DZW.na(RA.a.gain, (r.g / 20) ** 1.5 * 1.6 * [0, 2.8, .42, .32][r.n] * [1, 1.1, 1.3, 1.5][j] * mow * (w ? .55 / (1 + (w.d / 5) ** 1.5) : 1), .05);
  }

  function krok(dt) {
    const A = AUTA.A, gra = trwa && !pauza; for (const id in zap()) if (!POST[id] && A?.id !== id) delete zap()[id];
    if (rozr.id) { if (A?.id !== rozr.id) rozr.id = null; else if ((rozr.t -= dt) <= 0) { const id = rozr.id; ustaw(id, true); AUTA.czuj.obr = A.D.ropa ? 1250 : 1650; } }
    // prawa ręka: gdy patrzysz na radio, leży na lewarku i nie zasłania; do kluczyka i pokręteł sięga tylko na chwilę
    reka.t -= dt; if (reka.t <= 0 && A?.kok) { reka.l = 1; if (patrzy) reka.c.copy(A.kok.lew); } const rc = A?.kok && (reka.t > 0 || patrzy) ? 1 : 0; reka.zb += ((A?.kok && patrzy ? 1 : 0) - reka.zb) * min(1, dt * 5); if (reka.w < .02) reka.p.copy(reka.c); else reka.p.lerp(reka.c, min(1, dt * 12)); reka.w += (rc - reka.w) * min(1, dt * 10);
    if (A?.kok) { const K = A.kok, on = pali(A.id), kr = rozr.id === A.id; K.g.visible = K.st.visible = true; if (K.klucz) { const c = kr ? -1.75 : on ? -1.05 : 0; K.kl.rotation.z += (c - K.kl.rotation.z) * min(1, dt * 16); K.brel.rotation.z = -K.kl.rotation.z + sin(czas * 9) * .06 * (on ? 1 : .2) - lim(AUTA.czuj.al || 0, -8, 8) * .05; } else K.lam.material.emissiveIntensity = on ? .9 : .12; const r = rad(A.id); K.gal.rotation.z = 2.3 - r.g / 20 * 4.6; for (const c of K.cele) if (c.id[0] === 'p') { c.wc = max(0, (c.wc || 0) - dt); c.ob.position.z = c.wc > 0 ? .0005 : -.003; } ekran(K, A.id); celuj(); } else { cel = null; blisko = false; }
    // spaliny z aut zostawionych na chodzie
    if ((gumaT -= dt) < 0) { gumaT = .16; for (const id in zap()) { const q = POST[id], D = AUTA.DANE[id]; if (!q || D.prad || Math.hypot(q.x - g.x, q.z - g.z) > 40 || rnd() > .55) continue; const W = (D.d.wydech || [])[0]; if (!W) continue; const s = sin(q.h), c = cos(q.h); POJAZDY.dym(q.x + s * W[2] + c * W[0], q.y + W[1], q.z + c * W[2] - s * W[0], -s * .3, -c * .3, 1, D.ropa ? .5 : .32); } }
  }
  function dzwiekKrok(gra) { silniki(gra); radia(gra); }
  const zejdz = m => { if (m?.kok) m.kok.g.visible = m.kok.st.visible = false; };
  return { buduj, klik, kreci, krok, dzwiekKrok, podp, pali, ustaw, bezSilnika, zejdz, reka, NST, rad, get kreciRozrusznik() { return !!rozr.id; }, get cel() { return cel && cel.id; }, get blisko() { return blisko; }, get kropka() { return !!AUTA.A && (blisko || !!cel || (A => { if (!A?.kok) return false; A.kok.st.getWorldPosition(poz).sub(kam.position).normalize(); kam.getWorldDirection(kier); return poz.dot(kier) > .955; })(AUTA.A)); }, stan: () => ({ zap: { ...zap() }, sil: [...SIL.keys()], radio, RA: RA && { k: RA.k, g: RA.a.gain.value, f: RA.f.frequency.value } }) };
})();
