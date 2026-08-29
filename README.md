# Rodinný fotorámeček

Jednoduchá aplikace, která z telefonu udělá digitální fotorámeček. Telefon
přijímá fotky a videa přes WhatsApp jako obvykle a sám je pak promítá jako
slideshow ve svém vlastním prohlížeči. Nic dalšího není potřeba — žádný další
telefon, žádné přihlašování, žádný účet, žádný Tasker.

**Důležité:** WhatsApp popisky (texty napsané k fotce) se nezobrazují — vidět
jsou jen samotné fotky a videa.

---

## a) Instalace (udělá se jen jednou)

1. Stáhni si a nainstaluj aplikaci **Termux** — ale **jen z F-Droid**, ne
   z Google Play (verze na Google Play je zastaralá a nefunguje správně):
   - Otevři v telefonu: https://f-droid.org/packages/com.termux/
   - Stáhni a nainstaluj.

2. Otevři Termux a postupně napiš tyto příkazy (po každém stiskni Enter,
   počkej než doběhne):

   ```bash
   pkg update -y
   ```

   ```bash
   pkg install nodejs -y
   ```

   ```bash
   termux-setup-storage
   ```

   Po tomto příkazu telefon zobrazí okno "Povolit Termuxu přístup k fotkám,
   médiím a souborům" — je potřeba **potvrdit/povolit**. Bez toho Termux
   neuvidí WhatsApp fotky.

3. Zkopíruj tuto celou složku (`WA_fotoramecek`) do telefonu, například do
   `Stažené soubory` / `Download`. Pak se v Termuxu do ní přepni, například:

   ```bash
   cd storage/downloads/WA_fotoramecek
   ```

   (přesná cesta závisí na tom, kam jsi složku na telefon nahrál/a)

4. Nainstaluj potřebné součásti aplikace:

   ```bash
   npm install
   ```

5. Spusť aplikaci:

   ```bash
   node server.js
   ```

   Pokud vidíš text `Rodinny fotoramecek bezi na http://localhost:3000`,
   vše je v pořádku. Termux musí zůstat spuštěný na pozadí, aby aplikace
   běžela dál.

---

## b) Jak ověřit, že Termux vidí WhatsApp fotky

V Termuxu (ještě než spustíš `node server.js`, nebo v novém okně Termuxu)
napiš:

```bash
ls ~/storage/shared/Android/media/com.whatsapp/WhatsApp/Media/"WhatsApp Images"
```

**Správný výstup** vypadá jako seznam souborů, například:

```
IMG-20260828-WA0001.jpg
IMG-20260828-WA0002.jpg
IMG-20260829-WA0001.jpg
```

Pokud se místo toho objeví chyba typu `No such file or directory`, znamená
to buď že:
- ještě jsi neudělal/a krok `termux-setup-storage` a nepovolil/a přístup, nebo
- na telefonu ještě nikdy nepřišla přes WhatsApp žádná fotka (složka pak
  ještě neexistuje — stačí počkat na první přijatou fotku).

---

## c) Otevření fotorámečku na displeji

1. Na **tom samém telefonu** otevři prohlížeč **Chrome**.
2. Do adresního řádku napiš:

   ```
   http://localhost:3000
   ```

3. Měla by se objevit slideshow s fotkami (nebo černá obrazovka, pokud
   WhatsApp ještě nemá žádné fotky/videa ke zobrazení).
4. Klepni na tři tečky (nabídka) v Chrome vpravo nahoře → **Přidat na
   plochu**. Tím vznikne ikonka, přes kterou se dá fotorámeček příště
   spustit jedním klepnutím, na celou obrazovku, bez adresního řádku.
5. Vypni automatické zhasínání displeje, ať se obrazovka sama nevypíná:
   **Nastavení telefonu → Obrazovka → Časový limit obrazovky/Uspání** →
   nastav na "Nikdy" nebo na nejdelší možnou dobu.

Od teď: telefon nech zapojený do nabíječky, položený jako rámeček, s puštěnou
aplikací a vypnutým zhasínáním displeje.

---

## d) Nepovinné: automatické spuštění po restartu telefonu

Pokud se telefon někdy restartuje (např. po aktualizaci), Termux i aplikace
se sami od sebe nespustí — musel/a bys znovu ručně spustit `node server.js`.
Tomu se dá předejít pomocí doplňku **Termux:Boot**:

1. Stáhni **Termux:Boot** ze stejného zdroje jako Termux:
   https://f-droid.org/packages/com.termux.boot/
2. Nainstaluj ho a jednou ho otevři (jinak nebude fungovat).
3. V Termuxu vytvoř složku a spouštěcí soubor:

   ```bash
   mkdir -p ~/.termux/boot
   ```

   ```bash
   echo '#!/data/data/com.termux/files/usr/bin/sh' > ~/.termux/boot/start-fotoramecek.sh
   ```

   ```bash
   echo 'cd ~/storage/downloads/WA_fotoramecek && node server.js' >> ~/.termux/boot/start-fotoramecek.sh
   ```

   (uprav cestu `~/storage/downloads/WA_fotoramecek`, pokud máš složku
   jinde)

4. Po dalším restartu telefonu se aplikace spustí sama na pozadí. Stačí pak
   jen otevřít ikonku fotorámečku na ploše (viz krok c).

---

## Časté otázky

**Fotorámeček nezobrazuje nové fotky, které právě přišly.**
Seznam se sám obnovuje každou minutu — chvíli to trvá, není potřeba nic
dělat ručně.

**Chci změnit, kdy se zobrazují jen dnešní fotky (teď 13:00–17:00), nebo
kolik sekund se drží jedna fotka.**
Otevři soubor `public/app.js`, úplně nahoře jsou tři řádky:

```
const OKNO_START = "13:00";
const OKNO_KONEC = "17:00";
const INTERVAL_SEKUND = 10;
```

Uprav čísla podle potřeby a soubor ulož. Stránku pak v Chrome stačí znovu
načíst (potáhnout dolů nebo restartovat aplikaci).

**Chci změnit, odkud se fotky/videa berou.**
Otevři soubor `server.js`, nahoře jsou definice `IMAGES_DIR` a `VIDEOS_DIR`.
