'use strict';
// Rozgrywka: rower, chodzenie, ruch na drogach, zlecenia, ekran i sterowanie.
const MISJE = false, ZWIERZETA = false; // na razie wyłączone; true przywraca zlecenia przez telefon oraz gęsi, krowy i psy
const $ = i => document.getElementById(i), V3 = THREE.Vector3, lim = (v, a, b) => Math.min(Math.max(v, a), b), rnd = Math.random, wyb = a => a[rnd() * a.length | 0];
const R = new THREE.WebGLRenderer({ canvas: $('ekran'), antialias: !DOTYK, powerPreference: 'high-performance' });
let jakosc = Math.min(devicePixelRatio, 1.25); R.setPixelRatio(jakosc); R.autoClear = false; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.info.autoReset = false; R.toneMapping = THREE.CustomToneMapping;
const scena = new THREE.Scene(), kam = new THREE.PerspectiveCamera(66, 1, .12, 9500), kamD = new THREE.PerspectiveCamera(66, 1, 300, 60000);
scena.fog = new THREE.Fog(GRAF.HAZE, 0, 9500); Swiat.daleko.fog = new THREE.Fog(GRAF.HAZE, 0, 13000);
for (const sc of [scena, Swiat.daleko]) sc.add(new THREE.HemisphereLight('#d3e0f2', '#8d8670', 1.55));
const slonce = new THREE.DirectionalLight('#ffeed6', 3.0); slonce.castShadow = true; slonce.shadow.mapSize.setScalar(DOTYK ? 1024 : 2048);
Object.assign(slonce.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 260 }); slonce.shadow.bias = -.0005; slonce.shadow.normalBias = .06; scena.add(slonce, slonce.target);
// drugi, szeroki cień: liczony tylko wtedy, gdy gracz odjedzie kawałek
const slonceD = new THREE.DirectionalLight('#000', 0), CD = { x: 1e9, z: 1e9, nowy: false }, RUCHOME = []; slonceD.castShadow = true; slonceD.shadow.mapSize.setScalar(2048); Object.assign(slonceD.shadow.camera, { left: -230, right: 230, top: 230, bottom: -230, near: 1, far: 900 }); slonceD.shadow.bias = -.0012; slonceD.shadow.normalBias = .35; slonceD.shadow.autoUpdate = false; scena.add(slonceD, slonceD.target);
function rysujScene() { // w klatce szerokiego cienia bliski czeka, a ruchome rzeczy go nie rzucają
  if (!CD.nowy) { R.render(scena, kam); return; } CD.nowy = false; const w = wPedzie(), L = []; for (const o of [...RUCHOME, ...AUTA.wszystkie(), MENELE.rek]) if (o) o.traverse(m => { if (m.castShadow) { L.push(m); m.castShadow = false; } }); slonce.shadow.autoUpdate = false; slonceD.shadow.needsUpdate = true; R.shadowMap.needsUpdate = true;
  if (w) { R.getViewport(vR); R.setViewport(0, 0, 1, 1); R.setScissor(0, 0, 1, 1); R.setScissorTest(true); R.render(scena, kamS); R.setScissorTest(false); R.setViewport(vR); } else R.render(scena, kam); // w pędzie szeroki cień dostaje osobny, pusty przebieg, żeby bliski nie opuścił klatki
  for (const m of L) m.castShadow = true; slonce.shadow.autoUpdate = true; R.shadowMap.needsUpdate = true; if (w) R.render(scena, kam);
}
// w jadącym aucie cień musi być świeży co klatkę: spóźniony o klatkę leży pół metra za autem i miga w kabinie
const wPedzie = () => !g.pieszo && Math.abs(g.v) > 2.5, vR = new THREE.Vector4(), kamS = new THREE.PerspectiveCamera(1, 1, .01, .02); kamS.position.y = 5000;
{ const d = new THREE.DirectionalLight('#ffeed6', 3.0); d.position.copy(SLON); Swiat.daleko.add(d); }

// ---------- modele ----------
const mat = {}, mk = k => mat[k] || (mat[k] = new THREE.MeshLambertMaterial({ color: k }));
function el(gr, geo, k, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mk(k)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; gr.add(m); return m; }
const box = (a, b, c) => new THREE.BoxGeometry(a, b, c), kula = (r, d = 2) => new THREE.IcosahedronGeometry(r, d), wal = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
const walec1 = wal(1, 1, 1, 16), GORA = new V3(0, 1, 0), tv = new V3();
function kosc(gr, k, r) { const m = el(gr, walec1, k); m.r = r; return m; }
function miedzy(m, a, b) { tv.subVectors(b, a); const l = tv.length(); m.position.addVectors(a, b).multiplyScalar(.5); m.scale.set(m.r, l, m.r); m.quaternion.setFromUnitVectors(GORA, tv.divideScalar(l || 1)); }
const v = (x, y, z) => new V3(x, y, z);

const gracz = new THREE.Group(), rower = new THREE.Group(), ludz = new THREE.Group(); gracz.add(rower, ludz); scena.add(gracz); RUCHOME.push(gracz, rower);
const { kola, ladunek } = ROWER.zbuduj(rower), ustawPedaly = ROWER.pedaly;
let czl = null; // człowiek-gracz, wczytywany razem z mapą
const MOD = {
  ges() { const g = new THREE.Group(); const c = el(g, kula(.28), '#fff', 0, .42, 0); c.scale.z = 1.5; miedzy(kosc(g, '#fff', .07), v(0, .5, .3), v(0, .98, .45)); el(g, kula(.11), '#fff', 0, 1, .48); el(g, new THREE.ConeGeometry(.06, .2, 5), '#f28a1c', 0, .98, .64, Math.PI / 2); for (const s of [-1, 1]) { el(g, box(.04, .25, .04), '#f28a1c', s * .1, .12, 0); el(g, kula(.02, 0), '#111', s * .08, 1.03, .53); } return g; },
  krowa() { const g = new THREE.Group(); el(g, box(.8, .8, 1.7), '#f5f1ea', 0, 1.05, 0); el(g, box(.82, .45, .5), '#3a2a22', 0, 1.2, .3); el(g, box(.82, .5, .4), '#3a2a22', 0, 1, -.55); for (const x of [-.28, .28]) for (const z of [-.65, .65]) el(g, box(.17, .7, .17), '#e9e2d6', x, .35, z); el(g, box(.42, .45, .6), '#f5f1ea', 0, 1.45, 1.1); el(g, box(.44, .2, .2), '#e8a49a', 0, 1.33, 1.38); for (const s of [-1, 1]) { el(g, box(.2, .1, .06), '#3a2a22', s * .3, 1.6, .95); el(g, new THREE.ConeGeometry(.05, .22, 5), '#cbb98d', s * .15, 1.78, 1); } return g; },
  pies() { const g = new THREE.Group(); el(g, box(.26, .28, .7), '#b87a3c', 0, .45, 0); el(g, box(.24, .24, .28), '#b87a3c', 0, .7, .42); el(g, box(.12, .1, .16), '#3a2a22', 0, .66, .6); el(g, box(.06, .06, .3), '#b87a3c', 0, .68, -.42, .7); for (const s of [-1, 1]) { el(g, box(.06, .14, .05), '#7b4c20', s * .09, .87, .38); for (const z of [-.25, .25]) el(g, box(.07, .34, .07), '#a56b32', s * .09, .17, z); } return g; },
  auto(k) { const g = new THREE.Group(); el(g, box(1.7, .6, 4), k, 0, .65, 0); el(g, box(1.5, .55, 2), '#33485a', 0, 1.2, -.2); el(g, box(1.52, .07, 1.7), k, 0, 1.5, -.2); for (const s of [-1, 1]) { for (const z of [-1.25, 1.25]) el(g, wal(.34, .34, .22), '#1c1c1e', s * .8, .34, z, 0, 0, Math.PI / 2); el(g, box(.32, .16, .05), '#fff6c9', s * .55, .72, 2.01); el(g, box(.32, .16, .05), '#c9141f', s * .55, .72, -2.01); } return g; },
  autko: (k, t) => POJAZDY.jezdzi(t, k),
  traktor: k => POJAZDY.jezdzi('t', k),
};

// skleja nieruchome bryły modelu w jedną: jedno rysowanie zamiast kilkunastu
const matS = new THREE.MeshLambertMaterial({ vertexColors: true });
function scal(g) {
  const p = [], n = [], c = []; g.updateMatrixWorld(true);
  g.traverse(m => { if (!m.isMesh) return; const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld), k = m.material.color; for (const v of q.attributes.position.array) p.push(v); for (const v of q.attributes.normal.array) n.push(v); for (let i = 0; i < q.attributes.position.count; i++) c.push(k.r, k.g, k.b); });
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Mesh(G, matS); m.castShadow = true; return m;
}
for (const k in MOD) { if (k === 'autko' || k === 'traktor') continue; const f = MOD[k], pam = {}; MOD[k] = a => (pam[a] || (pam[a] = scal(f(a)))).clone(); }

// ---------- dźwięk ----------
let AC, wiatr, glosno = true, radio = false, takt = 0, nastTakt = 0;
function dzwiek() { if (AC) return; try { AC = new (window.AudioContext || webkitAudioContext)(); AC.out = AC.createGain(); AC.out.gain.value = .7; AC.out.connect(AC.destination); AC.mowa = AC.createGain(); AC.mowa.gain.value = .8; AC.mowa.connect(AC.destination); AC.radio = AC.createGain(); const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; AC.szum = b; const s = AC.createBufferSource(), f = AC.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 650; wiatr = AC.createGain(); wiatr.gain.value = 0; s.connect(f).connect(wiatr).connect(AC.out); s.start(); DZW.start().catch(e => console.error(e)); } catch (e) { AC = null; } }
function ton(typ, f0, f1, t, g, kiedy = 0, dokad = AC?.out) { if (!AC) return; const o = AC.createOscillator(), a = AC.createGain(), n = AC.currentTime + kiedy; o.type = typ; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + t); a.gain.setValueAtTime(g, n); a.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(a).connect(dokad); o.start(n); o.stop(n + t + .02); }
function trzask(t = .4, g = .5) { if (!AC) return; const s = AC.createBufferSource(), a = AC.createGain(), n = AC.currentTime; s.buffer = AC.szum; a.gain.setValueAtTime(g, n); a.gain.exponentialRampToValueAtTime(.001, n + t); s.connect(a).connect(AC.out); s.start(n, rnd()); s.stop(n + t); }
const SFX = { dzwon() { for (const d of [0, .14]) { ton('sine', 2300, 2280, .5, .25, d); ton('sine', 3450, 3400, .3, .12, d); } }, ges() { ton('sawtooth', 480, 300, .18, .16); ton('square', 520, 330, .16, .07, .2); }, krowa() { ton('sawtooth', 150, 95, 1.1, .2); }, pies() { ton('square', 330, 140, .11, .18); ton('square', 350, 140, .11, .18, .2); }, klakson() { ton('square', 390, 388, .45, .13); ton('square', 490, 488, .45, .13); }, kasa() { [660, 880, 1320].forEach((f, i) => ton('triangle', f, f, .22, .25, i * .09)); }, telefon() { for (let i = 0; i < 6; i++) ton('square', i % 2 ? 990 : 780, i % 2 ? 990 : 780, .09, .08, i * .1); }, gleba() { trzask(.5, .6); ton('sine', 220, 50, .4, .5); }, skok() { ton('sine', 260, 520, .18, .15); } };
function graj() { // własna melodyjka radia, generowana na żywo
  if (!radio || !AC) return; const krok = 60 / 132 / 2; if (nastTakt < AC.currentTime) nastTakt = AC.currentTime + .05;
  while (nastTakt < AC.currentTime + .25) { const d = nastTakt - AC.currentTime, t = takt % 64, ak = [57, 53, 48, 55][t >> 4], hz = n => 440 * 2 ** ((n - 69) / 12), m = [12, 0, 15, 16, 12, 0, 19, 0, 16, 15, 12, 0, 7, 0, 12, 0][t % 16]; if (t % 4 === 0) { ton('sine', 140, 45, .13, .4, d, AC.radio); ton('triangle', hz(ak - 12), hz(ak - 12), .2, .3, d, AC.radio); } if (t % 4 === 2) [0, 4 - (t >> 4 ? 0 : 1), 7].forEach(o => ton('square', hz(ak + 12 + o), hz(ak + 12 + o), .1, .035, d, AC.radio)); if (m) ton('sawtooth', hz(ak + m + (t > 47 ? 0 : 12)), hz(ak + m + (t > 47 ? 0 : 12)), .19, .055, d, AC.radio); takt++; nastTakt += krok; }
}

// ---------- stan ----------
// st = wszystko, co trafia do zapisu. Na stałe zapisuje się przy spaniu i w ważnych chwilach fabuły (GRA.zapiszGre),
// a co kilka sekund bieżący stan idzie do pamięci okna, żeby odświeżenie w trybie dewelopera niczego nie cofało.
const KL = 'letownia-gra-3', WER = 3, st = { zl: 0, m: 0, up: [0, 0, 0], rek: 0 };
const dobry = o => o && o.wer === WER && Number.isFinite(o.x) ? o : null, zTekstu = t => { try { return dobry(JSON.parse(t)); } catch (e) { return null; } };
// w instalce zapis leży w pliku na dysku (window.PROGRAM), w przeglądarce w jej pamięci
const odczytaj = () => { try { return zTekstu(window.PROGRAM ? PROGRAM.wczytaj() : localStorage.getItem(KL)); } catch (e) { return null; } };
function zrzut() { st.wer = WER; if (trwa) { st.x = g.x; st.y = g.y; st.z = g.z; st.h = g.h; st.pieszo = g.pieszo; st.post = JSON.parse(JSON.stringify(POST)); } return st; }
let kasaDev = !GRACZ; // tryb dewelopera: portfel sam się uzupełnia, żeby dało się testować komis i tuning
function dolej() { if (kasaDev && st.zl < 100000) st.zl = 500000; }
function zapisz() { if (!trwa) return; dolej(); try { sessionStorage.setItem('gralo', JSON.stringify(zrzut())); } catch (e) { } }
function zapiszGre() { try { const t = JSON.stringify(zrzut()); if (window.PROGRAM) return PROGRAM.zapisz(t); localStorage.setItem(KL, t); return true; } catch (e) { return false; } }
window.claude?.hot?.snapshot?.(() => trwa ? zrzut() : null);
const g = { x: 0, y: 0, z: 0, h: 0, v: 0, vy: 0, st: 0, pieszo: false, vx: 0, vz: 0, kr: 0, cH: 0, ziemia: true, lot: 0, salto: 0, ped: 0, turbo: 1, gleba: 0, pochyl: 0, rad: 0, poAutostr: 0, ty: 0 };
let trwa = false, pauza = false, zl = null, oferta = null, nastTel = 5, trasa = null, czas = 0, krzykT = 0, naTrasie = [];
const naziemia = (x, z, y = g.y) => DOM.podloga(x, z, y) ?? MARKET.podloga(x, z, y) ?? TARTAK.podloga(x, z, y) ?? WARSZTAT.podloga(x, z) ?? BUDOWA.podloga(x, z, y) ?? grunt(x, z, y); // w domu babci podłoga, wszędzie indziej teren i drogi
const uwiezla = zap => { const b = zawada(g.x, g.z, zap, undefined, 1, !g.pieszo); return !!b && g.y < b.b.top - .5; };

