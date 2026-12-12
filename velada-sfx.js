/* ===== Velada · sonidos compartidos =====
 * Un solo "idioma sonoro" para todos los juegos:
 *   ok       acierto / punto            (dos notas ascendentes, brillante)
 *   ding     arranque / "listo"         (quinta ascendente, más larga)
 *   pass     paso / descarte            (nota grave corta)
 *   fail     error / strike             (buzzer grave descendente)
 *   tick     tic de cuenta regresiva    (clic corto; admite progress 0..1)
 *   count    3-2-1 (n = 3,2,1 ; 0 = ¡ya!)
 *   alarm    fin de tiempo              (seis pitidos alternados)
 *   buzz     alguien tocó el buzzer     (dos notas triangulares)
 *   reveal   revelación                 (redoble + ding)
 *   win      victoria / podio           (fanfarria corta)
 *   level    cambio de puntero / logro  (arpegio)
 * Silencio global: localStorage 'velada_sfx_muted' = '1'  (VeladaSFX.mute(true)).
 * Todo con try/catch: si el audio no está disponible, no pasa nada.
 */
(function (root) {
  'use strict';
  var ctx = null, muted = false, vol = 1;
  try { muted = localStorage.getItem('velada_sfx_muted') === '1'; } catch (e) {}

  function ac() {
    try {
      if (!ctx) {
        var AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (e) { return null; }
  }
  // Desbloqueo en el primer toque (iOS lo exige)
  function unlock() { ac(); }
  try {
    document.addEventListener('touchstart', unlock, { once: true, passive: true });
    document.addEventListener('pointerdown', unlock, { once: true, passive: true });
    document.addEventListener('keydown', unlock, { once: true });
  } catch (e) {}

  // Una nota: frecuencia, inicio (s desde ahora), duración, volumen, tipo, frecuencia final opcional
  function tone(f, t0, d, v, type, f2) {
    var c = ac(); if (!c || muted) return;
    try {
      var o = c.createOscillator(), g = c.createGain(), s = c.currentTime + (t0 || 0);
      o.type = type || 'triangle';
      o.frequency.setValueAtTime(f, s);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + d);
      o.connect(g); g.connect(c.destination);
      var pk = Math.max(0.0002, (v == null ? 0.3 : v) * vol);
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(pk, s + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, s + d);
      o.start(s); o.stop(s + d + 0.03);
    } catch (e) {}
  }

  var S = {
    ok:     function () { tone(880, 0, 0.16, 0.30); tone(1175, 0.07, 0.20, 0.30); },
    ding:   function () { tone(988, 0, 0.50, 0.40); tone(1319, 0.09, 0.50, 0.40); },
    pass:   function () { tone(330, 0, 0.12, 0.22, 'sine'); },
    fail:   function () { tone(220, 0, 0.36, 0.30, 'sawtooth', 90); tone(200, 0.30, 0.36, 0.30, 'sawtooth', 80); },
    tick:   function (p) {
      p = +p || 0;
      tone(1500 - p * 600, 0, 0.05 + p * 0.03, 0.12, 'square');
    },
    count:  function (n) {
      if (n > 0) tone(n === 1 ? 1050 : 880, 0, 0.14, 0.34, 'square');
      else { tone(1320, 0, 0.30, 0.38, 'square'); tone(1760, 0.10, 0.42, 0.34, 'triangle'); }
    },
    alarm:  function () { for (var i = 0; i < 6; i++) tone(i % 2 ? 784 : 988, i * 0.24, 0.20, 0.38, 'square'); },
    buzz:   function () { tone(880, 0, 0.40, 0.45); tone(1319, 0.08, 0.40, 0.45); },
    reveal: function () {
      for (var i = 0; i < 3; i++) tone(110, i * 0.07, 0.18, 0.40, 'sine', 55);
      tone(988, 0.30, 0.50, 0.38); tone(1319, 0.39, 0.55, 0.38);
    },
    win:    function () {
      [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.11, 0.36, 0.34); });
      tone(1047, 0.50, 0.70, 0.30, 'sine'); tone(1319, 0.50, 0.70, 0.22, 'sine');
    },
    level:  function () { [659, 784, 988].forEach(function (f, i) { tone(f, i * 0.09, 0.24, 0.30); }); }
  };

  root.VeladaSFX = {
    tone: tone,
    ac: ac,
    isMuted: function () { return muted; },
    mute: function (m) {
      muted = !!m;
      try { localStorage.setItem('velada_sfx_muted', muted ? '1' : '0'); } catch (e) {}
    },
    volume: function (v) { if (typeof v === 'number') vol = Math.max(0, Math.min(1.5, v)); return vol; },
    play: function (name, a) { try { if (S[name]) S[name](a); } catch (e) {} }
  };
  Object.keys(S).forEach(function (k) {
    root.VeladaSFX[k] = function (a) { try { S[k](a); } catch (e) {} };
  });
})(typeof window !== 'undefined' ? window : this);
