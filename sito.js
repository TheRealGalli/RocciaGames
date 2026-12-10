// Roccia Games — piccoli comportamenti del sito

// (Carlo 26/11) La demo è su itch.io: i due bottoni «Gioca la demo» portano alla sua pagina, in una scheda nuova.
const DEMO_URL = 'https://therealgallo.itch.io/superpersona';

document.querySelectorAll('[data-demo]').forEach((a) => {
  a.href = DEMO_URL; a.target = '_blank'; a.rel = 'noopener';
});

const fermo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Telefono: mentre il dito scorre la pagina le scene animate disegnano a metà dei fotogrammi, così lo scorrimento resta fluido
// e il movimento non si ferma; tornano a pieno ritmo appena ci si ferma. Le scene chiedono `RocciaScorre()` a ogni fotogramma.
{
  const tocco = window.matchMedia('(pointer: coarse)').matches;
  let ultimo = -1e9;
  if (tocco) window.addEventListener('scroll', () => { ultimo = performance.now(); }, { passive: true });
  window.RocciaScorre = () => tocco && performance.now() - ultimo < 140;
  window.RocciaTocco = tocco;
}

// (Carlo 18/11) «Guarda il gameplay»: apre il video demo in uno schermo sopra il sito e lo avvia; X, Esc o un tocco fuori lo chiudono.
{
  const schermo = document.getElementById('video-demo'), v = schermo && schermo.querySelector('video');
  if (schermo && v && typeof schermo.showModal === 'function') {
    const apri = () => { if (!schermo.open) schermo.showModal(); };
    document.querySelectorAll('[data-guarda]').forEach((a) => {
      a.addEventListener('click', (e) => { e.preventDefault(); apri(); v.play().catch(() => {}); });
    });
    schermo.querySelectorAll('[data-chiudi-video]').forEach((b) => b.addEventListener('click', () => { v.pause(); schermo.close(); }));
    schermo.addEventListener('click', (e) => { if (e.target === schermo) schermo.close(); });   // tocco sul fondo, fuori dal video
    schermo.addEventListener('close', () => {
      v.pause();
      zitto();
      // arrivati da video/ (#video): chiuso lo schermo, l'indirizzo torna quello della home
      if (location.hash === '#video') history.replaceState(null, '', location.pathname + location.search);
    });

    // Link condiviso (video/ → ../#video): schermo aperto sul poster, niente avvio con l'audio
    const daLink = () => { if (location.hash === '#video') apri(); };
    daLink();
    window.addEventListener('hashchange', daLink);

    // Condividi: navigator.share subito nel tocco; ripiego: copia del link e avviso; senza appunti, il link selezionabile
    const DATI = { title: 'SUPERPERSONA — video di gameplay', url: 'https://rocciagames.com/video/' };
    const tasto = schermo.querySelector('[data-condividi-video]');
    const testo = schermo.querySelector('[data-avviso-testo]'), campo = schermo.querySelector('[data-avviso-link]');
    let tempo = 0, occupato = false;
    function zitto() { clearTimeout(tempo); if (testo) testo.textContent = ''; if (campo) campo.hidden = true; }
    function avvisa(msg) { zitto(); testo.textContent = msg; tempo = setTimeout(zitto, 2500); }
    async function copia() {
      try {
        if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error('niente appunti');
        await navigator.clipboard.writeText(DATI.url);
        avvisa('Link copiato');
      } catch (_) {
        zitto();
        testo.textContent = 'Copia il link:';
        campo.hidden = false;
        campo.focus();
        campo.select();
      }
    }
    if (tasto && testo && campo) {
      tasto.addEventListener('click', async () => {
        if (occupato) return;
        occupato = true;
        try {
          if (typeof navigator.share === 'function') await navigator.share(DATI);
          else await copia();
        } catch (err) {
          if (!err || err.name !== 'AbortError') await copia();   // annullato dal visitatore: niente
        } finally { occupato = false; }
      });
    }
  }
}

// Con movimento ridotto restano i poster: niente video in riproduzione.
if (!fermo) {
  const avvia = (v) => { v.play().catch(() => {}); };

  // Clip: partono quando entrano nello schermo, si fermano quando escono.
  const clip = document.querySelectorAll('video[data-vista]');
  if ('IntersectionObserver' in window) {
    const inVista = new Set();
    const osservatore = new IntersectionObserver((voci) => {
      voci.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) { inVista.add(target); if (!document.hidden) avvia(target); }
        else { inVista.delete(target); target.pause(); }
      });
    }, { threshold: 0.35 });
    // scheda nascosta (o pagina lasciata): clip ferme; al ritorno ripartono solo quelle a schermo
    document.addEventListener('visibilitychange', () => {
      inVista.forEach((v) => { if (document.hidden) v.pause(); else avvia(v); });
    });
    clip.forEach((v) => osservatore.observe(v));
    // le clip cominciano a scaricarsi prima di arrivare a schermo, così quando compaiono partono subito
    const vicine = new IntersectionObserver((voci) => {
      voci.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        vicine.unobserve(target);
        target.preload = 'auto';
        if (target.readyState === 0) target.load();
      });
    }, { rootMargin: '900px 0px' });
    clip.forEach((v) => vicine.observe(v));
  } else {
    clip.forEach(avvia);
  }
}
