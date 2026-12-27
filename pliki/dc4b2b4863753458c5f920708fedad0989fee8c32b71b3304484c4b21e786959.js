'use strict';
// Kukiriniarze: jeżdżą po wsi na elektrycznych hulajnogach i co jakiś czas się wywracają: w płot, na krawężniku albo w auto.
// Stany: jedzie → (celuje) → leci → lezy → wstaje → idzie → podnosi → jedzie.
const KUKIRIN = (() => {
  const { Bryly, il, PI, mix } = KAR, V = THREE.Vector3, sin = Math.sin, cos = Math.cos, abs = Math.abs, hyp = Math.hypot, kat = a => Math.atan2(sin(a), cos(a)), GORA = new V(0, 1, 0);
  const ILE = 4, KR = .135, DK = .235, D = { L: [], licz: { plot: 0, zywoplot: 0, kraweznik: 0, auto: 0, gleba: 0 }, przerwa: 6 }, L = D.L, KTO = [['mlody', '#e8641b', 1], ['chlop_b', '#2f9e4a', 1.01], ['mlody_b', '#e8641b', 1.02], ['dziadek', '#2b6fd0', .95]];
  const T = {
    plot: ['Kto tu, kurwa, postawił płot?!', 'Płot wyskoczył! Sam widział, wyskoczył!', 'Trzy sztachety. Kurwa, znowu będę je pół lata robił.', 'Hamulce są opcjonalne, mówili. Zajebiście, mówili.'],
    zywoplot: ['Miękko było. Tylko w dupę kłuje.', 'Żywopłot. No kurwa, żywy jak cholera.', 'Nic nie widzę, mam liść w oku!'],
    kraweznik: ['Krawężnik, kurwa! Pięć centymetrów i po zębach!', 'Unijny ten krawężnik, a boli jak nasz.', 'Kółko weszło, ja wyszedłem.', 'Kurwa, moje kolano! Drugie kolano też!'],
    auto: ['Gdzie parkujesz, baranie?!', 'Lakier to się spoleruje. Ja się, kurwa, nie spoleruję.', 'Miało być sześćdziesiąt na godzinę. Było. Do teraz.', 'Kto tu auto postawił? Na drodze? Dla aut?!'],
    gleba: ['Dziura. Jak zwykle, kurwa, dziura.', 'Nic się nie stało! Kurwa, wszystko się stało.', 'Tryb sport, kurwa. Nigdy więcej trybu sport.'],
    gracz: ['Ślepota, kurwa?! Hulajnoga jedzie!', 'Ty mi to, kurwa, odkupisz!', 'Patrz, jak jedziesz, do jasnej cholery!'],
    wstaje: ['Dobra, jeszcze jeździ. Ja gorzej.', 'Żona się nie może dowiedzieć.', 'Nikt nie widział, nic się nie stało.', 'Sześćdziesiąt dwa miałem na liczniku!'],
    uwaga: ['Z drogi, hulajnoga jedzie!', 'Uwaga, nie mam hamulców!', 'Lewa wolna!']
  };
  const LUDZKO = { auto: 'auto', gracz: 'auto' };
  // ---------- model hulajnogi ----------
  let M = null; const mat = () => M || (M = { mat: KAR.st3({ roughness: .62, metalness: .25, envMapIntensity: .5 }), gum: KAR.st3({ roughness: .95, envMapIntensity: .25 }), chr: KAR.st3({ roughness: .25, metalness: .9 }), blk: KAR.st3({ roughness: .45, envMapIntensity: .5 }) }), cien = g => { g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g; };
  let napisT = null; const napis = () => { if (napisT) return napisT; const t = new THREE.CanvasTexture(plotno(512, 96, (g, w, h) => { g.fillStyle = '#141416'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect((i * 17) % w, 0, 6, h); } g.fillStyle = '#f0641a'; g.font = 'italic 900 66px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KUKIRYN G60', w / 2, h / 2 + 3, 470); })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return napisT = new THREE.MeshStandardMaterial({ map: t, roughness: .9 }); };
  function kolo() { const B = new Bryly(); B.toczone('gum', [[.078, .030], [.100, .036], [.126, .026], [KR, 0], [.126, -.026], [.100, -.036], [.078, -.030]], '#18181a', 26); B.toczone('mat', [[0, .034], [.058, .032], [.080, .024], [.080, -.024], [.058, -.032], [0, -.034]], '#3a3d41', 22); B.toczone('chr', [[.060, .040], [.028, .040]], '#b9bec1', 20); return cien(B.grupa(mat())); }
  function hulajnoga(kol) {
    const G = new THREE.Group(), b = new THREE.Group(), B = new Bryly(); G.add(b); b.rotation.order = 'YXZ';
    B.szafa('mat', '#232428', [.135, .145, .205, .215], .27, -.43, y => y < .14 || y > .21 ? .095 : .105, .05, 3); B.pud('blk', -.108, .108, .150, .162, -.40, .24, kol); B.rura('mat', [[0, .19, .22], [0, .24, .33], [0, .30, .385]], [.045, .040, .036], '#232428', 10);
    for (const s of [-1, 1]) { B.rura('blk', [[s * .052, .18, -.38], [s * .055, .185, -.46], [s * .052, KR, -.55]], .015, kol, 7); B.rura('chr', [[s * .06, .20, -.40], [s * .058, .155, -.50]], .017, '#8d9296', 8); } B.lata('blk', il(10).map(t => { const a = mix(-.5, 1.3, t); return [-1, 0, 1].map(e => [e * .045, KR + cos(a) * .160, -.55 - sin(a) * .160]); }), '#17181a'); B.pud('blk', -.03, .03, .245, .275, -.70, -.685, '#c01a18'); b.add(cien(B.grupa(mat())));
    const p = new THREE.Mesh(new THREE.PlaneGeometry(.60, .17).rotateX(-PI / 2).rotateY(PI / 2), napis()); p.position.set(0, .2165, -.08); p.receiveShadow = true; b.add(p);
    const k = new THREE.Group(); k.position.set(0, .30, .40); b.add(k); const F = new Bryly(), q = (x, y, z) => [x, y - .30, z - .40]; F.rura('mat', [q(0, .27, .41), q(0, .75, .365), q(0, 1.185, .325)], [.027, .023, .020], '#26282c', 12); F.rura('blk', [q(0, .40, .398), q(0, .47, .391)], .031, kol, 12);
    for (const s of [-1, 1]) { F.rura('blk', [q(s * .02, .30, .42), q(s * .058, .25, .47), q(s * .058, KR, .52)], .016, kol, 7); F.rura('mat', [q(s * .02, 1.185, .325), q(s * .20, 1.19, .315), q(s * .29, 1.185, .30)], .013, '#26282c', 8); F.rura('gum', [q(s * .19, 1.19, .316), q(s * .30, 1.184, .299)], .0185, '#101011', 10); F.rura('chr', [q(s * .15, 1.18, .345), q(s * .27, 1.172, .345)], .006, '#a9afb2', 6); }
    F.lata('blk', il(10).map(t => { const a = mix(-1.1, .9, t); return [-1, 0, 1].map(e => q(e * .045, KR + cos(a) * .162, .52 + sin(a) * .162)); }), '#17181a'); F.pud('blk', -.045, .045, 1.20 - .30, 1.215 - .30, .29 - .40, .35 - .40, '#0b2a34'); F.pud('chr', -.035, .035, 1.02 - .30, 1.075 - .30, .355 - .40, .395 - .40, '#dfe6ea'); k.add(cien(F.grupa(mat())));
    const w = [kolo(), kolo()]; w[0].position.set(0, KR - .30, .12); k.add(w[0]); w[1].position.set(0, KR, -.55); b.add(w[1]); return { G, b, k, w };
  }

  // ---------- przeszkody, w które da się wjechać ----------
  const PS = new Map(); function ploty() { for (const q of [...M_PLOTY(), ...PARKING.plot]) { const k = klucz(q[0], q[1]); PS.has(k) ? PS.get(k).push(q) : PS.set(k, [q]); } }
  const M_PLOTY = () => window.M_PL || []; // te same ogrodzenia, które stoją na mapie (centrum.js)
  const wolno = (x, z, X, Z) => { for (let i = 1; i < 6; i++) { const t = i / 6; if (wDomu(x + (X - x) * t, z + (Z - z) * t, .35)) return false; } return true; };
  function cele(p) { // co jest w zasięgu przed kołem
    const s = sin(p.h), c = cos(p.h), o = [], spr = (x, z, t, e = {}) => { const dx = x - p.x, dz = z - p.z, P = dx * s + dz * c, q = dx * c - dz * s; if (P < 6 || P > 19 || abs(q) > P * .55) return; if (abs(teren(x, z) - p.y) > 1.3 || !wolno(p.x, p.z, x - dx / hyp(dx, dz) * 1.4, z - dz / hyp(dx, dz) * 1.4)) return; o.push({ x, z, t, ...e }); };
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of PS.get(klucz(p.x + a * 25, p.z + b * 25)) || []) spr(q[0], q[1], q[5] === 1 ? 'zywoplot' : 'plot', { a: q[4] });
    if (p.k === 1) for (const b of [-1, 1]) { const x = p.x + s * 10 + c * b * 3.3, z = p.z + c * 10 - s * b * 3.3, y = CHODNIK(x, z); if (y > -1e8) { const D1 = droga(x, z), X = x + (D1.px - x) * .12, Zz = z + (D1.pz - z) * .12; spr(X, Zz, 'kraweznik'); } }
    for (const w of POJAZDY.stoja) if (abs(w.x - p.x) < 20 && abs(w.z - p.z) < 20) spr(w.x, w.z, 'auto', { r: 1.0 }); for (const id in POST) if (AUTA.DANE[id]) spr(POST[id].x, POST[id].z, 'auto', { r: 1.0 }); { const p = MLEKO.lezy(); if (p) spr(p.x, p.z, 'auto', { r: 1.0 }); } return o;
  }

  // ---------- jazda ----------
  const dobra = e => e.k > 0 && e.k < 4 && !e.pod;
  function nast(p) { const w0 = wezly[p.a], o = w0.e.filter(e => dobra(e) && e.l > .4), w = o.filter(e => e.n !== p.pop), z = w.length ? w : o; if (!z.length) return false; const d = e => hyp(wezly[e.n].x - g.x, wezly[e.n].z - g.z), e = z.length > 1 && rnd() < .78 ? z.reduce((a, b) => (d(b) < d(a)) === !p.byl ? b : a) : wyb(z); p.b = e.n; p.l = Math.max(e.l, .4); p.k = e.k; p.w = e.w; return true; }
  const os = (p, s) => { let a = wezly[p.a], b = wezly[p.b], t = s / p.l; const dx = (b.x - a.x) / p.l, dz = (b.z - a.z) / p.l; t = Math.min(t, 1.6); return [a.x + (b.x - a.x) * t + dz * p.o, a.z + (b.z - a.z) * t - dx * p.o]; };
  function wypusc(p, n = wPoblizu(rnd() < .7 ? 1 : 2, 150, 330, true)) { if (n < 0) return; Object.assign(p, { a: n, pop: -1, p: 0, byl: false, stan: 'jedzie', cel: null, plan: false, o: 0, t: 0, obok: 0, zla: 0 }); if (!nast(p)) return; p.o = p.cO = -Math.max(.3, p.w / 2 - .6); const [x, z] = os(p, 0), B = wezly[p.b]; p.x = x; p.z = z; p.y = naziemia(x, z, wezly[n].y + 1); p.h = Math.atan2(B.x - x, B.z - z); p.v = p.vm = 7 + rnd() * 4.5; p.jest = true; p.sx = p.x; p.sz = p.z; p.sh = p.h; p.prz = 0; p.sk.b.rotation.set(0, 0, 0); p.sk.b.position.set(0, 0, 0); p.c.obj.rotation.set(0, p.h, 0, 'YXZ'); poza(p, -1); }
  function znikaj(p) { p.jest = false; p.am.a = -1; p.uz = false; p.c.obj.visible = p.sk.G.visible = false; }
  function jedz(p, dt) {
    const d = p.d; if (d < 38) p.byl = true; if (p.byl && d > 190) p.byl = false; let vc = p.vm * (p.w < 3.6 ? .8 : 1);
    // rzut na odcinek i punkt przed kołem
    let A = wezly[p.a], B = wezly[p.b], dx = (B.x - A.x) / p.l, dz = (B.z - A.z) / p.l; p.p = Math.max(p.p, (p.x - A.x) * dx + (p.z - A.z) * dz); let i = 0; while (p.p > p.l - .6 && i++ < 8) { p.p = Math.max(0, p.p - p.l); p.pop = p.a; p.a = p.b; if (!nast(p)) { p.zla = 9; return; } A = wezly[p.a]; B = wezly[p.b]; dx = (B.x - A.x) / p.l; dz = (B.z - A.z) / p.l; const pr = (p.x - A.x) * dx + (p.z - A.z) * dz; p.p = Math.max(0, Math.min(pr, p.l)); }
    let oc = -Math.max(.3, p.w / 2 - .6); { const s = sin(p.h), c = cos(p.h), X = g.x - p.x, Z = g.z - p.z, P = X * s + Z * c, q = X * c - Z * s; if (P > 0 && P < 9 && abs(q) < 1.6 && !p.cel) { oc += q > 0 ? -1.3 : 1.7; if (!p.krz || czas > p.krz) { p.krz = czas + 9; if (!LUDNOSC.mowi && d < 20 && rnd() < .6) LUDNOSC.powiedz(p, wyb(T.uwaga)); } } } p.o += lim(oc - p.o, -2 * dt, 2 * dt);
    let [tx, tz] = os(p, p.p + 2.2 + p.v * .28); if (p.cel) { tx = p.cel.x; tz = p.cel.z; vc = Math.max(vc, 7.5); }
    const hc = Math.atan2(tx - p.x, tz - p.z), r = kat(hc - p.h), sk = lim(r * 2.6, -2.4, 2.4); if (abs(r) > .5 && !p.cel) vc = Math.min(vc, 4.2); p.v += lim(vc - p.v, -7 * dt, 3.2 * dt); p.h += sk * Math.min(1, p.v / 3) * dt; p.prz += (lim(-sk * p.v * .035, -.34, .34) - p.prz) * Math.min(1, dt * 7); p.kr = sk * .16 + (p.cel ? sin(czas * 23) * .22 : sin(czas * 1.7 + p.los) * .02);
    const nx = p.x + sin(p.h) * p.v * dt, nz = p.z + cos(p.h) * p.v * dt, W = wDomu(nx, nz, .25); if (W && !W.b.wyl) { if (d < 90) return wypadek(p, 'gleba'); p.zla = 9; return; } p.x = nx; p.z = nz; const y = naziemia(nx, nz, p.y + 1.2); p.y += (y - p.y) * Math.min(1, dt * 16); if (hyp(tx - p.x, tz - p.z) > 14) p.zla += dt; else p.zla = 0;
    // raz na przejazd obok gracza może się coś stać
    if (d < 48 && !p.los2) { p.los2 = true; p.plan = rnd() < .62; p.planT = 8; } if (d > 120) p.los2 = p.plan = false;
    if (p.plan && !p.cel && D.przerwa <= 0 && d < 60) { p.planT -= dt; const wid = widzi(p); if (wid || p.planT < 3) { const C = cele(p); if (C.length) { const m = Math.min(...C.map(q => D.licz[q.t])), w = C.filter(q => D.licz[q.t] === m); p.cel = wyb(w); p.celT = 0; } else if (p.planT < 0) return wypadek(p, 'gleba'); } }
    if (p.cel) { p.celT += dt; const l = hyp(p.cel.x - p.x, p.cel.z - p.z); if (l < (p.cel.r || .35) + .55) return wypadek(p, p.cel.t, p.cel); if (p.celT > 4) p.cel = null; }
    // cudze auta i gracz
    for (const a of jadace) if (a.a >= 0 && a.t !== 'kuk') { const X = p.x - a.m.position.x, Z = p.z - a.m.position.z; if (abs(X) > 6 || abs(Z) > 6 || abs(a.m.position.y - p.y) > 2) continue; const s = sin(a.h), c = cos(a.h), P = X * s + Z * c, q = X * c - Z * s; if (abs(P) < a.dl + .25 && abs(q) < .92) { a.hamuj = a.stop = czas + 4.5; DZW.klakson(a); return wypadek(p, 'auto', null, { vx: s * a.v * .75, vz: c * a.v * .75 }); } }
    if (d < 6 && abs(g.y - p.y) < 1.5) gracz1(p);
  }
  const widzi = p => { const e = kam.matrixWorld.elements, x = p.x - g.x, z = p.z - g.z; return (x * -e[8] + z * -e[10]) / (hyp(x, z) || 1) > .45; };
  function gracz1(p) {
    if (AUTA.autem()) { const o = AUTA.obrys(g, p.x, p.z, .28); if (!o) return; const v = abs(g.v); if (v > 1.5) AUTA.stuk(Math.min(v, 5.9), [wyb(['Kukiriniarz na masce', 'Hulajnoga w zderzaku']), 'Tryb sport się skończył.']); wypadek(p, 'gracz', null, { vx: sin(g.h) * g.v * .8 + o.x * 2, vz: cos(g.h) * g.v * .8 + o.z * 2 }); p.x += o.x * o.d; p.z += o.z * o.d; }
    else if (g.gleba <= 0 && hyp(g.x - p.x, g.z - p.z) < (g.pieszo ? .6 : .8)) { wypadek(p, 'gracz'); if (!g.pieszo && !SKUTER.A && g.v > 2) gleba(['Czołówka na dwóch kółkach', 'Razem cztery kółka i zero hamulców.']); }
  }

  // ---------- wywrotka ----------
  const DS = []; let dN = 0; function deski(x, y, z, vx, vz) { for (let i = 0; i < 7; i++) { let q = DS[dN % 14]; if (!q) { q = DS[dN % 14] = { m: new THREE.Mesh(new THREE.BoxGeometry(.09, .022, .5 + (dN % 4) * .16), new THREE.MeshLambertMaterial({ color: ['#a87a52', '#8f6b48', '#b99468'][dN % 3] })) }; q.m.castShadow = true; scena.add(q.m); } dN++; Object.assign(q, { x: x + (rnd() - .5) * .8, y: y + .3 + rnd() * .5, z: z + (rnd() - .5) * .8, vx: vx * (.2 + rnd() * .5) + (rnd() - .5) * 3, vy: 1.5 + rnd() * 3, vz: vz * (.2 + rnd() * .5) + (rnd() - .5) * 3, r: rnd() * 6, wr: (rnd() - .5) * 14, t: 40 }); q.m.visible = true; } }
  function deskiKrok(dt) { for (const q of DS) if (q.t > 0) { q.t -= dt; const y = naziemia(q.x, q.z, q.y + 1) + .02; if (q.y > y || q.vy > 0) { q.vy -= 9.8 * dt; q.x += q.vx * dt; q.z += q.vz * dt; q.y = Math.max(y, q.y + q.vy * dt); q.r += q.wr * dt; q.m.rotation.set(q.r, q.wr, 0); if (q.y <= y) q.m.rotation.set(0, q.wr, 0); } q.m.position.set(q.x, q.y, q.z); if (q.t <= 0) q.m.visible = false; } }
  function wypadek(p, t, cel, ud) {
    const v = p.v, s = sin(p.h), c = cos(p.h), K = t === 'gracz' ? 'auto' : t, [f, up, ob, sk] = { plot: [.50, 3.5, 1.5, -.12], zywoplot: [.36, 2.9, 1.5, .05], kraweznik: [.62, 2.6, 1.5, .55], auto: [.48, 4.0, 1.5, -.28], gleba: [.72, 2.0, 1.5, .8] }[K]; if (t !== 'gracz') D.licz[K]++; D.ost = { t, x: p.x, z: p.z, czas }; D.przerwa = 16 + rnd() * 16;
    Object.assign(p, { stan: 'leci', t: 0, typ2: t, cel: null, plan: false, bx: p.x, bz: p.z, by: p.y + DK + .92, vx: s * v * f + (ud?.vx || 0) * .6, vz: c * v * f + (ud?.vz || 0) * .6, vy: up + v * .06, ob: ob * PI, bh: p.h, sx: p.x, sz: p.z, sy: p.y, sh: p.h, svx: s * v * sk + (ud?.vx || 0) * .4, svz: c * v * sk + (ud?.vz || 0) * .4, swh: (rnd() < .5 ? -1 : 1) * (1.5 + rnd() * 3), bokS: rnd() < .5 ? -1 : 1, v: 0, mowil: 0 }); p.czL = 2 * p.vy / 9.8 + .18; p.am.a = -1;
    if (t === 'plot') deski(p.x + s * .5, p.y, p.z + c * .5, s * v, c * v); if (p.d < 160) DZW.wypadek(K, p.x, p.z, v);
  }
  const doScian = (x, z, X, Z) => wDomu(X, Z, .3) ? [x, z, true] : [X, Z, false];
  function po(p, dt) { // wszystko po uderzeniu
    p.t += dt; const c = p.c, R = LUDZIE.RUCH;
    // hulajnoga sunie, kładzie się na bok i podskakuje
    if (p.stan !== 'podnosi' && p.stan !== 'jedzie') { const h = Math.exp(-dt * 2.6); p.svx *= h; p.svz *= h; const [x, z, st1] = doScian(p.sx, p.sz, p.sx + p.svx * dt, p.sz + p.svz * dt); p.sx = x; p.sz = z; if (st1) p.svx = p.svz = 0; p.swh *= h; p.sh += p.swh * dt; const u = Math.min(1, (p.lT = p.stan === 'leci' ? p.t : 9) / .42), b = p.sk.b; b.rotation.set(p.stan === 'leci' ? sin(Math.min(1, p.t / .5) * PI) * -.55 : 0, 0, p.bokS * 1.40 * u * u, 'YXZ'); b.position.y = .09 * u + (p.stan === 'leci' ? abs(sin(p.t * 7)) * .22 * Math.exp(-p.t * 3) : 0); p.kr = p.bokS * .6; }
    if (p.stan === 'leci') { const [x, z, st1] = doScian(p.bx, p.bz, p.bx + p.vx * dt, p.bz + p.vz * dt); p.bx = x; p.bz = z; if (st1) p.vx = p.vz = 0; p.vy -= 9.8 * dt; p.by += p.vy * dt; const y = naziemia(p.bx, p.bz, p.by + .5); if (p.by < y + .16 && p.vy < 0) { p.stan = 'lezy'; p.t = 0; p.x = p.bx; p.z = p.bz; p.y = y; p.h = p.bh; p.dlL = 3.6 + rnd() * 2.6; c.obj.rotation.set(0, p.h, 0, 'YXZ'); R.lezy(c, p.t, {}); c.klatka(-1); if (p.d < 90) DZW.lup(p.x, p.z, .8); } else { const a = Math.min(1, p.t / p.czL) * p.ob, sP = sin(p.bh), cP = cos(p.bh), k = .92 * p.s; /* obrót wokół bioder */ c.obj.rotation.set(a, p.bh, 0, 'YXZ'); c.obj.position.set(p.bx - sP * sin(a) * k, p.by - cos(a) * k, p.bz - cP * sin(a) * k); R.leci(c, p.t * 1.4); c.klatka(dt, 14); p.x = p.bx; p.z = p.bz; return; } }
    if (p.stan === 'lezy') { const h = Math.exp(-dt * 5); p.vx *= h; p.vz *= h; const [x, z] = doScian(p.x, p.z, p.x + p.vx * dt * .7, p.z + p.vz * dt * .7); p.x = x; p.z = z; p.y = naziemia(x, z, p.y + 1); if (!p.mowil && p.t > .7) { p.mowil = 1; if (p.d < 24) { LUDNOSC.utnij(); LUDNOSC.powiedz(p, wyb(T[p.typ2])); } } R.lezy(c, p.t, { wstaje: gl(.8, 2, p.t) }); if (p.t > p.dlL) { p.stan = 'wstaje'; p.t = 0; } }
    else if (p.stan === 'wstaje') { R.stoj(c, p.t, { chwiej: 1.6 }); if (p.t < 1.0) c.cel({ mP: [0, .55 + p.t * .3, -.1], mR: [.35, 0, 0], led: [.4, 0, 0], rL: [.2, .35, .35], rP: [-.2, .35, .35], nL: [.16, .085, .15], nP: [-.16, .085, -.25] }); if (p.t > 2) { p.stan = 'idzie'; p.t = 0; if (rnd() < .5 && p.d < 20 && !LUDNOSC.mowi) LUDNOSC.powiedz(p, wyb(T.wstaje)); } }
    else if (p.stan === 'idzie') { const X = p.sx + cos(p.sh) * .45 * -p.bokS, Z = p.sz + sin(p.sh) * .45 * p.bokS, dx = X - p.x, dz = Z - p.z, l = hyp(dx, dz); if (l < .25 || p.t > 14) { p.stan = 'podnosi'; p.t = 0; p.lr = p.sk.b.rotation.z; } else { p.h += kat(Math.atan2(dx, dz) - p.h) * Math.min(1, dt * 6); const v = .95; const X1 = p.x + dx / l * v * dt, Z1 = p.z + dz / l * v * dt, [x, z] = p.t > 2.5 ? [X1, Z1] : doScian(p.x, p.z, X1, Z1); /* płot w końcu przełazi */ p.x = x; p.z = z; p.y = naziemia(x, z, p.y + 1); p.f = (p.f || 0) + v / 1.1 * dt; R.idz(c, p.f, v, { cz: v / 1.1, pijany: 1.3 }); } }
    else if (p.stan === 'podnosi') { const u = gl(.5, 1.5, p.t), b = p.sk.b; p.h += kat(p.sh - p.h) * Math.min(1, dt * 5); b.rotation.z = p.lr * (1 - u); b.position.y = .09 * (1 - u); R.stoj(c, p.t, {}); const w = 1 - u; c.cel({ mR: [.5 * w, 0, 0], led: [.45 * w + .05, 0, 0], kl: [.3 * w + .05, 0, 0], rL: [.22, .35 + .60 * u, .40], rP: [-.22, .35 + .60 * u, .40], cL: [1.1], cP: [1.1] }); p.y = naziemia(p.x, p.z, p.y + 1); if (p.t > 1.9) { p.stan = 'jedzie'; p.t = 0; p.x = p.sx; p.z = p.sz; p.h = p.sh; p.v = 0; p.prz = 0; p.am.a = 0; p.byl = true; b.rotation.set(0, 0, 0); b.position.set(0, 0, 0); cofnij(p); } }
    if (p.stan === 'jedzie') return; if (p.mow > 0) LUDZIE.gada(c, p.mowT, 1, null); c.obj.position.set(p.x, p.y, p.z); c.obj.rotation.set(0, p.h, 0, 'YXZ'); c.klatka(dt, p.stan === 'wstaje' ? 3.4 : p.stan === 'lezy' ? 6 : 10);
  }
  // po podniesieniu: najbliższa droga, w tę stronę, w którą stoi hulajnoga
  function cofnij(p) { let b = null, bd = 1e9; for (let a = -1; a < 2; a++) for (let e = -1; e < 2; e++) for (const s of siatka.get(klucz(p.x + a * SK, p.z + e * SK)) || []) { if (!(s.k > 0 && s.k < 4)) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, t = lim(((p.x - s.ax) * dx + (p.z - s.az) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = hyp(p.x - s.ax - dx * t, p.z - s.az - dz * t); if (d < bd) { bd = d; b = s; } } if (!b) { p.zla = 9; return; } let A = wKlucz.get(b.ax + ',' + b.az), B = wKlucz.get(b.bx + ',' + b.bz); if ((b.bx - b.ax) * sin(p.h) + (b.bz - b.az) * cos(p.h) < 0) [A, B] = [B, A]; const e = wezly[A]?.e.find(e => e.n === B); if (!e) { p.zla = 9; return; } p.a = A; p.b = B; p.pop = -1; p.l = Math.max(e.l, .4); p.k = e.k; p.w = e.w; p.p = 0; }

  // ---------- poza na hulajnodze ----------
  function poza(p, dt) {
    const c = p.c, k = p.kr || 0, od = sin(czas * 1.6 + p.los) * .008, cz = p.cel ? sin(czas * 21) * .05 : 0, ky = (1.185 - DK) / p.s + .015, kz = .315 / p.s; c.zeruj().cel({ mP: [cz, .905 - (p.cel ? .06 : 0), -.10], mR: [.06, -.18, 0], led: [.08, .06, cz], kl: [.10 + od, .06, -cz], sz: [.02, .05, 0], gl: [-.10, k * .5, 0], nL: [.035, .085, .15], nP: [-.05, .085, -.19], sL: [0, .12], sP: [.05, -.65], kL: [.10, 0, 1], kP: [-.16, 0, 1], rL: [.245, ky, kz - k * .24], rP: [-.245, ky, kz + k * .24], lL: [.8, -.7, -.3], lP: [-.8, -.7, -.3], uL: [-1, .05, 0, 1], uP: [1, .05, 0, 1], cL: [1.15], cP: [1.15], pow: [p.cel ? 0 : .12], szcz: [p.cel ? .3 : 0] }); if (p.mow > 0) LUDZIE.gada(c, p.mowT, 1, null); c.klatka(dt, 10);
  }
  const gl = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  let gotowe = false, kl1 = 0;
  function start() {
    if (gotowe) return; ploty(); KTO.slice(0, ILE).forEach(([q, k, s], i) => { const c = new LUDZIE.Czlowiek(q), sk = hulajnoga(k), am = { a: -1, t: 'kuk', dl: .5, v: 0, h: 0, sr: 0, m: { position: new V(), rotation: { x: 0 }, visible: true } }; c.obj.scale.setScalar(s); c.dal.visible = false; c.obj.visible = sk.G.visible = false; scena.add(c.obj, sk.G); RUCHOME.push(c.obj, sk.G); L.push({ c, sk, am, s, D: { n: 'Kukiriniarz' }, los: i * 2.3, mow: 0, mowT: 0, uz: false, jest: false, d: 999, ma: 0, odl: 4 + i * 9 }); }); gotowe = true;
  }
  function krok(dt) {
    if (!gotowe) return; kl1++; D.przerwa -= dt; deskiKrok(dt); const ile = DOBA.noc > .6 ? 3 : ILE;
    L.forEach((p, i) => {
      if (!p.jest) { if (i < ile && (p.odl -= dt) < 0) { p.odl = 1.5; wypusc(p); } return; } p.d = hyp(p.x - g.x, p.z - g.z); if (p.d > 345 || p.zla > 2 && (p.d > 60 || !widzi(p)) || p.zla > 12) { p.odl = 5 + rnd() * 14; return znikaj(p); }
      const dl = p.d > 110 && kl1 % 2, D1 = dt + (p.zal || 0); if (dl) { p.zal = D1; return; } p.zal = 0; p.uz = true; const jz = p.stan === 'jedzie'; jz ? jedz(p, D1) : po(p, D1); if (!p.jest) return;
      const S = p.sk, wid = p.d < 230; S.G.visible = p.c.obj.visible = wid; const bl = p.d < 17; p.c.cialo.visible = bl; p.c.dal.visible = !bl;
      if (p.stan === 'jedzie') { p.sx = p.x; p.sz = p.z; p.sh = p.h; const s = sin(p.h), c = cos(p.h), po1 = -Math.atan2(naziemia(p.x + s * .5, p.z + c * .5, p.y + 1) - naziemia(p.x - s * .5, p.z - c * .5, p.y + 1), 1); p.poch = (p.poch || 0) + (po1 - (p.poch || 0)) * Math.min(1, D1 * 10); S.G.position.set(p.x, p.y, p.z); S.G.rotation.set(p.poch, p.h, p.prz, 'YXZ'); p.c.obj.rotation.set(p.poch * .4, p.h, p.prz, 'YXZ'); p.c.obj.position.set(p.x - c * sin(p.prz) * DK, p.y + DK * cos(p.prz), p.z + s * sin(p.prz) * DK); p.ma += D1; const co = p.d < 24 ? 1 : p.d < 60 ? 2 : 5; if (wid && kl1 % co === 0) { poza(p, p.ma); p.ma = 0; } for (const w of S.w) w.rotation.x = (w.rotation.x + p.v * D1 / KR) % 6.283185; }
      else { const y = naziemia(p.sx, p.sz, p.sy + 1); p.sy = y; S.G.position.set(p.sx, y, p.sz); S.G.rotation.set(0, p.sh, 0, 'YXZ'); }
      S.k.rotation.y = p.kr || 0; const a = p.am; a.a = p.stan === 'jedzie' ? 0 : -1; a.v = p.v; a.h = p.h; a.m.position.set(p.x, p.y, p.z); a.m.visible = wid; a.m.rotation.x = p.poch || 0;
    });
  }
  // kogo mają omijać auta: jadących i leżące hulajnogi razem z właścicielem
  const om = []; const omijaj = S => { om.length = 0; for (const s of S) om.push(s); for (const p of L) if (p.jest) { om.push(p); if (p.stan !== 'jedzie') om.push({ x: p.sx, z: p.sz }); } return om; };
  return Object.assign(D, { start, krok, omijaj, wypadek, cele, wypusc, znikaj, hulajnoga });
})();
