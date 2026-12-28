'use strict';
// Fabuła i życie: pobudka na cmentarzu, sklep, koperta od babci, stary dom. Do tego ekwipunek, głód, pęcherz, sen i kac.
// st.fab: 1 = trzeba iść pod sklep, 2 = koperta przeczytana (są kluczyki i klucz do domu), 3 = gracz był już w domu,
// 4 = ogłoszenie z gazety przeczytane, 5 = robota w tartaku dogadana (st.rob: szef przyjął, st.ciup: ile klocków pociupane)
const FABULA = (() => {
  // lod: psuje się poza lodówką po dwóch dniach (liczy to MARKET); gl: ile syci, pec: ile dokłada do pęcherza, kac: ile zdejmuje kaca, c: cena w sklepie
  const RZ = {
    chleb: { n: 'Chleb', gl: 28, pec: 0, c: 6 }, kielbasa: { n: 'Kiełbasa', gl: 38, pec: 2, c: 15, lod: 1 }, ser: { n: 'Ser', gl: 24, pec: 0, c: 11, lod: 1 }, pasztet: { n: 'Pasztet', gl: 18, pec: 0, c: 6 },
    papierosy: { n: 'Papierosy', gl: 0, pec: 0, c: 19 }, ogorki: { n: 'Ogórki kiszone', gl: 10, pec: 8, kac: .55, c: 9 }, kefir: { n: 'Kefir', gl: 12, pec: 14, kac: .45, pl: 1, c: 4, lod: 1 }, drozdzowka: { n: 'Drożdżówka', gl: 16, pec: 0, c: 4 }, woda: { n: 'Woda', gl: 0, pec: 20, kac: .3, pl: 1, c: 3 },
    jajka: { n: 'Jajka', gl: 5, pec: 1 }
  };
  const POBUDKA = { x: 648, z: -235, h: 0 }, MOST = { x: 0, z: 0, h: 0, op: .16 }, PASSAT = { x: 146.5, z: 76, h: -1.86 }, KOSZ = {}, DRZWI = { x: 130.8, z: 70.1 }, KOLA = 20; // KOLA: promień, w którym widać kolegów
  const F = { blok: false, RZ, POBUDKA, MOST, PASSAT, KOSZ }, el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; };
  let tl = null, oko = 1, okoC = 1, okoV = 1, lez = 0, lezC = 0, koperta = null, akt = null, aktT = 0, myslT = 0, stopnie = {}, sikaT = 0, poj = null, widT = false, gazT = 4;

  // ---------- kolejka zdarzeń w czasie i powieki ----------
  const seria = (...k) => { tl = { t: 0, k }; };
  const powieki = () => { const p = $('powieki'); p.hidden = oko > .995; if (!p.hidden) { const z = (1 - oko * oko * (3 - 2 * oko)) * 58; p.children[0].style.height = p.children[1].style.height = z + '%'; } };
  const oczy = (c, v = 1.2) => { okoC = c; okoV = v; };
  function mysl(t, s = 5, kto) { const m = $('mysl'); s = Math.max(s, t ? MENELE.dlug(t) + .4 : 0); MENELE.ja(t, !!kto); m.textContent = t; if (kto) m.prepend(el('b', '', kto + ' (telefon): ')); m.style.opacity = 1; myslT = s; }

  // ---------- świat: rower na moście, kosz pod sklepem, koperta ----------
  function zbuduj() {
    { const a = [635.9, -175.6], b = [638.4, -179.8], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], t = .55; MOST.x = a[0] + d[0] * l * t - d[1] * 1.85; MOST.z = a[1] + d[1] * l * t + d[0] * 1.85; MOST.h = Math.atan2(d[0], d[1]); }
    const [x, z] = MENELE.W(9.2, -7.75), y = naziemia(x, z, 1e4); Object.assign(KOSZ, { x, z, y });
    const B = new KAR.Bryly(), M = DOM.mat(), { il, PI } = KAR, ok = (r, h) => il(28).map(t => [Math.cos(t * 2 * PI) * r, h, Math.sin(t * 2 * PI) * r]);
    // uliczny kosz: betonowa stopa, obręcze, drewniane listewki, w środku worek
    B.lata('mat', [ok(0, .10), ok(.205, .10), ok(.215, .09), ok(.225, 0)], '#a5a196'); for (const h of [.16, .46, .76]) B.lata('blk', [ok(.202, h), ok(.212, h), ok(.212, h + .035), ok(.202, h + .035), ok(.202, h)], '#23302a');
    for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, c = Math.cos(a), s = Math.sin(a), w = .032; B.lata('wn', [[.10, .214], [.10, .232], [.84, .232], [.84, .214], [.10, .214]].map(([h, r]) => [-1, 1].map(e => [c * r - s * w * e, h, s * r + c * w * e])), ['#7d5433', '#87603c', '#6f4a2d'][i % 3]); }
    B.lata('blk', [ok(.190, .12), ok(.196, .5), ok(.198, .82), ok(.236, .86), ok(.242, .82)], '#15171a'); for (const [a, h, r, k] of [[.4, .79, .05, '#c9302c'], [2.2, .80, .045, '#3c7a3e'], [4.1, .78, .055, '#d8d4c6']]) B.jajo('blk', [Math.cos(a) * .09, h, Math.sin(a) * .09], [r, r * .8, r * 1.3], k, .7, 6, 10);
    const g0 = B.grupa(M); g0.position.set(x, y, z); g0.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scena.add(g0); CENTRUM.przeszkoda(x, z, 0, .40, .40, y + .86); Swiat.kSl.push({ g: g0, x, z, r: 160 });
    // koperta wystaje spod kosza, na niej pęk kluczy
    const K = new KAR.Bryly(); K.lata('wn', [[-.12, 0, -.085], [-.12, .004, -.085]].map(([, h]) => [[-.12, h, -.085], [.12, h, -.085], [.12, h, .085], [-.12, h, .085], [-.12, h, -.085]]), '#d9cba6'); K.lata('wn', [[[-.12, .0045, -.085], [.12, .0045, -.085]], [[-.12, .0045, .085], [.12, .0045, .085]]], '#efe4c6');
    for (const [a, b] of [[-1, 1], [1, 1]]) K.rura('wn', [[a * .118, .0052, -.083], [0, .0056, .012]], .0012, '#b7a57c', 4); K.rura('chr', il(16).map(t => [.055 + Math.cos(t * 2 * PI) * .016, .008, .03 + Math.sin(t * 2 * PI) * .016]), .0014, '#c4c9cc', 5); K.jajo('blk', [.088, .012, .052], [.021, .007, .013], '#17181a', .7, 6, 12); K.pud('chr', .034, .042, .006, .0085, .036, .080, '#b9a46a');
    koperta = K.grupa(M); koperta.rotation.set(.05, .7, 0); scena.add(koperta); const [ex, ez] = MENELE.W(9.24, -8.06); koperta.position.set(ex, naziemia(ex, ez, 1e4) + .012, ez); KOSZ.kx = ex; KOSZ.kz = ez; koperta.visible = false;
  }

  // ---------- rzeczy, na które najeżdża się kropką (E albo lewy przycisk myszy) ----------
  // p: środek rzeczy, s: [połowa szerokości, połowa wysokości] tego, w co trzeba trafić, r: z jak daleka w poziomie, waz: pierwszeństwo
  const AK = [
    { p: () => ({ x: KOSZ.kx, y: KOSZ.y + .05, z: KOSZ.kz }), r: 2.8, s: [.34, .26], waz: -.5, ok: () => koperta.visible, t: () => 'Podnieś kopertę spod kosza', f: podnies }
  ];
  const wek = new THREE.Vector3(), kier = new THREE.Vector3(), S0 = [.2, .2];
  // jak daleko od środka rzeczy przechodzi kropka: 0 w środku, 1 na brzegu
  const trafia = (p, s) => { const o = kam.position; wek.set(p.x - o.x, p.y - o.y, p.z - o.z); const t = wek.dot(kier); if (t < 0) return 9; return Math.max(Math.hypot(kier.x * t - wek.x, kier.z * t - wek.z) / s[0], Math.abs(kier.y * t - wek.y) / s[1]); };
  function szukaj() {
    akt = null; poj = null; if (!F.blok && WARSZTAT.moznaZAuta()) { akt = { t: () => WARSZTAT.O.rozm ? 'Dalej' : st.mechH ? 'Pokaż auto mechanikowi' : 'Zagadaj do mechanika', f: () => WARSZTAT.zAuta() }; return; } if (!F.blok && KOMIS.moznaZAuta()) { akt = { t: () => 'Sprzedaj: ' + KOMIS.nz(KOMIS.jade()), f: () => KOMIS.zAuta() }; return; } if (!g.pieszo || g.gleba > 0 || F.blok) return; kam.getWorldDirection(kier); let b = 1e9; const lista = AK.concat(Math.hypot(g.x - DOM.x, g.z - DOM.z) < 12 ? DOM.akcje : [], TARTAK.blisko() ? TARTAK.akcje : [], SKLAD.blisko() ? SKLAD.akcje : [], SKUTER.blisko() ? SKUTER.akcje : [], PSY.blisko() ? PSY.akcje : [], MARKET.blisko() ? MARKET.akcje : [], KOMIS.blisko() ? KOMIS.akcje : [], WARSZTAT.blisko() ? WARSZTAT.akcje : [], KOSZENIE.blisko() ? KOSZENIE.akcje : [], MLEKO.blisko() ? MLEKO.akcje : [], KURY.blisko() ? KURY.akcje : [], BUDOWA.blisko() ? BUDOWA.akcje : [], MARKET.rzeczy());
    for (const a of lista) { if (a.ok && !a.ok()) continue; const p = a.p(), pl = Math.hypot(p.x - g.x, p.z - g.z); if (pl > a.r) continue; const k = trafia(p, a.s || S0); if (k > 1) continue; const w = k * .5 + wek.length() * .5 + (a.waz || 0); if (w < b) { b = w; akt = a; } }
    poj = najPojazd(); if (!akt && poj) { const q = POST[poj], ro = DWAK(poj), p = { x: q.x, y: q.y + (ro ? .55 : .75), z: q.z }; if (trafia(p, ro ? [.85, .6] : [1.7, .85]) < 1) akt = { t: () => naco(poj), f: () => wsiadz() }; }
  }
  const naco = id => id === 'rower' ? 'Wsiądź na rower' : SKUT(id) ? id === 'skuter' && st.skut ? 'Wsiądź na skuter ze składu' : 'Wsiądź na skuter' : 'Wsiądź: ' + AUTA.DANE[id].n;
  function podpowiedz() {
    const p = $('podp'); let t = []; const wAucie = !g.pieszo && !!AUTA.A; $('kropka').className = akt || wAucie && KOKPIT.cel && KOKPIT.cel !== 'ekran' ? 'na' : ''; $('kropka').hidden = !(g.pieszo || wAucie && KOKPIT.kropka) || g.gleba > 0; if (akt) t.push(['E', akt.t()]); if (wAucie && !F.blok) t.push(...KOKPIT.podp()); if (g.pieszo && g.gleba <= 0 && !F.blok) t.push(...MARKET.podp(akt), ...KOSZENIE.podp(), ...BUDOWA.podp()); if (!F.blok) t.push(...TELEFON.podp()); if (poj && !/^Wsiądź/.test(akt?.t() || '')) t.push(['F', naco(poj)]); const s = t.map(q => q.join()).join(); if (p.dataset.s === s) return; p.dataset.s = s; p.hidden = !t.length; p.replaceChildren(...t.map(([k, x]) => { const d = el('span'); d.append(el('kbd', '', k), x); return d; }));
  }
  function uzyj() { szukaj(); if (akt) akt.f(); else if (KOSZENIE.trzyma) return KOSZENIE.gaz(true); else if (BUDOWA.trzyma) return BUDOWA.gaz(true); else if (MARKET.reka && !F.blok && g.gleba <= 0) MARKET.postaw(); else return; aktT = 0; }

  // ---------- koperta ----------
  function podnies() { koperta.visible = false; DZW.papier(); st.fab = 2; st.zl += 1000; okno('list'); $('listT').hidden = false; zapiszGre(); }
  function gazeta() { DZW.papier(); KURY.gz(); BUDOWA.gz(); okno('gazeta'); }
  function poGazecie() { DZW.papier(); BUDOWA.poGaz(); if (st.fab !== 3) return; st.fab = st.rob ? 5 : 4; zapiszGre(); if (st.fab === 4) { mysl('Piątka za klocek? To ja im całą Łętownię pociupię.', 6); krzyk('Robota w tartaku', 'Tartak jest zaznaczony na mapie.'); } }
  function poLiscie() { if (st.l1) return; st.l1 = 1; mysl('Babcia… Nawet nie wiedziałem. Mam dom. Mam Passata. Jadę to zobaczyć.', 7); krzyk('Spadek po babci', 'Dom jest zaznaczony na mapie. Passat stoi obok.'); SFX.kasa(); }

  // ---------- potrzeby ----------
  const ile = (k, v) => { st[k] = lim(st[k] + v, 0, 100); };
  function zjedzone(r, z) { // z: zepsute
    if (z) { ile('glod', -9); ile('pec', 26); st.kac = Math.min(1, st.kac + .45); mysl(wyb(['Kurwa, to już chodziło. Zaraz się porzygam.', 'Smakuje, jakby ktoś to już raz jadł.']), 4.5); return; }
    ile('glod', r.gl); ile('pec', r.pec); st.kac = Math.max(0, st.kac - (r.kac || 0));
  }
  const pijWode = () => { DZW.leci(true, 2200); F.blok = true; seria([1.1, () => { DZW.leci(false); DZW.lyk(); }], [2.4, () => { ile('pec', 16); st.kac = Math.max(0, st.kac - .3); F.blok = false; mysl(st.kac > .4 ? 'O tak. Jeszcze trochę i zacznę być człowiekiem.' : 'Zimna. Ze studni, jak dawniej.', 3); }]); };
  function sikaj() {
    if (st.pec < 8) return mysl('Nie chce mi się.', 2.5); const p = DOM.pkt(.37, .4, -2.7); F.blok = true; g.h = Math.atan2(p.x - g.x, p.z - g.z); mysz.y = -.62; const s = 1.6 + st.pec * .045; DZW.leci(true, 1250);
    seria([s, () => { DZW.leci(false); st.pec = 0; stopnie.pec = 0; }], [s + .7, () => { DZW.spluczka(); mysz.y = -.1; F.blok = false; mysl('Ulga jak po maturze.', 3); }]);
  }
  function spij() { // sen trwa godzinę i jako jedyny zapisuje grę na żądanie gracza
    F.blok = true; oczy(0, .75); mysl('', 0); seria([1.7, () => { DOBA.mija(1); DOBA.ustaw(DOBA.h + 1, true); st.godz = +DOBA.h.toFixed(3); st.sen = 100; stopnie.sen = 0; ile('glod', -5); ile('pec', 9); st.kac = Math.max(0, st.kac - .35); ZEGAREK.start0?.(); const ok = zapiszGre(); $('czern').textContent = ok ? 'Godzina snu. Gra zapisana.' : 'Godzina snu. Nie udało się zapisać gry.'; $('czern').style.opacity = 1; }], [4.2, () => { $('czern').style.opacity = 0; }], [4.9, () => { oczy(1, .6); F.blok = false; }]);
  }
  function omdlej(t, po) { F.blok = true; oczy(0, 1.1); krzykT = 0; $('krzyk').style.opacity = 0; seria([1.6, () => { DOBA.mija(1); DOBA.ustaw(DOBA.h + 1, true); po(); $('czern').textContent = t; $('czern').style.opacity = 1; }], [4.6, () => { $('czern').style.opacity = 0; }], [5.2, () => { oczy(1, .5); F.blok = false; }]); }
  const ALARM = [
    ['glod', v => v < 8 ? 2 : v < 25 ? 1 : 0, ['Burczy mi w brzuchu. Trzeba coś zjeść.', 'Zaraz padnę z głodu.']],
    ['pec', v => v > 92 ? 2 : v > 72 ? 1 : 0, ['Chce mi się sikać. Kibel jest w domu, ale klawisz P działa wszędzie.', 'Nie wytrzymam. Gdziekolwiek, natychmiast!']],
    ['sen', v => v < 7 ? 2 : v < 22 ? 1 : 0, ['Oczy mi się kleją. Przydałoby się łóżko.', 'Zasypiam na stojąco.']]
  ];
  function potrzeby(dt) {
    ile('glod', -dt / 21); ile('pec', dt / 10); ile('sen', -dt / 24 * (g.pieszo && g.v > 3 ? 1.6 : 1)); st.kac = Math.max(0, st.kac - dt / 420);
    for (const [k, f, t] of ALARM) { const s = f(st[k]); if (s > (stopnie[k] || 0)) { if (k === 'pec' && GESTY.S.stan || myslT > 0 || krzykT > 0) continue; mysl(t[s - 1]); } stopnie[k] = s; }
    if (Math.abs(g.v) > 2 || g.gleba > 0 || !g.ziemia || pauza) return;
    if (st.pec >= 100 && !GESTY.S.stan) { st.pec = 0; stopnie.pec = 0; DZW.leci(true, 900); setTimeout(() => DZW.leci(false), 1800); krzyk('Nie udało się zdążyć', 'Spodnie wyschną. Wspomnienie zostanie.'); }
    else if (st.glod <= 0) omdlej('Padasz z głodu. Ktoś wciska ci w rękę suchą bułkę.', () => { st.glod = 24; stopnie.glod = 0; }); else if (st.sen <= 0) omdlej('Zasypiasz tam, gdzie stoisz.', () => { st.sen = 45; stopnie.sen = 0; });
  }

  // ---------- ekwipunek i sklep ----------
  const opis = { glod: v => v > 70 ? 'Najedzenie po korek' : v > 40 ? 'Da się wytrzymać' : v > 20 ? 'Coś by się zjadło' : 'Głód', pec: v => v < 30 ? 'Spokój' : v < 60 ? 'Czuć, że coś jest' : v < 85 ? 'Trzeba do kibla' : 'Zaraz będzie tragedia', sen: v => v > 70 ? 'Pełnia sił' : v > 40 ? 'W normie' : v > 20 ? 'Zmęczenie' : 'Ledwo na nogach' };
  const CEL = { 1: 'Zajrzeć pod sklep, gdzie ostatnio staliśmy z kolegami.', 2: 'Obejrzeć stary dom po babci. Jest zaznaczony na mapie.', 3: 'Rozejrzeć się po domu. W kuchni na stole leży gazeta.', 4: 'Pójść do tartaku i pogadać z szefem o robocie. Tartak jest zaznaczony na mapie.', 5: 'Ciupać drewno pod wiatą w tartaku. 5 zł za klocek, za dnia. Wyspać się i zapisać grę można w domu.' };
  function pole(n, o, ...B) { const r = el('div', 'rz'), p = el('p'); p.append(el('b', '', n)); if (o) p.append(el('span', '', o)); r.append(p); if (typeof B[0] === 'string') B = [B]; if (B.length) { const w = el('div', 'prz'); for (const [b, f] of B) { const k = el('button', 'b', b); k.onclick = f; w.append(k); } r.append(w); } return r; }
  const psuje = s => { const h = Math.max(1, Math.ceil(48 - s)); return h > 24 ? 'zepsuje się za ' + (h > 36 ? '2 dni' : 'półtora dnia') : 'zepsuje się za ' + h + ' godz.'; };
  function plecak() {
    $('plCel').textContent = (st.rur === 2 ? 'Podnieść rurę, przywiązać ją do skutera i zawieźć na strażnicę. ' : st.rur ? 'Zawieźć pięciometrową rurę ze składu na strażnicę. 50 zł. ' : '') + KOSZENIE.cel() + MLEKO.cel() + KURY.cel() + BUDOWA.plCel() + (CEL[st.fab] || ''); const L = [pole(st.zl + ' zł', st.zl ? 'Gotówka' : 'Pusto. Nawet na bułkę nie ma.'), pole('Telefon Nokła', 'Zasięg jest, bateria trzyma od świąt', 'Wyjmij', () => { zamknij(); TELEFON.klawisz('J'); })];
    if (st.fab >= 2) L.push(pole('Kluczyki do Passata', 'Z breloczkiem ze Świętym Krzysztofem'), pole('Klucz do starego domu', 'Na tym samym kółku'), ...Object.keys(st.auta || {}).filter(id => id !== 'passat' && AUTA.DANE[id]).map(id => pole('Kluczyki: ' + AUTA.DANE[id].n, 'Stan: ' + KOMIS.slowo(st.auta[id].stan) + '. Auto jest zaznaczone na mapie')), pole('List od babci', '', 'Przeczytaj', () => { okno('list'); DZW.papier(); }));
    { const Gr = new Map(); for (const r of MARKET.wEq()) { const z = MARKET.zepsute(r), k = r.k === 'torba' ? r : r.k + (r.k === 'papierosy' ? r.n : z ? 'z' : ''); Gr.has(k) ? Gr.get(k).push(r) : Gr.set(k, [r]); }
      for (const l of Gr.values()) { const r = l.sort((a, b) => b.s - a.s)[0], d = RZ[r.k], z = MARKET.zepsute(r), o = r.k === 'torba' ? r.w.map(q => RZ[q.k].n.toLowerCase()).join(', ') : r.k === 'papierosy' ? 'Zostało: ' + r.n : r.k === 'jajka' ? KURY.jaj(r.n) + ', babcia płaci ' + r.n * KURY.JAJKO + ' zł' : z ? 'Śmierdzi na kilometr' : [d.gl ? 'syci' : '', d.kac ? 'dobre na kaca' : '', d.lod ? 'do lodówki, ' + psuje(r.s) : ''].filter(Boolean).join(', '); L.push(pole(MARKET.nazwa(r).replace(/ \(\d+\)$/, '') + (l.length > 1 ? ' × ' + l.length : ''), o, [MARKET.uzyjT(r).replace('Otwórz torbę', 'Otwórz'), () => { zamknij(); MARKET.uzyj(r); }], ['Wyjmij', () => { zamknij(); if (g.pieszo) MARKET.wreke(r); }])); } }
    $('plRz').replaceChildren(...L); const P = [['Głód', 100 - st.glod, opis.glod(st.glod)], ['Pęcherz', st.pec, opis.pec(st.pec)], ['Zmęczenie', 100 - st.sen, opis.sen(st.sen)]]; if (st.kac > .03) P.push(['Kac', st.kac * 100, st.kac > .6 ? 'Straszny' : st.kac > .3 ? 'Do przeżycia' : 'Prawie po wszystkim']);
    $('plPo').replaceChildren(...P.map(([n, v, o]) => { const d = el('div', 'po'), i = el('i'), u = el('u'); u.style.width = Math.max(2, v) + '%'; if (v > 75) u.className = 'zle'; i.append(u); d.append(el('b', '', n), el('span', '', o), i); return d; }));
  }

  // ---------- pobudka ----------
  const AKAP = ['O kurwa… moja głowa.', 'Gdzie ja jestem? To jest cmentarz?! Nic nie pamiętam. Nie wiem, gdzie jestem, nie wiem nawet, jak się nazywam.', 'Do tego kac, jakiego świat nie widział.', 'Jedyne, co pamiętam: ostatnio staliśmy z kolegami przed sklepem. Warto tam iść i zajrzeć. Może oni coś wiedzą.'];
  function intro() {
    F.blok = true; pusc(); lez = lezC = 1; oko = okoC = 0; $('introT').replaceChildren(...AKAP.map(t => el('p', '', t))); $('intro').hidden = true; $('introOk').disabled = true; $('hud').classList.add('cicho'); const p = $('introT').children;
    seria([1.6, () => oczy(.35, .5)], [2.8, () => oczy(0, 1.4)], [3.7, () => oczy(.6, .6)], [5.1, () => oczy(.05, 1.8)], [5.7, () => oczy(1, .55)], [6.4, () => { $('intro').hidden = false; mow(0); }]);
    const mow = i => { p[i].className = 'w'; MENELE.ja(AKAP[i]); if (i > 2) return $('introOk').disabled = false; const d = MENELE.dlug(AKAP[i]); seria([d ? d + .45 : [1.8, 3.2, 1.8][i], () => mow(i + 1)]); }; // kolejny akapit czeka, aż skończy się głos
  }
  function introDalej() {
    if ($('intro').hidden) return; if ($('introOk').disabled) { for (const p of $('introT').children) p.className = 'w'; $('introOk').disabled = false; tl = null; oczy(1, 1.5); MENELE.ja(''); return; }
    MENELE.ja(''); $('intro').hidden = true; zlap(); lezC = 0; seria([2.6, () => { F.blok = false; $('hud').classList.remove('cicho'); ludz.visible = true; mysl('Myszą się rozglądasz, WSAD chodzisz, Shift bieg. Najedź kropką na rzecz i wciśnij E albo kliknij.', 9); }], [13, () => mysl('Sklep mam na mapie. Przy bramie, na moście, stoi czyjś rower…', 6)]);
  }

  // ---------- kamera: leżenie, wstawanie i kac ----------
  function kamera(dt) {
    if (lez > 0 || lezC > 0) { lez += lim(lezC - lez, -dt / 2.4, dt / 2.4); const q = lez * lez * (3 - 2 * lez), ch = Math.sin(lez * Math.PI) * (lezC ? 0 : 1); kam.position.y += (g.y + .30 - kam.position.y) * q; kam.position.x += Math.sin(g.h) * -.25 * q; kam.position.z += Math.cos(g.h) * -.25 * q; kam.rotation.x = kam.rotation.x * (1 - q) + (.46 + Math.sin(czas * .7) * .02) * q - ch * .35; kam.rotation.z += .62 * q + Math.sin(czas * .5) * .03 * q + ch * .16; ludz.visible = q < .05; }
    const k = st.kac || 0; if (k > .02) { kam.rotation.z += (Math.sin(czas * .83) * .026 + Math.sin(czas * 1.9 + 1) * .008) * k; kam.rotation.x += Math.sin(czas * .61 + 2) * .016 * k; kam.position.x += Math.cos(g.h) * Math.sin(czas * .7) * .035 * k; kam.position.z -= Math.sin(g.h) * Math.sin(czas * .7) * .035 * k; }
  }

  // ---------- co klatkę ----------
  function krok(dt) {
    if (tl) { const q = tl; q.t += dt; while (q.k.length && q.t >= q.k[0][0]) { const f = q.k.shift()[1]; f(); if (tl !== q) break; } if (tl === q && !q.k.length) tl = null; }
    if (oko !== okoC) { oko += lim(okoC - oko, -okoV * dt, okoV * dt); if (Math.abs(oko - okoC) < 1e-4) oko = okoC; powieki(); }
    if (myslT > 0 && (myslT -= dt) <= 0) $('mysl').style.opacity = 0;
    if (!F.blok) potrzeby(dt); if ((aktT -= dt) < 0) { aktT = .05; szukaj(); podpowiedz(); if ((widT = !widT)) AUTA.widac(); }
    if (st.fab === 1) { koperta.visible = true; if (!st.f1 && Math.hypot(g.x - KOSZ.x, g.z - KOSZ.z) < KOLA && !F.blok) { st.f1 = 1; mysl('Znajome gęby. Coś mi świta… Ten kosz na śmieci. Coś pod nim leży.', 8); } } else koperta.visible = false;
    if (st.fab === 2 && DOM.wSrodku) { st.fab = 3; mysl('Pachnie babcią. Jest kuchnia, kibel i łóżko. Da się żyć.', 7); zapiszGre(); gazT = 9; }
    if (st.fab === 3 && DOM.wSrodku && !F.blok && (gazT -= dt) < 0) { gazT = 75; mysl('Na stole w kuchni leży jakaś gazeta. Ktoś coś zakreślił na czerwono.', 6); }
    if (koperta.visible) koperta.visible = Math.hypot(g.x - KOSZ.x, g.z - KOSZ.z) < 90;
  }
  function klawisz(e, o) {
    if (!$('intro').hidden) { if (!e.repeat && ['Enter', 'NumpadEnter', 'Space', 'KeyE'].includes(e.code)) introDalej(); return true; }
    if (o === 'list' && !e.repeat && ['KeyE', 'Enter', 'Space'].includes(e.code)) { zamkList(); return true; } if (o === 'gazeta' && !e.repeat && ['KeyE', 'Enter', 'Space'].includes(e.code)) { zamkGaz(); return true; } if (o === 'ogl' && !e.repeat && ['KeyE', 'Enter', 'Space'].includes(e.code)) { zamknij(); KURY.poOgl(); return true; } if (!o && !pauza && !e.repeat && !F.blok && g.gleba <= 0 && ['KeyO', 'KeyC', 'KeyK'].includes(e.code)) { szukaj(); MARKET.klawisz(e.code, akt); aktT = 0; return true; } return false;
  }
  const zamkGaz = () => { zamknij(); poGazecie(); };
  const zamkList = () => { zamknij(); if (st.fab === 2) poLiscie(); };
  // co pokazać na mapie
  function punkty() { const o = []; if (!trwa) return o; if (st.fab >= 2) o.push({ t: 'komis', x: MIEJSCA.komis.x, z: MIEJSCA.komis.z }, { t: 'mech', x: MIEJSCA.mechanik.x, z: MIEJSCA.mechanik.z }); if (st.fab === 1) o.push({ t: 'sklep', x: KOSZ.x, z: KOSZ.z }); if (st.fab >= 2) o.push({ t: 'dom', x: DOM.x, z: DOM.z }); if (st.fab >= 4 || st.rob) o.push({ t: 'tartak', x: st.rob ? TARTAK.WX : TARTAK.X, z: st.rob ? TARTAK.WZ : TARTAK.Z }); o.push(...SKUTER.punkty(), ...KOSZENIE.punkty(), ...MLEKO.punkty(), ...KURY.punkty(), ...BUDOWA.punkty()); for (const id in POST) if (id === 'skuter' ? SKUTER.wolno() : DWAK(id) || F.kluczyki(id)) o.push({ t: id === 'rower' ? id : SKUT(id) ? 'skuter' : 'auto', x: POST[id].x, z: POST[id].z }); return o; }
  function wsiadl(id) { if (id === 'skuter' && !st.h4) { st.h4 = 1; mysl('W gaz, S albo spacja hamulec, E klakson, F zsiadasz. Rura wystaje dwa metry za tyłek.', 7); } else if (id === 'skuter2' && !st.h5s) { st.h5s = 1; mysl('Mój własny. W gaz, S albo spacja hamulec, E klakson, F zsiadasz.', 6); } else if (id === 'rower' && !st.h1) mysl('W, S, A, D jazda, spacja skok, E dzwonek, F zsiadasz.', 6); else if (id === 'passat' && !st.h3) { st.h3 = 1; mysl('Pachnie choinką i ropą. Kropka na kluczyk, klik i powinien zapalić. Spacja to ręczny, F wysiadasz.', 7); } if (id === 'rower') st.h1 = 1; }

  function start(nowa) {
    tl = null; F.blok = false; lez = lezC = 0; oko = 0; okoC = 1; okoV = .9; stopnie = {}; $('intro').hidden = true; $('czern').style.opacity = 0; $('mysl').style.opacity = 0; myslT = 0; $('hud').classList.remove('cicho'); ludz.visible = true; DZW.leci?.(false);
    if (nowa) { Object.assign(st, { fab: 1, zl: 0, eq: {}, glod: 52, pec: 38, sen: 74, kac: 1, godz: 7.3, zapas: { chleb: 2, kielbasa: 2, ser: 2, pasztet: 2, ogorki: 2, kefir: 2 }, zar: {} }); staw(POBUDKA.x, POBUDKA.z, POBUDKA.h); postaw('rower', { ...MOST }); postaw('passat', { ...PASSAT }); }
    else { for (const [k, v] of [['fab', 1], ['zl', 0], ['glod', 60], ['pec', 20], ['sen', 70], ['kac', 0]]) if (!Number.isFinite(st[k])) st[k] = v; st.zar ||= {}; }
    MARKET.wczytaj(); koperta.visible = st.fab === 1; powieki(); if (nowa) intro();
  }
  function stop() { tl = null; F.blok = false; lez = lezC = 0; oko = okoC = 1; powieki(); $('intro').hidden = true; $('czern').style.opacity = 0; $('mysl').style.opacity = 0; DZW.leci?.(false); }
  return Object.assign(F, { ulga() { stopnie.pec = 0; }, zbuduj, start, stop, krok, kamera, klawisz, uzyj, plecak, punkty, mysl, zjedzone, pijWode, sikaj, spij, wsiadl, introDalej, zamkList, zamkGaz, gazeta, maKlucz: () => st.fab >= 2, kluczyki: id => id !== 'passat' || st.fab >= 2, zamkniete() { DZW.stuk(); mysl('Zamknięty. Ładny Passat, tylko kluczyków brak.', 3.5); } });
})();
