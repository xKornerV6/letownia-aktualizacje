'use strict';
// Jazda auta liczona osobno dla przedniej i tylnej osi. Napędzane koła mają własną prędkość: mogą buksować i stanąć na ręcznym.
// Opona ma jeden uciąg na wszystko: im szybciej koło kręci się w miejscu, tym mniej trzyma na boki. Z tego bierze się drift:
// tył buksuje i pcha tam, gdzie patrzy maska, a przód jedzie na kontrze i pilnuje kąta.
// Układ jak w grze: przód (sin h, cos h), lewo (cos h, -sin h); dodatni skręt i obrót = w lewo.
const FIZYKA = (() => {
  const { abs, sign, sin, cos, atan, atan2, hypot, min, max, sqrt } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v, G = 9.8, mix = (a, b, t) => a + (b - a) * t, gl = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  // uciąg opony od poślizgu (1 = szczyt): rośnie, potem opona puszcza i zostaje kr (0..1)
  const krzywa = (x, kr) => x < 1 ? x * (1.5 - .5 * x * x) : kr + (1 - kr) / (1 + (x - 1) * .9);
  // opony: p, t: uciąg przodu i tyłu, st: sztywność tyłu, kr: ile zostaje po zerwaniu
  const OPONY = [{ p: 1, t: 1.17, st: 1.36, kr: .84 }, { p: 1, t: 1.17, st: 1.36, kr: .86 }, { p: 1.06, t: .90, st: 1.22, kr: .95 }, { p: 1, t: 1.14, st: 1.30, kr: .92 }];
  // styl driftu: mx największy kąt, do którego dokręca się sama kierownica; tempo zmian kąta (rad/s): do środka, gaz bez kierownicy, kontra, bez gazu; ob: o ile szybciej od auta kręcą się koła; zam: skręt kół
  const DRIFT = { R: { mx: .80, up: .95, ng: .10, ko: 1.9, bg: 1.0, ob: .85, zam: .98 }, 4: { mx: .68, up: .80, ng: .20, ko: 1.8, bg: 1.0, ob: .60, zam: .90 }, F: { mx: .46, up: .45, ng: .38, ko: 1.6, bg: .55, ob: .25, zam: .80 } };
  const ZWYKLE = { R: { mx: .22, up: .12, ng: .75, ko: 1.8, bg: 1.6, ob: .30, zam: .62 }, 4: { mx: .16, up: .10, ng: 1.0, ko: 1.8, bg: 1.7, ob: .25, zam: .62 }, F: { mx: .12, up: .10, ng: 1.2, ko: 1.8, bg: 1.6, ob: .20, zam: .62 } };
  // wolny drift (do ok. 30 km/h) prowadzi gracz: mx, ng, bg, ko jak wyżej, ale auto samo prawie się nie prostuje; sam: ile koła same idą za kierunkiem jazdy, sk: ile dokłada kierownica, om: resztka pomocy przy obrocie
  const WOLNY = { R: { mx: 1.12, ng: .04, bg: .22, ko: 1.5, sam: .85, sk: 0.24, om: 1.0 }, 4: { mx: .95, ng: .08, bg: .25, ko: 1.5, sam: .85, sk: 0.24, om: 1.0 }, F: { mx: .85, ng: .16, bg: .22, ko: 1.4, sam: .72, sk: .46, om: .9 } };
  const S = { be: 0, sk: 0, pt: 0, pp: 0, kt: 0, kp: 0 };
  // klawisz to nie kierownica: im szybciej, tym wolniej ręce skręcają; kontra i powrót do środka są szybkie
  function skret(o, sk, dt) { const r = sk ? sk * o.st < 0 || abs(S.be) > .12 ? 8.5 : 3.8 - 1.7 * lim((abs(o.v) - 9) / 22, 0, 1) : 5; o.st += lim(sk - o.st, -dt * r, dt * r); }

  // bączek: gaz z ręcznym na postoju zrywa koła, a skręt obraca auto prawie w miejscu; ręczny można potem puścić, kręci się, dopóki trzyma się gaz i skręt.
  // pi: punkt, wokół którego auto się obraca (część drogi od środka do przedniej osi, ujemna do tylnej), om: rad/s; tylny napęd zarzuca tyłem wokół przodu, przedni ciągnie nos wokół tyłu
  const BACZEK = { R: { pi: .92, om: 2.75 }, 4: { pi: .40, om: 2.55 }, F: { pi: -.80, om: 1.95 } };
  function baczek(o, D, w, dt, typ, dri) {
    const s = sin(o.h), c = cos(o.h); let vf = o.vx * s + o.vz * c, vl = o.vx * c - o.vz * s; const v = hypot(vf, vl), kr = abs(w.sk) > .3 ? sign(w.sk) : 0; o.baC = max(0, (o.baC || 0) - dt);
    if (!(w.gaz > 0) || o.baC > 0) o.ba = 0; else if (o.ba) { if (w.rec) o.bz = kr; else if (!o.bz || kr !== o.bz) o.ba = 0; if (v > 7.5) o.ba = 0; } else if (w.rec && v < 4 && vf > -1.5) { o.ba = 1; o.bz = kr; }
    if (!o.ba) return false; const B = BACZEK[typ], pi = B.pi * (B.pi > 0 ? D.zp : -D.zt), cel = o.bz * B.om * lim(.62 + w.sil * .055, .80, 1.12) * (dri ? 1.10 : 1) * lim(w.mi + .12, .8, 1);
    o.om += (cel - o.om) * min(1, dt * (o.bz ? 2.4 : 5)); vf += ((o.bz ? .75 : 0) + lim(w.a0 || 0, -3, 3) * .12 - vf) * min(1, dt * 3.5); vl += (-o.om * pi - vl) * min(1, dt * 7); o.h += o.om * dt; { const s1 = sin(o.h), c1 = cos(o.h); o.vx = vf * s1 + vl * c1; o.vz = vf * c1 - vl * s1; } // prędkość obraca się razem z autem
    const k = min(12.5, (D.bieg?.[1] || 13) * .92); o.kt = typ === 'F' ? 0 : (o.kt || 0) + (k - (o.kt || 0)) * min(1, dt * 6); o.kp = typ === 'R' ? abs(vf) : (o.kp || 0) + (k - (o.kp || 0)) * min(1, dt * 6); o.kb = o.kn = o.dz = o.ax = o.fr = 0; o.de = o.bz * .5; o.dr = o.om;
    S.sk = o.de; S.be = 0; S.pt = typ === 'F' ? .25 * abs(o.bz) : typ === '4' ? .75 : 1; S.pp = typ === 'R' ? .1 * abs(o.bz) : typ === '4' ? .6 : 1; S.kt = o.kt; S.kp = o.kp; return true;
  }

  // o: { h, om, vx, vz } w świecie, dokładane: kt, kp prędkość kół tylnych i przednich, kb pilnowany kąt boku, dr obrót kierunku jazdy
  // w: { sk -1..1, mi, a: przyspieszenie wzdłuż bez liczenia kół (ruszanie, cofanie, hamowanie), a0: same opory i pochyłość, gaz: 0..1, sil: siła przy ruszaniu, moc, trak: ile auto przenosi na prostej, ham, rec: ręczny, cof: cofanie }
  function krok(o, D, w, dt) {
    const a = D.zp, b = -D.zt, L = a + b, op = D.tun?.opony || 0, dri = op === 2, O = OPONY[op], typ = D.naped === 'F' ? 'F' : D.naped === '4' ? '4' : 'R', Y = (dri ? DRIFT : ZWYKLE)[typ], tO = dri ? typ === 'F' ? .62 : typ === '4' ? .86 : O.t : O.t, mi = w.mi, N = 6, d = dt / N, hs = .50 + (D.wys || 0) * .3, k2 = a * b * (.88 + .10 * (D.mas || 1)), F = typ === 'F' ? 1 : typ === '4' ? dri ? .24 : .42 : 0, MK = .075;
    if (w.hol) o.ba = 0; else if (baczek(o, D, w, dt, typ, dri)) return S; // z przyczepką nie da się kręcić w miejscu
    let pt = 0, pp = 0; { const q = o.vx * sin(o.h) + o.vz * cos(o.h); o.kt ??= q; o.kp ??= q; } o.kb ??= 0; o.dr ??= 0; o.ax ??= 0;
    for (let i = 0; i < N; i++) {
      const s = sin(o.h), c = cos(o.h); let vf = o.vx * s + o.vz * c, vl = o.vx * c - o.vz * s; const v = hypot(vf, vl), av = abs(vf), be = v > 2.5 && vf > -1 ? atan2(vl, max(vf, .5)) : 0, ab = abs(be);
      // docisk osi: przy gazie siada tył, przy hamowaniu przód
      const ax = lim(o.ax, -11, 11), Nf = max(1.2, G * b / L - ax * hs / L), Nr = max(1.2, G * a / L + max(ax, dri ? -2.4 : -1.6) * hs / L), Uf = mi * O.p * Nf, Ur = mi * tO * Nr, Sr = .14 * tO / O.st, Sf = .14;
      const jed = w.gaz > 0 && vf > 1.5 && !w.rec, jdP = w.gaz > 0 && vf > 1.5; let wb = (dri ? gl(.07, .19, ab) : gl(.13, .28, ab)) * gl(3, 6, v) * (1 - gl(1.25, 1.5, ab)), dz = o.dz = w.rec || jed && ab > .12 ? 1 : ab < .05 ? 0 : o.dz || 0, sz = dri && dz ? gl(8, 14, v) : 1, W = WOLNY[typ]; // wb: 0 zwykła jazda, 1 bok; sz: 0 wolno, prowadzi gracz, 1 szybko, ręce pomagają; dz: gracz sam zerwał tył, ręcznym albo gazem
      if (dri) wb = mix(gl(.07, .19, ab) * gl(1.6, 3.4, v) * (1 - gl(1.5, 1.8, ab)), wb, sz);

      // ---- kierowca: w zwykłej jeździe skręca tyle, ile przód udźwignie; w boku prowadzi koła za kierunkiem jazdy i pilnuje kąta ----
      const mxS = min(.60, atan(L * mi * G * (dri && !jed ? .84 : .98) / max(v * v, 4)) + (dri ? jed ? .15 : .085 : .105)), zf = atan2(vl + a * o.om, max(vf, .8)), yr = vl - b * o.om;
      let de = w.sk * (w.rec ? max(mxS, .36) : mxS) + lim(be, -.75, .75) * lim((ab - .05) / .10, 0, 1) * (w.rec ? .5 : .92);
      if (!w.rec && vf > 5) { const ot = w.sk * mi * G * (dri ? .84 : .93) / v; de += lim(.26 * (ot - o.om), -.16, .16) * gl(5, 10, v) * (dri && jed ? 1 - .7 * abs(w.sk) : 1); } // ręce pilnują, żeby auto skręcało równo, a nie falami
      if (w.rec || wb < .35) { o.kb = be; o.kn = 0; } else {
        const z = sign(o.kb) || 1, do_ = -w.sk * z, w0 = do_ < -.15 || !jed ? abs(o.kb) : max(abs(o.kb), be * z); o.kn = do_ < -.15 ? min(1, (o.kn || 0) + d * 2.4) : max(0, (o.kn || 0) - d * 4); const t = do_ > .15 ? (w0 < mix(W.mx, Y.mx, sz) ? Y.up * do_ * (jed ? 1 : -.35) : -.5) : do_ < -.15 ? -mix(W.ko, Y.ko, sz) * do_ * do_ * mix(.30, 1.15, o.kn) : jed ? -mix(W.ng, Y.ng, sz) : -mix(W.bg, Y.bg, sz); const za = do_ > .15 ? .30 : .16 + .30 * o.kn; o.kb = lim(z * max(0, w0 + t * d), be - za, be + za); }
      if (wb && !w.rec) { const ot = o.dr + 3.6 * (be - o.kb), q = lim((o.fr || 0) * b / (a * max(.5, cos(o.de || 0)) * Uf), -.95, .95), of = Sf * (q * .67 + q * q * q * .33) + .30 * (ot - o.om); de = mix(de, mix(zf * mix(W.sam, 1.03, gl(.55, .95, ab)) + w.sk * W.sk * (w.sk * be < 0 ? 1 - .97 * gl(.20, .62, ab) : 1) + lim(.10 * (ot - o.om), -.10, .10), zf + lim(of, -Sf * 1.5, Sf * 1.5), sz), wb); }
      de = lim(de, -Y.zam, Y.zam); const sd = sin(de), cd = cos(de), yf = vl + a * o.om, wl = -sd * vf + cd * yf, wd = cd * vf + sd * yf;

      // ---- silnik i koła ----
      const pro = 1 - gl(.05, .16, abs(yr) / max(av, 2.6)), Uxr = mix(Ur, max(Ur, (w.trak || 0) * (1 - F) * 1.06), pro), Uxf = mix(Uf, max(Uf, (w.trak || 0) * F * 1.06), pro);
      const osla = max(pro * (dri ? 1 - .75 * abs(w.sk) : 1), dri ? 0 : .55 * (1 - wb)); // na prostej noga nie zrywa kół, w boku trzyma je na obrotach
      const naped = (uz, U, k, vx) => { let q = uz * min(w.sil, w.moc / max(abs(k), 3)) * w.gaz * (1 + MK * osla); q = mix(q, min(q, U * .985), osla); const mk = vx + (Y.ob * v + 2.2); return k > mk ? min(q, U * .5) * lim(1 - (k - mk) / 2, 0, 1) : q; };
      const hf = w.ham * .66 / Uf, hr = w.ham * (dri ? .24 : .22) / Ur, bh = h => sqrt(1 - lim(h, 0, .8) ** 2);
      // poślizg liczony razem wzdłuż i w bok: x, y to siły na jednostkę masy, nk to nowa prędkość koła
      const opona = (U, Ux, sp, kr, vx, vy, k, Q, stoi) => { const r = max(abs(vx), abs(k), 2.6), sx = (k - vx) / r, sy = -vy / r, m = hypot(sx, sy) || 1e-9, f = krzywa(m / sp, kr) / m, x = Ux * f * sx, y = U * f * sy; return { x, y, m: m / sp, nk: stoi ? k * max(0, 1 - d * 30) : k + d * (Q - x) / (MK + d * Ux * f / r) }; };
      let T, P;
      if (F < 1) { if (!jed && !w.rec && (abs(o.kt - vf) < .6 || w.ham) || av < 1.5 && !w.rec) o.kt = vf; T = opona(w.rec ? Ur * .68 : Ur * bh(hr), w.rec ? Ur * .68 : Uxr, Sr, O.kr, vf, yr, o.kt, jed ? naped(1 - F, Uxr, o.kt, vf) : 0, w.rec); o.kt = T.nk; }
      else { if (w.rec) o.kt *= max(0, 1 - d * 30); else o.kt += (vf - o.kt) * min(1, d * 25); T = opona(w.rec ? Ur * .68 : Ur * bh(hr), w.rec ? Ur * .68 : Ur, Sr, O.kr, vf, yr, o.kt, 0, w.rec); }
      if (F > 0) { if (!jdP && (abs(o.kp - wd) < .6 || w.ham) || av < 1.5) o.kp = wd; P = opona(Uf * bh(hf), Uxf, Sf, O.kr, wd, wl, o.kp, jdP ? naped(F, Uxf, o.kp, wd) : 0, 0); o.kp = P.nk; } else { o.kp = wd; P = opona(Uf * bh(hf), Uf, Sf, O.kr, wd, wl, wd, 0, 0); }
      // siła boczna nie może w jednym kroku odwrócić ruchu, który hamuje
      const Ff = lim(P.y, -abs(wl) / d * .45, abs(wl) / d * .45), Fr = lim(T.y, -abs(yr) / d * .45, abs(yr) / d * .45);

      // ---- ruch auta ----
      let al; if (w.rec) al = (w.a0 || 0) + (abs(vf) < .4 ? -vf / d * .3 : T.x) + (F && jdP ? P.x * cd : 0); else if (av < 1.5 || !jed) al = w.a * (w.ham ? mix(1, .72, wb) : 1) + (av < 1.5 ? 0 : (F < 1 ? T.x : 0) + (F ? P.x * cd : 0)); else al = (w.a0 || 0) + (F < 1 ? T.x : 0) + (F ? P.x * cd : 0);
      if (jed && vf < 2.5 && w.pch) al = max(al, w.pch); const lat = Ff * cd + Fr + (F && jdP ? P.x * sd : 0), zat = v < .6 && !w.gaz && !w.cof ? 1 : 0;
      vf += (al - Ff * sd) * d; vl += lat * d; o.om += (a * (Ff * cd + (F && jdP ? P.x * sd : 0)) - b * Fr) / k2 * d; o.ax += (al - Ff * sd - o.ax) * min(1, d * 9); o.fr = Fr; o.de = de;
      o.dr = v > 3 ? (lat * cos(be) - (al - Ff * sd) * sin(be)) / v : o.om; // jak szybko skręca kierunek jazdy
      o.om *= 1 - min(1, d * (.45 + (v < 2 ? 3 * (2 - v) : 0) + (w.rec ? (dri ? 2.4 : 2.0) * gl(.6, 1.2, ab) : 0)));
      if (wb && !w.rec) o.om += (o.dr + 3.6 * (be - o.kb) - o.om) * min(1, wb * (dri ? mix(W.om, 4.2, sz) : 1.6) * d); // resztę drobnych ruchów, na które klawisze są za toporne, ręce robią same
      o.om = lim(o.om, -3.6, 3.6);
      if (w.rec && abs(vf) < .25 && abs(vl) < .25 || zat && abs(vf) < .05) { vf = 0; vl *= .6; o.om *= .6; }
      o.vx = vf * s + vl * c; o.vz = vf * c - vl * s; o.h += o.om * d;
      S.sk = de; S.be = v > 2 ? atan2(vl, vf) : 0; pt = max(pt, w.rec ? min(1, v / 5) : lim((T.m - 1.05) * .55, 0, 1)); pp = max(pp, lim((P.m - 1.2) * .55, 0, 1));
    }
    const v = hypot(o.vx, o.vz), q = min(1, v / 4); S.pt = pt * q; S.pp = pp * q; S.kt = o.kt; S.kp = o.kp; return S;
  }
  return { krok, skret, OPONY, S };
})();
if (typeof module !== 'undefined') module.exports = FIZYKA;
