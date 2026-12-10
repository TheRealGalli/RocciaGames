/* piega.js — Roccia Blank · «Editto» King Size Slim: la fustella stesa che si piega fino al libretto chiuso.
 * Canvas 2D, caratteri mono e linee sottili (lo stile dei solidi di RocciaKarats). Niente dipendenze, niente build.
 *
 * USO (script classico, defer):
 *   const piega = window.RocciaPiega(canvas, { maxCelle, dprMax, stretto, finale })   // opzioni facoltative
 *     finale(W, H) → { lungo, cx, cy } in px CSS del canvas: lunghezza dei 112 mm e centro del libretto a p = 1
 *     (per farlo combaciare con la foto che gli subentra); senza, vale la posa qui sotto.
 *   piega.disegna(p)      // p in [0,1], funzione pura di p: nessuno stato nel tempo, nessun rAF interno
 *   piega.ridimensiona()  // rilegge clientWidth/clientHeight del canvas (dimensionato dal CSS), rifà le misure
 *   piega.distruggi()
 *   piega.ms              // (in più) millisecondi dell'ultimo disegno
 * Fondo trasparente. dpr massimo 1,5 (1,25 con pointer: coarse).
 *
 * POSA FINALE (p = 1), per sovrapporre la foto vera:
 *   - centro del libretto (centro del parallelepipedo 112 × 30 × 7,3 mm) = (0,50 · W, 0,50 · H) del canvas;
 *   - scala: 112 mm = 0,46 · W (0,78 · W se W < 760 px), misurata alla profondità del centro; la scala dipende
 *     solo da W (canvas molto bassi e larghi: il libretto può uscire in alto/basso). Con opz.finale vale quella;
 *   - lato lungo inclinato di ~15° in senso antiorario sullo schermo (sale verso destra);
 *   - camera: pitch = 40° dalla verticale (elevazione 50°), yaw del pacchetto = 19,3° (atan(tan15°/cos40°));
 *     prospettiva debole, distanza 900 mm;
 *   - accordo con media/blank/carta-chiuso.webp (1024², prova in Node sugli estremi della sagoma): 112 mm = 0,785 del
 *     lato della foto, centro del canvas = punto (515, 531) della foto, cioè +0,0034 / +0,0181 del lato dal suo centro;
 *   - si vedono: coperchio (sopra, fascia rossa a sinistra, ROCCIA/BLANK al centro, R a destra), il fondo
 *     (faccia davanti, 6 mm, verso chi guarda) e la testata sinistra.
 *   Spigoli proiettati col vecchio pitch 48° (indicativi), come scarto dal centro del canvas IN UNITÀ DI W (x a destra, y in giù):
 *     W ≥ 760:  coperchio dietro-sx (-0,2384; 0,0076) · dietro-dx (0,1858; -0,1042) · davanti-sx (-0,1968; 0,0868)
 *               davanti-dx (0,2357; -0,0303) · base davanti-sx (-0,1957; 0,1092) · base davanti-dx (0,2345; -0,0080)
 *     W < 760:  coperchio dietro-sx (-0,4043; 0,0128) · dietro-dx (0,3151; -0,1767) · davanti-sx (-0,3337; 0,1471)
 *               davanti-dx (0,3997; -0,0514) · base davanti-sx (-0,3319; 0,1851) · base davanti-dx (0,3976; -0,0136)
 *     (spigolo davanti del coperchio lungo 0,448 · W sul desktop, 0,760 · W sotto 760 px)
 *
 * TEMPI (p):
 *   0,005–0,10 taglio tracciato dal plotter · 0,07–0,13 cordonature tratteggiate · 0,10–0,17 quote e sigle
 *   0,12–0,16 dischetti delle calamite · 0,18–0,30 camera da piombo a tre quarti (e si allontana al 68 % della
 *   scala finale) · 0,185–0,30 le facce si riempiono di caratteri · 0,20–0,27 le quote svaniscono ·
 *   0,30–0,85 la piega (tabella PIEGHE) mentre la camera si riavvicina e centra il libretto ·
 *   risvolto .30–.37 · labbro .33–.40 · testate .39–.46/.41–.48 · fogli .47–.56 · fondo .55–.64 · fronte .58–.70
 *   · cielo .69–.78 · coperchio .74–.85 (0→30°) · 0,85–1 il coperchio scende (30° → 90°): sosta lenta fino a 68°,
 *   poi la calamita lo tira (cubica) fino allo SCATTO a p = 0,958, rimbalzo smorzato fino a 0,991, poi fermo.
 *   Lampo lungo la fessura 0,956–0,988 e onda di caratteri 0,958–0,996. A p = 1 tutto fermo.
 *
 * Fustella (studio-3 § 2.1, mm; X lungo, Y alto, Z spessore; angolo + = verso la faccia interna):
 *   dorso 112×30 (radice) · cielo 112×6,9 · coperchio 112×28 · labbro 112×24 (180°, calamita M1)
 *   fondo 112×6 · fronte 112×20 · risvolto 112×18 (180°, calamita M2) · testate 6×30 (90°).
 *   Il cielo è 6 + 2·spessore + aria perché il coperchio chiuda SOPRA fronte e labbro senza compenetrarli.
 * Modello: albero attacco → cerniera → corpo come prova-piega/blank3d.mjs, con matrici affini 3×4 scritte a mano.
 */
