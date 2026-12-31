# Mile

Osobista aplikacja motywacyjna w formie PWA na iPhone'a: liczy **dni z aktywnością** i **serie** dla codziennych zadań z elastycznym limitem dni w tygodniu. Działa offline, instaluje się z Safari przez „Do ekranu początkowego”, a dane trzyma wyłącznie na telefonie.

> Aplikacja nie ma konta, chmury, synchronizacji ani eksportu. Wyczyszczenie danych witryny w Safari (lub usunięcie aplikacji z ekranu początkowego) kasuje całą historię.

## Co potrafi

- **Dziś** — wspólny licznik dni z aktywnością, pierścień „dziś zrobione”, karty zadań z odhaczaniem jednym dotknięciem, serią 🔥, paskiem 7 dni tygodnia, licznikiem „Ten tydzień X/Y”, podpowiedzią celu i opcjonalną wartością na dziś.
- **Kalendarz** — miesiąc z historią (tylko do wglądu). Filtr „Wszystkie” pokazuje kolorowe kropki zrobionych zadań, a filtr pojedynczego zadania oznacza dni: **zrobione**, **wolne** (w limicie), **pominięte** (ponad limit). Dotknięcie dnia otwiera szczegóły.
- **Zadania** — dodawanie, edycja (nazwa, emotka, kolor, limit dni w tygodniu 1–7, cel dzienny, jednostka), usuwanie z potwierdzeniem (razem z historią zadania), osiągnięcia wspólne i „Reset danych”.
- **Kamienie milowe** — plakietki w szczegółach zadania oraz popup gratulacyjny przy pierwszym zdobyciu.

Domyślne zadania: 🏃 Trening na bieżni (5 dni/tyg., cel 30 min), 🇬🇧 Angielski (6 dni/tyg., cel 20 min), 📱 Post na social media (5 dni/tyg., cel 1 post).

## Zasady liczenia

- Tydzień trwa od poniedziałku do niedzieli (czas lokalny).
- Zadanie ma limit **X** dni w tygodniu; możesz je opuścić w maks. **7 − X** dniach — to **dni wolne**: seria stoi, ale się nie zeruje.
- Każdy kolejny pominięty dzień w tym samym tygodniu (ponad limit) **zeruje serię** zadania. Kolejne zrobione dni budują ją od nowa.
- Zrobiony dzień to seria +1. Dzisiejszy dzień nic nie psuje, dopóki nie minie północ.
- Wspólny licznik to liczba dni, w których zrobiono co najmniej jedno zadanie.
- Przeszłych dni nie można zmieniać; dziś można odhaczyć lub cofnąć, a wartość (np. `45 min`) dopisać w szczegółach zadania.
- Cel dzienny to tylko podpowiedź — dzień liczy się po odhaczeniu, niezależnie od wpisanej wartości.

## Uruchomienie lokalne

W katalogu projektu:

```sh
python3 -m http.server 8080
```

i otwórz <http://localhost:8080>. Service worker (offline) działa na `localhost`; z pliku `file://` aplikacja też wystartuje, ale bez trybu offline.

## Publikacja na GitHub Pages

Repozytorium: <https://github.com/Domishcom/Mile> → aplikacja pod adresem **<https://domishcom.github.io/Mile/>**.

Jeśli kod nie jest jeszcze wypchnięty:

```sh
git init
git add -A
git commit -m "Mile — aplikacja PWA"
git branch -M main
git remote add origin https://github.com/Domishcom/Mile.git
git push -u origin main
```

Potem w repozytorium na GitHubie:

1. **Settings → Pages**.
2. **Build and deployment → Source**: `Deploy from a branch`.
3. **Branch**: `main`, katalog `/ (root)` → **Save**.
4. Po ok. 1–2 minutach strona będzie pod `https://domishcom.github.io/Mile/`.

Wszystkie ścieżki w aplikacji są względne, więc działa zarówno w katalogu głównym domeny, jak i pod `/Mile/`.

## Instalacja na iPhone

1. Otwórz w **Safari** adres `https://domishcom.github.io/Mile/` (musi być HTTPS).
2. Dotknij **Udostępnij** → **Do ekranu początkowego**.
3. Nazwa to **Mile** → **Dodaj**.
4. Uruchom z ekranu początkowego — aplikacja działa pełnoekranowo i offline.

## Aktualizacje

Po każdej zmianie plików aplikacji **podbij wersję w `sw.js`**:

```js
var CACHE_VERSION = "mile-v1"; // zmień na "mile-v2", "mile-v3" itd.
```

Bez tego telefon może dalej pokazywać starą wersję z pamięci podręcznej. Po wypchnięciu zmian (`git push`) odśwież aplikację na telefonie — najlepiej dwa razy (pierwsze odświeżenie pobiera nowy service worker, drugie nowe pliki).

## Struktura projektu

| Plik | Rola |
| --- | --- |
| `index.html` | Szkielet strony, meta dla iOS, manifest, ikony |
| `styles.css` | Ciemny motyw (mobile-first, bezpieczne obszary iPhone'a) |
| `core.js` | Czysta logika: daty, serie, dni wolne, osiągnięcia, walidacja (`Core`, UMD) |
| `app.js` | Interfejs: widoki, arkusze, formularze, zdarzenia, zapis w `localStorage` |
| `sw.js` | Service worker: cache-first, offline, wersjonowany cache |
| `manifest.webmanifest` | Manifest PWA (nazwa „Mile”, tryb standalone, ikony) |
| `icons/` | Ikony 180, 192, 512 px (generowane skryptem) |
| `tests/` | Testy logiki (`core.test.js`, `run.sh`) |
| `tools/make_icons.py` | Generator ikon (czysty Python, bez bibliotek) |

## Testy i narzędzia

```sh
sh tests/run.sh          # testy core.js przez systemowy jsc (macOS): 139 testów
python3 tools/make_icons.py   # ponowne wygenerowanie ikon w icons/
```

Dane w przeglądarce są zapisywane pod kluczem `mile.state.v1` w `localStorage`.
