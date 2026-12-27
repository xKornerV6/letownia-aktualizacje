'use strict';
// Mleko: mleczarnia dzwoni co ok. 4 dni, przyczepkę z kankami trzeba zaczepić do auta z hakiem i zawieźć na granicę z Jordanowem. 500 zł.
// st.mle = { e: 1 przyjęte / 2 w drodze / 3 dowiezione }, st.mleT: kiedy najwcześniej zadzwonią, st.mleN: ile razy dowiezione
// st.przy = { x, y, z, h, za }: przyczepka w świecie (środek osi, przód w stronę dyszla); za: id auta, do którego jest zaczepiona
const MLEKO = window.MLEKO = (() => {
  const V = THREE.Vector3, { PI, sin, cos, abs, atan2, hypot, min, max, random: rnd } = Math, kat = a => atan2(sin(a), cos(a)), mix = (a, b, t) => a + (b - a) * t;
  const STAWKA = 500, PRZERWA = 96, CENA = 180, KTO = 'Mleczarz', LA = 2.38, HY = .46, ZAK = 1.05, ROZ = .80, RK = .30;
  const DP = { z0: -1.24, z1: 1.10, pol: .90 }, DY = { z0: 1.10, z1: 2.26, pol: .10 }; // obrys skrzyni z kołami i sam dyszel
  // mleczarnia: ściana szczytowa z wejściem (u wzdłuż ściany w stronę stodoły, v na podwórko); przyczepka czeka na podwórku dyszlem do wyjazdu
  const SC = { x: -124.71, z: 58.76, a: -2.172 }, START = { x: -122.5, z: 51.6, h: .41 };
  // zatoczka przy drodze na Jordanów, tuż przed znakiem granicy: p wzdłuż jazdy, q w prawo od środka zatoczki
  const ZA = { x: -783.2, z: 2220.7, h: -.23, dl: 13.5, sz: 3.1 }, zs = sin(ZA.h), zc = cos(ZA.h), zat = (p, q) => [ZA.x + zs * p - zc * q, ZA.z + zc * p + zs * q], wZat = (x, z) => { const a = x - ZA.x, b = z - ZA.z; return [a * zs + b * zc, -a * zc + b * zs]; };
  const f3 = v => { const s = v.toFixed(4); return '(' + s + ')'; };
  const glsl = () => `if(abs(vW.x-${f3(ZA.x)})<18.&&abs(vW.z-${f3(ZA.z)})<18.){vec2 r=vW.xz-vec2(${f3(ZA.x)},${f3(ZA.z)});float p=dot(r,vec2(${f3(zs)},${f3(zc)})),q=dot(r,vec2(${f3(-zc)},${f3(zs)}));float e=min(${f3(ZA.dl)}-abs(p)-max(0.,q)*.9,min(${f3(ZA.sz)}-q,q+4.5)),pl=smoothstep(-.25,.35,e+(d1.g-.5)*.9);vec3 ko=vec3(.40,.375,.33)*(.72+.5*d2.b)*(.80+.4*d3.r);ko*=1.-.22*smoothstep(.35,.0,abs(abs(q+.4)-.8));o=mix(o,ko,pl);zi*=1.-pl;} // zatoczka przy granicy z Jordanowem
`;
  let lampy = null, gotowe = false, G = null, kola = [], noga, bus, busB = [], O = null, OB = null, proba = 9, od = null, spin = 0, yo = null, rol = 0, stukT = 0, grz = 0, vyP = 0, pow = 0;
  const AK = [];

  // ---------- co mówią ----------
  // mało kwestii, bo każdą nagrywa człowiek
  const JADE = ['ja', 'Pięć stówek? Już zaczepiam.'], STOI_ = 'Stoi na podwórku, kanki przypięte. Podjedź tyłem i zaczep.', ZBIERA = 'Mleko dopiero się zbiera. Jak będzie, to zadzwonię.', ZGUBA = 'Przyczepka została w polu? Dobra, wystawię ją jeszcze raz.';
  const TEL = { raz: [['ja', 'Halo?'], ['g', 'Dzień dobry, mleczarnia. Mam przyczepkę pełną mleka i nikogo z hakiem.'], ['g', 'Trzeba ją zawieźć na granicę z Jordanowem. Pięć stówek od ręki.'], JADE, ['g', 'Tylko hak musi być. Jak nie ma, to mechanik założy.']],
    dalej: [['ja', 'Halo?'], ['g', 'Mleko znowu czeka. Trasa ta sama, pieniądze te same.'], JADE] };
  const TUTAJ = 'Tu, tu! Na pobocze!', ODCZEP = 'Odczep ją tutaj. Dalej już ja ciągnę.', CALE = 'Wszystkie kanki całe. Masz, pięć stówek.', DZIEKI = 'Dzięki. Polecam się.';

  // ---------- budowa ----------
  const KANKA = [[.001, 0], [.150, 0], [.162, .015], [.162, .355], [.150, .395], [.098, .440], [.095, .485], [.128, .490], [.128, .520], [.110, .535], [.035, .550], [.001, .552]], ALU = '#c4c9cc';
  function buduj(swiat) {
    // zlewnia: szyld nad wejściem, betonowa rampa i kanki
    const [rx, rz] = [cos(SC.a), sin(SC.a)], P = (u, v) => [SC.x + rx * u - rz * v, SC.z + rz * u + rx * v]; let Y = -1e9; for (const u of [1.1, 2.8, 4.5]) for (const v of [.1, 1.35]) Y = max(Y, teren(...P(u, v)));
    const Q = new CENTRUM.Zb(), f = CENTRUM.uklad(SC.x, SC.z, SC.a, Y), be = kolor('#c9c5ba'), k = kolor('#8f979c'), cz = kolor('#2b2f33');
    Q.bryla('beton', f, 1.10, 4.55, .04, 1.38, -.9, .46, be, 2); Q.bryla('gladki', f, 1.08, 4.57, 1.36, 1.41, .36, .47, kolor('#d8a414')); for (const u of [1.7, 2.8, 3.9]) Q.bryla('gladki', f, u - .08, u + .08, 1.40, 1.50, .02, .34, cz); Q.bryla('beton', f, .62, 1.10, .04, 1.0, -.9, .23, be, 2);
    const kan = (u, v, y, w = 1) => Q.obrot('gladki', f, u, v, KANKA.map(([r, h]) => [r * w, y + h * w]), 12, k); for (const [u, v] of [[1.42, .32], [1.80, .30], [2.19, .34], [2.60, .31], [3.02, .33], [3.45, .30], [1.60, .70], [2.02, .73], [3.30, .71]]) kan(u, v, .46);
    { const [x, z] = P(2.82, .71); CENTRUM.przeszkoda(x, z, SC.a, 3.5, 1.4, Y + .47); const [a, b] = P(2.45, .45); CENTRUM.przeszkoda(a, b, SC.a, 2.5, .8, Y + 1.0); const [c, d] = P(.86, .5); CENTRUM.przeszkoda(c, d, SC.a, .48, .96, Y + .23); }
    // waga i ławka z pustymi kankami przy ścianie
    { const y = teren(...P(-3.6, .6)) - Y; Q.bryla('gladki', f, -4.5, -2.75, .12, .55, y + .40, y + .45, kolor('#8f6a43')); for (const u of [-4.4, -2.85]) Q.bryla('gladki', f, u - .04, u + .04, .15, .52, y - .2, y + .40, cz); kan(-4.15, .33, y + .45, .8); kan(-3.75, .34, y + .45, .8); const [x, z] = P(-3.62, .33); CENTRUM.przeszkoda(x, z, SC.a, 1.75, .45, Y + y + .9); }
    swiat.kSl.push({ g: swiat.grupaZ(Q), x: SC.x, z: SC.z, r: 320 });
    const T = KOMIS.obr(1280, 176, (q, w, h) => { q.fillStyle = '#e9ece8'; q.fillRect(0, 0, w, h); q.strokeStyle = '#1d4f91'; q.lineWidth = 10; q.strokeRect(9, 9, w - 18, h - 18); q.fillStyle = '#1d4f91'; q.textBaseline = 'middle'; q.textAlign = 'center'; q.font = '900 104px Overpass,Arial'; q.fillText('MLECZARNIA', w * .43, h / 2 + 7, w * .60); q.font = '700 33px Overpass,Arial'; q.fillText('PUNKT', w * .85, 66); q.fillText('SKUPU MLEKA', w * .85, 108); const l = (n, a) => { for (let i = 0; i < n; i++) { q.fillStyle = `rgba(116,72,38,${a * rnd()})`; const X = rnd() < .5 ? rnd() * 60 : w - rnd() * 60; q.fillRect(X, rnd() * h, 2 + rnd() * 5, 8 + rnd() * 40); } }; l(60, .5); });
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.3, .59), T.m); m.position.set(...f(2.55, 2.62, .05)); m.rotation.y = atan2(-rz, rx); swiat.scena.add(m); swiat.kSl.push({ g: m, x: SC.x, z: SC.z, r: 320 }); D.szyld = m; }
    // zatoczka: bez trawy i drzew
    for (let p = -ZA.dl; p <= ZA.dl; p += .8) for (let q = -3; q <= ZA.sz + .4; q += .8) { const [x, z] = zat(p, q); TR.trawa[(lim((z - Z0) / 2, 0, (Z1 - Z0) / 2 - 1) | 0) * TW + (lim((x - X0) / 2, 0, TW - 1) | 0)] = 0; } drzewaBlisko(ZA.x, ZA.z, 22, (d, n) => { const [p, q] = wZat(d.x, d.z); if (abs(p) < ZA.dl + 1.5 && q > -7 && q < ZA.sz + 2) { DR.b[n * 4 + 2] = 0; dOsob[n] = 0; } });
  }
  // przyczepka: ocynkowana skrzynka na jednej osi, dyszel, piętnaście przypiętych kanek
  function budujPrzyczepke() {
    const B = new KAR.Bryly(), M = DOM.mat(), oc = '#9ea5a9', ci = '#7e868b', cz = '#191b1d', cr = '#a3161a', il = KAR.il, b = (n, x0, x1, y0, y1, z0, z1, k) => B.pud(n, x0, x1, y0, y1, z0, z1, k), pion = (n, x, y, z, T, k, s = 16) => B.lata(n, T.map(([r, h]) => il(s).map(t => [x + cos(t * 2 * PI) * r, y + h, z + sin(t * 2 * PI) * r])), k);
    b('blk', -.66, .66, .50, .54, -1.16, 1.06, '#7a6a50'); for (const x of [-.66, .635]) { b('blk', x, x + .025, .52, .86, -1.16, 1.06, oc); for (const z of [-1.15, -.42, .31, 1.02]) b('blk', x - (x < 0 ? .015 : -.018), x + (x < 0 ? .010 : .040), .50, .88, z, z + .035, ci); } for (const z of [-1.16, 1.035]) b('blk', -.66, .66, .52, .86, z, z + .025, oc); for (const [x0, x1, z0, z1] of [[-.68, -.625, -1.18, 1.08], [.625, .68, -1.18, 1.08], [-.68, .68, -1.18, -1.125], [-.68, .68, 1.025, 1.08]]) b('blk', x0, x1, .855, .885, z0, z1, ci);
    for (const x of [-.50, .46]) b('blk', x, x + .04, .42, .50, -1.10, 1.04, ci); b('blk', -.74, .74, .27, .33, -.03, .03, cz); for (const s of [-1, 1]) b('blk', s * .48 - .02, s * .48 + .02, .30, .46, -.05, .05, cz);
    for (const s of [-1, 1]) { B.rura('blk', [[s * .48, .46, 1.0], [s * .05, HY - .01, 1.86]], .026, ci, 8); const N = il(12).map(a => a * PI), pr = [.70, .92]; B.lata('blk', pr.map(x => N.map(a => [s * x, RK + sin(a) * .355, cos(a) * .375])), cz); B.lata('blk', [N.map(a => [s * .92, RK + sin(a) * .355, cos(a) * .375]), N.map(a => [s * .92, RK + sin(a) * .315, cos(a) * .335])], cz); }
    B.rura('blk', [[0, HY - .01, 1.70], [0, HY - .01, 2.26]], .030, ci, 8); b('blk', -.045, .045, HY - .035, HY + .045, 2.24, 2.44, '#b3161b'); B.rura('blk', [[0, HY + .045, 2.36], [0, HY + .10, 2.26], [0, HY + .10, 2.14]], .014, cz, 6);
    b('blk', -.62, .62, .33, .43, -1.20, -1.17, cz); for (const s of [-1, 1]) { b('emal', s * .52 - .075, s * .52 + .075, .345, .415, -1.215, -1.20, cr); B.lata('emal', [[[s * .30 - .055, .345, -1.206], [s * .30 + .055, .345, -1.206]], [[s * .30, .425, -1.206], [s * .30, .425, -1.206]]], '#d8351f'); b('emal', s * .672 - .010, s * .672 + .010, .60, .64, .70, .76, '#e08a1c'); } b('emal', -.17, .17, .34, .42, -1.212, -1.20, '#eceae2');
    for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) { const x = (i - 1) * .405, z = -.90 + j * .425; pion('chr', x, .54, z, KANKA, ['#c9ced1', '#bcc2c6', '#d0d4d6'][(i * 2 + j) % 3]); for (const s of [-1, 1]) B.rura('chr', [[x + s * .150, .54 + .375, z - .045], [x + s * .195, .54 + .40, z - .040], [x + s * .195, .54 + .40, z + .040], [x + s * .150, .54 + .375, z + .045]], .008, '#aab0b4', 5); }
    for (const z of [-.90, -.05, .80]) B.lata('mat', [-.008, .008].map(h => [[-.665, .80 + h], [-.56, .955 + h], [-.405, .985 + h], [0, .985 + h], [.405, .985 + h], [.56, .955 + h], [.665, .80 + h]].map(([x, y]) => [x, y, z + h * 2.6 + .14])), '#c4661a');
    G = new THREE.Group(); G.add(B.grupa(M)); { const N = new KAR.Bryly(); N.rura('chr', [[.10, .10, 1.84], [.10, .62, 1.84]], .020, '#9aa0a4', 8); N.rura('blk', [[.10, .62, 1.84], [.10, .66, 1.84], [.10, .66, 1.93]], .009, cz, 6); N.pud('blk', .05, .15, HY - .05, HY + .04, 1.79, 1.89, cz); noga = N.grupa(M); const K = new KAR.Bryly(); K.lata('mat', [[.001, .075], [.095, .075], [.10, .085], [.10, .115], [.095, .125], [.001, .125]].map(([r, x]) => il(14).map(a => [x, .10 + cos(a * 2 * PI) * r, 1.84 + sin(a * 2 * PI) * r])), cz); noga.add(K.grupa(M)); G.add(noga); }
    for (const s of [-1, 1]) { const K = new KAR.Bryly(), w = (r, x) => [r, s * x]; K.toczone('mat', [w(.17, -.075), w(.285, -.075), w(.30, -.055), w(.30, .055), w(.285, .075), w(.17, .075)], '#17181a', 26); K.toczone('blk', [w(.17, .075), w(.165, .035), w(.07, .030), w(.065, .065), w(.001, .068)], '#c9cdd0', 26); for (let i = 0; i < 4; i++) { const a = i / 4 * 2 * PI; K.jajo('chr', [s * .034, cos(a) * .10, sin(a) * .10], [.010, .013, .013], '#7c8286', 1, 4, 7); } const g1 = K.grupa(M); g1.position.set(s * ROZ, RK, 0); G.add(g1); kola.push(g1); }
    { const K = new KAR.Bryly(); for (const q of [-1, 1]) K.pud('lam', q * .52 - .070, q * .52 + .070, .35, .41, -1.220, -1.216, '#fff'); lampy = K.grupa({ ...M, lam: new THREE.MeshBasicMaterial({ color: '#f00', side: THREE.DoubleSide }) }); lampy = lampy.isMesh ? lampy : lampy.children[0]; lampy.visible = false; G.add(lampy.parent || lampy); }
    G.visible = false; G.rotation.order = 'YXZ'; scena.add(G); RUCHOME.push(G);
  }

  // ---------- zaczep ----------
  const hakZ = D => D.z0 - .09, maHak = id => !!TUNING.tun(id).hak, X = new V(), P = () => st.przy, mod = id => AUTA.A?.id === id ? AUTA.A : AUTA.gotowe[id], gdzieAuto = id => AUTA.A?.id === id && !g.pieszo ? g : POST[id];
  const kula = (id, q) => { const D = AUTA.DANE[id], z = hakZ(D); return [q.x + sin(q.h) * z, q.z + cos(q.h) * z]; }, zaczep = p => [p.x + sin(p.h) * LA, p.z + cos(p.h) * LA];
  // przyczepka stoi za autem w linii: po teleporcie albo wyjęciu auta z garażu
  function zaAutem(p, x, z, h) { p.h = h; p.x = x - sin(h) * LA; p.z = z - cos(h) * LA; od = null; yo = null; }
  // koła przyczepki toczą się tylko wzdłuż niej, więc oś idzie za kulą haka; przy cofaniu ucieka w drugą stronę, tak jak prawdziwa
  function idz(p, x, z, h) { p.h = atan2(x - p.x, z - p.z); const r = kat(p.h - h), zl = abs(r) > ZAK; if (zl) p.h = h + Math.sign(r) * ZAK; p.x = x - sin(p.h) * LA; p.z = z - cos(p.h) * LA; return zl; }
  function ciagnij(dt, x0, z0, h0, most) {
    const p = P(); if (!p || p.za !== AUTA.A?.id) return; const id = p.za, sx = p.x, sz = p.z, sh = p.h, K = () => { const [x, z] = kula(id, g); return od ? [x + od.x, z + od.z] : [x, z]; };
    if (od) { const k = Math.exp(-dt * 9); od.x *= k; od.z *= k; if (hypot(od.x, od.z) < .004) od = null; } let [x, z] = K(); { const [a, b] = zaczep(p); if (hypot(a - x, b - z) > 4) { zaAutem(p, x, z, g.h); p.y = g.y; return; } }
    let zl = idz(p, x, z, g.h), ud = 0, wyp = false;
    for (let i = 0; i < 6; i++) {
      const n = AUTA.wciska(p.x, p.z, p.h, DP, p.y, most); if (!n || n.d < .004) break; wyp = true; const s = sin(p.h), c = cos(p.h), wz = n.x * s + n.z * c, bo = n.x * c - n.z * s, D = n.d + .003, r = max(1, LA - n.o);
      ud = max(ud, -(g.vx * n.x + g.vz * n.z)); if (abs(wz) > .55 || zl) { g.x += n.x * D; g.z += n.z * D; AUTA.odbij(n.x, n.z); } else p.h -= bo * D / r; [x, z] = K(); p.x = x - sin(p.h) * LA; p.z = z - cos(p.h) * LA; { const q = kat(p.h - g.h); if (abs(q) > ZAK) { zl = true; p.h = g.h + Math.sign(q) * ZAK; p.x = x - sin(p.h) * LA; p.z = z - cos(p.h) * LA; } }
    }
    if (wyp) { const k = max(0, 1 - dt * 2.5); g.vx *= k; g.vz *= k; const n = AUTA.wciska(p.x, p.z, p.h, DP, p.y, most); if (n && n.d > .22) { const m = AUTA.wciska(sx, sz, sh, DP, p.y, most); if (!m || m.d < .22) { p.x = sx; p.z = sz; p.h = sh; g.x = x0; g.z = z0; g.h = h0; g.vx = g.vz = g.om = 0; } } if (ud > 1.2) { AUTA.stuk(min(ud, 5.9)); brzek(3); } }
    const vf = g.vx * sin(g.h) + g.vz * cos(g.h); if (zl) { g.om = (g.om || 0) * max(0, 1 - dt * 8); if (vf < -.3) { const k = max(0, 1 - dt * 7); g.vx *= k; g.vz *= k; if (czas > stukT) { stukT = czas + 6; FABULA.mysl('Złamało się. Trzeba podjechać do przodu i wyprostować.', 3.5); brzek(2); } } } // dyszel oparł się o zderzak
    g.v = g.vP = g.vx * sin(g.h) + g.vz * cos(g.h); const ds = (p.x - sx) * sin(p.h) + (p.z - sz) * cos(p.h); spin += ds / RK;
  }
  // auto z pełną przyczepką: ten sam silnik i hamulce, ale 500 kg więcej
  const zCiezarem = D => { const p = P(); if (!p || p.za !== AUTA.A?.id) return D; return D.zPrz?.m0 === D.moc ? D.zPrz : D.zPrz = Object.assign(Object.create(D), { m0: D.moc, moc: D.moc * .76, start: D.start * .80, ham: (D.ham || 1) * .80, vmax: D.vmax * .90 }); };
  // brzęczenie kanek
  function brzek(n = 1, v = .02) { if (!AC || pauza) return; for (let i = 0; i < n; i++) { const f = 1500 + rnd() * 1700; ton('triangle', f, f * .985, .10 + rnd() * .10, v * (.5 + rnd()), rnd() * .12); } trzask(.03, v * 1.6); }

  // ---------- co widać ----------
  function rys(dt) {
    const p = P(); if (!G) return; if (!p) { G.visible = false; return; }
    { const ham = p.za && !g.pieszo && (kl.stop && g.v > .5 || kl.skok), j = p.za && (KOKPIT.pali(p.za) || ham) ? ham ? 1 : DOBA.noc > .3 ? .28 : 0 : 0; lampy.visible = j > 0; if (j) lampy.material.color.setRGB(j, .04 * j, .025 * j); } // światła idą z gniazdka przy haku: pozycyjne po zmroku, mocniejsze przy hamowaniu
    const d = hypot(p.x - g.x, p.z - g.z); G.visible = d < 300; if (!G.visible) return; const cz = d < 70; if (G.cz !== cz) { G.cz = cz; G.traverse(o => { if (o.isMesh) o.castShadow = cz; }); }
    const s = sin(p.h), c = cos(p.h), y1 = (p.y ?? naziemia(p.x, p.z, 1e4)) + 1.2, yL = naziemia(p.x + c * ROZ, p.z - s * ROZ, y1), yP = naziemia(p.x - c * ROZ, p.z + s * ROZ, y1), y = (yL + yP) / 2, k = yo === null ? 1 : min(1, dt * 16); yo = yo === null ? y : yo + (y - yo) * k; rol += (atan2(yL - yP, 2 * ROZ) - rol) * k; p.y = y;
    let yh; if (p.za) { const m = mod(p.za); if (m) { X.set(0, .455, hakZ(m.D)).applyMatrix4(m.buda.matrixWorld); yh = X.y; } } yh ??= naziemia(p.x + s * 1.84, p.z + c * 1.84, y1) + HY; G.position.set(p.x, yo, p.z); G.rotation.set(-atan2(yh - HY - yo, LA), p.h, rol); noga.position.y = p.za ? .24 : 0; for (const q of kola) q.rotation.x = spin;
    // kanki brzęczą na nierównościach
    const v = abs(g.v); if (p.za && !g.pieszo && v > 1.5) { const vy = (yo - (rys.y ?? yo)) / max(dt, .001), a = abs(vy - vyP); vyP = vy; grz -= dt * (v > 2 ? 1 : 0) * (droga(p.x, p.z, p.y).d < 0 ? min(1.2, v * .05) : min(4, v * .5)) + min(.5, a * .10); if (grz < 0) { grz = .5 + rnd() * 1.4; brzek(1 + (rnd() * 2 | 0), min(.022, .006 + v * .0009)); } } rys.y = yo;
  }

  // ---------- zaczepianie ----------
  function najAuto() { const p = P(), [x, z] = zaczep(p); let b = null; for (const id in POST) { const D = AUTA.DANE[id]; if (!D || abs(POST[id].x - x) > 12 || abs(POST[id].z - z) > 12) continue; const [a, c] = kula(id, POST[id]), d = hypot(a - x, c - z); if (!b || d < b.d) b = { id, d, x: a, z: c, r: abs(kat(POST[id].h - p.h)) }; } return b && b.d < 7 ? b : null; }
  function zaczepiaj() {
    const p = P(); if (p.za) { p.za = 0; yo = null; dzwZaczep(); odswiezStoi(); if (wMecie(p) && st.mle?.e === 2) { st.mle.e = 3; krzyk('Mleko dowiezione!', 'Odbiorca czeka z pieniędzmi.'); } else if (st.mle?.e === 2) FABULA.mysl('Przyczepka zostaje tutaj. Jest zaznaczona na mapie.', 3.5); return; }
    if (!st.mle) return FABULA.mysl('To już nie moja przyczepka.', 2.5); if (st.mle.e === 3) return FABULA.mysl('Ta już dojechała.', 2.5); const b = najAuto(); if (!b) return FABULA.mysl('Trzeba podjechać tu tyłem autem z hakiem.', 3.5); if (!FABULA.kluczyki(b.id)) return FABULA.mysl('To nie moje auto.', 2.5);
    if (!maHak(b.id)) return FABULA.mysl('To auto nie ma haka. Mechanik zakłada go za ' + CENA + ' zł.', 4.5); if (b.r > 1) return FABULA.mysl('Za krzywo. Auto musi stać do przyczepki tyłem.', 3.5); if (b.d > 1.6) return FABULA.mysl('Jeszcze ' + (b.d < 2.6 ? 'trochę' : 'kawałek') + ' do tyłu.', 2.5);
    const [x, z] = zaczep(p); od = { x: x - b.x, z: z - b.z }; p.za = b.id; dzwZaczep(); odswiezStoi(); if (st.mle.e === 1) { st.mle.e = 2; krzyk('Zaczepione!', 'Zawieź mleko na granicę z Jordanowem. Meta jest na mapie.'); } if (!st.mleH) { st.mleH = 1; setTimeout(() => trwa && FABULA.mysl('Ciężka. Hamować wcześniej, a cofać powoli, bo przyczepka idzie w drugą stronę.', 6), 2600); }
  }
  const dzwZaczep = () => { if (!AC) return; trzask(.07, .30); ton('square', 210, 95, .07, .10); ton('triangle', 1250, 1180, .16, .07, .05); brzek(2, .012); }, wMecie = p => { const [a, b] = wZat(p.x, p.z); return abs(a) < ZA.dl + 5 && b > -6.5 && b < ZA.sz + 3; };
  function ustawPrzyczepke() { st.przy = { x: START.x, z: START.z, y: naziemia(START.x, START.z, 1e4), h: START.h, za: 0 }; od = null; yo = null; spin = 0; if (!wolneMiejsce()) for (const id in POST) { const q = POST[id]; if (AUTA.DANE[id] && hypot(q.x - START.x, q.z - START.z) < 4.6) { const m = AUTA.miejsce(q.x + 9, q.z + 14, q.h); if (m) postaw(id, m); } } odswiezStoi(); }
  const wolneMiejsce = () => { for (const id in POST) if (hypot(POST[id].x - START.x, POST[id].z - START.z) < 4.6) return false; return true; };

  // ---------- telefon i rozmowy ----------
  function zadzwon(test) {
    if (test && st.mle) return FABULA.mysl('Jedna przyczepka już czeka. Najpierw tamta.', 3); const raz = !st.mleN && !st.mleR;
    return TELEFON.dzwon({ kto: KTO, l: raz ? TEL.raz : TEL.dalej, po: przyjmij, nie() { st.mleT = st.czas + 24; FABULA.mysl('Innym razem.', 2.5); }, brak() { st.mleT = st.czas + 2.5; FABULA.mysl('Nieodebrane. Jak ważne, to zadzwoni jeszcze raz.', 4); } });
  }
  function przyjmij() { st.mle = { e: 1 }; st.mleR = 1; ustawPrzyczepke(); krzyk('Robota: mleko', 'Mleczarnia jest zaznaczona na mapie. 500 zł.' + (mamHak() ? '' : ' Hak zakłada mechanik.')); }
  const mamHak = () => ['passat', ...Object.keys(st.auta || {})].some(maHak);
  function mleczarz() {
    if (O.dalej()) return; const e = st.mle?.e, p = P(); if (e === 2 && p && !p.za && hypot(p.x - START.x, p.z - START.z) > 40) return O.gadaj([['g', ZGUBA]], () => { if (st.mle?.e === 2 && !P()?.za) { ustawPrzyczepke(); st.mle.e = 1; } });
    O.gadaj([['g', e && e < 3 ? STOI_ : ZBIERA]]);
  }
  function odbiorca() { if (OB.dalej()) return; if (st.mle?.e === 3) return OB.gadaj([['g', CALE], ['ja', DZIEKI]], zaplata); OB.gadaj([['g', st.mle ? wMecie(P() || ZA) ? ODCZEP : TUTAJ : CALE]]); }
  function zaplata() { if (st.mle?.e !== 3) return; st.zl += STAWKA; st.mleN = (st.mleN || 0) + 1; st.mle = null; st.mleT = st.czas + PRZERWA + rnd() * 8; SFX.kasa(); krzyk('+' + STAWKA + ' zł', 'Mleko pojechało do Jordanowa. Jak się znowu uzbiera, zadzwonią.'); zapiszGre(); }

  // ---------- co klatkę ----------
  const czekaTam = () => (st.mle?.e >= 2 || !!P() && !st.mle);
  function krok(dt) {
    if (!gotowe) return; const p = P(); O.krok(dt); OB.krok(dt, 220);
    { const jest = czekaTam() && hypot(g.x - ZA.x, g.z - ZA.z) < 420; if (bus.visible !== jest) { bus.visible = jest; for (const b of busB) b.wyl = !jest; } }
    if (p) { if (p.za && !gdzieAuto(p.za)) { p.za = 0; odswiezStoi(); } if (p.za && g.pieszo) { const q = POST[p.za]; if (q) { let [x, z] = kula(p.za, q); if (od) { const k = Math.exp(-dt * 9); od.x *= k; od.z *= k; if (hypot(od.x, od.z) < .004) od = null; else { x += od.x; z += od.z; } } const [a, b] = zaczep(p); if (hypot(a - x, b - z) > 4) zaAutem(p, x, z, q.h); else if (hypot(a - x, b - z) > .002) idz(p, x, z, q.h); } }
      if (!st.mle && hypot(p.x - g.x, p.z - g.z) > 130) { st.przy = null; odswiezStoi(); } } // odbiorca zabrał przyczepkę
    if (!st.mle) st.mleT ??= st.fab >= 3 ? st.czas + (st.kosN || st.kosR ? 3 : 26) : undefined;
    if (!st.mle && !P() && (proba -= dt) < 0) { proba = 1.5; const h = DOBA.h; if (st.mleT !== undefined && st.czas >= st.mleT && st.fab >= 3 && h > 7 && h < 16.5 && TELEFON.odstep() && TELEFON.wolne() && abs(g.v) < 30) zadzwon(); }
  }
  function start() {
    if (gotowe) return; budujPrzyczepke(); const [mx, mz] = [SC.x + cos(SC.a) * .15 - sin(SC.a) * 2.1, SC.z + sin(SC.a) * .15 + cos(SC.a) * 2.1], tel = (c, t) => c.cel({ rP: [-.30 - .05 * sin(t * 2.3), 1.18 + .08 * sin(t * 2.9), .34], lP: [-1, -.5, -.3], cP: [.5] });
    O = OBSLUGA({ typ: 'dziadek', zi: 77.3, wz: { g: 'd3', c: 'kaszkiet' }, rola: 'mleczarz', n: KTO, x: mx, z: mz, h: atan2(-sin(SC.a), cos(SC.a)), s: 1.0, wolaj: 9, czynne: () => DOBA.noc <= .45, zagaduje: () => [st.mle && st.mle.e < 3 && !P()?.za ? STOI_ : ZBIERA], poza(p, c, R) { const t = p.t; R.stoj(c, t, { los: p.los, chwiej: .5 }); if (O.rozm || p.mow > 0) tel(c, t); } });
    const [ox, oz] = zat(4.6, 1.9); OB = OBSLUGA({ typ: 'mlody', zi: 31.9, wz: { g: 'm7' }, rola: 'odbiorca', n: 'Odbiorca', x: ox, z: oz, h: ZA.h + PI, s: 1.02, wolaj: 24, czynne: czekaTam, zagaduje: () => !st.mle ? [CALE] : st.mle.e === 3 ? [CALE] : wMecie(P() || {}) ? [ODCZEP] : [TUTAJ], poza(p, c, R) { const t = p.t; R.stoj(c, t, { los: p.los, chwiej: .6 }); if (OB.rozm || p.mow > 0) tel(c, t); else if (st.mle?.e === 2 && p.d > 9) c.cel({ rP: [-.42 - .10 * sin(t * 5), 1.62 + .10 * cos(t * 5), .22], lP: [-1, -.2, -.2], cP: [.4] }); } });
    { const [x, z] = zat(9.4, .1), y = naziemia(x, z, 1e4); bus = MOD.autko('#dfe3e2', 'bus'); const y1 = naziemia(...zat(11, .1), 1e4), y0 = naziemia(...zat(7.8, .1), 1e4); bus.position.set(x, y, z); bus.rotation.set(-atan2(y1 - y0, 3.2), ZA.h, 0, 'YXZ'); bus.visible = false; scena.add(bus); RUCHOME.push(bus); const b = CENTRUM.przeszkoda(x, z, PI / 2 - ZA.h, 4.75, 1.9, y + 1.9); b.wyl = true; busB = [b]; }
    AK.push({ p: () => ({ x: O.p.x, y: O.p.y + 1.25, z: O.p.z }), s: [.5, .75], r: 3.2, waz: -.3, ok: () => O.p.c.obj.visible, t: () => O.rozm ? 'Dalej' : 'Pogadaj z mleczarzem', f: mleczarz }, { p: () => ({ x: OB.p.x, y: OB.p.y + 1.25, z: OB.p.z }), s: [.5, .75], r: 3.2, waz: -.3, ok: () => OB.p.c.obj.visible, t: () => OB.rozm ? 'Dalej' : st.mle?.e === 3 ? 'Odbierz 500 zł' : 'Pogadaj z odbiorcą', f: odbiorca });
    AK.push({ p: () => { const p = P(), [x, z] = zaczep(p); return { x, y: (p.y || 0) + HY, z }; }, s: [.50, .42], r: 2.7, waz: -.2, ok: () => !!P() && G.visible, t: () => P().za ? 'Odczep przyczepkę' : 'Zaczep przyczepkę', f: zaczepiaj });
    MIEJSCA.mleczarnia = { n: 'Mleczarnia', x: START.x + 4, z: START.z + 9 }; MIEJSCA.granica = { n: 'Granica z Jordanowem', x: zat(-6, -2.6)[0], z: zat(-6, -2.6)[1] }; gotowe = true;
  }
  
  function wczytaj() { if (!gotowe) return; O.stop(); OB.stop(); od = null; yo = null; proba = 8; rys.y = undefined; const q = st.przy; if (q && ![q.x, q.z, q.h].every(Number.isFinite)) st.przy = null; else if (q && !Number.isFinite(q.y)) q.y = naziemia(q.x, q.z, 1e4); if (!st.mle) st.przy = null; else if (!st.przy) ustawPrzyczepke(); odswiezStoi(); }
  const obr = (x, z, r) => { const p = P(); if (!p || abs(p.x - x) > 5 || abs(p.z - z) > 5 || abs(g.y - (p.y ?? g.y)) > 1.6) return null; return AUTA.obrys(p, x, z, r, DP) || AUTA.obrys(p, x, z, r, DY); };
  const D = { buduj, glsl, start, krok, rys, ciagnij, zCiezarem, wczytaj, zadzwon, akcje: AK, CENA, DP, DY, START, ZA, zat, wMecie, zaczepiaj, hakZ, kula, zaczep, brzek, LA,
    get p() { return P(); }, get G() { return G; }, get O() { return O; }, get OB() { return OB; }, get bus() { return bus; },
    // zaczepiona do auta, którym właśnie jadę
    get za() { const p = P(); return p && !g.pieszo && p.za && p.za === AUTA.A?.id ? p : null; }, lezy: () => { const p = P(); return p && !(p.za && !g.pieszo) ? p : null; }, omin(x, z, r) { for (let i = 0; i < 2; i++) { const o = obr(x, z, r); if (!o) break; x += o.x * o.d; z += o.z * o.d; } return [x, z]; }, obr,
    blisko: () => { if (!gotowe) return false; const p = P(); return O.p.d < 6 || OB.p.d < 6 || !!p && hypot(p.x - g.x, p.z - g.z) < 7; },
    // auto z ruchu nie przejeżdża przez przyczepkę
    ruchem(a) { const p = P(); if (!p || abs(a.m.position.x - p.x) > 9 || abs(a.m.position.z - p.z) > 9 || abs(a.m.position.y - (p.y || 0)) > 1.6) return; for (const e of [-.8, 0, .8]) for (const w of [-1, 1]) { const x = a.m.position.x + sin(a.h) * (e * a.dl - (a.sr || 0)) + cos(a.h) * w * .8, z = a.m.position.z + cos(a.h) * (e * a.dl - (a.sr || 0)) - sin(a.h) * w * .8; if (AUTA.obrys(p, x, z, .05, DP)) { if (a.v > 2.5 && czas > pow) { pow = czas + 2; AUTA.stuk(min(a.v, 5), null); brzek(3); } a.v *= .2; return; } } },
    punkty: () => { const e = st.mle?.e, p = P(); if (!e) return []; const m = { t: 'mleko', x: ZA.x, z: ZA.z }; return e === 1 ? [{ t: 'mleko', x: START.x, z: START.z }] : e === 2 && p && !p.za ? [m, { t: 'mleko', x: p.x, z: p.z }] : [m]; },
    opis: () => { const e = st.mle?.e; return !e ? '' : e === 1 ? 'MLECZARNIA' : e === 2 ? 'JORDANÓW' : 'ODBIERZ'; },
    cel: () => { const e = st.mle?.e; return !e ? '' : e === 1 ? (mamHak() ? 'Zaczepić' : 'Założyć hak u mechanika i zaczepić') + ' przyczepkę z mlekiem pod mleczarnią. 500 zł. ' : e === 2 ? 'Zawieźć przyczepkę z mlekiem na granicę z Jordanowem i tam ją odczepić. 500 zł. ' : 'Odebrać od odbiorcy 500 zł za mleko. '; } };
  return D;
})();
