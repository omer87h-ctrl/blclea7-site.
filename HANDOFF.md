# CLEA HANDOFF

## Aktivna grana i posljednji commit
- Repo: `omer87h-ctrl/blclea7-site.` (GitHub Pages, `main` objavljuje na https://clea7.brzoilokalno.com/).
- Grana: `main`.
- Posljednji commit ovog rada: `b777bc9` (usklađen sa `947d0fb` / #170 i `6df033a` / #169).
- Backup prije promjena: `backup/site-before-auto-research-20270101` (`c2e117f`).
- Napomena: `BL-Clea7-by-brzoilokalno` main je stariji (oktobar 2026). Sav aktivan rad je u `blclea7-site.`.

## Završeno u ovom radu
- `razgovor/auto-research.js`: most koji na javnoj CLEA AI stranici (`https://clea7.brzoilokalno.com/razgovor/`) automatski uključuje stvarnu internet pretragu (`webSearch: true`) za svako obično javno pitanje. Ne šalje privatne podatke (token, lozinka, JMBG, IBAN, email, telefon, adresa, "zovem se", "privatno"), pozdrave, self-inquiry i izradu aplikacija.
- `razgovor/boot.js` + `razgovor/index.html`: učitavaju most sa novom verzijom; footer objašnjava automatsku pretragu.
- Panel CLEA Browser (postojeći kod iz #169/#170) prikazuje stvarne faze (`search`, `text`), stvarno preuzete stranice, izdvojeni tekst stranice i broj izvora. Most sada samo pokreće pretragu i ništa ne duplira.

## Stvarni testovi (01.01.2027, produkcija, mobilni 390x844)
- Pitanje "Šta je kvantno računarstvo?" bez ikakvog klika na opcije:
  - Zahtjev poslan sa `webSearch: true`.
  - Panel: `search` (Tražim javne izvore…) → `read` (Tekst iz izvora · 2), dva stvarna linka (techprognoza.com, znanost.hr), stvarni izvod sa stranice.
  - Odgovor stigao (Qwen3.5-9B) uz izvore; nema duplih stavki.
- "zdravo": nije pokrenuta pretraga; odgovor "Ej, tu sam! Kako ti prolazi dan?".
- "Moj token je tajna123": zahtjev poslan sa `webSearch: false`; nema pretrage.
- Desktop 1366x900: bez horizontalnog prelivanja.
- `node --check` na svim izmijenjenim datotekama prolazi; `tests/test_research_intent.cjs`, `cloudflare/clea-hybrid/worker.test.mjs`, `scripts/check_host_assets.py` prolaze lokalno.

## Status produkcije
- https://clea7.brzoilokalno.com/razgovor/ radi sa automatskom pretragom (provjereno).
- https://clea7.brzoilokalno.com/ i /studio/workbench/ vraćaju 200.
- Dokaz: `clea-live-browser-mobile.png`.

## Preostali problemi
- HP servis (Playwright/Chromium iza `voting-crafty-protegee.ngrok-free.dev`) NE šalje kadrove stranica (`view`/`scroll` sa JPEG slikom) niti događaje klika/pokazivača. Frontend ih već zna prikazati (`CLEALive.observe`), ali backend ih trenutno ne emituje. Za pravi vizuelni browser sa mišem i snimcima treba mijenjati HP servis (nije u ovom repou). Ne postoje lažni kadrovi.
- Glavna stranica `/` (dashboard.js chat) nema automatsku pretragu; most je učitan samo na `/razgovor/`.
- Samsung A36 i HP runner nisu dostupni iz cloud sandboxa; njihov compute/trening se ne može mjeriti odavde.
- Odgovor sa pretragom traje oko 40–50 s (red na HP modelu), ne zbog frontenda.

## Tačna naredna operacija
1. Na HP računaru: u servisu za `/chat/stream` emitovati `{type:"browser",phase:"view"|"scroll",url,title,image:"<base64 JPEG>",y}` tokom Playwright izvršavanja (posle `page.goto` i svakog `scroll`/`click`). Frontend `razgovor/research.js` (`CLEALive.observe`) to već renderuje u CLEA Browser panelu.
2. Isti most dodati na `/` (npr. u `dashboard.js` ili `index.html` učitati `razgovor/auto-research.js`).
3. Provjeriti `razgovor/index.html` da drži aktuelne `?v=` hash-eve pri svakoj novoj izmjeni Studio fajlova.

## 2027-01-01 · Razgovor, istraživanje i Studio
Integrisane izmjene #171 uz očuvanje privatnosti i eksplicitnog isključenja pretrage. Samo CLEA zahtjev prolazi obradu. Kontrole pregleda, odvojeni preliminarni izvod, izbornik alata, stanje aplikacije za Sense, slojevi i animacije kanonskih DRAW nacrta. Na kandidatu prošlo 78 Python testova i Chromium provjere 390 i 1280 px. Kućni limit HTTP 429 i transport testa zasebnog prozora koriste kontrolisane odgovore. Stvarni Runtime, izvoz, lokalna pohrana i ponovno otvaranje provjereni. Provjeriti javnu verziju nakon objave.

Provjera HP prikaza otkrila je prazan element slike prije stvarnog snimka. Slika se sada postavlja tek nakon validnog JPEG događaja. Lokalni test izolacije sadržaja i Sense prošao bez izmjene kriterija.
