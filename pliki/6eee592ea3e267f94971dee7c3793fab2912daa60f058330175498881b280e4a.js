'use strict';
// Menu startowe, menu pod Esc i ustawienia.
const MENU = (() => {
  const KU = 'letownia-ust', U = { glos: 80, mysz: 100 }, Q = { czulosc: 1 }; let zPauzy = false;
  try { const o = JSON.parse(localStorage.getItem(KU)); for (const k in U) if (Number.isFinite(o?.[k])) U[k] = o[k]; } catch (e) { }
  function zastosuj() { Q.czulosc = U.mysz / 100; if (AC?.out) { AC.out.gain.value = U.glos / 100 * .875; AC.mowa.gain.value = U.glos / 100; } for (const [i, k] of [['uGlos', 'glos'], ['uMysz', 'mysz']]) { $(i).value = U[k]; $(i + 'T').textContent = U[k] + '%'; } }
  for (const [i, k] of [['uGlos', 'glos'], ['uMysz', 'mysz']]) $(i).oninput = e => { U[k] = +e.target.value; zastosuj(); try { localStorage.setItem(KU, JSON.stringify(U)); } catch (x) { } };
  const pelny = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) { } };
  document.addEventListener('fullscreenchange', () => { $('uPelny').textContent = document.fullscreenElement ? 'Wyłącz' : 'Włącz'; }); $('uPelny').onclick = pelny;
  const pod = i => { zPauzy = trwa; okno(i); }, wstecz = () => zPauzy && trwa ? okno('pauzaMenu') : zamknij();
  function pytaj(t, o, tak, f) { zPauzy = trwa; $('pyT').textContent = t; $('pyO').textContent = o; $('pyTak').textContent = tak; $('pyTak').onclick = f; okno('pytanie'); }
  const wyjdz = () => trwa ? pytaj('Wyjść z gry?', 'Wszystko od ostatniego zapisu przepadnie. Gra zapisuje się, gdy śpisz w swoim domu.', 'Wychodzę', () => window.close()) : window.close();
  const nowa = () => odczytaj() ? pytaj('Zacząć od nowa?', 'Zapisana gra zostanie zastąpiona przy pierwszym zapisie nowej.', 'Zaczynam', () => wejdz(null)) : wejdz(null);
  function pokaz() { const z = odczytaj(); $('mWcz').disabled = !z; $('mWcz').textContent = 'Wczytaj grę'; $('mInfo').textContent = z ? '' : 'Nie ma jeszcze zapisanej gry. Zapisuje się, gdy śpisz w swoim domu.'; }
  // aktualizacja przez internet: pobiera się sama w tle, a włącza dopiero po kliknięciu w menu albo przy następnym uruchomieniu
  function aktual(s) {
    if (!s) return; const MB = b => (b / 1e6).toLocaleString('pl-PL', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), b = $('mAktB'); let t = ''; b.hidden = true;
    if (s.faza === 'pobiera') t = `Pobieram aktualizację ${s.v}: ${MB(s.mam)} z ${MB(s.razem)} MB`; else if (s.faza === 'gotowa') { t = `Jest nowa wersja ${s.v}.` + (s.opis ? ' ' + s.opis : ''); b.textContent = 'Zaktualizuj'; b.hidden = false; b.onclick = () => { b.disabled = true; b.textContent = 'Aktualizuję…'; PROGRAM.akt.wlacz(); }; } else if (s.faza === 'instalka') t = `Jest nowa wersja ${s.v}, ale do niej potrzebna jest nowa instalka.`; else if (s.nowosci) { t = `Co nowego w ${s.wersja}: ${s.nowosci}`; b.textContent = 'OK'; b.hidden = false; b.onclick = () => { PROGRAM.akt.czytane(); $('mAkt').hidden = true; }; }
    $('mAktT').textContent = t; $('mAkt').hidden = !t; $('mWer').textContent = 'Wersja ' + s.wersja;
  }
  function gotowe() { $('ladT').hidden = true; $('mBtn').hidden = false; zastosuj(); pokaz(); zamek(); const A = window.PROGRAM?.akt; if (A) { aktual(A.stan()); A.sluchaj(aktual); PROGRAM.dziala(); } }
  // hasło do gry (tylko w wersji dla graczy): w plikach jest sam skrót; po zmianie skrótu gra pyta każdego od nowa
  const HS = { s: 'e805830f684b2283e464f55f167c0889', h: '6ca228cbdc4f233a9a1eddf1a85539a5cdd1c30065a7416628af4ea5925620a2', n: 300000 }, KH = 'letownia-haslo'; Q.zam = false;
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  async function skrot(t) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(t.trim().toLowerCase()), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new Uint8Array(HS.s.match(/../g).map(x => parseInt(x, 16))), iterations: HS.n }, k, 256)); }
  function zamek() { let b = ''; try { b = localStorage.getItem(KH) || ''; } catch (e) { } Q.zam = window.GRACZ && b !== HS.h; $('mBtn').classList.toggle('zam', Q.zam); $('mHas').hidden = !Q.zam; if (Q.zam) $('mHasI').focus(); }
  $('mHas').onsubmit = async e => { e.preventDefault(); const i = $('mHasI'), b = $('mHasB'); if (!i.value.trim() || b.disabled) return i.focus(); b.disabled = true; let ok = false; try { ok = await skrot(i.value) === HS.h; } catch (x) { console.error('hasło', x); } b.disabled = false;
    if (!ok) { $('mHasE').textContent = 'Złe hasło. Spróbuj jeszcze raz.'; i.select(); return; } try { localStorage.setItem(KH, HS.h); } catch (x) { } Q.zam = false; $('mHasE').textContent = ''; i.value = ''; $('mBtn').classList.remove('zam'); $('mHas').hidden = true; ($('mWcz').disabled ? $('mNowa') : $('mWcz')).focus({ focusVisible: false }); };
  // Esc zawsze robi jeden krok wstecz: okno, potem menu, potem gra
  function esc(o) { if (!$('intro').hidden) return FABULA.introDalej(); if (!trwa) return o ? zamknij() : 0; if (o === 'list') return FABULA.zamkList(); if (o === 'gazeta') return FABULA.zamkGaz(); if (o === 'ogl') { zamknij(); return KURY.poOgl(); } if (o === 'pauzaMenu') return zamknij(); if (['ustawienia', 'klawisze', 'poradnik', 'pytanie'].includes(o)) return wstecz(); if (o) return zamknij(); if (!FABULA.blok) okno('pauzaMenu'); }
  $('mNowa').onclick = nowa; $('mWcz').onclick = () => { const z = odczytaj(); if (z) wejdz(z); else pokaz(); }; $('introOk').onclick = () => FABULA.introDalej(); $('gazOk').onclick = () => FABULA.zamkGaz(); $('listOk').onclick = () => FABULA.zamkList(); $('pWroc').onclick = zamknij;
  for (const [b, i] of [['mUst', 'ustawienia'], ['pUst', 'ustawienia'], ['mKla', 'klawisze'], ['pKla', 'klawisze'], ['mPor', 'poradnik'], ['pPor', 'poradnik']]) $(b).onclick = () => pod(i); for (const [b, i] of [['pMap', 'mapa'], ['pPle', 'plecak'], ['pGar', 'garaz']]) $(b).onclick = () => okno(i);
  $('pMenu').onclick = () => pytaj('Wrócić do menu głównego?', 'Wszystko od ostatniego zapisu przepadnie. Gra zapisuje się, gdy śpisz w swoim domu.', 'Do menu', doMenu); for (const b of ['mWyj', 'pWyj']) { $(b).hidden = !window.PROGRAM; $(b).onclick = wyjdz; }
  document.querySelectorAll('[data-wstecz]').forEach(b => b.onclick = wstecz);
  return Object.assign(Q, { esc, pokaz, gotowe, zastosuj });
})();
