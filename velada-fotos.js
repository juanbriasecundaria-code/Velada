/* Fotos de perfil de la Velada: mismas que usan Palabras a tiempo y Quién lo dijo
   (Firestore cumple-598e7 › ndj/photos, JSON nombre→imagen). Independiente del SDK de cada juego.
   VeladaFotos.avatar(nombre, px)  → círculo con la foto (o la inicial)
   VeladaFotos.team(etiqueta, px)  → "Ana / Beto" => fotos superpuestas de cada integrante
   VeladaFotos.onChange(fn)        → se llama cuando llegan/cambian las fotos */
(function (root) {
  'use strict';
  const fotos = {}, subs = [];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const css = document.createElement('style');
  css.textContent = '.vf-av{display:inline-block;border-radius:50%;object-fit:cover;flex-shrink:0;vertical-align:middle;border:2px solid rgba(255,255,255,.35);background:#1e1e2a;box-sizing:border-box;color:#fff;font-weight:900;text-align:center;overflow:hidden}'
    + 'span.vf-av{display:inline-flex;align-items:center;justify-content:center}'
    + '.vf-team{display:inline-flex;align-items:center;vertical-align:middle}.vf-team .vf-av+.vf-av{margin-left:-.4em}'
    + '.vf-row{display:inline-flex;align-items:center;gap:.45em;vertical-align:middle;max-width:100%}';
  document.head.appendChild(css);
  const clave = n => { n = String(n || '').trim(); return fotos[n] ? n : Object.keys(fotos).find(k => k.toLowerCase() === n.toLowerCase()) || n; };
  function avatar(nombre, px) {
    px = px || 28; const n = String(nombre == null ? '?' : nombre).trim(), f = fotos[clave(n)];
    const st = 'width:' + px + 'px;height:' + px + 'px;font-size:' + Math.round(px * .45) + 'px';
    if (f) return '<img class="vf-av" src="' + esc(f) + '" alt="" loading="lazy" title="' + esc(n) + '" style="' + st + '">';
    return '<span class="vf-av" title="' + esc(n) + '" style="' + st + '">' + esc((n[0] || '?').toUpperCase()) + '</span>';
  }
  const miembros = e => String(e || '').split('/').map(x => x.trim()).filter(Boolean);
  function team(etiqueta, px) {
    const m = miembros(etiqueta).slice(0, 4);
    const hay = m.some(n => fotos[clave(n)]);
    return m.length && (hay || m.length > 1) ? '<span class="vf-team">' + m.map(n => avatar(n, px)).join('') + '</span>' : '';
  }
  /* fotos + nombre en una línea */
  const row = (etiqueta, px) => '<span class="vf-row">' + team(etiqueta, px) + '<span>' + esc(etiqueta) + '</span></span>';
  const onChange = fn => { subs.push(fn); };
  function set(o) { Object.keys(o || {}).forEach(k => { fotos[k] = o[k]; }); subs.forEach(f => { try { f(); } catch (e) {} }); }
  root.VeladaFotos = { avatar, team, row, miembros, onChange, set, fotos };
  (async function () {
    try {
      const V = 'https://www.gstatic.com/firebasejs/10.12.0/';
      const A = await import(V + 'firebase-app.js'), F = await import(V + 'firebase-firestore.js');
      const cfg = { apiKey: 'AIzaSyB-1B426OH2ZYKHT1n8VVzmv0h_10186Zo', authDomain: 'cumple-598e7.firebaseapp.com', projectId: 'cumple-598e7',
        storageBucket: 'cumple-598e7.firebasestorage.app', messagingSenderId: '92890914103', appId: '1:92890914103:web:ab78f983eee410e6eb8eb2' };
      let app; try { app = A.getApp('photos'); } catch (e) { app = A.initializeApp(cfg, 'photos'); }
      F.onSnapshot(F.doc(F.getFirestore(app), 'ndj', 'photos'), s => {
        if (!s.exists()) return;
        try { const o = JSON.parse(s.data().data); if (o && typeof o === 'object') set(o); } catch (e) {}
      }, () => {});
    } catch (e) { /* sin conexión: quedan las iniciales */ }
  })();
})(window);
