// Rodinny fotoramecek - logika slideshow.
// Zadne tlacitka, zadne ovladani - jen se pusti a bezi samo.

// ---------------------------------------------------------------------------
// KONSTANTY - snadno upravitelne casy a rychlost slideshow.
// ---------------------------------------------------------------------------
const OKNO_START = "13:00";   // od tohoto casu (vcetne) se pres den zobrazuji jen DNESNI fotky
const OKNO_KONEC = "17:00";   // do tohoto casu (vcetne) plati stejne pravidlo
const INTERVAL_SEKUND = 10;   // jak dlouho se drzi jedna fotka na obrazovce
const OBNOVA_SEZNAMU_MS = 60 * 1000; // jak casto se stahuje novy seznam fotek ze serveru

// ---------------------------------------------------------------------------
// Stav aplikace
// ---------------------------------------------------------------------------
let vsechnyPolozky = [];     // posledni seznam prijaty ze serveru
let frontaZobrazeni = [];    // fronta polozek k prehrani (zamichana)
let jeVOkneOd = null;        // posledni znamy stav "jsme v case 13-17?"
let aktivniVrstva = 0;       // index vrstvy (0 nebo 1), ktera je prave videt
let casovac = null;          // handle na setTimeout mezi fotkami
let poslednePocet = null;    // pocet polozek pri poslednim nacteni - pro detekci novych fotek
let celkemVeFronte = 0;      // kolik polozek mela fronta pri sestaveni
let poziceVeFronte = 0;      // kolikata polozka se prave zobrazuje

const vrstvy = [document.getElementById("layer0"), document.getElementById("layer1")];
const pocitadloEl = document.getElementById("pocitadlo");

// ---------------------------------------------------------------------------
// Pomocne funkce pro cas
// ---------------------------------------------------------------------------

