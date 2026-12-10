// Roccia Games — avanzamento allo scorrimento (da RocciaTech/src/roccia.ts, useAvanza).
// RocciaAvanza(el, 'scena' | 'passa', fn?) scrive la variabile CSS --t (0..1) su el e chiama fn(t, el)
// al più una volta per fotogramma, solo con el vicino allo schermo (più una chiamata finale, con t = 0 o 1, quando
// un salto lo porta lontano: niente stati lasciati a metà). Restituisce la funzione che lo stacca.
//   'scena': el più alto dello schermo con un figlio position: sticky; 0 = cima di el alla cima dello schermo, 1 = fondo al fondo.
//   'passa': sezione normale; 0 = la cima entra dal basso, 1 = il fondo esce dall'alto.
// Un solo ascoltatore di scroll e un solo requestAnimationFrame per tutte le sezioni: non aggiungerne altri.
// Movimento ridotto: --t fisso a 1 (stato finale) e fn(1) una volta.
// Aiuti esposti: RocciaAvanza.tratto, .dolce, .lim, .alto() (altezza stabile dello schermo, 100svh in px).
(() => {
  'use strict';
  const FERMO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TOCCO = matchMedia('(pointer: coarse)').matches;
  const lim = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
  const lista = new Set();
  let id = 0, altoS = 0, largoS = 0;

  // Altezza stabile: sonda alta 100svh (non segue la barra di Safari), riletta solo se cambia la larghezza
  const sonda = document.createElement('div');
  sonda.setAttribute('aria-hidden', 'true');
  sonda.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
  function alto() {
    if (!altoS || innerWidth !== largoS) {
      if (!sonda.isConnected) document.body.appendChild(sonda);
      largoS = innerWidth;
      altoS = sonda.offsetHeight || innerHeight;
    }
    return altoS;
  }

  function giro() {
    id = 0;
    const H = alto();
    // prima tutte le letture, poi le scritture: la pagina si misura una volta sola per fotogramma
    for (const s of lista) s.R = s.el.getBoundingClientRect();
    for (const s of lista) {
      const R = s.R || s.el.getBoundingClientRect();
      s.R = null;
      const lontano = R.bottom < -H * 0.5 || R.top > H * 1.5;
      // lontano: t vale già 0 o 1; si scrive solo se l'ultimo valore era rimasto a metà (scorrimento veloce, ancora)
      if (lontano && (s.t === 0 || s.t === 1 || !s.visto)) continue;
      const t = s.tipo === 'scena' ? lim(-R.top / Math.max(R.height - H, 1)) : lim((H - R.top) / (R.height + H));
      if (Math.abs(t - s.t) < 0.0004 && !(t !== s.t && (t === 0 || t === 1))) continue;
      s.t = t; s.visto = true;
      s.el.style.setProperty('--t', t.toFixed(4));
      // chi si rompe non ferma gli altri
      if (s.fn) try { s.fn(t, s.el); } catch (e) { if (!s.rotto) { s.rotto = true; console.error(e); } }
    }
  }
  const chiedi = () => { if (!id) id = requestAnimationFrame(giro); };

  if (!FERMO) {
    addEventListener('scroll', chiedi, { passive: true });
    // sul computer la finestra cambia anche solo in altezza: lì si rilegge sempre
    addEventListener('resize', () => { if (!TOCCO || innerWidth !== largoS) altoS = 0; chiedi(); });
    addEventListener('load', chiedi);
  }

  function RocciaAvanza(el, tipo = 'passa', fn) {
    if (!el) return () => {};
    if (FERMO) { el.style.setProperty('--t', '1'); if (fn) fn(1, el); return () => {}; }
    const v = { el, tipo, fn, t: -1 };
    lista.add(v);
    chiedi();
    return () => { lista.delete(v); };
  }
  // tratto(t, a, b): 0 prima di a, 1 dopo b, lineare in mezzo (fasi di una scena); dolce: smoothstep
  RocciaAvanza.tratto = (t, a, b) => lim((t - a) / (b - a));
  RocciaAvanza.dolce = (x) => x * x * (3 - 2 * x);
  RocciaAvanza.lim = lim;
  RocciaAvanza.alto = alto;
  // ricalcolo forzato (dopo un cambio di misure fatto da chi usa le scene)
  RocciaAvanza.chiedi = () => { for (const s of lista) s.t = -1; chiedi(); };
  window.RocciaAvanza = RocciaAvanza;
})();
