(function () {
  'use strict';
  var q = new URLSearchParams(location.search);
  if (!q.has('tv')) return;
  var css = document.createElement('style');
  css.textContent = '#tv-volver{position:fixed;top:.8rem;right:.8rem;z-index:99990;display:inline-flex;gap:.4rem;align-items:center;padding:.5rem .95rem;border-radius:99px;border:1px solid rgba(255,255,255,.22);background:rgba(10,10,14,.72);color:#f0efe8;font:800 .85rem/1 system-ui,sans-serif;text-decoration:none;opacity:.25;transition:opacity .2s,transform .2s;backdrop-filter:blur(6px)}#tv-volver:hover,#tv-volver:focus-visible,body:hover #tv-volver.show{opacity:1;transform:scale(1.04)}';
  document.head.appendChild(css);
  function add() {
    if (document.getElementById('tv-volver')) return;
    var a = document.createElement('a'); a.id = 'tv-volver'; a.href = 'tv.html?juego=general'; a.innerHTML = '📊 Volver al marcador';
    a.title = 'Volver a la pantalla del marcador de la Velada';
    document.body.appendChild(a);
    document.addEventListener('mousemove', function () { a.classList.add('show'); clearTimeout(a._t); a._t = setTimeout(function () { a.classList.remove('show'); }, 3000); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