(function (radice) {
  'use strict';

  /* ───────── tempi ───────── */
  const P_TAGLIO = [0.005, 0.10];
  const P_CORDO = [0.07, 0.13];
  const P_SIGLE = [0.10, 0.17];
  const P_SIGLE_VIA = [0.20, 0.27];
  const P_CALAM = [0.12, 0.16];
  const P_CAMERA = [0.18, 0.30];
  const P_RIEMPI = [0.185, 0.30];
  const P_MIRA = [0.30, 0.85];
  const P_DERIVA = [0.30, 0.92];
  const P_FOGLI = [0.47, 0.56];
  const P_CHIUDE = [0.85, 1];
  // [a, b, angolo finale] di ogni cerniera (il coperchio fa qui 0→30°, poi la chiusura)
  const PIEGHE = {
    risvolto: [0.30, 0.37, 180], labbro: [0.33, 0.40, 180],
    testaS: [0.39, 0.46, 90], testaD: [0.41, 0.48, 90],
    fondo: [0.55, 0.64, 90], fronte: [0.58, 0.70, 90],
    cielo: [0.69, 0.78, 90], coperchio: [0.74, 0.85, 30],
  };
  const K_SOSTA = 0.55, K_SCATTO = 0.72, K_FERMO = 0.94;          // dentro P_CHIUDE
  const P_SCATTO = P_CHIUDE[0] + K_SCATTO * (P_CHIUDE[1] - P_CHIUDE[0]);

  /* ───────── posa finale e camera ───────── */
  const FINE = { cx: 0.5, cy: 0.5, largo: 0.46, largoStretto: 0.78, stretto: 760, angolo: 15, pitch: 40 };
  const TAU_F = FINE.pitch * Math.PI / 180;
  const PSI_F = Math.atan(Math.tan(FINE.angolo * Math.PI / 180) / Math.cos(TAU_F));
  const DERIVA = 7 * Math.PI / 180;     // durante la piega la scatola gira appena e si assesta sull'angolo finale
  const DIST = 900;                     // mm: prospettiva debole
  const S_MEZZO = 0.68;                 // a p = 0,30 la scala è il 68 % di quella finale: la piega si fa più lontano
  const P_GRIGLIA = 0.21;               // la griglia dei caratteri copre l'ingombro da qui a 1

  /* ───────── fustella ───────── */
  const T = 0.4, ARIA = 0.1, H2 = T / 2;
  const PAN = [
    { id: 'dorso', w: 112, h: 30 },
    { id: 'cielo', padre: 0, lato: 'su', w: 112, h: 6 + 2 * T + ARIA },
    { id: 'coperchio', padre: 1, lato: 'su', w: 112, h: 28 },
    { id: 'labbro', padre: 2, lato: 'su', w: 112, h: 24, sm: 2 },
    { id: 'fondo', padre: 0, lato: 'giu', w: 112, h: 6 },
    { id: 'fronte', padre: 4, lato: 'su', w: 112, h: 20 },
    { id: 'risvolto', padre: 5, lato: 'su', w: 112, h: 18, sm: 1 },
    { id: 'testaS', padre: 0, lato: 'sinistra', w: 30, h: 6, sm: 1.5 },
    { id: 'testaD', padre: 0, lato: 'destra', w: 30, h: 6, sm: 1.5 },
  ];
  const NP = PAN.length, CIELO = 1, COPERCHIO = 2, LABBRO = 3, FONDO = 4, FRONTE = 5, RISVOLTO = 6;
  const MAG = [{ pan: LABBRO, x: 0, y: 5 }, { pan: RISVOLTO, x: 0, y: 13 }];   // calamite Ø 6 (y dalla cerniera)
  const R_MAG = 3;
  // blocco fogli nel riferimento del dorso
  const FB = { x0: -53.5, x1: 53.5, y0: 1, y1: 23, z0: H2 + 0.1, z1: H2 + 3.1 };
  const NF = 5, F0 = NP;                    // facce del blocco: sopra, davanti, dietro, sinistra, destra
  const NFACCE = NP + NF;

  // contorni locali: x in [-w/2, w/2], y in [0, h], origine a metà della cerniera; il lato 0 è la cerniera
  for (const d of PAN) {
    const a = d.w / 2, h = d.h, c = d.sm || 0;
    d.poli = c ? [-a, 0, a, 0, a, h - c, a - c, h, -a + c, h, -a, h - c] : [-a, 0, a, 0, a, h, -a, h];
    d.nv = d.poli.length / 2;
    d.figli = PAN.filter(f => f.padre === PAN.indexOf(d)).map(f => f.lato);
  }

  /* ───────── colori e glifi ───────── */
  const COL = [];
  const tinta = l => { const b = COL.length; COL.push(...l); return { b, n: l.length }; };
  const M_NERO = tinta(['#1a1a1d', '#222226', '#2b2b30', '#34343a']);
  const M_LUCE = tinta(['#74747c']);
  const M_INT = tinta(['#3a0005', '#580007', '#7a0009', '#9c1219']);
  const M_ROSSO = tinta(['#8f0009', '#b6000c', '#e3000f', '#ff4a52']);
  const M_BIANCO = tinta(['#a8a8ad', '#d8d8db', '#f7f7f5']);
  const M_AVORIO = tinta(['#7f7a70', '#b1ab9e', '#d8d1c2', '#efe9dc']);
  const M_CAL = tinta(['#5e5e66', '#9a9aa2', '#d0d1d6']);
  const M_SIGLE = tinta(['#6f7377', '#b8bcc0']);
  const M_LAMPO = tinta(['#ffffff']);
  const NCOL = COL.length;
  const GL = [' ', '·', ':', ';', '+', 'x', '%', '#', '@', '-', '=', '≡', '~', 'o', 'O', '█', '▀', '▄', '*'];
  const G = {}; GL.forEach((g, i) => { G[g] = i; });
  const ix = s => Uint8Array.from([...s].map(g => G[g]));
  const R_CART = ix('·:;+x%#@');
  const R_FTOP = ix('·:-=~');
  const R_FLATO = ix('-=≡≡');
  const R_CALAM = ix('+oO@');
  const R_ONDA = ix('·:+*#');
  const FONT = '700 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  // stampa del coperchio (faccia esterna): ROCCIA / BLANK a blocchi 3×5, la R del marchio 5×7, la fascia rossa
  const LET = {
    R: '110101110101101', O: '111101101101111', C: '011100100100011', I: '111010010010111', A: '010101111101101',
    B: '110101110101110', L: '100100100100111', N: '110101101101101', K: '101101110101101', ' ': '000000000000000',
  };
  const TW = 23, TH = 11, TESTO = new Uint8Array(TW * TH);
  const riga = (s, x0, y0) => [...s].forEach((ch, k) => { const b = LET[ch];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) TESTO[(y0 + j) * TW + x0 + k * 4 + i] = +b[j * 3 + i]; });
  riga('ROCCIA', 0, 0); riga('BLANK', 2, 6);
  const TU = 2.0, TX0 = -36, TY0 = 3;
  const RM = '11110100011000111110101001001010001', RU = 2.2, RX0 = 30, RY0 = (28 - 7 * RU) / 2;
  const FASCIA = [-50, -45.5];   // come sulla foto: a 6 mm dalla testata, stretta
  function bianco(u, v) {
    return 0;   // (Carlo 10/12) il disegno è dimostrativo: niente R né scritta, resta solo la fascia rossa; le foto portano il marchio
    if (u >= RX0 && u < RX0 + 5 * RU && v >= RY0 && v < RY0 + 7 * RU) return +RM[(((v - RY0) / RU) | 0) * 5 + (((u - RX0) / RU) | 0)];
    if (u < TX0 || v < TY0) return 0;
    const i = ((u - TX0) / TU) | 0, j = ((v - TY0) / TU) | 0;
    return i < TW && j < TH ? TESTO[j * TW + i] : 0;
  }

  /* ───────── curve ───────── */
  const lim = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const tratto = (p, ab) => lim((p - ab[0]) / (ab[1] - ab[0]));
  const dolce = x => x * x * (3 - 2 * x);
  const piega = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const esce = x => 1 - Math.pow(1 - x, 3);
  function angoloCoperchio(p) {
    if (p < P_CHIUDE[0]) return 30 * piega(tratto(p, PIEGHE.coperchio));
    const k = tratto(p, P_CHIUDE);
    if (k < K_SOSTA) return 30 + 38 * dolce(k / K_SOSTA);                       // scende e rallenta: resiste
    if (k < K_SCATTO) { const x = (k - K_SOSTA) / (K_SCATTO - K_SOSTA); return 68 + 22 * x * x * x; }  // la calamita tira
    if (k < K_FERMO) { const q = (k - K_SCATTO) / (K_FERMO - K_SCATTO); return 90 - 3.2 * Math.exp(-3 * q) * Math.abs(Math.sin(3 * Math.PI * q)); }
    return 90;
  }

  /* ───────── geometria per p (senza DOM: la usa anche la prova in Node) ───────── */
  function nuovaScena() {
    return {
      A: new Float64Array(NP), M: new Float64Array(NP * 12), att: new Float64Array(NP), dropZ: 0, fogli: 0,
      r: new Float64Array(3), u: new Float64Array(3), f: new Float64Array(3), mira: new Float64Array(3), s: 1, cx: 0, cy: 0,
      VX: new Float64Array(NP * 8 + 8), VY: new Float64Array(NP * 8 + 8), VZ: new Float64Array(NP * 8 + 8),
      luce: new Float64Array(3),
    };
  }
  const MIRA_STESA = [9, (88.9 - 44) / 2, 0], MIRA_CHIUSA = [0, 15, (6 + 2 * T + ARIA + H2) / 2];
  const L_ = new Float64Array(12);
  function posa(S, p, W, H, sF, sC, sM, fx, fy) {
    if (sM === undefined) sM = sC * S_MEZZO;
    // angoli e attività delle cerniere
    for (let i = 1; i < NP; i++) {
      const t = PIEGHE[PAN[i].id], k = tratto(p, t);
      S.A[i] = i === COPERCHIO ? angoloCoperchio(p) : t[2] * piega(k);
      S.att[i] = k > 0 && k < 1 ? Math.sin(Math.PI * k) : 0;
    }
    if (p > P_CHIUDE[0] && p < P_SCATTO) S.att[COPERCHIO] = 0.6 * Math.sin(Math.PI * tratto(p, [P_CHIUDE[0], P_SCATTO]));
    // matrici: mondo = padre · T(attacco) · Rz · [asse sulla faccia interna] Rx(θ)
    const M = S.M; M.fill(0); M[0] = 1; M[5] = 1; M[10] = 1;
    for (let i = 1; i < NP; i++) {
      const d = PAN[i], P = PAN[d.padre];
      let ax = 0, ay = P.h, rz = 0;
      if (d.lato === 'giu') { ay = 0; rz = Math.PI; } else if (d.lato === 'destra') { ax = P.w / 2; ay = P.h / 2; rz = -Math.PI / 2; } else if (d.lato === 'sinistra') { ax = -P.w / 2; ay = P.h / 2; rz = Math.PI / 2; }
      const c = Math.cos(rz), s = Math.sin(rz), th = S.A[i] * Math.PI / 180, C = Math.cos(th), Sn = Math.sin(th);
      L_[0] = c; L_[1] = -s * C; L_[2] = s * Sn; L_[3] = ax - s * Sn * H2;
      L_[4] = s; L_[5] = c * C; L_[6] = -c * Sn; L_[7] = ay + c * Sn * H2;
      L_[8] = 0; L_[9] = Sn; L_[10] = C; L_[11] = H2 * (1 - C);
      const o = i * 12, q = d.padre * 12;
      for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++)
        M[o + r * 4 + k] = M[q + r * 4] * L_[k] + M[q + r * 4 + 1] * L_[4 + k] + M[q + r * 4 + 2] * L_[8 + k] + (k === 3 ? M[q + r * 4 + 3] : 0);
    }
    S.fogli = tratto(p, P_FOGLI); S.dropZ = 42 * (1 - esce(S.fogli));
    // camera
    const cam = dolce(tratto(p, P_CAMERA)), tau = TAU_F * cam, psi = cam * (PSI_F + DERIVA * (1 - dolce(tratto(p, P_DERIVA))));
    const cs = Math.cos(psi), ss = Math.sin(psi), ct = Math.cos(tau), st = Math.sin(tau);
    S.r[0] = cs; S.r[1] = -ss; S.r[2] = 0;
    S.u[0] = ss * ct; S.u[1] = cs * ct; S.u[2] = st;
    S.f[0] = -ss * st; S.f[1] = -cs * st; S.f[2] = ct;
    const m = dolce(tratto(p, P_MIRA));
    for (let k = 0; k < 3; k++) S.mira[k] = MIRA_STESA[k] + (MIRA_CHIUSA[k] - MIRA_STESA[k]) * m;
    S.s = sF + (sM - sF) * cam + (sC - sM) * m;     // si allontana per piegare, poi si posa alla scala della foto
    S.cx = fx === undefined ? W * FINE.cx : fx; S.cy = fy === undefined ? H * FINE.cy : fy;
    // luce: dall'alto a sinistra, davanti; gira appena con p
    const al = -0.35 + 0.7 * p, lx = -0.45, ly = -0.55, ca = Math.cos(al), sa = Math.sin(al);
    S.luce[0] = lx * ca - ly * sa; S.luce[1] = lx * sa + ly * ca; S.luce[2] = 0.72;
    const n = Math.hypot(S.luce[0], S.luce[1], S.luce[2]); S.luce[0] /= n; S.luce[1] /= n; S.luce[2] /= n;
  }
  // proiezione: px, py in px CSS; profondità in mm (più grande = più vicino)
  const PR = new Float64Array(3);
  function proietta(S, X, Y, Z) {
    const dx = X - S.mira[0], dy = Y - S.mira[1], dz = Z - S.mira[2];
    const z = dx * S.f[0] + dy * S.f[1] + dz * S.f[2], k = S.s * DIST / (DIST - z);
    PR[0] = S.cx + k * (dx * S.r[0] + dy * S.r[1] + dz * S.r[2]);
    PR[1] = S.cy - k * (dx * S.u[0] + dy * S.u[1] + dz * S.u[2]);
    PR[2] = z;
  }
  function mondo(S, i, x, y, out) {      // locale del pannello i → mondo
    const o = i * 12, M = S.M;
    out[0] = M[o] * x + M[o + 1] * y + M[o + 3];
    out[1] = M[o + 4] * x + M[o + 5] * y + M[o + 7];
    out[2] = M[o + 8] * x + M[o + 9] * y + M[o + 11];
  }
  // vertici proiettati: pannello i → base i*8 (0..nv-1 contorno, 6 e 7 = cerniera allungata di ALLUNGA dietro
  // l'asse, solo per riempire: chiude la fessura dello spigolo piegato); blocco → base NP*8 (8 spigoli)
  const W3 = new Float64Array(3), BB = NP * 8, ALLUNGA = 0.5;
  function vertici(S) {
    for (let i = 0; i < NP; i++) {
      const d = PAN[i];
      for (let k = 0; k < d.nv; k++) {
        mondo(S, i, d.poli[2 * k], d.poli[2 * k + 1], W3); proietta(S, W3[0], W3[1], W3[2]);
        S.VX[i * 8 + k] = PR[0]; S.VY[i * 8 + k] = PR[1]; S.VZ[i * 8 + k] = PR[2];
      }
      const y = i ? -ALLUNGA : 0;
      for (let k = 0; k < 2; k++) {
        mondo(S, i, d.poli[2 * k], y, W3); proietta(S, W3[0], W3[1], W3[2]);
        S.VX[i * 8 + 6 + k] = PR[0]; S.VY[i * 8 + 6 + k] = PR[1]; S.VZ[i * 8 + 6 + k] = PR[2];
      }
    }
    for (let k = 0; k < 8; k++) {
      proietta(S, k & 1 ? FB.x1 : FB.x0, k & 2 ? FB.y1 : FB.y0, (k & 4 ? FB.z1 : FB.z0) + S.dropZ);
      S.VX[BB + k] = PR[0]; S.VY[BB + k] = PR[1]; S.VZ[BB + k] = PR[2];
    }
  }
  // facce del blocco: 4 indici di spigolo (k: bit0 x, bit1 y, bit2 z) e normale
  const FBF = [[4, 5, 7, 6], [0, 1, 5, 4], [3, 2, 6, 7], [2, 0, 4, 6], [1, 3, 7, 5]];
  const FBN = [[0, 0, 1], [0, -1, 0], [0, 1, 0], [-1, 0, 0], [1, 0, 0]];
  // coordinate locali di una faccia del blocco (mm): u lungo il blocco, v lungo l'altra direzione
  function uvBlocco(q, k, w) {
    const x = k & 1 ? FB.x1 : FB.x0, y = k & 2 ? FB.y1 : FB.y0, z = k & 4 ? FB.z1 : FB.z0;
    return q === 0 ? (w ? y : x) : q < 3 ? (w ? z : x) : (w ? z : y);
  }

  /* ───────── spigoli: taglio, cordonature, blocco ───────── */
  const SP = [];   // { pan, a, b, tipo: 0 taglio | 1 cordonatura | 2 blocco, socio, len }
  for (let i = 0; i < NP; i++) {
    const d = PAN[i], P = d.poli, a = d.w / 2;
    for (let e = 0; e < d.nv; e++) {
      const k = (e + 1) % d.nv, x0 = P[2 * e], y0 = P[2 * e + 1], x1 = P[2 * k], y1 = P[2 * k + 1];
      if (e === 0) { if (i === 0) continue; SP.push({ pan: i, a: e, b: k, tipo: 1, socio: d.padre, len: Math.hypot(x1 - x0, y1 - y0) }); continue; }
      if (y0 === d.h && y1 === d.h && d.figli.includes('su')) continue;
      if (x0 === a && x1 === a && d.figli.includes('destra')) continue;
      if (x0 === -a && x1 === -a && d.figli.includes('sinistra')) continue;
      SP.push({ pan: i, a: e, b: k, tipo: 0, socio: -1, len: Math.hypot(x1 - x0, y1 - y0) });
    }
  }
  const SPB = [[0, 1], [2, 3], [0, 2], [1, 3], [4, 5], [6, 7], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  let L_TAGLIO = 0, L_CORDO = 0;
  {
    // ordine del plotter: il taglio gira in senso antiorario attorno al centro della fustella, le cordonature dall'alto
    const S = nuovaScena(); posa(S, 0, 1, 1, 1, 1);
    for (const e of SP) {
      mondo(S, e.pan, PAN[e.pan].poli[2 * e.a], PAN[e.pan].poli[2 * e.a + 1], W3); const ax = W3[0], ay = W3[1];
      mondo(S, e.pan, PAN[e.pan].poli[2 * e.b], PAN[e.pan].poli[2 * e.b + 1], W3); const bx = W3[0], by = W3[1];
      const mx = (ax + bx) / 2 - MIRA_STESA[0], my = (ay + by) / 2 - MIRA_STESA[1];
      if (e.tipo === 0 && mx * (by - ay) - my * (bx - ax) < 0) { const t = e.a; e.a = e.b; e.b = t; }
      e.ang = e.tipo === 0 ? (Math.atan2(my, mx) - Math.PI / 2 + 4 * Math.PI) % (2 * Math.PI) : -my * 1000 + mx;
    }
    SP.sort((p, q) => p.tipo - q.tipo || p.ang - q.ang);
    for (const e of SP) { if (e.tipo === 0) { e.da = L_TAGLIO; L_TAGLIO += e.len; } else { e.da = L_CORDO; L_CORDO += e.len; } }
  }

  /* ───────── quote e sigle (riferimento della fustella stesa) ───────── */
  const YB = [-44, -26, -6, 0, 30, 36.9, 64.9, 88.9];
  const QUOTE = [{ a: [-56, 95], b: [56, 95], t: '112' }, { a: [-68, -44], b: [-68, 88.9], t: '132,9', v: 1 }];
  ['18', '20', '6', '30', '6,9', '28', '24'].forEach((t, k) => QUOTE.push({ a: [80, YB[k]], b: [80, YB[k + 1]], t, v: 1 }));
  const SIGLE = [
    { t: 'LABBRO · DOPPIATURA', x: 0, y: 80 }, { t: 'COPERCHIO 112 × 28', x: 0, y: 50.9 }, { t: 'CIELO', x: 0, y: 33.45 },
    { t: 'DORSO 112 × 30', x: 0, y: 15 }, { t: 'FONDO', x: 0, y: -3 }, { t: 'FRONTE 112 × 20', x: 0, y: -16 },
    { t: 'RISVOLTO · DOPPIATURA', x: 0, y: -32 }, { t: 'TESTATA', x: 64, y: 15, al: 'left' }, { t: 'TESTATA', x: -64, y: 15, al: 'right' },
    { t: 'CALAMITA Ø 6', x: 12, y: 69.9, al: 'left', da: [3.4, 69.9] }, { t: 'CALAMITA Ø 6', x: 12, y: -39, al: 'left', da: [3.4, -39] },
    { t: 'CORDONATURA', x: -56, y: 101, al: 'left', da: [-40, 64.9] }, { t: 'TAGLIO', x: 56, y: 101, al: 'right', da: [45, 88.9] },
    { t: 'RB-KSS «EDITTO» · 112 × 30 × 6 · CARTONCINO 0,4 · SCALA 1:1', x: -62, y: -52, al: 'left' },
  ];
  const DISTESA = { x0: -72, x1: 90, y0: -56, y1: 104 };     // ingombro della tavola, quote comprese
  const hash = (a, b) => { const x = Math.sin(a * 91.7 + b * 47.3) * 9631.17; return x - Math.floor(x); };

  /* ═════════ il motore ═════════ */
  function RocciaPiega(cv, opz) {
    opz = opz || {};
    const ctx = cv.getContext('2d');
    const S = nuovaScena();
    let W = 0, H = 0, dpr = 1, pronto = false, ultimoP = -1, sporco = true;
    let sF = 1, sC = 1, sM = 1, fx = 0, fy = 0, fs = 10, cw = 6, ch = 11, kf = 1, cw12 = 7.2, gx = 0, gy = 0, nc = 0, nr = 0, N = 0, lp = 10;
    let ZB, FID, SD, U, V, CI, CG, NZ, SOG, PRIMO, ULT;
    const FL = new Float64Array(NFACCE), FSP = new Float64Array(NFACCE), FDU = new Float64Array(NFACCE), FDV = new Float64Array(NFACCE);
    const BUF = [new Float32Array(4 * 1200), new Float32Array(4 * 1200), new Float32Array(4 * 1200), new Float32Array(4 * 1200)];
    const NB = new Int32Array(4);
    const GLOW = new Float32Array(4 * 400);
    const DASH = [4, 3], PIENA = [];
    let stella = null;
    const api = { ms: 0, celle: 0, disegna, ridimensiona, distruggi, _griglia: () => ({ nc, nr, cw, ch, gx, gy, CI, CG, GL, COL, FID, SD, U, V }) };

    function ridimensiona() {
      W = cv.clientWidth; H = cv.clientHeight;
      if (W < 2 || H < 2) { pronto = false; return; }
      const tocco = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
      const stretto = W < (opz.stretto || FINE.stretto);
      dpr = Math.min(window.devicePixelRatio || 1, opz.dprMax || (tocco ? 1.25 : 1.5));
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.font = FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      cw12 = ctx.measureText('M').width || 7.2;
      const sC0 = W * (stretto ? FINE.largoStretto : FINE.largo) / 112;
      let fin = null; try { fin = opz.finale ? opz.finale(W, H) : null; } catch (e) { fin = null; }
      const ok = fin && fin.lungo > 0;
      sC = ok ? fin.lungo / 112 : sC0; sM = S_MEZZO * sC0;          // la piega resta grande come prima, poi si posa
      fx = ok ? fin.cx : W * FINE.cx; fy = ok ? fin.cy : H * FINE.cy;
      sF = Math.min(0.9 * W / (DISTESA.x1 - DISTESA.x0), 0.9 * H / (DISTESA.y1 - DISTESA.y0));
      lp = lim(W / 125, 9, 11.5);
      // ingombro dei caratteri lungo tutta la piega → griglia solo lì (più celle sul pacchetto, meno sul nero)
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let q = 0; q <= 40; q++) {
        const p = P_GRIGLIA + (1 - P_GRIGLIA) * q / 40;
        posa(S, p, W, H, sF, sC, sM, fx, fy); vertici(S);
        const n = p >= P_FOGLI[0] ? BB + 8 : BB;
        for (let i = 0; i < n; i++) {
          if (i < BB && i % 8 >= PAN[i >> 3].nv) continue;
          const x = S.VX[i], y = S.VY[i]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
      const mg = Math.max(18, 0.06 * Math.min(W, H));
      x0 = Math.max(0, x0 - mg); y0 = Math.max(0, y0 - mg); x1 = Math.min(W, x1 + mg); y1 = Math.min(H, y1 + mg);
      const maxC = opz.maxCelle || (stretto || tocco ? 5200 : 9000), asp = (cw12 / 12) * 1.12;
      fs = Math.max(stretto ? 7 : 8, Math.sqrt((x1 - x0) * (y1 - y0) / (maxC * asp)));
      cw = fs * cw12 / 12; ch = fs * 1.12; kf = fs / 12;
      nc = Math.max(1, Math.floor((x1 - x0) / cw)); nr = Math.max(1, Math.floor((y1 - y0) / ch));
      while (nc * nr > maxC) { if (nc > nr * 2) nc--; else nr--; }
      gx = Math.round((x0 + x1 - nc * cw) / 2); gy = Math.round((y0 + y1 - nr * ch) / 2);
      N = nc * nr; api.celle = N;
      ZB = new Float32Array(N); FID = new Int8Array(N); SD = new Uint8Array(N); U = new Float32Array(N); V = new Float32Array(N);
      CI = new Uint8Array(N); CG = new Uint8Array(N); NZ = new Float32Array(N); SOG = new Float32Array(N);
      PRIMO = new Int16Array(nr * NCOL); ULT = new Int16Array(nr * NCOL);
      for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
        const i = r * nc + c; NZ[i] = hash(c, r);
        SOG[i] = 0.55 * hash(c + 311, r * 7 + 13) + 0.45 * (0.65 * c / nc + 0.35 * r / nr);
      }
      // sprite di luce, disegnato una volta
      stella = document.createElement('canvas'); stella.width = stella.height = 64;
      const sx = stella.getContext('2d'), gr = sx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,236,236,.55)'); gr.addColorStop(1, 'rgba(255,60,70,0)');
      sx.fillStyle = gr; sx.fillRect(0, 0, 64, 64);
      // glifi preparati
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 0.003; ctx.fillStyle = '#fff'; ctx.fillText(GL.join(''), 0, 10); ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, W, H);
      pronto = true; sporco = true;
      if (ultimoP >= 0) { const p = ultimoP; ultimoP = -1; disegna(p); }
    }

    /* ── rasterizzazione per cella con z-buffer ── */
    function tri(fid, side, ia, ib, ic, ua, va, ub, vb, uc, vc, prima) {
      const ax = (S.VX[ia] - gx) / cw - 0.5, ay = (S.VY[ia] - gy) / ch - 0.5;
      const bx = (S.VX[ib] - gx) / cw - 0.5, by = (S.VY[ib] - gy) / ch - 0.5;
      const cx = (S.VX[ic] - gx) / cw - 0.5, cy = (S.VY[ic] - gy) / ch - 0.5;
      const A = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (A > -1e-6 && A < 1e-6) return;
      const inv = 1 / A;
      if (prima) {
        FDU[fid] = (ua * (cx - bx) + ub * (ax - cx) + uc * (bx - ax)) * inv;
        FDV[fid] = (va * (cx - bx) + vb * (ax - cx) + vc * (bx - ax)) * inv;
      }
      const za = S.VZ[ia], zb = S.VZ[ib], zc = S.VZ[ic];
      const c0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), c1 = Math.min(nc - 1, Math.floor(Math.max(ax, bx, cx)));
      const r0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))), r1 = Math.min(nr - 1, Math.floor(Math.max(ay, by, cy)));
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const w0 = ((bx - c) * (cy - r) - (by - r) * (cx - c)) * inv;
          if (w0 < -1e-5) continue;
          const w1 = ((cx - c) * (ay - r) - (cy - r) * (ax - c)) * inv;
          if (w1 < -1e-5) continue;
          const w2 = 1 - w0 - w1;
          if (w2 < -1e-5) continue;
          const z = w0 * za + w1 * zb + w2 * zc, i = r * nc + c;
          if (z <= ZB[i]) continue;
          ZB[i] = z; FID[i] = fid; SD[i] = side;
          U[i] = w0 * ua + w1 * ub + w2 * uc; V[i] = w0 * va + w1 * vb + w2 * vc;
        }
      }
    }
    function luce(fid, nx, ny, nz) {
      const L = S.luce, f = S.f;
      const dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      let hx = L[0] + f[0], hy = L[1] + f[1], hz = L[2] + f[2]; const hn = Math.hypot(hx, hy, hz); hx /= hn; hy /= hn; hz /= hn;
      const sp = Math.pow(Math.max(0, nx * hx + ny * hy + nz * hz), 28);
      FL[fid] = 0.16 + 0.6 * dif + 0.5 * sp; FSP[fid] = sp;
    }
    function rasterizza() {
      ZB.fill(-1e9); FID.fill(-1);
      const M = S.M, f = S.f;
      for (let i = 0; i < NP; i++) {
        const o = i * 12, d = PAN[i];
        let nx = M[o + 2], ny = M[o + 6], nz = M[o + 10];                 // normale della faccia interna
        const vista = nx * f[0] + ny * f[1] + nz * f[2];
        if (vista > -0.004 && vista < 0.004) { FL[i] = 0; continue; }       // di taglio: solo lo spigolo
        const side = vista > 0 ? 0 : 1;
        if (side) { nx = -nx; ny = -ny; nz = -nz; }
        luce(i, nx, ny, nz);
        const b = i * 8, P = d.poli, ye = i ? -ALLUNGA : 0;
        for (let k = 1; k < d.nv - 1; k++) {                               // ventaglio dal vertice 0 allungato
          const ia = k === 1 ? b + 7 : b + k;
          tri(i, side, b + 6, ia, b + k + 1, P[0], ye, P[2 * k], k === 1 ? ye : P[2 * k + 1], P[2 * k + 2], P[2 * k + 3], k === 1);
        }
      }
      if (S.fogli > 0) {
        for (let q = 0; q < NF; q++) {
          const n = FBN[q]; if (n[0] * f[0] + n[1] * f[1] + n[2] * f[2] <= 0.004) continue;
          const fid = F0 + q, v = FBF[q]; luce(fid, n[0], n[1], n[2]);
          tri(fid, 0, BB + v[0], BB + v[1], BB + v[2], uvBlocco(q, v[0], 0), uvBlocco(q, v[0], 1), uvBlocco(q, v[1], 0), uvBlocco(q, v[1], 1), uvBlocco(q, v[2], 0), uvBlocco(q, v[2], 1), true);
          tri(fid, 0, BB + v[0], BB + v[2], BB + v[3], uvBlocco(q, v[0], 0), uvBlocco(q, v[0], 1), uvBlocco(q, v[2], 0), uvBlocco(q, v[2], 1), uvBlocco(q, v[3], 0), uvBlocco(q, v[3], 1), false);
        }
      }
    }

    /* ── dalle celle ai caratteri ── */
    function ombreggia(p, ox, oy) {
      const riempi = tratto(p, P_RIEMPI), fogliIn = S.fogli, chiusa = p >= PIEGHE.cielo[1];   // a scatola chiusa l'interno si vede solo nelle fessure
      const lampo = tratto(p, [P_SCATTO - 0.002, P_SCATTO + 0.001]) * (1 - tratto(p, [P_SCATTO + 0.008, P_SCATTO + 0.03]));
      const onda = tratto(p, [P_SCATTO, P_SCATTO + 0.038]), aO = 1 - onda;
      const rO = onda * Math.max(nc * cw, nr * ch) * 0.75, wO = 2.6 * cw + 30 * onda;
      const conOnda = onda > 0 && aO > 0.02;
      PRIMO.fill(-1);
      const hc = 0.25;
      for (let r = 0; r < nr; r++) {
        const py = gy + (r + 0.5) * ch;
        for (let c = 0; c < nc; c++) {
          const i = r * nc + c, f = FID[i];
          let ring = 0;
          if (conOnda) { const dx = gx + (c + 0.5) * cw - ox, dy = py - oy, d = Math.sqrt(dx * dx + dy * dy); ring = 1 - Math.abs(d - rO) / wO; if (ring < 0) ring = 0; }
          let col = 255, g = 0;
          if (f < 0 || SOG[i] > riempi) {
            if (ring > 0 && NZ[i] < 0.75) { const v = ring * aO; col = M_SIGLE.b + (v > 0.5 ? 1 : 0); g = R_ONDA[Math.min(4, (v * 5) | 0)]; }
          } else {
            let v = FL[f] + (NZ[i] - 0.5) * 0.16 + ring * aO * 0.45;
            let m = M_NERO, R = R_CART;
            if (f >= F0) {
              if (NZ[i] > fogliIn * 1.4) { CI[i] = 255; continue; }
              m = M_AVORIO; R = f === F0 ? R_FTOP : R_FLATO; v = 0.25 + 0.75 * v;
            } else if (SD[i] === 0 && (S.A[f] > 120 || (chiusa && f !== COPERCHIO))) {
              m = M_NERO;                                                   // doppiatura: si vede solo il dorso della piega
            } else if (SD[i] === 0) {
              m = M_INT;
              for (let q = 0; q < 2; q++) { const G2 = MAG[q]; if (G2.pan === f) { const du = U[i] - G2.x, dv = V[i] - G2.y; if (du * du + dv * dv < R_MAG * R_MAG) { m = M_CAL; R = R_CALAM; v += 0.15; } } }
            } else {
              const fx = f === FONDO || f === FRONTE ? -U[i] : U[i];
              if ((f === CIELO || f === COPERCHIO || f === FONDO || f === FRONTE) && fx >= FASCIA[0] && fx <= FASCIA[1]) m = M_ROSSO;
              else if (FSP[f] > 0.3 && NZ[i] > 0.86) m = M_LUCE;
              if (f === COPERCHIO) {
                v += lampo * 0.35;
                const du = FDU[f] * hc, dv = FDV[f] * hc;
                const su = bianco(U[i] - du, V[i] - dv), giu = bianco(U[i] + du, V[i] + dv);
                if (su || giu) { m = M_BIANCO; g = su && giu ? G['█'] : su ? G['▀'] : G['▄']; v = 0.35 + v; }
              }
            }
            const fresca = riempi < 1 && riempi - SOG[i] < 0.05;
            if (fresca) { col = M_SIGLE.b + 1; g = G['#']; }
            else {
              const vv = lim(v);
              col = m.b + Math.min(m.n - 1, (vv * m.n) | 0);
              if (!g) g = R[Math.min(R.length - 1, (lim(v * 1.35) * R.length) | 0)];
            }
          }
          CI[i] = col; CG[i] = g;
          if (col !== 255) { const k = r * NCOL + col; if (PRIMO[k] < 0) PRIMO[k] = c; ULT[k] = c; }
        }
      }
    }
    function scriviCelle() {
      ctx.setTransform(dpr * kf, 0, 0, dpr * kf, dpr * gx, dpr * gy);
      const chU = ch / kf;
      for (let col = 0; col < NCOL; col++) {
        let messo = false;
        for (let r = 0; r < nr; r++) {
          const k = r * NCOL + col, a = PRIMO[k]; if (a < 0) continue;
          if (!messo) { ctx.fillStyle = COL[col]; messo = true; }
          const e = ULT[k], o = r * nc; let s = '';
          for (let c = a; c <= e; c++) s += CI[o + c] === col ? GL[CG[o + c]] : ' ';
          ctx.fillText(s, a * cw12, (r + 0.5) * chU);
        }
      }
    }

    /* ── linee: spigoli in vista sopra i caratteri ── */
    const TOL = 0.15;
    function inVista(x, y, z, pan, socio, test) {
      if (!test) return true;
      const c = Math.floor((x - gx) / cw), r = Math.floor((y - gy) / ch);
      if (c < 0 || r < 0 || c >= nc || r >= nr) return true;
      const i = r * nc + c, f = FID[i];
      if (f < 0 || f === pan || f === socio || (pan >= F0 && f >= F0)) return true;
      return z >= ZB[i] - TOL;
    }
    function segmento(ia, ib, fr, pan, socio, test, buf, k) {
      const ax = S.VX[ia], ay = S.VY[ia], az = S.VZ[ia];
      const bx = ax + (S.VX[ib] - ax) * fr, by = ay + (S.VY[ib] - ay) * fr, bz = az + (S.VZ[ib] - az) * fr;
      const n = Math.max(1, Math.min(48, Math.ceil(Math.hypot(bx - ax, by - ay) / 5)));
      let aperto = -1, nb = NB[k];
      for (let j = 0; j <= n; j++) {
        const t = j === n ? 1 : (j + 0.5) / n;
        const ok = j < n && inVista(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t, pan, socio, test);
        if (ok && aperto < 0) aperto = j;
        if ((!ok || j === n) && aperto >= 0) {
          if (nb < 1200) { const t0 = aperto / n, t1 = j / n; buf[4 * nb] = ax + (bx - ax) * t0; buf[4 * nb + 1] = ay + (by - ay) * t0; buf[4 * nb + 2] = ax + (bx - ax) * t1; buf[4 * nb + 3] = ay + (by - ay) * t1; nb++; }
          aperto = -1;
        }
      }
      NB[k] = nb;
    }
    function traccia(k, colore, alfa, larg, tratteggio) {
      if (!NB[k] || alfa <= 0.003) return;
      const b = BUF[k]; ctx.beginPath();
      for (let j = 0; j < NB[k]; j++) { ctx.moveTo(b[4 * j], b[4 * j + 1]); ctx.lineTo(b[4 * j + 2], b[4 * j + 3]); }
      ctx.setLineDash(tratteggio ? DASH : PIENA); ctx.globalAlpha = alfa; ctx.strokeStyle = colore; ctx.lineWidth = larg; ctx.stroke();
    }
    let testaX = -1, testaY = -1;
    function linee(p, test) {
      const pt = tratto(p, P_TAGLIO) * L_TAGLIO, pk = tratto(p, P_CORDO) * L_CORDO;
      NB.fill(0); testaX = -1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const e of SP) {
        const lun = e.tipo === 0 ? pt : pk, fr = lim((lun - e.da) / e.len); if (fr <= 0) continue;
        const ia = e.pan * 8 + e.a, ib = e.pan * 8 + e.b;
        const piegato = e.tipo === 1 && Math.abs(S.A[e.pan]) > 6;
        segmento(ia, ib, fr, e.pan, e.socio, test, BUF[e.tipo === 0 ? 0 : piegato ? 2 : 1], e.tipo === 0 ? 0 : piegato ? 2 : 1);
        if (fr < 1) { testaX = S.VX[ia] + (S.VX[ib] - S.VX[ia]) * fr; testaY = S.VY[ia] + (S.VY[ib] - S.VY[ia]) * fr; }
      }
      if (S.fogli > 0) for (const s of SPB) segmento(BB + s[0], BB + s[1], 1, F0, -1, test, BUF[3], 3);
      const via = tratto(p, [0.2, 0.32]);
      ctx.lineCap = 'round';
      traccia(0, '#d4d7db', 0.92 - 0.42 * via, 1, false);
      traccia(1, '#b8bcc0', 0.7 - 0.25 * via, 1, true);
      traccia(2, '#8e9196', 0.55, 1, false);
      traccia(3, '#efe9dc', 0.3 * S.fogli, 1, false);
      ctx.setLineDash(PIENA);
      // le cordonature brillano mentre lavorano
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 1; i < NP; i++) {
        const a = S.att[i]; if (a < 0.02) continue;
        NB[1] = 0; segmento(i * 8, i * 8 + 1, 1, i, PAN[i].padre, test, BUF[1], 1);
        traccia(1, '#e3000f', 0.45 * a, 4, false);
        traccia(1, '#ffd9db', 0.85 * a, 1.2, false);
      }
      ctx.globalCompositeOperation = 'source-over';
      // testa del plotter
      if (testaX >= 0) {
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(stella, testaX - 14, testaY - 14, 28, 28);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#ffffff'; ctx.fillRect(testaX - 1.5, testaY - 1.5, 3, 3);
      }
      ctx.globalAlpha = 1;
    }

    /* ── quote, sigle, calamite (tavola tecnica) ── */
    const P2 = new Float64Array(4);
    function punto(x, y, o) { proietta(S, x, y, 0); P2[o] = PR[0]; P2[o + 1] = PR[1]; }
    function tavola(p) {
      const a = tratto(p, P_SIGLE) * (1 - tratto(p, P_SIGLE_VIA));
      const am = tratto(p, P_CALAM) * (1 - tratto(p, P_SIGLE_VIA));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (am > 0.003) {
        for (const G2 of MAG) {
          mondo(S, G2.pan, G2.x, G2.y, W3); proietta(S, W3[0], W3[1], W3[2]);
          const x = PR[0], y = PR[1], r = R_MAG * S.s * (0.6 + 0.4 * dolce(am));
          ctx.globalAlpha = 0.3 * am; ctx.fillStyle = '#9a9aa2'; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
          ctx.globalAlpha = 0.95 * am; ctx.strokeStyle = '#9a9aa2'; ctx.lineWidth = 1; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x - r * 1.6, y); ctx.lineTo(x + r * 1.6, y); ctx.moveTo(x, y - r * 1.6); ctx.lineTo(x, y + r * 1.6);
          ctx.globalAlpha = 0.5 * am; ctx.stroke();
        }
      }
      if (a <= 0.003) { ctx.globalAlpha = 1; return; }
      ctx.strokeStyle = '#b8bcc0'; ctx.lineWidth = 1; ctx.globalAlpha = 0.55 * a; ctx.beginPath();
      for (const q of QUOTE) {
        punto(q.a[0], q.a[1], 0); punto(q.b[0], q.b[1], 2);
        ctx.moveTo(P2[0], P2[1]); ctx.lineTo(P2[2], P2[3]);
        for (let o = 0; o < 4; o += 2) { ctx.moveTo(P2[o] - 3, P2[o + 1] + 3); ctx.lineTo(P2[o] + 3, P2[o + 1] - 3); }
      }
      for (const s of SIGLE) if (s.da) { punto(s.da[0], s.da[1], 0); punto(s.x - (s.al === 'right' ? -1 : 1), s.y, 2); ctx.moveTo(P2[0], P2[1]); ctx.lineTo(P2[2], P2[3]); }
      ctx.stroke();
      const k2 = lp / 12;
      ctx.setTransform(dpr * k2, 0, 0, dpr * k2, 0, 0); ctx.fillStyle = '#b8bcc0';
      const scrivi = (t, x, y, al, n) => {
        const vis = Math.min(t.length, Math.floor(n * (t.length + 1)));
        if (vis <= 0) return;
        const s = vis < t.length ? t.slice(0, vis) + GL[1 + ((vis * 7 + t.length) % 10)] : t;
        const w = s.length * cw12;
        ctx.fillText(s, (al === 'left' ? x : al === 'right' ? x - w * k2 : x - w * k2 / 2) / k2, y / k2);
      };
      ctx.globalAlpha = 0.95 * a;
      const n = tratto(p, P_SIGLE), via = 1 - tratto(p, P_SIGLE_VIA);
      QUOTE.forEach((q, j) => {
        punto((q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2, 0);
        scrivi(q.t, P2[0] + (q.v ? 5 : 0), P2[1] - (q.v ? 0 : 8), q.v ? 'left' : 'center', lim(n * 1.6 - j * 0.05) * via);
      });
      SIGLE.forEach((s, j) => { punto(s.x, s.y, 0); scrivi(s.t, P2[0] + (s.al === 'left' ? 3 : s.al === 'right' ? -3 : 0), P2[1], s.al || 'center', lim(n * 1.5 - j * 0.035) * via); });
      ctx.globalAlpha = 1;
    }

    /* ── lampo nella fessura ── */
    function lampo(p) {
      const L = tratto(p, [P_SCATTO - 0.002, P_SCATTO + 0.001]) * (1 - tratto(p, [P_SCATTO + 0.008, P_SCATTO + 0.03]));
      const corsa = tratto(p, [P_SCATTO, P_SCATTO + 0.02]);
      if (L <= 0.003 && (corsa <= 0 || corsa >= 1)) return;
      const ia = LABBRO * 8, ib = LABBRO * 8 + 1;            // cerniera del labbro = bordo libero del coperchio
      const ax = S.VX[ia], ay = S.VY[ia], bx = S.VX[ib], by = S.VY[ib];
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.18 * L; ctx.lineWidth = 9; ctx.stroke();
      ctx.globalAlpha = 0.5 * L; ctx.lineWidth = 3; ctx.stroke();
      ctx.globalAlpha = L; ctx.lineWidth = 1.2; ctx.stroke();
      if (corsa > 0 && corsa < 1) {
        const inv = Math.sin(Math.PI * corsa), x = ax + (bx - ax) * corsa, y = ay + (by - ay) * corsa, t0 = Math.max(0, corsa - 0.3);
        ctx.beginPath(); ctx.moveTo(ax + (bx - ax) * t0, ay + (by - ay) * t0); ctx.lineTo(x, y);
        ctx.globalAlpha = 0.8 * inv; ctx.lineWidth = 2; ctx.stroke();
        const sz = 90 * (0.6 + 0.4 * inv) * Math.min(1.4, S.s / 5);
        ctx.globalAlpha = inv; ctx.drawImage(stella, x - sz / 2, y - sz / 2, sz, sz);
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }

    function disegna(p) {
      p = lim(+p || 0);
      if (!pronto) { ultimoP = p; return; }
      if (p === ultimoP && !sporco) return;
      ultimoP = p; sporco = false;
      const t0 = performance.now();
      posa(S, p, W, H, sF, sC, sM, fx, fy); vertici(S);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      const celle = p >= P_RIEMPI[0];
      if (celle) {
        rasterizza();
        mondo(S, MAG[0].pan, MAG[0].x, MAG[0].y, W3); proietta(S, W3[0], W3[1], W3[2]);
        ombreggia(p, PR[0], PR[1]);
        scriviCelle();
      }
      linee(p, celle);
      tavola(p);
      lampo(p);
      api.ms = performance.now() - t0;
    }
    function distruggi() {
      pronto = false; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      ZB = FID = SD = U = V = CI = CG = NZ = SOG = PRIMO = ULT = null; stella = null;
    }

    ridimensiona();
    return api;
  }

  RocciaPiega.FINE = FINE; RocciaPiega.P_SCATTO = P_SCATTO;
  RocciaPiega._interno = { nuovaScena, posa, vertici, proietta, mondo, PAN, PIEGHE, FB, FINE, TAU_F, PSI_F, P_SCATTO, angoloCoperchio, SP, PR, L_TAGLIO, L_CORDO, BB };
  if (radice) radice.RocciaPiega = RocciaPiega;
  if (typeof module !== 'undefined' && module.exports) module.exports = RocciaPiega;
})(typeof window !== 'undefined' ? window : null);
