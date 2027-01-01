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
2. Kad produkcijski DNS proradi, potvrditi početnu stranicu i `/razgovor/` na mobilnom browseru i provjeriti aktuelne `?v=` hash-eve.

## Nastavak rada — 2027-01-01
- Početni checkout je bio `main` na `02aadb6`; tada su bili otvoreni PR-ovi #100, #88, #41 i #40. Posljednji GitHub Pages build i provjere javnog sajta/standalone razgovora bili su uspješni.
- `index.html` sada učitava isti automatski web-research most kao `/razgovor/`. Dodane su zaštite za JMBG, IBAN, telefonske brojeve i adresne upite; `tests/test_auto_research.cjs` provjerava automatsko istraživanje, isključenja i tačnu verziju skripte.
- Lokalni testovi automatskog istraživanja i `tests/test_research_intent.cjs` prolaze.
- Produkcijski DNS za `clea7.brzoilokalno.com` nije se razriješio u ovoj sesiji, pa se nova izmjena ne može stvarno provjeriti na produkciji. Trenutni HP servis i dalje ne šalje Playwright kadrove ni događaje klika/pokazivača; njegova implementacija je izvan ovog repozitorija. Ne prikazivati simulirani kursor ili statične snimke kao autonomno upravljanje browserom.
- Prije produkcijske objave treba vratiti DNS/dostupnost, validirati početnu stranicu na mobilnom uređaju i dogovoriti promjenu HP runnera koja emituje samo stvarne izvršene browser akcije i kadrove.
- Provjerljivi web-research nastavak je na `work/clea-home-auto-research-20270101` (`facebc6`) u PR #171. GitHub PR workflowi su `action_required` bez pokrenutih jobova; lokalne provjere prolaze, ali CI i produkcijska objava nisu potvrđeni.