const cele = {}; // punkt na drodze przy każdym miejscu
function punkt(k) { if (cele[k]) return cele[k]; let p = MIEJSCA[k]; if (!p) { const q = M.places.filter(p => p[0] === k).sort((a, b) => Math.hypot(a[1], a[2]) - Math.hypot(b[1], b[2]))[0]; p = { n: q[0], x: q[1], z: q[2] }; } const n = najblizszy(p.x, p.z, glowne.filter(i => wezly[i].k < 5)); return cele[k] = { n: p.n, w: n, x: wezly[n].x, z: wezly[n].z }; }

// ---------- zlecenia ----------
const ZLEC = [
  { kto: 'Dzwoni babcia', t: 'Masło dla babci', p: 'Wnusiu, masło się skończyło, a placek sam się nie upiecze. Prawdziwe, nie margaryna!', a: 'sklep', b: 'Zagrody Wyżnie', w: 'masło', k: 'Babcia dała też obiad. I drugi obiad.' },
  { kto: 'Dzwoni kurier', t: 'Paczka do Cebulowej', p: 'Szukałem Cebulowej dwie godziny i skończyłem w Osielcu. Weź to zawieź, błagam.', a: 'paczkomat', b: 'Cebulowa', w: 'paczka', k: 'Dostarczone. Kurier płacze ze szczęścia.' },
  { kto: 'Dzwoni kolega z klasy', t: 'Drożdżówki na przerwę', p: 'Przerwa zaraz, sklepik zamknięty, a pani od matmy zła. Ratuj drożdżówkami!', a: 'sklep', b: 'szkola', w: 'drożdżówki', k: 'Szkoła uratowana. Kartkówka i tak była.' },
  { kto: 'Dzwoni strażak z OSP', t: 'Kiełbasa na sygnale', p: 'Grill odpalony, a kiełbasa została w Bacowej. To jest sytuacja kryzysowa.', a: 'Bacowa', b: 'remiza', w: 'kiełbasa', k: 'Akcja zakończona. Musztarda na miejscu.' },
  { kto: 'Dzwoni ciocia', t: 'Rosół stygnie', p: 'Rosół gorący, a wujek w Klimasowej głodny. Nie rozlej, bo makaron liczony!', a: 'Garncarzowa', b: 'Klimasowa', w: 'rosół', kr: 1, k: 'Wujek zjadł i zasnął w pół zdania.' },
  { kto: 'Dzwoni biblioteka', t: 'Książka z 1997 roku', p: 'Ktoś w Glinikach pożyczył „W pustyni i w puszczy” i jakoś tak wyszło. Odbierzesz?', a: 'Gliniki', b: 'biblioteka', w: 'książka', k: 'Kara wyniosła tyle co dom, ale umorzono.' },
  { kto: 'Dzwoni spóźniony wujek', t: 'Zdążyć przed organami', p: 'Zostawiłem śpiewnik w Bańcerówce! Zawieź pod kościół, bo znowu będę tylko ruszał ustami.', a: 'Bańcerówka', b: 'kosciol', w: 'śpiewnik', k: 'Wujek śpiewa. Może lepiej było nie zdążyć.' },
  { kto: 'Dzwoni kucharka', t: 'Tort weselny', p: 'Trzy piętra, śmietana i para młoda z cukru. Z Bąbolowej do remizy. Tylko BEZ gleby!', a: 'Bąbolowa', b: 'remiza', w: 'tort', kr: 1, k: 'Gorzko, gorzko! Tort (prawie) prosty.' },
  { kto: 'Dzwonią turyści', t: 'Termos na Łysą Górę', p: 'Weszliśmy na Łysą Górę bez herbaty. Miało być blisko, tak było w internecie.', a: 'sklep', b: 'lysa', w: 'termos', k: 'Widok za milion złotych. Łydki do wymiany.' },
  { kto: 'Dzwoni nieznany numer', t: 'Kogut z Grzybkówki', p: 'Kogut pieje o trzeciej w nocy. Wywieź go do kaplicy na Groniu, niech się wyciszy.', a: 'Grzybkówka', b: 'kaplica', w: 'kogut', k: 'Kogut wyciszony. Budzi teraz pół Gronia.' }
];
const TOW = ['słoiki po ogórkach', 'pilot od telewizora', 'worek ziemniaków', 'grabie od sąsiada', 'pierogi, sztuk 80', 'akumulator od Ursusa', 'jajka od szczęśliwych kur', 'wędka i pół robaka'];
function losowe() { const p = M.places.filter(q => Math.hypot(q[1], q[2]) < 2300), a = wyb(p); let b; for (let i = 0; i < 60; i++) { b = wyb(p); const d = Math.hypot(a[1] - b[1], a[2] - b[2]); if (d > 500 && d < 1900) break; } const w = wyb(TOW); return { kto: 'Dzwoni sąsiad', t: a[0] + ' → ' + b[0], p: 'Jedziesz może w tamtą stronę? Trzeba przewieźć: ' + w + '. Pilne jak nie wiem.', a: a[0], b: b[0], w, k: 'Sąsiad mówi „Bóg zapłać”. I trochę dopłacił.' }; }
function zadzwon() { oferta = st.m < ZLEC.length ? ZLEC[st.m] : losowe(); $('telT').textContent = oferta.kto; $('telP').textContent = oferta.p; $('tel').hidden = false; SFX.telefon(); }
function odbierz(tak) { if (!oferta) return; $('tel').hidden = true; if (tak) { zl = { ...oferta, etap: 0, czas: 0, stan: 100 }; cel(punkt(zl.a)); krzyk('Odbierz: ' + zl.w, 'Miejsce: ' + trasa.p.n); } else nastTel = 30; oferta = null; }
function cel(p) { trasa = { ...trasyDo(p.w), p }; znacznik.position.set(p.x, teren(p.x, p.z) + 7, p.z); znacznik.visible = true; }
function dotarl() {
  if (!zl) { krzyk('Jesteś na miejscu', trasa.p.n); trasa = null; znacznik.visible = false; return; }
  if (!zl.etap) { zl.etap = 1; cel(punkt(zl.b)); const n = najblizszy(g.x, g.z); zl.limit = Math.max(35, trasa.t[n] * 1.15 + 18); zl.czas = zl.limit; zl.m = trasa.m[n]; ladunek.visible = true; krzyk('Jest: ' + zl.w + '!', 'Teraz do celu: ' + trasa.p.n + (zl.kr ? '. Każda gleba niszczy ładunek!' : '')); SFX.kasa(); return; }
  const poz = zl.czas < 0; let kasa = 12 + zl.m / 55 + Math.max(0, zl.czas) * .6; if (poz) kasa *= .5; if (zl.kr) kasa *= .4 + zl.stan / 100; kasa = Math.round(kasa); st.zl += kasa; if (st.m < ZLEC.length) st.m++; krzyk('+' + kasa + ' zł' + (poz ? ' (spóźnione)' : ''), poz ? 'Lepiej późno niż pieszo.' : zl.kr && zl.stan < 60 ? 'Dojechało. W kawałkach, ale dojechało.' : zl.k); SFX.kasa(); zl = null; trasa = null; znacznik.visible = ladunek.visible = false; nastTel = 9; zapisz();
}
function krzyk(a, b = '') { const k = $('krzyk'); k.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; k.append(s); } k.style.opacity = 1; krzykT = 3.4; }

// ---------- rzeczy w świecie ----------
let znacznik, strzalki = [];
function ustawRzeczy() {
  znacznik = new THREE.Mesh(wal(4.5, 4.5, 18, 24, 1).toNonIndexed(), new THREE.MeshBasicMaterial({ color: '#ffd21f', transparent: true, opacity: .38, side: THREE.DoubleSide, depthWrite: false })); znacznik.visible = false; scena.add(znacznik);
  const s = new THREE.Shape(); s.moveTo(0, 1); s.lineTo(1, -.4); s.lineTo(1, -1); s.lineTo(0, .1); s.lineTo(-1, -1); s.lineTo(-1, -.4); const sg = new THREE.ShapeGeometry(s); sg.rotateX(Math.PI / 2); for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: '#ffd21f', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.rotation.order = 'YXZ'; m.visible = false; scena.add(m); strzalki.push(m); }
  for (const k of ['szkola', 'kosciol']) { const m = MIEJSCA[k], n = wezly[najblizszy(m.x, m.z, glowne.filter(i => wezly[i].k === 1))], o = new THREE.Group(); el(o, wal(.09, .09, 3.4), '#8d9299', 0, 1.7, 0); el(o, box(.7, 1, .5), '#ffd21f', 0, 3.6, 0); el(o, wal(.16, .16, .1), '#222', 0, 3.7, .27, Math.PI / 2); const d = droga(n.x + 5, n.z + 5), x = d.px + 4.6, z = d.pz + 1; o.position.set(x, teren(x, z), z); scena.add(o); radary.push({ x, z, t: 0 }); }
}
const radary = [], auta = [], jadace = [], stada = []; // jadace: wszystko, co świeci i hałasuje na drodze (auta, hulajnogi, drifterzy)
const wezlyK = [0, 1, 2, 3].map(k => wezly.map((n, i) => i).filter(i => wezly[i].e.some(e => e.k === k)));
function wPoblizu(k, a, b, kryj) { // kryj: tylko tam, gdzie gracz tego nie zobaczy (za plecami albo poza zasięgiem rysowania aut)
  const e = kam.matrixWorld.elements, fx = -e[8], fz = -e[10], fl = Math.hypot(fx, fz) || 1; for (let i = 0; i < 40; i++) { const n = wyb(wezlyK[k]), x = wezly[n].x - g.x, z = wezly[n].z - g.z, d = Math.hypot(x, z); if (d > a && d < b && (!kryj || d > 780 || d > 200 && (x * fx + z * fz) / (d * fl) < -.1)) return n; } return -1; }
