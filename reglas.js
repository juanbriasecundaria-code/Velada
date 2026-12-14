/* Reglas — catálogo de juegos y editor de reglas, extraído de velada.html el 13-dic.
   Script clásico que se carga ANTES del resto del panel, en el mismo punto en que
   estaba el código, para conservar el orden de ejecución y los globales compartidos. */
const RULES_DEFAULT = {
  general: {
    intro: 'La noche tiene rondas comunes en orden aleatorio y una final. Guess Movies/Songs, 100 Argentinos Dicen y ¿Quién lo dijo? se juegan con todos los equipos juntos y suman al ranking grupal. Impostor tiene su turno en el mismo fixture, se juega individualmente y solo suma a su ranking individual.',
    pointsIntro: 'Cada juego define su propio puntaje (con eventual bonus). Al final de la fase grupal se suman los puntos de todas las estaciones y los mejores equipos clasifican al cuadro de la fase final.',
    tiebreak: ['Resultado directo entre ellos.', 'Mayor cantidad de bonus obtenidos.', 'Mini-ronda relámpago definida por el organizador.'],
  },
  impostor: {
    pts_noDescubierto: 4,
    pts_descubierto: 2,
    desc: 'Todos reciben la misma palabra secreta en su carta, excepto el impostor, que no la sabe y tiene que camuflarse. Cada uno da una pista sobre la palabra sin decirla directamente y después se vota quién creen que es el impostor. Si la votación falla, se repite con la misma palabra hasta que lo descubran; recién ahí arranca una ronda nueva con palabra e impostor distintos. Se puede sumar jugadores entre rondas si llegan invitados.',
  },
  f1: [
  ],
  f2: [
    { name: 'Mario Party', icon: '🎲', desc: 'Minijuegos rápidos 2v2, máximo 4 jugadores (2 representantes por equipo). Se sortean los cruces y todas las partidas se juegan seguidas en una única ronda.', format: 'Primero en ganar 5 minijuegos', pts_win: 3, pts_bonus: 1, pts_draw: 1, pts_lose: 0, bonus_label: 'Ganar por 3+ de diferencia (Por ej.: 5-2)', allow_draw: true, rules: ['Gana el primer equipo en llegar a 5 victorias de minijuego','Si se acaba el tiempo (15 min) antes, gana quien lleve más victorias','En caso de empate al acabar el tiempo, se juega un minijuego desempate','Puntaje máximo: 4pts'] },
    { name: "Time's Up", icon: '🎭', desc: 'Pistas y adivinanzas contra reloj. Tarjetas con nombres muy famosos (personas, marcas, películas, personajes): uno da pistas sin decir el nombre y el otro adivina durante 1 minuto. Gana la ronda el equipo que más adivina.', format: 'Turnos de 1 min (hasta que terminen las demás mesas o se cansen)', pts_win: 3, pts_bonus: 1, pts_draw: 1, pts_lose: 0, bonus_label: 'Si duplican la cantidad de personajes/famosos adivinados del rival', allow_draw: true, rules: ['Si es una celebridad o famoso, NO se puede decir ni el nombre ni ninguna parte del mismo.','Turnos de 1 minuto por equipo, con el celular en la mano de quien da las pistas.','Se puede pasar todas las veces que quieran.','Cada ronda suma 1 punto al equipo que más adivina; si empatan, nadie suma.','Puntaje máximo: 4pts'] },
    { name: 'Beer Pong', icon: '🍺', desc: 'Formato clásico adaptado. Cada equipo tiene 6 vasos de su lado.', format: 'Hasta vaciar los vasos o por tiempo (depende de las demás mesas)', pts_win: 3, pts_bonus: 1, pts_draw: 1, pts_lose: 0, bonus_label: '3+ vasos en pie', allow_draw: true, rules: ['6 vasos por lado.','Cada jugador tira 1 vez por turno.','Si emboca, se retira el vaso.','Si un equipo emboca dos pelotas seguidas, puede cambiar la posición de un vaso propio o del rival.','Gana el equipo que elimine todos los vasos del rival.','Tiempo máximo: 7 minutos (o hasta que terminen las demás estaciones).','Puntaje máximo: 4pts','Puntaje mínimo (empate): 1pts'] },
    { name: 'Guess Movie/Song', icon: '🎬', desc: 'Juego de cultura pop con todos los equipos juntos. Se muestra una imagen o se reproduce un fragmento de audio. Cada participante usa su nombre y foto; el buzzer ordena las respuestas por equipo.', format: 'Hasta que terminen las demás mesas o por tiempo (mayormente 10 minutos / 15 minutos)', pts_win: 3, pts_bonus: 1, pts_draw: 1, pts_lose: 0, bonus_label: '5 o más adivinados de diferencia', allow_draw: true, rules: ['Ronda común en posición aleatoria del fixture: todos los equipos juntos.','El buzzer arma una cola: si el primero falla, responde el siguiente equipo.','Al finalizar: 1.º 3 pts, 2.º 1 pt y resto 0; con dos equipos: 3 y 0. Empates en aciertos comparten puesto.','Bonus de 1 pt al primero si supera por 5 o más aciertos a todos los demás.','1 punto por canción o película adivinada.','Tiempo máximo para adivinar: 15 segundos.','Puntaje máximo: 4pts'] },
    { name: 'El Erudito', icon: '🧠', desc: 'Versión rápida del Erudito, solo con preguntas de aproximación numérica.', format: 'Hasta 7 aciertos o por tiempo', pts_win: 3, pts_bonus: 1, pts_draw: 1, pts_lose: 0, bonus_label: '3+ respuestas de ventaja', allow_draw: true, rules: ['Se hacen preguntas de aproximación al mismo tiempo para ambos equipos.','1 minuto para pensar y anotar la respuesta.','Se respeta un ±5% de desvío.','Gana el equipo que acumule 7 respuestas correctas primero, o el que tenga más al terminar las demás estaciones.','1 minuto para pensar la respuesta','Puntaje máximo: 4pts','Puntaje mínimo (empate): 1pts'] },
    { name: 'Jenga', icon: '🪵', desc: 'Juego clásico de equilibrio. El primero que derrumba la torre pierde.', format: 'Mejor de 3 rondas (salvo que termine muy rápido y si los participantes quieren pueden seguir hasta que las demás mesas terminen)', pts_win: 3, pts_bonus: 1, pts_draw: 1, pts_lose: 0, bonus_label: 'Ganar sin haber perdido ninguna ronda o con marcador final con diferencia de 2 rondas (Por ej.: 4 a 2)', allow_draw: true, rules: ['Puntaje máximo: 4pts'] },
    { name: 'Curling', icon: '🥌', desc: 'Cada jugador lanza 5 piedras por ronda buscando quedar lo más cerca posible del centro. Se pueden desplazar las piedras del rival.', format: 'Mejor de 3 rondas (salvo que termine muy rápido y si los participantes quieren pueden seguir hasta que las demás mesas terminen)', pts_win: 3, pts_bonus: 1, pts_draw: 1, pts_lose: 0, bonus_label: 'Ganar sin haber perdido ninguna ronda o con marcador final con diferencia de 2 rondas (Por ej.: 4 a 2)', allow_draw: true, rules: ['Círculo azul → 1 pt','Círculo blanco intermedio → 2 pts','Círculo rojo → 3 pts','Círculo blanco pequeño → 5 pts','Se puede empujar las piedras del rival para hacerle perder puntos.','Puntaje máximo: 4pts'] },
    { name: '100 Argentinos Dicen', icon: '🪄', desc: 'Cada equipo compite ronda por ronda. El ganador del duelo inicial controla el tablero. Si completa las respuestas sin 3 strikes, gana el punto. Si falla 3 veces, el rival puede robar con una sola respuesta.', format: 'Mejor de 5 rondas', pts_win: 3, pts_bonus: 0, pts_draw: 1, pts_lose: 0, allow_draw: true, rules: ['Se juega en una ronda propia, todos los equipos juntos','Los grupos originales se juntan completos en equipos de juego','1.º 3 pts, 2.º 1 pt, el resto 0 (con 2 equipos: 3 y 0)','El equipo que controla completa respuestas del tablero sin 3 strikes','3 strikes = pierde el control, el rival puede robar con 1 respuesta'] },
    { name: 'Palabras a Tiempo', icon: '⏱️', desc: 'Juego clásico de palabras, con categorías elegidas por el organizador.', format: '10 minutos de juego o hasta que los participantes se cansen', pts_win: 3, pts_bonus: 1, pts_draw: 1, pts_lose: 0, bonus_label: 'Ganar sin haber perdido ninguna ronda o con marcador final con diferencia de 2 rondas (Por ej.: 4 a 2)', allow_draw: true, rules: ['1 categoría por ronda.','Cada jugador puede usar una sola vez un comodín para cambiar la categoría antes de empezar.','Se puede pedir VAR (osea yo). Sí considero que el que pidió el VAR se equivocó, pierde la ronda y sí no, se sigue con otra carta','Puntaje máximo: 4pts'] },
    { name: 'Carrera de Mentes', icon: '👑', desc: 'Modo solo preguntas (sin tablero). Se juega al mejor de 3 coronas. Se tienen que responder 3 preguntas bien para obtener una corona.', format: '3 coronas', pts_win: 3, pts_bonus: 1, pts_draw: 1, pts_lose: 0, bonus_label: 'Si el rival no obtiene coronas.', allow_draw: true, rules: ['Se hace un sorteo para definir quién empieza. El que gana el sorteo elige el libro.','El jugador que eligió el libro responde primero. Si acierta, el rival responde una pregunta del mismo libro. Si el rival falla, el que eligió se lleva la corona. Si el rival también acierta, se continúa en ese mismo libro alternando preguntas hasta que uno falle: quien falla pierde la corona.','Cada jugador puede usar una sola vez el comodín para cambiar una pregunta ya leída.','Una vez que se gana una corona (sin importar quién), el rival elige el siguiente libro.','El lector no está obligado a decir las opciones si no se las piden.','Puntaje máximo: 4pts'] },
    { name: 'Rockola', icon: '🎶', desc: 'Estilo Hitster: suena una canción y cada equipo la ubica en su línea del tiempo según el año. Los equipos se enfrentan en la misma rocola; el primero en juntar las cartas de la meta gana.', format: 'Hasta llegar a la meta de cartas (10 por defecto) o por tiempo', pts_win: 3, pts_bonus: 1, pts_draw: 1, pts_lose: 0, bonus_label: 'Ganar con 3 o más cartas de ventaja', allow_draw: true, since: 5, file: 'rockola.html', rules: ['Suena una canción de la rocola y el equipo en turno la ubica en su línea del tiempo (de la más vieja a la más nueva).','Si acierta la posición se queda la carta; si no, se descarta.','Con fichas se puede saltar una canción, robar la carta del rival o comprar una carta.','Gana el primero en juntar la meta de cartas; si los dos llegan, hay muerte súbita.'] },
    { name: 'Bingo', icon: '🎱', desc: 'Bolillero y cartones en el celular. Los dos equipos del cruce juegan el mismo bingo: la línea vale 1 punto de juego y el bingo 3 y cierra la partida.', format: 'Hasta que alguien cante bingo (o se agoten las bolillas)', pts_win: 3, pts_bonus: 1, pts_draw: 1, pts_lose: 0, bonus_label: 'Ganar por 3 o más puntos de juego', allow_draw: true, since: 6, file: 'bingo.html', rules: ['Cada integrante de los dos equipos recibe uno o más cartones al azar en el celular.','Se canta la LÍNEA (1 punto para tu equipo) y después el BINGO (3 puntos, termina la partida).','El conductor verifica cada canto contra las bolillas que salieron: un canto falso no cuenta.','Gana el equipo con más puntos de juego; si empatan, empate.'] },
    { name: 'Deal or No Deal', icon: '💼', file: 'deal_or_no_deal.html', pts_win: 3, pts_bonus: 0, pts_draw: 1.5, pts_lose: 1, allow_draw: true, since: 8,
    desc: 'Como el show: 26 maletines con montos de 1 centavo a 1 millón de dólares. Cada jugador (o equipo) elige un maletín, abre los demás de a poco y el Banquero le ofrece plata para quedarse con el trato (Deal) o seguir jugando (No Deal).',
    format: 'Cada equipo juega su turno; gana el que se lleve más dólares',
    rules: ['Se juega de a uno: una persona o un equipo por turno, desde su celular (botón rojo para el DEAL).','Elige su maletín y abre 6, 5, 4, 3, 2, 1, 1, 1 y 1 maletines; después de cada ronda llama el Banquero.','Si dice DEAL, se lleva la oferta. Si dice NO DEAL, sigue. Al final puede quedarse con su maletín o cambiarlo.','En un cruce, gana el equipo que se lleve más dólares: 3 pts para el ganador y 1 pt para el otro; si empatan, 1,5 pts cada uno.','Si se juega libre con varios jugadores, al cerrar la partida: 1.º 3 pts, 2.º 1 pt, 3.º 0 (empate en el 1.º: 1,5 c/u y 1 pt al siguiente).','El resultado del cruce llega solo al fixture y lo confirma el organizador.'] },
    { name: 'Reflejos de la TV', icon: '⚡', file: 'reflejos_tv.html', pts_win: 3, pts_bonus: 0, pts_draw: 1.5, pts_lose: 1, allow_draw: false, since: 9,
      desc: 'Minijuegos de reflejos entre la tele y el celu: tocar el color que aparece, la tinta de una palabra, la señal verde sin adelantarse, parar el cronómetro en el tiempo justo, encontrar el distinto o resolver una cuenta rápida.',
      format: 'El primero en llegar a 8 puntos gana (cada minijuego suma 1 punto al más rápido)',
      rules: ['En cada ronda sale un minijuego distinto; el más rápido en acertar suma 1 punto para su equipo.','Si te equivocás o te adelantás, quedás afuera de esa ronda.','En Parar a tiempo gana quien se quede más cerca del tiempo pedido.','Gana el primero en llegar a 8 puntos (el conductor puede elegir 5 o 10).','En un cruce: 3 pts para el ganador y 1 pt para el otro equipo. Jugando libre con varios: 1.º 3 pts, 2.º 1 pt, resto 0 (los empates se reparten).'] },
    { name: 'Blockbuster', icon: '🎬', file: 'blockbuster.html', pts_win: 3, pts_bonus: 0, pts_draw: 1.5, pts_lose: 1, allow_draw: false, since: 10,
      desc: 'Dos equipos se enfrentan con películas: primero un cara a cara por turnos diciendo películas de una categoría; el ganador elige 3 de 6 películas y le da 3 al rival; después cada equipo tiene 30 segundos para que sus compañeros adivinen sus películas con pistas (una palabra, una frase o mímica).',
      format: 'Gana quien llegue primero a 10 películas adivinadas (el conductor puede elegir 6 o 15)',
      rules: ['Cara a cara: los equipos se turnan para decir una película de la categoría; tienen 15 segundos por turno y pierde quien se queda sin tiempo o repite.','El que gana el cara a cara ve 6 películas, se queda con 3 y le da las otras 3 al rival.','Cada película tiene un tipo de pista: una sola palabra, una frase o cita, o mímica.','Cada equipo juega un turno de 30 segundos; quien da la pista toca ✓ cuando sus compañeros aciertan.','Si un equipo adivina todas las suyas antes de tiempo, puede robarle las que el rival no adivinó.','Cada película adivinada suma 1 punto. En un cruce: 3 pts para el ganador y 1 pt para el otro equipo.'] },
    { name: 'Ahorcado', icon: '🪢', desc: 'Cada equipo tiene su muñeco y todos adivinan la misma palabra por turnos desde el celular; el equipo que acierta una letra sigue jugando hasta que falla. Cada error lo asusta un poco más y a los 7 queda ahorcado.', format: 'Mejor de 3 rondas (gana quien primero completa la palabra)', pts_win: 3, pts_bonus: 1, pts_draw: 1, pts_lose: 0, bonus_label: 'Ganar sin perder ninguna ronda', allow_draw: true, since: 6, file: 'ahorcado.html', rules: ['Los equipos se turnan para elegir una letra; las letras ya dichas valen para todos.','Cada error suma una parte de miedo al muñeco del equipo; con 7 errores queda ahorcado y sale de la ronda.','Se puede arriesgar la palabra entera: si falla, suma 2 errores de golpe.','Gana la ronda el equipo que completa la palabra; en el modo «palabra del rival», si todos se ahorcan suma el que la escribió.'] },
  ]
};

