/* Diálogos que no congelan la página.
   confirm() y prompt() del navegador frenan todo el JavaScript mientras están
   abiertos: se corta la sincronización con los celulares y la TV deja de
   actualizarse. Estos los reemplazan con un cartel propio que devuelve una
   promesa, así el resto del sistema sigue andando.

   Uso:
     if (!await confirmar('¿Seguro?')) return;
     const txt = await pedirTexto('Nombre del equipo', 'Equipo 1');
*/
(function () {
  if (window.__dialogoListo) return;
  window.__dialogoListo = true;

  var CSS = [
    '.dlg-bg{position:fixed;inset:0;z-index:2147482000;background:rgba(0,0,0,.72);',
    'display:flex;align-items:center;justify-content:center;padding:20px;',
    'backdrop-filter:blur(3px);opacity:0;transition:opacity .15s}',
    '.dlg-bg.on{opacity:1}',
    '.dlg-box{background:#1b1b24;color:#fff;border:1px solid rgba(255,255,255,.18);',
    'border-radius:16px;box-shadow:0 18px 60px rgba(0,0,0,.6);max-width:520px;width:100%;',
    'padding:22px 22px 18px;font:15px/1.55 system-ui,-apple-system,sans-serif;',
    'transform:translateY(8px) scale(.98);transition:transform .15s}',
    '.dlg-bg.on .dlg-box{transform:none}',
    '.dlg-msg{white-space:pre-wrap;margin:0 0 16px;font-size:16px}',
    '.dlg-input{width:100%;box-sizing:border-box;background:#11111a;color:#fff;',
    'border:1px solid rgba(255,255,255,.25);border-radius:10px;padding:11px 13px;',
    'font:16px system-ui,sans-serif;margin:0 0 16px}',
    '.dlg-input:focus{outline:2px solid #6b7bff;border-color:transparent}',
    '.dlg-btns{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}',
    '.dlg-btn{appearance:none;border:1px solid rgba(255,255,255,.25);background:#2a2a36;',
    'color:#fff;border-radius:10px;padding:11px 20px;font:600 15px system-ui,sans-serif;',
    'cursor:pointer;min-width:104px}',
    '.dlg-btn:hover{background:#343443}',
    '.dlg-btn.ok{background:#4a5bd4;border-color:transparent}',
    '.dlg-btn.ok:hover{background:#5666e0}',
    '.dlg-btn.peligro{background:#b3322f;border-color:transparent}',
    '.dlg-btn.peligro:hover{background:#c73c38}',
    '@media(max-width:480px){.dlg-btns{flex-direction:column-reverse}.dlg-btn{width:100%}}'
  ].join('');

  function estilos() {
    if (document.getElementById('dlg-css')) return;
    var st = document.createElement('style');
    st.id = 'dlg-css';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  /* Construye el cartel. `pedir` indica si lleva campo de texto. */
  function abrir(mensaje, opciones, pedir, valorInicial) {
    opciones = opciones || {};
    estilos();
    return new Promise(function (resolver) {
      var bg = document.createElement('div');
      bg.className = 'dlg-bg';
      bg.setAttribute('role', 'dialog');
      bg.setAttribute('aria-modal', 'true');

      var box = document.createElement('div');
      box.className = 'dlg-box';

      var msg = document.createElement('p');
      msg.className = 'dlg-msg';
      msg.textContent = String(mensaje == null ? '' : mensaje);
      box.appendChild(msg);

      var campo = null;
      if (pedir) {
        campo = document.createElement('input');
        campo.className = 'dlg-input';
        campo.type = 'text';
        campo.value = valorInicial == null ? '' : String(valorInicial);
        box.appendChild(campo);
      }

      var btns = document.createElement('div');
      btns.className = 'dlg-btns';
      var bCancel = document.createElement('button');
      bCancel.className = 'dlg-btn';
      bCancel.type = 'button';
      bCancel.textContent = opciones.cancelar || 'Cancelar';
      var bOk = document.createElement('button');
      bOk.className = 'dlg-btn ' + (opciones.peligro ? 'peligro' : 'ok');
      bOk.type = 'button';
      bOk.textContent = opciones.ok || (pedir ? 'Guardar' : 'Sí');
      btns.appendChild(bCancel);
      btns.appendChild(bOk);
      box.appendChild(btns);
      bg.appendChild(box);
      (document.body || document.documentElement).appendChild(bg);
      requestAnimationFrame(function () { bg.classList.add('on'); });

      var cerrado = false;
      function cerrar(valor) {
        if (cerrado) return;
        cerrado = true;
        document.removeEventListener('keydown', tecla, true);
        bg.classList.remove('on');
        setTimeout(function () { if (bg.parentNode) bg.remove(); }, 160);
        resolver(valor);
      }
      function tecla(ev) {
        if (ev.key === 'Escape') { ev.preventDefault(); cerrar(pedir ? null : false); }
        else if (ev.key === 'Enter' && (!pedir || document.activeElement === campo)) {
          ev.preventDefault(); aceptar();
        }
      }
      function aceptar() { cerrar(pedir ? (campo ? campo.value : '') : true); }

      bOk.addEventListener('click', aceptar);
      bCancel.addEventListener('click', function () { cerrar(pedir ? null : false); });
      bg.addEventListener('click', function (ev) { if (ev.target === bg) cerrar(pedir ? null : false); });
      document.addEventListener('keydown', tecla, true);

      setTimeout(function () { (campo || bOk).focus(); }, 30);
    });
  }

  /* Devuelve true/false. Reemplaza a confirm(). */
  window.confirmar = function (mensaje, opciones) {
    return abrir(mensaje, opciones, false, null);
  };

  /* Devuelve el texto escrito, o null si cancelan. Reemplaza a prompt(). */
  window.pedirTexto = function (mensaje, valorInicial, opciones) {
    return abrir(mensaje, opciones, true, valorInicial);
  };
})();
