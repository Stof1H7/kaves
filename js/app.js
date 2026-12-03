/* ============================================================
   Káves — app logic (kostra)
   Zatím bez účtů a cloudu. Záznamy a nastavení se ukládají
   do localStorage, aby šla kostra hned používat.
   ============================================================ */

(() => {
  "use strict";

  const STORAGE = {
    entries: "kaves.entries.v1",
    limit: "kaves.limit.v1",
    prefs: "kaves.prefs.v1",
    theme: "kaves.theme.v1",
  };

  const DEFAULT_LIMIT = 400;
  const MIN_LIMIT = 100;
  const MAX_LIMIT = 800;
  const LIMIT_STEP = 25;

  /* ---------- Nápoje ---------- */

  /* Každá karta má jednu nebo víc variant. Většina káv jde udělat jako
     jednoduchá i dvojitá, energy drink se rozbaluje na čtyři značky.
     Hodnoty jsou standardní dávky kofeinu (USDA / etikety nápojů). */
  const DRINKS = [
    {
      id: "ristretto",
      name: "Ristretto",
      icon: "i-ristretto",
      variants: [
        { name: "Ristretto", mg: 45 },
        { name: "Dvojité ristretto", mg: 90 },
      ],
    },
    {
      id: "espresso",
      name: "Espresso",
      icon: "i-espresso",
      variants: [
        { name: "Espresso", mg: 63 },
        { name: "Doppio", mg: 126 },
      ],
    },
    {
      id: "lungo",
      name: "Lungo",
      icon: "i-lungo",
      variants: [
        { name: "Lungo", mg: 80 },
        { name: "Dvojité lungo", mg: 160 },
      ],
    },
    {
      id: "doppio",
      name: "Doppio",
      icon: "i-doppio",
      variants: [{ name: "Doppio", mg: 126 }],
    },
    {
      id: "americano",
      name: "Americano",
      icon: "i-americano",
      variants: [
        { name: "Americano", mg: 63 },
        { name: "Dvojité americano", mg: 126 },
      ],
    },
    {
      id: "cappuccino",
      name: "Cappuccino",
      icon: "i-cappuccino",
      variants: [
        { name: "Cappuccino", mg: 63 },
        { name: "Dvojité cappuccino", mg: 126 },
      ],
    },
    {
      id: "macchiato",
      name: "Macchiato",
      icon: "i-macchiato",
      variants: [
        { name: "Macchiato", mg: 63 },
        { name: "Dvojité macchiato", mg: 126 },
      ],
    },
    {
      id: "latte-macchiato",
      name: "Latte macchiato",
      icon: "i-latte-macchiato",
      variants: [
        { name: "Latte macchiato", mg: 63 },
        { name: "Dvojité latte macchiato", mg: 126 },
      ],
    },
    {
      id: "latte",
      name: "Latte",
      icon: "i-latte",
      variants: [
        { name: "Latte", mg: 63 },
        { name: "Dvojité latte", mg: 126 },
      ],
    },
    {
      id: "flat-white",
      name: "Flat white",
      icon: "i-flatwhite",
      variants: [{ name: "Flat white", mg: 130 }],
    },
    {
      id: "filtr",
      name: "Filtr",
      icon: "i-filter",
      variants: [
        { name: "Filtr", mg: 120 },
        { name: "Dvojitý filtr", mg: 240 },
      ],
    },
    {
      id: "energy",
      name: "Energy drink",
      icon: "i-energy",
      kind: "energy",
      variants: [
        { name: "Red Bull", mg: 80 },
        { name: "Monster", mg: 160 },
        { name: "Semtex", mg: 160 },
        { name: "Big Shock", mg: 160 },
      ],
    },
  ];

  const WEEKDAYS = ["Ne", "Po", "Út", "St", "Čt", "Pá", "So"];

  /* ---------- Bezpečný storage ---------- */

  const storage = {
    read(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    },
    write(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        /* Soukromý režim — aplikace funguje i bez ukládání. */
      }
    },
  };

  function loadEntries() {
    const raw = storage.read(STORAGE.entries, []);
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(
        (item) =>
          item &&
          typeof item.name === "string" &&
          Number.isFinite(item.mg) &&
          typeof item.at === "string" &&
          !Number.isNaN(new Date(item.at).getTime())
      )
      .map((item) => ({
        id: String(item.id || item.at),
        name: item.name,
        mg: Math.max(0, Math.round(item.mg)),
        at: item.at,
      }));
  }

  function loadLimit() {
    const raw = Number(storage.read(STORAGE.limit, DEFAULT_LIMIT));
    if (!Number.isFinite(raw)) return DEFAULT_LIMIT;
    return clampLimit(raw);
  }

  function loadPrefs() {
    const raw = storage.read(STORAGE.prefs, {});
    return {
      reminders: Boolean(raw && raw.reminders),
    };
  }

  function loadTheme() {
    try {
      const stored = localStorage.getItem(STORAGE.theme);
      if (stored === "dark" || stored === "light") return stored;
    } catch {
      /* Soukromý režim — použije se výchozí režim. */
    }
    return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(STORAGE.theme, theme);
    } catch {
      /* Soukromý režim — volba vydrží jen do obnovení stránky. */
    }
  }

  function clampLimit(value) {
    const stepped = Math.round(value / LIMIT_STEP) * LIMIT_STEP;
    return Math.min(MAX_LIMIT, Math.max(MIN_LIMIT, stepped));
  }

  /* ---------- Stav ---------- */

  const state = {
    entries: loadEntries(),
    limit: loadLimit(),
    prefs: loadPrefs(),
    theme: loadTheme(),
    selected: { name: "Espresso", mg: 63 },
    drinkId: "espresso",
    pendingDrink: null,
    screen: "home",
    lastFocus: null,
  };

  /* ---------- Vzhled ---------- */

  const THEME_COLORS = {
    light: "#f1e2d1",
    dark: "#140b0d",
  };

  function syncLogoAssets(theme) {
    $$("img[data-logo-dark]").forEach((img) => {
      const src = theme === "dark" ? img.dataset.logoDark : img.dataset.logoLight;
      if (src && img.getAttribute("src") !== src) img.setAttribute("src", src);
    });
  }

  function applyTheme(theme, options = {}) {
    const next = theme === "dark" ? "dark" : "light";

    const commit = () => {
      state.theme = next;
      document.documentElement.dataset.theme = next;
      document.documentElement.style.colorScheme = next;

      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", THEME_COLORS[next]);

      syncLogoAssets(next);

      $$("[data-set-theme]").forEach((button) => {
        const checked = button.dataset.setTheme === next;
        button.setAttribute("aria-checked", String(checked));
        button.tabIndex = checked ? 0 : -1;
      });

      if (options.persist !== false) saveTheme(next);
    };

    const canFade =
      options.animate &&
      typeof document.startViewTransition === "function" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (canFade) {
      document.startViewTransition(commit);
    } else {
      commit();
    }
  }

  /* ---------- DOM ---------- */

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const els = {
    screens: $$(".screen"),
    tabs: $$(".tab"),
    heroDate: $("#heroDate"),
    homeMg: $("#homeMg"),
    homeLimit: $("#homeLimit"),
    homeRemaining: $("#homeRemaining"),
    homeCups: $("#homeCups"),
    hero: $("#caffeineHero"),
    heroWave: $(".hero__wave"),
    heroLiquid: $(".hero__liquid"),
    wavePath: $(".hero__wave .hero__wave-fill"),
    waveCrest: $(".hero__wave .hero__wave-crest"),
    drops: $$(".brew-drop"),
    shell: $("#app"),
    brewDrops: $("#brewDrops"),
    weekMg: $("#weekMg"),
    weekCups: $("#weekCups"),
    weekAvg: $("#weekAvg"),
    statCard: $(".stat-card"),
    chart: $("#weekChart"),
    chartLimit: $("#chartLimit"),
    todayCount: $("#todayCount"),
    todayEntries: $("#todayEntries"),
    limitValue: $("#limitValue"),
    reminders: $("#toggleReminders"),
    overlay: $("#overlay"),
    sheet: $(".sheet"),
    sheetTime: $("#sheetTime"),
    sheetRemaining: $("#sheetRemaining"),
    save: $("#saveCoffee"),
    coffeeGrid: $("#coffeeGrid"),
    coffees: [],
    drinkViews: $("#drinkViews"),
    gridView: $('[data-drink-view="grid"]'),
    variantView: $('[data-drink-view="variants"]'),
    variantTitle: $("#variantTitle"),
    variantKicker: $("#variantKicker"),
    variantList: $("#variantList"),
    toast: $("#toast"),
  };

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Kávová hladina ---------- */

  /* Vlna se nepakuje jako dlaždice, ale kreslí se každý snímek jako SVG cesta ze
     tří nesouměřitelných složek. Každá má vlastní vlnovou délku i vlastní
     rychlost posunu (px/s), takže hladina po kartě doopravdy teče – velké valení
     ujíždí doprava, drobné vlnění proti nim. Amplitudu řídí naplnění, limit a
     čerstvý dotek. */
  const WAVE_STEPS = [
    { waveLength: 518, speed: 21 },
    { waveLength: 246, speed: -13.5 },
    { waveLength: 141, speed: 27 },
  ];
  const BASE_AMPLITUDE_RATIO = 0.041;
  const MIN_AMPLITUDE_PX = 9;
  const MAX_AMPLITUDE_PX = 22;

  /* Doznívání po dopadu kapky – balík vlnění, který se šíří od místa dopadu
     oběma směry a exponenciálně slábne. */
  const RIPPLE_SPEED = 128;
  const RIPPLE_DECAY = 2.3;
  const RIPPLE_WIDTH = 34;
  const RIPPLE_WAVELENGTH = 74;
  const RIPPLE_ONSET = 0.1;
  const RIPPLE_PUSH = 7.6;
  const SURGE_REACH = 122;
  const SURGE_SECONDS = 0.8;

  /* Kapka je pod hladinou až po konci sjezdu hluboko pod povrch, proto +0,2 s. */
  const DROP_PERIOD_S = 1.4;
  const DROP_DELAYS_S = [0, 0.42, 0.84];
  const DRIP_SETTLE_MS =
    Math.max(...DROP_DELAYS_S) * 1000 + (DROP_PERIOD_S + 0.2) * 1000;

  const wave = {
    frame: null,
    time: 0,
    width: 1,
    height: 72,
    baseAmplitude: 8,
    ratio: 0,
    amplitude: 1.1,
    lastFrame: 0,
    /* Dotek: síla a průběh doznívání + stav dopadů jednotlivých kapek. */
    impactX: 0,
    impactStrength: 0,
    impactProgress: 1,
    drops: DROP_DELAYS_S.map((delay) => ({ delay, landed: false })),
    dripStart: 0,
    ripples: [],
  };

  /* Hladina po zápisu nestoupne skokem: drží se na hodnotě před zápisem a
     zvedá se až s každou kapkou, která dopadne. `shown` je to, co je právě
     na obrazovce, `target` skutečný součet dne. */
  const fill = {
    active: false,
    pending: false,
    shown: 0,
    from: 0,
    to: 0,
    steps: 0,
    done: 0,
    target: 0,
  };

  /* Balík vlnění s čelem ve vzdálenosti radius od místa dopadu. */
  function rippleOffset(x) {
    if (!wave.ripples.length) return 0;

    let offset = 0;

    for (const ripple of wave.ripples) {
      const delta = Math.abs(x - ripple.x) - ripple.radius;
      if (delta < -90 || delta > 90) continue;

      const packet = Math.exp(-(delta * delta) / (2 * RIPPLE_WIDTH * RIPPLE_WIDTH));
      if (packet < 0.01) continue;

      const onset = Math.min(1, ripple.age / RIPPLE_ONSET);
      offset +=
        ripple.strength *
        packet *
        onset *
        Math.exp(-ripple.age * RIPPLE_DECAY) *
        Math.cos((delta / RIPPLE_WAVELENGTH) * Math.PI * 2);
    }

    return offset;
  }

  /* Zvednutí a pokles hladiny bezprostředně po dopadu. */
  function surgeOffset(x) {
    if (wave.impactProgress >= 1) return 0;

    const distance = Math.abs(x - wave.impactX);
    if (distance > SURGE_REACH) return 0;

    const reach = 0.28 + 0.72 * Math.cos((distance / SURGE_REACH) * Math.PI * 0.5);
    return wave.impactStrength * reach * Math.sin(Math.PI * wave.impactProgress);
  }

  /* Vertikální pozice hladiny pro dané x – stejný vzorec kreslí cestu i odezvu
     po dopadu kapky. Složky se posouvají různou rychlostí, proto po sobě nikdy
     nezůstává stejný tvar a hladina nedýchá na jednom místě. */
  function surfaceOffsetAt(x) {
    const t = wave.time;
    /* Pomalá deformace mění poměr mezi velkou valenou a drobným vlněním. */
    const morph = 0.055 * Math.sin(t * 0.19) + 0.04 * Math.cos(t * 0.13);
    const weights = [0.44, 0.34 - morph, 0.22 + morph * 0.6];
    let offset = 0;

    for (const [index, step] of WAVE_STEPS.entries()) {
      const phase = (x - t * step.speed) / step.waveLength + morph * index * 0.45;
      offset += weights[index] * Math.sin(phase * Math.PI * 2);
    }

    return (
      wave.baseAmplitude * wave.amplitude * offset + rippleOffset(x) + surgeOffset(x)
    );
  }

  /* ---------- Datum a čísla ---------- */

  function dayKey(date) {
    const d = new Date(date);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function startOfDay(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function isToday(date) {
    return dayKey(date) === dayKey(new Date());
  }

  function formatHeroDate() {
    const d = new Date();
    return `${WEEKDAYS[d.getDay()]} ${d.getDate()}. ${d.getMonth() + 1}.`;
  }

  function formatTime(date) {
    return new Date(date).toLocaleTimeString("cs-CZ", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function pluralCups(count) {
    if (count === 1) return "káva";
    if (count >= 2 && count <= 4) return "kávy";
    return "káv";
  }

  function entriesForDay(date) {
    const key = dayKey(date);
    return state.entries
      .filter((entry) => dayKey(entry.at) === key)
      .sort((a, b) => new Date(b.at) - new Date(a.at));
  }

  function totalForDay(date) {
    return entriesForDay(date).reduce((sum, entry) => sum + entry.mg, 0);
  }

  function todayTotals() {
    const entries = entriesForDay(new Date());
    return {
      entries,
      mg: entries.reduce((sum, entry) => sum + entry.mg, 0),
      cups: entries.length,
    };
  }

  function weekData() {
    const days = [];
    const base = startOfDay(new Date());

    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(base);
      d.setDate(d.getDate() - offset);
      const entries = entriesForDay(d);
      days.push({
        date: d,
        mg: entries.reduce((sum, entry) => sum + entry.mg, 0),
        cups: entries.length,
      });
    }

    return {
      days,
      mg: days.reduce((sum, day) => sum + day.mg, 0),
      cups: days.reduce((sum, day) => sum + day.cups, 0),
    };
  }

  /* ---------- Hlavní render ---------- */

  function render() {
    renderHome();
    renderHistory();
    renderSettings();
    renderSheetMeta();
  }

  function renderHome() {
    const { entries, mg, cups } = todayTotals();
    const remaining = state.limit - mg;
    const ratio = mg / Math.max(state.limit, 1);
    const pct = Math.round(ratio * 100);

    const level = Math.min(100, Math.max(0, ratio * 100));
    wave.ratio = Math.min(1, Math.max(0, ratio));

    /* Během kapání hladina drží rozehranou hodnotu – na skutečný součet ji
       dorovnají až dopady kapek. */
    fill.target = level;
    if (fill.pending && !reducedMotion.matches) {
      /* Čerstvý zápis: hladina zůstane tam, kde byla, a začne stoupat až
         s první kapkou (beginFill v pulseHero). */
      fill.pending = false;
    } else if (!fill.active) {
      fill.pending = false;
      setLevel(level);
    }

    els.hero.dataset.over = String(mg > state.limit);
    els.brewDrops.dataset.over = els.hero.dataset.over;
    els.hero.dataset.empty = String(mg === 0);
    els.homeMg.textContent = String(mg);
    els.homeLimit.textContent = String(state.limit);
    els.homeCups.textContent = `${cups} ${pluralCups(cups)}`;

    if (remaining > 0) {
      els.homeRemaining.textContent = `Zbývá ${remaining} mg do denního limitu`;
    } else if (remaining === 0) {
      els.homeRemaining.textContent = "Denní limit je přesně naplněn";
    } else {
      els.homeRemaining.textContent = `O ${Math.abs(remaining)} mg nad denním limitem`;
    }

    els.hero.setAttribute("aria-valuemax", String(state.limit));
    els.hero.setAttribute("aria-valuenow", String(Math.min(mg, state.limit)));
    els.hero.setAttribute(
      "aria-valuetext",
      `${mg} z ${state.limit} miligramů kofeinu, ${cups} ${pluralCups(cups)}, ${pct} % limitu`
    );

    syncBrewSurface();
  }

  function syncBrewSurface() {
    if (!els.shell || !els.hero || !els.brewDrops) return;

    const shellRect = els.shell.getBoundingClientRect();
    const heroRect = els.hero.getBoundingClientRect();
    const level = Math.min(
      100,
      Math.max(0, parseFloat(els.hero.style.getPropertyValue("--coffee-level")) || 0)
    );
    const surfaceY = heroRect.top - shellRect.top + heroRect.height * (1 - level / 100);

    els.brewDrops.style.setProperty("--brew-surface-y", `${Math.max(0, surfaceY).toFixed(1)}px`);
  }

  /* Nastaví hladinu i proud kapek na stejnou hodnotu; přechod délky dělá CSS,
     takže i skokové zavolání vypadá jako plynulé zvednutí. */
  function setLevel(percent) {
    if (!els.hero) return;

    const value = Math.min(100, Math.max(0, percent));
    fill.shown = value;
    els.hero.style.setProperty("--coffee-level", `${value}%`);
    syncBrewSurface();
  }

  /* Po zápisu: hladina startuje tam, kde byla, a roste po dopadech kapek. */
  function beginFill(target, steps = DROP_DELAYS_S.length) {
    fill.from = fill.shown;
    fill.to = Math.max(fill.from, target);
    fill.steps = Math.max(1, steps);
    fill.done = 0;
    fill.active = fill.to - fill.from > 0.05;

    if (!fill.active) setLevel(target);
  }

  /* Jeden dopad = jeden díl cesty nahoru. */
  function advanceFill() {
    if (!fill.active) return;

    fill.done += 1;
    const progress = Math.min(1, fill.done / fill.steps);
    setLevel(fill.from + (fill.to - fill.from) * progress);

    if (progress >= 1) fill.active = false;
  }

  /* Přerušené kapání (jiná obrazovka, skrytá karta) hladinu dorovná. */
  function finishFill() {
    if (!fill.active) return;

    fill.active = false;
    setLevel(fill.target);
  }

  function syncWaveSize() {
    if (!els.heroWave) return;

    const rect = els.heroWave.getBoundingClientRect();
    wave.width = Math.max(1, rect.width);
    wave.height = Math.max(1, rect.height);
    wave.baseAmplitude = Math.min(
      MAX_AMPLITUDE_PX,
      Math.max(MIN_AMPLITUDE_PX, wave.width * BASE_AMPLITUDE_RATIO),
      wave.height * 0.42
    );
    renderWave();
  }

  function waveTarget() {
    const ratio = Math.min(1, Math.max(0, wave.ratio));
    let target = (1.16 - ratio * 0.2) * (els.hero.dataset.over === "true" ? 1.12 : 1);

    if (els.hero.classList.contains("is-brewing")) target *= 1.12;

    /* Čerstvý dopad rozvlní hladinu víc, než je její běžný provoz. */
    let energy = 0;
    for (const ripple of wave.ripples) {
      energy = Math.max(energy, (ripple.strength / RIPPLE_PUSH) * Math.exp(-ripple.age * RIPPLE_DECAY));
    }
    return target + Math.min(0.5, energy * 0.5);
  }

  function renderWave() {
    if (!els.wavePath || wave.width <= 1) return;

    if (reducedMotion.matches && !wave.frame) {
      wave.time = 1.65;
      wave.amplitude = waveTarget() * 0.72;
    }

    const edge = 6;
    const totalWidth = wave.width + edge * 2;
    const segments = Math.max(26, Math.min(40, Math.round(wave.width / 12)));
    const step = totalWidth / segments;
    const center = wave.height / 2;
    const points = [];

    for (let i = 0; i <= segments; i += 1) {
      const x = -edge + i * step;
      points.push([x, center + surfaceOffsetAt(x)]);
    }

    const rounded = (value) => Math.round(value * 100) / 100;
    let curve = `M${rounded(points[0][0])},${rounded(points[0][1])}`;

    for (let i = 0; i < points.length - 1; i += 1) {
      const previous = points[i - 1] || points[i];
      const start = points[i];
      const end = points[i + 1];
      const next = points[i + 2] || end;

      curve += `C${rounded(start[0] + (end[0] - previous[0]) / 6)},${rounded(
        start[1] + (end[1] - previous[1]) / 6
      )} ${rounded(end[0] - (next[0] - start[0]) / 6)},${rounded(
        end[1] - (next[1] - start[1]) / 6
      )} ${rounded(end[0])},${rounded(end[1])}`;
    }

    const left = rounded(points[0][0]);
    const right = rounded(points.at(-1)[0]);
    /* Pás kávy sahá hlouběji, než začíná podkladový gradient (56 px) – jinak
       by se nad hladinou objevila rovná hrana staré animace. */
    const bottom = rounded(wave.height + 28);

    els.wavePath.setAttribute("d", `${curve}L${right},${bottom} L${left},${bottom} Z`);
    if (els.waveCrest) els.waveCrest.setAttribute("d", curve);
  }

  /* Dozvuk dopadu je jen v samotné hladině – vlna se v místě dotyku ohne a
     rozejde se od něj do stran. Žádné kreslené prstence nad hladinou. */
  function makeRipple(x, strength) {
    if (reducedMotion.matches) return;

    /* Souběžně stačí čtyři vlnky, starší se zahazují. */
    if (wave.ripples.length >= 4) wave.ripples.shift();

    wave.ripples.push({ x, strength, age: 0, radius: 0 });
    wave.impactX = x;
    wave.impactStrength = strength * 0.62;
    wave.impactProgress = 0;
  }

  function advanceRipples(delta) {
    if (!wave.ripples.length && wave.impactProgress >= 1) return;

    for (let i = wave.ripples.length - 1; i >= 0; i -= 1) {
      const ripple = wave.ripples[i];
      ripple.age += delta;
      ripple.radius = RIPPLE_SPEED * ripple.age;

      if (ripple.age * RIPPLE_DECAY > 4.6) wave.ripples.splice(i, 1);
    }

    if (wave.impactProgress < 1) {
      wave.impactProgress = Math.min(1, wave.impactProgress + delta / SURGE_SECONDS);
    }
  }

  /* Hladina je horní hrana tekutiny – přesně tam, kde kapka končí. Počítá se z
     reálného rámečku, takže dopad sedí i během plynulého doběhnutí hladiny. */
  function surfaceLineY() {
    if (!els.heroLiquid) return els.hero.getBoundingClientRect().bottom;
    return els.heroLiquid.getBoundingClientRect().top;
  }

  /* Kapka dopadla ve chvíli, kdy její spodní okraj klesne pod hladinu. Hodnotí se
     i zpoždění animace, takže každý ze tří proudů má svůj vlastní okamžik. */
  function checkDripLandings(now) {
    if (reducedMotion.matches || !els.hero.classList.contains("is-brewing")) return;

    const heroRect = els.hero.getBoundingClientRect();
    if (heroRect.height <= 0) return;

    const surfaceY = surfaceLineY();
    const elapsed = now - wave.dripStart;

    els.drops.forEach((element, index) => {
      const drop = wave.drops[index];
      if (!drop || drop.landed) return;

      /* Kapka startuje až po svém zpoždění, předtím nemá smysl ji sledovat. */
      if (elapsed < drop.delay * 1000) return;

      const rect = element.getBoundingClientRect();
      if (rect.height <= 0 || rect.bottom < surfaceY) return;

      drop.landed = true;
      makeRipple(
        rect.left + rect.width / 2 - (els.heroWave?.getBoundingClientRect().left ?? heroRect.left),
        RIPPLE_PUSH * (1 - index * 0.16)
      );
      advanceFill();
    });
  }

  function resetDrip() {
    for (const drop of wave.drops) drop.landed = false;
    wave.dripStart = performance.now();

    wave.ripples.length = 0;
    wave.impactProgress = 1;
    wave.impactStrength = 0;
  }

  function animateWave(timestamp) {
    if (!wave.frame) return;

    const delta = wave.lastFrame ? Math.min(80, timestamp - wave.lastFrame) / 1000 : 0;
    wave.lastFrame = timestamp;
    wave.time += delta;

    checkDripLandings(timestamp);
    advanceRipples(delta);

    const target = waveTarget();
    wave.amplitude += (target - wave.amplitude) * Math.min(1, delta * 2.6);
    renderWave();

    wave.frame = window.requestAnimationFrame(animateWave);
  }

  function startWave() {
    syncWaveSize();

    if (!els.wavePath || reducedMotion.matches || state.screen !== "home" || document.hidden) {
      stopWave();
      renderWave();
      return;
    }

    if (wave.frame) return;

    wave.lastFrame = 0;
    wave.amplitude = waveTarget();
    wave.frame = window.requestAnimationFrame(animateWave);
  }

  function stopWave() {
    if (!wave.frame) return;

    window.cancelAnimationFrame(wave.frame);
    wave.frame = null;
    wave.lastFrame = 0;
    finishFill();
    resetDrip();
  }

  function renderHistory() {
    const week = weekData();
    const avg = Math.round(week.mg / week.days.length);

    els.weekMg.textContent = String(week.mg);
    els.weekCups.textContent = `${week.cups} ${pluralCups(week.cups)}`;
    els.weekAvg.textContent = String(avg);
    els.chartLimit.textContent = `limit ${state.limit} mg`;
    els.statCard.classList.toggle("is-empty", week.mg === 0);

    renderChart(week.days);
    renderTodayEntries();
  }

  function renderChart(days) {
    const max = Math.max(state.limit, ...days.map((day) => day.mg), 1);
    els.chart.replaceChildren();

    days.forEach((day, index) => {
      const wrap = document.createElement("div");
      wrap.className = "chart__day";
      if (isToday(day.date)) wrap.classList.add("chart__day--today");

      const barwrap = document.createElement("div");
      barwrap.className = "chart__barwrap";

      if (day.mg > 0) {
        const value = document.createElement("span");
        value.className = "chart__value";
        value.textContent = String(day.mg);
        barwrap.append(value);
      }

      const bar = document.createElement("div");
      bar.className = "chart__bar" + (day.mg > 0 ? "" : " chart__bar--empty");
      if (isToday(day.date) && day.mg > 0) bar.classList.add("chart__bar--today");
      bar.style.height = `${day.mg > 0 ? Math.max(8, (day.mg / max) * 100) : 4}%`;
      bar.style.setProperty("--i", String(index));
      bar.title = `${WEEKDAYS[day.date.getDay()]} ${day.date.getDate()}. ${day.date.getMonth() + 1}. · ${day.mg} mg`;
      barwrap.append(bar);

      const label = document.createElement("span");
      label.className = "chart__label";
      label.textContent = WEEKDAYS[day.date.getDay()];

      wrap.append(barwrap, label);
      els.chart.append(wrap);
    });
  }

  function renderTodayEntries() {
    const { entries, cups } = todayTotals();
    els.todayCount.textContent = `${cups} ${pluralCups(cups)}`;

    if (!entries.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.innerHTML = `
        <span class="empty__icon">
          <svg class="icon"><use href="#i-cup"></use></svg>
        </span>
        <p class="empty__title">Zatím žádná káva</p>
        <p class="empty__text">Až zapíšeš první šálek, objeví se tady.</p>
        <button class="btn-soft" type="button" data-open-sheet>
          <svg class="icon"><use href="#i-plus"></use></svg>
          Zapsat kávu
        </button>`;
      els.todayEntries.replaceChildren(empty);
      return;
    }

    const list = document.createDocumentFragment();

    entries.forEach((entry) => {
      const row = document.createElement("div");
      row.className = "entry";

      const icon = document.createElement("span");
      icon.className = "entry__icon";
      icon.innerHTML = '<svg class="icon"><use href="#i-cup"></use></svg>';

      const text = document.createElement("div");
      text.className = "entry__text";

      const name = document.createElement("span");
      name.className = "entry__name";
      name.textContent = entry.name;

      const time = document.createElement("span");
      time.className = "entry__time";
      time.textContent = formatTime(entry.at);

      text.append(name, time);

      const mg = document.createElement("span");
      mg.className = "entry__mg";
      mg.textContent = `${entry.mg} mg`;

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "entry__delete";
      remove.setAttribute("aria-label", `Smazat ${entry.name}`);
      remove.dataset.deleteId = entry.id;
      remove.innerHTML = '<svg class="icon"><use href="#i-trash"></use></svg>';

      row.append(icon, text, mg, remove);
      list.append(row);
    });

    els.todayEntries.replaceChildren(list);
  }

  function renderSettings() {
    els.limitValue.textContent = String(state.limit);
    els.reminders.checked = state.prefs.reminders;
  }

  /* ---------- Metainfo bottom sheetu ---------- */

  function drinkById(id) {
    return DRINKS.find((drink) => drink.id === id) || null;
  }

  function variantIsSelected(drink, variant) {
    return (
      state.drinkId === drink.id &&
      state.selected &&
      state.selected.name === variant.name &&
      Number(state.selected.mg) === Number(variant.mg)
    );
  }

  function mgLabel(drink) {
    if (drink.kind === "energy") {
      const values = drink.variants.map((variant) => variant.mg);
      return `${Math.min(...values)}–${Math.max(...values)} mg`;
    }
    if (drink.variants.length > 1) {
      return `${drink.variants[0].mg} / ${drink.variants[1].mg} mg`;
    }
    return `${drink.variants[0].mg} mg`;
  }

  function renderDrinkGrid() {
    els.coffeeGrid.innerHTML = DRINKS.map((drink) => {
      const selected = drink.id === state.drinkId;
      const multi = drink.variants.length > 1;
      return `<button class="coffee${selected ? " is-selected" : ""}${
        drink.kind === "energy" ? " coffee--energy" : ""
      }" type="button" role="radio" aria-checked="${selected}" data-drink-id="${drink.id}">
        <span class="coffee__art"><svg class="icon"><use href="#${drink.icon}"></use></svg></span>
        <span class="coffee__name">${drink.name}</span>
        <span class="coffee__mg">${mgLabel(drink)}</span>
        ${
          multi
            ? '<span class="coffee__more" aria-hidden="true"><svg class="icon icon--12"><use href="#i-chevron"></use></svg></span>'
            : ""
        }
      </button>`;
    }).join("");

    els.coffees = $$(".coffee", els.coffeeGrid);
  }

  function updateGridSelection() {
    els.coffees.forEach((coffee) => {
      const selected = coffee.dataset.drinkId === state.drinkId;
      coffee.classList.toggle("is-selected", selected);
      coffee.setAttribute("aria-checked", String(selected));
    });
  }

  function renderVariants(drink) {
    state.pendingDrink = drink;
    els.variantTitle.textContent = drink.name;
    els.variantKicker.textContent = drink.kind === "energy" ? "Vyber značku" : "Vyber dávku";
    els.variantList.innerHTML = drink.variants
      .map((variant, index) => {
        const active = variantIsSelected(drink, variant);
        return `<button class="drink-variant${active ? " is-selected" : ""}" type="button" role="radio" aria-checked="${active}" data-variant-index="${index}">
          <span class="drink-variant__art"><svg class="icon"><use href="#${drink.icon}"></use></svg></span>
          <span class="drink-variant__text"><strong>${variant.name}</strong><small>${variant.mg} mg</small></span>
          <span class="drink-variant__check"><svg class="icon icon--12"><use href="#i-check"></use></svg></span>
        </button>`;
      })
      .join("");
  }

  function showView(name, options = {}) {
    const variants = name === "variants";
    els.gridView.hidden = variants;
    els.variantView.hidden = !variants;
    els.drinkViews.dataset.view = name;

    if (options.scroll) els.sheet.scrollTop = 0;
    if (options.focus) {
      window.requestAnimationFrame(() => {
        const target = variants
          ? els.variantList.querySelector(".is-selected") ||
            els.variantList.querySelector(".drink-variant")
          : els.coffeeGrid.querySelector(".is-selected") || els.coffees[0];
        target?.focus({ preventScroll: true });
      });
    }
  }

  function selectVariant(drink, variant) {
    state.drinkId = drink.id;
    state.selected = { name: variant.name, mg: Number(variant.mg) };

    updateGridSelection();
    $$(".drink-variant", els.variantList).forEach((button) => {
      const item = drink.variants[Number(button.dataset.variantIndex)];
      const selected = item === variant;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-checked", String(selected));
    });

    renderSheetMeta();
  }

  function openDrink(drink) {
    if (!drink) return;

    if (drink.variants.length > 1) {
      renderVariants(drink);
      showView("variants", { scroll: true, focus: true });
      return;
    }

    selectVariant(drink, drink.variants[0]);
    showView("grid");
  }

  function renderSheetMeta() {
    const selected = state.selected || DRINKS[0].variants[0];
    const mg = Number(selected.mg) || 0;
    const remaining = state.limit - totalForDay(new Date()) - mg;

    els.sheetRemaining.textContent =
      remaining >= 0 ? `${remaining} mg` : `překročeno o ${Math.abs(remaining)} mg`;
    els.sheetTime.textContent = "Teď";
  }

  /* ---------- Navigace ---------- */

  function setScreen(name, options = {}) {
    if (!["home", "history", "settings"].includes(name)) return;

    state.screen = name;
    els.screens.forEach((screen) => {
      const active = screen.dataset.screen === name;
      screen.hidden = !active;
      screen.classList.toggle("is-active", active);
      if (active && options.scrollTop !== false) screen.scrollTop = 0;
    });

    els.tabs.forEach((tab) => {
      const active = tab.dataset.screenTarget === name;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });

    render();
    startWave();
  }

  /* ---------- Bottom sheet ---------- */

  function openSheet(opener) {
    state.lastFocus = opener || document.activeElement;
    els.overlay.hidden = false;

    showView("grid", { scroll: true });
    renderSheetMeta();
    window.requestAnimationFrame(() => {
      (els.coffeeGrid.querySelector(".is-selected") || els.coffees[0])?.focus({
        preventScroll: true,
      });
    });
  }

  function closeSheet() {
    if (els.overlay.hidden) return;
    els.overlay.hidden = true;
    if (state.lastFocus && typeof state.lastFocus.focus === "function") {
      state.lastFocus.focus({ preventScroll: true });
    }
  }

  function saveCoffee() {
    const selected = state.selected || DRINKS[0].variants[0];
    const entry = {
      id:
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `e-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      name: selected.name,
      mg: Number(selected.mg),
      at: new Date().toISOString(),
    };

    state.entries.push(entry);
    storage.write(STORAGE.entries, state.entries);

    closeSheet();
    /* Hladina se nezvedne hned: render jen zapíše cíl, nahoru ji vytáhnou
       dopady kapek v pulseHero(). */
    fill.pending = true;
    render();
    pulseHero();
    showToast(`${entry.name} zapsáno · ${entry.mg} mg`);
  }

  function pulseHero() {
    els.hero.classList.remove("is-sipping", "is-brewing");
    els.brewDrops.classList.remove("is-brewing");
    void els.hero.offsetWidth;
    els.hero.classList.add("is-sipping", "is-brewing");
    els.brewDrops.classList.add("is-brewing");

    resetDrip();
    /* Bez animace nemá smysl čekat na dopady – hladina se dorovná hned. */
    if (reducedMotion.matches) {
      fill.active = false;
      fill.pending = false;
      setLevel(fill.target);
    } else {
      beginFill(fill.target);
    }

    window.clearTimeout(pulseHero.timer);
    window.clearTimeout(pulseHero.brewTimer);
    pulseHero.timer = window.setTimeout(() => {
      els.hero.classList.remove("is-sipping");
    }, 900);

    /* Animace nehasne uprostřed letu: kapce trvá 1,4 s, než prolétne od rámečku
       ke hladině, a počkat musí i poslední kapka, až se pod ni noří. */
    pulseHero.brewTimer = window.setTimeout(finishDrip, DRIP_SETTLE_MS);
  }

  /* Jistka – dokud není každá kapka pod hladinou, kapky nezhasínají. */
  function finishDrip(attempt = 0) {
    const pending = wave.drops.some((drop) => !drop.landed);

    if (pending && attempt < 12 && wave.frame && !reducedMotion.matches) {
      pulseHero.brewTimer = window.setTimeout(() => finishDrip(attempt + 1), 180);
      return;
    }

    els.hero.classList.remove("is-brewing");
    els.brewDrops.classList.remove("is-brewing");
    finishFill();
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("is-visible");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => {
      els.toast.classList.remove("is-visible");
    }, 2400);
  }

  /* ---------- Události ---------- */

  function handleClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const themeButton = target.closest("[data-set-theme]");
    if (themeButton) {
      applyTheme(themeButton.dataset.setTheme, {
        animate: themeButton.dataset.setTheme !== state.theme,
      });
      return;
    }

    const screenTarget = target.closest("[data-screen-target]");
    if (screenTarget) {
      setScreen(screenTarget.dataset.screenTarget);
      return;
    }

    const open = target.closest("[data-open-sheet]");
    if (open) {
      openSheet(open);
      return;
    }

    if (target.closest("[data-close-sheet]")) {
      closeSheet();
      return;
    }

    if (target.closest("[data-variant-back]")) {
      showView("grid", { scroll: true, focus: true });
      return;
    }

    const variantButton = target.closest(".drink-variant");
    if (variantButton) {
      const drink = state.pendingDrink;
      if (!drink) return;
      const variant = drink.variants[Number(variantButton.dataset.variantIndex)];
      if (variant) selectVariant(drink, variant);
      return;
    }

    const coffee = target.closest(".coffee");
    if (coffee) {
      openDrink(drinkById(coffee.dataset.drinkId));
      return;
    }

    const limitButton = target.closest("[data-limit]");
    if (limitButton) {
      const delta = Number(limitButton.dataset.limit);
      state.limit = clampLimit(state.limit + delta);
      storage.write(STORAGE.limit, state.limit);
      render();
      return;
    }

    const deleteButton = target.closest("[data-delete-id]");
    if (deleteButton) {
      const id = deleteButton.dataset.deleteId;
      const removed = state.entries.find((entry) => entry.id === id);
      state.entries = state.entries.filter((entry) => entry.id !== id);
      storage.write(STORAGE.entries, state.entries);
      render();
      if (removed) showToast(`${removed.name} odebráno`);
      return;
    }

    if (target.closest("#saveCoffee")) {
      saveCoffee();
    }
  }

  function handleKeydown(event) {
    if (event.key === "Escape" && !els.overlay.hidden) {
      closeSheet();
      return;
    }

    const themeFocused = document.activeElement?.closest?.("[data-set-theme]");
    if (themeFocused && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      event.preventDefault();
      const nextTheme = state.theme === "dark" ? "light" : "dark";
      applyTheme(nextTheme, { animate: true });
      $(`[data-set-theme="${nextTheme}"]`)?.focus();
      return;
    }

    if (event.key !== "Tab" || els.overlay.hidden) return;

    const focusables = $$(
      'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      els.sheet
    ).filter((el) => el.offsetParent !== null);

    if (!focusables.length) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* ---------- Start ---------- */

  document.addEventListener("click", handleClick);
  document.addEventListener("keydown", handleKeydown);

  window.addEventListener(
    "resize",
    () => {
      syncBrewSurface();
      syncWaveSize();
    },
    { passive: true }
  );

  window.addEventListener("load", syncBrewSurface, { once: true });

  if (document.fonts?.ready) {
    document.fonts.ready.then(syncBrewSurface);
  }

  if ("ResizeObserver" in window) {
    const layoutObserver = new ResizeObserver(() => {
      syncBrewSurface();
      syncWaveSize();
    });

    layoutObserver.observe(els.hero);
    if (els.heroWave) layoutObserver.observe(els.heroWave);
  }

  document.addEventListener("visibilitychange", startWave);

  if (reducedMotion.addEventListener) {
    reducedMotion.addEventListener("change", startWave);
  } else {
    reducedMotion.addListener(startWave);
  }

  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE.theme) return;
    applyTheme(event.newValue === "dark" ? "dark" : "light", { persist: false });
  });

  els.reminders.addEventListener("change", () => {
    state.prefs.reminders = els.reminders.checked;
    storage.write(STORAGE.prefs, state.prefs);
  });

  applyTheme(state.theme, { persist: false });
  els.heroDate.textContent = formatHeroDate();
  renderDrinkGrid();
  render();
  startWave();

  // Malý úklid po animaci stránky
  window.setTimeout(() => {
    document.documentElement.classList.add("is-ready");
  }, 60);
})();