const RULES_SEQ = 10;
RULES_DEFAULT.extras = [
  { name: 'Biri Biri', icon: '🗳️', file: 'biri_biri.html', since: 5,
    desc: 'Juego social de debate para toda la mesa. Quien reparte lee una carta con una frase polémica y cada jugador vota desde su celular: A favor, En contra o Depende. Al final se vota la "Mejor defensa" de la noche.',
    format: 'Juego aparte · sin puntaje ni fixture',
    rules: ['Quien reparte lee la carta en voz alta.','Cada jugador vota desde su celular con el código de la sala: A favor, En contra o Depende.','Se muestran los resultados y se debate a gusto.','Al cerrar, se vota la "Mejor defensa" y se muestra el resumen de la noche.','No suma puntos al ranking de La Velada.'] }
];

let RULES_CONFIG = null;

function migrateRulesCatalog(parsed) {
  const config = JSON.parse(JSON.stringify(parsed));
  if ((config.catalogVersion || 0) < 2 && Array.isArray(config.f2) &&
      config.f2.filter(g=>RULES_DEFAULT.f2.some(base=>base.name===g.name)).length >= 3) {
    RULES_DEFAULT.f2.forEach(base=>{
      if(!config.f2.some(g=>g.name===base.name))config.f2.push(JSON.parse(JSON.stringify(base)));
    });
  }
  if (Array.isArray(config.f2)) {
    const seen = config.catalogSeq || 4;
    RULES_DEFAULT.f2.forEach(base => {
      if ((base.since || 0) > seen && !config.f2.some(g => g.name === base.name)) config.f2.push(JSON.parse(JSON.stringify(base)));
    });
  }
  if (Array.isArray(config.f2)) {
    const base = RULES_DEFAULT.f2.find(g => g.name === 'Deal or No Deal');
    const d = config.f2.find(g => g.name === 'Deal or No Deal');
    if (base && d && !d.pts_win && !d.pts_draw && !d.pts_lose) ['pts_win','pts_draw','pts_lose','pts_bonus','allow_draw','format','rules','desc'].forEach(k => { d[k] = JSON.parse(JSON.stringify(base[k])); });
  }
  if (Array.isArray(config.extras)) config.extras = config.extras.filter(g => g.name !== 'Deal or No Deal');
  config.catalogSeq = RULES_SEQ;
  if (Array.isArray(config.f2)) config.f2 = config.f2.filter(g => g.name !== 'TEG Express');
  config.catalogVersion = 4;
  return config;
}