function naMinuty(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function jsmeVOkne() {
  const ted = new Date();
  const tedMinuty = ted.getHours() * 60 + ted.getMinutes();
  return tedMinuty >= naMinuty(OKNO_START) && tedMinuty <= naMinuty(OKNO_KONEC);
}

function jeDnes(datumString) {
  const datumSouboru = new Date(datumString);
  const ted = new Date();
  return (
    datumSouboru.getFullYear() === ted.getFullYear() &&
    datumSouboru.getMonth() === ted.getMonth() &&
    datumSouboru.getDate() === ted.getDate()
  );
}

function zamichej(pole) {
  const kopie = pole.slice();
  for (let i = kopie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
  }
  return kopie;
}

// ---------------------------------------------------------------------------
// Sestaveni fronty k prehrani
// ---------------------------------------------------------------------------
function sestavFrontu() {
  if (vsechnyPolozky.length === 0) return [];

  if (jsmeVOkne()) {
    const dnesni = vsechnyPolozky.filter((p) => jeDnes(p.createdAt));
    if (dnesni.length > 0) return zamichej(dnesni);
    return zamichej(vsechnyPolozky);
  }

  return zamichej(vsechnyPolozky);
}

function dalsiPolozka() {
  if (frontaZobrazeni.length === 0) {
    frontaZobrazeni = sestavFrontu();
    celkemVeFronte = frontaZobrazeni.length;
    poziceVeFronte = 0;
  }
  if (frontaZobrazeni.length === 0) return null;
  poziceVeFronte++;
  return frontaZobrazeni.shift();
}

// ---------------------------------------------------------------------------
// Nacitani seznamu ze serveru
// ---------------------------------------------------------------------------
async function nactiSeznamZeSeveru() {
  try {
    const odpoved = await fetch("/api/photos");
    if (!odpoved.ok) throw new Error("Server vratil chybu " + odpoved.status);
    vsechnyPolozky = await odpoved.json();
  } catch (chyba) {
    console.error("Nepodarilo se nacist seznam fotek, zkusim to znovu za chvili:", chyba);
  }
}

function zkontrolujZmenuOkna() {
  const ted = jsmeVOkne();
  if (jeVOkneOd !== null && ted !== jeVOkneOd) {
    frontaZobrazeni = [];
  }
  jeVOkneOd = ted;

  // Pribyla nova fotka? Zahodime frontu, aby se zaradila hned
  // a necekalo se na dojeti cele stavajici fronty.
  if (poslednePocet !== null && vsechnyPolozky.length !== poslednePocet) {
    frontaZobrazeni = [];
  }
  poslednePocet = vsechnyPolozky.length;
}

async function pravidelnaAktualizace() {
  await nactiSeznamZeSeveru();
  zkontrolujZmenuOkna();
}

// ---------------------------------------------------------------------------
// Pocitadlo v pravem dolnim rohu
// ---------------------------------------------------------------------------
// V okne 13-17 ukazuje pozici mezi dnesnimi, jinak mezi vsemi.
function aktualizujPocitadlo() {
  if (!pocitadloEl || celkemVeFronte === 0) return;
  const popisek = jsmeVOkne() ? "nové" : "celkem";
  pocitadloEl.textContent = poziceVeFronte + "/" + celkemVeFronte + " " + popisek;
}

// ---------------------------------------------------------------------------
// Vykreslovani (crossfade mezi dvema vrstvami)
// ---------------------------------------------------------------------------

function vycistiVrstvu(vrstva) {
  const video = vrstva.querySelector("video");
  if (video) {
    video.pause();
    video.src = "";
  }
  vrstva.innerHTML = "";
}

function zobrazPolozku(polozka) {
  const novaVrstva = vrstvy[1 - aktivniVrstva];
  const staraVrstva = vrstvy[aktivniVrstva];

  vycistiVrstvu(novaVrstva);

  // Prechod se spusti az ve chvili, kdy je obsah opravdu pripraveny.
  function dokonciPrechod() {
    void novaVrstva.offsetWidth;

    novaVrstva.classList.add("visible");
    staraVrstva.classList.remove("visible");

    aktivniVrstva = 1 - aktivniVrstva;
    aktualizujPocitadlo();

    setTimeout(() => vycistiVrstvu(staraVrstva), 1000);

    if (polozka.type === "image") {
      if (casovac) clearTimeout(casovac);
      casovac = setTimeout(naslednujiciKrok, INTERVAL_SEKUND * 1000);
    }
    // U videa zadny casovac - dalsi krok prijde udalosti "ended".
  }

  if (polozka.type === "video") {
    const element = document.createElement("video");
    element.src = polozka.url;
    element.autoplay = true;
    element.muted = false;
    element.playsInline = true;
    element.addEventListener("ended", naslednujiciKrok);
    element.addEventListener("error", () => setTimeout(naslednujiciKrok, 1000));
    novaVrstva.appendChild(element);
    dokonciPrechod();
  } else {
    // Obrazek nejprve nacteme do pameti a teprve po dokonceni ho zobrazime.
    // Bez toho by se prolnula jeste prazdna vrstva - odtud cerna obrazovka.
    const predNacteni = new Image();
    predNacteni.onload = () => {
      const element = document.createElement("img");
      element.src = polozka.url;
      element.alt = "";
      novaVrstva.appendChild(element);
      dokonciPrechod();
    };
    predNacteni.onerror = () => setTimeout(naslednujiciKrok, 1000);
    predNacteni.src = polozka.url;
  }
}

function naslednujiciKrok() {
  const polozka = dalsiPolozka();
  if (!polozka) {
    if (casovac) clearTimeout(casovac);
    casovac = setTimeout(naslednujiciKrok, 5000);
    return;
  }
  zobrazPolozku(polozka);
}

// ---------------------------------------------------------------------------
// Udrzeni stranky zive
// ---------------------------------------------------------------------------
let wakeLock = null;

async function ziskejWakeLock() {
  try {
    if ("wakeLock" in navigator) {
      wakeLock = await navigator.wakeLock.request("screen");
    }
  } catch (e) {
    console.log("Wake lock se nepodarilo ziskat:", e);
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    ziskejWakeLock();
    pravidelnaAktualizace();
  }
});

// ---------------------------------------------------------------------------
// Start aplikace
// ---------------------------------------------------------------------------
async function start() {
  ziskejWakeLock();
  await pravidelnaAktualizace();
  setInterval(pravidelnaAktualizace, OBNOVA_SEZNAMU_MS);
  naslednujiciKrok();
}

start();
