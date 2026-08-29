// Rodinny fotoramecek - jednoduchy server bezici primo na telefonu (v Termuxu).
// Cte fotky a videa NAPRIMO ze slozek, kam si je uklada WhatsApp - nic nekopiruje,
// nic neprejmenovava, jen je servíruje do prohlizece.

const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;

// ---------------------------------------------------------------------------
// KONSTANTY - cesty ke slozkam WhatsAppu. Pokud by WhatsApp na tvem telefonu
// ukladal soubory jinam, staci upravit tyto dve cesty.
// Cesta je vzdy relativni k domovske slozce Termuxu (~/storage/shared musi
// existovat - vytvori se prikazem "termux-setup-storage", viz README).
// ---------------------------------------------------------------------------
const HOME = require("os").homedir();
const IMAGES_DIR = path.join(
  HOME,
  "storage",
  "shared",
  "Android",
  "media",
  "com.whatsapp",
  "WhatsApp",
  "Media",
  "WhatsApp Images"
);
const VIDEOS_DIR = path.join(
  HOME,
  "storage",
  "shared",
  "Android",
  "media",
  "com.whatsapp",
  "WhatsApp",
  "Media",
  "WhatsApp Video"
);

// Pripony souboru, ktere budeme brat v uvahu (WhatsApp jinak neuklada).
const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];
const VIDEO_EXTENSIONS = [".mp4", ".3gp", ".mov"];

// Nazvy souboru, ktere WhatsApp umi vytvorit, ale nejsou to skutecne fotky/videa
// od lidi (napr. docasne .pending soubory pri stahovani) - ty preskocime.
function jeSkutecnyMedialniSoubor(nazevSouboru) {
  return !nazevSouboru.startsWith(".");
}

// Precte jednu slozku a vrati seznam polozek se zakladnimi udaji o souboru.
function nactiSlozku(slozka, pripony, typ) {
  let soubory;
  try {
    soubory = fs.readdirSync(slozka);
  } catch (chyba) {
    // Slozka nemusi jeste existovat (napr. WhatsApp jeste neprijal zadnou
    // fotku/video) - to neni chyba, jen vratime prazdny seznam.
    console.log(`Slozku se nepodarilo precist (${typ}): ${slozka} - ${chyba.message}`);
    return [];
  }

  const polozky = [];
  for (const nazev of soubory) {
    if (!jeSkutecnyMedialniSoubor(nazev)) continue;
    const pripona = path.extname(nazev).toLowerCase();
    if (!pripony.includes(pripona)) continue;

    const plnaCesta = path.join(slozka, nazev);
    try {
      const info = fs.statSync(plnaCesta);
      if (!info.isFile()) continue;
      polozky.push({
        filename: nazev,
        url: `/media/${typ === "image" ? "images" : "videos"}/${encodeURIComponent(nazev)}`,
        type: typ,
        createdAt: info.mtime.toISOString(),
      });
    } catch (chyba) {
      // Soubor mohl mezitim zmizet (napr. se prave stahuje) - preskocime ho.
      continue;
    }
  }
  return polozky;
}

// Endpoint pro frontend - vrati seznam vsech fotek a videi, od nejnovejsich.
app.get("/api/photos", (req, res) => {
  const obrazky = nactiSlozku(IMAGES_DIR, IMAGE_EXTENSIONS, "image");
  const videa = nactiSlozku(VIDEOS_DIR, VIDEO_EXTENSIONS, "video");
  const vse = obrazky.concat(videa);
  vse.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(vse);
});

// Bezpecne servirovani samotnych souboru - jen podle nazvu souboru (bez cest),
// primo ze spravne slozky. Diky path.basename nejde pozadat o jiny soubor
// nez ten, co lezi primo v dane WhatsApp slozce.
function servirujSlozku(slozka) {
  return (req, res) => {
    const nazev = path.basename(decodeURIComponent(req.params.filename));
    const plnaCesta = path.join(slozka, nazev);
    res.sendFile(plnaCesta, (chyba) => {
      if (chyba && !res.headersSent) {
        res.status(404).end();
      }
    });
  };
}

app.get("/media/images/:filename", servirujSlozku(IMAGES_DIR));
app.get("/media/videos/:filename", servirujSlozku(VIDEOS_DIR));

// Staticke soubory frontendu (HTML, CSS, JS).
app.use(express.static(path.join(__dirname, "public")));

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Rodinny fotoramecek bezi na http://localhost:${PORT}`);
  console.log(`Fotky se ctou z: ${IMAGES_DIR}`);
  console.log(`Videa se ctou z: ${VIDEOS_DIR}`);
});