const TIMESUP_OLD_DESC = 'Juego de adivinanza por pistas. El equipo intenta adivinar la mayor cantidad de personajes/famosos en 1 minuto.';
function _applyRulesParsed(parsed) {
  parsed = migrateRulesCatalog(InterfaceCopy.clean(parsed));
  parsed.f1=[];
  RULES_CONFIG = JSON.parse(JSON.stringify(RULES_DEFAULT));
  if (parsed.general) Object.assign(RULES_CONFIG.general, parsed.general);
  if (/dos rondas especiales/.test(RULES_CONFIG.general.intro)) RULES_CONFIG.general.intro = RULES_DEFAULT.general.intro;
  if (parsed.impostor) Object.assign(RULES_CONFIG.impostor, parsed.impostor);
  if(parsed.qld)RULES_CONFIG.qld=Object.assign({},parsed.qld);
  ['f1','f2'].forEach(phase => {
    if (Array.isArray(parsed[phase])) {
      RULES_CONFIG[phase] = parsed[phase].map((saved, i) => {
        const base = RULES_DEFAULT[phase].find(g => g.name === saved.name) || _newDefaultGame(saved.name || '');
        if (saved && saved.name === "Time's Up" && saved.icon === '⏰' && saved.desc === TIMESUP_OLD_DESC) {
          saved = Object.assign({}, saved, { icon: base.icon, desc: base.desc, rules: base.rules });
        }
        return Object.assign(JSON.parse(JSON.stringify(base)), saved);
      });
    }
  });
  RULES_CONFIG.catalogVersion = 4; RULES_CONFIG.catalogSeq = RULES_SEQ;
  localStorage.setItem('ndj_rules', JSON.stringify(RULES_CONFIG));
  syncRulestoRuntime();
  renderReglas();
}

function loadRulesConfig() {
  try {
    const s = localStorage.getItem('ndj_rules');
    if (s) {
      _applyRulesParsed(InterfaceCopy.clean(JSON.parse(s)));
    } else {
      RULES_CONFIG = JSON.parse(JSON.stringify(RULES_DEFAULT));
    }
  } catch(e) {
    RULES_CONFIG = JSON.parse(JSON.stringify(RULES_DEFAULT));
  }

  function tryFbLoad() {
    if (window._fbReady && window._fbRead) {
      window._fbRead('rules').then(data => {
        if (data) {
          try {
            const parsed = JSON.parse(data);
            _applyRulesParsed(parsed);
            const normalized = JSON.stringify(RULES_CONFIG);
            localStorage.setItem('ndj_rules', normalized);
            if ((parsed.catalogVersion || 0) < 4 || (parsed.catalogSeq || 4) < RULES_SEQ) window._fbWrite('rules', normalized);
            ensureF2Fixture(false);
            reapplyStateAndRerender();
            console.log('Reglas cargadas desde Firebase ✓');
          } catch(e) { console.warn('Error al parsear reglas de Firebase:', e); }
        }
      });
    } else {
      setTimeout(tryFbLoad, 500);
    }
  }
  setTimeout(tryFbLoad, 300);
}

function saveRulesConfig() {
  RULES_CONFIG.catalogVersion = 4; RULES_CONFIG.catalogSeq = RULES_SEQ;
  const json = JSON.stringify(RULES_CONFIG);
  localStorage.setItem('ndj_rules', json);
  function tryFbSave() {
    if (window._fbReady && window._fbWrite) {
      window._fbWrite('rules', json);
    } else {
      setTimeout(tryFbSave, 500);
    }
  }
  tryFbSave();
  syncRulestoRuntime();
}

function syncRulestoRuntime() {
  GAMES_F1.length = 0; RULES_CONFIG.f1.forEach(g => GAMES_F1.push(g.name));
  GAMES_F2.length = 0; RULES_CONFIG.f2.forEach(g => GAMES_F2.push(g.name));
  Object.keys(BONUS_F1).forEach(k => delete BONUS_F1[k]);
  RULES_CONFIG.f1.forEach(g => { BONUS_F1[g.name] = g.bonus_label; });
  Object.keys(BONUS_F2).forEach(k => delete BONUS_F2[k]);
  RULES_CONFIG.f2.forEach(g => { BONUS_F2[g.name] = g.bonus_label; });
  EMPATE_ALLOWED_F2.length = 0;
  RULES_CONFIG.f2.forEach(g => { if (g.allow_draw) EMPATE_ALLOWED_F2.push(g.name); });
  if (GAME_COLORS_F1.length > RULES_CONFIG.f1.length) GAME_COLORS_F1.length = RULES_CONFIG.f1.length;
  while (GAME_COLORS_F1.length < RULES_CONFIG.f1.length) GAME_COLORS_F1.push(EXTRA_GAME_COLORS[GAME_COLORS_F1.length % EXTRA_GAME_COLORS.length]);
  if (GAME_COLORS_F2.length > RULES_CONFIG.f2.length) GAME_COLORS_F2.length = RULES_CONFIG.f2.length;
  while (GAME_COLORS_F2.length < RULES_CONFIG.f2.length) GAME_COLORS_F2.push(EXTRA_GAME_COLORS[GAME_COLORS_F2.length % EXTRA_GAME_COLORS.length]);
}

let _rulesEditMode = false;
let _ctrlPanelOpen = false;
let _reglasAllExpanded = false;

function toggleExpandAllReglas() {
  _reglasAllExpanded = !_reglasAllExpanded;
  document.querySelectorAll('#reglas-root .rule-card').forEach(d => {
    if (_reglasAllExpanded) d.setAttribute('open', ''); else d.removeAttribute('open');
  });
  const btn = document.getElementById('reglas-expand-all-btn');
  if (btn) btn.textContent = _reglasAllExpanded ? 'Colapsar todo' : 'Expandir todo';
}

function toggleRulesEdit() {
  _rulesEditMode = !_rulesEditMode;
  renderReglas();
  const el = document.getElementById('page-reglas');
  if (el) el.scrollTop = 0;
}

function saveRuleCard(phase, idx) {
  const g = RULES_CONFIG[phase][idx];
  const prefix = `rule-edit-${phase}-${idx}`;
  const getName = id => { const el = document.getElementById(id); return el ? el.value.trim() : null; };
  const getNum = id => { const el = document.getElementById(id); return el ? parseFloat(el.value) || 0 : 0; };
  const getBool = id => { const el = document.getElementById(id); return el ? el.checked : false; };

  const newName = getName(prefix+'-name') || g.name;
  const oldName = g.name;
  g.name = newName;
  g.icon = getName(prefix+'-icon') || g.icon;
  g.desc = getName(prefix+'-desc') || g.desc;
  g.format = getName(prefix+'-format') || g.format;
  g.pts_win = getNum(prefix+'-pts_win');
  g.pts_bonus = getNum(prefix+'-pts_bonus');
  g.pts_draw = getNum(prefix+'-pts_draw');
  g.pts_lose = getNum(prefix+'-pts_lose');
  g.bonus_label = getName(prefix+'-bonus_label') || g.bonus_label;
  g.allow_draw = getBool(prefix+'-allow_draw');

  const rows = document.querySelectorAll(`[data-rule-row="${prefix}"]`);
  g.rules = Array.from(rows).map(inp => inp.value.trim()).filter(Boolean);

  saveRulesConfig();

  if (oldName !== newName) {
    if (phase === 'f1') { delete BONUS_F1[oldName]; }
    if (phase === 'f2') { delete BONUS_F2[oldName]; EMPATE_ALLOWED_F2.splice(EMPATE_ALLOWED_F2.indexOf(oldName),1); }
  }

  showToast('✓', `${newName} guardado`, false);
  renderReglas();
  setTimeout(() => {
    const card = document.querySelector(`[data-rule-card="${phase}-${idx}"]`);
    if (card) card.open = true;
  }, 50);
}

function saveQldRules(){
  RULES_CONFIG.qld={desc:document.getElementById('qld-rule-desc').value.trim()};saveRulesConfig();renderReglas();document.getElementById('quien-rule-card').open=true;
}

function saveImpostorConfig() {
  const pts_nd = parseFloat(document.getElementById('imp-pts-nd')?.value) || 0;
  const pts_d = parseFloat(document.getElementById('imp-pts-d')?.value) || 0;
  const desc = document.getElementById('imp-desc')?.value?.trim() || RULES_CONFIG.impostor.desc;
  RULES_CONFIG.impostor.pts_noDescubierto = pts_nd;
  RULES_CONFIG.impostor.pts_descubierto = pts_d;
  RULES_CONFIG.impostor.desc = desc;
  saveRulesConfig();
  showToast('✓', 'Impostor guardado', false);
  renderReglas();
  setTimeout(() => { const c = document.getElementById('imp-rule-card'); if(c) c.open=true; }, 50);
}

function addRuleItem(phase, idx) {
  const prefix = `rule-edit-${phase}-${idx}`;
  const container = document.getElementById(prefix+'-rules-container');
  if (!container) return;
  const row = document.createElement('div');
  row.className = 'rule-edit-rule-row';
  row.innerHTML = `<input type="text" data-rule-row="${prefix}" placeholder="Nueva regla..."><button class="rule-edit-rule-remove" onclick="this.parentElement.remove()">×</button>`;
  container.appendChild(row);
}

