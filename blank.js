// Roccia Blank — la tregua fra due orde, in sei scene ferme guidate dallo scorrimento.
// TREGUA · FUSTELLA · SCATTO · CARBONE · VASSOIO · LA LINEA. Le foto (scontornate) stanno in media/blank/:
// la tabella FOTO dà il file esatto (una sola richiesta); un nome senza estensione prova .webp poi .png;
// un nome senza file (null) non chiede nulla e lascia il posto vuoto; se un file c'è ma non arriva compare il riquadro tecnico.
// Lo scorrimento passa solo da RocciaAvanza (avanza.js) e qui scrive solo variabili CSS sulla sezione;
// classi e stati cambiano solo al passaggio di una soglia. La piega della fustella è di piega.js (RocciaPiega).
(() => {
  'use strict';
  const scene = [...document.querySelectorAll('section.blank')];
  if (!scene.length) return;

  const AV = window.RocciaAvanza, AS = window.RocciaAscii;
  const FERMO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lim = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
  const tratto = (t, a, b) => lim((t - a) / (b - a));
  const dolce = (x) => x * x * (3 - 2 * x);
  const fuori = (x) => 1 - Math.pow(1 - x, 3);               // parte deciso, rallenta in fondo
  const tel = () => innerWidth <= 760 || !!window.RocciaTocco;
  // rumore fisso per cella (niente Math.random: tutto resta reversibile)
  const hash = (a, b = 0) => {
    let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 12;
    return (h >>> 0) / 4294967296;
  };
  // un picco breve attorno alla soglia S (lampo) e un rimbalzo smorzato dopo S (scatto)
  const picco = (c, S, su, giu) => tratto(c, S - su, S) * (1 - tratto(c, S + .002, S + giu));
  const rimbalzo = (c, S, dur, amp) => { if (c < S) return 0; const d = tratto(c, S, S + dur); return amp * Math.sin(d * Math.PI * 2.5) * (1 - d); };

  // ---------- le foto: nome → file in media/blank/ (con estensione: una sola richiesta; null: nessun file) ----------
  const CARTELLA = 'media/blank/';
  const EST = ['.webp', '.png'];   // solo per i nomi scritti senza estensione
  const FOTO = {
    'carta-aperto': 'carta-aperto.webp', 'carta-chiuso': 'carta-chiuso.webp', 'carta-foglio': 'carta-foglio.webp',
    'carta-retro': 'carta-retro.webp', 'carta-fustella': 'carta-fustella.webp',
    'filtri-chiusa': 'filtri-chiusa.webp', 'filtri-aperta': 'filtri-aperta.webp', 'filtri-retro': 'filtri-retro.webp',
    'filtro-singolo': 'filtro-singolo.webp', 'filtro-sezione': 'filtro-sezione.webp',
    // prestiti finché mancano le foto: tips-chiuso, combi-chiuso e combi-cassetto usano lo scatto aperto dello stesso oggetto
    'tips-chiuso': 'tips-aperto.webp', 'tips-aperto': 'tips-aperto.webp', 'tips-retro': 'tips-retro.webp', 'tips-filtrino': null,
    'combi-chiuso': 'combi-aperto.webp', 'combi-aperto': 'combi-aperto.webp', 'combi-cassetto': 'combi-aperto.webp',
    'combi-vassoio': 'combi-vassoio.webp', 'combi-retro': null, 'combi-fustella': null,
    'linea': null, 'calamita': null, 'scena': null,
  };
  // nome → file: la tabella, altrimenti il nome stesso ('nome' o 'nome.est'); null = nessun file
  const file = (nome) => (Object.prototype.hasOwnProperty.call(FOTO, nome) ? FOTO[nome] : nome || null);

  // ---------- disegni a pixel (dal vecchio blank.js): il ripiego quando una foto manca ----------
  const C = {
    nero: '#0d0d0f', bordo: '#34343a', ombra: '#050506', dentro: '#17171a',
    rosso: '#e3000f', rossoScuro: '#8a0009',
    carta: '#efe9dc', cartaOmbra: '#c9c1ae', gomma: '#d9cf9f',
    tubo: '#e9e6df', tappo: '#b3aea3', carbone: '#3b3b41', grana: '#77777f',
    cartone: '#c9a878', cartoneOmbra: '#9c7f55', calamita: '#9a9aa2', filo: '#8c9098',
  };
  const r = (x, X, Y, W, H, c) => { if (W <= 0 || H <= 0) return; x.fillStyle = c; x.fillRect(Math.round(X), Math.round(Y), Math.round(W), Math.round(H)); };
  const R5 = ['11110', '10001', '10001', '11110', '10100', '10010', '10001'];   // la R del marchio, 5×7
  const marchio = (x, X, Y, c = C.rosso) => R5.forEach((riga, j) => [...riga].forEach((p, i) => { if (p === '1') r(x, X + i, Y + j, 1, 1, c); }));
  const scatola = (x, X, Y, W, H, fondo = C.nero) => { r(x, X, Y, W, H, C.bordo); r(x, X + 1, Y + 1, W - 2, H - 2, fondo); r(x, X + 1, Y + H - 1, W - 2, 1, C.ombra); };
  const libretto = (x, X, Y, W, H) => {
    scatola(x, X, Y, W, H);
    r(x, X + 4, Y + 1, 2, H - 2, C.rosso);
    marchio(x, X + W - 11, Y + Math.round((H - 7) / 2));
    r(x, X + Math.round(W / 2) - 2, Y + H - 2, 4, 1, C.calamita);
  };
  const carta = (x, X, Y, W, H) => { r(x, X, Y, W, H, C.carta); r(x, X, Y, W, 1, C.gomma); for (let j = 2; j < H; j += 2) r(x, X, Y + j, W, 1, C.cartaOmbra); };
  const filtro = (x, X, Y, L, S = 4) => {
    r(x, X, Y, L, S, C.tubo); r(x, X, Y, 2, S, C.tappo); r(x, X + L - 2, Y, 2, S, C.tappo);
    r(x, X + 4, Y, L - 8, S, C.carbone);
    for (let i = 5; i < L - 5; i += 3) r(x, X + i, Y + 1 + (i % 2), 1, 1, C.grana);
    r(x, X, Y + S - 1, L, 1, 'rgba(0,0,0,.28)');
  };
  const filtroInPiedi = (x, X, Y, L, S = 5) => {
    r(x, X, Y, S, L, C.tubo); r(x, X, Y, S, 2, C.tappo); r(x, X, Y + L - 2, S, 2, C.tappo);
    r(x, X, Y + 4, S, L - 8, C.carbone);
    for (let j = 5; j < L - 5; j += 3) r(x, X + 1 + (j % 2), Y + j, 1, 1, C.grana);
  };
  const filtrini = (x, X, Y, W, H) => { r(x, X, Y, W, H, C.cartone); r(x, X, Y + H - 1, W, 1, C.cartoneOmbra); for (let i = 5; i < W; i += 6) r(x, X + i, Y, 1, H, C.cartoneOmbra); };
  // fustella stesa: pannelli a filo, cordonature a puntini, sede della calamita in rosso
  const fustellaPx = (x, n) => {
    const W = 96, P = Math.floor(84 / n / 2), X0 = Math.round((W - P * 2 * n) / 2), Y0 = 16, H = 30;
    r(x, X0, Y0, P * 2 * n, 1, C.filo); r(x, X0, Y0 + H, P * 2 * n, 1, C.filo);
    r(x, X0, Y0, 1, H, C.filo); r(x, X0 + P * 2 * n - 1, Y0, 1, H + 1, C.filo);
    for (let k = 1; k < 2 * n; k++) for (let y = Y0 + 1; y < Y0 + H; y += 2) r(x, X0 + k * P, y, 1, 1, C.grana);
    r(x, X0 + P * 2 * n - 7, Y0 + H / 2 - 2, 4, 4, C.rossoScuro);
  };
  // Corte: a aperto, b vassoio, k cassetto fuori (176×112)
  const corte = (x, a, b, k) => {
    const PX = 28, PW = 120, PH = 30, y0 = 41 + a * 15;
    if (a < .02) { libretto(x, PX, y0, PW, PH); return; }
    const ch = Math.max(2, a * PH);
    scatola(x, PX, y0 - ch - 1, PW, ch, C.dentro);
    if (ch > 12) marchio(x, PX + PW - 13, y0 - ch + Math.round((ch - 7) / 2) - 1, C.rossoScuro);
    scatola(x, PX, y0, PW, PH);
    carta(x, PX + 4, y0 + 4, PW - 8, 9);
    const dx = k * 24;
    r(x, PX + 4, y0 + 16, PW - 8, 10, C.dentro);
    scatola(x, PX + PW - 52 + dx, y0 + 15, 52, 12, C.dentro);
    for (let i = 0; i < 2; i++) filtro(x, PX + PW - 49 + dx + i * 24, y0 + 19, 22, 5);
    if (b) {
      const ty = y0 - PH - 1;
      r(x, PX - 3, ty - 3, PW + 6, 2, C.bordo); r(x, PX - 3, ty - 3, 2, PH + 4, C.bordo); r(x, PX + PW + 1, ty - 3, 2, PH + 4, C.bordo);
      r(x, PX - 3, ty - 4, PW + 6, 1, C.rosso);
      r(x, PX + 14, ty + 9, 70, 9, C.carta); r(x, PX + 14, ty + 9, 70, 1, C.gomma);
      filtro(x, PX + 90, ty + 11, 22, 5);
    }
  };
  const icona = {
    carta: (x) => { carta(x, 8, 10, 46, 5); libretto(x, 4, 14, 56, 16); },
    filtri: (x) => { scatola(x, 12, 5, 40, 34); r(x, 13, 6, 38, 4, C.rosso); r(x, 16, 12, 32, 19, C.dentro); for (let i = 0; i < 5; i++) filtroInPiedi(x, 17 + i * 6, 13, 17); },
    tips: (x) => { scatola(x, 4, 4, 56, 14, C.dentro); marchio(x, 49, 7, C.rossoScuro); scatola(x, 4, 19, 56, 21); carta(x, 7, 22, 50, 7); filtrini(x, 7, 31, 50, 6); },
  };
  const DISEGNI = {
    'carta-chiuso': [64, 44, (x) => libretto(x, 4, 14, 56, 16)],
    'carta-aperto': [64, 44, (x) => { scatola(x, 4, 4, 56, 14, C.dentro); marchio(x, 49, 7, C.rossoScuro); scatola(x, 4, 19, 56, 21); carta(x, 7, 22, 50, 15); }],
    'carta-foglio': [64, 44, icona.carta],
    'carta-retro': [64, 44, (x) => { scatola(x, 4, 14, 56, 16); r(x, 54, 15, 2, 14, C.rosso); }],
    'carta-fustella': [96, 64, (x) => fustellaPx(x, 1)],
    'filtri-chiusa': [64, 44, (x) => { scatola(x, 12, 5, 40, 34); r(x, 13, 6, 38, 4, C.rosso); marchio(x, 29, 20, C.bordo); }],
    'filtri-aperta': [64, 44, icona.filtri],
    'filtri-retro': [64, 44, (x) => { scatola(x, 12, 5, 40, 34); marchio(x, 29, 18); }],
    'filtro-singolo': [96, 64, (x) => filtro(x, 8, 28, 80, 8)],
    'filtro-sezione': [96, 64, (x) => { filtro(x, 8, 28, 80, 8); r(x, 12, 28, 72, 4, C.dentro); for (let i = 13; i < 83; i += 2) r(x, i, 29 + (i % 3 ? 1 : 0), 1, 1, C.grana); }],
    'tips-chiuso': [64, 44, (x) => libretto(x, 4, 14, 56, 16)],
    'tips-aperto': [64, 44, icona.tips],
    'tips-filtrino': [96, 64, (x) => filtrini(x, 10, 26, 76, 12)],
    'combi-chiuso': [176, 112, (x) => corte(x, 0, 0, 0)],
    'combi-aperto': [176, 112, (x) => corte(x, 1, 0, 0)],
    'combi-cassetto': [176, 112, (x) => corte(x, 1, 0, 1)],
    'combi-vassoio': [176, 112, (x) => corte(x, 1, 1, .6)],
    'combi-retro': [64, 44, (x) => libretto(x, 4, 12, 56, 20)],
    'combi-fustella': [96, 64, (x) => fustellaPx(x, 2)],
    'linea': [256, 44, (x) => { x.save(); libretto(x, 4, 14, 56, 16); x.translate(64, 0); icona.filtri(x); x.translate(64, 0); icona.tips(x); x.translate(64, 0); libretto(x, 2, 12, 60, 22); x.restore(); }],
    'calamita': [64, 44, (x) => { for (let dy = -12; dy <= 12; dy++) { const w = Math.round(Math.sqrt(144 - dy * dy)); r(x, 32 - w, 22 + dy, 2 * w, 1, dy < -6 ? '#c4c4cc' : C.calamita); } r(x, 27, 14, 6, 2, '#e9e9ef'); }],
    'scena': [176, 112, (x) => { r(x, 0, 74, 176, 38, '#141416'); corte(x, 1, 1, .6); }],
  };

  // il riquadro tecnico al posto della foto: cornice sottile, disegno a pixel, nome del file in mono
  function manca(posto, nome) {
    const box = document.createElement('span');
    box.className = 'blank__manca';
    box.setAttribute('aria-hidden', 'true');
    const [w, h, fn] = DISEGNI[nome] || DISEGNI['carta-chiuso'];
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const x = cv.getContext('2d');
    x.imageSmoothingEnabled = false;
    fn(x);
    const et = document.createElement('span');
    const f = file(nome) || nome;
    et.textContent = /\.\w+$/.test(f) ? f : f + EST.join(' · ');
    box.append(cv, et);
    posto.appendChild(box);
    posto.classList.add('is-mancante');
    return cv;
  }

  // ogni posto-foto chiede il suo file (o prova le estensioni); posto.pronto dà la sorgente disegnabile
  // (la foto, il disegno se il file non arriva, null se il nome non ha file: posto vuoto, nessuna richiesta)
  const buoni = {}, rotti = new Set();
  function carica(posto) {
    const nome = posto.dataset.foto, img = posto.querySelector('img'), f = file(nome);
    posto.pronto = new Promise((fatto) => {
      if (!f) { if (img) img.hidden = true; posto.classList.add('is-mancante'); fatto(null); return; }
      if (!img) { fatto(manca(posto, nome)); return; }
      const lista = buoni[nome] ? [buoni[nome]] : (/\.\w+$/.test(f) ? [CARTELLA + f] : EST.map((e) => CARTELLA + f + e)).filter((u) => !rotti.has(u));
      let k = 0;
      const prova = () => {
        if (k >= lista.length) { img.hidden = true; fatto(manca(posto, nome)); return; }
        img.src = lista[k];
      };
      img.addEventListener('load', () => { buoni[nome] = lista[k]; fatto(img); });
      img.addEventListener('error', () => { rotti.add(lista[k]); k++; prova(); });
      prova();
    });
  }
  document.querySelectorAll('.blank [data-foto]').forEach(carica);

  // ---------- aiuti ----------
  // variabili CSS scritte solo quando cambiano (gli estremi 0 e 1 sempre)
  function scrittore(el) {
    const cache = {};
    return (nome, v) => {
      const p = cache[nome];
      if (p !== undefined && (p === v || (Math.abs(p - v) < .0008 && v !== 0 && v !== 1))) return;
      cache[nome] = v;
      el.style.setProperty(nome, v.toFixed(4));
    };
  }
  // una volta sola, quando el si avvicina allo schermo
  function vicino(el, fn) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    const io = new IntersectionObserver((v) => { if (v.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: '900px 0px' });
    io.observe(el);
  }
  // occhi rossi a coppie: 'basso' (striscia di gioco) o 'bordi' (tornano dai margini)
  function occhi(el, n, dove) {
    if (!el) return;
    for (let i = 0; i < n; i++) {
      const o = document.createElement('i');
      o.className = 'blank__occhio';
      let x, y;
      if (dove === 'cascata') {
        // partono sopra lo schermo, sparsi; scendendo convergono sul punto dove nasce il libretto (--ox, --oy in blank.css)
        o.style.cssText = `--x0:${(3 + (i + .2 + hash(i, 1) * .6) * (92 / n)).toFixed(1)}%;--jx:${((hash(i, 4) - .5) * 26).toFixed(1)}%;--jy:${((hash(i, 6) - .5) * 22).toFixed(1)}%;--g:${hash(i, 5).toFixed(3)};--s:${(.7 + hash(i, 3) * .8).toFixed(2)}`;
        el.appendChild(o);
        continue;
      }
      if (dove === 'basso') { x = 3 + (i + .2 + hash(i, 1) * .6) * (90 / n); y = 20 + hash(i, 2) * 60; }
      else {
        const lato = i % 4, s = 6 + ((Math.floor(i / 4) + .25 + hash(i, 1) * .5) / Math.ceil(n / 4)) * 88;
        const d = 3 + hash(i, 2) * 7;
        [x, y] = lato === 0 ? [s, d] : lato === 1 ? [97 - d, s] : lato === 2 ? [s, 96 - d] : [d, s];
      }
      o.style.cssText = `left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--g:${(Math.floor(i / 2) / Math.ceil(n / 2)).toFixed(3)};--s:${(.7 + hash(i, 3) * .7).toFixed(2)}`;
      el.appendChild(o);
    }
  }
  // immagine → valore e «rosso» per cella (campionamento come in ascii.js, che non lo esporta)
  const appoggio = document.createElement('canvas');
  function leggi(src, cols, rows, pw, ph, soglia = 110) {
    appoggio.width = cols; appoggio.height = rows;
    const g = appoggio.getContext('2d', { willReadFrequently: true });
    let d;
    try {
      g.clearRect(0, 0, cols, rows);
      g.imageSmoothingEnabled = true;
      const nw = src.naturalWidth || src.width || 1, nh = src.naturalHeight || src.height || 1;
      const k = pw && ph ? Math.min(pw / nw, ph / nh) : 0;   // come object-fit: contain nel riquadro pw × ph
      if (k) { const dw = cols * nw * k / pw, dh = rows * nh * k / ph; g.drawImage(src, (cols - dw) / 2, (rows - dh) / 2, dw, dh); }
      else g.drawImage(src, 0, 0, cols, rows);
      d = g.getImageData(0, 0, cols, rows).data;
    } catch (e) { return null; }   // tela sporca (file://)
    const n = cols * rows, val = new Float32Array(n), rosso = new Uint8Array(n);
    let max = .01;
    for (let i = 0; i < n; i++) {
      const k = i * 4, a = d[k + 3] / 255, l = (.2126 * d[k] + .7152 * d[k + 1] + .0722 * d[k + 2]) / 255;
      val[i] = a * (.4 + .6 * l);
      if (val[i] > max) max = val[i];
      rosso[i] = a > .5 && d[k] > soglia && d[k] > 1.8 * d[k + 1] && d[k] > 1.8 * d[k + 2] ? 1 : 0;
    }
    for (let i = 0; i < n; i++) val[i] = Math.pow(val[i] / max, .75);
    return { val, rosso };
  }
  const ridim = [];   // chi deve rifare le misure al cambio di finestra

  // ---------- muta: il passaggio fra due foto, a caratteri ----------
  // La foto si scioglie nei suoi caratteri, un'onda li rimescola da sinistra, si ricompongono nei caratteri della foto
  // seguente, che torna foto. pos è continuo: 0 = primo stato, 1 = secondo… Due stati con lo stesso file non mutano.
  // colori: 0 rimescolo, 1 carta, 2 rosso, 3 filo del fronte, 4 rosso scuro (dove la foto è rosso cupo)
  const M_ALFA = ' .:-=+*#%@/\\|<>~^;', M_COL = ['#6d7078', '#e9e3d6', '#ff2a36', '#ffffff', '#b0101c'];
  function muta(pila, stati) {
    if (!AS || FERMO || !pila || stati.length < 2) return null;
    let g = null, cols = 0, rows = 0, dati = [], car = null, col = null, h1 = null, fr = null, pronto = false, ult = -1, voluto = 0;
    let chiesto = false, giro = 0, oUlt = [], aUlt = -1, chiave = '';
    // corpo dei caratteri in proporzione al riquadro: i grandi restano a 8–9px, le caselle scendono fino a 6px
    const corpo = (W, H) => Math.max(6, Math.min(tel() ? 9 : 8, Math.round(Math.min(W, H) / 22)));
    // senza muta (riquadro troppo piccolo, tela sporca) le foto tornano alle regole del CSS
    function spegni() {
      pronto = false;
      pila.classList.remove('ha-muta');
      stati.forEach((el) => { el.style.opacity = ''; });
      oUlt = []; aUlt = -1;
      if (g) g.cv.style.opacity = '0';
    }
    async function costruisci() {
      chiesto = true;
      const mio = ++giro;   // una costruzione alla volta: vale l'ultima chiesta
      stati.forEach((p) => { const im = p.querySelector('img'); if (im) im.loading = 'eager'; });   // le foto nascoste non si caricherebbero mai
      const src = await Promise.all(stati.map((p) => p.pronto));
      if (mio !== giro) return;
      const W = pila.clientWidth, H = pila.clientHeight;
      if (!W || !H) {   // riquadro ancora senza misura: si riprova appena ne prende una
        if ('ResizeObserver' in window) {
          const ro = new ResizeObserver(() => { if (pila.clientWidth && pila.clientHeight) { ro.disconnect(); costruisci(); } });
          ro.observe(pila);
        }
        return;
      }
      if (!g) g = new AS.Griglia(pila, 'blank__griglia blank__muta');
      const m = g.prepara(corpo(W, H), M_ALFA, M_COL, 1.5);
      const nc = Math.floor(W / m.cw), nr = Math.floor(H / m.ch);
      if (nc < 8 || nr < 4) { spegni(); return; }
      const d = src.map((x, i) => {
        const l = x ? leggi(x, nc, nr, nc * m.cw, nr * m.ch, 70) : null;   // soglia più bassa: prende anche il rosso cupo dell'interno
        if (l) l.file = (stati[i].querySelector('img') || {}).currentSrc || 'disegno-' + i;
        return l;
      });
      if (d.some((l) => !l)) { spegni(); return; }
      cols = nc; rows = nr; dati = d;
      const n = cols * rows;
      car = new Uint8Array(n); col = new Uint8Array(n); h1 = new Float32Array(n); fr = new Float32Array(n);
      for (let y = 0, j = 0; y < rows; y++) {
        const arco = .07 * (1 - Math.sin(Math.PI * (y + .5) / rows));   // il fronte è un arco: il centro arriva prima dei bordi
        for (let x = 0; x < cols; x++, j++) { h1[j] = hash(j, 17); fr[j] = .55 * x / cols + arco + .38 * h1[j]; }
      }
      g.dimensiona(cols, rows);
      pila.classList.add('ha-muta');
      pronto = true; ult = -1; oUlt = []; aUlt = -1; chiave = '';
      vai(voluto);
    }
    // la cella di una foto: rampa per luminosità, rosso vivo o cupo dove la foto è rossa
    const cella = (D, j) => {
      if (D.val[j] <= .12) return 0;
      car[j] = 1 + Math.min(8, Math.floor(D.val[j] * 9));
      return D.rosso[j] ? (D.val[j] > .6 ? 2 : 4) : 1;
    };
    function vai(pos) {
      voluto = pos;
      if (!pronto) return;
      const intero = pos === Math.round(pos);
      if (pos === ult || (!intero && Math.abs(pos - ult) < .0015)) return;   // agli interi si arriva sempre, senza resti
      ult = pos;
      const N = stati.length - 1, p = lim(pos, 0, N), i = Math.min(N - 1, Math.floor(p)), q = p - i;
      const A = dati[i], B = dati[i + 1], uguali = A.file === B.file;
      const oA = uguali ? (q < .5 ? 1 : 0) : 1 - dolce(tratto(q, .04, .24)), oB = uguali ? (q < .5 ? 0 : 1) : dolce(tratto(q, .76, .96));
      stati.forEach((el, k) => {
        const o = k === i ? oA : k === i + 1 ? oB : 0;
        if (oUlt[k] !== o) { oUlt[k] = o; el.style.opacity = o; }
      });
      const alfa = uguali || q <= 0 || q >= 1 ? 0 : tratto(q, .01, .2) * (1 - tratto(q, .8, .99));
      const a3 = +alfa.toFixed(3);
      if (a3 !== aUlt) { aUlt = a3; g.cv.style.opacity = a3; }
      if (a3 <= 0) return;
      // l'onda: parte piano, corre a metà, si posa (fronte a 0..1.4 sopra la soglia per cella)
      const w = dolce(tratto(q, .16, .84)) * 1.45, passo = Math.floor(q * 70);
      const k0 = i + ':' + passo + ':' + Math.round(w * 400);
      if (k0 === chiave) return;   // nulla da ridisegnare
      chiave = k0;
      for (let j = 0, n = cols * rows; j < n; j++) {
        const e = lim((w - fr[j]) / .4);
        let c = 0;
        car[j] = 0;
        if (e <= 0) c = cella(A, j);
        else if (e >= 1) c = cella(B, j);
        else if (A.val[j] > .12 || B.val[j] > .12) {
          car[j] = 10 + Math.floor(hash(j, passo) * 8);
          // filo sottile e luminoso sul fronte, poi il rimescolo grigio, rosso dove una delle due foto è rossa
          c = e < .1 ? 3 : (e < .5 ? A.rosso[j] : B.rosso[j]) ? 2 : e < .2 ? 1 : 0;
        }
        col[j] = c;
      }
      g.disegna(car, col);
    }
    vicino(pila, costruisci);
    ridim.push(() => { if (chiesto) { pronto = false; costruisci(); } });
    return vai;
  }

  // =================== 1 · TREGUA ===================
  // La stanza si svuota: gli occhi si chiudono a due a due, l'HUD batte STANZA LIBERA, una nuvola di caratteri
  // si addensa nel libretto e un fronte che scende lo scopre riga per riga nella foto vera (schema di RocciaTech Ascii.tsx).
  // Uscita: il libretto si stende all'indietro e diventa il piano della tavola; il titolo scivola nell'angolo del cartiglio.
  function tregua(sez, v) {
    occhi(sez.querySelector('.blank__occhi'), 16, 'cascata');
    const box = sez.querySelector('.blank__oggetto'), posto = box.querySelector('.blank__posto');
    const ALFA = ' .:-=+*#%@/\\|<>~^;';      // 0 vuoto · 1..9 rampa · 10..17 caratteri in volo
    const COLORI = ['rgba(239,233,220,.09)', '#5d6068', '#e9e3d6', '#ff2a36', '#ffffff'];   // velo, nuvola, carta, rosso, fronte
    const N_HUD = 'STANZA LIBERA'.length;
    let g = null, cols = 0, rows = 0, val = null, rosso = null, car = null, col = null, h1 = null, h2 = null, h3 = null, cUlt = 0, attesa = 0, quieto = -1;

    async function costruisci() {
      const src = await posto.pronto;
      if (!AS || !src || FERMO) return;
      const W = box.clientWidth, H = box.clientHeight;
      if (!g) g = new AS.Griglia(box, 'blank__griglia');
      const m = g.prepara(tel() ? 13 : 10, ALFA, COLORI, 1.5);
      const nc = Math.floor(W / m.cw), nr = Math.floor(H / m.ch);
      const d = nc >= 8 && nr >= 4 ? leggi(src, nc, nr) : null;
      if (!d) { g.cv.remove(); g = null; val = null; v('--svela', svela(cUlt)); return; }
      cols = nc; rows = nr; val = d.val; rosso = d.rosso;
      const n = cols * rows;
      car = new Uint8Array(n); col = new Uint8Array(n);
      h1 = new Float32Array(n); h2 = new Float32Array(n); h3 = new Float32Array(n);
      for (let i = 0; i < n; i++) { h1[i] = hash(i, 7); h2[i] = hash(i, 11); h3[i] = hash(i, 3); }
      g.dimensiona(cols, rows);
      g.sporca = true; quieto = -1;
      disegna(cUlt);
      v('--svela', svela(cUlt));
    }
    const fronte = (c) => tratto(c, .46, .7) * (rows + 3) - 1.5;
    const svela = (c) => (g && val ? lim(fronte(c) / rows) : tratto(c, .46, .7));

    function disegna(c) {
      if (!g || !val) return;
      const vf = tratto(c, .84, 1);
      if (vf > 0) {
        // uscita: la foto torna caratteri e i caratteri colano giù, una colonna alla volta, ognuna col suo passo.
        // I caratteri passano dal velo alla carta mentre la foto si spegne (niente scatto a .84); a c = 1 sono tutti colati via.
        const giu = vf * vf * 1.5 * rows, passoV = Math.floor(c * 140), acc = tratto(vf, 0, .36) * 1.2 - .1;
        quieto = -1;
        for (let y = 0, i = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++, i++) {
            const sy = y - Math.floor(giu * (.7 + .9 * hash(x, 31)));
            let k = 0, cc = 2;
            if (sy >= 0) {
              const j = sy * cols + x;
              if (val[j] > .12) {
                k = h1[j] < vf * 1.4 - .1 ? 10 + Math.floor(hash(j, passoV) * 8) : 1 + Math.min(8, Math.floor(val[j] * 9));
                cc = h3[j] >= acc ? 0 : rosso[j] ? 3 : h2[j] < vf * .5 ? 1 : 2;
              }
            }
            car[i] = k; col[i] = cc;
          }
        }
        g.disegna(car, col);
        return;
      }
      // la nuvola nasce mentre gli occhi atterrano (c .13–.3), non prima
      const rr = tratto(c, .14, .42), nuv = tratto(c, .1, .2) * (1 - rr), rossi = tratto(c, .38, .46);
      const fr = fronte(c), passo = Math.floor(c * 90), soglia = rr * 1.3 - .1;
      // fasi ferme (tutto vuoto prima della nuvola, tutto posato dopo il fronte): un solo disegno, poi niente
      const fermo = soglia <= 0 && nuv <= 0 ? 0 : rr >= 1 && fr > rows ? 1 : -1;
      if (fermo >= 0 && fermo === quieto) return;
      quieto = fermo;
      for (let y = 0, i = 0; y < rows; y++) {
        const dopo = y < fr - 1, sulFronte = !dopo && y < fr + .5;
        for (let x = 0; x < cols; x++, i++) {
          let k = 0, cc = 1;
          if (val[i] > .12) {
            if (h1[i] < soglia) {
              const posato = rr >= 1 || h1[i] < soglia - .25;
              k = posato ? 1 + Math.min(8, Math.floor(val[i] * 9)) : 10 + Math.floor(hash(i, passo) * 8);
              cc = rosso[i] && h3[i] < rossi ? 3 : 2;
            }
          } else if (nuv > 0 && h2[i] < nuv * .14) { k = 10 + Math.floor(hash(i, passo + 1) * 8); }
          if (k) { if (dopo) cc = 0; else if (sulFronte) cc = 4; }
          car[i] = k; col[i] = cc;
        }
      }
      g.disegna(car, col);
    }

    vicino(sez, () => { costruisci(); });
    if ('ResizeObserver' in window) {
      let w0 = 0;
      new ResizeObserver(() => {
        if (box.clientWidth === w0 || attesa) return;
        attesa = requestAnimationFrame(() => { attesa = 0; w0 = box.clientWidth; if (val || g) costruisci(); });
      }).observe(box);
    }

    return (c) => {
      cUlt = c;
      v('--occhi', tratto(c, 0, .3));   // la cascata: da sopra lo schermo fino al punto dove nasce il libretto
      v('--foto', g && val ? 1 - tratto(c, .84, .9) : 1 - tratto(c, .86, 1));
      v('--hud', Math.floor(tratto(c, .2, .28) * N_HUD) / N_HUD);   // battuto: un carattere alla volta
      v('--titolo', tratto(c, .27, .285));                              // arriva in una volta
      v('--lampo', tratto(c, .27, .285) * (1 - tratto(c, .29, .36)));
      v('--righe', tratto(c, .5, .64));
      v('--svela', svela(c));
      v('--via', dolce(tratto(c, .82, 1)));
      disegna(c);
    };
  }

  // =================== 2 · FUSTELLA ===================
  // Un disegno tecnico che si piega: il plotter traccia la fustella stesa, il cartiglio si compila cella per cella,
  // la riga si scrive lungo la quota; piega.js piega (p 0 → 1); alla fine il disegno si dissolve nella foto del libretto chiuso.
  // ---------- le zampe: dietro il libretto chiuso, a tutto schermo ----------
  // Otto zampone di caratteri aperte come uno stemma: quattro verso l'alto, quattro verso il basso, il libretto al centro.
  // Guidate dallo scorrimento (c): si compongono, primo colpo, si spengono come un televisore a tubo, tornano,
  // secondo colpo che incrina lo schermo. Col tempo tremano e perdono pezzi, a scatti.
  function zampe(palco, davanti) {
    if (!palco) return () => {};
    const cv = document.createElement('canvas');
    cv.className = 'blank__zampe';
    cv.setAttribute('aria-hidden', 'true');
    palco.insertBefore(cv, davanti || null);
    const g = cv.getContext('2d');
    const ROTTI = '#%@*+;:!?<>', COL = ['#6d7078', '#e4e6e9', '#ff2a36'];
    const GLIFI = ' =\\|/#VxX*+·\',^' + '#%@' + ROTTI, R0 = GLIFI.length - ROTTI.length;   // i tre pieni stanno a R0-3..R0-1
    const GIU = GLIFI.indexOf('V'), SU = GLIFI.indexOf('^'), SCHEGGE = GLIFI.indexOf('x');   // da SCHEGGE: x X * + ·
    // il glifo della direzione (dx, dy): 1 '=', 2 '\', 3 '|', 4 '/'
    const verso = (dx, dy) => { let a = Math.atan2(dy, dx); if (a < 0) a += Math.PI; return a < Math.PI / 8 || a > Math.PI * 7 / 8 ? 1 : a < Math.PI * 3 / 8 ? 2 : a < Math.PI * 5 / 8 ? 3 : 4; };
    // per lato: [ginocchio x, y, punta x, y] in frazioni di mezza larghezza utile e mezza altezza.
    // ALTA è lo stesso stemma per lo schermo stretto e alto (telefono): ginocchi al bordo, punte in cima e in fondo, niente groviglio
    const FORMA = [[.40, -.52, .27, -.97], [.80, -.36, .96, -.84], [.82, .30, .97, .80], [.44, .50, .31, .98]];
    const ALTA = [[.50, -.46, .30, -.97], [.82, -.22, .92, -.68], [.82, .20, .92, .66], [.50, .44, .30, .97]];
    const C1 = .74, C2 = .885;   // i due colpi
    let Wp = 0, Hp = 0, dpr = 1, fs = 14, cw = 8, cols = 0, rows = 0, celle = null, tinte = null, liv = null;
    let ox = 0, oy = 0, oxd = 0, oyd = 0, acw = 8, ach = 14, aw = 0, ah = 0, pad = 0, atl = null;
    let forma = FORMA, attY = [0, 0, 0, 0], crepe = [], vena = 0, cOra = -1, vuota = false, fatto = false;
    const ult = {};
    const stile = (el, k, v) => { const n = (el === cv ? 'c' : 'p') + k; if (ult[n] === v) return; ult[n] = v; el.style.setProperty(k, v); };
    const misura = () => {
      Wp = palco.clientWidth; Hp = palco.clientHeight; dpr = Math.min(1.5, devicePixelRatio || 1);
      cv.width = Math.max(1, Math.round(Wp * dpr)); cv.height = Math.max(1, Math.round(Hp * dpr));
      vuota = false;
      if (!Wp || !Hp) { Wp = 0; return; }
      // atlante: ogni glifo pre-disegnato una volta per colore; nel disegno solo drawImage a pixel interi
      ach = Math.round((tel() ? 11 : 14) * dpr);
      const font = `700 ${ach}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      atl = atl || document.createElement('canvas');
      const a = atl.getContext('2d');
      a.font = font;
      acw = Math.max(1, Math.round(a.measureText('M').width || ach * .6));
      pad = Math.ceil(acw * .3); aw = acw + 2 * pad; ah = ach + 2 * pad;
      atl.width = aw * GLIFI.length; atl.height = ah * COL.length;
      a.font = font; a.textBaseline = 'top';
      for (let t = 0; t < COL.length; t++) { a.fillStyle = COL[t]; for (let k = 1; k < GLIFI.length; k++) a.fillText(GLIFI[k], k * aw + pad, t * ah + pad); }
      fs = ach / dpr; cw = acw / dpr;
      cols = Math.ceil(cv.width / acw); rows = Math.ceil(cv.height / ach);
      // griglia centrata: la colonna i e la cols-1-i sono speculari, lo stemma esce simmetrico
      oxd = Math.round((cv.width - cols * acw) / 2); oyd = Math.round((cv.height - rows * ach) / 2); ox = oxd / dpr; oy = oyd / dpr;
      celle = new Uint8Array(cols * rows); tinte = new Uint8Array(cols * rows); liv = new Uint8Array(cols * rows);
      const t = dolce(tratto(Hp / Wp, .85, 1.6));
      forma = FORMA.map((F, i) => F.map((v, k) => v + (ALTA[i][k] - v) * t));
      attY = [0, 1, 2, 3].map((i) => { const est = i === 1 || i === 2; return fs * (est ? .5 : 1.6) * (1 - t) + (Hp / 2) * (est ? .03 : .1) * t; });
      preparaCrepe();
    };
    function metti(i, j, k, c, lv) {
      if (i < 0 || j < 0 || i >= cols || j >= rows) return;
      const n = j * cols + i;
      if (celle[n] && liv[n] > lv) return;   // il bordo non buca il pieno, i peli vanno solo nel vuoto
      celle[n] = k; tinte[n] = c; liv[n] = lv;
    }
    const punto = (x, y, k, c) => metti(Math.floor((x - ox) / cw), Math.floor((y - oy) / fs), k, c, 3);
    // un tratto pieno da (x0, y0) a (x1, y1), largo w0 → w1 px (estremi tondi): si accende ogni cella il cui centro ci cade dentro.
    // Bordo = glifo della direzione del contorno, dentro = pieni fitti. u0..u1: dove sta lungo la zampa; fin = quanto è composta, sfa = quanto ha perso.
    // lv: 0 peli (solo nel vuoto), 1 zampa (bordo 1, pieno 2), 3 crepe e segni (sopra a tutto)
    function tratta(x0, y0, x1, y1, u0, u1, fin, sfa, passo, seme, w0, w1, tinta, lv) {
      const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy, len = Math.sqrt(l2) || 1;
      const px = -dy / len, py = dx / len, gl = l2 ? verso(dx, dy) : 1;
      const sottile = .5 * (Math.abs(px) * cw + Math.abs(py) * fs) + .5;   // mezza larghezza minima: una fila di celle senza buchi
      const R = Math.max(w0, w1) / 2 + Math.max(cw, fs);
      const i0 = Math.max(0, Math.floor((Math.min(x0, x1) - R - ox) / cw)), i1 = Math.min(cols - 1, Math.floor((Math.max(x0, x1) + R - ox) / cw));
      const j0 = Math.max(0, Math.floor((Math.min(y0, y1) - R - oy) / fs)), j1 = Math.min(rows - 1, Math.floor((Math.max(y0, y1) + R - oy) / fs));
      for (let j = j0; j <= j1; j++) {
        const Y = oy + (j + .5) * fs;
        for (let i = i0; i <= i1; i++) {
          const X = ox + (i + .5) * cw;
          let t = l2 ? ((X - x0) * dx + (Y - y0) * dy) / l2 : 0;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const u = u0 + (u1 - u0) * t;
          if (u > fin) continue;
          const qx = X - x0 - dx * t, qy = Y - y0 - dy * t, d = Math.hypot(qx, qy);
          const w = (w0 + (w1 - w0) * t) / 2, hw = w > sottile ? w : sottile;
          if (d > hw) continue;
          const nx = d > .01 ? qx / d : px, ny = d > .01 ? qy / d : py;
          const bordo = d > hw - .8 * (Math.abs(nx) * cw + Math.abs(ny) * fs);   // la cella oltre, verso fuori, è già vuota
          const im = i < cols - 1 - i ? i : cols - 1 - i;                      // colonna specchiata: stessa grana a destra e a sinistra
          const h = hash(im * 977 + j, passo * 16 + seme);
          if (h < sfa) continue;
          const rotto = u > fin - .06 || h < sfa + .07;
          const k = rotto ? R0 + Math.floor(hash(im * 31 + j, passo + seme) * ROTTI.length)
            : bordo ? (hw > sottile && d > .01 ? verso(-ny, nx) : gl)
            : R0 - 3 + Math.floor(hash(im * 5 + j * 3, seme) * 3);
          const h2 = hash(j * 3 + im, seme + 7);
          const c = rotto ? 0 : bordo ? (lv === 1 && u > .93 ? 2 : tinta) : h2 < vena ? 2 : h2 < .3 ? 0 : 1;
          metti(i, j, k, c, lv === 1 ? (bordo ? 1 : 2) : lv);
        }
      }
    }
    // peli: setole corte fuori dal bordo, inclinate verso la punta. lato = ±1 (specchiato fra destra e sinistra)
    function peli(x0, y0, x1, y1, u0, u1, w0, w1, fin, passo, seme, lato) {
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, n = Math.floor(len / (fs * 1.1));
      for (let q = 0; q < n; q++) {
        if (hash(seme * 13 + q, 3) > .34) continue;
        const f = (q + .5) / n;
        if (u0 + (u1 - u0) * f > fin) break;
        const sd = (hash(q, seme) < .5 ? -1 : 1) * lato, nx = -uy * sd, ny = ux * sd, w = (w0 + (w1 - w0) * f) / 2 + cw * .3;
        const bx = x0 + dx * f + nx * w, by = y0 + dy * f + ny * w, l = cw * (1.6 + 1.6 * hash(q, seme + 5));
        tratta(bx, by, bx + (nx * .77 + ux * .64) * l, by + (ny * .77 + uy * .64) * l, 0, 0, 1, 0, passo, seme + q, 0, 0, 0, 0);
      }
    }
    // le crepe non dipendono da c: si calcolano a ogni misura, ramificate, dai punti d'urto del secondo colpo verso il centro.
    // [x0, y0, x1, y1, da, a, tinta]: il tratto compare quando la crepa arriva fra da e a
    function preparaCrepe() {
      crepe = [];
      const cx = Wp / 2, cy = Hp / 2, mx = Wp / 2 - 4, my = Hp / 2 - 4, m = Math.min(Wp, Hp);
      const ramo = (x, y, v, n, lun, seme, t0, tinta, prof) => {
        let alt = hash(seme, 7) < .5 ? -1 : 1;
        for (let q = 0; q < n; q++) {
          const vv = v + alt * (.25 + hash(seme, 50 + q) * .45), l = lun * (.6 + hash(seme, 60 + q) * .8);
          alt = -alt;
          const x1 = x + Math.cos(vv) * l, y1 = y + Math.sin(vv) * l;
          crepe.push([x, y, x1, y1, t0 + q * .16, t0 + (q + 1) * .16, tinta]);
          if (prof < 2 && hash(seme, 70 + q) < .5) ramo(x1, y1, vv + (hash(seme, 80 + q) < .5 ? -1 : 1) * (.55 + hash(seme, 90 + q) * .5), 1 + Math.floor(hash(seme, 95 + q) * 2), l * .6, seme * 7 + q + 1, t0 + (q + 1) * .16, 0, prof + 1);
          x = x1; y = y1;
          const voluto = Math.atan2(cy - y, cx - x);
          v += Math.atan2(Math.sin(voluto - v), Math.cos(voluto - v)) * .3;   // piega sempre un po' verso il centro
        }
      };
      for (let s = -1; s <= 1; s += 2) {
        for (let i = 0; i < 4; i++) {
          const F = forma[i], est = i === 1 || i === 2, seme = (s > 0 ? 4 : 0) + i + 1;
          // dove la punta affonda al secondo colpo, tenuto dentro lo schermo
          const px = lim(cx + s * mx * F[2] * (est ? 1.07 : 1), cw * 2, Wp - cw * 2), py = lim(cy + my * F[3] * 1.07, fs * 2, Hp - fs * 2);
          ramo(px, py, Math.atan2(cy - py, cx - px), 4 + Math.floor(hash(seme, 41) * 3), m * .075, seme, .06, 1, 0);
          for (let q = 0; q < 6; q++) {   // la stella dell'urto
            const an = (q + hash(seme, 20 + q) * .7) / 6 * Math.PI * 2, l = m * (.018 + hash(seme, 30 + q) * .032);
            crepe.push([px, py, px + Math.cos(an) * l, py + Math.sin(an) * l, 0, .14, 2]);
          }
        }
      }
    }
    function disegna() {
      const c = cOra;
      const nasce = FERMO ? 1 : tratto(c, .6, .7), via = FERMO ? 0 : tratto(c, .975, 1);
      // televisore a tubo: l'immagine si schiaccia in una riga bianca che resta un attimo, la riga in un punto; poi torna
      const off = tratto(c, .79, .812), on = tratto(c, .822, .842), spento = FERMO ? 0 : off * (1 - on);
      const sy = 1 - .988 * dolce(tratto(spento, 0, .5)), sx = 1 - .97 * dolce(tratto(spento, .78, 1));
      stile(cv, 'transform', spento > 0 ? `scale(${sx.toFixed(3)}, ${sy.toFixed(4)})` : 'none');
      stile(cv, 'filter', spento > 0 ? `brightness(${(1 + spento * 2.5).toFixed(2)})` : 'none');
      stile(cv, 'opacity', (1 - via).toFixed(3));
      if (nasce <= 0 || via >= 1) {
        stile(palco, '--scx', '0px'); stile(palco, '--scy', '0px');
        // vuota: la tela a tutto schermo torna 1×1 (memoria liberata); si rimisura quando le zampe rinascono
        if (!vuota) { cv.width = cv.height = 1; Wp = 0; vuota = true; }
        fatto = true;
        return;
      }
      if (!Wp) misura();
      if (!Wp) return;
      vuota = false;
      celle.fill(0);
      const passo = FERMO ? 0 : Math.floor(c * 260);   // niente tempo: tremito e pezzi persi cambiano solo scorrendo
      const cx = Wp / 2, cy = Hp / 2, mx = Wp / 2 - 4, my = Hp / 2 - 4, grosso = Math.min(Wp, Hp) * (tel() ? .17 : .15);
      // un colpo: carica (si ritrae), affondo negli ultimi .007 prima di c0, poi il contraccolpo che si spegne
      const colpo = (c0) => FERMO ? [0, 0, 0] : [
        dolce(tratto(c, c0 - .055, c0 - .007)) * (1 - tratto(c, c0 - .007, c0)),
        c < c0 ? tratto(c, c0 - .007, c0) : Math.pow(1 - tratto(c, c0, c0 + .045), 2),
        c >= c0 ? 1 - tratto(c, c0, c0 + .04) : 0];
      const [k1, a1, d1] = colpo(C1), [k2, a2, d2] = colpo(C2);
      const carica = Math.max(k1, k2), urto = Math.max(a1, a2), dopo = Math.max(d1, d2);
      vena = carica * .45;   // in carica il pieno si riempie di rosso
      const sfa = FERMO ? .06 : .05 + .1 * (hash(passo >> 3, 1));   // perde sempre qualche pezzo
      const punte = [], ax0 = Math.min(mx * .1, 46), wg = grosso * .62;
      const piatta = sy < .06;   // ridotta a una riga: le zampe non si vedono, resta la riga
      if (!piatta) for (let s = -1; s <= 1; s += 2) {
        for (let i = 0; i < 4; i++) {
          const seme = i + 1, F = forma[i], est = i === 1 || i === 2;
          const fin = lim(nasce * 1.7 - (est ? 0 : .22)) * 1.1;
          if (fin <= 0) continue;
          const trema = (hash(seme, passo >> 1) - .5) * (1 + 1.5 * carica), su = F[3] < 0 ? -1 : 1;
          // carica: la zampa si ritrae e alza il ginocchio; urto: affonda oltre il segno
          const rit = 1 - .34 * carica + .07 * urto;
          const ax = cx + s * ax0, ay = cy + su * attY[i];
          const gx = cx + s * (mx * (F[0] + .05 * carica) + trema * 7), gy = cy + my * F[1] * (1 + .18 * carica) + trema * 5;
          const fx = cx + s * (mx * F[2] * (est ? rit : 1) + trema * 4), fy = cy + my * F[3] * rit;
          tratta(ax, ay, gx, gy, 0, .48, fin, sfa, passo, seme, grosso, wg, 1, 1);
          // la tibia resta piena fino all'artiglio, poi l'artiglio si affila in una fila sola
          const tx = gx + (fx - gx) * .84, ty = gy + (fy - gy) * .84;
          tratta(gx, gy, tx, ty, .48, .9, fin, sfa, passo, seme + 20, wg, grosso * .3, 1, 1);
          tratta(tx, ty, fx, fy, .9, 1, fin, sfa, passo, seme + 25, grosso * .3, 0, 1, 1);
          if (fin > .52) {
            // il ginocchio: un nodo più largo col bordo rosso e uno sperone verso fuori
            const rk = wg * .5 + cw * 1.1, l1 = Math.hypot(ax - gx, ay - gy) || 1, l2 = Math.hypot(fx - gx, fy - gy) || 1;
            let bx = -((ax - gx) / l1 + (fx - gx) / l2), by = -((ay - gy) / l1 + (fy - gy) / l2);
            const lb = Math.hypot(bx, by) || 1, sl = rk + grosso * (1.1 + .4 * carica);
            bx /= lb; by /= lb;
            tratta(gx, gy, gx, gy, .48, .48, fin, sfa, passo, seme + 30, rk * 2, rk * 2, 2, 1);
            tratta(gx + bx * rk * .5, gy + by * rk * .5, gx + bx * sl, gy + by * sl, .5, .5, fin, sfa, passo, seme + 40, rk * .9, 0, 1, 1);
            punto(gx + bx * sl, gy + by * sl, verso(bx, by), 2);
          }
          peli(ax, ay, gx, gy, 0, .48, grosso, wg, fin, passo, seme + 50, s);
          peli(gx, gy, tx, ty, .48, .9, wg, grosso * .3, fin, passo, seme + 60, s);
          if (fin >= 1) { punto(fx, fy, su < 0 ? SU : GIU, 2); punte.push([fx, fy, seme + (s > 0 ? 4 : 0)]); }
        }
      }
      // l'urto: schegge attorno alle punte
      if (dopo > 0) for (const [px, py, seme] of punte) {
        const r = (1 - dopo) * 8 + 1.5;
        for (let q = 0; q < 14; q++) {
          const an = q / 14 * Math.PI * 2, rr = r * (.6 + hash(q, passo + seme) * .7);
          punto(px + Math.cos(an) * rr * cw * 1.5, py + Math.sin(an) * rr * fs * .6, SCHEGGE + (q % 5), hash(q, seme) < .6 ? 2 : 1);
        }
      }
      // dopo il secondo colpo lo schermo resta incrinato: dai punti d'urto, a zig zag e con rami, verso il centro
      const crepa = FERMO ? 0 : tratto(c, C2, C2 + .03) * 1.4;
      if (crepa > 0 && !piatta) for (const [x0, y0, x1, y1, da, a, tinta] of crepe) {
        if (da >= crepa) continue;
        const f = lim((crepa - da) / (a - da));
        tratta(x0, y0, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 0, 1, 2, 0, 0, 77, 0, 0, tinta, 3);
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      if (!piatta) for (let j = 0, i = 0; j < rows; j++) {
        const y = oyd + j * ach - pad;
        for (let x = 0; x < cols; x++, i++) { const k = celle[i]; if (k) g.drawImage(atl, k * aw, tinte[i] * ah, aw, ah, oxd + x * acw - pad, y, aw, ah); }
      }
      // la riga del tubo: disegnata prima della scala CSS, quindi alta 1/sy perché a schermo resti di 2-3 px
      const riga = tratto(spento, .2, .5) * (c < .822 ? 1 - .7 * tratto(c, .812, .822) : 1);
      if (riga > 0) {
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.fillStyle = '#fff';
        g.globalAlpha = riga * .3; g.fillRect(0, Hp / 2 - Math.min(Hp, 12 / sy) / 2, Wp, Math.min(Hp, 12 / sy));
        g.globalAlpha = riga; g.fillRect(0, Hp / 2 - Math.min(Hp, 2.5 / sy) / 2, Wp, Math.min(Hp, 2.5 / sy));
        g.globalAlpha = 1;
      }
      // il colpo scuote tutto il palco: un fremito in carica, la botta dopo l'affondo
      const amp = Math.min(Wp, Hp) * .035;
      stile(palco, '--scx', ((dopo * amp + carica * 2) * (hash(passo, 2) - .5) * 2).toFixed(1) + 'px');
      stile(palco, '--scy', ((dopo * amp * .75 + carica * 1.5) * (hash(passo, 3) - .5) * 2 - carica * 4).toFixed(1) + 'px');
      fatto = true;
    }
    ridim.push(() => { Wp = 0; if (cOra >= 0 && !vuota) disegna(); });   // la misura la rifà il prossimo disegno
    return (c) => {
      if (cOra >= 0 && ((FERMO && fatto) || (Math.abs(c - cOra) < .0004 && c !== 0 && c !== 1))) return;   // fermo: lo stemma si disegna una volta
      cOra = c; disegna();
    };
  }

  function fustella(sez, v) {
    const cv = sez.querySelector('.blank__piega');
    let piega = null, provato = false, pUlt = -1, pVoluto = 0, chiuso = false;
    const crea = () => {
      if (provato) return;
      provato = true;
      // a p = 1 il disegno si posa dove sta il libretto nella foto carta-chiuso (misure in testa a piega.js)
      const foto = sez.querySelector('.blank__chiuso');
      const finale = (W, H) => { const l = foto ? foto.offsetWidth : 0; return l ? { lungo: .785 * l, cx: W / 2 + .0034 * l, cy: H / 2 + .0181 * l } : null; };
      try { piega = window.RocciaPiega && cv ? window.RocciaPiega(cv, { finale }) : null; } catch (e) { piega = null; }
      if (!piega || typeof piega.disegna !== 'function') { piega = null; sez.classList.add('blank--senza-piega'); return; }
      pUlt = pVoluto;
      try { piega.disegna(pVoluto); } catch (e) { /* il disegno resta com'è */ }
    };
    if (FERMO) crea(); else vicino(sez, crea);
    ridim.push(() => { if (piega && typeof piega.ridimensiona === 'function') { piega.ridimensiona(); pUlt = -1; } });

    const ragno = zampe(sez.querySelector('.blank__palco'), sez.querySelector('.blank__chiuso'));
    return (c, t) => {
      ragno(c);
      const p = tratto(c, .05, .52);   // la piega finisce prima: resta il tempo per le zampe   // il plotter parte subito: prima il palco restava vuoto per un terzo della scena
      pVoluto = p;
      if (piega && p !== pUlt) { pUlt = p; try { piega.disegna(p); } catch (e) { /* niente */ } }
      v('--traccia', dolce(tratto(c, 0, .055)));   // la scansione apre il foglio prima che il plotter tagli
      v('--cartiglio', tratto(c, .1, .3));
      v('--grande', dolce(tratto(c, .3, .36)));
      v('--quota', tratto(c, .36, .56));
      v('--piega', p);
      v('--posa', dolce(tratto(c, .53, .6)));
      v('--fuori', tratto(c, .97, 1));
      v('--ragno', tratto(c, .57, .63));   // il disegno tecnico lascia il campo alle zampe
      const ch = p > .958;   // «Libretto chiuso» allo scatto della calamita, non a metà piega
      if (ch !== chiuso) { chiuso = ch; sez.classList.toggle('is-chiuso', ch); }
    };
  }

  // =================== 3 · SCATTO ===================
  // La chiusura si sente. L'aletta resiste, si stacca e va libera; torna lenta fino a una soglia, poi è tirata:
  // gli ultimi gradi in un istante, micro rimbalzo, onda dal punto di contatto. Il titolo si apre e si incastra con lei.
  // Dietro il libretto, a caratteri chiari: una scia sottile esce dalla bocca quando si apre, sale e si allarga;
  // alla chiusura si stacca e svanisce, e lo scatto spinge fuori dai due lati un piccolo sbuffo.
  function scatto(sez, v) {
    const S1 = .26, S2 = .76;   // stacco all'apertura, scatto alla chiusura
    const pilaS = sez.querySelector('.blank__pila');
    const cambia = muta(pilaS, ['chiuso', 'retro', 'aperto', 'foglio'].map((n) => pilaS.querySelector('.blank__stato--' + n)));
    const scia = nebbia(sez.querySelector('.blank__scia'), S1, S2);
    return (c) => {
      let a;
      if (c < .58) a = c < .19 ? 0 : c < S1 ? .06 * dolce(tratto(c, .19, S1)) : .06 + .94 * fuori(tratto(c, S1, .35));
      else { const k = tratto(c, .58, S2), t = tratto(k, .9, 1); a = k < .9 ? 1 - .76 * dolce(k / .9) : .24 * (1 - t * t); }
      v('--a', a);
      const fg = tratto(c, .39, .47) * (1 - tratto(c, .5, .58));
      v('--foglio', fg);
      // il giro: davanti, poi il retro, poi si apre; richiuso mostra ancora il retro e torna davanti per uscire
      const giro = dolce(tratto(c, .06, .15)) * (1 - dolce(tratto(c, S2 + .02, S2 + .085)));
      v('--retro', giro * (1 - lim((a - .7) * 3.4)));
      if (cambia) cambia(giro + a + fg);
      v('--bump', rimbalzo(c, S2, .05, .035) + rimbalzo(c, S1, .04, .012));
      const onda = tratto(c, S2, S2 + .07);
      v('--onda', onda);
      v('--onda-a', c > S2 ? .9 * (1 - onda) : 0);
      scia(c);
      v('--etichette', tratto(c, .36, .42) * (1 - tratto(c, .56, .6)));
      v('--titolo', tratto(c, 0, .08));
      v('--riga', tratto(c, .78, .86));
      v('--via', dolce(tratto(c, .91, 1)));
    };
  }
  // i buchi neri dello Scatto: funzione pura dello scorrimento (c), caratteri su una Griglia dietro il libretto.
  // Ognuno ha il suo momento: un cerchio vuoto che si allarga, l'orlo acceso, un alone che gli ruota attorno,
  // poi cede e scoppia in schegge. Non partono insieme: si danno il cambio mentre si scorre.
  function nebbia(el, S1, S2) {
    if (!AS || FERMO || !el) return () => {};
    const ALF = ' .·:\'~*+x=oO0@#', COL = ['#2b2b31', '#5d5d66', '#a9a9b2', '#f1f1f4', '#ff2a36', '#8e0d16'];
    const DUR = .17, CEDE = .68;
    let g = null, cols = 0, rows = 0, car = null, col = null, val = null, W = 0, H = 0, ult = -1, vuota = true, libera = false, buchi = [];
    const misura = () => {
      W = el.clientWidth; H = el.clientHeight;
      if (!W || !H) return;
      if (!g) g = new AS.Griglia(el, 'blank__scia-tela');
      const m = g.prepara(tel() ? 10 : 11, ALF, COL, 1.5);
      cols = Math.ceil(W / m.cw); rows = Math.ceil(H / m.ch);
      car = new Uint8Array(cols * rows); col = new Uint8Array(cols * rows); val = new Float32Array(cols * rows);
      g.dimensiona(cols, rows); libera = false;
      // dove e quando: sparsi attorno al libretto, a giro, mai due vicini di seguito
      const n = tel() ? 8 : 12, m0 = Math.min(W, H), lato = el.parentNode.clientWidth || m0 * .5;
      buchi = [];
      for (let k = 0; k < n; k++) {
        const an = k * 2.39996 + hash(k, 11) * .6, d = .34 + .5 * hash(k, 12);
        buchi.push({
          x: W / 2 + Math.cos(an) * d * Math.min(W * .46, lato * 1.05),
          y: H / 2 + Math.sin(an) * d * Math.min(H * .44, lato * .8),
          R: m0 * (.05 + .06 * hash(k, 13)), c0: .05 + (S2 - .2) * k / (n - 1) + (hash(k, 14) - .5) * .02, verso: hash(k, 15) < .5 ? 1 : -1, seme: k + 1,
        });
      }
      // l'ultimo è lo scatto: più grande, proprio dietro il libretto, scoppia mentre si chiude
      buchi.push({ x: W / 2 + lato * .05, y: H / 2 + lato * .04, R: Math.min(m0 * .2, lato * .42), c0: S2 - DUR * CEDE, verso: 1, seme: 40 });
      vuota = false; const c = ult; ult = -1; if (c >= 0) disegna(c);
    };
    function disegna(c) {
      if (!cols || Math.abs(c - ult) < .0008) { if (!cols) ult = c; return; }
      ult = c;
      const vivi = buchi.filter((b) => c > b.c0 && c < b.c0 + DUR);
      if (!vivi.length) {
        // niente buchi: la tela a tutto schermo torna 1×1 (memoria liberata) fino al prossimo
        if (!vuota) { g.cv.width = g.cv.height = 1; libera = true; vuota = true; }
        return;
      }
      if (libera) { g.dimensiona(cols, rows); libera = false; }
      vuota = false;
      car.fill(0); val.fill(0);
      const cw = g.cw, ch = g.ch, fr = Math.floor(c * 160);
      for (const b of vivi) {
        const p = (c - b.c0) / DUR, cresce = dolce(Math.min(1, p / CEDE)), q = tratto(p, CEDE, 1);
        const r = b.R * (.12 + .88 * cresce) * (1 - .35 * tratto(q, 0, .18));   // prima di scoppiare si stringe un attimo
        const urto = r + b.R * 2.4 * fuori(q), fine = 1 - q, spesso = Math.max(ch * .7, r * .16);
        const lim2 = Math.max(r * 3.1, urto + b.R * .5);
        const x0 = Math.max(0, Math.floor((b.x - lim2) / cw)), x1 = Math.min(cols - 1, Math.ceil((b.x + lim2) / cw));
        const y0 = Math.max(0, Math.floor((b.y - lim2) / ch)), y1 = Math.min(rows - 1, Math.ceil((b.y + lim2) / ch));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const i = y * cols + x, dx = (x + .5) * cw - b.x, dy = (y + .5) * ch - b.y, d = Math.hypot(dx, dy);
          if (d > lim2) continue;
          const an = Math.atan2(dy, dx), h = hash(i, fr + b.seme);
          let v = 0, k = 0, t = 0;
          if (q < 1 && d < r - spesso) { val[i] = 9; car[i] = 0; continue; }   // dentro è vuoto, e cancella chi c'era
          if (q <= 0 || q < .25) {
            // l'orlo acceso
            const o = Math.exp(-(d - r) * (d - r) / (spesso * spesso)) * (1 - tratto(q, 0, .25));
            if (o > v) { v = o; k = o > .75 ? 14 : o > .5 ? 13 : 11; t = o > .6 ? 3 : 2; }
          }
          if (q < .5 && d >= r) {
            // l'alone: due bracci che ruotano, più fitti vicino all'orlo
            const br = .5 + .5 * Math.sin(an * 2 * b.verso + Math.log(d / (r + 1) + .2) * 5 - c * 70 * b.verso);
            const al = Math.exp(-(d - r) / (r * .75 + 6)) * (.35 + .65 * br) * cresce * (1 - tratto(q, 0, .5));
            if (al > v) { v = al; k = al > .6 ? 10 : al > .4 ? 6 : al > .25 ? 3 : 1; t = al > .55 ? 2 : al > .3 ? 1 : 0; }
          }
          if (q > 0) {
            // lo scoppio: un fronte che corre e raggi di schegge rosse
            const fronte = Math.exp(-(d - urto) * (d - urto) / (ch * ch * 1.6)) * fine;
            if (fronte > v) { v = fronte; k = fronte > .6 ? 12 : 9; t = 3; }
            const raggio = hash(Math.floor((an + 3.1416) * 9), b.seme * 7);
            if (raggio < .42 && d < urto && d > urto * (.25 + .5 * raggio)) {
              const sc = fine * (.55 + .45 * hash(i, b.seme)) * (h < .7 ? 1 : 0);
              if (sc > v) { v = sc; k = h < .2 ? 8 : h < .45 ? 7 : 6; t = sc > .45 ? 4 : 5; }
            }
            if (q < .2 && d < b.R * .5) { const lampo = 1 - q / .2; if (lampo > v) { v = lampo; k = 14; t = 3; } }
          }
          v -= h * .22;
          if (v < .12 || v <= val[i]) continue;
          val[i] = v; car[i] = k; col[i] = t;
        }
      }
      g.disegna(car, col);
    }
    vicino(el, misura);
    ridim.push(() => { if (g) misura(); });
    return disegna;
  }

  // =================== 4 · CARBONE ===================
  // Il nero dentro, in carrellata: Guardia entra di lato, il filtro intero si scioglie in caratteri e torna in sezione,
  // poi la scatola aperta, poi Patto aperto (carta sotto, filtrini sopra).
  // Il testo arriva sporco da sinistra e attraversa la colonna del filtro: esce pulito.
  function carbone(sez, v) {
    const SEGNI = '.:;!%#&*+=?$';
    sez.querySelectorAll('.blank__passa').forEach((el, j) => {
      const pulito = el.querySelector('.blank__pulito');
      if (!pulito) return;
      const s = document.createElement('span');
      s.className = 'blank__sporco';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = [...pulito.textContent].map((ch, i) => (ch === ' ' ? ' ' : SEGNI[Math.floor(hash(i, 40 + j) * SEGNI.length)])).join('');
      el.appendChild(s);
    });
    // la grana del carbone: caratteri fermi, disegnati una volta per misura
    const fondo = sez.querySelector('.blank__grana');
    let tela = null;
    const grana = () => {
      if (!AS || !fondo) return;
      const fs = tel() ? 16 : 13, asp = AS.aspettoFont();
      const cols = Math.ceil(fondo.clientWidth / (fs * asp)), rows = Math.ceil(fondo.clientHeight / fs);
      if (cols < 4 || rows < 2) return;
      if (!tela) tela = new AS.Tela(fondo);
      tela.dimensiona(cols, rows, fs, 1.25);
      const n = cols * rows, car = new Uint8Array(n), col = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        const h = hash(i, 91);
        car[i] = h < .5 ? 0 : h < .78 ? 1 : h < .93 ? 2 : 3;
        col[i] = Math.floor(hash(i, 92) * 3);
      }
      tela.disegna(car, col, ' .:;', ['#26262b', '#34343a', '#4a4a52']);
      fondo.classList.add('is-caratteri');
    };
    vicino(sez, grana);
    ridim.push(() => { if (tela) grana(); });

    // il filtro intero si scioglie in caratteri e si ricompone in sezione
    const pilaF = sez.querySelector('.blank__pila--larga');
    const apri = pilaF ? muta(pilaF, [...pilaF.querySelectorAll('.blank__posto')]) : null;
    // tempi: fermata 1 (filtro intero → sezione) fino a .42, fermata 2 (scatola) .5–.58, fermata 3 (Patto) da .68.
    // Titolo, occhiello e righe di Patto passano a metà della seconda corsa (.63), quando la foto è a metà strada.
    return (c) => {
      if (apri) apri(dolce(tratto(c, .17, .38)));
      v('--c', c);
      v('--fantasma', 1 - tratto(c, .02, .12));
      v('--carrello', -1 + fuori(tratto(c, .02, .15)) + dolce(tratto(c, .42, .5)) + dolce(tratto(c, .58, .68)));
      v('--taglio', dolce(tratto(c, .17, .38)));
      v('--sezione', tratto(c, .26, .3));      // la didascalia cambia quando la muta è a metà
      v('--grana', tratto(c, .04, .16) * (1 - .55 * tratto(c, .42, .5)) * (1 - tratto(c, .86, .96)));
      v('--p1', fuori(tratto(c, .06, .2)));    // il filtro intero
      v('--p1b', fuori(tratto(c, .26, .4)));   // la sezione
      v('--p2', fuori(tratto(c, .44, .54)));   // arriva con la scatola aperta
      v('--patto', tratto(c, .6, .66));
      v('--p3', fuori(tratto(c, .64, .72)));   // Patto: una riga dopo l'altra, tutte ferme entro il riposo (.8)
      v('--p4', fuori(tratto(c, .68, .76)));
      v('--p5', fuori(tratto(c, .72, .8)));
      v('--via', dolce(tratto(c, .85, .95)));
      v('--vuoto', tratto(c, .88, .98));
    };
  }

  // ---------- campo vivo: caratteri che scorrono piano dietro l'oggetto (onde di rumore, qualche rosso) ----------
  // Funzione pura dell'avanzamento: vivo(t) ridisegna solo se t è cambiato abbastanza; nessun ciclo a tempo.
  function campo(el) {
    if (!AS || !el) return () => {};
    const ALF = ' .·:-=+*', COL = ['#24242a', '#3a3a42', '#6a0c12'];
    const CORSA = 14;   // quanta «onda» passa in tutta la scena (prima era il tempo in secondi)
    let g = null, cols = 0, rows = 0, car = null, col = null, voluto = 0, ultimo = -1, libera = false;
    const misura = () => {
      if (!g) g = new AS.Griglia(el, 'blank__campo-tela');
      const m = g.prepara(tel() ? 14 : 13, ALF, COL, 1);
      cols = Math.ceil(el.clientWidth / m.cw); rows = Math.ceil(el.clientHeight / m.ch);
      if (cols < 4 || rows < 2) { cols = 0; return; }
      car = new Uint8Array(cols * rows); col = new Uint8Array(cols * rows);
      if (libera) return;   // lontano dallo schermo: la tela si rifà al rientro
      g.dimensiona(cols, rows);
      ultimo = -1; disegna(voluto);
    };
    function disegna(p) {
      if (!cols || libera || Math.abs(p - ultimo) < .0012) return;
      ultimo = p;
      const t = p * CORSA;
      for (let y = 0, i = 0; y < rows; y++) {
        const fy = y * .21;
        for (let x = 0; x < cols; x++, i++) {
          const n = Math.sin(x * .085 + t * .5 + Math.sin(fy + t * .23) * 1.7) + Math.sin(fy * 1.3 - t * .37 + x * .031) + Math.sin((x + y) * .05 + t * .19);
          const k = n < .35 ? 0 : Math.min(7, 1 + Math.floor((n - .35) * 3.2));
          car[i] = k; col[i] = k > 5 ? 2 : k > 3 ? 1 : 0;
        }
      }
      g.disegna(car, col);
    }
    vicino(el, misura);
    ridim.push(() => { if (g) misura(); });
    // lontano dallo schermo la tela (grande quanto lo schermo) torna 1×1; si ridisegna uguale prima di rientrare
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((voci) => {
        const dentro = voci[voci.length - 1].isIntersecting;
        if (!g || !cols) return;
        if (!dentro && !libera) { g.cv.width = g.cv.height = 1; libera = true; }
        else if (dentro && libera) { libera = false; g.dimensiona(cols, rows); ultimo = -1; disegna(voluto); }
      }, { rootMargin: '100% 0px' }).observe(el);
    }
    return (p) => { voluto = FERMO ? .5 : p; disegna(voluto); };
  }

  // =================== 5 · VASSOIO ===================
  // Due stati veri, due foto: Voto aperto (carta e filtri nello stesso pacchetto) e Voto steso a vassoio.
  // Le voci si accendono in ordine (Carta, Filtri); al centro della scena la metamorfosi a caratteri aperto → vassoio,
  // col titolo stampato sul fondo che si raddrizza; si accende Vassoio, poi la seconda riga. Il fondo si muove con lo scorrimento.
  function vassoio(sez, v) {
    const M0 = .34, M1 = .6;   // la metamorfosi: centro della scena
    const vivo = campo(sez.querySelector('.blank__campo-vivo'));
    const pilaV = sez.querySelector('.blank__pila');
    const cambia = muta(pilaV, ['aperto', 'vassoio'].map((n) => pilaV.querySelector('.blank__stato--' + n)));
    return (c, t) => {
      vivo(t);
      const m = dolce(tratto(c, M0, M1));
      if (cambia) cambia(m);
      v('--vicino', dolce(tratto(c, 0, M0)));
      v('--vassoio', m);
      v('--dritto', m);
      v('--riga1', dolce(tratto(c, .04, .14)));
      v('--e1', tratto(c, .1, .17));
      v('--e3', tratto(c, .2, .27));
      v('--e4', tratto(c, .52, .6));
      v('--riga2', dolce(tratto(c, .58, .66)));
      v('--buio', tratto(c, .92, 1));
    };
  }

  // =================== 6 · LA LINEA ===================
  // Il corredo come caselle d'inventario: le cornici si tracciano, gli oggetti scendono chiusi, lo scorrimento seleziona
  // una casella dopo l'altra (si accende, mostra l'oggetto aperto), poi tutti fermi; gli occhi tornano dai bordi.
  function linea(sez, v) {
    occhi(sez.querySelector('.blank__occhi'), 16, 'bordi');
    const caselle = [...sez.querySelectorAll('.blank__casella')];
    const gira = [];   // per casella: porta la muta verso aperto o chiuso, col tempo (non con lo scorrimento)
    caselle.forEach((li, n) => {
      const b = li.querySelector('.blank__gira'), pila = li.querySelector('.blank__pila');
      const cambia = pila ? muta(pila, [...pila.querySelectorAll('.blank__posto')]) : null;
      // il tween: da «da» a «meta» in un tempo che dipende dalla strada, con partenza e arrivo morbidi
      let pos = 0, da = 0, meta = 0, giro = 0, sopra = false, t0 = 0, dur = 1;
      let forza = -1, base = 0;   // forza: -1 segue lo scorrimento e il mouse; 0/1 l'ha deciso il tasto
      const apri = b ? b.getAttribute('aria-label') : '', chiudi = b ? b.dataset.chiudi || apri : '';
      const passo = (t) => {
        const k = lim((t - t0) / dur);
        pos = k >= 1 ? meta : da + (meta - da) * k * k * k * (k * (k * 6 - 15) + 10);
        cambia(pos);
        giro = k >= 1 ? 0 : requestAnimationFrame(passo);
      };
      gira[n] = () => {
        const b0 = sopra || li.classList.contains('is-attiva') ? 1 : 0;
        if (b0 !== base) { base = b0; forza = -1; }   // lo scorrimento o il mouse riprendono la mano
        const vista = forza < 0 ? base : forza;
        li.classList.toggle('is-aperta', forza === 1);
        li.classList.toggle('is-chiusa', forza === 0);
        if (b) b.setAttribute('aria-label', vista ? chiudi : apri);
        if (!cambia || vista === meta) return;
        meta = vista; da = pos; t0 = performance.now();
        dur = Math.max(120, Math.abs(meta - da) * (meta ? 700 : 560));
        if (!giro) giro = requestAnimationFrame(passo);
      };
      if (matchMedia('(hover: hover)').matches) {
        li.addEventListener('pointerenter', () => { sopra = true; gira[n](); });
        li.addEventListener('pointerleave', () => { sopra = false; gira[n](); });
      }
      if (!b) return;
      b.addEventListener('click', () => {
        forza = (forza < 0 ? base : forza) ? 0 : 1;
        gira[n]();
      });
    });
    let attiva = -2;
    return (c) => {
      v('--cornici', dolce(tratto(c, 0, .12)));
      v('--cade', tratto(c, .06, .3));
      // l'ultima casella resta accesa finché le altre non si sono riaccese: nessun buco di luce al passaggio
      const i = c < .3 || c >= .66 ? -1 : Math.min(3, Math.floor(tratto(c, .3, .64) * 4));
      if (i !== attiva) { attiva = i; caselle.forEach((li, k) => { li.classList.toggle('is-attiva', k === i); if (gira[k]) gira[k](); }); }
      v('--accesi', dolce(tratto(c, .6, .66)));
      v('--nota', tratto(c, .7, .78));
      v('--occhi', tratto(c, .84, .97));
      v('--sagoma', .85 * tratto(c, .86, 1));
      v('--ponte', tratto(c, .9, 1));
    };
  }

  // ---------- montaggio ----------
  // riposo: lo stato mostrato con movimento ridotto (o senza avanza.js), leggibile e fermo
  const TIPI = {
    tregua: [tregua, .78], fustella: [fustella, .95], scatto: [scatto, .87],
    carbone: [carbone, .8], vassoio: [vassoio, .66], linea: [linea, .8],
  };
  const voci = [];
  scene.forEach((sez) => {
    const nome = Object.keys(TIPI).find((k) => sez.classList.contains('blank--' + k));
    if (!nome) return;
    const v = scrittore(sez);
    let fn = null;
    try { fn = TIPI[nome][0](sez, v); } catch (e) { fn = null; }
    if (fn) voci.push({ sez, v, fn, riposo: TIPI[nome][1], kIn: 0, kOut: 0, S: 0, corsa: 1 });
  });

  // sovrapposizione fra scene: la scena n sale sopra la coda della precedente di S px (margine negativo in blank.css).
  // Nella sua prima parte (kIn) si accende in dissolvenza; la precedente, nella sua ultima parte (kOut), resta ferma sotto.
  function misura() {
    const H = AV && AV.alto ? AV.alto() : innerHeight;
    voci.forEach((s, i) => {
      s.corsa = Math.max(s.sez.offsetHeight - H, 1);
      s.S = !i || FERMO ? 0 : Math.max(0, -parseFloat(getComputedStyle(s.sez).marginTop) - H);
    });
    voci.forEach((s, i) => {
      const dopo = voci[i + 1];
      s.kIn = Math.min(.45, s.S / s.corsa);
      s.kOut = dopo ? Math.min(.45, dopo.S / s.corsa) : 0;
    });
  }
  function vai(s, t) {
    const libero = !FERMO && AV;
    const c = libero ? tratto(t, s.kIn, 1 - s.kOut) : s.riposo;
    s.v('--entra', libero && s.kIn > 0 ? tratto(t, 0, s.kIn) : 1);
    // una scena che si rompe non ferma le altre (né il montaggio con movimento ridotto): si segnala una volta
    try { s.fn(c, t); } catch (e) { if (!s.rotta) { s.rotta = true; console.error(e); } }
  }
  misura();
  voci.forEach((s) => {
    if (AV) AV(s.sez, 'scena', (t) => vai(s, t));
    else vai(s, 1);
  });

  let attesa = 0, largo = innerWidth;
  addEventListener('resize', () => {
    if (attesa) return;
    attesa = requestAnimationFrame(() => {
      attesa = 0;
      misura();
      if (innerWidth !== largo || !window.RocciaTocco) { largo = innerWidth; ridim.forEach((f) => f()); }
      if (AV && AV.chiedi) AV.chiedi();
    });
  });
})();
