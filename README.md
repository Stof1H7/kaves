# Káves

Kostra mobilní webové aplikace pro zapisování kávy a hlídání denního limitu kofeinu.

## Spuštění

Stačí otevřít `index.html` v prohlížeči. Pro lokální server (kvůli manifestu a localStorage):

```bash
python3 -m http.server 4173
# http://localhost:4173
```

## Struktura

```
index.html            obrazovky Dnes / Historie / Nastavení, bottom sheet, navigace
css/styles.css        design systém, G2 povrchy, kávová hladina, animace
js/app.js             stav, localStorage, přepínání obrazovek, zápis kávy
assets/               logo, ikona, PWA ikony, podklady pro loading screen
manifest.webmanifest  ikona a chování po přidání na plochu
Media/                původní podklady (paleta, logo)
```

## Barevná paleta

| Token | Barva | Použití |
| --- | --- | --- |
| `--cream` | `#f1e2d1` | podklad, text na tmavém |
| `--sand` | `#dcc3aa` | jemné plochy, texty, dial |
| `--wine` | `#810b38` | primární akce, akcenty |
| `--cocoa` | `#541a1a` | tmavé gradienty |
| `--espresso` | `#2a0d12` | **přidaný tón** pro hloubku hero karty a hlavní text |
| `--logo-pink` | `#c7235a` | logo a akcent v tmavém režimu |
| `--logo-rust` | `#822c29` | vnitřní zrno loga v tmavém režimu |
| `--logo-surface` | `#140b0d` | podklad tmavé lišty s logem |

Logo používá stejné barvy jako loading screen: **wine + cocoa na cream podkladu**.
V režimu Latte má na hlavní obrazovce vlastní cream plaketu v horní části hero.
V režimu Espresso se všechna zobrazená loga přepínají na tmavé varianty
`kaves-logo-dark.png`, `kaves-icon-dark.png`, `loading-icon-dark.png` a
`loading-coffee-dark.png` s paletou z tmavého loga: **#c7235a** (růžová) a
**#822c29** (rezavá) na podkladu **#140b0d**. Horní lišta s logem je v Espressu
tmavá, bez cream plakety, aby v tmavém rozhraní nezářila. PWA ikony zůstávají
statické s plochým cream podkladem.

## Režim vzhledu

V Nastavení je nahoře přepínač **Latte** (světlý) / **Espresso** (tmavý).
Volba se ukládá do `localStorage` pod klíčem `kaves.theme.v1`, aplikuje se ještě před
vykreslením stránky (žádný blikající přechod) a mění i `theme-color` prohlížeče.
Tmavý režim používá hluboké espresso plochy a světlejší vínový akcent, aby zůstal
kontrast textu, grafů i tlačítek. Horní sektor má v Espressu vlastní mocha gradient
a světlejší odstíny kávy. Přepnutí se na podporovaných prohlížečích prolne přes
View Transition, takže barvy přecházejí postupně. Povrchy napříč aplikací používají
jednotné světlo, hloubku a plynulé G2/squircle rohy (v nepodporovaných prohlížečích
klasické zaoblení).

## Rozvržení hlavní obrazovky

- horních **75 %**: celoplošný kávový indikátor s logem, datem a denními metrikami
- spodních **25 %**: nadpis „Rychlý zápis“, counter káv a dvě tlačítka vedle sebe — „Přidat kávu“ vlevo (75 %) a „Historie“ vpravo (25 %)
- spodní plovoucí tab bar: Dnes / Historie / Nastavení

## Kávová hladina

Celé pozadí horního sektoru se plní kávou podle poměru dnešního kofeinu k nastavenému
limitu. Hladina se plynule zvedá a její povrch tvoří jediná vyhlazená SVG vlna: tři
postupující složky s různou vlnovou délkou a fázovou rychlostí (jedna jede proti
ostatním) a pomalá deformace, která mění jejich poměr. Tvar se proto nikdy neopakuje
a stejný kopec se na obrazovce neobjeví dvakrát; konce vlny jsou ukotvené u obou
okrajů. Amplituda se přizpůsobuje naplnění a během zápisu se na chvíli zvýrazní, po
horní hraně jde světlý lem, takže je vlna čitelná i při nízké hladině. Podkladový
gradient hloubky začíná až pod nejhlubším propadem vlny, aby za vlnami neprosvítala
rovná hrana původní hladiny. Uvnitř stoupají jemné bubliny; aktuální množství, limit
a zbývající kofein jsou rozložené přes celý indikátor. Po překročení limitu se káva
přebarví do výstražných vínových tónů.

Po zápisu padají ze středového bodu horního okraje tři větší matné kapky přesně v
barvě povrchu. Proletí za hlavičkou s logem a datem (ta je jediná vrstva nad kapkami)
a zmizí až pod hladinou; každá se přehraje jen jednou, takže žádná nezmizí uprostřed
pádu. Hladina přitom nestoupne skokem: zůstane na hodnotě před zápisem a zvedne se
vždy o třetinu přírůstku, když kapka dopadne. Každý dopad hladinu v místě dotyku ohne
a rozešle od něj krátký rozruch. Při `prefers-reduced-motion` se vlna vykreslí jen
v klidné statické poloze a kapky se nepřehrávají.

## Výběr nápoje

Bottom sheet „Co si dáš?“ nabízí mřížku nápojů. Každá karta má vlastní ikonu
sklenice a standardní dávku kofeinu; karty s více možnostmi se rozbalí na druhý
krok s tlačítkem zpět. Většina káv jde zapsat jednoduše i dvojitě (doppio),
energy drink se rozbaluje na čtyři značky. Vybraná varianta se propíše do
přehledu „Po zápisu zbývá“ a teprve tlačítkem „Zapsat nápoj“ se uloží do
historie.

| Nápoj | Varianty (mg) |
| --- | --- |
| Ristretto | 45 / 90 |
| Espresso | 63 / Doppio 126 |
| Lungo | 80 / 160 |
| Doppio | 126 |
| Americano | 63 / 126 |
| Cappuccino | 63 / 126 |
| Macchiato | 63 / 126 |
| Latte macchiato | 63 / 126 |
| Latte | 63 / 126 |
| Flat white | 130 |
| Filtr | 120 / 240 |
| Energy drink | Red Bull 80, Monster 160, Semtex 160, Big Shock 160 |

Hodnoty vycházejí ze standardních dávek (USDA pro espresso a doppio) a
z etiket nápojů; energy drinky mají 32 mg/100 ml, Red Bull 80 mg/250 ml.
Data jsou na jednom místě v poli `DRINKS` v `js/app.js`, takže se mg
nezdvojují mezi HTML a JS.

## Loading screen

Při každém otevření aplikace se přehraje intro animace z `Media/Káves – loading screen.html`:
ikona se naplní kávou, lehce se usadí a zůstane jako finální ikona aplikace (bez wordmarku).
Overlay je součástí `app-shell` (`#boot` v `index.html`), takže na desktopu respektuje
zaoblení telefonu a na mobilu vyplní celou obrazovku. Animace se znovu přehraje i při
návratu z bfcache; klepnutím lze splash přeskočit. Při `prefers-reduced-motion` se
zobrazí jen statická ikona.

## Co je zatím mock

- účty, synchronizace a backend nejsou řešené — data jsou jen v `localStorage`
- připomínky jsou zatím pouze vizuální preference
- historie má připravený graf i seznam záznamů; naplní se zápisy

## Další krok

Ladění detailů grafů, potom backend a synchronizace.
