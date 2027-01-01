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

## 2027-01-01 · nastavak na istom mainu

Isti repozitorij `blclea7-site.` i ista produkcija. Nema paralelne aplikacije.

- Founder rečenica `Founder Omer H 1N his Clea` više se ne šalje modelu ni u pretragu. Na početnoj, u `/razgovor/` i u Studiju otvara postojeći indikator `CLEA FOUNDER MODE — Learning & Evolution`. Trajna baza i jednokratni kod ostaju na HP CLEA7500 (`python -m clea7.clea7500 --founder-code`). Javni ngrok servis tu rutu nema; nije pravljena zamjenska baza.
- CLEA Browser se na početnoj i u Studiju pokreće za obično javno pitanje (isti `auto-research.js`). Panel je ispod odgovora, sa adresom i većim prikazom. Wikipedia stranica se stvarno čita preko njenog API-ja. Nema lažnih snimaka.
- JPEG kadrovi i dalje dolaze samo kad HP Chromium pošalje `view`/`scroll`. Instalacija javnog servisa je i dalje zaključana na provjereni izvor; pin instalacije nije diran da se ne ugasi Qwen 9B.
- Samsung USB: posljednji HP posao 53208930229 nije našao jedinstveni uređaj. Iz ovog okruženja telefon se ne može priključiti.

Test: `node tests/test_founder_gate.cjs`, `node tests/test_research_intent.cjs`, mobilni pregled 390×844 — fraza ne dira `/chat`, panel prikazuje stvarni uvod sa bs.wikipedia.org/wiki/Sarajevo, nema horizontalnog preljeva.

## 2027-01-01 · Razgovor, istraživanje i Studio
Integrisane izmjene #171 uz očuvanje privatnosti i eksplicitnog isključenja pretrage. Samo CLEA zahtjev prolazi obradu. Kontrole pregleda, odvojeni preliminarni izvod, izbornik alata, stanje aplikacije za Sense, slojevi i animacije kanonskih DRAW nacrta. Na kandidatu prošlo 78 Python testova i Chromium provjere 390 i 1280 px. Kućni limit HTTP 429 i transport testa zasebnog prozora koriste kontrolisane odgovore. Stvarni Runtime, izvoz, lokalna pohrana i ponovno otvaranje provjereni. Provjeriti javnu verziju nakon objave.

Provjera HP prikaza otkrila je prazan element slike prije stvarnog snimka. Slika se sada postavlja tek nakon validnog JPEG događaja. Lokalni test izolacije sadržaja i Sense prošao bez izmjene kriterija.

## 2027-01-01 · Završno objedinjavanje (Evolution, Founder, Browser, UI/CI)
- Spojen PR #172 (`fix/clea-context-sense-20270101`) sa `main` (`6732da3`), uz očuvanje Founder Gate zaštite i `CLEAAutoResearch` privatnih filtera.
- Popravljen pad CI-a `scripts/check_host_assets.py` (zbijeni suvišni CSS razmaci bez uklanjanja sadržaja; ukupno 67,106,501 / 67,108,864 B, `-2,363 B` ispod limita 64 MiB).
- Popravljeni UI defekti sa produkcijske provjere: `Sense CV` prelivanje na desktopu, suženi `"Opiši svoju aplikaciju…"` unos u Studiju, skriveni `TECH` u mobilnoj Studio mreži ikona, kontrast u `Draw` / `Runtime · 7` i širine `<select>` izbornika u `/studio/workbench/`.
- `razgovor/founder-gate.js`: prepoznaje razvojne/Evolution zahtjeve u Founder Mode i priprema kopirljivu `python -m clea7.evolution enqueue ...` naredbu bez slanja javnom modelu.
- `tests/test_founder_gate.cjs`: podržava `CLEA_CORE_PATH`, `core/` i `BL-Clea7-by-brzoilokalno/`.
- Backend (`omer87h-ctrl/BL-Clea7-by-brzoilokalno`, grana `feat/clea-unification-evolution-20270101`, commit `30f5162`): dodan trajni lokalni `clea7/evolution.py` (`request → plan → code_edit → test → repair → commit → approval → deploy → verify_production`), oporavak nakon prekida, attempt memory, backup/rollback, sigurnosne barijere, CLI i povezivanje sa `Founder` modulom; proširena dijagnostika u `usb_compute.py`. Testovi: 29/29 Python + 115/115 Node Evolution.
- Napomena za HP runner (`ž`, online): zadnji `Install verified reference-assisted Draw on HP` (53209480746) siguran je rollback bez diranja Qwen 9B servisa zbog nedovoljno slobodnog RAM-a (`~1935–2081 MiB`). Za aktiviranje live JPEG kadrova sa HP-a osloboditi RAM na HP računaru i ponovo pokrenuti instalacijski workflow; za Samsung A34 USB provjeriti kabl i ADB autorizaciju.