const popG = { x: 1e9, z: 1e9 };
// kto jeździ po wsi: typ, kolor, czy droga ekspresowa; wszystko poza osobowymi trzyma się głównych dróg
const OSOBOWE = new Set(['golf', 'passat', 'polonez', 'maluch']);
const FLOTA = [['passat', '#1d2b26'], ['golf'], ['euro'], ['t', 'woz'], ['polonez'], ['passat', '#8d959b', 1], ['maluch', '#c9b98a'], ['bus', '#e8e6e0'], ['golf', '#8f2329', 1], ['man'], ['passat', '#2f4d78'], ['t'], ['golf'], ['bus', '#33537c', 1], ['maluch', '#a53a2a'], ['polonez', '#e3dfd2'], ['golf', '#d8d9d6', 1], ['iveco'], ['t'], ['euro', '', 1], ['passat', '#a9adb0'], ['golf', '#22262b']], KOPCI = 0;
const ruch = (() => {
// ---------- cudze auta ----------
// Auto prowadzi się jak prawdziwe: tylna oś toczy się tam, gdzie patrzy maska, a przód skręca ku punktowi na własnym pasie kilka metrów dalej.
// Dzięki temu nic nie sunie bokiem. Przed zakrętem zwalnia, na wąskiej drodze zjeżdża na pobocze, na skrzyżowaniu ktoś ustępuje.
let nrR = 0; const widzi = p => { const e = kam.matrixWorld.elements, x = p.x - kam.position.x, z = p.z - kam.position.z; return -(x * e[8] + z * e[10]) > -4 && x * x + z * z < 780 * 780; };
const KROKT = 3.5, NT = 18, pas0 = [0, 0], pp0 = [0, 0], pp1 = [0, 0], pp2 = [0, 0], SLEPE = new Map(), kat0 = a => Math.atan2(Math.sin(a), Math.cos(a));
const pasuje = (a, e) => a.s7 ? e.k === 0 && !e.pod : a.duzy || a.wa ? e.k === 1 : e.k > 0 && (e.k < 3 || e.k === 3 && e.l > 60);
function slepy(a, p, n) { const kl = (a.s7 ? 0 : a.duzy || a.wa ? 1 : 2) * 1e11 + p * 3e5 + n; let w = SLEPE.get(kl); if (w !== undefined) return w; w = false; for (let i = 0; i < 500; i++) { const d = wezly[n].e.filter(e => e.n !== p && pasuje(a, e)); if (!d.length) { w = true; break; } if (d.length > 1) break; p = n; n = d[0].n; } SLEPE.set(kl, w); return w; }
function wybierz(a, p, n) { let w = wezly[n].e.filter(e => e.n !== p && pasuje(a, e)); if (!w.length) return null; if (w.length > 1) { const q = w.filter(e => !slepy(a, n, e.n)); if (q.length) w = q; } if (w.length === 1) return w[0]; if (p >= 0 && rnd() < (a.wa ? .8 : .55)) { const h = Math.atan2(wezly[n].x - wezly[p].x, wezly[n].z - wezly[p].z), pr = e => Math.cos(Math.atan2(wezly[e.n].x - wezly[n].x, wezly[e.n].z - wezly[n].z) - h); return w.reduce((x, y) => pr(y) > pr(x) ? y : x); } return wyb(w); }
function planuj(a) { let n = a.b, p = a.a, l = a.l - a.p; for (const e of a.pl) { l += e.l; p = n; n = e.n; } while (l < (a.wa ? 200 : 80) && a.pl.length < 90) { const e = wybierz(a, p, n); if (!e) { a.kon = l; return; } a.pl.push(e); l += Math.max(e.l, .5); p = n; n = e.n; } a.kon = 1e9; }
function nastepny(a) { const e = a.pl.length ? a.pl.shift() : wybierz(a, a.b, a.a); if (!e) { a.b = -1; return; } a.b = e.n; a.l = Math.max(e.l, .5); a.k = e.k; a.w = e.w; }
// Passat wariat: zna drogę 200 m w przód, przed zakrętem hamuje w ostatniej chwili, na prostej ciśnie 125 km/h
const WARIAT = 35;
function zakrety(a) { let A = wezly[a.a], B = wezly[a.b], d = a.l - a.p, L = a.l, c = WARIAT; for (const e of a.pl) { const C = wezly[e.n], k = Math.abs(kat0(Math.atan2(C.x - B.x, C.z - B.z) - Math.atan2(B.x - A.x, B.z - A.z))); if (k > .02) { const r = Math.max(5, Math.min(L, 25) * .5 + Math.min(e.l, 25) * .5) / k; c = Math.min(c, Math.sqrt(Math.max(14, 7 * r) + 2 * 8 * Math.max(0, d - 2))); } d += e.l; L = e.l; A = B; B = C; } return c; }
function wolnyLewy(a) { const s = Math.sin(a.h), q = Math.cos(a.h), w = (o, h, v, z) => { const X = o.x - a.m.position.x, Z = o.z - a.m.position.z, P = X * s + Z * q; return Math.cos(h - a.h) < .2 && P > -4 && P < 16 + (Math.max(a.v, 6) + v) * 2.8 && Math.abs(X * q - Z * s) < 9 + Math.max(0, P) * .5; }; return !auta.some(b => b !== a && b.a >= 0 && !b.s7 && w(b.m.position, b.h, b.v)) && !w(g, g.h, g.v); }
// punkt na własnym pasie d metrów przed autem; gladko() zaokrągla załamania drogi
function pas(a, d, o) { let A = a.a, B = a.b, l = a.l, w = a.w, s = a.p + d, i = 0; while (s > l && i < a.pl.length) { const e = a.pl[i++]; s -= l; A = B; B = e.n; l = Math.max(e.l, .5); w = e.w; } if (s > l) s = l; const P = wezly[A], Q = wezly[B], dl = Math.hypot(Q.x - P.x, Q.z - P.z) || 1, x = (Q.x - P.x) / dl, z = (Q.z - P.z) / dl, b = -w * .24; o[0] = P.x + x * s + z * b; o[1] = P.z + z * s - x * b; return o; }
function gladko(a, d, o) { let x = 0, z = 0; for (let i = -2; i < 3; i++) { pas(a, d + i * 1.3, pas0); const w = i === 0 ? .3 : i * i === 1 ? .22 : .13; x += pas0[0] * w; z += pas0[1] * w; } o[0] = x; o[1] = z; return o; }
function naTor(a) { planuj(a); gladko(a, 0, pp0); gladko(a, 2, pp1); a.h = Math.atan2(pp1[0] - pp0[0], pp1[1] - pp0[1]); a.m.position.set(pp0[0], wezly[a.a].y, pp0[1]); a.kk = a.ox = a.czek = a.wym = a.cel0 = a.prz = a.nur = 0; a.poc = undefined; a.v = a.s7 ? 24 : a.tr ? 5 : 8; a.c2 = 99; a.mij = 0; a.ust = null; a.ciag = .88 + rnd() * .3; tor(a); }
// tor: gdzie auto będzie za 0, 3,5, 7... metrów; z niego liczą się zakręty, przeszkody i pierwszeństwo
function tor(a) { const T = a.tor || (a.tor = Array.from({ length: NT }, () => ({ x: 0, z: 0, h: 0 }))); a.prT = 0; for (let i = 0; i < NT; i++) { gladko(a, i * KROKT, pp0); T[i].x = pp0[0]; T[i].z = pp0[1]; } for (let i = 0; i < NT; i++) { const A = T[Math.max(0, i - 1)], B = T[Math.min(NT - 1, i + 1)]; T[i].h = Math.hypot(B.x - A.x, B.z - A.z) > .3 ? Math.atan2(B.x - A.x, B.z - A.z) : i ? T[i - 1].h : a.h; } if (a.ox) for (const t of T) { t.x += Math.cos(t.h) * a.ox; t.z -= Math.sin(t.h) * a.ox; } }
// jak daleko na moim torze leży punkt; -1, gdy obok
function naTorze(a, x, z, szer) { const T = a.tor; for (let i = 0; i < NT; i++) { const X = x - T[i].x, Z = z - T[i].z; if (X * X + Z * Z > 16) continue; const s = Math.sin(T[i].h), c = Math.cos(T[i].h), P = X * s + Z * c; if (Math.abs(P) <= KROKT * .55 && Math.abs(X * c - Z * s) < szer) return Math.max(0, i * KROKT + P - a.prT); } return -1; }
const zaKims = (a, luz, v) => { const l = luz - 1.7; return l <= 0 ? 0 : Math.min(Math.sqrt(v * v + 5 * l), v + Math.max(0, l - a.v * .55) * .9 + .15); };
const KONC = [-.92, 0, .92];
// najbliższy punkt cudzego auta na moim torze
function zajety(a, x, z, h, dl, szer) { let m = 1e9; const s = Math.sin(h) * dl, c = Math.cos(h) * dl; for (const k of KONC) { const d = naTorze(a, x + s * k, z + c * k, szer); if (d > a.dl * .5 && d < m) m = d; } return m; }
function patrz(a, nr) { // kilkanaście razy na sekundę: co jest przede mną i kto ma pierwszeństwo
  tor(a); let c = 99; const T = a.tor, X0 = a.m.position.x, Z0 = a.m.position.z, Y0 = a.m.position.y, al = a.wa ? 7 : a.tr ? 1.5 : a.duzy ? 1.9 : 2.5; a.poboczem = 0; a.ust = null;
  for (let i = 0; i < NT - 1; i++) { const k = Math.abs(kat0(T[i + 1].h - T[i].h)) / KROKT; if (k > .006) c = Math.min(c, Math.sqrt(Math.max(5, al / k) + 2 * (a.wa ? 7 : 2) * Math.max(0, i * KROKT - 2))); }
  if (a.kon < 60) c = Math.min(c, Math.sqrt(4 * Math.max(0, a.kon - 5)));
  const ja = .87 + (a.duzy || a.tr ? .28 : 0);
  for (let m = 0; m < auta.length; m++) { const b = auta[m]; if (b === a || b.a < 0 || b.s7 !== a.s7 || !b.tor) continue; const x = b.m.position.x, z = b.m.position.z, D = Math.hypot(x - X0, z - Z0); if (D > 95 || Math.abs(b.m.position.y - Y0) > 5) continue; const on = .87 + (b.duzy || b.tr ? .28 : 0), rel = Math.cos(b.h - a.h);
    if (b.sy && !a.sy && D < 80) { const P = (x - X0) * Math.sin(a.h) + (z - Z0) * Math.cos(a.h); if (rel < -.5 && P > 0 || rel > .5 && P < 4) { a.poboczem = Math.max(a.poboczem, 1.15); c = Math.min(c, 4); } }
    if (rel < -.4 && D < 75) { const P = (x - X0) * Math.sin(a.h) + (z - Z0) * Math.cos(a.h), q = (x - X0) * Math.cos(a.h) - (z - Z0) * Math.sin(a.h); if (P > -5 && Math.abs(q) < 7 + P * .4) a.nap = czas + .5; } // ktoś jedzie z naprzeciwka
    const d = zajety(a, x - Math.sin(b.h) * b.sr, z - Math.cos(b.h) * b.sr, b.h, b.dl, ja + on - .22); // stoi albo jedzie na moim torze
    if (d < 1e8) { const r = Math.cos(b.h - T[Math.min(NT - 1, d / KROKT | 0)].h); if (r > -.7) { const luz = d - a.dl; if (a.czek > 10 && b.czek > 3 && nr < m) c = Math.min(c, 1.1); else if (!(a.wyp && r > .6 && luz > (a.v - b.v) * (a.ox > 1.2 ? .8 : 1.4))) c = Math.min(c, zaKims(a, luz, Math.max(0, b.v * r))); continue; } if (a.wym > czas && nr < m) { a.mij = czas + 1; a.mijS = 2.3; c = Math.min(c, 1.6); } else c = Math.min(c, zaKims(a, d - a.dl, 0)); }
    // tory się przecinają?
    let ia = -1, ib = -1; const R2 = (ja + on + .3 + (rel < -.2 && a.mij > czas ? Math.max(0, a.mijS - a.w * .24) + Math.max(0, b.mijS - b.w * .24) : 0)) ** 2; for (let i = 0; i < NT && ia < 0; i++) for (let j = 0; j < NT; j++) { const u = T[i].x - b.tor[j].x, w = T[i].z - b.tor[j].z; if (u * u + w * w < R2) { ia = i; ib = j; break; } } if (ia < 0) continue;
    const r = Math.cos(T[ia].h - b.tor[ib].h), sa = Math.max(0, ia * KROKT - a.prT), sb = Math.max(0, ib * KROKT - b.prT);
    if (b.wyp && r < -.5 && !a.wyp) { a.poboczem = 1.25; c = Math.min(c, 5); }
    let wsp = 0; if (r < -.2) for (let i = ia + 1; i < Math.min(NT, ia + 4); i++) for (let j = Math.max(0, ib - 5); j <= ib; j++) { const u = T[i].x - b.tor[j].x, w = T[i].z - b.tor[j].z; if (u * u + w * w < R2) { wsp++; break; } } // ta sama droga z naprzeciwka, choćby na łuku
    if (r < -.88 || wsp > 1) { a.mij = czas + 1.6; a.mijS = ja > 1 || on > 1 ? 1.48 : 1.16; b.mij = a.mij; b.mijS = a.mijS; if (a.w < 4.7 && D < 34) c = Math.min(c, D < 16 ? 4 : 6); continue; }
    if (rel > .8 && r > .8 && sa < 6) continue; // jadę przodem, to on uważa
    const wA = sa < a.dl + 1.2, wB = sb < b.dl + 1.2; let u; if (b.ust === a && !wB) u = false; else if (wA !== wB) u = wB; else if (wA) u = nr > m; else if (!!a.sy !== !!b.sy) u = !a.sy; else if (a.k !== b.k) u = a.k > b.k; else { const sk = (q, i) => kat0(q.tor[Math.min(NT - 1, i + 3)].h - q.h), qa = sk(a, ia), qb = sk(b, ib); u = qa > .5 && Math.abs(qb) < .4 ? true : qb > .5 && Math.abs(qa) < .4 ? false : Math.abs(sa / Math.max(a.v, 3) - sb / Math.max(b.v, 3)) < .15 ? nr > m : sa / Math.max(a.v, 3) > sb / Math.max(b.v, 3); }
    if (!u) { if (b.v > .5 && !(b.ust === a && b.v < 3)) c = Math.min(c, Math.sqrt(9 * Math.max(0, sa - a.dl - 2.5)) + (nr < m ? .8 : 0)); continue; } // mam pierwszeństwo, ale uważam
    if (!wB && !wA && (sa + a.dl * 2 + 3) / Math.max(a.v, 4) < sb / Math.max(b.v, 2) - .8) continue; if (b.czek > 1.3 && b.v < .1 && !(a.czek > 1.3 && nr > m && b.czek < 4) || a.wym > czas && !wB) { c = Math.min(c, 3); continue; } a.ust = b; c = Math.min(c, Math.sqrt(4.4 * Math.max(0, sa - a.dl - 3)));
  }
  for (const b of jadace) if (b.t !== 'kuk' && b.a >= 0 && !b.tor && b.m && Math.abs(b.m.position.x - X0) < 60 && Math.abs(b.m.position.z - Z0) < 60) { const d = zajety(a, b.m.position.x, b.m.position.z, b.h, b.dl || 2.2, ja + .75); if (d < 1e8) c = Math.min(c, zaKims(a, d - a.dl, Math.max(0, (b.v || 0) * Math.cos(b.h - a.h)))); }
  // piesi idący skrajem: zwolnij i odsuń się, jeśli jest miejsce
  a.pie = 0; if (!a.s7 && LUDNOSC.gotowe) for (const G of LUDNOSC.L) { if (Math.abs(G.x - X0) > 34 || Math.abs(G.z - Z0) > 34) continue; for (const p of G.l) for (let i = 0; i < 9; i++) { const X = p.x - T[i].x, Z = p.z - T[i].z, s = Math.sin(T[i].h), k = Math.cos(T[i].h); if (Math.abs(X * s + Z * k) > KROKT * .55) continue; const q = X * k - Z * s, br = ja + .75 - Math.abs(q); if (br > 0) { c = Math.min(c, Math.abs(q) < .55 && i < 5 ? Math.max(1.2, (i - 1) * 1.6) : 4.5); a.pie = lim((q > 0 ? -1 : 1) * (br + Math.abs(a.pie0 || 0)), -.7, 1.1); } break; } } a.pie0 = a.pie0 ? a.pie0 * .8 + a.pie * .2 : a.pie;
  a.c2 = c;
}
function ruch(dt) {
  const skok = Math.hypot(g.x - popG.x, g.z - popG.z) > 60; popG.x = g.x; popG.z = g.z; nrR++;
  while (auta.length < FLOTA.length) { const i = auta.length, [t, kol, s7] = FLOTA[i], tr = t === 't', a = { t, tr, s7: !!s7, duzy: !s7 && !OSOBOWE.has(t), m: tr ? MOD.traktor(kol) : MOD.autko(kol || wyb(['#2f5d95', '#e8e6e0', '#4a4d52', '#8f2329', '#2f5a42', '#9aa0a5', '#1f2226', '#6d7f94']), t), a: -1, v: 0, dl: tr && kol ? 3.1 : POJAZDY.DL[t], sr: tr && kol ? 1.35 : 0, h: 0, wa: i === KOPCI, pl: [] }; scena.add(a.m); RUCHOME.push(a.m); auta.push(a); }
  const omin2 = KUKIRIN.omijaj(STOI);
  for (let nr = 0; nr < auta.length; nr++) {
    const a = auta[nr];
    if (a.a < 0 || a.znik || Math.hypot(a.m.position.x - g.x, a.m.position.z - g.z) > (a.kiedy && czas > a.kiedy + 150 ? 320 : 1150) || skok) { a.znik = false; if (a.t === 'man' || a.t === 'iveco') { if (a.a >= 0 || a.kiedy === undefined) a.kiedy = czas + (a.kiedy === undefined ? 150 : 420) + rnd() * 480; if (czas < a.kiedy || auta.some(b => b !== a && b.a >= 0 && (b.t === 'man' || b.t === 'iveco'))) { a.a = -1; a.m.visible = false; continue; } } const n = wPoblizu(a.s7 ? 0 : a.duzy || a.wa || rnd() < .7 ? 1 : 2, skok ? 70 : 130, skok ? 800 : 1100, !skok); a.a = -1; if (n < 0 || auta.some(b => b !== a && b.a >= 0 && b.s7 === a.s7 && Math.hypot(b.m.position.x - wezly[n].x, b.m.position.z - wezly[n].z) < 34)) { a.m.visible = false; continue; } a.m.visible = true; a.a = n; a.b = -1; a.p = 0; a.pl.length = 0; a.sy = (a.t === 'man' || a.t === 'iveco') && rnd() < .4; nastepny(a); if (a.b < 0) { a.a = -1; a.m.visible = false; continue; } naTor(a); }
    planuj(a); if ((nrR + nr) % 4 === 0) patrz(a, nr);
    const mx = a.s7 ? 26 : a.tr ? 6 : a.sy ? 17 : a.wa ? zakrety(a) : (a.t === 'man' || a.t === 'euro' ? 12 : 13.4) * a.ciag * (a.k > 1 ? .66 : 1), P0 = a.m.position, dx = g.x - P0.x, dz = g.z - P0.z, prz = dx * Math.sin(a.h) + dz * Math.cos(a.h), bok = dx * Math.cos(a.h) - dz * Math.sin(a.h); let c = Math.min(mx, a.c2), cx = 0, omin = 0;
    // gracz na moim torze
    if (Math.abs(dx) < 62 && Math.abs(dz) < 62 && Math.abs(g.y - P0.y) < 4) { const wA = AUTA.autem(), rk = SKUTER.ru, hol = wA && MLEKO.za, d = Math.min(zajety(a, g.x, g.z, g.h, wA ? 2.2 : g.pieszo ? .1 : rk ? 2 : .8, wA ? 1.75 : g.pieszo ? 1.45 : rk ? 1.7 : 1.35), hol ? zajety(a, hol.x, hol.z, hol.h, 1.4, 1.75) : 1e9); if (d < 1e8) { const luz = d - a.dl - (Math.abs(g.v) < 1 ? 2.6 : 0), v = g.pieszo ? 0 : Math.max(0, g.v * Math.cos(g.h - a.h)), q = zaKims(a, luz, v); if (q < c) { c = q; if (luz < 5 + a.v * .8 && v < a.v + .5 && czas > (a.tk || 0) && !a.s7) { a.tk = czas + 4 + rnd() * 5; DZW.klakson(a); } } a.zaG = luz < 9 && Math.abs(g.v) < 1.2 ? (a.zaG || 0) + dt : 0; } else if (!a.obG) a.zaG = 0; a.obG = a.zaG > 3 && prz > -5 && prz < 14 && wolnyLewy(a); if (a.obG) { cx = 2.5; const kr = a.dl + (wA ? 2.2 : rk ? 2 : .5); c = Math.min(mx, a.c2 < 1 ? a.c2 : 9, Math.abs(bok) > (wA ? 1.95 : 1.4) || prz < -kr ? 4 : prz > kr + .4 ? 1.7 : Math.abs(bok) > 1.2 ? .7 : 0); } } else { a.zaG = 0; a.obG = false; }
    // wariat i wozy na sygnale wyprzedzają
    if (a.wa || a.sy) { const s = Math.sin(a.h), q = Math.cos(a.h), lewy = wolnyLewy(a); for (const b of auta) { if (b === a || b.a < 0 || b.s7 || b.sy || Math.cos(b.h - a.h) < .6) continue; const X = b.m.position.x - P0.x, Z = b.m.position.z - P0.z, P = X * s + Z * q - b.sr, od = a.dl + b.dl; if (P > -od - 3 && P < od + 6 + a.v * 2 && Math.abs(X * q - Z * s) < 5 && b.v < mx - 1 && (lewy && (a.ox > .8 || P > od + 3 + (a.v - b.v) * .8 || P < 0) || a.ox > .8 && P < od + 5)) { omin = 1; if (!lewy && P > -od * .6) c = Math.min(c, b.v * .5); } } if (a.wa && lewy && prz > -6 && prz < a.v * 1.6 + 8 && Math.abs(bok) < 4.5 && Math.cos(g.h - a.h) > .6 && !g.pieszo) omin = 1; if (omin) cx = 2.7; } a.wyp = omin;
    if (!omin && !a.obG) { if (a.mij > czas) cx = -Math.max(0, a.mijS - a.w * .24); if (a.nap > czas && a.w > 4.6) cx = Math.min(cx, a.duzy || a.tr ? -.12 : -.22); if (a.poboczem) cx = Math.min(cx, -a.poboczem); if (a.pie && !(a.pie > 0 && (a.mij > czas || a.nap > czas))) cx = lim(cx + a.pie, -1.2, 1.1);
      for (const w of omin2) { const px = w.x - P0.x, pz = w.z - P0.z; if (Math.abs(px) > 26 || Math.abs(pz) > 26) continue; const P = px * Math.sin(a.h) + pz * Math.cos(a.h), q = px * Math.cos(a.h) - pz * Math.sin(a.h) + (a.ox || 0); if (P > -4.5 && P < 21 && Math.abs(q) < 1.95) { const o = q > 0 ? q - 2.05 : q + 2.05; cx = lim(o, -2.3, 2.4); if (cx > .5 && (a.mij > czas || a.nap > czas)) { cx = 0; c = Math.min(c, zaKims(a, P - a.dl, 0)); } else c = Math.min(c, 5.5); } } }
    if (a.hamuj > czas) c = 0; a.czek = a.v < .35 && c < .5 && a.kon > 12 ? (a.czek || 0) + dt : 0; if (a.czek > 6 && !(a.zaG > 0)) { a.wym = czas + 5; if (a.czek > 9 && (Math.hypot(dx, dz) > 320 || Math.hypot(dx, dz) > 40 && !widzi(P0))) { a.znik = true; } }
    a.bk = c < a.v - .4; const pv = a.v; a.v = Math.max(0, a.v + lim((c - a.v) * 2.4, a.wa ? -14 : -9, a.wa ? 6 : a.tr ? 1.3 : a.duzy ? 1.5 : 2.3) * dt); if (c < .05 && a.v < .12) a.v = 0; if (a.wa && c > a.v + 1) a.bu = Math.max(a.bu || 0, .5);
    // koniec drogi: zawraca albo znika, gdy nikt nie patrzy
    if (a.kon < 9 && a.v < .6) { if (Math.hypot(dx, dz) > 90 && !widzi(P0)) { a.znik = true; continue; } const p = a.pl.length ? a.pl[a.pl.length - 1] : null, n = p ? p.n : a.b, e = wezly[n].e.find(e => pasuje(a, e)); if (!e || a.s7) { a.znik = true; continue; } a.a = n; a.b = e.n; a.l = Math.max(e.l, .5); a.k = e.k; a.w = e.w; a.p = 0; a.pl.length = 0; planuj(a); tor(a); a.c2 = 2; a.v = .8; }
    // kierownica
    const L = a.dl * .6, sh = Math.sin(a.h), ch = Math.cos(a.h), ds = a.v * dt; let rx = P0.x - sh * L, rz = P0.z - ch * L; a.ox = (a.ox || 0) + lim(cx - (a.ox || 0), -1.6 * dt * Math.min(1, a.v / 3), 1.6 * dt * Math.min(1, a.v / 3)) * (omin ? 1.7 : 1);
    gladko(a, 0, pp0); gladko(a, 1.6, pp1); gladko(a, -1.6, pp2); let tx = pp1[0] - pp2[0], tz = pp1[1] - pp2[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl; const er = (P0.x - pp0[0]) * tz - (P0.z - pp0[1]) * tx - a.ox;
    if (a.v > .02) { const Ld = lim(3 + a.v * .6, 4.4, 22); gladko(a, Ld, pp1); gladko(a, Ld + 1.5, pp2); let ux = pp2[0] - pp1[0], uz = pp2[1] - pp1[1]; const ul = Math.hypot(ux, uz); if (ul > .2) { ux /= ul; uz /= ul; } else { ux = tx; uz = tz; } const bo = a.ox - lim(er, -1.2, 1.2) * .7, X = pp1[0] + uz * bo - rx, Z = pp1[1] - ux * bo - rz, al = kat0(Math.atan2(X, Z) - a.h), km = a.v < 4 ? 1 / 4.2 : 1 / 6.5; const k = Math.abs(al) > 1.5 ? Math.sign(al) * km : lim(2 * Math.sin(al) / Math.max(3, Math.hypot(X, Z)), -km, km); a.kk += lim((k - a.kk) * Math.min(1, dt * 9), -.55 * dt, .55 * dt); } a.h = kat0(a.h + a.kk * ds);
    rx += Math.sin(a.h) * ds; rz += Math.cos(a.h) * ds; const x = rx + Math.sin(a.h) * L, z = rz + Math.cos(a.h) * L; a.p += lim((x - pp0[0]) * tx + (z - pp0[1]) * tz, 0, ds * 2 + .01); a.prT = (a.prT || 0) + ds; if (a.kon < 1e8) a.kon -= ds; POJAZDY.tocz(a.m, ds, a.h); let i = 0; while (a.b >= 0 && a.p > a.l && a.pl.length && i++ < 9) { a.p -= a.l; const p = a.a; a.a = a.b; a.b = p; nastepny(a); } if (a.b < 0 || Math.abs(er) > 9) { a.znik = true; continue; }
    const A = wezly[a.a], B = wezly[a.b], ya = A.y + (B.y - A.y) * Math.min(1, a.p / a.l), s = Math.sin(a.h) * 1.4, q = Math.cos(a.h) * 1.4, pl = Math.min(1, dt * 5); a.prz += (lim(a.v * a.v * a.kk * (a.wa ? .010 : .007), -.09, .09) - a.prz) * pl; a.nur += (lim(-(a.v - pv) / Math.max(dt, .004) * .0055, -.018, .045) - a.nur) * pl;
    a.m.position.set(x, Math.max(ya, naziemia(x, z, ya)), z); { const po = -Math.atan2(naziemia(x + s, z + q, ya + .3) - naziemia(x - s, z - q, ya + .3), 2.8); a.poc = a.poc === undefined || skok ? po : a.poc + (po - a.poc) * Math.min(1, dt * 9); } a.m.rotation.set(a.poc + a.nur, a.h, a.prz, 'YXZ');
    MLEKO.ruchem(a); if (AUTA.autem()) AUTA.ruchem(a, prz, bok); else if (SKUTER.auto(a)) continue; else { const o = Math.abs(prz) < 9 && g.y - a.m.position.y < 1.6 && AUTA.obrys({ x: a.m.position.x, z: a.m.position.z, h: a.h }, g.x, g.z, g.pieszo ? .27 : .42, { z0: -a.dl - a.sr, z1: a.dl - a.sr, pol: a.tr ? .98 : .84 }); if (!o) continue; g.x += o.x * o.d; g.z += o.z * o.d; if (!(prz > 0 && a.v > 1.6 || a.v > 7 || !g.pieszo && g.v > 4)) { if (!g.pieszo) g.v *= .5; continue; } gleba(a.tr ? ['Traktor ma zawsze pierwszeństwo', 'Tak już jest i koniec.'] : a.s7 ? ['Zakopianka 1 : rower 0', 'Tędy się nie jeździ!'] : ['Stłuczka!', 'Kierowca: „Panie, gdzie pan masz światła?!”']); }
  }
}
return ruch;
})();
// stary diesel: dymi zawsze, a przy dodawaniu gazu bucha
let kopT = 0; function kopcenie(dt) { const a = auta[KOPCI]; if (a && a.a >= 0 && a.m.visible) { const d = Math.hypot(a.m.position.x - g.x, a.m.position.z - g.z); a.bu = Math.max(0, (a.bu || 0) - dt); if (a.bu <= 0 && rnd() < dt * .22) a.bu = 1.1; if (d < 260) { kopT += dt * Math.min(75, (a.bu > .3 ? 34 : 15) + a.v * 1.7); const s = Math.sin(a.h), c = Math.cos(a.h), n = kopT | 0; kopT -= n; for (let i = 0, m = Math.min(n, 5); i < m; i++) { const w = 2.42 + a.v * dt * (i + rnd()) / m; /* smuga, nie kropki */ POJAZDY.dym(a.m.position.x - s * w + c * .5, a.m.position.y + .27, a.m.position.z - c * w - s * .5, s * a.v * .22, c * a.v * .22, 1, 1 + a.v * .10); } } } POJAZDY.dymKrok(dt); }
const wezY = s => s.y ?? 1e4;
function zwierzaki(dt) {
  while (stada.length < 8) { const i = stada.length, ty = ['ges', 'krowa', 'pies', 'ges', 'pies', 'ges', 'krowa', 'pies'][i], s = { ty, cz: [], x: 1e6, z: 0, ucieka: 0, zly: 0, spok: 0 }; for (let j = 0; j < (ty === 'ges' ? 5 : ty === 'krowa' ? 2 : 1); j++) { const m = MOD[ty](); scena.add(m); s.cz.push({ m, x: 0, z: 0, h: rnd() * 6, f: rnd() * 6 }); } stada.push(s); }
  const aut = AUTA.autem(); for (const s of stada) {
    let D = Math.hypot(s.x - g.x, s.z - g.z);
    if (D > 380) { const n = wPoblizu(1 + (rnd() * 3 | 0), 90, 330); if (n < 0) continue; s.x = wezly[n].x; s.z = wezly[n].z; s.y = wezly[n].y + 2; s.ucieka = s.zly = s.spok = 0; for (const c of s.cz) { c.x = s.x + (rnd() - .5) * 5; c.z = s.z + (rnd() - .5) * 5; } D = Math.hypot(s.x - g.x, s.z - g.z); }
    s.ucieka -= dt; s.spok -= dt; s.zly -= dt;
    if (s.ty !== 'krowa' && s.ucieka < 0 && s.spok < 0 && s.zly < 0 && D < (s.ty === 'pies' ? 24 : 13)) { s.zly = s.ty === 'pies' ? 7 : 6; s.spok = 16; SFX[s.ty](); s.gl = czas + 1; krzyk(s.ty === 'pies' ? 'Burek cię zauważył!' : 'GĘSI!', s.ty === 'pies' ? aut ? 'Burek goni auta. Zawsze.' : 'Pedałuj!' : aut ? 'Klakson je płoszy (E)' : 'Dzwonek je płoszy (E)'); }
    if (s.zly > 0 && czas > s.gl) { s.gl = czas + 1.1; SFX[s.ty](); }
    let sx = 0, sz = 0;
    for (const c of s.cz) {
      const dx = g.x - c.x, dz = g.z - c.z, d = Math.hypot(dx, dz) || 1; let sp = 0, h = c.h;
      if (s.ucieka > 0) { h = Math.atan2(-dx, -dz) + Math.sin(c.f) * .5; sp = s.ty === 'krowa' ? 2.5 : 7; } else if (s.zly > 0) { h = Math.atan2(dx, dz); sp = d < (aut ? 3 : .8) ? 0 : s.ty === 'pies' ? 10.5 : 6.5; } else { c.f += dt * .4; if (s.ty !== 'krowa' && Math.sin(c.f * 2) > .3) { sp = .6; h = Math.hypot(c.x - s.x, c.z - s.z) > 5 ? Math.atan2(s.x - c.x, s.z - c.z) : c.f * 3; } }
      c.h += Math.atan2(Math.sin(h - c.h), Math.cos(h - c.h)) * Math.min(1, dt * 6); c.x += Math.sin(c.h) * sp * dt; c.z += Math.cos(c.h) * sp * dt; c.f += dt * sp;
      c.m.position.set(c.x, naziemia(c.x, c.z, wezY(s)) + (sp > 1 ? Math.abs(Math.sin(czas * 14 + c.f)) * .14 : 0), c.z); c.m.rotation.set(0, c.h, sp > 1 && s.ty === 'ges' ? Math.sin(czas * 16 + c.f) * .16 : 0); sx += c.x; sz += c.z;
      if (aut) { const o = AUTA.obrys(g, c.x, c.z, s.ty === 'krowa' ? .55 : .3); if (o && Math.abs(g.y - c.m.position.y) < 1.4) { if (s.ty === 'krowa') { const v = AUTA.przepchnij({ x: -o.x, z: -o.z, d: o.d }); if (v > 2) { SFX.krowa(); AUTA.stuk(Math.min(v, 5.9), ['Krowa. Klasyka.', 'Zderzak pękł, krowa nawet nie drgnęła.']); } } else { c.x += o.x * o.d; c.z += o.z * o.d; if (s.ucieka < 1) { s.ucieka = 5; s.zly = 0; s.spok = 14; SFX[s.ty](); } } } } else if (g.gleba <= 0 && d < (s.ty === 'krowa' ? 1.3 : .95) && g.y - c.m.position.y < 1) { if (s.ty === 'krowa') { if (g.v > 3) { SFX.krowa(); gleba(['Krowa. Klasyka.', 'Nawet nie drgnęła.']); } else g.v *= .8; if (s.ucieka < 0) s.ucieka = 5; } else if (czas > (s.dz || 0) && s.zly > 0) { s.dz = czas + 1.2; g.v *= .55; const k = Math.min(st.zl, 2); st.zl -= k; krzyk(s.ty === 'ges' ? 'Dziabnęła cię gęś!' : 'Burek dorwał nogawkę!', k ? '−2 zł na plaster' : 'Boli głównie duma.'); SFX[s.ty](); } }
    }
    if (s.ucieka > 0 || s.zly > 0) { s.x = sx / s.cz.length; s.z = sz / s.cz.length; }
  }
}
let dzwT = 0;
function dzwonek() { if (czas < dzwT) return; dzwT = czas + .5; AUTA.autem() ? DZW.klakson(null, AUTA.A.D.tun?.klak) : SKUTER.A ? DZW.pip() : DZW.dzwonek() || SFX.dzwon(); MENELE.dzwonek(); for (const s of stada) if (s.ty !== 'pies' && Math.hypot(s.x - g.x, s.z - g.z) < 22 + st.up[1] * 12) { if (s.ty === 'krowa') SFX.krowa(); s.ucieka = 5; s.zly = 0; s.spok = 14; } }
const GL = [['GLEBA!', 'Składak cały, duma mniej.'], ['No i leżysz', 'Sąsiadka już dzwoni do drugiej sąsiadki.'], ['Bęc!', 'Asfalt bez zmian.'], ['Auć', 'Nikt nie widział. Wszyscy widzieli.']];
function gleba(t) { if (g.gleba > 0 || g.ochr > czas) return; if (AUTA.autem()) return AUTA.dzwon(t); if (SKUTER.A) SKUTER.spada(1.3); g.gleba = 2; g.lotG = Math.min(g.v, 12); g.v = 0; g.salto = 0; SFX.gleba(); if (zl?.etap && zl.kr) { zl.stan = Math.max(0, zl.stan - 34); t = [t[0], 'Ładunek (' + zl.w + '): zostało ' + zl.stan + '%']; } krzyk(...t); }
// ---------- rower i auta stojące w świecie ----------
const POST = {}, STOI = [], SKUT = id => id === 'skuter' || id === 'skuter2', DWAK = id => id === 'rower' || SKUT(id); /* skuter: ze składu, skuter2: własny, kupiony w komisie */ // POST: id → { x, y, z, h, op } (op: przechył roweru opartego o coś); STOI: auta zostawione w pobliżu dróg
const odswiezStoi = () => { STOI.length = 0; for (const id in POST) if (id !== 'rower') STOI.push(POST[id]); const r = SKUTER.lezy(); if (r) STOI.push(r); const p = MLEKO.lezy(); if (p) STOI.push(p); };
function postaw(id, q) { // stawia pojazd w świecie
  POST[id] = { x: q.x, y: q.y ?? naziemia(q.x, q.z, 1e4), z: q.z, h: q.h, ...(q.op ? { op: q.op } : {}) }; const p = POST[id];
  if (id === 'rower') { const s = Math.sin(p.h), c = Math.cos(p.h), po = -Math.atan2(naziemia(p.x + s * .55, p.z + c * .55, p.y + 1) - naziemia(p.x - s * .55, p.z - c * .55, p.y + 1), 1.1); scena.add(rower); rower.position.set(p.x, p.y, p.z); rower.rotation.set(po, p.h, p.op || -.12, 'YXZ'); ROWER.nozka(!p.op); ROWER.skret(p.op ? 0 : .42); } else if (SKUT(id)) SKUTER.stoi(p, id); else AUTA.zaparkuj(id, p); odswiezStoi();
}
function zabierz(id) { const p = POST[id]; delete POST[id]; odswiezStoi(); return p; } // pojazd przestaje stać, bo ktoś nim rusza
function zsiadz() {
  if (g.pieszo || g.gleba > 0 || !g.ziemia) return; const au = !!AUTA.A; if (Math.abs(g.v) > 4) return krzyk('Najpierw zwolnij!', au ? 'Z jadącego auta wysiadają tylko w filmach.' : SKUTER.A ? 'Skuter ma hamulce. Klawisz S albo spacja.' : 'Z pędzącego roweru się nie schodzi. Z pędzącego się spada.'); const od = au ? 1.35 : .6, id = au ? AUTA.A.id : SKUTER.A ? SKUTER.id : 'rower', q = { x: g.x, y: g.y, z: g.z, h: g.h };
  g.pieszo = true; if (au) { AUTA.odepnij(); DZW.drzwi(); } else if (SKUTER.A) SKUTER.odepnij(); postaw(id, q); g.v = g.vx = g.vz = g.st = 0; g.cH = g.h; g.h -= mysz.x; mysz.x = 0;
  { const s = Math.sin(q.h), c = Math.cos(q.h), dl = au ? 2.8 : 1.3, L = [[od, 0], [-od, 0], [od, -.9], [-od, -.9], [0, -dl], [0, dl], [od + .5, .6], [-od - .5, .6]].map(([b, w]) => [q.x + c * b + s * w, q.z - s * b + c * w]), m = L.find(p => wolnoStac(...p)) || L[0]; g.x = m[0]; g.z = m[1]; } opisy(); // swoje drzwi, a gdy zastawione, to drugie, tył albo przód
}
function najPojazd() { let n = null, d = 1e9; for (const id in POST) { const q = POST[id], e = DWAK(id) ? Math.hypot(q.x - g.x, q.z - g.z) - 1.9 : AUTA.odObrysu(id, q, g.x, g.z) - 1.3; if (e < d && Math.abs(q.y - g.y) < 2) { d = e; n = id; } } return d < 0 ? n : null; }
function wsiadz(id = najPojazd()) {
  if (!g.pieszo || !id || !POST[id] || g.gleba > 0) return; const sk = SKUT(id), au = id !== 'rower' && !sk; if (id === 'skuter' && !SKUTER.wolno()) return SKUTER.zamkniety(); if (au && !FABULA.kluczyki(id)) return FABULA.zamkniete(id); const q = zabierz(id);
  if (au) DZW.drzwi(); dosiadz(id); if (sk) SKUTER.odpal(); FABULA.wsiadl(id);
  g.x = q.x; g.z = q.z; g.h = q.h; g.y = naziemia(g.x, g.z, q.y + 1); g.v = g.vP = g.om = g.vx = g.vz = g.st = 0; g.ziemia = true; mysz.x = mysz.y = 0; kamH = g.h; opisy();
}
function dosiadz(id) { g.pieszo = false; st.poj = id; if (SKUT(id)) return SKUTER.wsiadz(id); if (id !== 'rower') return AUTA.wsiadz(id); gracz.add(rower); rower.position.set(0, 0, 0); rower.rotation.set(0, 0, 0); ROWER.nozka(false); ROWER.skret(0); }
function opisy() { document.body.classList.toggle('pieszo', g.pieszo); document.body.classList.toggle('autem', AUTA.autem()); document.body.classList.toggle('skuterem', !g.pieszo && SKUTER.A); }
function staw(x, z, h, y = naziemia(x, z, 1e4)) { g.x = x; g.z = z; g.h = h; g.y = y; g.v = g.vP = g.vx = g.vz = g.om = g.vy = g.salto = g.gleba = 0; g.ziemia = true; g.ochr = czas + 2; if (AUTA.A && !AUTA.wolne(g.x, g.z, g.h)) { const m = AUTA.miejsce(g.x, g.z, g.h); if (m) Object.assign(g, m); } }
function podSklep() { staw(146.5, 76, Math.atan2(-12, -3.6)); }
function poSkoku(a, b) { g.ty = g.y; kamH = g.h; trasaT = 0; kam.position.set(g.x - Math.sin(g.h) * 9, g.y + 4, g.z - Math.cos(g.h) * 9); if (pauza) zamknij(); rysuj(0, true); zapisz(); krzyk(a, b); }
const tez = () => g.pieszo ? 'Pojazd został tam, gdzie stał.' : (AUTA.A ? 'Auto' : SKUTER.A ? 'Skuter' : 'Rower') + ' też w całości.';
function doCentrum() { podSklep(); poSkoku('Centrum Łętowni', 'Teleport pod sklep. ' + tez()); }
function najDroga(x, z) { let b = null, d = 1e18; for (const D of drogi) if (D.k) for (let i = 1; i < D.p.length; i++) { const p = D.p[i - 1], q = D.p[i], u = q[0] - p[0], v = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * u + (z - p[1]) * v) / (u * u + v * v || 1))), X = p[0] + u * t, Z = p[1] + v * t, e = (X - x) ** 2 + (Z - z) ** 2; if (e < d && !wDomu(X, Z, .8)) { d = e; b = { x: X, z: Z, y: p[2] + (q[2] - p[2]) * t, h: Math.atan2(u, v) }; } } return b; }
function nazwaTu(x, z) { let b, d = 1e9; for (const p of M.places) { const q = Math.hypot(p[1] - x, p[2] - z); if (q < d) { d = q; b = p[0]; } } return b; }
let wybor = null;
function wybierz(w) { wybor = w; $('bTel').disabled = $('bPro').disabled = !w; $('mapaT').textContent = w ? 'Wybrane: ' + w.n + (GRACZ ? '. Strzałki na drodze pokażą, jak dojechać.' : '. Teleport czy dojazd po strzałkach?') : 'Kółko przybliża, przeciąganie przesuwa. ' + (GRACZ ? 'Kliknij miejsce, a strzałki na drodze Cię tam zaprowadzą.' : 'Kliknij miejsce, a potem wybierz teleport albo strzałki na drodze.'); if (!$('mapa').hidden) duza(); }
function naDroge() { const n = wezly[najblizszy(g.x, g.z)], e = wezly[n.e[0].n]; g.x = n.x; g.z = n.z; g.h = Math.atan2(e.x - n.x, e.z - n.z); g.y = n.y; g.v = g.vP = g.vx = g.vz = g.om = g.vy = g.salto = 0; if (AUTA.A && !AUTA.wolne(g.x, g.z, g.h)) { const m = AUTA.miejsce(g.x, g.z, g.h); if (m) Object.assign(g, m); } g.ziemia = true; g.ochr = czas + 2; }