function saveGeneralConfig() {
  const intro = document.getElementById('gen-intro')?.value?.trim();
  const ptsIntro = document.getElementById('gen-pts-intro')?.value?.trim();
  if (intro) RULES_CONFIG.general.intro = intro;
  if (ptsIntro) RULES_CONFIG.general.pointsIntro = ptsIntro;
  const rows = document.querySelectorAll('[data-tiebreak-row]');
  RULES_CONFIG.general.tiebreak = Array.from(rows).map(inp => inp.value.trim()).filter(Boolean);
  saveRulesConfig();
  showToast('✓', 'General guardado', false);
  renderReglas();
  setTimeout(() => { const c = document.getElementById('gen-edit-card'); if(c) c.open=true; }, 50);
}

function addTiebreakItem() {
  const container = document.getElementById('gen-tiebreak-container');
  if (!container) return;
  const row = document.createElement('div');
  row.className = 'rule-edit-rule-row';
  row.innerHTML = `<input type="text" data-tiebreak-row="1" placeholder="Criterio de desempate..."><button class="rule-edit-rule-remove" onclick="this.parentElement.remove()">×</button>`;
  container.appendChild(row);
}

async function resetRulesConfig() {
  if (!await confirmar('¿Restaurar todas las reglas a los valores originales? (Los puntajes y cambios se perderán)')) return;
  localStorage.removeItem('ndj_rules');
  RULES_CONFIG = JSON.parse(JSON.stringify(RULES_DEFAULT));
  syncRulestoRuntime();
  _rulesEditMode = false;
  if (window._fbReady && window._fbWrite) {
    window._fbWrite('rules', JSON.stringify(RULES_DEFAULT));
  }
  showToast('✓', 'Reglas restauradas', false);
  renderReglas();
}

