'use strict';
// Mieszkańcy: chodzą poboczem i chodnikami, zagadują, uskakują przed autami. Ekipa robotników łata drogę.
const LUDNOSC = (() => {
  const V = THREE.Vector3, R = LUDZIE.RUCH, OD = LUDZIE.OD, sin = Math.sin, cos = Math.cos, kat = a => Math.atan2(sin(a), cos(a)), los1 = (a, b) => a + rnd() * (b - a);
  const WIES = { chlop: ['', '_b', '_c'], mlody: ['', '_b', '_c'], kobieta: ['', '_b', '_c'], mloda: ['', '_b'], babcia: ['', '_b', '_c'], babcia2: [''], robotnik: ['', '_b'], robotnik2: [''], chlopiec: ['', '_b'], dziewczynka: ['', '_b'], ksiadz: [''], dziadek: [''] };
  // v: krok na sekundę w metrach, s: wzrost, gl: większa głowa u dzieci, zg: przygarbienie
  const TYP = {
    chlop: { n: 'Chłop', v: 1.25, s: [.97, 1.04] }, mlody: { n: 'Młody', v: 1.4, s: [.97, 1.05] }, kobieta: { n: 'Sąsiadka', v: 1.2, s: [.91, .96] }, mloda: { n: 'Dziewczyna', v: 1.3, s: [.92, .96] },
    babcia: { n: 'Babcia', v: .68, s: [.86, .91], zg: .24 }, babcia2: { n: 'Babcia', v: .75, s: [.87, .92], zg: .15 }, dziadek: { n: 'Dziadek', v: .8, s: [.92, .97], zg: .17 },
    robotnik: { n: 'Robotnik', v: 1.2, s: [.97, 1.03] }, robotnik2: { n: 'Majster', v: 1.15, s: [.97, 1.02] }, chlopiec: { n: 'Chłopak', v: 1.15, s: [.66, .78], gl: 1.24 }, dziewczynka: { n: 'Dziewczynka', v: 1.15, s: [.64, .75], gl: 1.25 }, ksiadz: { n: 'Ksiądz', v: 1.1, s: [.98, 1.02] }
  };
  const T = {
    chlop: ['Panie, gdzie się tak spieszysz? Do piekła zdążysz.', 'Znowu, kurwa, podnieśli za prąd.', 'Siano mokre, traktor stoi, a sołtys na Teneryfie.', 'Dzień dobry. Albo i nie dobry, chuj wie.', 'Widział pan moją krowę? Łaciata, z charakterem.', 'Tu kiedyś, panie, to dopiero były dziury. Teraz to jest nic.', 'Szwagier mówił, że dziś będzie lało. Szwagier to debil.'],
    mlody: ['Siema, masz pożyczyć dychę do piątku?', 'Stary, na Zakopiance znowu korek w chuj.', 'Ta fura to twoja? Szacun.', 'Idę do sklepu, bo mi się net skończył.', 'Byłem w Krakowie. Nie polecam, wszyscy gdzieś zapierdalają.', 'Remiza w sobotę, wpadasz?'],
    kobieta: ['Wolniej by pan jechał, tu dzieci chodzą!', 'Wszystko w sklepie drogie jak cholera.', 'Mój to by tylko leżał i piwo żłopał.', 'Pan do kogo? Bo ja tu wszystkich znam.', 'Pranie wywiesiłam i już się chmurzy, no szlag.', 'Sąsiadka ma nowego. A stary jeszcze w domu!'],
    mloda: ['Hej. Nie, nie potrzebuję podwózki.', 'Bus miał być dziesięć minut temu, jasna cholera.', 'Tu nawet zasięg ucieka do Jordanowa.', 'Ładne auto. Szkoda, że tak kopci.', 'Jak ktoś pyta, to mnie nie widziałeś.'],
    babcia: ['Szczęść Boże. A czyj ty jesteś?', 'Za moich czasów to się chodziło, a nie jeździło!', 'Chudyś jak patyk. Jadłeś co?', 'W kościele cię w niedzielę nie widziałam.', 'Oj, kolano mi mówi, że będzie burza.', 'Te auta to diabeł wymyślił, tfu!', 'Jadwiśka spod lasu to dopiero ma język, Boże odpuść.', 'Idę do sklepu. Od rana idę.'],
    babcia2: ['Pierogi mam na gazie, nie mam czasu gadać!', 'Widziałam wszystko przez firankę.', 'Znowu te pijaki pod sklepem, wstyd na całą gminę.', 'A daj no rękę, dziecko, bo krawężnik wysoki.', 'Rosół to trzeba gotować pięć godzin, a nie z kostki, cholera.'],
    dziadek: ['Ja tu wojsko pamiętam, a ty mi mówisz o korkach.', 'Panie, ja żem Ursusem do Krakowa jeździł. Trzy dni.', 'Co? Głośniej, bo mi bateria w uchu siadła.', 'Dawniej to zima była, że psa z budy nie było widać.', 'Idę się przewietrzyć, bo stara mnie wkurwia.'],
    robotnik: ['Dziura jest. Będzie większa.', 'Panie, my tu od marca. Do marca.', 'Przerwa. Była, jest i będzie.', 'Kierownik nie widział, znaczy się nie było.', 'Kto to, kurwa, tak zaprojektował?', 'Ja kopię, trzech patrzy. Taki system.'],
    robotnik2: ['Równo jest! No, w chuj równo.', 'Asfalt przyjedzie, jak przyjedzie.', 'Młody, nie tą stroną łopaty!', 'Pan tu nie staje, bo zalejemy razem z autem.'],
    chlopiec: ['Ja też będę miał takie auto! Tylko czerwone.', 'Da pan na loda?', 'Mój tata ma szybsze!', 'Zatrąb! Zatrąb!', 'Uciekam ze szkoły, proszę nie mówić.'],
    dziewczynka: ['Dzień dobry!', 'Widziałam jeża. Miał imię Stefan.', 'A babcia mówi, że pan za szybko jeździ.', 'Umiem liczyć do stu, ale nie dzisiaj.'],
    ksiadz: ['Szczęść Boże. Zwolnij, synu, do nieba nie ma skrótów.', 'W niedzielę widzimy się na mszy. Widzę, kto nie przychodzi.', 'Dach na kościele przecieka, a ty masz takie felgi…', 'Niech cię Bóg prowadzi, bo GPS tu nie działa.']
  };
  const UCIEK = { chlop: ['Jak jedziesz, baranie?!', 'Ślepy jesteś, kurwa?!'], mlody: ['Ej, pojebało cię?!', 'Prawie mi buty przejechałeś!'], kobieta: ['Boże! Gdzie z tym autem!', 'Zwariował, no zwariował!'], mloda: ['Ty idioto!', 'Patrz, gdzie jedziesz!'], babcia: ['Jezus Maria! Pirat!', 'Policja! Ratunku!'], babcia2: ['A żeby ci koło odpadło!', 'Matko Boska!'], dziadek: ['Ty gnoju jeden!', 'Laską cię zdzielę!'], robotnik: ['Pachołki widzisz, pajacu?!', 'Kurwa, chłopie!'], robotnik2: ['Kurwa, chłopie, tu się robi!'], chlopiec: ['Łoooo!', 'Ale jazda!'], dziewczynka: ['Aaaa!', 'Mamo, ten pan jedzie krzywo!'], ksiadz: ['Panie, przebacz mu, bo nie wie, gdzie hamulec!'] };
  const POT = { chlop: ['Gdzie się, kurwa, pchasz?'], mlody: ['Ej, luz, jest miejsce.'], kobieta: ['No gdzie z tymi łokciami?'], mloda: ['Dystans, kolego.'], babcia: ['Nie popychaj starej kobiety!'], babcia2: ['Uważaj, jajka niosę!'], dziadek: ['Nie trącaj, bo się rozsypię.'], robotnik: ['Uważaj, bo w dziurę wpadniesz.'], robotnik2: ['Na budowie się nie pcha, tylko kask zakłada.'], chlopiec: ['Ej! Ja tu idę!'], dziewczynka: ['Przepraszam bardzo, ja tu idę!'], ksiadz: ['Spokojnie, synu, dla każdego starczy miejsca.'] }; // na potrącenie łokciem
  const PLOTKI = [['babcia', 'Słyszałaś? Ten spod sklepu znowu pił.', 'babcia2', 'On nie przestał, to jak miał znowu.'], ['babcia2', 'A ta młoda w takiej spódnicy do sklepu!', 'babcia', 'Jaka spódnica, to pasek był.'], ['babcia', 'Doktor kazał mi mniej solić.', 'babcia2', 'Mój to mi kazał mniej gadać, cham jeden.'], ['babcia2', 'Kto to jedzie?', 'babcia', 'Nie wiem, ale już mi się nie podoba.']];
  // kto z kim wychodzi z domu; w = jak często, noc = czy wychodzi po zmroku
  const GRUPY = [
    { w: 16, k: ['chlop'], noc: 1 }, { w: 14, k: ['mlody'], noc: 1 }, { w: 13, k: ['kobieta'] }, { w: 9, k: ['mloda'] }, { w: 13, k: ['babcia'] }, { w: 7, k: ['babcia2'] }, { w: 9, k: ['dziadek'] }, { w: 7, k: ['robotnik'] }, { w: 5, k: ['robotnik2'], noc: 1 },
    { w: 9, k: ['kobieta', 'dziewczynka'] }, { w: 6, k: ['kobieta', 'chlopiec'] }, { w: 8, k: ['chlopiec', 'dziewczynka'] }, { w: 6, k: ['chlopiec', 'chlopiec'], bieg: 1 }, { w: 5, k: ['mlody', 'mloda'], noc: 1 }, { w: 6, k: ['mlody', 'mlody'], noc: 1 }, { w: 10, k: ['babcia', 'babcia2'], stoi: 1 }, { w: 5, k: ['chlop', 'dziadek'], stoi: 1 }, { w: 3.2, k: ['ksiadz'] }
  ];
  const L = [], POLE = [], RB = []; let gotowe = false, dym, dymT, mowi = null, cisza = 3, popX = 1e9, popZ = 1e9, rob = null, kl = 0, wezN = [], odp = null; const v1 = new V(), v2 = new V(), kolejka = {};
  const ILU = () => { const n = window.DOBA ? DOBA.noc : 0; return Math.round(22 - 16 * n); };

  // ---------- rekwizyty ----------
  const mP = {}, mt = (k, o = {}) => mP[k] || (mP[k] = new THREE.MeshStandardMaterial({ color: k, roughness: .75, ...o })), br = (g, geo, k, x, y, z, rx = 0, ry = 0, rz = 0, o) => { const m = new THREE.Mesh(geo, mt(k, o)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; }, cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
  function siata(k) { const g = new THREE.Group(), s = new THREE.SphereGeometry(.15, 12, 10); { const p = s.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, p.getX(i) * (.62 + .1 * sin(i * 3)), y * 1.15 - .30, p.getZ(i) * (1.05 + .08 * sin(i * 7))); } s.computeVertexNormals(); } br(g, s, k, 0, 0, 0, 0, 0, 0, { roughness: .5 }); for (const x of [-.03, .03]) br(g, cyl(.004, .004, .2, 5), k, x, -.08, 0, 0, 0, x * 6); g.wisi = true; return g; }
  function laska() { const g = new THREE.Group(); br(g, cyl(.011, .009, .84, 8), '#5b3a22', 0, -.42, 0); br(g, new THREE.TorusGeometry(.045, .011, 6, 10, 3.14), '#5b3a22', 0, 0, .045, 0, Math.PI / 2, 0); g.wisi = true; return g; }
  function lopata() { const g = new THREE.Group(); br(g, cyl(.016, .016, 1.05, 8), '#a9824f', 0, .50, 0); br(g, cyl(.014, .014, .12, 8), '#5a3f26', 0, -.03, 0, 0, 0, Math.PI / 2); const s = new THREE.Shape(); s.moveTo(-.11, 0); s.lineTo(.11, 0); s.lineTo(.115, .2); s.quadraticCurveTo(.08, .31, 0, .34); s.quadraticCurveTo(-.08, .31, -.115, .2); s.closePath(); const b = new THREE.ShapeGeometry(s, 6); br(g, b, '#7d8285', 0, 1.0, .012, 0, 0, 0, { metalness: .7, roughness: .45, side: THREE.DoubleSide }); return g; }

  // ---------- skąd i dokąd ----------
  const dobry = e => e.k > 0 && e.k < 4 && !e.pod;
  function wezel(a, b, kryj) { const e = kam.matrixWorld.elements, fx = -e[8], fz = -e[10], fl = Math.hypot(fx, fz) || 1; for (let i = 0; i < 60; i++) { const n = wyb(wezN), w = wezly[n], x = w.x - g.x, z = w.z - g.z, d = Math.hypot(x, z); if (d > a && d < b && (!kryj || d > 172 || (x * fx + z * fz) / (d * fl) < -.25 && d > 30) && !L.some(p => Math.hypot(p.x - w.x, p.z - w.z) < 12)) return n; } return -1; }
  const WOL = new Map(), pusto = (x, z, r) => !wDomu(x, z, r);
  // czy odcinkiem a-b da się przejść: przy osi albo którymś poboczem, bez przechodzenia przez ścianę
  function wolna(a, e) { const k = a < e.n ? a * 1e5 + e.n : e.n * 1e5 + a; let w = WOL.get(k); if (w !== undefined) return w; const A = wezly[a], Z = wezly[e.n], l = Math.hypot(Z.x - A.x, Z.z - A.z) || 1, dx = (Z.x - A.x) / l, dz = (Z.z - A.z) / l, q = Math.max(.9, e.w / 2 - .25); w = true; for (let s = 0; s <= l && w; s += .6) { const x = A.x + dx * s, z = A.z + dz * s; w = pusto(x, z, .42) || pusto(x + dz * q, z - dx * q, .42) || pusto(x - dz * q, z + dx * q, .42); } WOL.set(k, w); return w; }
  function dalej(p) { const pop = p.b, o = wezly[p.a].e.filter(e => dobry(e) && e.l > .5 && wolna(p.a, e)), w = o.filter(e => e.n !== pop), e = w.length ? wyb(w.concat(w.filter(q => q.k < 3))) : o[0]; if (!e) return false; p.b = e.n; p.dl = Math.max(e.l, .4); p.k = e.k; p.w = e.w; return true; }
  function cel(p) { // punkt na poboczu przy pozycji p na odcinku a-b
    const A = wezly[p.a], B = wezly[p.b], t = Math.min(1, p.p / p.dl), dx = (B.x - A.x) / p.dl, dz = (B.z - A.z) / p.dl, x = A.x + (B.x - A.x) * t, z = A.z + (B.z - A.z) * t; let o = p.str * (p.w / 2 + (p.k < 2 ? .55 : -.25));
    if (p.k === 1) for (const s of [p.str, -p.str]) { const q = s * 4.1; if (CHODNIK(x + dz * q, z - dx * q) > -1e8) { o = q; p.str = s; break; } }
    if (kl % 6 === 0 || p.om === undefined) { const y = Math.min(p.dl - p.p, 1.6), r = p.l.length > 1 ? .75 : .42, w = q => pusto(x + dz * q, z - dx * q, r) && pusto(x + dx * y + dz * q, z + dz * y - dx * q, r); p.om = w(o) ? 0 : w(o * .45) ? .45 : w(0) ? 1e-3 : w(-o * .5) ? -.5 : w(-o) ? -1 : .45; } if (p.om) o *= p.om; // coś stoi na poboczu: omiń środkiem albo drugą stroną
    p.o += (o - p.o) * .06; p.cx = x + dz * p.o; p.cz = z - dx * p.o; p.dx = dx; p.dz = dz; return p;
  }
  // ---------- postacie z puli ----------
  function osoba(typ) { const wz = WIES[typ], q = typ + wz[(kolejka[typ] = (kolejka[typ] ?? los1(0, 9) | 0) + 1) % wz.length], pu = POLE.findIndex(p => p.q === q && !p.uz); let p; if (pu >= 0) p = POLE[pu]; else { p = { q, typ, c: new LUDZIE.Czlowiek(q) }; for (const m of [p.c.cialo, p.c.dal]) { m.frustumCulled = true; } p.c.dal.receiveShadow = true; p.c.obj.visible = false; scena.add(p.c.obj); RUCHOME.push(p.c.obj); POLE.push(p); }
    const D = TYP[typ]; if (p.rz) { p.c.obj.remove(p.rz); p.rz = null; } Object.assign(p, { uz: true, D, s: los1(...D.s), f: rnd(), t: rnd() * 20, v: 0, h: 0, x: 0, z: 0, y: 0, mow: 0, mowT: 0, wit: 0, uc: 0, st: null, hx: 0, hz: 0, ma: 0, los: rnd() * 9, tr: 0, krok: 0 });
    p.c.gs = D.gl || 1; p.c.obj.scale.setScalar(p.s); let rz = null; if (typ === 'babcia' && rnd() < .55) { rz = laska(); rz.dl = 'P'; p.lask = true; } else p.lask = false; if (!rz && (typ === 'babcia' || typ === 'babcia2' || typ === 'kobieta') && rnd() < .65) { rz = siata(wyb(['#d8dfe3', '#2d5f8f', '#c94f3a', '#e6c84a', '#5c8a52'])); rz.dl = rnd() < .5 ? 'P' : 'L'; } if (typ === 'dziadek' && rnd() < .7) { rz = laska(); rz.dl = 'P'; p.lask = true; } if (rz) { p.rz = rz; p.c.obj.add(rz); } p.c.dal.visible = false; return p; }
  function zwolnij(p) { p.uz = false; p.c.obj.visible = false; }
  function wyjdz(gr, n) { const G = { gr, l: [], a: n, b: -1, p: 0, o: 0, str: rnd() < .72 ? 1 : -1, stoi: gr.stoi ? 1 : 0, post: 0, plT: 2 + rnd() * 6 }; if (!dalej(G)) return; G.p = rnd() * G.dl * .6; G.o = G.str * (G.w / 2 + .4); for (let i = 0; i < 40; i++) cel(G); if (wDomu(G.cx, G.cz, .5)) return; G.x = G.cx; G.z = G.cz; G.h = Math.atan2(G.dx, G.dz);
    gr.k.forEach((t, i) => { const p = osoba(t), b = gr.k.length > 1 ? (i ? 1 : -1) * (G.stoi ? .48 : .36) : 0; p.G = G; p.bok = b; p.x = G.x + G.dz * b; p.z = G.z - G.dx * b; p.y = grunt(p.x, p.z, 1e4); p.h = G.stoi ? G.h + (i ? -1 : 1) * Math.PI / 2 : G.h; poza(p, -1); G.l.push(p); }); G.v = Math.min(...G.l.map(p => p.D.v)) * los1(.92, 1.08); L.push(G); }

  // ---------- ruch ----------
  // auto (gracza albo cudze) sunące na człowieka: zwraca, w którą stronę odskoczyć
  function zagroz(p) {
    const f = (x, z, h, v, szer, dal) => { const s = sin(h), c = cos(h), dx = p.x - x, dz = p.z - z, P = dx * s + dz * c, q = dx * c - dz * s; if (v > 2.2 && P > -1 && P < v * 1.15 + dal && Math.abs(q) < szer) { const k = q >= 0 ? 1 : -1; return { x: c * k, z: -s * k, b: szer - Math.abs(q) }; } return null; };
    if (!g.pieszo && Math.abs(g.v) > 2.2 && Math.abs(p.x - g.x) < 45 && Math.abs(p.z - g.z) < 45) { const o = f(g.x, g.z, g.v > 0 ? g.h : g.h + Math.PI, Math.abs(g.v), AUTA.autem() ? 1.35 : .8, 2.6); if (o) { o.moj = true; return o; } }
    for (const a of auta) if (a.a >= 0 && a.v > 1.5 && Math.abs(a.m.position.x - p.x) < 22 && Math.abs(a.m.position.z - p.z) < 22) { const o = f(a.m.position.x, a.m.position.z, a.h, a.v, a.t === 'man' ? 1.75 : 1.4, a.dl); if (o) return o; } return null;
  }
  function rusz(p, dt) {
    const G = p.G, d = p.d; p.t += dt; let vx = 0, vz = 0, szyb = 4;
    if ((p.zT = (p.zT || 0) - dt) < 0 && d < 130) { p.zT = d < 40 ? .07 : .3; const o = zagroz(p); if (o) { if (p.uc <= 0 && o.moj && rnd() < .85 && !mowi && d < 22) powiedz(p, wyb(UCIEK[p.typ])); p.uc = Math.max(p.uc, o.moj ? .55 : .35); p.ux = o.x; p.uz2 = o.z; p.um = o.moj; } }
    if (p.uc > 0) { p.uc -= dt; const w = p.um ? 3.9 : 1.6; vx = p.ux * w; vz = p.uz2 * w; szyb = 11; }
    else if (!G) { } // robotnik na budowie stoi, gdzie stoi
    else { const tx = G.cx + G.dz * p.bok, tz = G.cz - G.dx * p.bok, ex = tx - p.x, ez = tz - p.z, e = Math.hypot(ex, ez); if (G.stoi || G.post > 0) { if (e > .25) { const w = Math.min(1.2, e * 1.4); vx = ex / e * w; vz = ez / e * w; } } else { const w = Math.min(G.v * 1.9, G.v * (.55 + e * .55)); if (e > .05) { vx = ex / e * w; vz = ez / e * w; } } }
    const r = Math.min(1, dt * szyb); p.vx = (p.vx || 0) + (vx - (p.vx || 0)) * r; p.vz = (p.vz || 0) + (vz - (p.vz || 0)) * r; let nx = p.x + p.vx * dt, nz = p.z + p.vz * dt;
    // gracz nie przenika przez ludzi
    if (d < 6 && g.gleba <= 0 && Math.abs(g.y - p.y) < 1.5) { if (AUTA.autem()) { const o = AUTA.obrys(g, nx, nz, .30); if (o) { nx += o.x * (o.d + .02); nz += o.z * (o.d + .02); if (p.uc <= 0 && !mowi) powiedz(p, wyb(UCIEK[p.typ])); p.uc = Math.max(p.uc, .3); p.ux = o.x; p.uz2 = o.z; p.um = true; if (Math.abs(g.v) > 3) g.v *= 1 - Math.min(.5, dt * 5); } } else { const dx = nx - g.x, dz = nz - g.z, q = Math.hypot(dx, dz) || .01, m = (g.pieszo ? .46 : .62); if (q < m) { nx = g.x + dx / q * m; nz = g.z + dz / q * m; if (!p.potT || czas > p.potT) { p.potT = czas + 5; if (!mowi) powiedz(p, wyb(POT[p.typ])); } } } }
    if (d < 60) for (const id in POST) if (!DWAK(id)) { const o = AUTA.obrys(POST[id], nx, nz, .28, AUTA.DANE[id]); if (o && Math.abs(POST[id].y - p.y) < 2) { nx += o.x * o.d; nz += o.z * o.d; } }
    for (let i = 0; i < 3; i++) { const D = wDomu(nx, nz, .3); if (!D) break; if (i === 2) { if (pusto(p.x, p.z, .28)) { nx = p.x; nz = p.z; } break; } const { u, v: q, pu, pv, b: B } = D, U = pu < pv ? (u < 0 ? -1 : 1) * (B.w / 2 + .31) : u, Q = pu < pv ? q : (q < 0 ? -1 : 1) * (B.d / 2 + .31); nx = B.x + U * B.c - Q * B.s; nz = B.z + U * B.s + Q * B.c; }
    { const s = Math.hypot(nx - p.x, nz - p.z), w = Math.hypot(p.vx, p.vz), rz = Math.min(w, s / Math.max(dt, .004)); p.x = nx; p.z = nz; p.v = (p.v || 0) + (rz - (p.v || 0)) * Math.min(1, dt * 9); if (w > .3 && p.v < w * .4) p.blok = (p.blok || 0) + dt; else p.blok = Math.max(0, (p.blok || 0) - dt * 2); } /* nogi idą tylko wtedy, gdy człowiek naprawdę się przesuwa */ const y = grunt(nx, nz, p.y + 1.5); p.y += (y - p.y) * Math.min(1, dt * 14);
    let h = p.h; if (p.v > .25) h = Math.atan2(p.vx, p.vz); else if (p.h0 !== undefined && p.uc <= 0) h = p.h0; else if (G && G.stoi) h = Math.atan2(G.dx, G.dz) + (p.bok < 0 ? 1 : -1) * Math.PI / 2;
    if ((p.mow > 0 || p.wit > 0) && d < 6 && p.v < .3 && !p.kopie) h = Math.atan2(g.x - p.x, g.z - p.z); p.h += kat(h - p.h) * Math.min(1, dt * 6);
  }
  function poza(p, dt) {
    const c = p.c, v = p.v / p.s, D = p.D;
    if (p.kopie && p.uc <= 0) { R.kopie(c, p.t, p); if (p.mow > 0) LUDZIE.gada(c, p.mowT, 1, null); }
    else if (p.oparty && p.v < .2) { R.oparty(c, p.t, p); if (p.mow > 0) LUDZIE.gada(c, p.mowT, 1, null); }
    else if (v > .18) { const bi = lim((v - 2.3) / 1.5, 0, 1), dl = (1.28 + bi * 1.1) * lim(.55 + v * .34, .6, 1); if (dt > 0) p.f += v / dl * dt; R.idz(c, p.f, v, { cz: v / dl, pijany: 0 }); if (p.rz && !bi) trzymaj(p, sin(p.f * 6.283)); if (p.mow > 0) LUDZIE.gada(c, p.mowT, 1, null); }
    else { R.stoj(c, p.t, { los: p.los, chwiej: .55 }); if (p.rz) trzymaj(p, 0); if (p.mow > 0) LUDZIE.gada(c, p.mowT, 1, p.rz && p.rz.dl === 'L' ? null : 'L'); }
    if (D.zg) { c.c[OD.led] += D.zg * .55; c.c[OD.kl] += D.zg; c.c[OD.gl] -= D.zg * .9; c.c[OD.mP + 2] -= D.zg * .12; c.c[OD.rL + 2] += D.zg * .3; c.c[OD.rP + 2] += D.zg * .3; }
    c.klatka(dt < 0 ? -1 : Math.min(dt, .12), v > .18 ? 16 : 7); if (p.rz && p.rz.wisi) c.chwyt(p.rz.dl, p.rz.position);
    if (p.lop) { const a = c.chwyt('P', v1, .06, .03), b = c.chwyt('L', v2, .06, .03); p.lop.position.copy(a); if (p.kopie) { b.sub(a).normalize(); p.lop.quaternion.setFromUnitVectors(GORA, b); } else p.lop.quaternion.setFromUnitVectors(GORA, b.set(.04, -1, .10).normalize()); }
  }
  function trzymaj(p, a) { const k = p.rz.dl, x = k === 'L' ? 1 : -1; if (p.lask) p.c.cel({ ['r' + k]: [x * .27, .90, .20 + a * .12], ['l' + k]: [x, -.3, -.7], ['c' + k]: [1.2] }); else p.c.cel({ ['r' + k]: [x * .285, .90, .04 + a * .04], ['c' + k]: [1.3] }); }

  // ---------- roboty drogowe ----------
  function budowa() {
    let P = null; for (let s = 3380; s > 2600 && !P; s -= 6) { const q = G0(s, -4.7); if (Math.hypot(q.x - KOMIS.X, q.z - KOMIS.Z) < 75) continue; const a = G0(s - 5, -5.2), b = G0(s + 5, -5.2), w = [q, a, b]; if (w.every(k => !wDomu(k.x, k.z, 1.4) && droga(k.x, k.z).k === 1 && droga(k.x, k.z).d > .6) && Math.abs(teren(q.x, q.z) - q.y) < .35) { let dr = false; drzewaBlisko(q.x, q.z, 7, d => { if (Math.hypot(d.x - q.x, d.z - q.z) < 4.5) dr = true; }); if (!dr) P = { s, ...q }; } } if (!P) return;
    const gr = new THREE.Group(), ty = (x, z) => naziemia(x, z, 1e4), W = (u, v) => { const q = G0(P.s + u, -v); return [q.x, ty(q.x, q.z), q.z]; }, h = Math.atan2(P.dx, P.dz), paski = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#f2f1ea'; x.fillRect(0, 0, 256, 32); x.fillStyle = '#d2281e'; for (let i = -1; i < 9; i++) { x.beginPath(); x.moveTo(i * 36, 32); x.lineTo(i * 36 + 18, 32); x.lineTo(i * 36 + 50, 0); x.lineTo(i * 36 + 32, 0); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    for (const [u, v] of [[-7, 2.5], [-4.2, 2.35], [-1.2, 2.3], [1.8, 2.3], [4.8, 2.4], [7.2, 2.7]]) { const [x, y, z] = W(u, v), o = new THREE.Group(); br(o, new THREE.BoxGeometry(.36, .035, .36), '#d8501c', 0, .018, 0); const k = new THREE.LatheGeometry([[.13, .03], [.022, .62], [.0, .63]].map(a => new THREE.Vector2(...a)), 18); br(o, k, '#e2571d', 0, 0, 0); br(o, cyl(.062, .083, .13, 18), '#f1f0ec', 0, .34, 0); o.position.set(x, y, z); o.rotation.y = u; gr.add(o); }
    for (const [u, v] of [[-8.4, 3.6], [8.4, 3.6]]) { const [x, y, z] = W(u, v), o = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(1.5, .22, .03), new THREE.MeshStandardMaterial({ map: paski, roughness: .5 })); m.position.y = .92; m.castShadow = true; o.add(m); for (const s of [-.6, .6]) { br(o, cyl(.02, .02, 1.05, 8), '#8f9498', s, .52, 0); br(o, new THREE.BoxGeometry(.06, .05, .5), '#54575a', s, .03, 0); } o.position.set(x, y, z); o.rotation.y = h; gr.add(o); }
    { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#d2281e'; x.beginPath(); x.moveTo(128, 14); x.lineTo(248, 226); x.lineTo(8, 226); x.fill(); x.fillStyle = '#f6cf24'; x.beginPath(); x.moveTo(128, 56); x.lineTo(212, 205); x.lineTo(44, 205); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(134, 106, 10, 0, 7); x.fill(); x.lineWidth = 11; x.lineCap = 'round'; x.strokeStyle = '#111'; x.beginPath(); x.moveTo(130, 122); x.lineTo(120, 152); x.lineTo(138, 192); x.moveTo(120, 152); x.lineTo(102, 192); x.moveTo(128, 130); x.lineTo(108, 146); x.stroke(); x.lineWidth = 6; x.beginPath(); x.moveTo(124, 128); x.lineTo(84, 176); x.stroke(); x.beginPath(); x.arc(78, 198, 20, Math.PI, 0); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; for (const [u, k] of [[-24, Math.PI], [24, 0]]) { const [x0, y0, z0] = W(u, 4.3), o = new THREE.Group(); br(o, cyl(.03, .03, 2.1, 8), '#8f9498', 0, 1.05, 0); const m = new THREE.Mesh(new THREE.PlaneGeometry(.95, .95), new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide, roughness: .5 })); m.position.set(0, 1.75, .035); m.castShadow = true; o.add(m); o.position.set(x0, y0, z0); o.rotation.y = h + k; gr.add(o); } }
    { const [x, y, z] = W(0, 4.6), s = new THREE.Shape(); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, q = 1 + .13 * sin(a * 3 + 1) + .07 * sin(a * 7); i ? s.lineTo(cos(a) * q * .75, sin(a) * q * 1.35) : s.moveTo(cos(a) * q * .75, sin(a) * q * 1.35); } const m = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2a2019', roughness: 1, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -8 })); m.position.set(x, y + .02, z); m.rotation.y = h; m.receiveShadow = true; gr.add(m); }
    { const [x, y, z] = W(2.7, 5.2), q = new THREE.ConeGeometry(1, .62, 26, 6), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const f = 1 + .22 * sin(i * 12.9) * (p.getY(i) < .3 ? 1 : .2); p.setXYZ(i, p.getX(i) * f, p.getY(i) + .06 * sin(i * 7.7), p.getZ(i) * f); } q.computeVertexNormals(); const m = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ map: GRAF.T.zwir, color: '#8a6a4c', roughness: 1 })); m.position.set(x, y + .28, z); m.castShadow = m.receiveShadow = true; gr.add(m); }
    { const [x, y, z] = W(-3.4, 5.5), o = new THREE.Group(), k = new THREE.CylinderGeometry(.46, .24, .30, 4, 1, true).rotateY(Math.PI / 4).scale(.75, 1, 1.05); br(o, k, '#2f7a4a', 0, .52, 0, 0, 0, 0, { side: THREE.DoubleSide }); br(o, new THREE.BoxGeometry(.42, .02, .6), '#6b5138', 0, .55, 0); br(o, cyl(.18, .18, .07, 18), '#1c1c1d', 0, .18, .55, 0, 0, Math.PI / 2); for (const s of [-1, 1]) { br(o, cyl(.016, .016, 1.35, 6), '#8f9498', s * .24, .46, -.28, Math.PI / 2 - .1); br(o, cyl(.014, .014, .42, 6), '#8f9498', s * .24, .21, -.38); } o.position.set(x, y, z); o.rotation.y = h + 2.2; gr.add(o); }
    scena.add(gr); rob = { x: P.x, z: P.z, gr, l: [] };
    for (const [t, u, v, hh, k] of [['robotnik', -1.25, 4.4, 0, 'kopie'], ['robotnik2', .4, 6.35, Math.PI * .5, 'oparty'], ['robotnik', 1.9, 3.35, -Math.PI * .62, 'oparty']]) { const p = osoba(t), [x, y, z] = W(u, v); p.G = null; p.x = x; p.y = y; p.z = z; p.dom = [x, z]; p.h0 = p.h = h + hh; p[k] = true; p.lop = lopata(); p.c.obj.add(p.lop); poza(p, -1); rob.l.push(p); RB.push(p); }
  }
  const G0 = (s, o) => CENTRUM.G(s, o);

  // ---------- rozmowy: na razie tylko napisy ----------
  function powiedz(p, t) { mowi = p; p.mow = 1.6 + t.length * .06; p.mowT = 0; p.tekst = t; dymT.textContent = t; dym.querySelector('b').textContent = p.D.n; MENELE.glos(p, t, () => mowi === p && p.tekst === t); }
  function utnij() { if (!mowi) return; mowi.mow = 0; MENELE.utnij(mowi); mowi = odp = null; dym.hidden = true; }
  function gadanie(dt, naj, nd) {
    if (mowi) { mowi.mow -= dt; mowi.mowT += dt; if (mowi.mow <= 0 || !mowi.uz || mowi.d > 24) { mowi.mow = 0; MENELE.utnij(mowi); mowi = null; cisza = 3.5 + rnd() * 4; if (odp) { const [p, t] = odp; odp = null; if (p.uz) powiedz(p, t); } } }
    if (MENELE.obok()) { if (mowi) { mowi.mow = 0; MENELE.utnij(mowi); } mowi = odp = null; return; }
    cisza -= dt; if (!mowi && naj && cisza < 0 && Math.abs(g.v) < 6 && nd < (g.pieszo ? 3.6 : 5)) { const G = naj.G; if (G && G.stoi && G.l.length > 1 && G.gr.k[0] === 'babcia' && rnd() < .7) { const q = wyb(PLOTKI), a = G.l.find(p => p.typ === q[0]), b = G.l.find(p => p.typ === q[2]); if (a && b) { powiedz(a, q[1]); odp = [b, q[3]]; } } else { const l = T[naj.typ], o = l.filter(t => t !== naj.pop && !ost.includes(t)), t = wyb(o.length ? o : l); ost.push(t); if (ost.length > 12) ost.shift(); naj.pop = t; naj.wit = 4; if (G && !G.stoi) G.post = Math.max(G.post, 3.2 + t.length * .05); powiedz(naj, t); } }
    if (mowi) { const p = mowi, P = v2.copy(p.c.oczy).multiplyScalar(p.s).applyAxisAngle(GORA, p.h).add(p.c.obj.position); P.y += .34; kam.updateMatrixWorld(); P.project(kam); const za = P.z > 1; dym.hidden = p.d > 20 || za; const pw = dym.offsetWidth / 2 + 10; dym.style.left = lim((lim(P.x, -.85, .85) + 1) / 2 * innerWidth, pw, Math.max(pw, innerWidth - pw - 105)) + 'px'; dym.style.top = (1 - lim(P.y, -.3, .62)) * 50 + '%'; }
  }
  const ost = [];

  // ktoś zaczepił się o mur, ogrodzenie albo nagrobek: najpierw druga strona drogi, potem zawraca, na końcu staje i się rozgląda
  function utkna(G, p0, d, dt) {
    for (const p of G.l) if (p !== p0 && p.blok > 2.5) { p.blok = 0; p.bok *= -.4; }
    const s = Math.hypot(p0.x - (G.ux ?? 1e9), p0.z - (G.uz ?? 1e9)); if (s > 1.2) { G.ux = p0.x; G.uz = p0.z; G.uT = 0; if (G.uN) G.uN = Math.max(0, G.uN - .25); return; } if ((G.uT = (G.uT || 0) + dt) < 2.4) return; G.uT = 0; G.uN = (G.uN || 0) + 1; for (const p of G.l) p.blok = 0;
    if (G.uN < 1.5) { G.str *= -1; G.om = undefined; G.o = 0; return; }
    if (G.uN < 3.5) { const a = G.a; G.a = G.b; G.b = a; G.p = G.dl - G.p; G.str *= -1; G.om = undefined; return; }
    const e = kam.matrixWorld.elements, wid = (p0.x - g.x) * -e[8] + (p0.z - g.z) * -e[10] > 0; if (d > 60 || !wid) G.koniec = true; else { G.post = 6 + rnd() * 6; G.uN = 2; }
  }

  // ---------- co klatkę ----------
  function krok(dt) {
    if (!gotowe) return; kl++; const skok = Math.hypot(g.x - popX, g.z - popZ) > 60; popX = g.x; popZ = g.z; if (skok) { for (const G of L) G.l.forEach(zwolnij); L.length = 0; }
    const ile = () => L.reduce((a, G) => a + G.l.length, 0), max = ILU(); let pr = skok ? 40 : kl % 12 === 0 ? 1 : 0; while (pr-- > 0 && ile() < max) { const nocą = window.DOBA && DOBA.noc > .5, GP = nocą ? GRUPY.filter(q => q.noc) : GRUPY; let w = rnd() * GP.reduce((a, q) => a + q.w, 0), q = GP[0]; for (const o of GP) { w -= o.w; if (w <= 0) { q = o; break; } } if (q.k[0] === 'ksiadz' && L.some(G => G.gr.k[0] === 'ksiadz')) continue; const n = wezel(skok ? 14 : 32, skok ? 170 : 215, !skok); if (n >= 0) wyjdz(q, n); }
    let naj = null, nd = 1e9; const LL = [];
    for (let i = L.length - 1; i >= 0; i--) { const G = L[i], d = Math.hypot(G.x - g.x, G.z - g.z); if (d > 245 || G.koniec || window.DOBA && DOBA.noc > .6 && !G.gr.noc && d > 175) { G.l.forEach(zwolnij); L.splice(i, 1); continue; }
      G.post -= dt; const p0 = G.l[0], od = Math.hypot(G.cx - p0.x, G.cz - p0.z); if (!G.stoi && G.post <= 0) { if (G.gr.bieg && (G.bg = (G.bg || rnd() * 9) - dt) < 0) { G.bg = 6 + rnd() * 10; G.v = G.v > 2 ? 1.15 : 2.7; } if (od < 1.3) G.p += G.v * dt; while (G.p > G.dl) { G.p -= G.dl; const a = G.a; G.a = G.b; G.b = a; if (!dalej(G)) { G.stoi = 1; break; } } cel(G); utkna(G, p0, d, dt); } G.x = p0.x; G.z = p0.z; for (const p of G.l) LL.push(p); }
    if (rob) { const d = Math.hypot(rob.x - g.x, rob.z - g.z), w = d < 170 && !(window.DOBA && DOBA.noc > .45); rob.gr.visible = d < 420; for (const p of rob.l) { p.uz = w; if (w) LL.push(p); else p.c.obj.visible = false; } }
    for (const p of LL) {
      const c = p.c, dx = g.x - p.x, dz = g.z - p.z, d = p.d = Math.hypot(dx, dz); c.obj.visible = d < 180; if (d >= 180 && kl % 5) { p.zal = (p.zal || 0) + dt; continue; } const D = dt + (p.zal || 0); p.zal = 0;
      if (p.dom && p.uc <= 0 && Math.hypot(p.x - p.dom[0], p.z - p.dom[1]) > .15) { const ex = p.dom[0] - p.x, ez = p.dom[1] - p.z, e = Math.hypot(ex, ez), w = Math.min(1.1, e * 2); p.vx = ex / e * w; p.vz = ez / e * w; }
      p.wit -= dt; rusz(p, Math.min(D, .1)); if (d < nd && p.uc <= 0) { nd = d; naj = p; }
      const bl = c.cialo.visible ? d < 19 : d < 16; c.cialo.visible = bl; c.dal.visible = !bl; c.dal.castShadow = d < 46; if (p.rz) p.rz.visible = d < 60;
      c.obj.position.set(p.x, p.y, p.z); c.obj.rotation.y = p.h; p.ma += D; const co = d < 24 ? 1 : d < 55 ? 2 : d < 100 ? 4 : 7;
      if ((kl + (p.los * 7 | 0)) % co === 0) {
        if (d < 7.5 && p.uc <= 0) { c.patrz = c.patrz || new V(); c.patrz.set(g.x, g.y + (AUTA.autem() ? 1.15 : 1.6), g.z).sub(c.obj.position).applyAxisAngle(GORA, -p.h).divideScalar(p.s); } else if (p.G && p.G.stoi && p.G.l.length > 1) { const q = p.G.l.find(o => o !== p); c.patrz = c.patrz || new V(); c.patrz.copy(q.c.oczy).multiplyScalar(q.s).applyAxisAngle(GORA, q.h).add(q.c.obj.position).sub(c.obj.position).applyAxisAngle(GORA, -p.h).divideScalar(p.s); } else c.patrz = null;
        poza(p, p.ma); p.ma = 0; }
    }
    gadanie(dt, naj, nd);
  }
  async function start() { dym = $('dymek'); dymT = $('dymekT'); wezN = wezly.map((n, i) => i).filter(i => wezly[i].e.length && wezly[i].e.every(e => e.k > 0) && wezly[i].e.some(dobry) && Math.min(...wezly[i].e.map(e => e.k)) < 4); await LUDZIE.wczytajWies(WIES); budowa(); gotowe = true; setTimeout(() => MENELE.paczka('glosy2.json'), 4000); }
  return { start, krok, powiedz, utnij, L, POLE, T, UCIEK, PLOTKI, osoba, poza, wyjdz, GRUPY, get rob() { return rob; }, get mowi() { return mowi; }, get gotowe() { return gotowe; } };
})();