// ---------- jazda ----------
const kl = {}, MAPK = { ArrowUp: 'gaz', KeyW: 'gaz', ArrowDown: 'stop', KeyS: 'stop', ArrowLeft: 'lewo', KeyA: 'lewo', ArrowRight: 'prawo', KeyD: 'prawo', Space: 'skok', ShiftLeft: 'turbo', ShiftRight: 'turbo', KeyE: 'dzwon' };
function jazda(dt) {
  if (g.gleba > 0) { g.gleba -= dt; g.lotG *= 1 - dt * 2; g.x += Math.sin(g.h) * g.lotG * dt; g.z += Math.cos(g.h) * g.lotG * dt; g.y = naziemia(g.x, g.z); if (g.gleba <= 0) { g.ochr = czas + 1.5; if (uwiezla(.5) || droga(g.x, g.z).d > 12) naDroge(); } return; }
  const D = droga(g.x, g.z, g.y), przy = D.d < .3 ? (D.k === 5 ? .8 : [1, 1, 1, .94, .86][D.m]) : PARKING.na(g.x, g.z) ? 1 : lasTu(g.x, g.z) ? .4 : .58, sk = (kl.lewo ? 1 : 0) - (kl.prawo ? 1 : 0); g.st += lim(sk - g.st, -dt * 5, dt * 5);
  const sx = Math.sin(g.h), sz = Math.cos(g.h), tur = kl.turbo && g.turbo > 0 && kl.gaz;
  if (g.ziemia) {
    const spad = (grunt(g.x + sx * 2, g.z + sz * 2, g.y) - grunt(g.x - sx * 2, g.z - sz * 2, g.y)) / 4; let a = -5 * lim(spad, -.5, .5) - .3 * Math.sign(g.v) - .012 * g.v * Math.abs(g.v);
    if (kl.gaz) a += Math.min(5, (24 + st.up[0] * 6) * (tur ? 2 : 1) / Math.max(g.v, 2.5)) * przy; if (kl.stop) a -= g.v > .3 ? 11 : 2; if (przy < .7) a -= g.v * (1 - przy) * .35;
    g.v = lim(g.v + a * dt, -2, 32); if (!kl.gaz && !kl.stop && Math.abs(g.v) < .25) g.v = 0;
    g.h += g.st * 2.5 / (1 + Math.abs(g.v) * .1) * lim(g.v / 2.5, -1, 1) * dt;
    if (kl.skok && !g.skokP) { g.vy = 4.6 + st.up[2] * 1.1 + Math.max(0, g.vyZ || 0); g.ziemia = false; g.y += .06; g.lot = 0; SFX.skok(); }
  } else { g.lot += dt; g.h += g.st * .7 * dt; if (kl.stop) g.salto += 7.2 * dt; }
  g.skokP = kl.skok; g.turbo = lim(g.turbo + (tur ? -.2 : .035) * dt, 0, 1); if (kl.gaz) g.ped += dt * Math.max(3, g.v * .9);
  let nx = g.x + Math.sin(g.h) * g.v * dt, nz = g.z + Math.cos(g.h) * g.v * dt;
  if (nx < GR.x0 || nx > GR.x1 || nz < GR.z0 || nz > GR.z1) { nx = lim(nx, GR.x0, GR.x1); nz = lim(nz, GR.z0, GR.z1); g.v *= .8; if (krzykT < 1) krzyk('Dalej to już nie Łętownia', 'Po co tam jechać?'); }
  { const [ax, az, dom, au] = zeScianyDl(nx, nz, .24, .5); nx = ax; nz = az; if (dom) { if (g.v > 6) gleba(['Dzień dobry, sąsiedzie!', 'Drzwi były trochę dalej.']); else g.v *= .5; } if (au) { if (g.v > 5) gleba(['Zaparkowane auto', 'Stało. To ty jechałeś.']); else g.v *= .5; } }
  drzewaBlisko(nx, nz, 1.2, t => { if (t.t === 2) { if (Math.hypot(nx - t.x, nz - t.z) < .7) g.v *= .93; return; } const dx = nx - t.x, dz = nz - t.z, d = Math.hypot(dx, dz), r = .35 + t.h * .012; if (d < r && g.y - teren(nx, nz) < 5) { nx = t.x + dx / (d || 1) * (r + .03); nz = t.z + dz / (d || 1) * (r + .03); if (g.v > 5) gleba(['Drzewo stało tu pierwsze', 'Od jakichś 80 lat.']); else g.v *= .5; } });
  if (D.most) { const p = barierka(nx, nz, g.y, .3); if (p) { nx += p.x * p.d; nz += p.z * p.d; g.v *= 1 - dt * 2; } }
  g.x = nx; g.z = nz; const gy = naziemia(nx, nz);
  if (g.ziemia) { if (g.y - gy > .3 && g.v > 3) { g.ziemia = false; g.lot = 0; g.vy = Math.max(0, g.vyZ || 0); } else { g.vyZ = lim((gy - g.y) / dt, -9, 6.5); g.y = gy; } }
  if (!g.ziemia) {
    g.vy -= 9.8 * dt; g.y += g.vy * dt;
    if (g.y <= gy) { g.y = gy; g.ziemia = true; g.vyZ = 0; const ob = Math.round(g.salto / 6.283), r = Math.abs(g.salto - ob * 6.283); trzask(.12, .25);
      if (r > 1.15) gleba(['Salto na trzy czwarte', 'Prawie. Ale prawie robi różnicę.']); else if (ob > 0) { g.turbo = 1; krzyk(ob > 1 ? 'PODWÓJNE SALTO!' : 'SALTO!', 'Wieś klaszcze'); } else if (g.lot > 1.05) krzyk('Lot: ' + g.lot.toFixed(1).replace('.', ',') + ' s', 'Rama wytrzymała. Kręgosłup też.'); g.salto = 0; }
  }
  const kmh = g.v * 3.6; if (kmh > st.rek) st.rek = Math.round(kmh);
  if (D.k === 0 && D.d < 0 && Math.abs(g.y - D.y) < 1.5 && czas > g.poAutostr) { g.poAutostr = czas + 25; const k = Math.min(st.zl, 25); st.zl -= k; krzyk('Rowerem po ekspresówce?!', k ? 'Mandat: −' + k + ' zł' : 'Mandat, ale nie masz ani grosza.'); }
  for (const r of radary) if (czas > r.t && kmh > 45 && Math.hypot(r.x - g.x, r.z - g.z) < 13) { r.t = czas + 40; $('blysk').style.transition = 'none'; $('blysk').style.opacity = .9; setTimeout(() => { $('blysk').style.transition = ''; $('blysk').style.opacity = 0; }, 60); krzyk('Fotoradar: ' + Math.round(kmh) + ' km/h!', 'Rower nie ma tablic. Zdjęcie wisi u sołtysa.'); }
}
// ---------- na piechotę ----------
// budynki bywają sklejone z kilku brył, więc po wypchnięciu z jednej trzeba sprawdzić następną
function zeSciany(nx, nz, zap, luz, groby = 1) {
  for (let i = 0; i < 4; i++) { const D = zawada(nx, nz, zap, undefined, 1, groby); if (!D || g.y >= D.b.top - luz) return [nx, nz]; const { u, v: q, pu, pv, b: B } = D, U = pu < pv ? Math.sign(u) * (B.w / 2 + zap + .01) : u, P = pu < pv ? q : Math.sign(q) * (B.d / 2 + zap + .01); nx = B.x + U * B.c - P * B.s; nz = B.z + U * B.s + P * B.c; }
  return zawada(g.x, g.z, .1, undefined, 1, groby) ? [nx, nz] : [g.x, g.z];
}
// rower i skuter są długie: przód, środek i tył sprawdzane osobno, razem z zaparkowanymi autami
function zeScianyDl(nx, nz, r, luz) {
  const s = Math.sin(g.h), c = Math.cos(g.h); let b = false, a = false;
  for (const o of [.62, 0, -.55]) { const X = nx + s * o, Z = nz + c * o, [x, z] = zeSciany(X, Z, r, luz); if (x !== X || z !== Z) { b = true; if (zawada(X, Z, r)) { nx += x - X; nz += z - Z; } } const [p, q] = AUTA.omin(nx + s * o, nz + c * o, r); if (p !== nx + s * o || q !== nz + c * o) { a = true; nx = p - s * o; nz = q - c * o; } }
  return [nx, nz, b, a];
}
// czy da się tu stanąć: ani ściana, ani drzewo, ani inne auto
function wolnoStac(x, z) { if (zawada(x, z, .27)) return false; const [a, b] = AUTA.omin(x, z, .26); if (a !== x || b !== z) return false; let ok = true; drzewaBlisko(x, z, 1, t => { if (t.t !== 2 && Math.hypot(x - t.x, z - t.z) < .27 + t.h * .012) ok = false; }); return ok; }
function chod(dt) {
  if (g.gleba > 0) { g.gleba -= dt; g.v = 0; if (g.gleba <= 0) { g.ochr = czas + 1.5; if (uwiezla(.3)) naDroge(); } return; }
  const ob = (kl.lewo && !kl.sA ? 1 : 0) - (kl.prawo && !kl.sD ? 1 : 0), f = (kl.gaz ? 1 : 0) - (kl.stop ? 1 : 0), b = (kl.sA ? 1 : 0) - (kl.sD ? 1 : 0), bieg = kl.turbo && f >= 0 && (f || b) && !KOSZENIE.kosi && !BUDOWA.wolno; g.h += ob * 2.5 * dt;
  const w = f || b ? (bieg ? 5.4 : f < 0 ? 1.25 : 1.75) * (KOSZENIE.kosi ? .52 : BUDOWA.wolno ? .7 : 1) : 0, l = Math.hypot(f, b) || 1, s = Math.sin(g.h), c = Math.cos(g.h), tx = (s * f + c * b) / l * w, tz = (c * f - s * b) / l * w, r = Math.min(1, dt * (g.ziemia ? 9 : 1.5)); g.vx += (tx - g.vx) * r; g.vz += (tz - g.vz) * r;
  const sp = Math.hypot(g.vx, g.vz), sn = sp > .1 ? (grunt(g.x + g.vx / sp, g.z + g.vz / sp, g.y) - grunt(g.x - g.vx / sp, g.z - g.vz / sp, g.y)) / 2 : 0, zw = 1 - lim(sn, -.1, .7) * .8; g.v = sp * zw;
  if (kl.skok && !g.skokP && g.ziemia) { g.vy = 3.7; g.ziemia = false; g.y += .04; SFX.skok(); } g.skokP = kl.skok;
  let nx = lim(g.x + g.vx * zw * dt, GR.x0, GR.x1), nz = lim(g.z + g.vz * zw * dt, GR.z0, GR.z1); let plyta; [nx, nz, plyta] = CMENTARZ.pieszo(g, nx, nz); [nx, nz] = AUTA.omin(nx, nz, .28); [nx, nz] = zeSciany(nx, nz, .28, .45, 0);
  drzewaBlisko(nx, nz, 1, t => { if (t.t === 2) return; const dx = nx - t.x, dz = nz - t.z, d = Math.hypot(dx, dz), R0 = .28 + t.h * .012; if (d < R0) { nx = t.x + dx / (d || 1) * R0; nz = t.z + dz / (d || 1) * R0; } }); { const p = barierka(nx, nz, g.y, .25); if (p) { nx += p.x * p.d; nz += p.z * p.d; } }
  g.x = nx; g.z = nz; const gy = Math.max(naziemia(nx, nz), plyta); if (g.ziemia) { if (g.y - gy > .5) { g.ziemia = false; g.vy = 0; } else g.y += (gy - g.y) * Math.min(1, dt * 18); } if (!g.ziemia) { g.vy -= 9.8 * dt; g.y += g.vy * dt; if (g.y <= gy) { const m = g.vy; g.y = gy; g.ziemia = true; g.vy = 0; trzask(.08, .15); if (m < -9) gleba(['Telemark nie wyszedł', 'Kolana pozdrawiają.']); } }
  const dl = 1.36 + 1.35 * lim((g.v - 1.8) / 3.4, 0, 1), k0 = Math.floor(g.kr * 2); g.cz = g.v / dl; g.kr += g.cz * dt; if (g.ziemia && g.v > .5 && Math.floor(g.kr * 2) !== k0) DZW.stopa(g.v);
  g.turbo = lim(g.turbo + .035 * dt, 0, 1);
}
function pozaGracza(dt) {
  const R0 = LUDZIE.RUCH; if (g.gleba > 0) { if (g.pieszo) R0.lezy(czl, czas, { wstaje: g.gleba < .8 ? 1 : 0 }); else R0.leci(czl, czas); czl.klatka(dt, 12); return; }
  if (!g.pieszo) { SKUTER.A ? SKUTER.poza(czl) : R0.rower(czl, g.ped, { skret: g.st }); ZEGAREK.poza(); TELEFON.poza(); GESTY.poza(); czl.klatka(dt, 26); TELEFON.wRece(); return; }
  if (!g.ziemia) R0.skok(czl, g.vy); else if (g.v > .15) R0.idz(czl, g.kr, g.v, { cz: g.cz, kier: Math.atan2(Math.sin(Math.atan2(g.vx, g.vz) - g.cH), Math.cos(Math.atan2(g.vx, g.vz) - g.cH)) }); else R0.stoj(czl, czas); TARTAK.CIUP.poza(); MARKET.poza(); PSY.poza(); KOSZENIE.poza(); BUDOWA.poza(); ZEGAREK.poza(); TELEFON.poza(); GESTY.poza(); czl.klatka(dt, TARTAK.CIUP.sw ? 60 : KOSZENIE.trzyma ? 95 : TARTAK.CIUP.akt || GESTY.e || MARKET.k || TELEFON.e ? 26 : g.v > .15 && g.ziemia ? 22 : ZEGAREK.e || GESTY.S.w ? 18 : 9); TARTAK.CIUP.wRece(); MARKET.wRece(); KOSZENIE.wRece(); TELEFON.wRece();
}
function ustawPieszo(dt) {
  const cel = g.h; g.cH += Math.atan2(Math.sin(cel - g.cH), Math.cos(cel - g.cH)) * Math.min(1, dt * 20); gracz.position.set(g.x, g.y, g.z); gracz.rotation.set(0, g.cH, 0, 'YXZ'); g.pochyl = 0; ludz.position.set(0, 0, 0); ludz.rotation.set(0, 0, 0); pozaGracza(dt);
  const s = Math.sin(g.h), c = Math.cos(g.h); g.ty += (g.y - g.ty) * Math.min(1, dt * 18); glowaWidac(g.gleba > 0);
  { const e = czl.oczy, l = g.gleba > 0 ? 1 : 0; const kz = l ? -.5 : .12 + PSY.przod(); kam.position.set(g.x + s * kz, g.ty + (l ? .9 : e.y + .015), g.z + c * kz); kam.rotation.set(l ? -.5 : mysz.y, g.h - mysz.x + Math.PI, l * .25 + Math.sin(g.kr * Math.PI * 2) * .004, 'YXZ'); }
  FABULA.kamera(dt); BUDOWA.po(); const f = ZEGAREK.blizej(68); if (Math.abs(f - kam.fov) > .05) { kam.fov += (f - kam.fov) * Math.min(1, dt * 5); kam.updateProjectionMatrix(); } swiatlo(g.x, g.y, g.z);
}
// z własnych oczu głowy nie widać, więc nie jest rysowana; cień rzuca za nią prosta bryła
let cienGl = null; function glowaWidac(t) { if (!cienGl) { cienGl = new THREE.Mesh(new THREE.SphereGeometry(.105, 12, 9).scale(.86, 1.22, 1), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); cienGl.castShadow = true; czl.obj.add(cienGl); } czl.glowa.visible = t; cienGl.visible = !t; if (!t) { cienGl.position.copy(czl.oczy); cienGl.position.y += .012; cienGl.position.z -= .085; } }
const kp = new V3(), kc = new V3(); let kamH = 0;
function ustaw(dt) {
  if (g.pieszo) return ustawPieszo(dt); if (AUTA.A) return AUTA.ustaw(dt); if (SKUTER.A) return SKUTER.ustaw(dt);
  gracz.position.set(g.x, g.y, g.z); const sx = Math.sin(g.h), sz = Math.cos(g.h), poch = g.ziemia ? -Math.atan2(naziemia(g.x + sx * .6, g.z + sz * .6) - naziemia(g.x - sx * .6, g.z - sz * .6), 1.2) : lim(-g.vy * .05, -.4, .4); g.pochyl += (poch - g.pochyl) * Math.min(1, dt * 10); gracz.rotation.set(g.pochyl - g.salto, g.h, -g.st * Math.min(g.v * .016, .22), 'YXZ');
  if (g.salto) { const c = .8; gracz.position.y += c - Math.cos(g.salto) * c; }
  for (const k of kola) k.rotation.x += g.v * dt / .34; ustawPedaly(g.ped); ROWER.skret(g.st * .07); pozaGracza(dt);
  if (g.gleba > 0) { const t = 2 - g.gleba, q = Math.min(t * 3, 1); rower.rotation.z = q * 1.45; ludz.position.set(-q * .8, Math.max(0, Math.sin(Math.min(t * 2.6, Math.PI)) * 1.7) + q * .15, q * 1.9); ludz.rotation.set(Math.min(t * 6, 7.85), 0, 0); } else { rower.rotation.z = 0; ludz.position.set(0, 0, 0); ludz.rotation.set(0, 0, 0); }
  glowaWidac(g.gleba > 0); g.ty += (g.y - g.ty) * Math.min(1, dt * 22);
  doOsi(dt);
  { const l = g.gleba > 0 ? Math.min(1, (2 - g.gleba) * 3) : 0, s = Math.sin(g.h), c = Math.cos(g.h), a = g.h - mysz.x; const e = czl.oczy, ez = l ? -.28 : e.z - .04; kam.position.set(g.x + s * ez, g.ty + (l ? 1.6 : e.y + .03) - l * 1.15 + (g.ziemia ? Math.sin(g.ped * 2) * .008 : 0), g.z + c * ez); kam.rotation.set(mysz.y - .36 + g.pochyl * -.55 - (g.salto ? -g.salto : 0), a + Math.PI, -g.st * Math.min(g.v * .012, .16) + l * .9, 'YXZ'); }
  const f = ZEGAREK.blizej(71 + Math.min(g.v, 25) * .5); if (Math.abs(f - kam.fov) > .05) { kam.fov += (f - kam.fov) * Math.min(1, dt * 4); kam.updateProjectionMatrix(); }
  swiatlo(g.x, g.y, g.z);
}
const mysz = { x: 0, y: 0, t: -9 };
function swiatlo(x, y, z) { const q = 96 / slonce.shadow.mapSize.x * 4; if (!(wPedzie() && Math.abs(g.v) > 6)) { x = Math.round(x / q) * q; z = Math.round(z / q) * q; y = Math.round(y / 2) * 2; } slonce.target.position.set(x, y, z); slonce.position.set(x + SLON.x * 130, y + SLON.y * 130, z + SLON.z * 130);
  if (Math.hypot(x - CD.x, z - CD.z) > 32) { const k = 460 / 2048 * 16, X = Math.round(x / k) * k, Z = Math.round(z / k) * k; CD.x = x; CD.z = z; CD.nowy = true; slonceD.target.position.set(X, y, Z); slonceD.position.set(X + SLON.x * 420, y + SLON.y * 420, Z + SLON.z * 420); slonceD.target.updateMatrixWorld(); slonceD.updateMatrixWorld(); } }