function renderReglas() {
  const root = document.getElementById('reglas-root');
  if (!root) return;
  setTimeout(() => { try { renderPrensaGrid(); } catch (e) {} }, 40);

  const rc = RULES_CONFIG;
  const editing = _rulesEditMode;
  const editBarClass = editing ? 'rules-edit-bar active' : 'rules-edit-bar';
  const editBarLabel = editing ? '✏️ Modo edición activo — los cambios se guardan al tocar "Guardar"' : '⚙️ Podés editar juegos, puntajes y reglas';
  const editBtnLabel = editing ? 'Terminar edición' : 'Editar reglas';

  function stationProgress(phase, idx) {
    const fixture = phaseCtx(phase).fixture;
    const st = phaseCtx(phase).store || {};
    const matches = fixture.filter(m => m[3] === idx);
    if (!matches.length) return null;
    const doneCount = matches.filter(m => st[`${m[0]}-${m[1]}-${m[2]}`]).length;
    if (doneCount === 0) return null;
    return doneCount === matches.length ? 'done' : 'live';
  }

  function gameCard(phase, idx) {
    const g = rc[phase][idx];
    const phaseClass = phase === 'f1' ? 'fase1' : 'fase2';
    const prefix = `rule-edit-${phase}-${idx}`;
    const rulesHtml = g.rules.map(r => `<li>${r}</li>`).join('');
    const drawStat = g.allow_draw ? `
          <div class="rule-stat">
            <div class="rule-stat-value draw">${g.pts_draw} pt c/u</div>
            <div class="rule-stat-label">Empate</div>
          </div>` : '';

    const viewBody = `
      <div class="rule-body">
        <p class="rule-desc">${g.desc}</p>
        ${g.rules.length ? `<div class="rule-label">Reglas</div><ul class="rule-list">${rulesHtml}</ul>` : ''}
        <div class="rule-footer" style="border-top:0;margin-top:0.9rem;padding-top:0">
          <span class="match-game-badge">${g.format}</span>
        </div>
        <div class="rule-stats-grid">
          <div class="rule-stat">
            <div class="rule-stat-value win">${g.pts_win} pts</div>
            <div class="rule-stat-label">Victoria</div>
          </div>
          <div class="rule-stat">
            <div class="rule-stat-value bonus">+${g.pts_bonus} pt</div>
            <div class="rule-stat-label">Bonus</div>
          </div>
          <div class="rule-stat">
            <div class="rule-stat-value lose">${g.pts_lose} pts</div>
            <div class="rule-stat-label">Derrota</div>
          </div>
          ${drawStat}
        </div>
        <div class="rule-stat-caption">🏅 Bonus si: ${g.bonus_label}</div>
      </div>`;

    const existingRulesInputs = g.rules.map(r => `
      <div class="rule-edit-rule-row">
        <input type="text" data-rule-row="${prefix}" value="${r.replace(/"/g,'&quot;')}">
        <button class="rule-edit-rule-remove" onclick="this.parentElement.remove()">×</button>
      </div>`).join('');

    const editBody = editing ? `
      <div class="rule-edit-panel" style="display:flex">
        <div class="rule-edit-field">
          <label class="rule-edit-label">Nombre del juego</label>
          <input class="rule-edit-input" id="${prefix}-name" value="${g.name.replace(/"/g,'&quot;')}">
        </div>
        <div class="rule-edit-field">
          <label class="rule-edit-label">Ícono (emoji)</label>
          <input class="rule-edit-input" id="${prefix}-icon" value="${g.icon}" style="max-width:80px">
        </div>
        <div class="rule-edit-field">
          <label class="rule-edit-label">Descripción</label>
          <textarea class="rule-edit-textarea" id="${prefix}-desc">${g.desc}</textarea>
        </div>
        <div class="rule-edit-field">
          <label class="rule-edit-label">Formato (ej: Mejor de 3 rondas)</label>
          <input class="rule-edit-input" id="${prefix}-format" value="${String(g.format||'').replace(/"/g,'&quot;')}">
        </div>
        <div class="rule-edit-field">
          <label class="rule-edit-label">Puntajes</label>
          <div class="rule-edit-scores">
            <div class="rule-edit-score-field">
              <label class="rule-edit-label">Victoria (pts)</label>
              <input type="number" class="rule-edit-score-input" id="${prefix}-pts_win" value="${g.pts_win}" min="0" step="1">
            </div>
            <div class="rule-edit-score-field">
              <label class="rule-edit-label">Bonus (pts extra)</label>
              <input type="number" class="rule-edit-score-input" id="${prefix}-pts_bonus" value="${g.pts_bonus}" min="0" step="1">
            </div>
            <div class="rule-edit-score-field">
              <label class="rule-edit-label">Empate (pts c/u)</label>
              <input type="number" class="rule-edit-score-input" id="${prefix}-pts_draw" value="${g.pts_draw}" min="0" step="1">
            </div>
            <div class="rule-edit-score-field">
              <label class="rule-edit-label">Derrota (pts)</label>
              <input type="number" class="rule-edit-score-input" id="${prefix}-pts_lose" value="${g.pts_lose}" min="0" step="1">
            </div>
          </div>
        </div>
        <div class="rule-edit-field">
          <label class="rule-edit-label">Condición del bonus</label>
          <input class="rule-edit-input" id="${prefix}-bonus_label" value="${String(g.bonus_label||'').replace(/"/g,'&quot;')}">
        </div>
        <label class="rule-edit-checkbox-row"><input type="checkbox" id="${prefix}-allow_draw" ${g.allow_draw?'checked':''}> Admite empate</label>
        <div class="rule-edit-field">
          <label class="rule-edit-label">Lista de reglas</label>
          <div class="rule-edit-rules-list" id="${prefix}-rules-container">${existingRulesInputs}</div>
          <button class="rule-edit-add-rule" onclick="addRuleItem('${phase}',${idx})" style="margin-top:0.4rem">+ Agregar regla</button>
        </div>
        <div style="display:flex;gap:0.5rem;align-items:center">
          <button class="rule-edit-save-btn" onclick="saveRuleCard('${phase}',${idx})">Guardar cambios</button>
          ${canEditStations(phase) ? `<button class="btn btn-danger" style="padding:0.55rem 0.9rem;font-size:13px" onclick="deleteStation('${phase}',${idx})">🗑 Eliminar estación</button>` : ''}
        </div>
      </div>` : '';

    const prog = stationProgress(phase, idx);
    const progBadge = prog === 'done' ? '<span class="station-badge done">✓ Jugada</span>'
                     : prog === 'live' ? '<span class="station-badge live">▶ En juego</span>' : '';

    return `<details class="rule-card${editing ? ' edit-mode' : ''}" data-rule-card="${phase}-${idx}">
      <summary><span class="rule-name"><span class="rule-icon-badge ${phaseClass}">${g.icon}</span>${g.name}${editing?'<span class="rule-edited-badge">✏️ editable</span>':''}</span><span class="rule-summary-right">${progBadge}<span class="rule-chevron">▾</span></span></summary>
      ${viewBody}
      ${editBody}
    </details>`;
  }

  const imp = rc.impostor;
  const impEditBody = editing ? `
    <div class="rule-edit-panel" style="display:flex">
      <div class="rule-edit-field">
        <label class="rule-edit-label">Descripción</label>
        <textarea class="rule-edit-textarea" id="imp-desc">${imp.desc}</textarea>
      </div>
      <div class="rule-edit-field">
        <label class="rule-edit-label">Puntajes</label>
        <div class="rule-edit-scores">
          <div class="rule-edit-score-field">
            <label class="rule-edit-label">No descubierto (al impostor)</label>
            <input type="number" class="rule-edit-score-input" id="imp-pts-nd" value="${imp.pts_noDescubierto}" min="0" step="1">
          </div>
          <div class="rule-edit-score-field">
            <label class="rule-edit-label">Descubierto (c/jugador)</label>
            <input type="number" class="rule-edit-score-input" id="imp-pts-d" value="${imp.pts_descubierto}" min="0" step="1">
          </div>
        </div>
      </div>
      <button class="rule-edit-save-btn" onclick="saveImpostorConfig()">Guardar cambios</button>
    </div>` : '';

  const gen = rc.general;
  const tiebreakInputs = gen.tiebreak.map((t,i) => `
    <div class="rule-edit-rule-row">
      <input type="text" data-tiebreak-row="${i}" value="${t.replace(/"/g,'&quot;')}">
      <button class="rule-edit-rule-remove" onclick="this.parentElement.remove()">×</button>
    </div>`).join('');
  const genEditBody = editing ? `
    <div class="rule-edit-panel" style="display:flex;border-top:0.5px solid var(--border);margin-top:0.75rem;padding-top:0.75rem">
      <div class="rule-edit-field">
        <label class="rule-edit-label">Introducción general</label>
        <textarea class="rule-edit-textarea" id="gen-intro">${gen.intro}</textarea>
      </div>
      <div class="rule-edit-field">
        <label class="rule-edit-label">Descripción del sistema de puntos</label>
        <textarea class="rule-edit-textarea" id="gen-pts-intro">${gen.pointsIntro}</textarea>
      </div>
      <div class="rule-edit-field">
        <label class="rule-edit-label">Criterios de desempate</label>
        <div class="rule-edit-rules-list" id="gen-tiebreak-container">${tiebreakInputs}</div>
        <button class="rule-edit-add-rule" onclick="addTiebreakItem()" style="margin-top:0.4rem">+ Agregar criterio</button>
      </div>
      <button class="rule-edit-save-btn" onclick="saveGeneralConfig()">Guardar cambios</button>
    </div>` : '';

  const tiebreakItems = gen.tiebreak.map((t,i) => `<div class="tiebreak-item"><span class="tiebreak-num">${i+1}</span>${t}</div>`).join('');

  root.innerHTML = `
    <div class="rules-hero">
      <div class="rules-hero-icon">📖</div>
      <div class="rules-hero-title">Reglamento Oficial</div>
      <div class="rules-hero-sub">Todo lo que hay que saber antes de jugar: estructura de la noche, sistema de puntos y las reglas de cada estación.</div>
    </div>

    <details class="control-panel" id="ctrl-panel" ${_ctrlPanelOpen ? 'open' : ''}>
      <summary>
        <span class="control-panel-title">🎛️ Panel de control
          <span class="control-panel-sub" style="display:block;font-weight:500">Ceremonias, atajos a los juegos y buzzers</span>
        </span>
        <span class="rule-chevron">▾</span>
      </summary>
      <div class="control-panel-body">
        <div id="ctrl-roster-admin"></div>
        <div class="card" style="text-align:center;border-color:rgba(245,200,66,0.3)">
          <div style="font-size:13px;color:var(--muted);margin-bottom:0.9rem">La apertura completa, de corrido: placa de clasificación, los participantes y después los equipos de la Fase grupal.</div>
          <button class="final-end-btn" onclick="openVelada()">🎬 Abrir la velada</button>
          <div style="margin-top:0.9rem;display:flex;gap:0.5rem;justify-content:center;flex-wrap:wrap">
            <button onclick="openPlayerCeremony()" style="padding:0.4rem 0.8rem;border-radius:99px;border:1px solid var(--border2);background:transparent;color:var(--muted);font-size:11.5px;font-family:inherit;cursor:pointer">ensayar concursantes</button>
            <button onclick="openCeremony()" style="padding:0.4rem 0.8rem;border-radius:99px;border:1px solid var(--border2);background:transparent;color:var(--muted);font-size:11.5px;font-family:inherit;cursor:pointer">ensayar equipos</button>
            <button onclick="runPlacaClasificacion()" style="padding:0.4rem 0.8rem;border-radius:99px;border:1px solid var(--border2);background:transparent;color:var(--muted);font-size:11.5px;font-family:inherit;cursor:pointer">ensayar placa</button>
            <button onclick="runTrailer()" style="padding:0.4rem 0.8rem;border-radius:99px;border:1px solid var(--border2);background:transparent;color:var(--muted);font-size:11.5px;font-family:inherit;cursor:pointer">ensayar tráiler</button>
          </div>
        </div>

        <div style="display:flex;gap:0.6rem;flex-wrap:wrap">
          <button onclick="window.open('100_Argentinos_Dicen.html','_blank')" style="flex:1;min-width:140px;display:flex;align-items:center;gap:0.5rem;padding:0.65rem 0.9rem;border-radius:var(--radius);border:1.5px solid var(--border2);background:var(--surface2);color:var(--text);cursor:pointer;font-size:13px;font-weight:700;font-family:inherit;transition:border-color 0.15s" onmouseover="this.style.borderColor='var(--accent)'" onmouseout="this.style.borderColor='var(--border2)'">
            🎤 <span>100 Argentinos Dicen</span> <span style="margin-left:auto;font-size:10px;color:var(--muted)">↗</span>
          </button>
          <button onclick="window.open('palabras_a_tiempo.html','_blank')" style="flex:1;min-width:140px;display:flex;align-items:center;gap:0.5rem;padding:0.65rem 0.9rem;border-radius:var(--radius);border:1.5px solid var(--border2);background:var(--surface2);color:var(--text);cursor:pointer;font-size:13px;font-weight:700;font-family:inherit;transition:border-color 0.15s" onmouseover="this.style.borderColor='var(--accent)'" onmouseout="this.style.borderColor='var(--border2)'">
            ⏱️ <span>Palabras a Tiempo</span> <span style="margin-left:auto;font-size:10px;color:var(--muted)">↗</span>
          </button>
          <button onclick="window.open('times_up.html','_blank')" style="flex:1;min-width:140px;display:flex;align-items:center;gap:0.5rem;padding:0.65rem 0.9rem;border-radius:var(--radius);border:1.5px solid var(--border2);background:var(--surface2);color:var(--text);cursor:pointer;font-size:13px;font-weight:700;font-family:inherit;transition:border-color 0.15s" onmouseover="this.style.borderColor='var(--orange,#ff9f43)'" onmouseout="this.style.borderColor='var(--border2)'">
            🎭 <span>Time's Up</span> <span style="margin-left:auto;font-size:10px;color:var(--muted)">↗</span>
          </button>
          <button onclick="window.open('el_erudito.html','_blank')" style="flex:1;min-width:140px;display:flex;align-items:center;gap:0.5rem;padding:0.65rem 0.9rem;border-radius:var(--radius);border:1.5px solid var(--border2);background:var(--surface2);color:var(--text);cursor:pointer;font-size:13px;font-weight:700;font-family:inherit;transition:border-color 0.15s" onmouseover="this.style.borderColor='var(--red)'" onmouseout="this.style.borderColor='var(--border2)'">
            🧠 <span>El Erudito</span> <span style="margin-left:auto;font-size:10px;color:var(--muted)">↗</span>
          </button>
          <button onclick="window.open('carrera_de_mentes.html','_blank')" style="flex:1;min-width:140px;display:flex;align-items:center;gap:0.5rem;padding:0.65rem 0.9rem;border-radius:var(--radius);border:1.5px solid var(--border2);background:var(--surface2);color:var(--text);cursor:pointer;font-size:13px;font-weight:700;font-family:inherit;transition:border-color 0.15s" onmouseover="this.style.borderColor='var(--gold)'" onmouseout="this.style.borderColor='var(--border2)'">
            👑 <span>Carrera de Mentes</span> <span style="margin-left:auto;font-size:10px;color:var(--muted)">↗</span>
          </button>
          <button onclick="window.open('guess_Movies_Songs.html','_blank')" style="flex:1;min-width:140px;display:flex;align-items:center;gap:0.5rem;padding:0.65rem 0.9rem;border-radius:var(--radius);border:1.5px solid var(--border2);background:var(--surface2);color:var(--text);cursor:pointer;font-size:13px;font-weight:700;font-family:inherit;transition:border-color 0.15s" onmouseover="this.style.borderColor='var(--accent)'" onmouseout="this.style.borderColor='var(--border2)'">
            🎬 <span>Guess Movies Songs</span> <span style="margin-left:auto;font-size:10px;color:var(--muted)">↗</span>
          </button>
          <button onclick="window.open('quien_lo_dijo.html','_blank')" style="flex:1;min-width:140px;display:flex;align-items:center;gap:0.5rem;padding:0.65rem 0.9rem;border-radius:var(--radius);border:1.5px solid var(--border2);background:var(--surface2);color:var(--text);cursor:pointer;font-size:13px;font-weight:700;font-family:inherit;transition:border-color 0.15s" onmouseover="this.style.borderColor='var(--gold)'" onmouseout="this.style.borderColor='var(--border2)'">
            🗣️ <span>¿Quién lo dijo?</span> <span style="margin-left:auto;font-size:10px;color:var(--muted)">↗</span>
          </button>
          ${[...rc.f2.filter(g => g.file), ...(rc.extras || [])].filter((g, i, a) => a.findIndex(x => x.file === g.file) === i).map(g => `<button onclick="window.open('${g.file}','_blank')" style="flex:1;min-width:140px;display:flex;align-items:center;gap:0.5rem;padding:0.65rem 0.9rem;border-radius:var(--radius);border:1.5px solid var(--border2);background:var(--surface2);color:var(--text);cursor:pointer;font-size:13px;font-weight:700;font-family:inherit;transition:border-color 0.15s" onmouseover="this.style.borderColor='var(--accent)'" onmouseout="this.style.borderColor='var(--border2)'">
            ${g.icon} <span>${g.name}</span> <span style="margin-left:auto;font-size:10px;color:var(--muted)">↗</span>
          </button>`).join('')}
        </div>

        <div id="fx-new-host">${typeof FasesExtra !== 'undefined' && FasesExtra.newHtml ? FasesExtra.newHtml() : ''}</div>


        <div class="card">
          <div class="control-panel-section-title">🧪 Antes de la noche</div>
          <p style="font-size:12.5px;color:var(--muted);line-height:1.55;margin-bottom:0.9rem">
            El <b>ensayo guiado</b> va paso a paso: conexión, fixture publicado, un celu y la TV.
            La <b>simulación</b> llena la velada con resultados al azar para ver cómo quedan los
            rankings, el podio y las pantallas; después conviene borrar todo con el botón rojo de abajo.
          </p>
          <div style="display:flex;gap:.6rem;flex-wrap:wrap">
            <button class="final-end-btn" style="flex:1 1 190px" onclick="openEnsayoGuiado()">🧪 Ensayo guiado</button>
            <button class="final-end-btn" style="flex:1 1 190px" onclick="simulateVelada()">🎲 Simular toda la velada</button>
          </div>
        </div>

        <div class="card">
          <div class="control-panel-section-title">⏱ Cuenta regresiva por ronda</div>
          <p style="font-size:12.5px;color:var(--muted);line-height:1.55;margin-bottom:0.9rem">
            Al activar una ronda, el cronómetro de la TV se pone en estos minutos y arranca solo.
            Si la TV se recarga a mitad de ronda, sigue desde donde iba. Poné <b>0</b> para apagarlo.
          </p>
          <label style="display:flex;align-items:center;gap:.6rem;font-size:13px">
            Minutos por ronda:
            <input type="number" min="0" max="120" step="1" id="mins-ronda"
              value="${Number(state.minutosPorRonda) >= 0 ? Number(state.minutosPorRonda) : 0}"
              onchange="setMinutosPorRonda(this.value)"
              style="width:92px;background:var(--surface2,#222);color:inherit;border:1px solid var(--border,#444);border-radius:8px;padding:6px 8px;font:inherit">
          </label>
        </div>

        <div class="card" style="text-align:center">
          <div style="font-size:13px;color:var(--muted);margin-bottom:0.9rem">
            Cuando termina un juego y se sientan dos personas nuevas, esto deja los buzzers
            de <b>Guess Movies</b> y <b>100 Argentinos</b> en Equipo 1 / Equipo 2 y el marcador en 0.
          </div>
          <button class="final-end-btn" onclick="resetBuzzers()">↺ Restablecer buzzers (nombres + puntajes)</button>
        </div>

        <div class="card" id="prensa-card">
          <div class="control-panel-section-title">📰 Fotos para el periódico</div>
          <p style="font-size:12.5px;color:var(--muted);line-height:1.55;margin-bottom:0.9rem">
            Fotos en alta para la portada de <b>La Velada</b>. Son aparte de las de perfil:
            acá conviene una foto vertical y bien iluminada, que se recorta sola en formato retrato.
            Si alguien no tiene una cargada, el diario usa su foto de perfil.
          </p>
          <div id="prensa-grid"></div>
        </div>

        <div class="card" id="backup-card">
          <div class="control-panel-section-title">💾 Backup de la noche</div>
          <p style="font-size:12.5px;color:var(--muted);line-height:1.55;margin-bottom:0.9rem">
            Descargá un archivo con todo lo cargado hasta ahora (puntajes, fixtures, reglas, fotos del muro, etc.)
            para poder restaurarlo si algo falla a mitad del evento.
          </p>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.6rem">
            <button class="final-end-btn" style="flex:1;min-width:150px;padding:0.65rem;font-size:12.5px;border-color:rgba(96,180,240,0.6);color:var(--info);background:rgba(96,180,240,0.1)" onclick="downloadNightBackup(true)">⬇️ Descargar la noche</button>
            <button class="final-end-btn" style="flex:1;min-width:150px;padding:0.65rem;font-size:12.5px;border-color:var(--silver);color:var(--silver);background:var(--silver-dim)" onclick="downloadNightBackup(false)">⬇️ Solo puntajes (liviano)</button>
          </div>
          <button class="final-end-btn" style="width:100%;padding:0.65rem;font-size:12.5px;border-color:rgba(200,240,96,0.6);color:var(--accent);background:var(--accent-dim)" onclick="triggerRestoreFile()">⬆️ Restaurar desde archivo</button>
          <input type="file" id="restore-file-input" accept="application/json" style="display:none" onchange="handleRestoreFile(this)">
          <div style="font-size:10.5px;color:var(--muted);margin-top:0.6rem;line-height:1.5">
            "Solo puntajes" no incluye las fotos del muro ni las fotos de jugadores — pesa mucho menos y es lo que más vas a necesitar si hay que recuperarse rápido.
          </div>
        </div>

        <div class="card" style="border-color:rgba(96,180,240,0.4)">
          <div class="control-panel-section-title" style="color:var(--info)">🧪 Ensayo guiado con dispositivos</div>
          <p class="rules-intro" style="margin-bottom:1rem">Probá un cruce real con el conductor, dos celulares y la TV. El asistente verifica conexión, fixture, marcador y resultado, y te muestra qué falta comprobar en persona.</p>
          <button class="final-end-btn" style="width:100%;border-color:var(--info);color:var(--info);background:rgba(96,180,240,.1)" onclick="openEnsayoGuiado()">Empezar ensayo guiado</button>
        </div>

        <div class="card" style="border-color:rgba(200,240,96,0.3)">
          <div class="control-panel-section-title" style="color:var(--accent)">🎲 Simulacro de la noche</div>
          <p class="rules-intro" style="margin-bottom:1rem">Carga puntajes aleatorios en la fase grupal, Impostor y ¿Quién lo dijo? para ver cómo quedarían las tablas, el podio y las pantallas antes del evento real. Pisa los resultados que ya estén cargados (no toca roster, fixtures ni reglas). Ideal para hacer pruebas.</p>
          <button class="final-end-btn" style="width:100%;border-color:rgba(200,240,96,0.6);color:var(--accent);background:var(--accent-dim)" onclick="simulateVelada()">🎲 Simular velada</button>
        </div>

        <div class="card" style="border-color:rgba(255,95,95,0.3)">
          <div class="control-panel-section-title" style="color:var(--danger)">⚠️ Zona de administración</div>
          <p class="rules-intro" style="margin-bottom:1rem">Esto pone en 0 los puntos de todos los equipos (fase grupal, Impostor con su ronda en curso, comodines, apuestas y ajustes manuales) y borra los ganadores del podio. El roster, los fixtures, las estaciones/colores y las reglas configuradas quedan tal cual están. Útil para hacer pruebas antes del evento o para reutilizar la app en una próxima velada del año sin perder la configuración.</p>
          <button class="btn btn-danger" style="width:100%;padding:0.875rem;font-size:14px;border-color:var(--danger)" onclick="resetEverything()">🔄 Reiniciar puntos de la noche</button>
          <p class="rules-intro" style="margin:1rem 0 0.6rem">Esto borra solo las apuestas de los invitados y cierra la ventana de apuestas abierta. No toca los resultados de los partidos ni el resto de los puntajes — útil si hubo que reiniciar una ronda de apuestas o hacer una prueba.</p>
          <button class="btn btn-danger" style="width:100%;padding:0.7rem;font-size:13px" onclick="resetBets()">🃏 Reiniciar apuestas</button>
          ${editing ? `<button class="btn btn-danger" style="width:100%;padding:0.6rem;font-size:13px;margin-top:0.6rem" onclick="resetRulesConfig()">↩️ Restaurar reglas a los valores originales</button>` : ''}
        </div>
      </div>
    </details>

    <div class="${editBarClass}">
      <span class="rules-edit-bar-label">${editBarLabel}</span>
      <button class="rules-edit-toggle" onclick="toggleRulesEdit()">${editBtnLabel}</button>
    </div>

    <div class="rules-chips-wrap" id="rules-chips-wrap">
      <div class="rules-chips">
        <a href="#reglas-general" class="rules-chip"><span class="dot-indicator general"></span>General</a>
        <a href="#reglas-impostor" class="rules-chip"><span class="dot-indicator impostor"></span>Impostor</a>
        <a href="#reglas-fase2" class="rules-chip"><span class="dot-indicator fase2"></span>Fase grupal</a>
        <a href="#reglas-quien" class="rules-chip"><span class="dot-indicator quien"></span>¿Quién lo dijo?</a>
        <a href="#reglas-final" class="rules-chip"><span class="dot-indicator final"></span>Final</a>
        <a href="#reglas-ruleta" class="rules-chip"><span class="dot-indicator ruleta"></span>Ruleta</a>
      </div>
    </div>

    <div class="section-header anchor-target" id="reglas-general" style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem">
      <span class="section-title">Reglamento general</span>
      <button class="rules-edit-toggle" id="reglas-expand-all-btn" style="font-size:11.5px;padding:0.4rem 0.75rem" onclick="toggleExpandAllReglas()">${_reglasAllExpanded ? 'Colapsar todo' : 'Expandir todo'}</button>
    </div>
    <div class="card${editing ? ' edit-mode-card' : ''}" id="gen-edit-card">
      <p class="rules-intro" style="margin-bottom:1rem">${gen.intro}</p>
      <div class="phase-timeline">
        <div class="phase-timeline-item">
          <div class="phase-timeline-dot">1</div>
          <div class="phase-timeline-body">
            <div class="phase-timeline-title">Fase grupal (equipo vs equipo)</div>
            <div class="phase-timeline-meta">
              <span class="score-pill lose phase-timeline-tag">${rc.f2.length} estaciones</span>
              <span class="score-pill draw phase-timeline-tag" style="color:#c060e8;background:rgba(192,96,232,0.12)">🗣️ Ronda común: ¿Quién lo dijo?</span>
              <span class="score-pill win phase-timeline-tag">${bracketQTexto()}</span>
            </div>
          </div>
        </div>
        <div class="phase-timeline-item">
          <div class="phase-timeline-dot">2</div>
          <div class="phase-timeline-body">
            <div class="phase-timeline-title">Fase final — Cuadro de eliminación</div>
            <div class="phase-timeline-meta">
              <span class="score-pill lose phase-timeline-tag">1 juego por ronda</span>
            </div>
          </div>
        </div>
      </div>
      ${genEditBody}
    </div>

    <div class="card${editing ? ' edit-mode-card' : ''}">
      <p class="rules-intro" style="margin-bottom:1rem">${gen.pointsIntro}</p>
      <div class="score-pills" style="display:flex;flex-wrap:wrap;gap:0.5rem">
        <span class="score-pill win">Victoria · pts según el juego</span>
        <span class="score-pill bonus">+ Bonus · según el juego</span>
        <span class="score-pill lose">Derrota · 0 pts</span>
        <span class="score-pill draw">Empate (si aplica) · según el juego</span>
      </div>
    </div>

    <div class="card">
      <div class="rule-label" style="margin-top:0">Desempate</div>
      <p class="rules-intro" style="margin-bottom:0.85rem">Si dos jugadores o equipos terminan con igual puntaje, se desempata en este orden:</p>
      <div class="tiebreak-list">${tiebreakItems}</div>
    </div>

    <div class="section-header anchor-target" id="reglas-fase2" style="margin-top:2rem">
      <span class="section-title"><span class="dot-indicator fase2"></span>Fase grupal</span>
    </div>
    <div class="card">
      <p class="rules-intro">Se conforman ${TEAMS.length} equipos por sorteo. Se juegan ${RoundPlan.order(state,F2_FIXTURE,GAMES_F2).length} rondas en orden aleatorio: duelos simultáneos y rondas con todos juntos. Todos los equipos juegan en cada ronda (${TEAMS.length % 2 === 1 ? 'salvo el que descansa por turno' : 'no hay descansos'}), pasando por las ${rc.f2.length} estaciones a lo largo de la fase, con rondas comunes de Guess, 100 Argentinos, ${RoundPlan.impostorOn(state,'f2')?'Impostor y ':''}¿Quién lo dijo? intercaladas aleatoriamente.${RoundPlan.impostorOn(state,'f2')?' Impostor puntúa solo en su ranking individual.':''} Clasifica el equipo con mayor puntaje acumulado.</p>
    </div>
<div id="reglas-impostor" class="anchor-target"></div>
    <details class="rule-card${editing ? ' edit-mode' : ''}" id="imp-rule-card">
      <summary><span class="rule-name"><span class="rule-icon-badge impostor">🕵️</span>Impostor (todos contra todos)${editing?'<span class="rule-edited-badge">✏️ editable</span>':''}</span><span class="rule-summary-right">${(state.impostor && Array.isArray(state.impostor.rounds) && state.impostor.rounds.length > 0) ? '<span class="station-badge done">✓ Jugada</span>' : ''}<span class="rule-chevron">▾</span></span></summary>
      <div class="rule-body">
        <p class="rule-desc">${imp.desc}</p>
        <div class="rule-footer">
          <span class="score-pill bonus">No descubierto · ${imp.pts_noDescubierto} pts al impostor</span>
          <span class="score-pill win">Descubierto · ${imp.pts_descubierto} pts c/jugador (excepto el impostor)</span>
          <span class="score-pill draw">🕵️🕵️ Doble impostor disponible con 6+ jugadores</span>
        </div>
      </div>
      ${impEditBody}
    </details>

    ${rc.f2.map((g,i) => gameCard('f2',i)).join('')}
    ${editing ? (canEditStations('f2') ? `
      <div class="card" style="margin-top:0.75rem">
        <div style="display:flex;gap:0.5rem">
          <input id="f2-station-input" type="text" placeholder="Nombre de la nueva estación..." style="flex:1;padding:0.55rem 0.75rem;border-radius:var(--radius);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:13px" onkeydown="if(event.key==='Enter')addStation('f2')">
          <button class="btn" style="padding:0.55rem 1rem;white-space:nowrap;background:var(--accent-dim);border-color:var(--accent);color:var(--accent);font-weight:800" onclick="addStation('f2')">+ Estación</button>
        </div>
        <div style="font-size:11px;color:var(--muted);margin-top:0.5rem">Agregar o eliminar una estación rearma el fixture de Fase grupal. La nueva estación se crea con valores por defecto, editables abajo.</div>
      </div>` : `
      <div class="card" style="margin-top:0.75rem;opacity:0.85">
        <div style="font-size:12px;color:var(--muted)">🔒 Las estaciones de Fase grupal quedaron fijas: ya hay resultados cargados en esta fase. Para modificarlas, primero usá "Reiniciar toda la noche".</div>
      </div>`) : ''}

    ${(rc.extras || []).length ? `
    <div class="section-title" style="margin:1.1rem 0 0.5rem"><span class="dot-indicator fase2"></span>Juegos aparte · sin puntaje</div>
    ${rc.extras.map(g => `<details class="rule-card">
      <summary><span class="rule-name"><span class="rule-icon-badge fase2">${g.icon}</span>${g.name}</span><span class="rule-summary-right"><span class="rule-chevron">▾</span></span></summary>
      <div class="rule-body">
        <p class="rule-desc">${g.desc}</p>
        ${(g.rules || []).length ? `<div class="rule-label">Reglas</div><ul class="rule-list">${g.rules.map(r => `<li>${r}</li>`).join('')}</ul>` : ''}
        <div class="rule-footer" style="border-top:0;margin-top:0.9rem;padding-top:0"><span class="match-game-badge">${g.format || ''}</span></div>
      </div>
    </details>`).join('')}` : ''}

<div id="reglas-quien" class="anchor-target"></div>
    <details class="rule-card" id="quien-rule-card">
      <summary><span class="rule-name"><span class="rule-icon-badge quien">🗣️</span>¿Quién lo dijo?</span><span class="rule-summary-right">${(window._qldTeamPoints && Object.keys(window._qldTeamPoints).length > 0) ? '<span class="station-badge done">✓ Jugada</span>' : ''}<span class="rule-chevron">▾</span></span></summary>
      <div class="rule-body">
        <p class="rule-desc">${(rc.qld||{}).desc || 'Se muestran frases, memes, imágenes, audios o videos cortados de famosos, fútbol, películas, series y dibujitos. Hay que adivinar quién lo dijo y/o cómo termina la frase. El buzzer del celular es individual (cada uno presiona con su propio nombre), pero lo que acierte suma para la pareja de Fase grupal a la que pertenece. Se juega hasta que una pareja llegue a 10 puntos, o hasta que se terminen las cartas del mazo — en ese caso gana la que tenga más puntos.'}</p>
        <div class="rule-footer">
          <span class="score-pill win">1° puesto · 3 pts</span>
          <span class="score-pill bonus">2° puesto · 2 pts</span>
          <span class="score-pill draw">3° puesto · 1 pt</span>
        </div>
      </div>
      ${editing ? `<div class="rule-edit-panel" style="display:flex"><label class="rule-edit-label">Descripción de ¿Quién lo dijo?</label><textarea class="rule-edit-textarea" id="qld-rule-desc">${(rc.qld||{}).desc || 'Se muestran frases, memes, imágenes, audios o videos cortados de famosos, fútbol, películas, series y dibujitos. Hay que adivinar quién lo dijo y/o cómo termina la frase. El buzzer del celular es individual (cada uno presiona con su propio nombre), pero lo que acierte suma para la pareja de Fase grupal a la que pertenece. Se juega hasta que una pareja llegue a 10 puntos, o hasta que se terminen las cartas del mazo — en ese caso gana la que tenga más puntos.'}</textarea><button class="btn btn-primary" onclick="saveQldRules()">Guardar reglas</button></div>` : ''}
    </details>

    <div class="section-header anchor-target" id="reglas-final" style="margin-top:2rem">
      <span class="section-title"><span class="dot-indicator final"></span>Fase Final</span>
    </div>
    <div class="card${editing ? ' edit-mode-card' : ''}">
      <p class="rules-intro" style="margin-bottom:0.9rem">${(FINAL_CONFIG && FINAL_CONFIG.intro) ? FINAL_CONFIG.intro : FINAL_CONFIG_DEFAULT.intro}</p>
      <div class="rule-label">Juego</div>
      ${(FINAL_CONFIG && FINAL_CONFIG.juego) ? `<div style="margin-bottom:0.9rem"><span class="match-game-badge" style="font-size:12px;padding:3px 10px;border-radius:99px;background:var(--gold-dim);color:var(--gold);font-weight:600">🏆 ${FINAL_CONFIG.juego}</span></div>` : `<p style="font-size:13px;color:var(--muted);font-style:italic;margin-bottom:0.9rem">Sin definir aún</p>`}
      <div class="rule-label">Formato</div>
      <p style="font-size:13px;line-height:1.6;color:var(--text);margin-bottom:0.9rem">${FINAL_CONFIG ? FINAL_CONFIG.formato : FINAL_CONFIG_DEFAULT.formato}</p>
      <div class="rule-label">Puntos</div>
      <p style="font-size:13px;line-height:1.6;color:var(--text);margin-bottom:${editing ? '0.9rem' : '0'}">${FINAL_CONFIG ? FINAL_CONFIG.puntos : FINAL_CONFIG_DEFAULT.puntos}</p>
      ${editing ? `
        <div style="border-top:0.5px solid var(--border);margin-top:0.75rem;padding-top:0.75rem;display:flex;flex-direction:column;gap:0.75rem">
          <div class="final-edit-field" style="margin-top:0">
            <label class="final-edit-label">Descripción introductoria</label>
            <textarea class="final-edit-textarea" id="reglas-final-edit-intro">${(FINAL_CONFIG && FINAL_CONFIG.intro) ? FINAL_CONFIG.intro : FINAL_CONFIG_DEFAULT.intro}</textarea>
          </div>
          <div class="final-edit-field" style="margin-top:0">
            <label class="final-edit-label">Juego de la final</label>
            <input class="final-edit-input" id="reglas-final-edit-juego" placeholder="ej: Carrera de Mentes, Kahoot, Trivia…" value="${(FINAL_CONFIG && FINAL_CONFIG.juego ? FINAL_CONFIG.juego : '').replace(/"/g,'&quot;')}">
          </div>
          <div class="final-edit-field" style="margin-top:0">
            <label class="final-edit-label">Formato de la final</label>
            <textarea class="final-edit-textarea" id="reglas-final-edit-formato">${FINAL_CONFIG ? FINAL_CONFIG.formato : FINAL_CONFIG_DEFAULT.formato}</textarea>
          </div>
          <div class="final-edit-field" style="margin-top:0">
            <label class="final-edit-label">Sistema de puntos</label>
            <textarea class="final-edit-textarea" id="reglas-final-edit-puntos">${FINAL_CONFIG ? FINAL_CONFIG.puntos : FINAL_CONFIG_DEFAULT.puntos}</textarea>
          </div>
          <div class="final-edit-field" style="margin-top:0">
            <label class="final-edit-label">Nota al pie</label>
            <input class="final-edit-input" id="reglas-final-edit-nota" value="${(FINAL_CONFIG ? FINAL_CONFIG.nota : FINAL_CONFIG_DEFAULT.nota).replace(/"/g,'&quot;')}">
          </div>
          <button class="final-edit-save" onclick="saveReglasFinalEdits()">Guardar cambios</button>
        </div>` : ''}
    </div>

    <div class="section-header anchor-target" id="reglas-ruleta" style="margin-top:2rem">
      <span class="section-title"><span class="dot-indicator ruleta"></span>Ruleta de comodines</span>
    </div>
    <details class="rule-card${editing ? ' edit-mode' : ''}" id="ruleta-rule-card">
      <summary><span class="rule-name"><span class="rule-icon-badge ruleta">🎰</span>Todo lo que puede salir${editing?'<span class="rule-edited-badge">✏️ editable</span>':''}</span><span class="rule-summary-right"><span class="rule-chevron">▾</span></span></summary>
      <div class="rule-body">
        <p class="rules-intro" style="margin-bottom:1rem">Esto es todo lo que puede salir al girar la ruleta en Impostor y Fase grupal. Ninguno mueve más de ${Math.max(1, ...COMODINES.map(c => Math.abs(c.delta||1)))} punto${Math.max(1, ...COMODINES.map(c => Math.abs(c.delta||1))) === 1 ? '' : 's'} de diferencia por defecto, pero podés ajustarlo al agregar uno nuevo.</p>
        <div style="display:flex;flex-direction:column;gap:0.5rem">
          ${COMODINES.map(c => `
            <div style="display:flex;align-items:center;gap:0.6rem;padding:0.6rem 0.7rem;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface2)">
              <span style="font-size:20px;flex-shrink:0">${c.emoji}</span>
              <div style="flex:1;min-width:0">
                <div style="font-size:13px;font-weight:800;color:${c.kind === 'bueno' ? 'var(--success)' : 'var(--danger)'}">${c.name}</div>
                <div style="font-size:11.5px;color:var(--muted);line-height:1.4;margin-top:0.1rem">${c.desc}</div>
                <div style="font-size:10px;color:var(--muted);margin-top:0.25rem;text-transform:uppercase;letter-spacing:0.04em">${COMODIN_WHEN_LABEL[c.when] || c.when}</div>
              </div>
              ${editing ? `<button onclick="deleteComodinCatalog('${c.key}')" title="Eliminar" style="padding:0.35rem 0.5rem;border-radius:8px;border:1px solid rgba(255,95,95,0.25);background:transparent;color:var(--danger);cursor:pointer;font-size:12px;flex-shrink:0">✕</button>` : ''}
            </div>`).join('')}
        </div>
        ${editing ? `
          <div style="border-top:0.5px solid var(--border);margin-top:1rem;padding-top:1rem">
            <div class="rule-label" style="margin-top:0">Agregar un comodín nuevo</div>
            <div style="display:flex;flex-direction:column;gap:0.55rem">
              <div style="display:flex;gap:0.5rem">
                <input id="nc-emoji" type="text" placeholder="🎲" maxlength="4" style="width:56px;padding:0.55rem 0.5rem;text-align:center;border-radius:var(--radius);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:16px">
                <input id="nc-name" type="text" placeholder="Nombre del comodín..." style="flex:1;padding:0.55rem 0.75rem;border-radius:var(--radius);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:13px">
              </div>
              <input id="nc-desc" type="text" placeholder="Descripción que se muestra al salir..." style="padding:0.55rem 0.75rem;border-radius:var(--radius);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:13px">
              <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
                <select id="nc-kind" style="flex:1;min-width:110px;padding:0.55rem 0.5rem;border-radius:var(--radius);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:13px">
                  <option value="bueno">✅ Comodín bueno</option>
                  <option value="malo">❌ Comodín malo</option>
                </select>
                <select id="nc-when" style="flex:1;min-width:150px;padding:0.55rem 0.5rem;border-radius:var(--radius);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:13px">
                  <option value="now">Al toque (ya mismo)</option>
                  <option value="target">Le roba puntos a otro</option>
                  <option value="donate">Dona puntos al último</option>
                  <option value="win">En su próxima victoria</option>
                  <option value="bonus">En su próximo bonus</option>
                  <option value="lose">Si pierde la próxima</option>
                </select>
                <input id="nc-delta" type="number" step="1" placeholder="±pts" value="1" style="width:80px;padding:0.55rem 0.5rem;border-radius:var(--radius);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:13px">
              </div>
              <div style="font-size:11px;color:var(--muted)">"Al toque" aplica los puntos ya mismo. "Roba"/"Dona" mueven puntos entre jugadores en el momento. Las otras tres quedan pendientes hasta que se cargue el próximo resultado de esa persona o equipo.</div>
              <button class="btn" style="padding:0.6rem 1rem;background:var(--accent-dim);border-color:var(--accent);color:var(--accent);font-weight:800" onclick="addComodinCatalog()">+ Agregar comodín</button>
            </div>
          </div>
          <div style="margin-top:0.75rem">
            <button class="btn btn-danger" style="width:100%;padding:0.55rem;font-size:12.5px" onclick="resetComodinesConfig()">↩️ Restaurar comodines originales</button>
          </div>` : ''}
      </div>
    </details>
  `;

  const ctrlPanel = document.getElementById('ctrl-panel');
  if (ctrlPanel) {
    ctrlPanel.addEventListener('toggle', () => { _ctrlPanelOpen = ctrlPanel.open; });
  }

  renderF1RosterAdmin();
  initReglasScrollSpy();
}

