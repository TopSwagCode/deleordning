# Storms kalender

En lokal årskalender for Storms deleordning mellem Ina og Joshua. Kalenderen viser fordeling, danske helligdage, Horsens Kommunes skoleferier og de indlagte SFO-perioder.

## Åbn kalenderen

Åbn `index.html` i en browser. Projektet bruger almindelig HTML, CSS og JavaScript og kræver ingen installation eller server.

## Feriedage

Klik på en hverdag i kalenderen for at vælge eller fravælge en feriedag for Joshua. Den blå ramme viser valgte dage. Ferie kan vælges uanset, hvem Storm er hos; weekender, helligdage og Joshuas særlige betalte fridage kan ikke vælges som feriedage.

Saldoen tager udgangspunkt i en femdages arbejdsuge: seks ugers ferie (30 dage) og én overført uge (5 dage), i alt 35 dage. Alle valgte dage tælles som brugte, også fremtidige dage. Et negativt antal tilbage betyder, at der er valgt flere dage end saldoen.

Feriedagene gemmes pr. kalenderår i browserens `localStorage` under nøglen `deleordning-vacation-<år>`. De synkroniseres ikke mellem browsere eller enheder og kan forsvinde, hvis browserdata slettes. Hvis browseren ikke tillader lagring, vises en fejl, og ændringerne bevares kun, indtil siden genindlæses. Filer åbnet direkte og sider åbnet via en webserver kan have separate lagerområder.

De to eksisterende oversigter for Ina og Joshua viser det beregnede pasningsbehov i skoleferierne. De er ikke opgørelser over manuelt valgte feriedage og ændres ikke, når der vælges ferie.

## Vedligeholdelse

- Kalenderår, feriesaldo og skole- og SFO-perioder findes i `script.js`. Skole- og SFO-perioder skal opdateres, når et nyt år tilføjes.
- Tilføj et tilsvarende år i årsvælgeren i `index.html`.
- SFO-perioderne er vejledende. Bekræft åbningstider med den enkelte SFO; i sommerens lukkeuger kan der være fælles pasning efter tilmelding.
- Skoleferier og feriepasning kan kontrolleres hos [Horsens Kommune](https://horsens.dk/Familie/BoernOgUnge/Ferieplaner) og [Public Holidays](https://publicholidays.dk/da/school-holidays/horsens/).
- Joshuas betalte fridage er grundlovsdag, juleaftensdag, nytårsaftensdag og fredag efter Kristi himmelfartsdag.