// ---------- HUD i mapa ----------
let mapaC, trasaT = 0, hudT = 0, gdzieT = 0; const mg = $('mini').getContext('2d'), mX = x => (x - X0) / MS, mZ = z => (z - Z0) / MS;
function sciezka() { // od gracza do celu: rzut na najbliższy odcinek, potem jego lepszy koniec
  if (!trasa) return []; let n = -1, best = 1e9; const p = [{ x: g.x, z: g.z }];
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const s of siatka.get(klucz(g.x + a * SK, g.z + b * SK)) || []) {
    if (!s.k) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, u = lim(((g.x - s.ax) * dx + (g.z - s.az) * dz) / (dx * dx + dz * dz || 1), 0, 1), x = s.ax + dx * u, z = s.az + dz * u, d = Math.hypot(g.x - x, g.z - z);
    for (const [qx, qz] of [[s.ax, s.az], [s.bx, s.bz]]) { const w = wKlucz.get(qx + ',' + qz), l = Math.hypot(qx - x, qz - z), c = d * 3 + l / 9 + trasa.t[w]; if (trasa.t[w] < 1e8 && c < best) { best = c; n = w; p[1] = { x, z }; } }
  }
  if (n < 0) n = najblizszy(g.x, g.z); else if (Math.hypot(p[1].x - g.x, p[1].z - g.z) < 3) p.length = 1;
  trasa.zost = trasa.m[n] + Math.hypot(wezly[n].x - g.x, wezly[n].z - g.z); while (n >= 0) { p.push(wezly[n]); n = trasa.nast[n]; } return p;
}
function kreska(c, p) { c.strokeStyle = '#d4202a'; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(mX(q.x), mZ(q.z)) : c.moveTo(mX(q.x), mZ(q.z))); c.stroke(); }
function ja(c, s) { c.save(); c.translate(mX(g.x), mZ(g.z)); c.rotate(Math.PI - g.h); c.fillStyle = '#0a4fa3'; c.strokeStyle = '#fff'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(0, -9 * s); c.lineTo(6 * s, 7 * s); c.lineTo(0, 3 * s); c.lineTo(-6 * s, 7 * s); c.closePath(); c.stroke(); c.fill(); c.restore(); }
// znaczki na mapie: dom, sklep, rower, auto
function ikona(c, t, s) {
  c.save(); c.scale(s, s); c.lineJoin = 'round'; c.fillStyle = { dom: '#d4202a', sklep: '#ffd21f', tartak: '#c98a4a', rower: '#fff', auto: '#fff', skuter: '#fff', sklad: '#26408f', straz: '#c2201c', rura: '#e87a35', komis: '#ffcf1a', mech: '#ff7a18', trawa: '#4f9d34', mleko: '#2f86c9', jajka: '#f0b93a', budowa: '#ffd21f' }[t]; c.strokeStyle = '#16211b'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 15, 0, 7); c.fill(); c.stroke(); c.fillStyle = c.strokeStyle = t === 'dom' || t === 'straz' ? '#fff' : t === 'sklad' ? '#ffd51c' : '#16211b';
  if (t === 'dom') { c.beginPath(); c.moveTo(0, -9); c.lineTo(9, -1); c.lineTo(6, -1); c.lineTo(6, 7); c.lineTo(-6, 7); c.lineTo(-6, -1); c.lineTo(-9, -1); c.closePath(); c.fill(); }
  else if (t === 'komis') { c.font = '900 20px Overpass,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('A', 0, 2); }
  else if (t === 'trawa') { c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.lineCap = 'round'; for (const [a, b, h] of [[-6, -10, -1], [-3, -5, -8], [0, 1, -11], [3, 6, -7], [6, 11, -1]]) { c.beginPath(); c.moveTo(a, 8); c.quadraticCurveTo(a, (8 + h) / 2, b, h); c.stroke(); } }
  else if (t === 'budowa') { c.beginPath(); c.arc(0, 1.5, 7.6, Math.PI, 0); c.closePath(); c.fill(); c.fillRect(-10.4, 1.5, 20.8, 3.2); c.fillRect(-1.6, -8.6, 3.2, 4); }
  else if (t === 'jajka') { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -9.5); c.bezierCurveTo(5.5, -9.5, 7.6, -1, 7.6, 2.2); c.bezierCurveTo(7.6, 6.8, 4.2, 9.2, 0, 9.2); c.bezierCurveTo(-4.2, 9.2, -7.6, 6.8, -7.6, 2.2); c.bezierCurveTo(-7.6, -1, -5.5, -9.5, 0, -9.5); c.fill(); c.lineWidth = 1.6; c.stroke(); }
  else if (t === 'mleko') { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-3, -10); c.lineTo(3, -10); c.lineTo(3, -6.5); c.quadraticCurveTo(6.5, -5, 6.5, -1); c.lineTo(6.5, 9); c.lineTo(-6.5, 9); c.lineTo(-6.5, -1); c.quadraticCurveTo(-6.5, -5, -3, -6.5); c.closePath(); c.fill(); }
  else if (t === 'mech') { c.lineWidth = 4.2; c.beginPath(); c.moveTo(-7, 7); c.lineTo(3, -3); c.stroke(); c.lineWidth = 3.4; c.beginPath(); c.arc(5, -5, 4.6, 0, 4.3); c.stroke(); }
  else if (t === 'sklep') { c.font = '900 22px Overpass,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', 0, 2); }
  else if (t === 'tartak') { c.beginPath(); c.moveTo(-3, 9); c.lineTo(3, -7); c.lineWidth = 3; c.stroke(); c.beginPath(); c.moveTo(-1, -10); c.lineTo(5, -8); c.quadraticCurveTo(11, -4, 9, 2); c.lineTo(1, -3); c.closePath(); c.fill(); }
  else if (t === 'sklad') { c.lineWidth = 1.6; for (const [x, y] of [[-9, 1], [0, 1], [-4.5, -6]]) c.fillRect(x + .5, y, 8, 6); }
  else if (t === 'rura') { c.lineWidth = 6; c.beginPath(); c.moveTo(-8, 5); c.lineTo(7, -4); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(7, -4, 3.4, 0, 7); c.stroke(); }
  else if (t === 'straz') { c.beginPath(); c.moveTo(0, -11); c.bezierCurveTo(9, -3, 9, 9, 0, 9); c.bezierCurveTo(-9, 9, -8, 0, -4, -3); c.quadraticCurveTo(-2, 0, -1, -1); c.quadraticCurveTo(-2, -6, 0, -11); c.fill(); }
  else if (t === 'skuter') { c.lineWidth = 2.4; for (const e of [-6, 6]) { c.beginPath(); c.arc(e, 5, 2.8, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(6, 4); c.lineTo(4, -8); c.lineTo(1, -8); c.moveTo(4.6, -2); c.lineTo(2, 3); c.lineTo(-3, 3); c.stroke(); c.fillRect(-10, -3, 9, 5); }
  else if (t === 'auto') { c.fillRect(-9, -2, 18, 6); c.fillRect(-5, -7, 10, 6); c.beginPath(); c.arc(-5, 5, 2.6, 0, 7); c.arc(5, 5, 2.6, 0, 7); c.fill(); }
  else { c.lineWidth = 1.8; for (const e of [-5.5, 5.5]) { c.beginPath(); c.arc(e, 2, 4, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(-5.5, 2); c.lineTo(-1, -5); c.lineTo(4, -5); c.lineTo(5.5, 2); c.moveTo(-1, -5); c.lineTo(1, 2); c.lineTo(4, -5); c.stroke(); }
  c.restore();
}
function hud(dt) {
  if (krzykT > 0 && (krzykT -= dt) <= 0) $('krzyk').style.opacity = 0;
  if ((trasaT -= dt) < 0) {
    trasaT = .25; naTrasie = sciezka(); let i = 1, r = 7, j = 0, a = naTrasie[0];
    while (trasa && j < strzalki.length && i < naTrasie.length) { const b = naTrasie[i], l = Math.hypot(b.x - a.x, b.z - a.z); if (l < r) { r -= l; a = b; i++; continue; } const x = a.x + (b.x - a.x) * r / l, z = a.z + (b.z - a.z) * r / l, h = Math.atan2(b.x - a.x, b.z - a.z), m = strzalki[j++], s = Math.sin(h), c = Math.cos(h); m.position.set(x, naziemia(x, z, g.y + 6) + .12, z); m.rotation.set(-Math.atan2(naziemia(x + s, z + c, g.y + 6) - naziemia(x - s, z - c, g.y + 6), 2), h, 0); m.visible = true; r += 10; }
    for (; j < strzalki.length; j++) strzalki[j].visible = false;
  }
  if ((hudT -= dt) > 0) return; hudT = .08;
  if (AUTA.autem() || SKUTER.A) $('kmh').textContent = Math.round(Math.abs(g.v) * 3.6);
  const c = $('cel'); c.hidden = !zl || !trasa; if (zl && trasa) { const m = trasa.zost || 0, od = m > 950 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(m / 10) * 10 + ' m'; $('celT').textContent = zl.etap ? zl.t : 'Odbierz: ' + zl.w; const s = zl.etap ? Math.ceil(zl.czas) : 0; $('celD').textContent = trasa.p.n + ', ' + od + (zl.etap ? s > 0 ? ', ' + (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0') : ', spóźnienie!' : ''); c.className = zl.etap && s <= 0 ? 'pozno' : ''; }
  mg.setTransform(1, 0, 0, 1, 0, 0); mg.fillStyle = '#b9d183'; mg.fillRect(0, 0, 360, 360); const s = 1.7; mg.setTransform(s, 0, 0, s, 180 - mX(g.x) * s, 180 - mZ(g.z) * s); mg.drawImage(mapaC, 0, 0); if (trasa) { kreska(mg, naTrasie); mg.fillStyle = '#d4202a'; mg.beginPath(); mg.arc(mX(trasa.p.x), mZ(trasa.p.z), 6, 0, 7); mg.fill(); }
  for (const p of FABULA.punkty()) { // rzeczy ważne dla gracza: poza zasięgiem mapki siedzą na jej brzegu
    let dx = (mX(p.x) - mX(g.x)) * s, dz = (mZ(p.z) - mZ(g.z)) * s; const l = Math.hypot(dx, dz), k = l > 152 ? 152 / l : 1; mg.setTransform(1, 0, 0, 1, 180 + dx * k, 180 + dz * k); ikona(mg, p.t, 1);
  }
  mg.setTransform(s, 0, 0, s, 180 - mX(g.x) * s, 180 - mZ(g.z) * s); ja(mg, 1);
}
const duza = () => MAPA.rysuj(); // mapa pod M: mapa.js
const UL = [['Przerzutki z bazaru', 'Szybciej pod górkę i z górki.'], ['Klakson od Ursusa', 'Dzwonek płoszy gęsi z daleka.'], ['Dętka od traktora', 'Wyższe skoki, łatwiejsze salta.']], cena = i => [40, 100, 220][st.up[i]];
function warsztat() { $('wZl').textContent = st.zl + ' zł'; $('lista').replaceChildren(...UL.map(([n, o], i) => { if (i === 1 && !ZWIERZETA) return ''; const d = document.createElement('div'), p = document.createElement('p'), b = document.createElement('button'), s = document.createElement('b'), full = st.up[i] >= 3; d.className = 'ul'; s.textContent = n + ' (' + st.up[i] + ' z 3)'; p.append(s, document.createElement('br'), o); b.textContent = full ? 'Masz wszystko' : 'Kup za ' + cena(i) + ' zł'; b.disabled = full || st.zl < cena(i); b.onclick = () => { st.zl -= cena(i); st.up[i]++; SFX.kasa(); zapisz(); warsztat(); }; d.append(p, b); return d; })); }
const OKNA = ['mapa', 'garaz', 'warsztat', 'komis', 'tuning', 'plecak', 'list', 'gazeta', 'ogl', 'budowa', 'pauzaMenu', 'ustawienia', 'klawisze', 'poradnik', 'pytanie'];
function okno(i) { if (GRACZ && (i === 'garaz' || i === 'warsztat')) return; for (const o of OKNA) $(o).hidden = o !== i; i === 'mapa' ? MAPA.otworz() : MAPA.zamknij(); if (trwa) { pauza = true; for (const k in kl) kl[k] = false; document.body.classList.add('wOknie'); } pusc(); if (i === 'mapa') wybierz(null); if (i === 'garaz') AUTA.garaz(); if (i === 'warsztat') warsztat(); if (i === 'plecak') FABULA.plecak(); if (AC && !(trwa && g.pieszo && ['plecak', 'list', 'gazeta', 'ogl'].includes(i)) && i !== 'tuning' && i !== 'komis') AC.suspend(); }
function zamknij() { WARSZTAT.koniec(); for (const o of OKNA) $(o).hidden = true; MAPA.zamknij(); if (trwa) pauza = false; if (trwa) AC?.resume(); document.body.classList.remove('wOknie'); document.activeElement?.blur?.(); zlap(); }
const jestOkno = () => OKNA.find(o => !$(o).hidden);

// ---------- sterowanie ----------
addEventListener('keydown', e => {
  const o = jestOkno(); if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat && performance.now() - escT > 350) MENU.esc(o); return; }
  if (!trwa) return; if (FABULA.klawisz(e, o)) return e.preventDefault(); if (FABULA.blok) return;
  if (!e.repeat) for (const [k, w] of [['KeyM', 'mapa'], ['KeyG', 'garaz'], ['KeyI', 'plecak'], ['Tab', 'plecak']]) if (e.code === k && !(GRACZ && w === 'garaz')) { e.preventDefault(); if (o === w) zamknij(); else if (!o) okno(w); return; }
  if (pauza) return; if (!e.repeat && !schwytana()) zlap(); const k = MAPK[e.code]; if (k) { e.preventDefault(); kl[k] = true; if (e.code === 'KeyA') kl.sA = true; if (e.code === 'KeyD') kl.sD = true; if (k === 'dzwon' && !e.repeat) g.pieszo ? FABULA.uzyj() : WARSZTAT.zAuta() || KOMIS.zAuta() || dzwonek(); }
  if (e.repeat) return; if (e.code === 'KeyF') g.pieszo ? wsiadz() : zsiadz(); if (e.code === 'Enter' && oferta) { e.preventDefault(); odbierz(true); } if (e.code === 'KeyZ') ZEGAREK.klawisz(true); if (e.code === 'KeyJ') TELEFON.klawisz('J'); if (e.code === 'KeyB') TELEFON.klawisz('B'); if (e.code === 'KeyX') GESTY.palec(true); if (e.code === 'KeyP') GESTY.siku(true); if (e.code === 'KeyQ' && g.gleba <= 0) naDroge(); if (!GRACZ) { if (e.code === 'KeyH') doCentrum(); if (e.code === 'KeyT') DOBA.dalej(); if (e.code === 'KeyN') { e.preventDefault(); MIEJSCOWNIK.klawisz(); } } if (e.code === 'KeyL') DOBA.przelacz();
});
addEventListener('keyup', e => { if (e.code === 'KeyE') { KOSZENIE.gaz(false); BUDOWA.gaz(false); } if (e.code === 'KeyZ') ZEGAREK.klawisz(false); if (e.code === 'KeyX') GESTY.palec(false); if (e.code === 'KeyP') GESTY.siku(false); const k = MAPK[e.code]; if (k) kl[k] = false; if (e.code === 'KeyA') kl.sA = false; if (e.code === 'KeyD') kl.sD = false; }); addEventListener('blur', () => { for (const k in kl) kl[k] = false; KOSZENIE.gaz(false); BUDOWA.gaz(false); GESTY.palec(false); GESTY.siku(false); });
document.querySelectorAll('[data-zamknij]').forEach(b => b.onclick = zamknij); $('telOk').onclick = () => odbierz(true); $('telNie').onclick = () => odbierz(false); $('bWar').onclick = () => okno('warsztat');
$('bTel').onclick = () => { const w = wybor; if (!w || GRACZ) return; staw(w.x, w.z, w.h, w.y); poSkoku(w.n, 'Teleport udany. ' + tez()); };
$('bPro').onclick = () => { const w = wybor; if (!w) return; zamknij(); if (zl) return krzyk('Najpierw zlecenie!', zl.w + ' czeka'); const n = najblizszy(w.x, w.z); cel({ w: n, x: wezly[n].x, z: wezly[n].z, n: w.n }); };
function rozmiar() { const w = innerWidth, h = innerHeight; R.setPixelRatio(jakosc); R.setSize(w, h, false); kam.aspect = w / h; kam.updateProjectionMatrix(); }
// ---------- mysz: cały czas obraca widok, bez klikania ----------
// Kursor jest schwytany, dopóki trwa gra. Gdzie się go schwytać nie da (podgląd w przeglądarce), widok też idzie za myszą, a przy brzegu okna obraca się dalej.
const EK = $('ekran'), mozna = () => trwa && !pauza && $('intro').hidden, schwytana = () => document.pointerLockElement === EK; let puszczam = false, brzeg = 0, lapT = 0, escT = -1e9;
function zlap() { clearTimeout(lapT); document.body.classList.toggle('gramy', mozna()); if (!mozna() || schwytana() || !document.hasFocus()) return; puszczam = false; const jeszcze = () => { lapT = setTimeout(zlap, 350); }; try { const p = EK.requestPointerLock(); if (p?.catch) p.catch(jeszcze); } catch (e) { jeszcze(); } }
function pusc() { clearTimeout(lapT); brzeg = 0; document.body.classList.remove('gramy'); if (document.pointerLockElement) { puszczam = true; document.exitPointerLock(); } }
// schwytanie mogło się spóźnić (okno już otwarte); utrata bez naszej woli to Esc albo przejście do innego programu, czyli pauza
document.addEventListener('pointerlockchange', () => { if (schwytana()) { brzeg = 0; if (!mozna()) pusc(); return; } if (!puszczam && mozna()) { escT = performance.now(); FABULA.blok ? zlap() : MENU.esc(); } puszczam = false; });
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('focus', () => setTimeout(zlap, 60));
EK.addEventListener('wheel', e => { if (mozna() && !g.pieszo && KOKPIT.kreci(lim(e.deltaY * (e.deltaMode ? 34 : 1), -102, 102))) e.preventDefault(); }, { passive: false });
EK.addEventListener('pointerdown', e => { if (!mozna()) return; const byla = schwytana() || !window.PROGRAM; zlap(); if (e.button === 0 && byla) g.pieszo ? FABULA.uzyj() : KOKPIT.klik(); if (e.button === 1 && !FABULA.blok) { e.preventDefault(); GESTY.palec(true); } });
addEventListener('pointerup', e => { if (e.button === 0) { KOSZENIE.gaz(false); BUDOWA.gaz(false); } if (e.button === 1) GESTY.palec(false); });
document.addEventListener('pointerleave', () => { brzeg = 0; });
const obroc = (a, b) => { if (g.pieszo) g.h -= a; else mysz.x = lim(mysz.x + a, -2.7, 2.7); mysz.y = lim(mysz.y - b, -1.42, 1.3); mysz.t = czas; };
addEventListener('pointermove', e => {
  if (!mozna() || FABULA.blok) return; if (!schwytana()) brzeg = e.clientX < 12 ? -1 : e.clientX > innerWidth - 12 ? 1 : 0;
  obroc(lim(e.movementX, -250, 250) * MENU.czulosc * .0024, lim(e.movementY, -250, 250) * MENU.czulosc * .0021);
}); addEventListener('resize', () => { rozmiar(); if (pauza && trwa) rysuj(0); });
// w czasie jazdy drobne odchylenie od osi samo wraca, świadome spojrzenie w bok zostaje
const doOsi = dt => { if (czas - mysz.t > 1.2 && Math.abs(g.v) > 1.5 && Math.abs(mysz.x) < .35) mysz.x *= Math.max(0, 1 - dt * 2); };

const stoi = dt => { g.v = g.vx = g.vz = 0; for (const k in kl) kl[k] = false; };
function krok(dt) {
  czas += dt; AUTA.silnik();
  if (!trwa) { const m = MIEJSCA.kosciol, a = .9 + czas * .02, x = m.x + Math.sin(a) * 120, z = m.z + Math.cos(a) * 120; kam.position.set(x, Math.max(teren(m.x, m.z) + 42, teren(x, z) + 26), z); kam.lookAt(m.x, teren(m.x, m.z) + 14, m.z); swiatlo(m.x, teren(m.x, m.z), m.z); return; }
  if (pauza) return; if (brzeg && !FABULA.blok) obroc(brzeg * dt * 1.7, 0); FABULA.krok(dt); FABULA.blok ? stoi(dt) : g.pieszo ? chod(dt) : AUTA.A ? AUTA.jedz(dt) : SKUTER.A ? SKUTER.jedz(dt) : jazda(dt); ruch(dt); POJAZDY.krok(g.x, g.z); kopcenie(dt); MENELE.krok(dt); LUDNOSC.krok(dt); TARTAK.krok(dt); SKLAD.krok(dt); MARKET.krok(dt); KUKIRIN.krok(dt); DRIFT.krok(dt); KOMIS.krok(dt); WARSZTAT.krok(dt); KOSZENIE.krok(dt); MLEKO.krok(dt); KURY.krok(dt); BUDOWA.krok(dt); TUNING.krok(dt); PSY.krok(dt); KOKPIT.krok(dt); jadace.length = 0; for (const l of [auta, KUKIRIN.L, DRIFT.L]) for (const a of l) jadace.push(a.am || a); if (ZWIERZETA) zwierzaki(dt); SKUTER.krok(dt); ZEGAREK.przed(); ustaw(dt); MLEKO.rys(dt); ZEGAREK.po(); GESTY.krok(dt); DOBA.krok(dt); ZEGAREK.krok(dt); TELEFON.krok(dt); CMENTARZ.krok(); DOM.krok(dt); hud(dt);
  if (trasa && Math.hypot(trasa.p.x - g.x, trasa.p.z - g.z) < 7 && g.gleba <= 0) dotarl(); if (zl?.etap) zl.czas -= dt; if (MISJE && !zl && !oferta && !MENELE.obok() && (nastTel -= dt) < 0) zadzwon(); if (znacznik.visible) znacznik.material.opacity = .32 + Math.sin(czas * 4) * .1;
  if (wiatr) wiatr.gain.value = AUTA.autem() ? 0 : Math.min(g.v * g.v * .0009, .4) * (DOM.wSrodku || MARKET.wSrodku ? .2 : 1); graj(); DZW.krok(dt);
}
let pop = 0, sr = 16, nrK = 0, zmJ = 0, czek = 9000;
function rysuj(dt, start) { Swiat.aktualizuj(kam, dt, start); if (start || wPedzie() || nrK++ % (DOBA.noc > .8 ? 5 : 2) === 0) R.shadowMap.needsUpdate = true; R.info.reset(); R.clear(); kamD.fov = kam.fov; kamD.aspect = kam.aspect; kamD.position.copy(kam.position); kamD.quaternion.copy(kam.quaternion); kamD.updateProjectionMatrix(); Swiat.niebo.position.copy(kam.position); R.render(Swiat.daleko, kamD); R.clearDepth(); rysujScene(); }
function petla(t) { // rozdzielczość sama dopasowuje się do szybkości komputera
  requestAnimationFrame(petla); const ms = t - pop; pop = t; krok(Math.min(ms / 1000, .05));
  if (ms < 200) sr += (ms - sr) * .02; if (trwa && t > zmJ) { const mx = Math.min(devicePixelRatio, DOTYK ? 1.25 : 1.5); let n = jakosc; const zle = sr > 17.25; /* cel: 60 klatek; ostrość ustępuje, zanim widać szarpanie */ if (zle && jakosc > .8) { n = Math.max(.8, jakosc - (sr > 21 ? .15 : .08)); czek = Math.min(czek * 2, 3e5); } else if (sr < 16.95 && jakosc < mx) n = Math.min(mx, jakosc + .05); zmJ = t + (zle ? 1500 : czek); if (n !== jakosc) { jakosc = n; rozmiar(); } }
  if (WARSZTAT.studio) WARSZTAT.rysuj(Math.min(ms / 1000, .05)); else if (!pauza) rysuj(Math.min(ms / 1000, .05)); // na końcu: rozmiar() czyści płótno, a pusta klatka to był biały błysk
}
$('bCen').onclick = doCentrum;
// ---------- nowa gra, wczytanie i powrót do menu ----------
function wejdz(d) { // d: zapis albo nic (nowa gra)
  if (MENU.zam || MENU.akt) return;
  dzwiek(); MENU.zastosuj(); for (const k in st) delete st[k]; Object.assign(st, { zl: 0, m: 0, up: [0, 0, 0], rek: 0 }, d ? JSON.parse(JSON.stringify(d)) : {}); dolej();
  trasa = zl = oferta = null; znacznik.visible = ladunek.visible = false; $('tel').hidden = true; krzykT = 0; $('krzyk').style.opacity = 0; if (AUTA.A) AUTA.odepnij(); if (SKUTER.A) SKUTER.odepnij(); for (const id of Object.keys(POST)) { zabierz(id); AUTA.schowaj(id); } SKUTER.schowaj(); rower.removeFromParent();
  mysz.x = mysz.y = 0; g.gleba = g.salto = g.lot = 0; g.turbo = 1; g.pieszo = true; for (const k in kl) kl[k] = false;
  const znam = id => id === 'skuter2' ? !!st.skut : DWAK(id) || !!AUTA.DANE[id]; // w starych zapisach bywa auto, którego już nie ma
  GESTY.stop(); TELEFON.przerwij(); KOSZENIE.wczytaj(); MLEKO.wczytaj(); KURY.wczytaj(); BUDOWA.wczytaj(); TUNING.proba = null; for (const id in AUTA.gotowe) if (AUTA.gotowe[id].klucz !== TUNING.klucz(id)) AUTA.zwolnij(AUTA.gotowe[id]); if (d) { if (d.poj && !znam(d.poj)) { d = { ...d, pieszo: true, poj: 'rower', y: undefined }; delete st.h5; } for (const id in d.post || {}) if (znam(id)) postaw(id, d.post[id]); staw(d.x, d.z, d.h, d.y); if (!d.pieszo && (DWAK(d.poj) || AUTA.DANE[d.poj])) dosiadz(d.poj); }
  KOMIS.ustawAuta(); FABULA.start(!d); if (GRACZ && !st.prezent) { st.prezent = 1; st.zl += PROGRAM.kasa || 500000; } SKUTER.start(); DOM.start(); TARTAK.CIUP.start(); DOBA.ustaw(st.godz ?? 13, true); g.cH = g.h; g.ty = g.y; kamH = g.h; kam.position.set(g.x, g.y + 1.7, g.z); trwa = true; pauza = false; opisy(); zamknij(); ustaw(.001); ROZGRZEWKA.start(scena, 40); rysuj(0, true); $('start').hidden = true; $('hud').hidden = false; zapisz();
}
function doMenu() { zamknij(); AC?.suspend(); trwa = pauza = false; pusc(); try { sessionStorage.removeItem('gralo'); } catch (e) { } $('hud').hidden = true; $('start').hidden = false; document.body.classList.remove('pieszo', 'autem'); FABULA.stop(); MENU.pokaz(); MENU.sprawdz(); }
setInterval(zapisz, 5000); addEventListener('pagehide', zapisz);
(async () => {
  const pst = window.POSTEP, lud = LUDZIE.wczytaj(['gracz', 'stiven', 'kyt', 'antek']); await Swiat.start(scena, pst); await lud; czl = new LUDZIE.Czlowiek('gracz'); ludz.add(czl.obj); LUDZIE.RUCH.rower(czl, 0); czl.klatka(-1); ZEGAREK.start(); TELEFON.start(); GESTY.start(); ustawRzeczy(); KAR.fotografuj(CENTRUM.G(3480, 0).x, CENTRUM.G(3480, 0).z); MENELE.start(); DOBA.start(); mapaC = rysujMape(); rozmiar(); FABULA.zbuduj(); SKUTER.zbuduj(); ustawPedaly(0); gracz.position.y = -999; krok(.01); rysuj(0, true); pst(.98, 'Budzę mieszkańców'); await LUDNOSC.start().then(() => { TARTAK.start(); SKLAD.start(); MARKET.start(); KUKIRIN.start(); DRIFT.start(); PSY.start(); KOMIS.start(); WARSZTAT.start(); KOSZENIE.start(); MLEKO.start(); KURY.start(); BUDOWA.start(); }).catch(e => console.error('Mieszkańcy nie wyszli z domów', e));
  POJAZDY.zawczasu(); try { await ROZGRZEWKA.start(scena, 14, u => pst(.985 + u * .014, 'Rozgrzewam silniki')); } catch (e) { console.error('Rozgrzewka', e); } rysuj(0, true); pst(1, '');
  let raz = false; const s1 = d => { if (raz) return; raz = true; requestAnimationFrame(petla); const dev = window.PROGRAM?.dev && zTekstu(sessionStorage.getItem('gralo')); MENU.gotowe(); if (dev || dobry(d)) wejdz(dev || d); };
  if (window.claude?.hot?.ready) { window.claude.hot.ready(s1); setTimeout(s1, 1500); } else s1(window.claude?.hot?.data);
})().catch(e => { console.error(e); $('ladT').textContent = 'Nie udało się wczytać mapy'; });