function initReglasScrollSpy() {
  const wrap = document.getElementById('rules-chips-wrap');
  const chips = Array.from(document.querySelectorAll('#reglas-root .rules-chips .rules-chip'));
  if (!wrap || !chips.length) return;

  if (window._reglasSpyObserver) { window._reglasSpyObserver.disconnect(); }
  if (window._reglasStuckObserver) { window._reglasStuckObserver.disconnect(); }

  const map = new Map();
  chips.forEach(chip => {
    const target = document.querySelector(chip.getAttribute('href'));
    if (target) map.set(target, chip);
  });

  const spyObs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const chip = map.get(entry.target);
      if (!chip || !entry.isIntersecting) return;
      chips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
    });
  }, { rootMargin: '-140px 0px -65% 0px', threshold: 0 });
  map.forEach((chip, target) => spyObs.observe(target));
  window._reglasSpyObserver = spyObs;

  let sentinel = document.getElementById('reglas-chips-sentinel');
  if (!sentinel) {
    sentinel = document.createElement('div');
    sentinel.id = 'reglas-chips-sentinel';
    sentinel.style.cssText = 'height:1px';
  }
  wrap.parentNode.insertBefore(sentinel, wrap);
  const stuckObs = new IntersectionObserver(([entry]) => {
    wrap.classList.toggle('stuck', !entry.isIntersecting);
  }, { threshold: 0 });
  stuckObs.observe(sentinel);
  window._reglasStuckObserver = stuckObs;
}




/* Minutos que dura cada ronda en la cuenta regresiva de la TV. 0 la apaga. */
function setMinutosPorRonda(v) {
  const n = Math.max(0, Math.min(120, Math.round(Number(v) || 0)));
  state.minutosPorRonda = n;
  saveState();
  showToast('⏱', n ? 'La TV va a contar ' + n + ' minutos por ronda' : 'Cuenta regresiva por ronda apagada', true);
}
