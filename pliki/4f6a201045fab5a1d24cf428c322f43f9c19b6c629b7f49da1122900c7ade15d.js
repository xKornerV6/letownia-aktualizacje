'use strict';
// Gesty gracza: środkowy palec (X albo środkowy przycisk myszy) i sikanie gdziekolwiek (P), razem z reakcjami ludzi.
// Teksty można śmiało zmieniać; f: na palec, s: na sikanie. Dzieci na sikanie nie reagują, bo przy nich gracz sikać nie chce.
const GESTY = window.GESTY = (() => {
  const REAK = {
    stiven: { f: ['Ty mi palca nie pokazuj, ty mi pokaż dwa złote!', 'Mam taki sam, tylko brudniejszy.'], s: ['Pod sklepem?! To jest, kurwa, nasza jadalnia!'] },
    kyt: { f: ['Nie ruszaj tym tak, bo mi się, kurwa, kręci w głowie.', 'Jeden widzę czy dwa? Dwa. To podwójna obraza, kurwa.'], s: ['Lej z wiatrem, młody. Z wiatrem, kurwa!'] },
    antek: { f: ['Opuść to, bo mi, kurwa, gwiazdy zasłaniasz.', 'Palec? To pomóż wstać. Albo nie, nie pomagaj.'], s: ['Deszcz idzie? Ciepły jakiś, kurwa.'] },
    chlop: { f: ['Ty mi tu palca nie pokazuj, bo ci go, kurwa, przytnę!', 'A idź ty w chuj, gówniarzu.'], s: ['Pod moim płotem?! Pies mi tam sika, starczy!'] },
    mlody: { f: ['Ale dorosłe. Naprawdę, szacun.', 'Jeden palec? To masz dwa ode mnie!'], s: ['Stary, krzaki są sto metrów dalej.'] },
    kobieta: { f: ['No cham! Cham i prostak!', 'Ja znam sołtysa! Wszystko powiem!'], s: ['Ludzie, on tu leje! No jak ten pies!'] },
    mloda: { f: ['Sam sobie pokaż, debilu.', 'Łał. Ćwiczyłeś to przed lustrem?'], s: ['Fuj! No ja pierdolę, fuj!'] },
    babcia: { f: ['Ręka ci uschnie, zobaczysz!', 'Za moich czasów to się za to łapy ucinało!'], s: ['Jezus Maria, przy ludziach!'] },
    babcia2: { f: ['Widziałam! I cała wieś zaraz będzie wiedziała!', 'Tym palcem to ty sobie ucho wydłub.'], s: ['A lej, lej. Pokrzywy tam są.'] },
    dziadek: { f: ['Co mi pokazujesz? Bo ja bez okularów.', 'Ja taki sam pokazałem kapralowi. Dwa tygodnie siedziałem.'], s: ['Ciesz się, że leci. U mnie to pół godziny trwa.'] },
    robotnik: { f: ['Wsadź go w asfalt, to zobaczymy, jaki twardy.', 'Panie, ja takie to od kierownika mam co rano.'], s: ['Nie lej mi tu, kurwa, bo beton nie zwiąże!'] },
    robotnik2: { f: ['Krzywo trzymasz. Poziomicę ci dać?', 'Palec cały? To się, kurwa, mało robiło.'], s: ['Odwodnienie to my tu mamy w projekcie!'] },
    chlopiec: { f: ['Mamo, on pokazał brzydki palec!', 'A mój tata umie dwoma naraz!'] },
    dziewczynka: { f: ['Powiem pani w szkole!', 'Tak się nie robi. Trzeba przeprosić.'] },
    ksiadz: { f: ['Jeden palec w górę? Rozumiem, że wskazujesz niebo.', 'Synu, trzy zdrowaśki. I lodu na ten palec.'], s: ['Święconej tu nie trzeba, synu. Zapnij się.'] },
    kukirin: { f: ['Obie ręce mam zajęte, kurwa, bo bym ci oddał!', 'Dogonię cię, kurwa, jak naładuję!'], s: ['Ślisko robisz, kurwa! Tu się jeździ!'] },
    drift: { f: ['Ten palec to wciśnij w klakson, leszczu!', 'Pokaż mi to przy stówie na ręcznym!'], s: ['Nie na opony, kurwa! Nowe są! Prawie.'] },
    szef: { f: ['Za ten palec to ci z wypłaty potrącę. Piątkę.', 'Pokazuj, pokazuj. Dziesięć masz, jeden cię nie zbawi.'], s: ['Na drewno mi lejesz?! Miało być suche!'] },
    tartak: { f: ['Ładny palec. Szkoda by go było, piła blisko.'], s: ['Trociny wszystko wypiją, lej śmiało.'] },
    gosc: { f: ['Palec w górę? Znaczy jedna paleta. Zapisuję.', 'Idź ty w piach. Piach jest po lewej.'], s: ['Cement mi zwiąże! Gdzie lejesz?!'] },
    pomoc: { f: ['Szuflą ci go przyklepię.'], s: ['Po co woda do betonu? A, widzę, że już jest.'] },
    sprz: { f: ['Ten palec to na wagę czy na sztuki?', 'Za to ci doliczę do rachunku.'], s: ['Na płytki?! Dopiero co myte!'] },
    straz: { f: ['Palec w górze, znaczy pali się? Nie? To opuść.'], s: ['Gasić to my umiemy. Zostaw to zawodowcom.'] }
  };
  const JA = {
    f: ['A takiego, kurwa!', 'Patrz, jaki ładny. Sam wyhodowałem.', 'To dla ciebie i całej rodziny.', 'Masz, kurwa, na drogę.', 'Środkowy działa. Reszta po kacu jeszcze nie.', 'Z pozdrowieniami, kurwa!'],
    s: ['Natura wzywa, kurwa.', 'Nie patrzeć, kurwa. Pracuję.', 'O Jezu, jak dobrze.', 'Podlewam. Susza jest.'],
    po: ['Ulga jak po maturze.', 'No. Od razu dwa kilo lżej.'],
    dom: ['Babcia by mnie zabiła.'],
    dzieci: ['Nie przy dzieciach.']
  };
  const V = THREE.Vector3, sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI, wyg = t => t * t * (3 - 2 * t), kat = a => Math.atan2(sin(a), cos(a)), OD = LUDZIE.OD;
  const mI = new THREE.Matrix4(), C = new V(), pr = new V(), go = new V(), pw = new V(), W = new V(), v1 = new V(), v2 = new V();
  let e = 0, chce = 0, trzyma = false, pok = false, odlicz = -1, komu = null, ostJa = {}, gotowe = false;
  const inny = (k, l) => { const o = l.filter(t => t !== ostJa[k]); return ostJa[k] = wyb(o.length ? o : l); };

  // ---------- kto stoi w pobliżu ----------
  function ludzie(r) {
    const o = [], d = (p, typ, m) => { if (!p.c?.obj.visible) return; const q = Math.hypot(p.x - g.x, p.z - g.z); if (q < r && abs((p.y ?? g.y) - g.y) < 4) o.push({ p, typ, m, d: q }); }, byli = new Set(), raz = (p, t) => { if (!byli.has(p)) { byli.add(p); d(p, t); } };
    for (const n of MENELE.L) d(n, n.id, 1); for (const p of [...LUDNOSC.L.flatMap(G => G.l), ...(LUDNOSC.rob?.l || [])]) raz(p, p.typ); for (const p of TARTAK.lista()) raz(p, p.rola === 'szef' ? 'szef' : 'tartak'); for (const p of SKLAD.lista()) raz(p, p.rola);
    for (const p of MARKET.lista()) raz(p, 'sprz'); for (const p of [...KOMIS.lista(), ...WARSZTAT.lista()]) raz(p, 'chlop'); for (const p of KUKIRIN.L) if (p.jest) raz(p, 'kukirin'); for (const p of DRIFT.W || []) if (p.jest) raz(p, p.kobieta ? 'mloda' : 'drift'); return o.sort((a, b) => a.d - b.d);
  }
  const widac = (x, z) => { const dx = x - g.x, dz = z - g.z, n = Math.ceil(Math.hypot(dx, dz) / .7); for (let i = 1; i < n; i++) { const b = wDomu(g.x + dx * i / n, g.z + dz * i / n, -.1); if (b && b.b.top > g.y + 1.4) return false; } return true; };
  const dziecko = t => t === 'chlopiec' || t === 'dziewczynka';
  function odpowiedz(q, k) { // k: 'f' albo 's'
    const l = REAK[q.typ]?.[k]; if (!l) return false; const p = q.p; if (q.m) { if (p.leci) return false; MENELE.powiedz(p, inny(q.typ + k, l)); return true; }
    if (LUDNOSC.mowi) LUDNOSC.utnij(); LUDNOSC.powiedz(p, inny(q.typ + k, l)); p.wit = 5; if (p.G && !p.G.stoi) p.G.post = Math.max(p.G.post, 4); return true;
  }

  // ---------- środkowy palec ----------
  const zajete = () => TARTAK.CIUP.akt || S.stan || MARKET.trzyma;
  function palec(d) { if (d) { if (g.gleba > 0) return; if (zajete()) return S.stan ? 0 : FABULA.mysl('Zajęte ręce. A szkoda.', 2.5); trzyma = true; chce = Math.max(chce, 1.5); } else trzyma = false; }
  function trafiony() { // na kogo patrzy gracz w chwili, gdy palec jest już w górze
    const h = g.h - mysz.x, w = (x, z, d) => abs(kat(Math.atan2(x - g.x, z - g.z) - h)) < .13 + Math.atan2(.9, d); komu = null; let nk = 9; for (const q of ludzie(17)) { const o = abs(kat(Math.atan2(q.p.x - g.x, q.p.z - g.z) - h)) + q.d * .012; if (o < nk && w(q.p.x, q.p.z, q.d) && widac(q.p.x, q.p.z)) { nk = o; komu = q; } }
    if (komu || rnd() < .5) FABULA.mysl(inny('f', JA.f), 2.4); odlicz = komu ? Math.max(1.3, (MENELE.dlug(ostJa.f) || 0) + .25) : -1;
    let naj = null, nd = 34; for (const a of jadace) { if (a.t === 'kuk' || !(a.a >= 0) || !a.m) continue; const x = a.m.position.x, z = a.m.position.z, d = Math.hypot(x - g.x, z - g.z); if (d < nd && w(x, z, d) && widac(x, z)) { nd = d; naj = a; } } if (naj && (!komu || nd < komu.d + 4)) setTimeout(() => { if (trwa && !pauza) { DZW.klakson(naj); if (rnd() < .5) setTimeout(() => trwa && !pauza && DZW.klakson(naj), 620); } }, 450 + rnd() * 500);
  }
  const GP = { f: 0, zg: .05, kc: [-1.3, .5, -.9], w: 0, d: new V(0, 1, 0), k: new V(-1, 0, 0) };
  function poza() { // po ustawieniu pozy, przed policzeniem kości
    if (!gotowe) return; const c = czl.c, L = (n, v, m) => { for (let i = 0; i < v.length; i++) c[OD[n] + i] += (v[i] - c[OD[n] + i]) * m; };
    if (S.w > .002) pozaS(L); GP.f = GP.w = wyg(Math.min(1, e * 1.15)); if (e < .002) return;
    const w = wyg(e), k = kam.matrixWorld.elements; mI.copy(czl.obj.matrixWorld).invert(); C.set(k[12], k[13], k[14]).applyMatrix4(mI); pr.set(-k[8], -k[9], -k[10]).transformDirection(mI); go.set(k[4], k[5], k[6]).transformDirection(mI); pw.set(k[0], k[1], k[2]).transformDirection(mI);
    const t = czas * 9, mach = e > .95 ? 1 : 0; W.copy(C).addScaledVector(pr, .40 + sin(t) * .010 * mach).addScaledVector(go, -.215 + sin(PI * w) * -.05 + Math.max(0, sin(t)) * .012 * mach).addScaledVector(pw, .125);
    L('rP', [W.x, W.y, W.z], w); L('lP', [-.75, -.9, -.15], w); L('uP', [0, 0, 1, 0], w); L('dP', [0, 0, 0], w); L('cP', [1.42], w); c[OD.kl + 1] += .16 * w;
    GP.d.copy(go).addScaledVector(pr, .10).addScaledVector(pw, -.06 + sin(t * .5) * .05 * mach).normalize(); GP.k.copy(pw).addScaledVector(pr, .12).normalize();
  }
  // ---------- sikanie ----------
  // Strumień to łańcuszek kropel lecących po swoich torach i połączonych rurką, więc przy obracaniu się wije.
  const NK = 110, BO = 6, NP = 90, NR1 = 70, S = { stan: 0, w: 0, moc: 0, t: 0, tr: 0 }; let P = [], pn = 0, rura = null, pla = null, plN = [], bry = null, brN = [], bi = 0, plT = 0, komT = 0, swT = 0, lecT = 0, naCo = 0, dzw = 0, wDomuR = 0;
  function sikStart() {
    for (let i = 0; i < NK; i++) P.push({ z: 0, x: 0, y: 0, q: 0, vx: 0, vy: 0, vz: 0, w: 0, n: -1, r: 1 });
    { const o = new THREE.BufferGeometry(), I = []; o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NK * BO * 3), 3)); o.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(NK * BO * 3), 3)); for (let i = 0; i < NK - 1; i++) for (let j = 0; j < BO; j++) { const a = i * BO + j, b = i * BO + (j + 1) % BO; I.push(a, a + BO, b, b, a + BO, b + BO); } o.setIndex(I);
      rura = new THREE.Mesh(o, new THREE.MeshStandardMaterial({ color: '#e9cf62', roughness: .12, metalness: 0, transparent: true, opacity: .72 })); rura.frustumCulled = false; rura.visible = false; rura.castShadow = false; scena.add(rura); }
    { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createImageData(128, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const u = i / 63.5 - 1, v = j / 63.5 - 1, a = Math.atan2(v, u), r = Math.hypot(u, v) / (.80 + .08 * sin(a * 3 + 1) + .06 * sin(a * 7) + .04 * sin(a * 13 + 2)), o = (j * 128 + i) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = 255; d.data[o + 3] = 255 * Math.max(0, Math.min(1, (1 - r) * 5)); } x.putImageData(d, 0, 0);
      pla = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), color: '#2c2614', roughness: .16, transparent: true, opacity: .50, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6 }), NP); pla.count = 0; pla.frustumCulled = false; pla.renderOrder = 2; pla.receiveShadow = true; scena.add(pla); }
    bry = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.0045, 0), new THREE.MeshStandardMaterial({ color: '#efdb86', roughness: .15 }), NR1); bry.count = 0; bry.frustumCulled = false; scena.add(bry); for (let i = 0; i < NR1; i++) brN.push({ z: 0 });
  }
  function sikStop() { S.stan = 0; S.w = S.moc = S.t = 0; for (const p of P) p.z = 0; plN = []; if (pla) pla.count = bry.count = 0; if (rura) rura.visible = false; if (dzw) DZW.sik(0); dzw = 0; }
  const przyKiblu = () => { if (!DOM.wSrodku) return false; const p = DOM.pkt(.37, .4, -2.7); return Math.hypot(p.x - g.x, p.z - g.z) < 1.5; };
  function siku(d) {
    if (!d) { if (S.stan === 1) koniec(); return; } if (S.stan || g.gleba > 0 || !g.ziemia) return;
    if (!g.pieszo) return FABULA.mysl(AUTA.autem() ? 'W aucie? Do butelki? No nie, aż tak źle nie jest.' : 'Najpierw zsiądę. Z jazdy to pod wiatr leci.', 3); if (TARTAK.CIUP.akt || MARKET.trzyma) return FABULA.mysl('Najpierw odłożę to, co trzymam.', 2.5); if (przyKiblu()) return FABULA.sikaj();
    if (st.pec < 6) return FABULA.mysl('Nie chce mi się.', 2.5); if (ludzie(12).some(q => dziecko(q.typ) && widac(q.p.x, q.p.z))) return FABULA.mysl(JA.dzieci[0], 2.5);
    S.stan = 1; S.t = 0; S.tr = 0; S.moc = 0; S.lec = 0; S.py = mysz.y; swT = 0; komT = 1.6; DZW.zamek?.(1); chce = 0; if (DOM.wSrodku) FABULA.mysl(JA.dom[0], 2.6); else if (rnd() < .7) FABULA.mysl(inny('s', JA.s), 2.8);
  }
  function koniec() { S.stan = 2; S.t = 0; stopnieReset(); }
  const stopnieReset = () => { if (st.pec < 70) FABULA.ulga?.(); };
  const tw = (x, z) => { const d = droga(x, z); return d.d < .2 && d.k < 4 || DOM.wSrodku || MARKET.wSrodku || CHODNIK(x, z) > -1e8 ? 1 : 0; };
  function pozaS(L) { // obie ręce przed sobą, lekko w tył; wszystko zasłaniają dłonie i kurtka
    const w = wyg(S.w), tz = S.stan === 2 && S.t > .15 && S.t < .95 ? sin(S.t * 30) * .018 : 0, h = sin(czas * 1.3) * .004; L('rP', [-.035, .905 + tz + h, .285], w); L('rL', [.045, .895 + tz + h, .275], w); L('lP', [-1, -.25, -.35], w); L('lL', [1, -.25, -.35], w); L('uP', [.35, .75, .25, 1], w); L('uL', [-.35, .75, .25, 1], w); L('dP', [0, 0, 0], w); L('dL', [0, 0, 0], w); L('cP', [.95], w); L('cL', [.95], w);
    if (g.v < .15) { L('nL', [.17, .085, .02], w); L('nP', [-.17, .085, -.01], w); L('sL', [0, .30], w); L('sP', [0, -.30], w); } L('mR', [-.05, 0, 0], w * .7); L('led', [-.02, 0, 0], w * .7);
  }
  function plama(x, y, z, nx, ny, nz, dr) { // moknie: kolejne krople powiększają najbliższą plamę
    for (const q of plN) if (Math.hypot(q.x - x, q.y - y, q.z - z) < q.r * .55 + .055 && q.nx * nx + q.ny * ny + q.nz * nz > .7) { const mx = ny < .5 ? .20 : .42; q.r += dr * (1 - q.r / mx); q.t = 0; if (q.r > mx * .85 && ny >= .5 && rnd() < .02) q.sp = Math.min(1, (q.sp || 0) + .1); return; } if (plN.length >= NP) plN.shift(); plN.push({ x, y, z, nx, ny, nz, r: .045, t: 0, a: rnd() * 6 });
  }
  function rozbryzg(x, y, z, nx, ny, nz, n) { while (n--) { const b = brN[bi++ % NR1]; b.x = x; b.y = y; b.q = z; b.vx = nx * .7 + (rnd() - .5) * 1.1; b.vy = ny * (.4 + rnd() * .8) + rnd() * .3; b.vz = nz * .7 + (rnd() - .5) * 1.1; b.z = .28 + rnd() * .15; b.r = .5 + rnd() * .8; } }
  function trafia(p, x0, y0, z0) { // ziemia, ściana, auto albo człowiek
    const yy = naziemia(p.x, p.q, p.y + .6); if (p.y <= yy + .004) { const e1 = .16, a = naziemia(p.x + e1, p.q, p.y + .6) - naziemia(p.x - e1, p.q, p.y + .6), b = naziemia(p.x, p.q + e1, p.y + .6) - naziemia(p.x, p.q - e1, p.y + .6); v1.set(abs(a) < .2 ? -a / (2 * e1) : 0, 1, abs(b) < .2 ? -b / (2 * e1) : 0).normalize(); plama(p.x, yy + .010, p.q, v1.x, v1.y, v1.z, .0042); if (rnd() < .5) rozbryzg(p.x, yy + .01, p.q, 0, 1, 0, 1); naCo = tw(p.x, p.q); return true; }
    const B = DOM.wSrodku ? null : wDomu(p.x, p.q, 0); if (B && p.y < B.b.top) { const U = B.pu < B.pv, s = U ? Math.sign(B.u) : Math.sign(B.v), nx = U ? s * B.b.c : -s * B.b.s, nz = U ? s * B.b.s : s * B.b.c, k = (U ? B.pu : B.pv) + .012; plama(p.x + nx * k, p.y, p.q + nz * k, nx, 0, nz, .0036); if (rnd() < .45) rozbryzg(p.x + nx * (k + .01), p.y, p.q + nz * (k + .01), nx, 0, nz, 1); naCo = 2; return true; }
    for (const id in POST) if (AUTA.DANE[id]) { const q = POST[id]; if (abs(q.x - p.x) > 4 || abs(q.z - p.q) > 4 || p.y > q.y + 1.25) continue; const o = AUTA.obrys(q, p.x, p.q, 0, AUTA.DANE[id]); if (o) { if (rnd() < .5) rozbryzg(p.x + o.x * (o.d + .02), p.y, p.q + o.z * (o.d + .02), o.x, 0, o.z, 1); naCo = 3; S.auto = id; return true; } } return false;
  }
  function sikKrok(dt) {
    if (S.stan) S.t += dt; S.w += lim((S.stan === 1 || S.stan === 2 && S.t < 1.05 ? 1 : 0) - S.w, -dt / .35, dt / .35);
    if (S.stan === 1) {
      if (S.t < .8) mysz.y += (-.88 - mysz.y) * Math.min(1, dt * 5); if (g.v > 2.2 || !g.pieszo || g.gleba > 0 || !g.ziemia) koniec(); const c = S.t < .75 ? 0 : Math.min(1, .35 + st.pec / 26) * (1 + .07 * sin(czas * 5.3) + .05 * sin(czas * 13)); S.moc += (c - S.moc) * Math.min(1, dt * 6);
      if (S.t > .75) { S.lec += dt; st.pec = Math.max(0, st.pec - dt * 11.5 * Math.min(1, S.moc + .15)); if (st.pec <= 0) { S.cale = 1; koniec(); } }
      if ((swT -= dt) < 0) { swT = .5; if (ludzie(7).some(q => dziecko(q.typ) && widac(q.p.x, q.p.z))) { FABULA.mysl(JA.dzieci[0], 2.5); koniec(); } } if ((komT -= dt) < 0 && S.lec > .4) { komT = .5; const m = LUDNOSC.mowi; if (!m || m.G && !Object.values(REAK).some(r => r.s?.includes(m.tekst) || r.f.includes(m.tekst))) { const q = ludzie(11).find(q => REAK[q.typ]?.s && widac(q.p.x, q.p.z)); if (q && odpowiedz(q, 's')) komT = 6 + rnd() * 4; } }
    } else S.moc = Math.max(0, S.moc - dt * (S.cale ? 1.6 : 5));
    if (S.stan === 2 && S.t > 1.0 && !S.zap) { S.zap = 1; DZW.zamek?.(0); if (S.cale) FABULA.mysl(inny('po', JA.po), 3); } if (S.stan === 2 && S.t > 1.4) { S.stan = S.cale = S.zap = 0; }
    // nowe krople z miejsca między dłońmi
    const lej = S.moc > .06 && S.w > .7, h = g.cH ?? g.h, sh = sin(h), ch = cos(h), el = lim(.42 + (mysz.y + .55) * .95, -.55, .80), v0 = 1.15 + 2.35 * S.moc, ox = g.x + sh * .375, oy = g.y + .875, oz = g.z + ch * .375, kr = 1 / 75;
    if (lej) { S.tr += dt; let i = 0; while (S.tr > kr && i++ < 6) { S.tr -= kr; const p = P[pn++ % NK], a = h + (rnd() - .5) * .012, e1 = el + (rnd() - .5) * .014, vh = cos(e1) * v0; Object.assign(p, { z: 1.6, x: ox, y: oy, q: oz, vx: sin(a) * vh + g.vx, vy: sin(e1) * v0, vz: cos(a) * vh + g.vz, w: 0, n: pn - 1, r: .75 + rnd() * .5, m: Math.min(1, .45 + S.moc * .6) }); const t = S.tr; p.x += p.vx * t; p.y += p.vy * t - 4.9 * t * t; p.q += p.vz * t; p.vy -= 9.8 * t; p.w = t; } } else S.tr = 0;
    let zyje = 0, pada = 0; for (const p of P) { if (p.z <= 0) continue; if (p.k) { p.z = 0; p.k = 0; continue; } p.z -= dt; if (p.w > 0 || dt > 0) { p.x += p.vx * dt; p.q += p.vz * dt; p.y += p.vy * dt - 4.9 * dt * dt; p.vy -= 9.8 * dt; p.w += dt; } zyje++; if (p.w > .05 && trafia(p)) { p.k = 1; pada = 1; } }
    if (pada) lecT = .16; else lecT -= dt; const dz = lecT > 0 ? .35 + .65 * S.moc : 0; if (dz !== dzw) { DZW.sik?.(dz, naCo); dzw = dz; }
    if (S.auto) { const id = S.auto; S.auto = 0; if (id !== S.autoB) { S.autoB = id; FABULA.mysl('Myjnia bezdotykowa.', 2.5); } }
    rura.visible = zyje > 1; if (zyje > 1) siatka(lej, ox, oy, oz);
    { let k = 0; for (const b of brN) { if (b.z <= 0) continue; b.z -= dt; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.q += b.vz * dt; KM.makeScale(b.r, b.r, b.r).setPosition(b.x, b.y, b.q); bry.setMatrixAt(k++, KM); } bry.count = k; if (k) bry.instanceMatrix.needsUpdate = true; }
    if (plN.length && (S.stan || (plT -= dt) < 0)) { const kr2 = S.stan ? dt : .5; plT = .5; let k = 0; for (const q of plN) { q.t += kr2; const zn = lim((150 - q.t) / 40, 0, 1), sc = q.ny < .5; v1.set(q.nx, q.ny, q.nz); if (sc) { v2.set(0, 1, 0); W.crossVectors(v2, v1).normalize(); } else { v2.set(sin(q.a), 0, cos(q.a)); v2.addScaledVector(v1, -v2.dot(v1)).normalize(); W.crossVectors(v2, v1).normalize(); } KM.makeBasis(W, v2, v1); const r = q.r * (.35 + .65 * zn); KM.scale(v2.set(sc ? r * .6 : r, sc ? r * 1.9 : r, 1)); KM.setPosition(q.x, q.y - (sc ? r * .9 : 0), q.z); if (zn > 0) pla.setMatrixAt(k++, KM); } plN = plN.filter(q => q.t < 150); pla.count = k; pla.instanceMatrix.needsUpdate = true; }
  }
  const KM = new THREE.Matrix4(), T1 = new V(), N1 = new V(), B1 = new V(), GO = new V(0, 1, 0);
  function siatka(lej, ox, oy, oz) { // rurka przez kolejne krople; tam gdzie strumień się rwie, zwęża się do zera
    const a = rura.geometry.attributes.position, n = rura.geometry.attributes.normal; let i = 0, bn = null; const pisz = (x, y, z, r) => { for (let j = 0; j < BO; j++) { const f = j / BO * 2 * PI, c = cos(f), s = sin(f), k = i * BO + j, nx = N1.x * c + B1.x * s, ny = N1.y * c + B1.y * s, nz = N1.z * c + B1.z * s; a.setXYZ(k, x + nx * r, y + ny * r, z + nz * r); n.setXYZ(k, nx, ny, nz); } i++; };
    for (let j = 0; j < NK && i < NK - 2; j++) { const p = P[((pn - 1 - j) % NK + NK) % NK]; if (p.z <= 0) { if (bn) { pisz(bn.x, bn.y, bn.q, 0); bn = null; } continue; } T1.set(p.vx - g.vx, p.vy, p.vz - g.vz).normalize(); N1.crossVectors(T1, GO); if (N1.lengthSq() < 1e-4) N1.set(1, 0, 0); N1.normalize(); B1.crossVectors(N1, T1); if (!bn) { if (lej && j === 0) pisz(ox, oy, oz, .0030 * p.m); else pisz(p.x, p.y, p.q, 0); } const rw = Math.max(0, p.w - .16) * 2.4, r = .0036 * p.m * Math.max(.0, 1 - rw * (p.r > .95 ? 1.9 : .35)) + (p.r < .85 ? rw * .0010 : 0); pisz(p.x, p.y, p.q, r); bn = p; }
    if (bn && i < NK) { pisz(bn.x, bn.y, bn.q, 0); } rura.geometry.setDrawRange(0, Math.max(0, i - 1) * BO * 6); a.needsUpdate = n.needsUpdate = true;
  }
  function krok(dt) {
    if (!gotowe) return; if (trzyma) chce = Math.max(chce, .12); chce -= dt; const cel = chce > 0 && g.gleba <= 0 && !TARTAK.CIUP.akt && !S.stan ? 1 : 0; e = cel > e ? Math.min(1, e + dt / .26) : Math.max(0, e - dt / .30);
    if (e > .9 && !pok) { pok = true; trafiony(); } else if (e < .3) pok = false; if (odlicz > 0 && (odlicz -= dt) <= 0 && komu) { if (komu.p.c.obj.visible) odpowiedz(komu, 'f'); komu = null; } sikKrok(dt);
  }
  function start() { czl.gest = GP; czl.cialo.material.side = THREE.DoubleSide; sikStart(); gotowe = true; }
  function stop() { trzyma = false; chce = e = 0; odlicz = -1; komu = null; sikStop(); }
  return { start, stop, krok, poza, palec, siku, ludzie, widac, REAK, JA, GP, S, get e() { return e; } };
})();
