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

Logo používá stejné barvy jako loading screen: **wine + cocoa na cream podkladu**.
Na hlavní obrazovce má vlastní cream plaketu v horní části hero, takže zůstává
čititelné v režimu Latte i Espresso. PWA ikony mají stejný plochý cream podklad.

## Režim vzhledu

V Nastavení je nahoře přepínač **Latte** (světlý) / **Espresso** (tmavý).
Volba se ukládá do `localStorage` pod klíčem `kaves.theme.v1`, aplikuje se ještě před
vykreslením stránky (žádný blikající přechod) a mění i `theme-color` prohlížeče.
Tmavý režim používá hluboké espresso plochy a světlejší vínový akcent, aby zůstal
kontrast textu, grafů i tlačítek. Horní hero karta má v Espressu vlastní světlejší
mocha gradient, výraznější růžovou zář a zvýrazněný panel s denním počítadlem kofeinu.

## Rozvržení hlavní obrazovky

- horních **60 %**: hero karta s logem, avatar/mozek (zatím ikona kávového zrna), progresivní ring a dnešní mg
- spodních **40 %**: velké tlačítko „Přidat kávu“ + kruhové tlačítko „Historie“
- spodní plovoucí tab bar: Dnes / Historie / Nastavení

## Loading screen

Při každém otevření aplikace se přehraje intro animace z `Media/Káves – loading screen.html`:
ikona se naplní kávou, lehce se usadí a zůstane jako finální ikona aplikace (bez wordmarku).
Overlay je součástí `app-shell` (`#boot` v `index.html`), takže na desktopu respektuje
zaoblení telefonu a na mobilu vyplní celou obrazovku. Animace se znovu přehraje i při
návratu z bfcache; klepnutím lze splash přeskočit. Při `prefers-reduced-motion` se
zobrazí jen statická ikona.

## Co je zatím mock

- avatar mozku bude nahrazen finálním vizuálem
- účty, synchronizace a backend nejsou řešené — data jsou jen v `localStorage`
- připomínky jsou zatím pouze vizuální preference
- historie má připravený graf i seznam záznamů; naplní se zápisy

## Další krok

Napojení avataru na data (nálada/hladina kofeinu), potom backend a synchronizace.
