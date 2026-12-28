'use strict';
// Poradnik pod Esc i w menu startowym: co można robić w grze. Po lewej rozdziały, po prawej treść.
// Akapit to napis, lista to tablica; [E] robi klawisz. Rzeczy z trybu dewelopera tu nie trafiają, bo gracze ich nie mają.
const PORADNIK = (() => {
  const T = [
    ['Na start', [
      'Budzisz się na cmentarzu, a obok leży koperta. Podejdź, wyceluj kropką i weź ją klawiszem [E]. W środku jest list od babci i 1000 zł.',
      'W spadku jest stary dom w Garncarzowej i Passat, który stoi pod sklepem. Oba miejsca widać na mapie pod [M]. W domu na stole leży gazeta z ogłoszeniem o pracy.',
      ['Kropka na środku ekranu pokazuje, czego możesz użyć. [E] albo klik.', '[I] otwiera ekwipunek, a w nim widać, co masz teraz do zrobienia.', 'Godzinę pokazuje zegarek na ręce, klawisz [Z]. Godzina w grze trwa minutę.']]],
    ['Zapis i potrzeby', [
      'Gra zapisuje się, gdy śpisz. Połóż się w swoim łóżku w Garncarzowej. Sen trwa godzinę.',
      ['Głód: jedz to, co masz w lodówce, albo kup coś w sklepie.', 'Pęcherz: w domu jest toaleta, a [P] działa wszędzie. Trzymaj klawisz i celuj myszą.', 'Zmęczenie: znika po śnie.', 'Kac: mija sam, a szybciej po wodzie, kefirze i ogórkach.'],
      'Z głodu albo zmęczenia film się urywa i budzisz się godzinę później.']],
    ['Praca i pieniądze', [
      ['Tartak: 5 zł za każdy porąbany klocek, ile chcesz.', 'Skład w Kowalczem: 50 zł za przewiezienie rury, raz w tygodniu.', 'Budowa domu: ' + BUDOWA.DNIOWKA + ' zł za każdy przepracowany dzień.', 'Koszenie: 200 zł, gospodarz dzwoni co około 4 dni.', 'Mleko: 500 zł, mleczarnia dzwoni co około 4 dni.', 'Kury: 5 jajek dziennie od każdej, po ' + KURY.JAJKO + ' zł za jajko.', 'Komis: auto albo skuter kupione w komisie możesz tam odsprzedać.'],
      'Dni liczą się w grze. Doba to 24 minuty.']],
    ['Tartak', [
      'Ogłoszenie o pracy jest w gazecie na stole w domu. Idź do tartaku i pogadaj z szefem, stoi przy hali. Pracuje się tylko za dnia.',
      ['Weź klocek z kupki.', 'Postaw go na pieńku.', 'Weź siekierkę i ciup, aż pęknie.'], 'Pieniądze wpadają od razu po każdym klocku.']],
    ['Rura na skuterze', [
      'W składzie w Kowalczem pogadaj z gościem. Dostajesz skuter i pięciometrową rurę, którą trzeba zawieźć strażakom. Strażnica stoi za sklepem i ma czerwony dach.',
      ['Rura wystaje na boki, więc uważaj na słupy i auta.', 'Gdy spadnie, podnieś ją i przywiąż z powrotem.', 'Miejsce, w którym leży, widać na mapie.'], 'Następna rura jest po tygodniu.']],
    ['Koszenie', [
      'Gdy zadzwoni telefon, odbierz klawiszem [J] i przyjmij robotę. Łąka pojawi się na mapie. Są trzy, za każdym razem trafia się jedna z nich.',
      ['Pogadaj z gospodarzem i weź podkaszarkę, leży obok.', 'Trzymaj lewy przycisk myszy i koś wszystko między palikami.', 'Oddaj podkaszarkę i odbierz 200 zł.']]],
    ['Przyczepka z mlekiem', [
      'Mleczarnia w Łętowni dzwoni za dnia. Przyczepkę z kankami trzeba zawieźć na granicę z Jordanowem.',
      ['Kup hak u mechanika: Podwozie, Hak holowniczy, ' + MLEKO.CENA + ' zł. Pasuje do każdego auta, do skutera nie.', 'Podjedź tyłem do dyszla, wysiądź, wyceluj w czerwony zaczep i naciśnij [E].', 'Jedź za znacznikiem na mapie. Pod górę auto idzie ciężej, a hamowanie trwa dłużej.', 'Na poboczu przed znakiem odczep przyczepkę i pogadaj z odbiorcą. Masz 500 zł.'],
      'Przy cofaniu przyczepka skręca w drugą stronę niż auto. Gdy się złamie, podjedź kawałek do przodu, a się wyprostuje. Przyczepkę możesz po drodze odczepić i wrócić po nią później.']],
    ['Budowa domu', [
      'Ogłoszenie jest w gazecie na stole w domu. Po przeczytaniu plac budowy pojawia się na mapie jako żółty kask. Majster stoi przy żółtej tablicy i czeka za dnia.',
      ['Dom powstaje w ' + BUDOWA.DNI + ' dni, a w całej grze można postawić ' + BUDOWA.ILE + ' domy. Każdego dnia jest inna robota.', 'Budowa rusza tylko wtedy, gdy pracujesz. Opuszczony dzień nic nie psuje, robota po prostu czeka.', 'Weź narzędzie z palety klawiszem [E], stań przy żółtym miejscu i trzymaj lewy przycisk myszy albo [E]. Najjaśniej świeci kawałek, który jest następny w kolejce.', 'Pustaki, dachówki czy płytki nosisz partiami. Gdy ręce są puste, dobierz przy palecie.', 'Na strop, dach i rusztowanie wchodzi się po drabinie, klawiszem [E]. Drabina stoi z tyłu domu.', 'Do zalewania stropu przyjeżdża pompa i betoniarka. Wąż weźmiesz, gdy pompa rozłoży ramię.', 'Po robocie zagadaj do majstra: ' + BUDOWA.DNIOWKA + ' zł za dzień. Następny dzień zaczyna się o szóstej rano.'],
      'Na tablicy wisi rozpiska wszystkich dni. Nieskończoną robotę możesz zostawić i wrócić do niej później. Dzień po skończeniu domu plac znika i wprowadzają się mieszkańcy.']],
    ['Kury i jajka', [
      'Kurnik i kury zamawiasz z gazety, która leży na stole w domu. Po chwili przyjeżdża fachowiec i składa kurnik przed domem. Kto zamówi wieczorem, ma dostawę rano, po siódmej.',
      ['Kurnik z montażem kosztuje ' + KURY.KURNIK + ' zł, a kura ' + KURY.KURA + ' zł. Kury możesz domawiać, w kurniku mieści się ich ' + KURY.MAKS + '.', 'Co rano, około szóstej, każda kura znosi 5 jajek. Przy 20 kurach to 100 jajek dziennie.', 'Jajka są w skrzynce z boku kurnika. Podejdź i naciśnij [E], a trafią do kosza.', 'Kosz schowasz klawiszem [C]. Gdy wsiadasz do auta, chowa się sam.', 'Zawieź jajka babci na Gliniki. Stoi za dnia przy stoliku przed białym domkiem i płaci ' + KURY.JAJKO + ' zł za sztukę.'],
      'Ogłoszenie babci wisi na ścianie w kuchni. Jajka się nie psują, ale gniazdo mieści ich tyle, ile kury zniosą przez trzy dni.']],
    ['Telefon', [
      'Masz Nokię. Gdy dzwoni, [J] odbiera, a [B] odrzuca. Bez dzwonienia [J] wyjmuje ją i chowa.',
      'Na ekranie widać, jaka robota na ciebie czeka. Jeśli odrzucisz połączenie, zadzwonią jeszcze raz.']],
    ['Auto', [
      ['[F] wsiada i wysiada. Kluczyk jest przy kierownicy: wyceluj kropką i kliknij.', 'Kto wysiądzie bez gaszenia, zostawia auto na chodzie.', 'Radio klikasz w aucie, a kółkiem myszy zmieniasz głośność.', '[L] to światła, [E] klakson, [Spacja] hamulec ręczny.', '[Shift] włącza podtlenek, jeśli masz butlę od mechanika.', '[Q] stawia cię z powrotem na drodze, gdy utkniesz.', 'Przy drodze stoją fotoradary. Mandat to 20 zł.'],
      'Rower i skuter też bierzesz klawiszem [F].']],
    ['Drift i bączki', [
      'Na postoju trzymaj [W] i [Spacja], a auto zacznie palić gumę. Dodaj [A] albo [D], żeby kręcić bączki. Potem ręczny możesz puścić.',
      'W drifcie wrzuć auto w bok ręcznym, trzymaj gaz i kontruj kierownicą. Najłatwiej idzie z napędem na tył i oponami do driftu od mechanika.',
      'Nocą na parkingu przy kościele spotykają się drifterzy.']],
    ['Komis', [
      'W komisie stoi sześć aut, od najtańszego do najlepszego, i skuter. Co tydzień przyjeżdżają inne, z innymi cenami.',
      ['Podejdź do auta i naciśnij [E], żeby zobaczyć cenę i osiągi.', 'Żeby sprzedać swoje, wjedź nim na plac i naciśnij [E] albo pogadaj z handlarzem.', 'Passata po babci sprzedać się nie da.'], 'Handlarz jest tylko za dnia.']],
    ['Mechanik i tuning', [
      'Wjedź autem na plac u mechanika. Każdą część najpierw widzisz na aucie, a płacisz dopiero po zatwierdzeniu.',
      ['Wygląd: lakier, pasy, felgi, zderzaki, spoiler, neony i światła.', 'Osiągi: silnik, turbo, podtlenek, hamulce, zawieszenie i opony.', 'Kabina: kierownica i radio.', 'Hak holowniczy do przyczepki z mlekiem.']]],
    ['Sklep', [
      'Otwarty od 6 do 22. Kliknij towar na półce, a trafi na ladę. Papierosy podaje sprzedawca. Na końcu kliknij kasę, żeby zapłacić.',
      ['Torbę możesz nieść, schować klawiszem [C] albo otworzyć klawiszem [O].', '[O] też je, pije i zapala to, co trzymasz w ręce.', 'Kiełbasa, ser i kefir psują się po dwóch dniach poza lodówką.', '[K] zapala papierosa z paczki.']]],
    ['Ludzie i psy', [
      ['Pod sklepem siedzą Stiven, Kyt i Antek. Lubią pogadać.', '[X] pokazuje środkowy palec. Ludzie to widzą i odpowiadają.', 'Po wsi chodzą dwa psy, Reksio i Czarek. Podejdź i pogłaszcz je klawiszem [E].', 'Na drogach jest ruch, a chłopaki na kukirinach jeżdżą, jak chcą.']]]
  ];
  const el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; };
  const tekst = (e, s) => { s.split(/(\[[^\]]+\])/).forEach(q => e.append(q[0] === '[' ? el('kbd', '', q.slice(1, -1)) : q)); return e; };
  const spis = $('porS'), tr = $('porT'), BT = T.map(([n], i) => { const b = el('button', '', n); b.onclick = () => pokaz(i); spis.append(b); return b; });
  function pokaz(i) {
    BT.forEach((b, j) => b.setAttribute('aria-current', j === i)); tr.replaceChildren(el('h3', '', T[i][0])); tr.scrollTop = 0;
    for (const a of T[i][1]) if (Array.isArray(a)) { const u = el('ul'); for (const x of a) u.append(tekst(el('li'), x)); tr.append(u); } else tr.append(tekst(el('p'), a));
  }
  pokaz(0); return { T, pokaz };
})();
