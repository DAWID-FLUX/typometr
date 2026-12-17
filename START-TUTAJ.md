# Typometr 10% dla Dawid

Eksport kodu z opublikowanej wersji 6.
Identyfikator rewizji Git: `16e4933315e3f529b2c0a3f33638d13525d34f43`.

## Co zawiera paczka

- Publiczny podgląd Typometru oraz panel właściciela pod adresem `/publikuj`.
- Algorytmy i raporty statystyczne Lotto i Eurojackpot oraz prompty w plikach JSON.
- Dane historyczne zapisane w repozytorium i migracje schematu Cloudflare D1.
- Plik blokady wersji zależności oraz testy algorytmu.

Dane dopisane na działającej stronie po wdrożeniu, opublikowane zestawy
z bazy produkcyjnej, domena i dane logowania są konfigurowane osobno.
Pliki `*Initial.json` są danymi testowymi lub startowymi w kodzie.

## GitHub

Rozpakuj ZIP i dodaj zawartość katalogu `typometr` do repozytorium.
Wystarczy zwykłe repozytorium Git. Oddzielny hosting jest potrzebny do
uruchomienia backendu, bazy i panelu właściciela. GitHub Pages obsługuje
pliki statyczne, więc samodzielnie nie uruchomi całej aplikacji.

## Uruchomienie lokalne

Wymagany jest Node.js 22.13 lub nowszy. Uruchom w katalogu projektu:

```sh
npm run install:ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_tough_mercury.sql
npm start
```

Migrację wykonaj raz dla danej lokalnej bazy. Adres podglądu wyświetli
się w terminalu. W katalogu głównym jest też oryginalny `README.md`
z opisem trybu deweloperskiego i lokalnego logowania testowego.

## Niezależne wdrożenie

Kod produkcyjny korzysta z Cloudflare Worker i bazy D1 pod nazwą `DB`.
Panel właściciela opiera się na zweryfikowanej tożsamości dostarczanej
przez ChatGPT Sites i zmiennej środowiskowej `TYPOMETR_OWNER_EMAIL`.
Po przeniesieniu na inną platformę trzeba odtworzyć zaufane logowanie
i podłączyć własną bazę. Warstwa uwierzytelniająca musi usuwać nagłówki
tożsamości przysłane przez klienta i dodawać własne po weryfikacji sesji.

Plik `.openai/hosting.json` zawiera identyfikator oryginalnej Witryny.
Przy zakładaniu osobnej Witryny skonfiguruj go dla nowego projektu.
