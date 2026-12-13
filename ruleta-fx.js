(function(root){
  'use strict';
  const PAL = ['#d7263d','#2e86de','#1fa35c','#f0a30a','#8e44ad','#13a89e','#e8590c','#d63384'];
  const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const css = `
.tv-ruleta-wheel-area{transition:width .5s ease}
.tv-ruleta-box.compact .tv-ruleta-wheel-area{width:min(30vw,30vh)}

.rfx-lights{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
.rfx-lights circle{fill:#fff3b0;animation:rfxBulb .9s ease-in-out infinite alternate}
.rfx-lights circle:nth-child(2n){animation-delay:.45s;fill:#ffd36b}
.rfx-spinning .rfx-lights circle{animation-duration:.22s}
@keyframes rfxBulb{from{opacity:.35;filter:none}to{opacity:1;filter:drop-shadow(0 0 3px #ffe08a)}}
.rfx-spinning{animation:rfxGlow 1s ease-in-out infinite alternate}
@keyframes rfxGlow{from{filter:drop-shadow(0 0 6px rgba(255,200,80,.25))}to{filter:drop-shadow(0 0 22px rgba(255,200,80,.7))}}
.rfx-ptr-tick{animation:rfxPtr .09s ease-out}
@keyframes rfxPtr{0%{transform:translateX(-50%) rotate(0)}40%{transform:translateX(-50%) rotate(-14deg)}100%{transform:translateX(-50%) rotate(0)}}
.rfx-reel{margin:.5rem auto 0;width:clamp(76px,13vh,150px);aspect-ratio:1;display:flex;align-items:center;justify-content:center;font-size:clamp(2.4rem,8vh,5rem);border-radius:24px;background:radial-gradient(circle at 50% 30%,#2b2f45,#12141d);border:2px solid #e9c46a;box-shadow:0 0 0 4px rgba(233,196,106,.15),0 0 34px rgba(233,196,106,.35),inset 0 0 22px rgba(0,0,0,.7)}
.rfx-reel.land{animation:rfxPop .5s cubic-bezier(.2,1.6,.4,1)}
@keyframes rfxPop{0%{transform:scale(.7)}100%{transform:scale(1)}}
.rfx-shake{animation:rfxShake .7s cubic-bezier(.36,.07,.19,.97)}
@keyframes rfxShake{10%,90%{transform:translateX(-3px)}20%,80%{transform:translateX(6px)}30%,50%,70%{transform:translateX(-10px)}40%,60%{transform:translateX(10px)}}
.rfx-flash{position:fixed;inset:0;z-index:99999;pointer-events:none;animation:rfxFlash 1.1s ease-out forwards}
.rfx-flash.bad{background:radial-gradient(circle,transparent 30%,rgba(255,30,50,.55))}
.rfx-flash.good{background:radial-gradient(circle,rgba(120,255,160,.25),transparent 70%)}
@keyframes rfxFlash{0%{opacity:0}15%{opacity:1}100%{opacity:0}}
.rfx-piece{position:fixed;top:-14px;z-index:99998;pointer-events:none;animation:rfxFall linear forwards}
@keyframes rfxFall{to{transform:translateY(112vh) rotate(720deg)}}
.rfx-rare{display:inline-block;margin-bottom:.35rem;padding:.12rem .6rem;border-radius:99px;font-size:.7em;font-weight:900;letter-spacing:.16em;text-transform:uppercase;color:#2a1c00;background:linear-gradient(90deg,#ffe08a,#f5b301,#ffe08a);background-size:200% 100%;animation:rfxShine 1.6s linear infinite}
@keyframes rfxShine{to{background-position:-200% 0}}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function wheelInner(names){
    const n = names.length, cx = 100, cy = 100, r = 96, seg = 360 / n;
    const baseFont = n > 12 ? 9 : n > 9 ? 10.5 : n > 7 ? 11.5 : n > 5 ? 13 : 15, textR = 68;
    const pt = (rad, a) => { const t = a * Math.PI / 180; return { x: cx + rad * Math.sin(t), y: cy - rad * Math.cos(t) }; };
    const col = i => { let k = i % PAL.length; if(n > 1 && i === n - 1 && k === 0) k = 3; return k; };
    let defs = '<defs>', paths = '', texts = '', pegs = '';
    PAL.forEach((c, k) => { defs += '<radialGradient id="rfxg' + k + '" gradientUnits="userSpaceOnUse" cx="100" cy="100" r="96"><stop offset="0.12" stop-color="#000" stop-opacity=".55"/><stop offset="0.55" stop-color="' + c + '"/><stop offset="1" stop-color="' + c + '" stop-opacity=".82"/></radialGradient>'; });
    defs += '</defs>';
    for(let i = 0; i < n; i++){
      const a0 = i * seg, a1 = (i + 1) * seg, mid = a0 + seg / 2, p1 = pt(r, a0), p2 = pt(r, a1);
      paths += '<path d="M ' + cx + ' ' + cy + ' L ' + p1.x.toFixed(2) + ' ' + p1.y.toFixed(2) + ' A ' + r + ' ' + r + ' 0 ' + ((a1 - a0) > 180 ? 1 : 0) + ' 1 ' + p2.x.toFixed(2) + ' ' + p2.y.toFixed(2) + ' Z" fill="url(#rfxg' + col(i) + ')" stroke="#f6e3a8" stroke-width="0.9"/>';
      const pg = pt(92.5, a0); pegs += '<circle cx="' + pg.x.toFixed(2) + '" cy="' + pg.y.toFixed(2) + '" r="1.8" fill="#fff3c4" stroke="#8a6a1f" stroke-width=".4"/>';
      const tp = pt(25, mid), label = String(names[i]).trim().split(/\s+/)[0], len = [...label].length;
      const maxFs = Math.min(baseFont * 1.15, 2 * Math.PI * 60 / n * 0.5), fs = Math.max(5, Math.min(maxFs, 64 / Math.max(1, len * 0.6)));
      texts += '<text x="' + tp.x.toFixed(2) + '" y="' + tp.y.toFixed(2) + '" transform="rotate(' + (mid - 90).toFixed(2) + ' ' + tp.x.toFixed(2) + ' ' + tp.y.toFixed(2) + ')" text-anchor="start" dominant-baseline="central" style="font-size:' + fs.toFixed(2) + 'px;font-weight:900;fill:#fff;paint-order:stroke;stroke:rgba(0,0,0,.7);stroke-width:1.2px;stroke-linejoin:round;letter-spacing:.2px">' + esc(label) + '</text>';
    }
    return defs + paths + pegs + texts + '<circle cx="100" cy="100" r="96" fill="none" stroke="#f6e3a8" stroke-width="1.6"/>';
  }
  function lights(n){
    n = n || 24; let c = '';
    for(let i = 0; i < n; i++){ const a = i * 2 * Math.PI / n; c += '<circle cx="' + (100 + 98.6 * Math.sin(a)).toFixed(2) + '" cy="' + (100 - 98.6 * Math.cos(a)).toFixed(2) + '" r="2.1"/>'; }
    return '<svg class="rfx-lights" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">' + c + '</svg>';
  }
  function reel(el, emojis, finalEmoji, ms, done){
    if(!el){ done && done(); return; }
    const list = (emojis && emojis.length ? emojis : ['🎰']).slice();
    el.className = 'rfx-reel'; el.hidden = false;
    let t = 0, delay = 70, i = 0;
    const step = () => {
      if(t >= ms){ el.textContent = finalEmoji || '🎰'; el.classList.add('land'); done && done(); return; }
      el.textContent = list[i++ % list.length]; t += delay; delay *= 1.12; setTimeout(step, delay);
    };
    step();
  }
  function burst(kind, box){
    const f = document.createElement('div'); f.className = 'rfx-flash ' + (kind === 'bueno' ? 'good' : 'bad'); document.body.appendChild(f); setTimeout(() => f.remove(), 1200);
    if(kind === 'bueno'){
      const cols = ['#ffd23b','#2ee27a','#4dc3ff','#ff6fd8','#fff'];
      for(let i = 0; i < 90; i++){
        const p = document.createElement('i'); p.className = 'rfx-piece'; p.style.left = Math.random() * 100 + 'vw'; p.style.width = (6 + Math.random() * 6) + 'px'; p.style.height = (8 + Math.random() * 8) + 'px';
        p.style.background = cols[i % cols.length]; p.style.animationDuration = (1.8 + Math.random() * 2) + 's'; p.style.animationDelay = Math.random() * .5 + 's';
        document.body.appendChild(p); setTimeout(() => p.remove(), 4500);
      }
    } else if(box){
      box.classList.remove('rfx-shake'); void box.offsetWidth; box.classList.add('rfx-shake'); setTimeout(() => box.classList.remove('rfx-shake'), 800);
    }
  }
  function tickPointer(ptr){ if(!ptr) return; ptr.classList.remove('rfx-ptr-tick'); void ptr.offsetWidth; ptr.classList.add('rfx-ptr-tick'); }
  root.RuletaFX = { wheelInner, lights, reel, burst, tickPointer };
})(window);
