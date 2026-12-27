'use strict';
// Koszenie: gospodarz dzwoni najwyżej co 4 dni, losuje jedną z trzech łąk, czeka na niej z podkaszarką i płaci 200 zł.
// st.kos = { m: numer łąki, e: 1 przyjęte / 2 koszenie / 3 skoszone, c: co już ścięte }, st.kosT: kiedy najwcześniej zadzwoni, st.kosO: ostatnia łąka
const KOSZENIE = window.KOSZENIE = (() => {
  const V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, rnd = Math.random, mix = (a, b, t) => a + (b - a) * t, gl = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const STAWKA = 200, PRZERWA = 96, DOSC = .94, KROK = .205, DLUG = 1.80, KTO = 'Gospodarz';
  // środek, obrót, szerokość, głębokość; f: gdzie stoi gospodarz (w układzie łąki)
  const MJ = [{ x: -447, z: 351, a: .06, w: 12, d: 10.5, f: [7.4, -2.6] }, { x: 841, z: -188, a: -.10, w: 13, d: 10, f: [-2.5, -6.6] }, { x: -317, z: -331, a: .45, w: 13, d: 10, f: [8.0, 1.2] }];
  const xz = (m, u, v) => { const c = cos(m.a), s = sin(m.a); return [m.x + u * c - v * s, m.z + u * s + v * c]; }, uv = (m, x, z) => { const c = cos(m.a), s = sin(m.a), dx = x - m.x, dz = z - m.z; return [dx * c + dz * s, -dx * s + dz * c]; };
  const wPolu = (x, z) => { if (!trwaGra()) return false; const n = st.kos ? st.kos.m : st.kosO, m = MJ[n]; if (!m || abs(x - m.x) > 10 || abs(z - m.z) > 10) return false; const [u, v] = uv(m, x, z); return abs(u) < m.w / 2 && abs(v) < m.d / 2; }, trwaGra = () => typeof st === 'object' && !!st;
  let O = null, gotowe = false, tu = -1, pal = null, traw = null, gP, gQ, gC, N = 0, sciete = 0, TX = [], narz, glow, tarcz, zylka, gdzieN = { x: 0, z: 0, y: 0, h: 0 }, trzyma = false, gaz = false, obr = 0, faza = 0, wych = 0, zapisT = 0, brud = false, glT = 0, nogi = 0, proba = 2;

  // ---------- co mówią ----------
  // mało kwestii, bo każdą nagrywa człowiek
  const JADE = ['ja', 'Dwie stówy? Już jadę.'], BIERZ = 'Ta, ta! Bierz podkaszarkę, leży obok mnie.', PAL = 'Kosisz wszystko między palikami. Paliki mają zostać.', HEJ = ['ja', 'Dzień dobry. To co, kosimy?'];
  const TEL = { raz: [['ja', 'Halo?'], ['g', 'Halo, halo! Słychać mnie? Bo ja na górce stoję, tu jest jedna kreska.'], ['g', 'Trawa mi urosła taka, że wczoraj w niej taczkę zgubiłem. Trzeba to skosić.'], ['g', 'Podkaszarka jest, paliwo jest, dwie stówy są. Tylko chętnego nie ma.'], JADE, ['g', 'No i elegancko! Na mapie masz zaznaczone, czekam na łące.']],
    dalej: [['ja', 'Halo?'], ['g', 'To znowu ja. Trawa odrosła, a kosić dalej nie ma komu.'], ['g', 'Stawka ta sama, dwie stówy. Na mapie masz zaznaczone.'], JADE] };
  const POW = [[HEJ, ['g', BIERZ], ['g', PAL]], [HEJ, ['g', BIERZ]]], ZAGK = ['Równiej, równiej! To ma być łąka, a nie fryzura.', 'Ja bym pomógł, ale mam plecy.'], ZAG3 = ['Starczy, starczy! Chodź po pieniądze.'], NOGI = 'Nogi! Nogi mi zostaw!';
  const ZAP = 'Krzywo trochę, ale z drogi nie widać.', KASA = 'Masz, dwie stówy. Tylko nie przepuść od razu.', DZIEKI = 'Dzięki. Polecam się.', ZAPO = 'Za parę dni odrośnie, to zadzwonię.';

  // ---------- wysoka trawa: każda kępa pada tam, gdzie przeszła głowica ----------
  function budujTrawe() {
    const { uK, uT, T, lata, wst, BARWA } = GRAF, S = new Siatka(); for (const a of [.3, 1.35, 2.4]) { const c = cos(a) * .5, s = sin(a) * .5; S.q([-c, 0, -s], [c, 0, s], [c, 1, s], [-c, 1, -s], kolor('#fff')); } const b = S.geo(true), G = new THREE.InstancedBufferGeometry(), MX = 4600; for (const n of ['position', 'normal', 'uv']) G.setAttribute(n, b.attributes[n]);
    gP = new THREE.InstancedBufferAttribute(new Float32Array(MX * 4), 4); gQ = new THREE.InstancedBufferAttribute(new Float32Array(MX * 4), 4); gC = new THREE.InstancedBufferAttribute(new Float32Array(MX * 2), 2); gC.setUsage(THREE.DynamicDrawUsage); G.setAttribute('iP', gP); G.setAttribute('iQ', gQ); G.setAttribute('iC', gC); G.instanceCount = 0;
    const m = plaski(lata(new THREE.MeshLambertMaterial({ map: T.kepy, alphaTest: .36, side: THREE.DoubleSide, forceSinglePass: true }), 'laka', s => {
      Object.assign(s.uniforms, { uK, uT, uC: { value: Swiat.texCalosc }, uO: { value: new THREE.Vector4(X0, Z0, 1 / (X1 - X0), 1 / (Z1 - Z0)) } }); wst(s, 'vertexShader', '#include <common>', 'attribute vec4 iP,iQ;attribute vec2 iC;uniform vec3 uK;uniform float uT;uniform sampler2D uC;uniform vec4 uO;varying vec3 vG,vZi;varying float vH,vSc;' + BARWA);
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `float dK=distance(iP.xz,uK.xz),za=1.-smoothstep(120.,150.,dK),ct=clamp((uT-iC.x)*2.6,0.,1.),h=iP.w*za*mix(1.,.62,ct);float c=cos(iQ.x),e=sin(iQ.x),sk=iQ.w;vec3 transformed=vec3((c*position.x+e*position.z)*sk,position.y*h,(-e*position.x+c*position.z)*sk);
        float an=ct*ct*(1.50+.05*sin(iQ.x*9.)),py=transformed.y;vec2 kr=vec2(sin(iC.y),cos(iC.y));float wz=dot(transformed.xz,kr);transformed.y=py*cos(an)-min(wz,0.)*sin(an)*.25+ct*(.035+.05*fract(iQ.x*5.3))*(.3+position.y);transformed.xz+=kr*py*sin(an);
        float pod=sin(uT*1.4+iP.x*.35+iP.z*.22)*.6+sin(uT*3.3+iP.x*1.3)*.3;transformed.xz+=vec2(.12,.07)*pod*position.y*h*(1.-ct);vec2 od=iP.xz-uK.xz;float bl=1.-smoothstep(.25,.95,dK);transformed.xz+=normalize(od+vec2(.001))*bl*position.y*.45*(1.-ct);transformed.y*=1.-.35*bl*(1.-ct);transformed+=iP.xyz-vec3(0.,.02,0.);if(h<.01)transformed=vec3(0.,-9999.,0.);
        vMapUv=vec2((iQ.y+mix(.02,.98,uv.x))*.25,uv.y);float zi;vec3 gr=barwa(texture2D(uC,(iP.xz-uO.xy)*uO.zw).rgb,1.,zi);gr=mix(gr,vec3(.098,.165,.036),.50);vZi=gr*.55;vG=mix(gr,vec3(.082,.116,.034),.40)*iQ.z*mix(vec3(.94,1.,.95),vec3(1.12,1.,.82),fract(iQ.x*3.7)*.8);vG=mix(vG,vG*vec3(1.35,1.18,.95),ct);vH=mix(uv.y,.8,ct*.7);vSc=ct;`).replace('#include <uv_vertex>', '#include <uv_vertex>');
      wst(s, 'fragmentShader', '#include <common>', 'varying vec3 vG,vZi;varying float vH,vSc;' + GRAF.SZ); wst(s, 'fragmentShader', '#include <map_fragment>', 'float lT=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(1.),diffuseColor.rgb/max(lT,.004)*vec3(.95,.92,2.4),.40)*vG*(.50+.50*min(lT*7.4,2.1))*(.60+.50*vH);diffuseColor.rgb=mix(vZi,diffuseColor.rgb,smoothstep(.0,.42,vH));if(vSc<.5&&vMapUv.y<.03+.13*fract(sin(floor(vMapUv.x*220.)*12.9)*437.5))discard;');
    }));
    traw = new THREE.Mesh(G, m); traw.frustumCulled = false; traw.receiveShadow = true; traw.matrixAutoUpdate = false; traw.visible = false; scena.add(traw);
  }
  function zasiej(n, kod) { // te same kępy za każdym razem, więc ścięte da się zapisać
    const m = MJ[n], P = gP.array, Z = gQ.array, C = gC.array; let k = 0; TX = []; const nu = Math.floor(m.w / KROK), nv = Math.floor(m.d / KROK);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const s = n * 9000 + i * 61.7 + j * 7.31, u = (i + los(s)) * KROK - m.w / 2, v = (j + los(s + .31)) * KROK - m.d / 2; if (los(s + .77) < .12 || k >= 4600) continue; const [x, z] = xz(m, u, v), br = Math.min(m.w / 2 - abs(u), m.d / 2 - abs(v)), o = k * 4, w = los(s + .53); P[o] = x; P[o + 1] = teren(x, z); P[o + 2] = z; P[o + 3] = (.62 + los(s + .19) * .42 + .12 * sin(x * .9) * sin(z * .8)) * mix(.72, 1, gl(0, .8, br)); Z[o] = los(s + .43) * 6.283; Z[o + 1] = w < .56 ? 0 : w < .72 ? 1 : w < .90 ? 2 : 3; Z[o + 2] = .82 + los(s + .61) * .34; Z[o + 3] = .50 + los(s + .87) * .30; C[k * 2] = 1e9; C[k * 2 + 1] = los(s + .11) * 6.283; TX.push(x, z); k++; }
    N = k; sciete = 0; if (kod) for (let i = 0; i < N; i++) if (parseInt(kod[i >> 2] || '0', 16) >> (i & 3) & 1) { C[i * 2] = -99; sciete++; } traw.geometry.instanceCount = N; for (const q of [gP, gQ, gC]) q.needsUpdate = true;
  }
  const kod = () => { const C = gC.array; let s = ''; for (let i = 0; i < N; i += 4) { let b = 0; for (let j = 0; j < 4 && i + j < N; j++) if (C[(i + j) * 2] < 1e8) b |= 1 << j; s += b.toString(16); } return s; };
  function tnij(x, z, kier) { const C = gC.array, t = GRAF.uT.value; let n = 0; for (let i = 0; i < N; i++) { if (C[i * 2] < 1e8) continue; const dx = TX[i * 2] - x, dz = TX[i * 2 + 1] - z; if (dx * dx + dz * dz < .200) { C[i * 2] = t + rnd() * .06; C[i * 2 + 1] = kier + (rnd() - .5) * .9; n++; } } if (n) { sciete += n; gC.needsUpdate = true; brud = true; } return n; }

  // ---------- paliki z taśmą, podkaszarka ----------
  function budujPaliki() { pal = new THREE.Group(); const M = DOM.mat(); for (let i = 0; i < 4; i++) { const B = new KAR.Bryly(), il = KAR.il; B.lata('wn', [0, .02, .06, 1].map((t, j) => il(8).map(w => [cos(w * 2 * PI) * [.006, .012, .019, .019][j], -.12 + t * 1.30, sin(w * 2 * PI) * [.006, .012, .019, .019][j]])), '#b08a58'); B.lata('wn', [il(8).map(w => [cos(w * 2 * PI) * .019, 1.18, sin(w * 2 * PI) * .019]), il(8).map(() => [0, 1.184, 0])], '#d3b17c'); B.lata('emal', [.98, 1.0, 1.06, 1.08].map((y, j) => il(12).map(w => [cos(w * 2 * PI) * (j % 3 ? .023 : .020), y, sin(w * 2 * PI) * (j % 3 ? .023 : .020)])), '#d2232a'); B.lata('emal', il(5).map(t => [[.02 + t * .16, 1.055 - t * t * .10, .012 * sin(t * 6)], [.02 + t * .16, 1.01 - t * t * .11, .012 * sin(t * 6 + .5)]]), '#d2232a'); pal.add(B.grupa(M)); } pal.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); pal.visible = false; scena.add(pal); RUCHOME.push(pal); }
  function budujNarz() { // oś z: od silnika do głowicy, y w górę
    const B = new KAR.Bryly(), M = DOM.mat(), il = KAR.il, po = '#d9621a', cz = '#1b1d20', ser = '#b9bec3', ring = (z, r, n = 14, ry = r, dy = 0) => il(n).map(t => [cos(t * 2 * PI) * r, dy + sin(t * 2 * PI) * ry, z]);
    B.lata('chr', [ring(.05, .0135), ring(DLUG - .06, .0135)], ser); B.lata('mat', [ring(.10, .0135), ring(.105, .022), ring(.30, .021), ring(.305, .0135)], cz);
    B.jajo('emal', [0, .030, -.055], [.082, .080, .092], po, .55, 12, 22); B.jajo('blk', [0, .012, -.120], [.070, .064, .050], cz, .6, 10, 20); for (let i = 0; i < 6; i++) B.pud('mat', -.045, .045, -.020 + i * .013, -.014 + i * .013, -.172, -.166, '#0e0f11'); B.jajo('emal', [0, -.072, -.045], [.066, .040, .070], '#e9e2cc', .55, 10, 18); B.toczone('blk', [[.001, -.090], [.017, -.090], [.017, -.066], [.001, -.066]], '#b3202a', 16); B.jajo('chr', [.078, .010, -.035], [.026, .038, .048], '#8b9096', .5, 8, 14); B.jajo('blk', [0, .100, -.030], [.016, .016, .020], cz, .7, 7, 10); B.lata('blk', [ring(-.010, .050), ring(.045, .034), ring(.075, .020)], cz);
    B.pud('blk', -.026, .026, -.022, .030, .385, .435, cz); for (const s of [-1, 1]) { B.rura('mat', [[0, .024, .41], [s * .07, .050, .41], [s * .165, .105, .405], [s * .198, .165, .385], [s * .202, .235, .350], [s * .198, .350, .283]], .0105, '#2a2d31', 10); B.rura('mat', [[s * .2025, .225, .356], [s * .2010, .285, .322], [s * .1975, .360, .278]], [.0125, .0145, .0130], '#0f1012', 12); }
    B.jajo('blk', [-.1975, .374, .270], [.0135, .009, .0135], '#26292d', .7, 7, 12); B.pud('blk', -.2015, -.1935, .352, .366, .287, .292, '#c22a22'); B.rura('chr', [[-.198, .335, .305], [-.199, .318, .326], [-.200, .280, .342]], .0032, '#2a2d31', 6); B.rura('blk', [[-.19, .24, .345], [-.10, .06, .33], [-.03, .03, .20], [0, .05, .05]], .0035, cz, 6);
    B.jajo('chr', [0, 0, DLUG - .045], [.026, .026, .045], '#9aa0a6', .7, 8, 14); narz = B.grupa(M);
    glow = new THREE.Group(); glow.position.set(0, 0, DLUG - .02); glow.rotation.x = -.66; const D = new KAR.Bryly(); D.lata('chr', [[.0, .018], [.020, .018], [.020, -.030], [0, -.030]].map(([r, y]) => il(14).map(t => [cos(t * 2 * PI) * r, y, sin(t * 2 * PI) * r])), '#9aa0a6'); D.lata('blk', [[.0, -.030], [.050, -.032], [.055, -.045], [.050, -.066], [.022, -.078], [0, -.079]].map(([r, y]) => il(22).map(t => [cos(t * 2 * PI) * r, y, sin(t * 2 * PI) * r])), '#c33a1c');
    D.lata('mat', il(13).map(t => { const a = PI + .35 + t * (PI - .7), c = cos(a), s = sin(a); return [[c * .035, .022, s * .035], [c * .15, .012, s * .15], [c * .225, -.018, s * .225], [c * .232, -.055, s * .232]]; }), '#2b2e33'); glow.add(D.grupa(M)); narz.add(glow);
    { const Z = new KAR.Bryly(); for (const s of [-1, 1]) Z.rura('blk', [[s * .05, 0, 0], [s * .13, -.004, .004], [s * .20, -.010, .014]], .0016, '#e8d23a', 5); zylka = Z.grupa(M); zylka.position.y = -.052; glow.add(zylka); }
    tarcz = new THREE.Mesh(new THREE.RingGeometry(.05, .215, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#d8dcc0', transparent: true, opacity: .20, side: THREE.DoubleSide, depthWrite: false })); tarcz.position.y = -.054; tarcz.visible = false; glow.add(tarcz);
    narz.traverse(o => { o.frustumCulled = false; if (o.isMesh && o !== tarcz) o.castShadow = o.receiveShadow = true; }); narz.visible = false; scena.add(narz); RUCHOME.push(narz);
  }
  // ---------- pył z trawy ----------
  const NS = 110, SC = Array.from({ length: NS }, () => ({ z: 0 })); let sc, scI = 0; const KM = new THREE.Matrix4(), kQ = new Q(), kE = new THREE.Euler(), kS = new V(), kP = new V();
  function budujScinki() { const G = new THREE.PlaneGeometry(.055, .007); sc = new THREE.InstancedMesh(G, new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }), NS); const c = new THREE.Color(); for (let i = 0; i < NS; i++) sc.setColorAt(i, c.set(['#5f8a2c', '#7ba23a', '#4b7423', '#93a94a'][i % 4])); sc.frustumCulled = false; sc.count = 0; sc.visible = false; scena.add(sc); }
  function sypnij(x, y, z, k, n) { while (n-- > 0) { const s = SC[scI++ % NS], a = k + (rnd() - .5) * 1.5, v = .8 + rnd() * 2.2; Object.assign(s, { z: .55 + rnd() * .5, x: x + (rnd() - .5) * .3, y: y + .05 + rnd() * .15, q: z + (rnd() - .5) * .3, vx: sin(a) * v, vy: .8 + rnd() * 1.9, vz: cos(a) * v, a: rnd() * 6, b: rnd() * 6, w: (rnd() - .5) * 22 }); } }
  function scinki(dt) { let k = 0; for (const s of SC) { if (s.z <= 0) continue; s.z -= dt; s.vy -= 6.5 * dt; const h = Math.exp(-dt * 1.8); s.vx *= h; s.vz *= h; s.x += s.vx * dt; s.y += s.vy * dt; s.q += s.vz * dt; s.a += s.w * dt; KM.compose(kP.set(s.x, s.y, s.q), kQ.setFromEuler(kE.set(s.a, s.b, s.a * .7)), kS.setScalar(1)); sc.setMatrixAt(k++, KM); } sc.count = k; sc.visible = k > 0; if (k) sc.instanceMatrix.needsUpdate = true; }

  // ---------- silnik dwusuwowy: każdy zapłon to krótkie, gasnące dudnienie ----------
  let SI = null; const rowno = b => { const d = b.getChannelData(0); let s = 0, n = 0; for (let i = 0; i < d.length; i += 5, n++) s += d[i] * d[i]; return .14 / Math.max(.004, Math.sqrt(s / n)); }; // nagranie wolnych obrotów jest dużo cichsze niż gazu
  function silnikB(hz, sek, ostro) {
    const sr = AC.sampleRate, ile = Math.round(hz * sek), n = Math.round(ile / hz * sr), b = AC.createBuffer(1, n, sr), d = b.getChannelData(0), M = ostro ? [[230, .22, .006], [450, .5, .005], [930, 1, .0042], [1780, 1.15, .0032], [3050, .9, .0022], [5200, .5, .0014]] : [[95, .9, .022], [190, 1, .016], [410, .75, .010], [900, .45, .006], [2100, .22, .003]], dl = Math.min(n, (ostro ? .04 : .09) * sr | 0); let bl = 0;
    const WZ = [.975, .99, 1.005, 1.02].map(kr => { const w = new Float32Array(dl); for (let i = 0; i < dl; i++) { const t = i / sr; let v = (rnd() - .5) * 1.1 * Math.exp(-t / .004); for (const [f, a, tau] of M) v += a * Math.exp(-t / tau) * sin(2 * PI * f * kr * t); w[i] = v; } return w; });
    for (let k = 0; k < ile; k++) { bl = bl * .7 + (rnd() - .5) * (ostro ? .02 : .16); const i0 = Math.round((k + bl * (ostro ? .15 : .5)) / hz * sr), A = (.8 + rnd() * .4) * (!ostro && rnd() < .08 ? .35 : 1), w = WZ[rnd() * 4 | 0]; for (let i = 0; i < dl; i++) d[((i0 + i) % n + n) % n] += w[i] * A; }
    if (ostro) { let l = 0, h = 0; for (let i = 0; i < n; i++) { const w = rnd() - .5; l += (w - l) * .45; h += (l - h) * .10; d[i] += (l - h) * .55; } } let s = 0; for (let i = 0; i < n; i++) s += d[i] * d[i]; const g0 = .16 / Math.sqrt(s / n); for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * g0 * 1.2); return b;
  }
  function dzwiek(dt) {
    const gra = trzyma && !pauza; if (gra && !SI && AC && DZW.mam) { const B = DZW.B; B.kosa_wolno = B.kosa_wolno || Object.assign(silnikB(44, 3.1), { moc: 1 }); B.kosa_wys = B.kosa_wys || Object.assign(silnikB(212, 4.3, true), { moc: 1 }); B.kosa_gaz = B.kosa_gaz || B.kosa_wys; SI = { a: DZW.petla('kosa_wolno'), b: DZW.petla('kosa_gaz'), c: DZW.petla('kosa_wys') }; if (!SI.a || !SI.b || !SI.c) { SI = null; return; } SI.ma = rowno(B.kosa_wolno); SI.mb = rowno(B.kosa_gaz); SI.a.f.frequency.value = 5200; SI.b.f.type = 'highpass'; SI.b.f.frequency.value = 1500; SI.c.f.frequency.value = 7500; SI.w = 0; } if (!SI) return;
    if (!gra) { SI.a.koniec(.4); SI.b.koniec(.4); SI.c.koniec(.4); SI = null; return; } const ci = LUDNOSC.mowi ? .45 : 1, na = DZW.na;
    // wysoki dwusuw: ton niesie warstwa c (212 zapłonów na sekundę przy pełnym gazie), nagranie b daje tylko chrypę na wierzchu; w trawie silnik lekko przysiada, luzem wyje wyżej
    SI.w += ((glT > 0 ? 0 : 1) - SI.w) * Math.min(1, dt * 7); const tw = (.40 + .54 * obr + .06 * SI.w * obr) * (1 + .007 * sin(czas * 6.3) + .004 * sin(czas * 17)), gz = gl(.12, .7, obr);
    na(SI.a.a.gain, (1 - obr) ** 1.5 * .72 * SI.ma * ci, .05); na(SI.c.a.gain, gz * .62 * ci, .05); na(SI.b.a.gain, gz * .6 * SI.mb * ci, .05); na(SI.a.s.playbackRate, 1.35 + obr * 1.2, .05); na(SI.c.s.playbackRate, tw, .05); na(SI.b.s.playbackRate, .75 + .75 * tw, .07);
  }

  // ---------- łąka ----------
  function gospodarz(m) { const [x, z] = xz(m, ...m.f), p = O.p; p.x = x; p.z = z; p.y = naziemia(x, z, 1e4); const h = Math.atan2(m.x - x, m.z - z); p.h = p.h0 = h; const [nx, nz] = [x + cos(h) * 1.15 + sin(h) * .5, z - sin(h) * 1.15 + cos(h) * .5]; gdzieN = { x: nx, z: nz, y: naziemia(nx, nz, 1e4), h: h + .35 }; odlozNarz(); }
  function rozstaw(n) {
    tu = n; const m = MJ[n]; zasiej(n, st.kos?.m === n ? st.kos.c : ''); if (st.kos?.m !== n) { gC.array.fill(-99); sciete = N; } gC.needsUpdate = true; traw.visible = true; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => { const [x, z] = xz(m, a * (m.w / 2 + .12), b * (m.d / 2 + .12)), q = pal.children[i]; q.position.set(x, teren(x, z), z); q.rotation.set(.04 * sin(i * 5), i * 1.7, .05 * cos(i * 3)); }); pal.visible = true; gospodarz(m); proba = 2; TRAWA.odswiez(m.x, m.z, 12);
  }
  function zwin() { tu = -1; traw.visible = pal.visible = narz.visible = false; }
  function odlozNarz() { trzyma = gaz = false; obr = 0; tarcz.visible = false; if (narz.parent !== scena) scena.add(narz); const h = gdzieN.h, dx = sin(h), dz = cos(h), y0 = teren(gdzieN.x - dx * .9, gdzieN.z - dz * .9), y1 = teren(gdzieN.x + dx * .9, gdzieN.z + dz * .9); narz.position.set(gdzieN.x - dx * .9, y0 + .115, gdzieN.z - dz * .9); narz.rotation.set(0, 0, 0); X1.set(dx, (y1 - y0 - .06) / 1.8, dz).normalize(); poloz(X1, GORA); narz.rotateZ(.25); }
  const X1 = new V(), Y1 = new V(), Z1 = new V(), GORA = new V(0, 1, 0), mB = new THREE.Matrix4(); const poloz = (d, up) => { Z1.copy(d).normalize(); Y1.copy(up).addScaledVector(Z1, -up.dot(Z1)).normalize(); X1.crossVectors(Y1, Z1); narz.quaternion.setFromRotationMatrix(mB.makeBasis(X1, Y1, Z1)); };
  const czynny = () => tu >= 0 && (DOBA.noc <= .45 || trzyma || st.kos?.e === 3 && O.p.d < 60), widacN = () => trzyma || czynny();

  // ---------- telefon od gospodarza ----------
  function zadzwon(test) {
    if (test && st.kos) return FABULA.mysl('Jedno koszenie już czeka. Najpierw tamto.', 3); const raz = !st.kosN && !st.kosR;
    const ok = TELEFON.dzwon({ kto: KTO, l: raz ? TEL.raz : TEL.dalej, po: przyjmij, nie() { st.kosT = st.czas + 24; FABULA.mysl('Innym razem.', 2.5); }, brak() { st.kosT = st.czas + 2.5; FABULA.mysl('Nieodebrane. Jak ważne, to zadzwoni jeszcze raz.', 4); } }); return ok;
  }
  function przyjmij() { const L = [0, 1, 2].filter(i => i !== st.kosO), m = L[rnd() * L.length | 0]; if (tu >= 0) zwin(); const s = MJ[st.kosO]; st.kos = { m, e: 1, c: '' }; st.kosR = 1; if (s) TRAWA.odswiez(s.x, s.z, 12); TRAWA.odswiez(MJ[m].x, MJ[m].z, 12); krzyk('Robota: koszenie', 'Łąka jest zaznaczona na mapie. 200 zł.'); }

  // ---------- rozmowa na łące ----------
  function gadaj() {
    if (O.dalej()) return; const k = st.kos; if (!k) return O.gadaj([['g', ZAPO]]);
    if (k.e === 1) return O.gadaj(st.kosN ? POW[1] : POW[0], () => { if (st.kos) st.kos.e = 2; });
    if (k.e === 2) return O.gadaj([['g', sciete < N * .05 ? BIERZ : PAL]]);
    O.gadaj([['g', ZAP], ['g', KASA], ['ja', DZIEKI], ['g', ZAPO]], zaplata);
  }
  function zaplata() { if (!st.kos || st.kos.e !== 3) return; if (trzyma) odlozNarz(); st.zl += STAWKA; st.kosO = st.kos.m; st.kosN = (st.kosN || 0) + 1; st.kos = null; st.kosT = st.czas + PRZERWA + rnd() * 8; SFX.kasa(); krzyk('+' + STAWKA + ' zł', 'Łąka skoszona. Jak odrośnie, gospodarz zadzwoni.'); zapiszGre(); }
  function wez() { if (st.kos.e === 1) return gadaj(); if (MARKET.reka) MARKET.schowaj(); if (TELEFON.S.stan === 'patrz') TELEFON.przerwij(); trzyma = true; czl.obj.add(narz); obr = 0; faza = 0; pochyl = 1; DZW.kopka?.(); }
  let pochyl = 0;
  function koniecKoszenia() { const C = gC.array, t0 = GRAF.uT.value; for (let i = 0; i < N; i++) if (C[i * 2] > 1e8) C[i * 2] = t0 + rnd() * .5; sciete = N; gC.needsUpdate = true; /* ostatnie źdźbła kładą się same */ st.kos.e = 3; st.kos.c = kod(); gaz = false; krzyk('Skoszone!', 'Gospodarz czeka z pieniędzmi.'); if (O.p.c.obj.visible && !LUDNOSC.mowi) LUDNOSC.powiedz(O.p, ZAG3[0]); }

  // ---------- ręce i podkaszarka ----------
  const mI = new THREE.Matrix4(), T = new V(), H = new V(), t1 = new V(), t2 = new V(), t3 = new V(), of = { L: new V(), P: new V() }, ost0 = { x: 0, z: 0 };
  const kierunek = () => g.h - mysz.x, wah = () => sin(faza) * .52 * gl(.1, .7, obr);
  function glowica() { const h = kierunek() + wah(); return [g.x + sin(h) * 1.58, g.z + cos(h) * 1.58, h]; }
  function poza() {
    if (!trzyma) return; const c = czl.c, od = LUDZIE.OD, k = kam.matrixWorld.elements, h = kierunek(), fx = sin(h), fz = cos(h), rx = -fz, rz = fx; mI.copy(czl.obj.matrixWorld).invert(); const ex = k[12], ey = k[13], ez = k[14], w = wah(), hh = h + w, [gx, gz] = [ex + sin(hh) * 1.50, ez + cos(hh) * 1.50], gy = teren(gx, gz), kol = sin(czas * 1.7) * .004 + (obr > .2 ? sin(czas * 97) * .0012 : 0);
    T.set(ex + rx * .25 - fx * .06, ey - .47 + kol + sin(g.kr * PI * 4) * .008, ez + rz * .25 - fz * .06); H.set(gx, gy + .125 + (1 - gl(0, .6, obr)) * .10 + kol, gz); T.applyMatrix4(mI); H.applyMatrix4(mI); t1.subVectors(H, T).normalize(); narz.position.copy(H).addScaledVector(t1, -DLUG + .02); t3.set(0, 1, 0).transformDirection(mI); poloz(t1, t3); narz.rotateZ(-w * .25);
    const us = (n, x) => { for (let i = 0; i < x.length; i++) c[od[n] + i] = x[i]; };
    for (const [n, s] of [['L', 1], ['P', -1]]) { t2.set(s * .2010, .290, .320).applyQuaternion(narz.quaternion).add(narz.position); us('r' + n, [t2.x - of[n].x, t2.y - of[n].y, t2.z - of[n].z]); t2.set(s * -.03, .88, -.47).applyQuaternion(narz.quaternion); us('u' + n, [t2.x, t2.y, t2.z, 1]); us('l' + n, [s, -.75, -.35]); us('c' + n, [1.12]); us('d' + n, [0, 0, 0]); } c[od.kl + 1] += w * .25; c[od.led + 1] += w * .12;
  }
  function wRece() { if (!trzyma) return; for (const n of ['L', 'P']) czl.chwyt(n, of[n], .070, .036).sub(czl.p[LUDZIE.NR['dlon' + n]]); }

  // ---------- co klatkę ----------
  function krok(dt) {
    if (!gotowe) return; const k = st.kos, m = k ? MJ[k.m] : MJ[tu], d = m ? Math.hypot(g.x - m.x, g.z - m.z) : 1e9; if (k && tu !== k.m && d < 260) rozstaw(k.m); else if (tu >= 0 && d > 330) { if (k) k.c = kod(); zwin(); } if (tu < 0 && O.p.c.obj.visible) O.krok(dt, -1); if (!k) st.kosT ??= st.fab >= 3 ? st.czas + 2 : undefined;
    if (tu >= 0) {
      O.krok(dt); narz.visible = widacN(); const p = O.p; { const a = d < 90; pal.children.forEach(q => q.traverse(o => { if (o.isMesh) o.castShadow = a; })); }
      if (trzyma) {
        if (!g.pieszo || g.gleba > 0 || d > 24 || FABULA.blok) { const z = d > 24; odlozNarz(); if (g.pieszo && z) FABULA.mysl('Podkaszarka zostaje na łące.', 3); }
        else {
          if (pochyl > 0) { pochyl -= dt * 1.6; if (mysz.y > -.40) mysz.y += (-.42 - mysz.y) * Math.min(1, dt * 5); } nogi -= dt; const chce = gaz && !pauza && nogi <= 0 ? 1 : 0; obr += (chce - obr) * Math.min(1, dt * (chce ? 5 : 3.2)); if (obr > .1) faza += dt * 6.4 * obr; glT -= dt; const kreci = obr > .55; tarcz.visible = kreci; zylka.visible = !kreci; if (!kreci) zylka.rotation.y += obr * dt * 60;
          if (kreci) { const [x, z, h] = glowica(), bok = h + (cos(faza) > 0 ? PI / 2 : -PI / 2); if (Math.hypot(x - p.x, z - p.z) < .75 && p.c.obj.visible) { nogi = 1.1; LUDNOSC.powiedz(p, NOGI); } else if (k && k.e < 3) { const n = tnij(x, z, bok), y = teren(x, z); if (n) { glT = .12; wych += n; const s = Math.min(6, wych * .9 | 0); if (s) { sypnij(x, y, z, bok, s); wych = 0; } } if (sciete >= N * DOSC) koniecKoszenia(); } else if (rnd() < dt * 12) sypnij(x, teren(x, z), z, bok, 1); }
        }
      }
      if (brud && k && (zapisT -= dt) < 0) { zapisT = 2; brud = false; if (k.e < 3) k.c = kod(); } scinki(dt);
    } dzwiek(dt);
    if (!k && (proba -= dt) < 0) { proba = 1.5; const h = DOBA.h; if (st.kosT !== undefined && st.czas >= st.kosT && st.fab >= 3 && h > 7.5 && h < 17.5 && TELEFON.odstep() && TELEFON.wolne() && abs(g.v) < 30) zadzwon(); }
  }
  // ---------- start i zapis ----------
  const AK = [];
  function start() {
    if (gotowe) return; budujTrawe(); budujPaliki(); budujNarz(); budujScinki();
    O = OBSLUGA({ typ: 'chlop', zi: 41.7, wz: { g: 'm6', c: 'kaszkiet', z: 'sumiaste', w: 'jez+' }, rola: 'gospodarz', n: KTO, x: MJ[0].x, z: MJ[0].z, h: 0, s: 1.02, wolaj: 11, czynne: () => czynny(), zagaduje: () => !st.kos ? [ZAPO] : st.kos.e === 3 ? ZAG3 : trzyma && sciete > N * .03 ? ZAGK : [BIERZ], poza(p, c, R) { const t = p.t; R.stoj(c, t, { los: p.los, chwiej: .6 }); if (O.rozm || p.mow > 0) c.cel({ rP: [-.32 - .06 * sin(t * 2.4), 1.16 + .09 * sin(t * 2.9), .34], lP: [-1, -.5, -.3], cP: [.5] }); else if (sin(t * .23 + 1) > .55) c.cel({ rL: [.21, 1.02, .10], lL: [1, .1, -.7], nL: [.18, .085, .02] }); } });
    AK.push({ p: () => ({ x: O.p.x, y: O.p.y + 1.25, z: O.p.z }), s: [.5, .75], r: 3.2, waz: -.3, ok: () => O.p.c.obj.visible, t: () => O.rozm ? 'Dalej' : st.kos?.e === 3 ? 'Odbierz 200 zł' : 'Pogadaj z gospodarzem', f: gadaj }, { p: () => ({ x: gdzieN.x, y: gdzieN.y + .12, z: gdzieN.z }), s: [.75, .35], r: 2.9, ok: () => !trzyma && narz.visible && !!st.kos && st.kos.e < 3, t: () => 'Weź podkaszarkę', f: wez }, { p: () => ({ x: gdzieN.x, y: gdzieN.y + .12, z: gdzieN.z }), s: [.6, .35], r: 2.9, ok: () => trzyma && !gaz, t: () => 'Odłóż podkaszarkę', f: odlozNarz });
    MJ.forEach((m, i) => { MIEJSCA['laka' + i] = { n: 'Łąka ' + (i + 1), x: xz(m, ...m.f)[0], z: xz(m, ...m.f)[1] }; }); gotowe = true;
  }
  function wczytaj() { if (!gotowe) return; if (trzyma) odlozNarz(); zwin(); O.stop(); proba = 6; for (const m of MJ) TRAWA.odswiez(m.x, m.z, 12); }
  const proc = () => Math.min(100, Math.round(sciete / N / DOSC * 100));
  return { start, krok, poza, wRece, wczytaj, wPolu, zadzwon, MJ, xz, akcje: AK, blisko: () => gotowe && tu >= 0 && Math.hypot(g.x - MJ[tu].x, g.z - MJ[tu].z) < 30, punkty: () => st.kos ? [{ t: 'trawa', x: MJ[st.kos.m].x, z: MJ[st.kos.m].z }] : [], gaz(d) { gaz = d && trzyma; },
    podp: () => trzyma ? [['Klik', st.kos?.e === 3 ? 'Skoszone. Oddaj podkaszarkę gospodarzowi' : 'Trzymaj, żeby kosić. Skoszone: ' + proc() + '%']] : [],
    opis: () => !st.kos ? '' : st.kos.e === 3 ? 'ODBIERZ' : st.kos.e === 2 && N && tu === st.kos.m ? proc() + '%' : 'NA MAPIE',
    cel: () => { const k = st.kos; return !k ? '' : k.e === 3 ? 'Odebrać od gospodarza 200 zł za koszenie. ' : 'Skosić łąkę gospodarza, jest zaznaczona na mapie. 200 zł. '; }, get trzyma() { return trzyma; }, get kosi() { return trzyma && obr > .3; }, get tu() { return tu; }, get N() { return N; }, get sciete() { return sciete; }, get O() { return O; }, get narz() { return narz; }, _tnij: tnij };
})();
