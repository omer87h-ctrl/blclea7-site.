# BIL u Web Studiju i pratećem SDK-u

## Geometrija i animacija

Nakon deklaracije `import math` funkcije primaju argumente tipa Number i vraćaju Number. Uglovi su u radijanima. `math.sin(a)` i `math.cos(a)` daju komponente na jediničnoj kružnici. `math.atan2(y,x)` daje ugao vektora u rasponu od −π do π. `math.hypot(x,y)` računa dužinu vektora. `math.sqrt(x)` traži x ≥ 0. `math.lerp(a,b,t)` računa a + (b − a) × t. Za položaje unutar intervala koristi t između 0 i 1. Vrijednosti izvan intervala daju ekstrapolaciju. Negativan korijen, beskonačan rezultat ili apsolutna vrijednost preko 10^15 proizvode grešku Range.

## Rotacijski profil

BIL mesh s geometrijom "lathe" rotira profil oko uspravne ose. Atribut points sadrži 3 do 64 para [poluprečnik, visina]. Poluprečnik od 1 do 1000 izražava hiljadite dijelove polovine širine. Visina strogo raste od 0 na vrhu do 1000 na dnu. Vrh i dno su zatvoreni. Za različite širine i dubine presjeci su eliptični. Površine imaju kontinuirane normale između prstenova. Kvalitet prikaza bira 12, 18 ili 24 segmenta po prstenu. Direktan unos u BIL čuva sve tačke za uređivanje.

## Draw i Studio

Spatial koristi oznaku profileTT,CC,BB za relativne širine na vrhu, u kontrolnoj tački i pri dnu. Svaka vrijednost ima dvije cifre od 01 do 99. Kvadratna Bézierova krivulja daje osam uzoraka po visini. U 2D se zrcaljenjem dobija zatvorena kontura sa 16 tačaka. U 3D isti poluprečnici daju rotacijsku površinu. Isti profil sam ne opisuje unutrašnju šupljinu. Mreža i kontura ostaju u izvornom BIL-u. Postojeći prism i dalje izvlači ravan poligon po dubini.

Nove projekte otvori u ažuriranom Web Studiju. Izvoz samostalnog HTML-a uključuje odgovarajući Runtime. Ranije instalirane verzije bez ovih funkcija i geometrije zahtijevaju nadogradnju. Nova sintaksa nije potvrđena na nativnom Androidu ili Windowsu.

## Izvoz iz SDK-a Spatial 2

Za rotacijske profile i nove matematičke funkcije koristi Web Studio s Runtimeom 0.48.0 ili novijim koji prijavljuje odgovarajuće mogućnosti. Naredba `python -m clea7 bil package nacrt.bil --output nacrt.clea7` automatski odabire preglednik. Naredba `python -m clea7 validate nacrt.clea7` provjerava integritet paketa. U Studiju sačuvaj i BIL izvor za naknadne izmjene. Datoteka .clea7 je aplikacijski paket. ZIP projekta sadrži i izvorne datoteke.
