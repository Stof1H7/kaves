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
css/styles.css        design systém, glass povrchy, animace, responsivita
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
kontrast textu, grafů i tlačítek. Horní hero karta má v Espressu vlastní světlejší
mocha gradient, výraznější růžovou zář a zvýrazněný panel s denním počítadlem kofeinu.

## Rozvržení hlavní obrazovky

- horních **75 %**: hero karta s logem, avatar Kávek, progresivní ring a dnešní mg
- spodních **25 %**: nadpis „Rychlý zápis“, counter káv a dvě tlačítka vedle sebe — „Přidat kávu“ vlevo (75 %) a „Historie“ vpravo (25 %)
- spodní plovoucí tab bar: Dnes / Historie / Nastavení

## Avatar Kávek

Kávek vychází přímo z obrázků v `Media/Avatar/` — jednotlivé stavy mají odstraněné
pozadí a zachovaný původní vizuál. Obrázky jsou rozvrstvené na tělo a samostatné oči,
díky čemuž lze přidat mrkání i jemný pohyb bez překreslení předlohy. Průhledné assety
se generují skriptem `scripts/build_avatar_assets.py`. Kolem avatara zůstává plnící se
kruh denního kofeinu. Výraz a animace se mění podle poměru dnešního kofeinu k limitu:

- do **25 %** ospalý — `sleep.jpeg`, pomalé dýchání a jemné houpání
- do **50 %** probouzející se — `happy.jpeg` s přimhouřenými očima, které se pomalu otevírají
- do **100 %** čilý a neutrální — `happy.jpeg` s plnýma očima a občasným mrknutím
- do **120 %** spokojený — `suepr_happy.jpeg`, živější dýchání a nadskočení
- nad **120 %** přejetý — `crazy.jpeg`, rychlé dýchání, mrkání a mikro-záchvěvy

Každý stav dýchá vlastním tempem; oči mrkají, probouzející se stav koukuje a po zápisu
kávy Kávek krátce poskočí. Při `prefers-reduced-motion` zůstává statický.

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

Ladění avatarových výrazů a animací, potom backend a synchronizace.
