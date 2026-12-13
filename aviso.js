/* Reemplaza alert() por un aviso que desaparece solo (no congela TV ni celulares). */
(function () {
  if (window.__avisoListo) return; window.__avisoListo = true;
  var cola = [], box = null;
  function caja() {
    if (box && box.parentNode) return box;
    box = document.createElement('div');
    box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite');
    box.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483000;display:flex;flex-direction:column;gap:8px;align-items:center;max-width:92vw;pointer-events:none';
    (document.body || document.documentElement).appendChild(box);
    return box;
  }
  window.alert = function (msg) {
    try {
      var texto = String(msg == null ? '' : msg);
      var t = document.createElement('div');
      t.textContent = texto;
      t.style.cssText = 'background:#1b1b22;color:#fff;border:1px solid rgba(255,255,255,.25);border-radius:12px;padding:12px 18px;font:600 15px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.5);text-align:center;opacity:0;transition:opacity .2s;pointer-events:auto;cursor:pointer';
      t.onclick = function () { t.remove(); };
      caja().appendChild(t);
      requestAnimationFrame(function () { t.style.opacity = '1'; });
      var ms = Math.min(8000, 2800 + texto.length * 45);
      setTimeout(function () { t.style.opacity = '0'; setTimeout(function () { t.remove(); }, 250); }, ms);
    } catch (e) { console.warn(msg); }
  };
})();
