/* Impostor — datos y lógica del juego, extraído de velada.html el 13-dic.
   Se carga como script clásico ANTES del resto del panel para que comparta
   los mismos globales (impGame, IMP_WORDS, renderImpostor, etc.). */
const IMP_PAIRS = [
  ['Lugares', 'Playa', 'Pileta'],
  ['Lugares', 'Cine', 'Teatro'],
  ['Lugares', 'Hospital', 'Clínica'],
  ['Lugares', 'Escuela', 'Universidad'],
  ['Lugares', 'Aeropuerto', 'Terminal de micros'],
  ['Lugares', 'Supermercado', 'Kiosco'],
  ['Lugares', 'Bar', 'Boliche'],
  ['Lugares', 'Estadio', 'Cancha de barrio'],
  ['Lugares', 'Museo', 'Galería de arte'],
  ['Lugares', 'Montaña', 'Sierra'],
  ['Lugares', 'Hotel', 'Hostel'],
  ['Lugares', 'Plaza', 'Parque'],
  ['Lugares', 'Biblioteca', 'Librería'],
  ['Lugares', 'Cárcel', 'Comisaría'],
  ['Lugares', 'Iglesia', 'Cementerio'],
  ['Comida', 'Pizza', 'Fugazzeta'],
  ['Comida', 'Asado', 'Parrilla'],
  ['Comida', 'Empanada', 'Tarta'],
  ['Comida', 'Helado', 'Frozen'],
  ['Comida', 'Milanesa', 'Colita de cuadril'],
  ['Comida', 'Mate', 'Café'],
  ['Comida', 'Facturas', 'Medialunas'],
  ['Comida', 'Fernet', 'Gancia'],
  ['Comida', 'Alfajor', 'Chocolate'],
  ['Comida', 'Hamburguesa', 'Pancho'],
  ['Comida', 'Sushi', 'Ceviche'],
  ['Comida', 'Ravioles', 'Ñoquis'],
  ['Comida', 'Dulce de leche', 'Mermelada'],
  ['Comida', 'Choripán', 'Vacío'],
  ['Comida', 'Torta', 'Budín'],
  ['Comida', 'Coca-Cola', 'Pepsi'],
  ['Comida', 'Cerveza', 'Fernet con coca'],
  ['Animales', 'Perro', 'Lobo'],
  ['Animales', 'Gato', 'Tigre'],
  ['Animales', 'Caballo', 'Burro'],
  ['Animales', 'Vaca', 'Toro'],
  ['Animales', 'Delfín', 'Tiburón'],
  ['Animales', 'Águila', 'Halcón'],
  ['Animales', 'Conejo', 'Liebre'],
  ['Animales', 'Mono', 'Gorila'],
  ['Animales', 'Cocodrilo', 'Yacaré'],
  ['Animales', 'Pingüino', 'Pato'],
  ['Animales', 'Abeja', 'Avispa'],
  ['Animales', 'Mariposa', 'Polilla'],
  ['Animales', 'Rana', 'Sapo'],
  ['Animales', 'Oveja', 'Cabra'],
  ['Animales', 'León', 'Puma'],
  ['Objetos', 'Celular', 'Tablet'],
  ['Objetos', 'Heladera', 'Freezer'],
  ['Objetos', 'Lapicera', 'Lápiz'],
  ['Objetos', 'Silla', 'Sillón'],
  ['Objetos', 'Reloj', 'Pulsera'],
  ['Objetos', 'Anteojos', 'Lentes de contacto'],
  ['Objetos', 'Cuchillo', 'Tijera'],
  ['Objetos', 'Mochila', 'Valija'],
  ['Objetos', 'Almohada', 'Almohadón'],
  ['Objetos', 'Auriculares', 'Parlante'],
  ['Objetos', 'Espejo', 'Ventana'],
  ['Objetos', 'Bicicleta', 'Moto'],
  ['Objetos', 'Paraguas', 'Piloto'],
  ['Objetos', 'Remera', 'Camisa'],
  ['Objetos', 'Zapatillas', 'Zapatos'],
  ['Objetos', 'Cama', 'Colchón'],
  ['Objetos', 'Linterna', 'Vela'],
  ['Profesiones', 'Médico', 'Enfermero'],
  ['Profesiones', 'Profesor', 'Maestro'],
  ['Profesiones', 'Policía', 'Bombero'],
  ['Profesiones', 'Cantante', 'Músico'],
  ['Profesiones', 'Actor', 'Presentador'],
  ['Profesiones', 'Piloto', 'Azafata'],
  ['Profesiones', 'Cocinero', 'Mozo'],
  ['Profesiones', 'Abogado', 'Juez'],
  ['Profesiones', 'Arquitecto', 'Ingeniero'],
  ['Profesiones', 'Futbolista', 'Árbitro'],
  ['Profesiones', 'Peluquero', 'Barbero'],
  ['Profesiones', 'Youtuber', 'Streamer'],
  ['Entretenimiento', 'Netflix', 'YouTube'],
  ['Entretenimiento', 'Fútbol', 'Rugby'],
  ['Entretenimiento', 'Tenis', 'Pádel'],
  ['Entretenimiento', 'Playstation', 'Xbox'],
  ['Entretenimiento', 'Truco', 'Chinchón'],
  ['Entretenimiento', 'Mario Kart', 'Mario Party'],
  ['Entretenimiento', 'Guitarra', 'Ukelele'],
  ['Entretenimiento', 'Harry Potter', 'El Señor de los Anillos'],
  ['Entretenimiento', 'Instagram', 'TikTok'],
  ['Entretenimiento', 'WhatsApp', 'Telegram'],
  ['Entretenimiento', 'Boliche', 'Fiesta en casa'],
  ['Entretenimiento', 'Asado con amigos', 'Previa'],
  ['Entretenimiento', 'Cumpleaños', 'Casamiento'],
  ['Entretenimiento', 'Karaoke', 'Recital'],
  ['Entretenimiento', 'Spotify', 'Radio'],
  ['Entretenimiento', 'Básquet', 'Handball'],
  ['Entretenimiento', 'Pelota', 'Pelotita de tenis'],
  ['Naturaleza', 'Río', 'Arroyo'],
  ['Naturaleza', 'Lluvia', 'Llovizna'],
  ['Naturaleza', 'Volcán', 'Géiser'],
  ['Naturaleza', 'Desierto', 'Playa'],
  ['Naturaleza', 'Nieve', 'Granizo'],
  ['Naturaleza', 'Sol', 'Luna'],
  ['Naturaleza', 'Bosque', 'Selva'],
  ['Naturaleza', 'Lago', 'Laguna'],
  ['Naturaleza', 'Terremoto', 'Tsunami'],
  ['Naturaleza', 'Rosa', 'Margarita'],
  ['Naturaleza', 'Fuego', 'Humo'],
  ['Naturaleza', 'Cielo', 'Nube'],
  ['Transporte', 'Colectivo', 'Tren'],
  ['Transporte', 'Avión', 'Helicóptero'],
  ['Transporte', 'Barco', 'Lancha'],
  ['Transporte', 'Taxi', 'Uber'],
  ['Transporte', 'Subte', 'Tranvía'],
  ['Transporte', 'Auto', 'Camioneta'],
  ['Transporte', 'Moto', 'Cuatriciclo'],
  ['Transporte', 'Monopatín', 'Skate'],
  ['Transporte', 'Ruta', 'Autopista'],
  ['Transporte', 'Semáforo', 'Rotonda'],
  ['Cuerpo y ropa', 'Mano', 'Pie'],
  ['Cuerpo y ropa', 'Ojo', 'Oreja'],
  ['Cuerpo y ropa', 'Gorra', 'Sombrero'],
  ['Cuerpo y ropa', 'Bufanda', 'Pañuelo'],
  ['Cuerpo y ropa', 'Campera', 'Abrigo'],
  ['Cuerpo y ropa', 'Medias', 'Guantes'],
  ['Cuerpo y ropa', 'Pelo', 'Barba'],
  ['Cuerpo y ropa', 'Corazón', 'Pulmón'],
  ['Cuerpo y ropa', 'Anillo', 'Pulsera'],
  ['Cuerpo y ropa', 'Pantalón', 'Short'],
  ['Cuerpo y ropa', 'Pijama', 'Camisón'],
  ['Cuerpo y ropa', 'Vestido', 'Pollera'],
  ['Hogar', 'Cocina', 'Comedor'],
  ['Hogar', 'Baño', 'Vestidor'],
  ['Hogar', 'Techo', 'Terraza'],
  ['Hogar', 'Puerta', 'Portón'],
  ['Hogar', 'Escalera', 'Ascensor'],
  ['Hogar', 'Sartén', 'Olla'],
  ['Hogar', 'Plato', 'Fuente'],
  ['Hogar', 'Taza', 'Vaso'],
  ['Hogar', 'Toalla', 'Sábana'],
  ['Hogar', 'Microondas', 'Horno'],
  ['Hogar', 'Televisor', 'Monitor'],
  ['Hogar', 'Jabón', 'Shampoo'],
  ['Hogar', 'Cortina', 'Persiana'],
  ['Hogar', 'Lavarropas', 'Secarropas'],
];

const IMP_WORDS = {
  'Países 🌍': [
    'Argentina','Brasil','Francia','Alemania','Italia','España','Portugal','México',
    'Estados Unidos','Japón','China','India','Australia','Bolivia','Rusia',
    'Reino Unido','Perú','Bélgica','Uruguay','Colombia','Chile','Ecuador',
    'Turquía','Venezuela'
  ],
  'Figuras internacionales 🌐': [
    'Trump','Biden','Obama','Putin','Messi','Milei','Tom Cruise','Leonardo DiCaprio','Bruno Mars',
    'Rihanna','Michael Jackson','Britney Spears',
    'Elon Musk','Bill Gates','Mark Zuckerberg',
    'Shakira','Beyoncé','Taylor Swift','Cristiano Ronaldo','LeBron James',
    'Kanye West','Adele','Lady Gaga','Ed Sheeran','Bad Bunny',
  ],
  'Animales 🐾': [
    'Perro','Gato','León','Tigre','Elefante','Jirafa','Delfín','Tiburón',
    'Pingüino','Cebra','Rinoceronte','Camello','Oso polar','Águila','Loro','Flamenco',
    'Pulpo','Ballena','Tortuga','Serpiente','Murciélago','Zorro','Lobo','Puma',
  ],
  'Comidas 🍕': [
    'Pizza','Empanada','Asado','Milanesa','Hamburguesa','Alfajor','Medialunas',
    'Facturas','Choripán','Dulce de leche','Mate','Fernet','Papas fritas',
    'Helado','Torta frita','Sandwichería','Churrasco'
  ],
  'Películas y series 🎬': [
    'Breaking Bad','Game of Thrones','Friends','Stranger Things','The Office',
    'Avatar','Titanic','El Padrino','Matrix','Toy Story','El Rey León','Forrest Gump',
    'Interestelar','Avengers','Harry Potter','Jurassic Park','Squid Game','La Casa de Papel','Chernobyl',
    'The Last of Us','Euphoria',
],
'Marcas 🏷️': [
    'Coca-Cola','Nike','Adidas','Apple','Samsung','McDonalds',
    'Netflix','Disney','YouTube','TikTok','Instagram','Lamborghini','Toyota','BMW','Mercedes-Benz',
  ],
  'Lugares icónicos 🗺️': [
    'Torre Eiffel','Estatua de la Libertad','Machu Picchu','Central Park','Hollywood',
    'Coliseo Romano','Taj Mahal','Big Ben','Sagrada Familia','Cristo Redentor',
  ],
  'Deportes ⚽': [
    'Fútbol','Básquet','Tenis','Natación','Boxeo','Atletismo','Ciclismo','Golf','Rugby','Vóley',
  ],
  'Otras 🗂️': [
    'Tijeras',
    'Ducha',
    'Celular',
    'Cepillo de Dientes',
    'Lentes de Sol',
    'Almohada',
    'Billetera',
    'Reloj',
    'Audifonos',
    'Playa',
    'Aeroupuerto',
    'Doctor',
    'Bombero',
    'Chef',
    'Plomero',
    'Astronauta',
    'Bartender',
    'Veterinario',
  ],
  'Todas juntas 🎲': [
    'Breaking Bad','Game of Thrones','Friends','Stranger Things','The Office',
    'Avatar','Titanic','El Padrino','Matrix','Toy Story','El Rey León','Forrest Gump',
    'Interestelar','Avengers','Harry Potter','Jurassic Park','Squid Game','La Casa de Papel','Chernobyl',
    'The Last of Us','Euphoria',
    'Trump','Biden','Obama','Putin','Messi','Milei','Tom Cruise','Leonardo DiCaprio','Bruno Mars',
    'Rihanna','Michael Jackson','Britney Spears',
    'Elon Musk','Bill Gates','Mark Zuckerberg',
    'Shakira','Beyoncé','Taylor Swift','Cristiano Ronaldo','LeBron James',
    'Kanye West','Adele','Lady Gaga','Ed Sheeran','Bad Bunny',
    'Argentina','Brasil','Francia','Alemania','Italia','España','Portugal','México',
    'Estados Unidos','Japón','China','India','Australia','Bolivia','Rusia',
    'Reino Unido','Perú','Bélgica','Uruguay','Colombia','Chile','Ecuador',
    'Turquía','Venezuela',
    'Coca-Cola','Nike','Adidas','Apple','Samsung','McDonalds',
    'Netflix','Disney','YouTube','TikTok','Instagram','Lamborghini','Toyota','BMW','Mercedes-Benz',
    'Torre Eiffel','Estatua de la Libertad','Machu Picchu','Central Park','Hollywood',
    'Fútbol','Básquet','Tenis',
    'Cabo Verde',
    'Johnny Deep',
    'Guillermo Franchella',
    'Ricardo Darín',
    'Conejo',
    'Caballo',
    'Café',
    'Chocolate',
    'Pochoclos',
    'Monsters INC',
    'La Bella y la Bestia',
    'Buscando a Nemo',
    'Shrek',
    'La Era del Hielo',
    'Piratas del Caribe',
    'Rápidos y Furiosos',
    'Microsoft',
    'Starbucks',
    'Amazon',
    'Toblerone',
    'Pepsi',
    'VISA',
    'MasterCard',
    'Torre de Pizza',
    'Piramides de Giza',
    'Muralla China',
    'London Eye',
    'Empire State',
    'Cataratas del Iguazu',
    'Vaticano',
    'Times Square',
    'Surf',
    'Tiro con Arco',
    'Esgrima',
    'Criquet',
    'Hockey',
    'Ping Pong',
    'Fútbol Americano',
    'Tijeras',
    'Ducha',
    'Celular',
    'Cepillo de Dientes',
    'Lentes de Sol',
    'Almohada',
    'Billetera',
    'Reloj',
    'Audifonos',
    'Playa',
    'Aeroupuerto',
    'Doctor',
    'Bombero',
    'Chef',
    'Plomero',
    'Astronauta',
    'Bartender',
    'Veterinario',
  ],
};

function defaultImpGame() {
  return {
    phase: 'setup',
    players: [...PLAYERS],
    activeCategory: null,
    activeCategories: [],
    customWords: [],
    customCatWords: {},
    excludedWords: [],
    userCats: [],
    _manageCat: null,
    _manageOpen: false,
    usedWordIndices: [],
    usedWords: [],
    selectedWord: null,
    roundPlayers: [],
    doubleMode: false,
    impostorIdxs: [],
    caughtIdxs: [],
    eliminatedIdxs: [],
    currentCardStep: 0,
    accusedIdx: null,
    failedVotes: 0,
    phoneMode: false,
    wordMode: 'clasico',
    impostorWord: null,
    pairCat: null,
    usedPairs: [],
  };
}

let impGame = defaultImpGame();

function saveImpGame() {
  state.impGame = {
    phase: impGame.phase,
    players: impGame.players,
    activeCategory: impGame.activeCategory,
    activeCategories: impGame.activeCategories,
    customWords: impGame.customWords,
    customCatWords: impGame.customCatWords,
    excludedWords: impGame.excludedWords,
    userCats: impGame.userCats,
    _manageCat: impGame._manageCat,
    _manageOpen: impGame._manageOpen,
    usedWordIndices: impGame.usedWordIndices,
    usedWords: impGame.usedWords || [],
    selectedWord: impGame.selectedWord,
    roundPlayers: impGame.roundPlayers,
    doubleMode: impGame.doubleMode,
    impostorIdxs: impGame.impostorIdxs,
    caughtIdxs: impGame.caughtIdxs,
    eliminatedIdxs: impGame.eliminatedIdxs,
    currentCardStep: impGame.currentCardStep,
    accusedIdx: impGame.accusedIdx,
    failedVotes: impGame.failedVotes || 0,
    phoneMode: !!impGame.phoneMode,
    wordMode: impGame.wordMode || 'clasico',
    impostorWord: impGame.impostorWord || null,
    pairCat: impGame.pairCat || null,
    usedPairs: impGame.usedPairs || [],
  };
  saveState();
  if (window._fbReady) {
    const impWords = {
      customCatWords: impGame.customCatWords || {},
      userCats: impGame.userCats || [],
      customWords: impGame.customWords || [],
      excludedWords: impGame.excludedWords || [],
    };
    window._fbWrite('imp_words', JSON.stringify(impWords));
  }
}

function restoreImpGame() {
  if (state.impGame) {
    impGame = Object.assign(defaultImpGame(), state.impGame);
    const savedCats = Array.isArray(state.impGame.activeCategories)
      ? state.impGame.activeCategories
      : (state.impGame.activeCategory ? [state.impGame.activeCategory] : []);
    const knownCats = new Set([...Object.keys(IMP_WORDS), ...(impGame.userCats || [])]);
    impGame.activeCategories = [...new Set(savedCats.filter(c => knownCats.has(c)))];
    if (impGame.activeCategories.includes('Todas juntas 🎲')) impGame.activeCategories = ['Todas juntas 🎲'];
    impGame.activeCategory = impGame.activeCategories.length === 1 ? impGame.activeCategories[0] : null;
    if (!Array.isArray(impGame.impostorIdxs) || !impGame.impostorIdxs.length) {
      if (typeof state.impGame.impostorIdx === 'number') {
        impGame.impostorIdxs = [state.impGame.impostorIdx];
      } else {
        impGame.impostorIdxs = [];
      }
    }
    if (!Array.isArray(impGame.caughtIdxs)) impGame.caughtIdxs = [];
    if (!Array.isArray(impGame.eliminatedIdxs)) impGame.eliminatedIdxs = [];
    if (!Array.isArray(impGame.usedWords)) {
      impGame.usedWords = []; impGame.usedPairs = [];
      if (Array.isArray(impGame.usedWordIndices) && impGame.usedWordIndices.length) {
        const pool = allImpWords();
        impGame.usedWords = impGame.usedWordIndices
          .map(i => pool[i])
          .filter(Boolean);
      }
    }
    const extras = Array.isArray(impGame.players)
      ? impGame.players.filter(n => !PLAYERS.includes(n))
      : [];
    impGame.players = [...PLAYERS, ...extras];
    if (!['setup','cards','result'].includes(impGame.phase)) impGame.phase = 'setup';
    if (typeof impGame.failedVotes !== 'number') impGame.failedVotes = 0;

    if (Array.isArray(impGame.userCats)) {
      const cleaned = impGame.userCats.filter(c => !IMP_WORDS[c]);
      if (cleaned.length !== impGame.userCats.length) {
        impGame.userCats = cleaned;
        saveImpGame();
      }
    }
  }
}

function renderImpostor() {
  if (impGame.phase === 'cards') renderImpCards();
  else if (impGame.phase === 'result') renderImpResult();
  else renderImpSetup();
  try { renderMiniBoard(); } catch (e) {}
}

function impRoot(html) {
  document.getElementById('imp-root').innerHTML = html;
}

const IMP_AVATAR_PALETTE = ['#c8f060','#f5c842','#60b4f0','#ff9d4d','#c060e8','#4ecb7e','#ff5f5f','#e0e0e0'];
function impAvatarColor(name) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return IMP_AVATAR_PALETTE[h % IMP_AVATAR_PALETTE.length];
}
function impInitials(name) {
  return name.trim().split(/\s+/).slice(0,2).map(w => w[0]).join('').toUpperCase();
}
function impAvatar(name, size) {
  size = size || 40;
  const photo = (typeof getPlayerPhoto === 'function') ? getPlayerPhoto(name) : null;
  if (photo) {
    return `<img src="${photo}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;flex-shrink:0;border:1px solid var(--border2)">`;
  }
  const color = impAvatarColor(name);
  return `<div class="imp-avatar" style="width:${size}px;height:${size}px;background:${color};font-size:${Math.round(size*0.4)}px">${impInitials(name)}</div>`;
}

function allImpWords(catOverride) {
  const TODAS = 'Todas juntas 🎲';
  const cats = catOverride !== undefined
    ? (Array.isArray(catOverride) ? catOverride : [catOverride])
    : (impGame.activeCategories || []);
  const excluded = new Set(impGame.excludedWords || []);
  const custom = impGame.customCatWords || {};
  const pool = [];
  const seen = new Set();
  const add = w => {
    if (!excluded.has(w) && !seen.has(w)) { seen.add(w); pool.push(w); }
  };
  for (const cat of cats) {
    (IMP_WORDS[cat] || []).forEach(add);
    if (cat === TODAS) {
      for (const [name, words] of Object.entries(custom)) {
        if (name !== '➕ Palabras propias') words.forEach(add);
      }
    } else {
      (custom[cat] || []).forEach(add);
    }
  }
  if (!cats.length || cats.includes(TODAS)) (impGame.customWords || []).forEach(add);
  return pool;
}

function categoryAvailability(cat) {
  const pool = allImpWords(cat);
  const used = (impGame.usedWords || []).filter(w => pool.includes(w)).length;
  return { total: pool.length, available: pool.length - used };
}

function refreshCatBadges() {
  document.querySelectorAll('#imp-root .imp-cat-btn').forEach(btn => {
    const cat = btn.getAttribute('data-cat');
    const countEl = btn.querySelector('.imp-cat-count');
    if (!cat || !countEl) return;
    const av = categoryAvailability(cat);
    countEl.textContent = `${av.available}/${av.total}`;
    btn.classList.toggle('exhausted', av.total > 0 && av.available <= 0);
  });
}

function getPastImpostors() {
  const names = new Set();
  (state.impostor.rounds || []).forEach(rd => {
    if (rd.mode === 'doble') (rd.impostorNames || []).forEach(n => names.add(n));
    else if (rd.impostorName) names.add(rd.impostorName);
  });
  return Array.from(names);
}

function pickRandomWord() {
  const pool = allImpWords();
  if (!pool.length) return null;
  if (!Array.isArray(impGame.usedWords)) impGame.usedWords = [];
  const available = pool.filter(w => !impGame.usedWords.includes(w));
  if (!available.length) return null;
  const word = available[Math.floor(Math.random() * available.length)];
  impGame.usedWords.push(word);
  const idx = pool.indexOf(word);
  if (idx !== -1 && !impGame.usedWordIndices.includes(idx)) {
    impGame.usedWordIndices.push(idx);
  }
  return word;
}

function getImpostorScoreboard() {
  const scores = {};
  const impNoPts = (RULES_CONFIG && RULES_CONFIG.impostor) ? RULES_CONFIG.impostor.pts_noDescubierto : 4;
  const impDesPts = (RULES_CONFIG && RULES_CONFIG.impostor) ? RULES_CONFIG.impostor.pts_descubierto : 2;
  state.impostor.rounds.forEach(rd => {
    (rd.players || []).forEach(name => { if (!(name in scores)) scores[name] = 0; });
    if (rd.mode === 'doble') {
      const impostorNames = rd.impostorNames || [];
      const caughtNames = rd.caughtNames || [];
      const escapedNames = rd.escapedNames || impostorNames.filter(n => !caughtNames.includes(n));
      const total = impostorNames.length || 1;
      escapedNames.forEach(n => { scores[n] = (scores[n] || 0) + impNoPts; });
      const crewPts = Math.round(impDesPts * caughtNames.length / total);
      if (crewPts > 0) {
        (rd.players || []).forEach(name => {
          if (!impostorNames.includes(name)) scores[name] = (scores[name] || 0) + crewPts;
        });
      }
    } else if (rd.mode === 'noDescubierto') {
      scores[rd.impostorName] = (scores[rd.impostorName] || 0) + impNoPts;
    } else {
      (rd.players || []).forEach(name => {
        if (name !== rd.impostorName) scores[name] = (scores[name] || 0) + impDesPts;
      });
    }
  });
  return scores;
}

function renderImpHistoryHtml() {
  const rounds = state.impostor.rounds;
  if (!rounds.length) return '';
  const rows = rounds.map((rd, i) => {
    let outcome, impostorLabel;
    if (rd.mode === 'doble') {
      const caughtNames = rd.caughtNames || [];
      const total = (rd.impostorNames || []).length;
      outcome = caughtNames.length === total
        ? `<span class="station-badge done">ambos descubiertos</span>`
        : caughtNames.length === 0
          ? `<span class="station-badge danger">ninguno descubierto</span>`
          : `<span class="station-badge gold">${caughtNames.length}/${total} descubiertos</span>`;
      impostorLabel = `🕵️🕵️ ${(rd.impostorNames || []).join(' y ')}`;
    } else {
      outcome = rd.mode === 'descubierto'
        ? `<span class="station-badge done">descubierto</span>`
        : `<span class="station-badge danger">no descubierto</span>`;
      impostorLabel = `🕵️ ${rd.impostorName}`;
    }
    return `<div class="imp-history-row">
      <span class="imp-history-num">R${i+1}</span>
      <span class="imp-history-word">${rd.word}</span>
      <span class="imp-history-impostor">${impostorLabel}</span>
      <span class="imp-history-outcome">${outcome}</span>
    </div>`;
  }).join('');

  const scores = getImpostorScoreboard();
  const names = Object.keys(scores).sort((a,b) => scores[b] - scores[a]);
  const scoreRows = names.map(n => `
    <div class="imp-history-row" style="border-left-color:var(--gold)">
      <span style="flex:1;font-weight:500">${n}</span>
      <span style="font-weight:700;color:var(--gold)">${scores[n]}</span>
    </div>`).join('');

  return `
    <div class="section-header" style="margin-top:1.5rem">
      <span class="section-title"><span class="dot-indicator impostor"></span>Historial de rondas</span>
    </div>
    <div class="imp-history-card">${rows}</div>
    <div class="section-header" style="margin-top:1.25rem">
      <span class="section-title"><span class="dot-indicator impostor"></span>Puntaje acumulado — Impostor</span>
    </div>
    <div class="imp-history-card">${scoreRows}</div>
  `;
}

function renderImpSetup() {
  impGame.phase = 'setup';
  saveImpGame();
  const cats = [...Object.keys(IMP_WORDS), ...(impGame.userCats||[]).filter(c => !IMP_WORDS[c])];
  const catHtml = cats.map(c => {
    const av = categoryAvailability(c);
    const exhausted = av.total > 0 && av.available <= 0;
    const selected = (impGame.activeCategories || []).includes(c);
    return `<button type="button" onclick="toggleCat(this,'${c}')" data-cat="${c}" aria-pressed="${selected}" class="imp-cat-btn ${selected?'sel':''}${exhausted?' exhausted':''}">
      <span>${c}</span><span class="imp-cat-count">${av.available}/${av.total}</span>
    </button>`;
  }).join('');


  const playerHtml = impGame.players.map((name,i) => `
    <span class="imp-custom-tag">
      ${impAvatar(name, 22)}
      <span>${name}</span>
      <span onclick="triggerPhotoUpload('${name.replace(/'/g,"\\'")}','imp')" style="cursor:pointer;margin-left:6px;opacity:0.6;font-size:12px" title="Agregar/cambiar foto">📷</span>
      <span onclick="removeImpPlayer(${i})" style="cursor:pointer;margin-left:4px;opacity:0.5" title="Quitar jugador">×</span>
    </span>
  `).join('');

  const selectedCats = impGame.activeCategories || [];
  const selectedPool = allImpWords();
  const wordCount = selectedPool.length;
  const usedCount = selectedPool.filter(w => (impGame.usedWords || []).includes(w)).length;
  const availableCount = wordCount - usedCount;
  const poolExhausted = wordCount > 0 && availableCount <= 0;
  const parMode = impGame.wordMode === 'pares';
  const pairsLeft = IMP_PAIRS.filter(p => !(impGame.usedPairs || []).includes(p[1] + '|' + p[2])).length;
  const canStart = parMode ? (impGame.players.length >= 3 && pairsLeft > 0) : ((selectedCats.length > 0 || impGame.customWords.length > 0) && impGame.players.length >= 3 && availableCount > 0);
  const canDouble = impGame.players.length >= 6;
  const doubleToggleHtml = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;padding:0.85rem 1rem;background:var(--surface2);border-radius:var(--radius);margin-bottom:1.5rem;opacity:${canDouble?1:0.55}">
      <div>
        <div style="font-size:13px;font-weight:600">🕵️🕵️ Modo doble impostor</div>
        <div style="font-size:12px;color:var(--muted);margin-top:2px">${canDouble ? 'Dos impostores en la misma ronda, que no se conocen entre sí. Ideal con 7+ jugadores.' : `Necesitás al menos 6 jugadores para activarlo (hay ${impGame.players.length}).`}</div>
      </div>
      <button onclick="toggleDoubleMode()" ${canDouble?'':'disabled'} title="${canDouble ? (impGame.doubleMode?'Desactivar modo doble impostor':'Activar modo doble impostor') : 'Necesitás al menos 6 jugadores'}" class="switch-track ${impGame.doubleMode && canDouble ? 'on danger-on' : ''} ${canDouble ? '' : 'disabled'}">
        <span class="switch-thumb"></span>
      </button>
    </div>
  `;

  const wordModeHtml = `
    <div style="padding:0.85rem 1rem;background:var(--surface2);border-radius:var(--radius);margin-bottom:1rem">
      <div style="font-size:13px;font-weight:600;margin-bottom:.5rem">🎭 Tipo de ronda</div>
      <div style="display:flex;gap:.5rem;flex-wrap:wrap">
        <button class="btn ${impGame.wordMode !== 'pares' ? 'btn-primary' : ''}" onclick="setImpWordMode('clasico')" style="flex:1;min-width:150px">🕵️ Clásico<br><small style="opacity:.75">El impostor no recibe palabra</small></button>
        <button class="btn ${impGame.wordMode === 'pares' ? 'btn-primary' : ''}" onclick="setImpWordMode('pares')" style="flex:1;min-width:150px">👯 Palabras parecidas<br><small style="opacity:.75">El impostor recibe una palabra similar y no sabe que lo es</small></button>
      </div>
    </div>`;

  const phonesToggleHtml = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;padding:0.85rem 1rem;background:var(--surface2);border-radius:var(--radius);margin-bottom:1.5rem">
      <div>
        <div style="font-size:13px;font-weight:600">📱 Cartas en los celulares</div>
        <div style="font-size:12px;color:var(--muted);margin-top:2px">Cada jugador ve su carta en su propio celu (los nombres tienen que coincidir con los de la lista). Sin pasar el dispositivo.</div>
      </div>
      <button onclick="toggleImpPhones()" class="switch-track ${impGame.phoneMode ? 'on' : ''}"><span class="switch-thumb"></span></button>
    </div>`;

  const pastImpostors = getPastImpostors();
  const pastImpostorsHtml = pastImpostors.length ? `
    <div style="font-size:11.5px;color:var(--muted);margin-bottom:1.25rem;display:flex;flex-wrap:wrap;align-items:center;gap:0.4rem 0.5rem">
      <span>🕵️ Ya fueron impostor:</span>
      ${pastImpostors.map(n => `<span class="imp-custom-tag" style="padding:0.25rem 0.6rem;font-size:11px">${n}</span>`).join('')}
    </div>` : '';

  impRoot(`
    <div style="max-width:560px;margin:0 auto;padding:0.5rem 0">
      <div style="font-size:20px;font-weight:700;letter-spacing:-0.5px;margin-bottom:0.25rem">Impostor</div>
      <div style="font-size:13px;color:var(--muted);margin-bottom:1.5rem;line-height:1.6">Todos reciben la misma palabra secreta en su carta, <b style="color:var(--text)">excepto uno</b> que es el impostor y tiene que camuflarse. Si no lo descubren, se repite la votación con la misma palabra hasta que lo encuentren.</div>

      ${impCloseCardHtml()}

      ${pastImpostorsHtml}

      <div style="font-size:11px;font-weight:600;letter-spacing:0.07em;text-transform:uppercase;color:var(--muted);margin-bottom:0.15rem">Categorías de palabras</div>
      <div style="font-size:11px;color:var(--muted);margin-bottom:0.75rem">Elegí una o varias. “Todas juntas” usa el mazo general.</div>
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.5rem">${catHtml}</div>
      <div style="font-size:11px;color:${selectedCats.length ? 'var(--text)' : 'var(--muted)'};margin-bottom:0.8rem">${selectedCats.length ? `${selectedCats.length === 1 ? selectedCats[0] : selectedCats.length + ' categorías seleccionadas'} · ${availableCount} palabras disponibles` : 'Seleccioná las categorías para jugar'}</div>

      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;margin-bottom:1.25rem">
        <div style="font-size:10.5px;color:var(--muted);line-height:1.5">
          💾 El banco de palabras (usadas, propias y categorías creadas) ya queda incluido en el backup de la noche —
          <button onclick="goToBackupPanel()" style="background:none;border:none;padding:0;color:var(--info);text-decoration:underline;cursor:pointer;font-size:inherit;font-family:inherit">Reglas → Panel de control</button>.
        </div>
        ${usedCount > 0
          ? `<button onclick="resetWordPool()" style="flex-shrink:0;padding:0.4rem 0.8rem;border-radius:var(--radius);border:1px solid var(--border2);background:var(--surface);color:var(--muted);cursor:pointer;font-size:12px;font-weight:600;white-space:nowrap;transition:border-color 0.15s,color 0.15s" onmouseover="this.style.borderColor='var(--danger)';this.style.color='var(--danger)'" onmouseout="this.style.borderColor='var(--border2)';this.style.color='var(--muted)'">🔄 Resetear pool</button>`
          : ''
        }
      </div>

      <details class="control-panel" id="imp-bank-panel" style="margin-bottom:1.5rem" ${impGame._manageOpen?'open':''}>
        <summary>
          <span class="control-panel-title">🗂️ Banco de palabras (avanzado)
            <span class="control-panel-sub" style="display:block;font-weight:500">Editar categorías, agregar palabras propias, resetear el pool</span>
          </span>
          <span class="rule-chevron">▾</span>
        </summary>
        <div class="control-panel-body">

          <div>
            <div style="font-size:11px;font-weight:600;letter-spacing:0.05em;color:var(--muted);margin-bottom:0.15rem">Categoría a editar</div>
            <div style="font-size:10.5px;color:var(--muted);margin-bottom:0.6rem">Esto solo agrega o saca palabras del mazo — no es la categoría de esta ronda</div>
            <select id="imp-manage-cat" style="width:100%;padding:0.6rem 0.75rem;border-radius:var(--radius);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:13px" onchange="renderManageWords()">
              ${[...Object.keys(IMP_WORDS), ...(impGame.userCats||[]).filter(c => !IMP_WORDS[c]), '➕ Palabras propias'].map(c=>`<option value="${c}" ${(impGame._manageCat||Object.keys(IMP_WORDS)[0])===c?'selected':''}>${c}</option>`).join('')}
            </select>
          </div>

          <div>
            <div style="font-size:10.5px;color:var(--muted);margin-bottom:0.6rem">Tocá una palabra para sacarla del mazo de esta noche (no se borra, solo se excluye)</div>
            ${(() => {
              const dupCount = getDuplicateWordsInCategory(impGame._manageCat||Object.keys(IMP_WORDS)[0]).size;
              return dupCount
                ? `<div style="font-size:10.5px;color:var(--info);margin:-0.15rem 0 0.6rem;display:flex;align-items:center;gap:5px">🔁 <span>${dupCount} palabra${dupCount===1?'':'s'} cargada${dupCount===1?'':'s'} más de una vez en esta categoría — marcadas en <b>azul</b></span></div>`
                : '';
            })()}
            <div id="imp-manage-words" style="display:flex;flex-wrap:wrap;gap:0.4rem">
              ${renderManageWordsHtml((impGame._manageCat||Object.keys(IMP_WORDS)[0]))}
            </div>
          </div>

          <div style="border-top:0.5px solid var(--border);padding-top:0.85rem">
            <div style="font-size:11px;color:var(--muted);margin-bottom:0.5rem">Agregar palabra a esta categoría</div>
            <div style="display:flex;gap:0.5rem">
              <input id="imp-custom-input" type="text" placeholder="Nueva palabra..." style="flex:1;padding:0.6rem 0.75rem;border-radius:var(--radius);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:13px" onkeydown="if(event.key==='Enter')addCustomWord()">
              <button class="btn btn-primary" style="padding:0.6rem 1rem;white-space:nowrap" onclick="addCustomWord()">Agregar</button>
            </div>
          </div>

        </div>
      </details>

      <div style="font-size:11px;font-weight:600;letter-spacing:0.07em;text-transform:uppercase;color:var(--muted);margin-bottom:0.75rem">Jugadores (se puede sumar invitados de último momento)</div>
      <div style="display:flex;gap:0.5rem;margin-bottom:0.75rem">
        <input id="imp-player-input" type="text" placeholder="Nombre del jugador..." style="flex:1;padding:0.6rem 0.75rem;border-radius:var(--radius);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:13px" onkeydown="if(event.key==='Enter')addImpPlayer()">
        <button class="btn" style="padding:0.6rem 1rem;background:var(--accent-dim);border-color:var(--accent);color:var(--accent);font-weight:800" onclick="addImpPlayer()">Agregar</button>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.5rem">${playerHtml}</div>
      <div style="font-size:12px;color:var(--muted);margin-bottom:1.5rem">${impGame.players.length} jugadores (mínimo 3)</div>

      <div style="font-size:10px;opacity:.45;margin:-.8rem 0 .6rem">Versión 13-dic · Impostor con tipos de ronda</div>
      ${wordModeHtml}
      ${doubleToggleHtml}
      ${phonesToggleHtml}

      <button class="btn btn-primary" style="width:100%;padding:0.875rem;font-size:15px" onclick="startImpGame()" ${canStart?'':'disabled'}>
        ${canStart
          ? (impGame.doubleMode && canDouble ? 'Repartir cartas (2 impostores 🕵️🕵️)' : 'Repartir cartas')
          : poolExhausted
            ? '🔄 Pool agotado — reseteá para continuar'
            : impGame.players.length < 3
              ? 'Necesitás al menos 3 jugadores'
              : 'Elegí una categoría primero'
        }
      </button>

      ${renderImpHistoryHtml()}
    </div>
  `);

  const bankPanel = document.getElementById('imp-bank-panel');
  if (bankPanel) {
    bankPanel.addEventListener('toggle', () => {
      impGame._manageOpen = bankPanel.open;
      saveImpGame();
    });
  }
}

function resetWordPool() {
  impGame.usedWords = []; impGame.usedPairs = [];
  impGame.usedWordIndices = [];
  saveImpGame();
  showToast('🔄', 'Pool de palabras reiniciado', false);
  renderImpSetup();
}

function toggleCat(btn, cat) {
  const TODAS = 'Todas juntas 🎲';
  const selected = impGame.activeCategories || [];
  if (selected.includes(cat)) {
    impGame.activeCategories = selected.filter(c => c !== cat);
  } else if (cat === TODAS) {
    impGame.activeCategories = [TODAS];
  } else {
    impGame.activeCategories = [...selected.filter(c => c !== TODAS), cat];
  }
  impGame.activeCategory = impGame.activeCategories.length === 1 ? impGame.activeCategories[0] : null;
  saveImpGame();
  renderImpSetup();
}

function addCustomWord() {
  const inp = document.getElementById('imp-custom-input');
  const val = inp.value.trim();
  if (!val) return;
  const sel = document.getElementById('imp-manage-cat');
  const selectedCat = sel ? sel.value : null;
  const TODAS = 'Todas juntas 🎲';
  const OTRAS = 'Otras 🗂️';
  const valLow = norm(val);

  let cat = selectedCat;

  if (!cat || cat === '➕ Palabras propias') {
    const detected = detectWordCategory(val);
    cat = detected || OTRAS;
    if (cat === OTRAS) {
      if (!IMP_WORDS[OTRAS]) {
        if (!impGame.userCats) impGame.userCats = [];
        if (!impGame.userCats.includes(OTRAS)) {
          impGame.userCats.push(OTRAS);
        }
      }
    }
  }

  const isBaseWord = IMP_WORDS[cat] && IMP_WORDS[cat].some(w => norm(w) === valLow);
  const isCustomWord = (impGame.customCatWords?.[cat] || []).some(w => norm(w) === valLow);

  if (isBaseWord || isCustomWord) {
    showToast('⚠️', `"${val}" ya está en ${cat}`, false);
    inp.value = '';
    impGame._highlightWord = valLow;
    impGame._manageCat = cat;
    if (sel) sel.value = cat;
    saveImpGame();
    const container = document.getElementById('imp-manage-words');
    if (container) container.innerHTML = renderManageWordsHtml(cat);
    setTimeout(() => {
      impGame._highlightWord = null;
      const c2 = document.getElementById('imp-manage-words');
      if (c2) c2.innerHTML = renderManageWordsHtml(cat);
    }, 2500);
    return;
  }

  if (!impGame.customCatWords) impGame.customCatWords = {};
  if (!impGame.customCatWords[cat]) impGame.customCatWords[cat] = [];
  impGame.customCatWords[cat].push(val);

  if (cat !== TODAS) {
    if (!impGame.customCatWords[TODAS]) impGame.customCatWords[TODAS] = [];
    const todasBase = (IMP_WORDS[TODAS] || []).map(w => norm(w));
    const todasCustom = impGame.customCatWords[TODAS].map(w => norm(w));
    if (!todasBase.includes(valLow) && !todasCustom.includes(valLow)) {
      impGame.customCatWords[TODAS].push(val);
    }
  }

  const catLabel = (selectedCat && selectedCat !== '➕ Palabras propias') ? cat : `${cat} (detectada)`;
  showToast('✓', `"${val}" → ${catLabel}`, false);

  inp.value = '';
  impGame._highlightWord = null;
  impGame._manageCat = cat;
  saveImpGame();
  renderImpSetup();
}

function removeCustomWord(cat, word) {
  const TODAS = 'Todas juntas 🎲';
  if (cat === '➕ Palabras propias') {
    const i = (impGame.customWords || []).indexOf(word);
    if (i !== -1) impGame.customWords.splice(i, 1);
  } else {
    if (impGame.customCatWords && impGame.customCatWords[cat]) {
      const i = impGame.customCatWords[cat].indexOf(word);
      if (i !== -1) impGame.customCatWords[cat].splice(i, 1);
      if ((impGame.userCats||[]).includes(cat) && impGame.customCatWords[cat].length === 0) {
        impGame.userCats = impGame.userCats.filter(c => c !== cat);
        delete impGame.customCatWords[cat];
        impGame.activeCategories = (impGame.activeCategories || []).filter(c => c !== cat);
        impGame.activeCategory = impGame.activeCategories.length === 1 ? impGame.activeCategories[0] : null;
        if (impGame._manageCat === cat) impGame._manageCat = Object.keys(IMP_WORDS)[0];
      }
    }
    if (impGame.customCatWords && impGame.customCatWords[TODAS]) {
      const ti = impGame.customCatWords[TODAS].indexOf(word);
      if (ti !== -1) impGame.customCatWords[TODAS].splice(ti, 1);
    }
  }
  saveImpGame();
  const container = document.getElementById('imp-manage-words');
  if (container) container.innerHTML = renderManageWordsHtml(impGame._manageCat || Object.keys(IMP_WORDS)[0]);
  renderImpSetup();
}

function getDuplicateWordsInCategory(cat) {
  const TODAS = 'Todas juntas 🎲';
  let words;
  if (cat === '➕ Palabras propias') {
    words = impGame.customWords || [];
  } else if (IMP_WORDS[cat]) {
    words = [...IMP_WORDS[cat], ...((impGame.customCatWords && impGame.customCatWords[cat]) || [])];
  } else {
    words = (impGame.customCatWords && impGame.customCatWords[cat]) || [];
  }
  const counts = {};
  words.forEach(w => { const n = norm(w); counts[n] = (counts[n] || 0) + 1; });
  const dups = new Set();
  for (const [n, c] of Object.entries(counts)) if (c > 1) dups.add(n);
  return dups;
}

function renderManageWordsHtml(cat) {
  const excluded = impGame.excludedWords || [];
  const highlight = impGame._highlightWord || null;
  const dupSet = getDuplicateWordsInCategory(cat);

  if (cat === '➕ Palabras propias') {
    const words = impGame.customWords || [];
    if (!words.length) return `<span style="font-size:12px;color:var(--muted);font-style:italic">No hay palabras propias todavía. Agregá una abajo.</span>`;
    return words.map(w => {
      const safeW = w.replace(/\\/g,'\\\\').replace(/'/g,"\\'");
      const isHit = highlight && norm(w) === highlight;
      const isDup = !isHit && dupSet.has(norm(w));
      const border = isHit ? 'var(--gold)' : isDup ? 'var(--info)' : 'var(--accent)';
      const bg = isHit ? 'rgba(245,200,66,0.18)' : isDup ? 'rgba(96,180,240,0.14)' : 'rgba(200,240,96,0.08)';
      const color = isHit ? 'var(--gold)' : isDup ? 'var(--info)' : 'var(--accent)';
      const extra = isHit ? 'box-shadow:0 0 0 2px rgba(245,200,66,0.35)' : '';
      return `<span title="${isDup?'Repetida dentro de esta categoría':''}" style="display:inline-flex;align-items:center;gap:4px;padding:0.35rem 0.6rem;border-radius:99px;border:1px solid ${border};background:${bg};font-size:12px;color:${color};${extra}">${w}${isDup?' 🔁':''}<span onclick="removeCustomWord('➕ Palabras propias','${safeW}')" style="cursor:pointer;opacity:0.6;font-size:14px;line-height:1">×</span></span>`;
    }).join('');
  }

  if (!cat || (!IMP_WORDS[cat] && cat !== '➕ Palabras propias')) {
    const catCustom = (impGame.customCatWords && impGame.customCatWords[cat]) || [];
    if (!catCustom.length) return `<span style="font-size:12px;color:var(--muted);font-style:italic">No hay palabras todavía. Agregá una abajo.</span>`;
    return catCustom.map(w => {
      const safeW = w.replace(/\\/g,'\\\\').replace(/'/g,"\\'");
      const catSafe = cat.replace(/\\/g,'\\\\').replace(/'/g,"\\'");
      const isHit = highlight && norm(w) === highlight;
      const isDup = !isHit && dupSet.has(norm(w));
      const border = isHit ? 'var(--gold)' : isDup ? 'var(--info)' : 'var(--accent)';
      const bg = isHit ? 'rgba(245,200,66,0.18)' : isDup ? 'rgba(96,180,240,0.14)' : 'rgba(200,240,96,0.08)';
      const color = isHit ? 'var(--gold)' : isDup ? 'var(--info)' : 'var(--accent)';
      const extra = isHit ? 'box-shadow:0 0 0 2px rgba(245,200,66,0.35)' : '';
      return `<span title="${isDup?'Repetida dentro de esta categoría':''}" style="display:inline-flex;align-items:center;gap:4px;padding:0.35rem 0.6rem;border-radius:99px;border:1px solid ${border};background:${bg};font-size:12px;color:${color};${extra}">${w}${isDup?' 🔁':''}<span onclick="removeCustomWord('${catSafe}','${safeW}')" style="cursor:pointer;opacity:0.6;font-size:14px;line-height:1">×</span></span>`;
    }).join('');
  }
  const baseWords = IMP_WORDS[cat].map(w => {
    const isExcluded = excluded.includes(w);
    const isHit = highlight && norm(w) === highlight;
    const isDup = !isHit && !isExcluded && dupSet.has(norm(w));
    const safeW = w.replace(/\\/g,'\\\\').replace(/'/g,"\\'");
    let border, bg, color, deco, extra;
    if (isHit) {
      border = 'var(--gold)'; bg = 'rgba(245,200,66,0.18)'; color = 'var(--gold)'; deco = ''; extra = 'box-shadow:0 0 0 2px rgba(245,200,66,0.35);';
    } else if (isExcluded) {
      border = 'var(--danger)'; bg = 'rgba(255,95,95,0.1)'; color = 'var(--danger)'; deco = 'line-through'; extra = '';
    } else if (isDup) {
      border = 'var(--info)'; bg = 'rgba(96,180,240,0.14)'; color = 'var(--info)'; deco = ''; extra = '';
    } else {
      border = 'var(--border2)'; bg = 'var(--surface)'; color = 'var(--text)'; deco = ''; extra = '';
    }
    return `<span onclick="toggleExcludeWord('${safeW}',this)" title="${isDup?'Repetida dentro de esta categoría':''}" style="display:inline-flex;align-items:center;gap:4px;padding:0.35rem 0.6rem;border-radius:99px;border:1px solid ${border};background:${bg};font-size:12px;cursor:pointer;color:${color};text-decoration:${deco};${extra}transition:all 0.15s">${w}${isDup&&!isExcluded?' 🔁':''}${isExcluded?'<span style="font-size:14px;line-height:1">×</span>':''}</span>`;
  });

  const catCustom = (impGame.customCatWords && impGame.customCatWords[cat]) || [];
  const customSpans = catCustom.map(w => {
    const safeW = w.replace(/\\/g,'\\\\').replace(/'/g,"\\'");
    const catSafe = cat.replace(/\\/g,'\\\\').replace(/'/g,"\\'");
    const isHit = highlight && norm(w) === highlight;
    const isDup = !isHit && dupSet.has(norm(w));
    const border = isHit ? 'var(--gold)' : isDup ? 'var(--info)' : 'var(--accent)';
    const bg = isHit ? 'rgba(245,200,66,0.18)' : isDup ? 'rgba(96,180,240,0.14)' : 'rgba(200,240,96,0.08)';
    const color = isHit ? 'var(--gold)' : isDup ? 'var(--info)' : 'var(--accent)';
    const extra = isHit ? 'box-shadow:0 0 0 2px rgba(245,200,66,0.35)' : '';
    return `<span title="${isDup?'Repetida dentro de esta categoría':''}" style="display:inline-flex;align-items:center;gap:4px;padding:0.35rem 0.6rem;border-radius:99px;border:1px solid ${border};background:${bg};font-size:12px;color:${color};${extra}">${w}${isDup?' 🔁':''}<span onclick="removeCustomWord('${catSafe}','${safeW}')" style="cursor:pointer;opacity:0.6;font-size:14px;line-height:1">×</span></span>`;
  });

  return [...baseWords, ...customSpans].join('');
}

function renderManageWords() {
  const sel = document.getElementById('imp-manage-cat');
  if (!sel) return;
  const cat = sel.value;
  impGame._manageCat = cat;
  saveImpGame();
  const container = document.getElementById('imp-manage-words');
  if (container) container.innerHTML = renderManageWordsHtml(cat);
}

function toggleExcludeWord(word, el) {
  if (!impGame.excludedWords) impGame.excludedWords = [];
  const idx = impGame.excludedWords.indexOf(word);
  if (idx === -1) {
    impGame.excludedWords.push(word);
    el.style.border = '1px solid var(--danger)';
    el.style.background = 'rgba(255,95,95,0.1)';
    el.style.color = 'var(--danger)';
    el.style.textDecoration = 'line-through';
    el.innerHTML = word + '<span style="font-size:14px;line-height:1">×</span>';
  } else {
    impGame.excludedWords.splice(idx, 1);
    el.style.border = '1px solid var(--border2)';
    el.style.background = 'var(--surface)';
    el.style.color = 'var(--text)';
    el.style.textDecoration = '';
    el.innerHTML = word;
  }
  saveImpGame();
  refreshCatBadges();
}

function addImpPlayer() {
  const inp = document.getElementById('imp-player-input');
  const val = inp.value.trim();
  if (val && !impGame.players.includes(val)) {
    impGame.players.push(val);
  }
  inp.value = '';
  saveImpGame();
  renderImpSetup();
}

function removeImpPlayer(i) {
  if (impGame.players.length <= 3) {
    alert('Necesitás al menos 3 jugadores para jugar al Impostor.');
    return;
  }
  impGame.players.splice(i, 1);
  if (impGame.players.length < 6) impGame.doubleMode = false;
  saveImpGame();
  renderImpSetup();
}

function toggleDoubleMode() {
  if (impGame.players.length < 6) return;
  impGame.doubleMode = !impGame.doubleMode;
  saveImpGame();
  renderImpSetup();
}

function impWordTxt(rd) {
  return String(rd.word || '—') + (rd.impostorWord ? ` <small style="font-weight:600;opacity:.8">(el impostor tenía “${rd.impostorWord}”)</small>` : '');
}
function setImpWordMode(m) { impGame.wordMode = m; saveImpGame(); renderImpSetup(); }

function beginWordCycle() {
  if (impGame.wordMode === 'pares') {
    if (!Array.isArray(impGame.usedPairs)) impGame.usedPairs = [];
    const avail = IMP_PAIRS.filter(p => !impGame.usedPairs.includes(p[1] + '|' + p[2]));
    if (!avail.length) return 'exhausted';
    const pr = avail[Math.floor(Math.random() * avail.length)];
    impGame.usedPairs.push(pr[1] + '|' + pr[2]);
    const flip = Math.random() < 0.5;
    impGame.selectedWord = flip ? pr[2] : pr[1];
    impGame.impostorWord = flip ? pr[1] : pr[2];
    impGame.pairCat = pr[0];
    impGame.roundPlayers = [...impGame.players];
    const n = impGame.roundPlayers.length;
    const useDouble = !!impGame.doubleMode && n >= 6;
    impGame.impostorIdxs = shuffleArr([...Array(n).keys()]).slice(0, useDouble ? 2 : 1);
    impGame.caughtIdxs = []; impGame.eliminatedIdxs = []; impGame.failedVotes = 0;
    impGame.currentCardStep = 0; impGame.accusedIdx = null; impGame.phase = 'cards';
    return true;
  }
  impGame.impostorWord = null; impGame.pairCat = null;
  const pool = allImpWords();
  if (!pool.length) return false;
  if (!Array.isArray(impGame.usedWords)) impGame.usedWords = [];
  const available = pool.filter(w => !impGame.usedWords.includes(w));
  if (!available.length) return 'exhausted';
  impGame.roundPlayers = [...impGame.players];
  impGame.selectedWord = pickRandomWord();
  if (!impGame.selectedWord) return 'exhausted';
  const n = impGame.roundPlayers.length;
  const useDouble = !!impGame.doubleMode && n >= 6;
  const impostorCount = useDouble ? 2 : 1;
  impGame.impostorIdxs = shuffleArr([...Array(n).keys()]).slice(0, impostorCount);
  impGame.caughtIdxs = [];
  impGame.eliminatedIdxs = [];
  impGame.failedVotes = 0;
  impGame.currentCardStep = 0;
  impGame.accusedIdx = null;
  impGame.phase = 'cards';
  return true;
}

let _impRondaId = null, _impAckTimer = null;
function toggleImpPhones() { impGame.phoneMode = !impGame.phoneMode; saveImpGame(); renderImpSetup(); }

function impPublishRound() {
  if (typeof window._fbWrite !== 'function') return false;
  const roles = {};
  impGame.roundPlayers.forEach((n, i) => {
    roles[n] = impGame.impostorIdxs.includes(i)
      ? (impGame.impostorWord ? { r: 'p', w: impGame.impostorWord } : { r: 'i', d: impGame.impostorIdxs.length > 1 })
      : { r: 'p', w: impGame.selectedWord };
  });
  _impRondaId = Date.now();
  let hint = null; try { hint = getImpCategoryHint(); } catch (e) {}
  window._fbWrite('impRonda', JSON.stringify({ id: _impRondaId, estado: 'activa', hint: hint, roles: roles }));
  window._fbWrite('impAck', JSON.stringify({ id: _impRondaId, vistos: {} }));
  return true;
}

function impClearRound() {
  clearInterval(_impAckTimer); _impAckTimer = null;
  if (_impRondaId && typeof window._fbWrite === 'function') {
    window._fbWrite('impRonda', JSON.stringify({ id: _impRondaId, estado: 'cerrada' }));
  }
  _impRondaId = null;
}

function renderImpPhones() {
  const total = impGame.roundPlayers.length;
  const draw = (vistos) => {
    const root = document.getElementById('imp-phones-list'); if (!root) return;
    root.innerHTML = impGame.roundPlayers.map(n => `<div style="display:flex;align-items:center;gap:.6rem;padding:.55rem .8rem;border-radius:12px;background:var(--surface2)">${impAvatar(n, 28)}<span style="flex:1;font-weight:600">${n}</span><span>${vistos[n] ? '✅ la vio' : '⏳'}</span></div>`).join('');
    const c = document.getElementById('imp-phones-count'); if (c) c.textContent = Object.keys(vistos).filter(k => impGame.roundPlayers.includes(k)).length + ' de ' + total + ' vieron su carta';
  };
  impRoot(`
    <div style="max-width:460px;margin:0 auto;padding:.5rem 0;text-align:center">
      <div style="font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin-bottom:.5rem">📱 Cartas en los celulares</div>
      ${(() => { const h = getImpCategoryHint(); return h ? `<div style="margin:.6rem 0"><span class="score-pill draw">Categoría: ${h}</span></div>` : ''; })()}
      <p style="color:var(--muted);font-size:13px;margin:.6rem 0 1rem">Cada jugador abre <b>La Velada</b> en su celu y toca "Mi carta". Cuando todos la vieron, arrancá.</p>
      <div id="imp-phones-count" style="font-weight:800;margin-bottom:.8rem">0 de ${total} vieron su carta</div>
      <div id="imp-phones-list" style="display:flex;flex-direction:column;gap:.4rem;margin-bottom:1.2rem"></div>
      <button class="btn btn-primary" style="width:100%;padding:.875rem;font-size:14px;background:var(--gold);border-color:var(--gold);color:#111" onclick="impPhonesGo()">🎉 ¡Arrancar el juego!</button>
      <button class="btn" style="width:100%;margin-top:.6rem" onclick="impPhonesFallback()">Mostrar las cartas en este dispositivo (pasarlo)</button>
    </div>`);
  draw({});
  clearInterval(_impAckTimer);
  _impAckTimer = setInterval(() => {
    if (impGame.phase !== 'cards' || !document.getElementById('imp-phones-list')) { clearInterval(_impAckTimer); return; }
    Promise.resolve(window._fbRead('impAck')).then(d => { if (!d) return; const o = JSON.parse(d); if (o && o.id === _impRondaId) draw(o.vistos || {}); }).catch(() => {});
  }, 2500);
}
async function impPhonesGo() {
  const el = document.getElementById('imp-phones-count');
  if (el && /^(\d+) de (\d+)/.test(el.textContent)) { const m = el.textContent.match(/^(\d+) de (\d+)/); if (+m[1] < +m[2] && !await confirmar('Faltan jugadores por ver su carta. ¿Arrancar igual?')) return; }
  clearInterval(_impAckTimer); goToVoting();
}
function impPhonesFallback() { impClearRound(); impGame.phoneMode = false; saveImpGame(); impGame._tmpPhone = true; renderImpCards(); }

function startImpGame() {
  if (impGame.players.length < 3) return;
  const result = beginWordCycle();
  if (!result) return;
  if (result === 'exhausted') { renderImpSetup(); return; }
  saveImpGame();
  if (impGame.phoneMode && impPublishRound()) { renderImpPhones(); return; }
  renderImpCards();
}

function continueSameRound() {
  document.querySelectorAll('.cover-overlay').forEach(e => e.remove());
  impGame.accusedIdx = null;
  impGame.phase = 'result';
  saveImpGame();
  renderImpResult();
}

function impEligiblePhases() {
  try { return getPhases().filter(p => p.id !== 'f1'); } catch (e) { return []; }
}
function impPhaseOn(id) { return RoundPlan.impostorOn(state, id); }
function impPhaseClosed(id) {
  if (id === 'f2' && state.impostorManualResult && Object.keys(state.specialOverride || {}).length) return { manual: true };
  return RoundPlan.impostorClosed(state, id);
}
function impPhaseRounds(id) {
  return ((state.impostor && state.impostor.rounds) || []).filter(r => (r.phase || 'f2') === id).length;
}
function impPlayingPhase() {
  const on = impEligiblePhases().filter(p => impPhaseOn(p.id));
  if (!on.length) return null;
  if (state.impostorPhase && on.some(p => p.id === state.impostorPhase)) return state.impostorPhase;
  return (on.find(p => !impPhaseClosed(p.id)) || on[0]).id;
}
function impPhaseLabel(id) {
  let nombre = id === 'f2' ? 'Fase grupal' : id, num = 0;
  try { const ph = phaseById(id); if (ph && ph.nombre) nombre = ph.nombre; } catch (e) {}
  if (id === 'f2') { try { num = (typeof commonRoundNumber === 'function') ? commonRoundNumber('impostor') : 0; } catch (e) {} }
  return { nombre, num };
}
function impTabFor(id) { return id === 'f2' ? 'fase2' : 'fx-' + id; }
function impClosedMap() {
  let c = state.impostorClosed;
  if (c && typeof c.ts === 'number') c = { f2: c };
  if (!c || typeof c !== 'object') c = {};
  state.impostorClosed = c;
  return c;
}
function impRefreshAll() {
  try { renderImpostor(); } catch (e) {}
  try { renderFase2(); } catch (e) {}
  try { if (window.FasesExtra) FasesExtra.render(); } catch (e) {}
  try { if (typeof renderReglas === 'function') renderReglas(); } catch (e) {}
  try { if (typeof renderFinal === 'function') renderFinal(); } catch (e) {}
}
function impCloseCardHtml() {
  const phases = impEligiblePhases();
  const playing = impPlayingPhase();
  const nOn = phases.filter(p => impPhaseOn(p.id)).length;
  const rows = phases.map(p => {
    const on = impPhaseOn(p.id), lab = impPhaseLabel(p.id);
    const played = impPhaseRounds(p.id), closed = impPhaseClosed(p.id);
    let right = '';
    if (on) {
      const where = lab.num ? ` (Ronda ${lab.num})` : '';
      right = closed
        ? `<span style="font-size:12px;color:var(--success)">✓ Cargado${where}</span>` +
          (closed.manual ? '' : ` <button class="btn btn-ghost" style="font-size:11px;padding:0.3rem 0.6rem" onclick="reopenImpostor('${p.id}')">Reabrir</button>`)
        : `<button class="btn btn-primary" style="font-size:12px;padding:0.4rem 0.8rem" onclick="closeImpostorInPhase('${p.id}')" ${played?'':'disabled'}>🏁 Terminar y cargar</button>`;
    }
    const playingChip = (on && nOn > 1)
      ? `<button type="button" onclick="setImpostorPlayingPhase('${p.id}')" class="imp-cat-btn ${playing===p.id?'sel':''}" style="padding:0.2rem 0.6rem;font-size:11px">${playing===p.id?'● Jugando acá':'Jugar acá'}</button>`
      : '';
    return `<div style="display:flex;align-items:center;justify-content:space-between;gap:0.6rem;flex-wrap:wrap;padding:0.55rem 0;border-top:0.5px solid var(--border)">
      <label style="display:flex;align-items:center;gap:0.5rem;font-size:13px;cursor:pointer">
        <input type="checkbox" ${on?'checked':''} onchange="setImpostorInPhase('${p.id}',this.checked)">
        <span>${p.emoji || ''} ${lab.nombre}</span>
        ${on ? `<span style="font-size:11px;color:var(--muted)">${played} ronda${played===1?'':'s'}</span>` : ''}
      </label>
      <span style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap">${playingChip}${right}</span>
    </div>`;
  }).join('');
  const sub = nOn
    ? (nOn > 1 ? `Se juega en ${nOn} fases. Elegí en cuál estás jugando y cargá cada una al terminar.` : 'Al terminar de jugar, cargá el resultado en la fase.')
    : 'Ninguna fase incluye el Impostor todavía. Tildá en cuáles se juega.';
  return `<div class="card" style="padding:0.85rem 1rem;margin-bottom:1.25rem">
    <div style="font-size:13px;font-weight:600">🕵️ El Impostor en las fases</div>
    <div style="font-size:12px;color:var(--muted);margin:2px 0 0.5rem">${sub}</div>
    ${rows || '<div style="font-size:12px;color:var(--muted)">No hay fases.</div>'}
  </div>`;
}
async function setImpostorInPhase(id, on) {
  const ph = phaseById(id); if (!ph) return;
  if (!on && (impPhaseRounds(id) > 0 || RoundPlan.impostorClosed(state, id))) {
    if (!await confirmar('Esta fase ya tiene rondas de Impostor jugadas. Si la sacás, deja de aparecer el Impostor en su fixture (los puntos ya jugados se mantienen en el ranking individual). ¿Seguir?')) { renderImpostor(); return; }
  }
  ph.impostor = !!on;
  if (!on) {
    const m = impClosedMap(); delete m[id];
    if (state.impostorPhase === id) state.impostorPhase = null;
    if (id === 'f2' && state.activeCommonRound && state.activeCommonRound.id === 'impostor') state.activeCommonRound = null;
  }
  saveState();
  impRefreshAll();
  showToast('🕵️', `Impostor ${on ? 'incluido en' : 'quitado de'} ${impPhaseLabel(id).nombre}`, false);
}
function setImpostorPlayingPhase(id) {
  state.impostorPhase = id; saveState(); renderImpostor();
}
async function closeImpostorInPhase(pid) {
  document.querySelectorAll('.cover-overlay').forEach(e => e.remove());
  pid = (typeof pid === 'string' && pid) ? pid : impPlayingPhase();
  if (!pid) { showToast('⚠️', 'Ninguna fase incluye el Impostor. Tildá una en la pantalla del Impostor.', false); return; }
  const played = impPhaseRounds(pid);
  if (!played) { showToast('⚠️', 'Todavía no se jugó ninguna ronda de Impostor en esa fase', false); return; }
  if (impGame.phase === 'cards' || impGame.phase === 'result') {
    if (!await confirmar('Hay una ronda en curso que todavía no se registró. Si seguís, esa ronda NO cuenta. ¿Terminar igual?')) return;
    impGame.phase = 'setup'; impGame.accusedIdx = null; try { impClearRound(); } catch (e) {} saveImpGame();
  }
  const lab = impPhaseLabel(pid);
  impClosedMap()[pid] = { ts: Date.now(), rounds: played };
  if (pid === 'f2' && state.activeCommonRound && state.activeCommonRound.id === 'impostor') state.activeCommonRound = null;
  saveState();
  impRefreshAll();
  showToast('✓', `Impostor cargado en ${lab.nombre}${lab.num ? ' (Ronda ' + lab.num + ')' : ''}`, true);
  goTab(impTabFor(pid));
}
function reopenImpostor(pid) {
  delete impClosedMap()[pid];
  saveState();
  impRefreshAll();
  showToast('↩️', 'Impostor reabierto', false);
}

function goToImpSetup() {
  try { impClearRound(); } catch (e) {}
  document.querySelectorAll('.cover-overlay').forEach(e => e.remove());
  impGame.phase = 'setup';
  saveImpGame();
  renderImpSetup();
}

function renderImpCards() {
  const step = impGame.currentCardStep;
  const total = impGame.roundPlayers.length;
  const currentName = impGame.roundPlayers[step];

  const dots = Array.from({length: total}, (_,i) =>
    `<div class="dot ${i < step ? 'done' : i === step ? 'current' : ''}"></div>`
  ).join('');

  impRoot(`
    <div style="max-width:460px;margin:0 auto;padding:0.5rem 0;text-align:center">
      <div style="font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:var(--muted);margin-bottom:0.5rem">Carta ${step+1} de ${total}</div>
      <div class="progress-dots" style="justify-content:center;flex-wrap:wrap">${dots}</div>
      ${(() => {
        const hint = getImpCategoryHint();
        return hint ? `<div style="margin-top:0.85rem"><span class="score-pill draw">Categoría: ${hint}</span></div>` : '';
      })()}

      <div style="display:flex;align-items:center;justify-content:center;gap:0.6rem;margin:1.5rem 0 0.4rem">
        ${impAvatar(currentName, 34)}
        <div style="font-size:14px;color:var(--muted);text-align:left">Pasá el dispositivo a<br><b style="color:var(--text);font-size:15px">${currentName}</b></div>
      </div>
      <div style="font-size:12.5px;color:var(--muted);margin-bottom:1.75rem">🔒 Mirá tu carta en privado, sin que nadie vea</div>

      <div class="imp-card-stage" id="imp-card-stage">
        <div class="imp-card-flipper" id="imp-card-flipper">
          <div class="imp-card-face imp-card-back" onclick="flipCard()" id="imp-card-back">
            <div class="imp-card-back-ring">🕵️</div>
            <div style="font-size:15px;font-weight:700;margin-bottom:0.25rem">Tu carta</div>
            <div style="font-size:12px;color:var(--muted)">Tocá para revelar</div>
          </div>
          <div class="imp-card-face imp-card-front" id="imp-card-front"></div>
        </div>
      </div>

      <div id="imp-card-next" style="display:none;margin-top:1.75rem">
        ${step < total - 1
          ? `<button class="btn btn-primary" style="width:100%;padding:0.875rem;font-size:14px" onclick="nextCard()">Siguiente jugador →</button>`
          : `<button class="btn btn-primary" style="width:100%;padding:0.875rem;font-size:14px;background:var(--gold);border-color:var(--gold);color:#111" onclick="goToVoting()">🎉 ¡Arrancar el juego!</button>`
        }
      </div>
    </div>
  `);
}

function flipCard() {
  const step = impGame.currentCardStep;
  const isImpostor = impGame.impostorIdxs.includes(step);
  const isDouble = impGame.impostorIdxs.length > 1;
  const word = impGame.selectedWord;

  const flipperEl = document.getElementById('imp-card-flipper');
  const frontEl = document.getElementById('imp-card-front');
  if (!flipperEl || !frontEl) return;

  const impostorDesc = isDouble
    ? 'Sos uno de los 2 impostores. No sabés la palabra ni quién es el otro. Escuchá, camuflate y que no los descubran a los dos.'
    : 'No sabés la palabra. Escuchá, camuflate y no te descubran.';

  const shownImp = isImpostor && !impGame.impostorWord;
  frontEl.className = `imp-card-face imp-card-front ${shownImp ? 'imp-card-impostor' : 'imp-card-word'}`;
  frontEl.innerHTML = `
    <div class="imp-card-role-icon">${shownImp ? '🕵️' : '🔎'}</div>
    <div style="font-size:11px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:0.75rem;opacity:0.7">${shownImp ? 'Tu rol' : 'Palabra secreta'}</div>
    <div style="font-size:${shownImp ? '24px' : '30px'};font-weight:800;letter-spacing:-0.5px;margin-bottom:0.5rem;word-break:break-word">${shownImp ? 'IMPOSTOR' : (isImpostor ? impGame.impostorWord : word)}</div>
    <div style="font-size:12px;opacity:0.7;line-height:1.5">${shownImp ? impostorDesc : 'Esta es tu palabra. Dá pistas sin decirla directamente.'}</div>
  `;

  flipperEl.classList.add('flipped');
  document.getElementById('imp-card-next').style.display = '';
}

function nextCard() {
  impGame.currentCardStep++;
  saveImpGame();
  renderImpCards();
}

function getImpCategoryHint() {
  if (impGame.wordMode === 'pares' && impGame.pairCat) return impGame.pairCat;
  const w = impGame.selectedWord;
  const TODAS = 'Todas juntas 🎲';
  const selected = (impGame.activeCategories || []).filter(c => c !== TODAS);
  let hint = selected.length === 1 ? selected[0] : null;
  if (!hint && w) {
    hint = selected.find(cat => (IMP_WORDS[cat] || []).includes(w) || (impGame.customCatWords[cat] || []).includes(w)) || null;
  }
  if (!hint && w) {
    for (const [cat, words] of Object.entries(IMP_WORDS)) {
      if (cat === TODAS) continue;
      if (words.includes(w)) { hint = cat; break; }
    }
    if (!hint) hint = detectWordCategory(w);
  }
  return hint;
}

function goToVoting() {
  impGame.phase = 'result';
  saveImpGame();
  const eliminatedForRoulette = impGame.eliminatedIdxs || [];
  const players = impGame.roundPlayers.filter((_, i) => !eliminatedForRoulette.includes(i));
  const winnerIdx = Math.floor(Math.random() * players.length);

  const cover = document.createElement('div');
  cover.className = 'cover-overlay tint-gold';
  cover.innerHTML = `
    <div class="cover-icon">🎲</div>
    <div class="cover-title">¡Todos tienen su carta!</div>
    <div class="cover-sub" style="margin-bottom:0.4rem">¿Quién arranca con la primera pista?</div>
    ${(() => {
      const hint = getImpCategoryHint();
      return hint
        ? `<div style="margin-bottom:0.9rem"><span class="score-pill draw">Categoría: ${hint}</span></div>`
        : '<div style="margin-bottom:0.9rem"></div>';
    })()}
    <div class="roulette-strip-wrap" id="roulette-wrap">
      <div class="roulette-pointer"></div>
      <div class="roulette-strip" id="roulette-strip"></div>
    </div>
    <div id="roulette-result" style="font-size:22px;font-weight:700;color:var(--gold);margin:1rem 0 0.25rem;min-height:34px;letter-spacing:-0.5px"></div>
    <div id="roulette-sub" style="font-size:13px;color:var(--muted);margin-bottom:1.75rem;min-height:20px"></div>
    <button class="btn btn-primary" id="roulette-btn" style="padding:0.875rem 2.5rem;font-size:15px;opacity:0;transition:opacity 0.4s" disabled onclick="this.parentElement.remove();renderImpResult()">Ir a la votación →</button>
  `;
  document.body.appendChild(cover);

  requestAnimationFrame(() => {
    const strip = document.getElementById('roulette-strip');
    const wrap  = document.getElementById('roulette-wrap');
    if (!strip || !wrap) return;

    const COPIES = 28;
    for (let c = 0; c < COPIES; c++) {
      players.forEach((p, i) => {
        const el = document.createElement('div');
        el.className = 'roulette-item';
        el.innerHTML = impAvatar(p, 22) + `<span>${p.split(' ')[0]}</span>`;
        el.dataset.playerIdx = i;
        strip.appendChild(el);
      });
    }

    requestAnimationFrame(() => {
      const allItems = Array.from(strip.children);
      if (!allItems.length) return;

      const itemWidths = allItems.map(el => el.getBoundingClientRect().width);
      const offsets = [];
      let acc = 0;
      for (let i = 0; i < itemWidths.length; i++) {
        offsets.push(acc);
        acc += itemWidths[i];
      }

      const wrapRect = wrap.getBoundingClientRect();
      const wrapCenter = wrapRect.width / 2;

      const copyW = players.reduce((s, _, i) => s + itemWidths[i], 0);

      const targetCopy = COPIES - 3;
      const targetAbsIdx = targetCopy * players.length + winnerIdx;
      const targetItemLeft = offsets[targetAbsIdx];
      const targetItemW = itemWidths[targetAbsIdx];
      const targetX = -(targetItemLeft + targetItemW / 2 - wrapCenter);

      const startCopy = 2;
      const startAbsIdx = startCopy * players.length + winnerIdx;
      const startItemLeft = offsets[startAbsIdx];
      const startItemW = itemWidths[startAbsIdx];
      const startX = -(startItemLeft + startItemW / 2 - wrapCenter);

      strip.style.transform = 'translateX(' + startX + 'px)';

      const duration = 3400;
      let startTime = null;

      function easeOutQuart(t) { return 1 - Math.pow(1 - t, 4); }

      function tick(ts) {
        if (!startTime) startTime = ts;
        const elapsed = ts - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = easeOutQuart(progress);
        const currentX = startX + (targetX - startX) * eased;
        strip.style.transform = 'translateX(' + currentX + 'px)';

        const wrapLeft = wrap.getBoundingClientRect().left;
        const centerAbs = wrapLeft + wrapCenter;
        allItems.forEach(el => {
          const r = el.getBoundingClientRect();
          const elCenter = r.left + r.width / 2;
          el.classList.toggle('winner', Math.abs(elCenter - centerAbs) < r.width / 2);
        });

        if (progress < 1) {
          requestAnimationFrame(tick);
        } else {
          const wrapL = wrap.getBoundingClientRect().left;
          const cAbs = wrapL + wrapCenter;
          let centeredEl = null, minDist = Infinity;
          allItems.forEach(el => {
            const r = el.getBoundingClientRect();
            const dist = Math.abs(r.left + r.width / 2 - cAbs);
            if (dist < minDist) { minDist = dist; centeredEl = el; }
          });
          const actualWinner = centeredEl ? (centeredEl.querySelector('span')?.textContent || centeredEl.textContent) : players[winnerIdx].split(' ')[0];

          const resultEl = document.getElementById('roulette-result');
          const subEl    = document.getElementById('roulette-sub');
          const btn      = document.getElementById('roulette-btn');
          if (resultEl) resultEl.textContent = actualWinner + ' arranca primero 🎙️';
          if (subEl)    subEl.textContent    = 'Que dé la primera pista sin decir la palabra';
          if (btn)      { btn.style.opacity = '1'; btn.disabled = false; }
        }
      }

      setTimeout(() => requestAnimationFrame(tick), 250);
    });
  });
}

function impMaxVotes(n) {
  return Math.max(2, Math.round((n || 0) / 3));
}

function renderImpResult() {
  impGame.phase = 'result';
  saveImpGame();
  const acc = impGame.accusedIdx;
  const caught = impGame.caughtIdxs || [];
  const eliminated = impGame.eliminatedIdxs || [];
  const totalImpostors = impGame.impostorIdxs.length;

  const btnHtml = impGame.roundPlayers.map((n,i) => {
    if (eliminated.includes(i)) return '';
    return `<button class="vote-player-btn ${acc===i?'sel':''}" onclick="accuseCardPlayer(${i})">${impAvatar(n, 40)}<span>${n.split(' ')[0]}</span></button>`;
  }).join('');

  const maxVotes = impMaxVotes(impGame.roundPlayers.length);
  const usedVotes = impGame.failedVotes || 0;
  const remainingVotes = maxVotes - usedVotes;
  const votesNote = `<span class="score-pill ${remainingVotes<=1?'lose':'bonus'}" style="${remainingVotes<=1?'color:var(--danger);background:rgba(255,95,95,0.12)':''}">🎯 ${remainingVotes} oportunidad${remainingVotes===1?'':'es'} de ${maxVotes}</span>`;
  const caughtNote = caught.length
    ? `<span class="score-pill win">✅ Ya cayeron: ${caught.map(i=>impGame.roundPlayers[i].split(' ')[0]).join(' y ')}${totalImpostors - caught.length === 1 ? ' · queda 1 escondido' : ` · quedan ${totalImpostors - caught.length}`}</span>`
    : '';
  const doubleNote = (totalImpostors > 1 && !caught.length)
    ? `<span class="score-pill bonus">🕵️🕵️ Doble impostor — hay 2 escondidos</span>`
    : '';

  impRoot(`
    <div style="max-width:480px;margin:0 auto;padding:0.5rem 0">
      <div style="font-size:20px;font-weight:700;letter-spacing:-0.5px;margin-bottom:0.25rem">Votación 🗳️</div>
      <div style="font-size:13px;color:var(--muted);margin-bottom:0.75rem">¿Quién creen que es el impostor?</div>
      <div style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:1rem">${votesNote}${doubleNote}${caughtNote}</div>
      <div class="result-vote-grid">${btnHtml}</div>
      <button class="btn btn-primary" style="width:100%;padding:0.875rem;font-size:15px;margin-top:0.75rem" onclick="confirmVote()" ${acc!==null?'':'disabled'}>
        ✅ Confirmar elección
      </button>
      <button class="btn btn-ghost" style="width:100%;margin-top:0.5rem;font-size:12px" onclick="finalizeImpGame('noDescubierto')">🏳️ Rendirse — el impostor gana</button>
    </div>
  `);
}

function accuseCardPlayer(i) {
  impGame.accusedIdx = i;
  saveImpGame();
  renderImpResult();
}

function confirmVote() {
  if (impGame.accusedIdx === null) return;
  revealImpResult();
}

function keepPlaying() {
  document.querySelectorAll('.cover-overlay').forEach(e => e.remove());
  impGame.accusedIdx = null;
  saveImpGame();
  renderImpResult();
}

function revealImpResult() {
  document.querySelectorAll('.cover-overlay').forEach(e => e.remove());
  if (impGame.accusedIdx === null) return;
  const acc = impGame.accusedIdx;
  const word = impGame.selectedWord;
  const accName = impGame.roundPlayers[acc];
  const isImpostor = impGame.impostorIdxs.includes(acc);
  const totalImpostors = impGame.impostorIdxs.length;

  if (isImpostor) {
    if (!impGame.caughtIdxs.includes(acc)) impGame.caughtIdxs.push(acc);
    if (!impGame.eliminatedIdxs.includes(acc)) impGame.eliminatedIdxs.push(acc);
    const remaining = impGame.impostorIdxs.filter(i => !impGame.caughtIdxs.includes(i));
    saveImpGame();

    if (remaining.length === 0) {
      const roundNum = (state.impostor.rounds || []).length + 1;
      const cover = document.createElement('div');
      cover.className = 'cover-overlay tint-success';
      cover.innerHTML = `
        <div class="cover-icon">🎉</div>
        <span class="score-pill draw" style="margin-bottom:0.75rem">Ronda ${roundNum}</span>
        <div class="cover-title">¡${totalImpostors>1 ? 'Impostores descubiertos' : 'Impostor descubierto'}!</div>
        <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.5rem">${impAvatar(accName, 32)}<div class="cover-sub" style="margin:0"><b>${accName}</b> era ${totalImpostors>1?'uno de los impostores':'el impostor'}.</div></div>
        <div style="font-size:14px;color:var(--muted);margin:0.5rem 0 2rem">La palabra era <b style="color:var(--accent);font-size:18px">${word}</b>${impGame.impostorWord ? ` <small>(el impostor tenía “${impGame.impostorWord}”)</small>` : ''}</div>
        <button class="btn btn-primary" style="padding:0.875rem 1.75rem;font-size:14px" onclick="finalizeImpGame('descubierto')">
          Registrar → ${RULES_CONFIG.impostor.pts_descubierto} pts para cada jugador (excepto ${totalImpostors>1?'los impostores':'el impostor'})
        </button>
      `;
      document.body.appendChild(cover);
    } else {
      const cover = document.createElement('div');
      cover.className = 'cover-overlay tint-gold';
      cover.innerHTML = `
        <div class="cover-icon">🕵️‍♂️</div>
        <div class="cover-title">¡Encontraron a un impostor!</div>
        <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:2rem">${impAvatar(accName, 32)}<div class="cover-sub" style="margin:0"><b>${accName}</b> era impostor. Todavía queda ${remaining.length === 1 ? '1 impostor más' : remaining.length + ' impostores más'} escondido${remaining.length>1?'s':''}.</div></div>
        <button class="btn btn-primary" style="padding:0.875rem 1.75rem;font-size:14px" onclick="document.querySelectorAll('.cover-overlay').forEach(e=>e.remove());impGame.accusedIdx=null;saveImpGame();goToVoting();">🎲 Nueva ruleta — seguir buscando</button>
        <button class="btn btn-ghost" style="margin-top:0.6rem;font-size:12px" onclick="finalizeImpGame()">🏁 Terminar la ronda acá</button>
      `;
      document.body.appendChild(cover);
    }
  } else {
    if (!impGame.eliminatedIdxs.includes(acc)) impGame.eliminatedIdxs.push(acc);
    impGame.failedVotes = (impGame.failedVotes || 0) + 1;
    const maxVotes = impMaxVotes(impGame.roundPlayers.length);
    const remaining = maxVotes - impGame.failedVotes;
    const realNames = impGame.impostorIdxs.filter(i => !impGame.caughtIdxs.includes(i)).map(i => impGame.roundPlayers[i]);
    saveImpGame();

    if (remaining <= 0) {
      const roundNum = (state.impostor.rounds || []).length + 1;
      const cover = document.createElement('div');
      cover.className = 'cover-overlay tint-danger';
      cover.innerHTML = `
        <div class="cover-icon">🕵️</div>
        <span class="score-pill draw" style="margin-bottom:0.75rem">Ronda ${roundNum}</span>
        <div class="cover-title">¡${realNames.length>1?'Los impostores ganaron':'El impostor ganó'}!</div>
        <div style="display:flex;align-items:center;gap:0.5rem">${impAvatar(accName, 32)}<div class="cover-sub" style="margin:0">Se acabaron las oportunidades. <b>${accName}</b> no era impostor.</div></div>
        <div style="font-size:13px;color:var(--muted);margin-top:0.5rem">${realNames.length>1?'Los impostores eran':'El impostor era'} <b style="color:var(--danger)">${realNames.join(' y ')}</b>.</div>
        <div style="font-size:14px;color:var(--muted);margin:0.5rem 0 1.5rem">La palabra era <b style="color:var(--accent);font-size:18px">${word}</b>${impGame.impostorWord ? ` <small>(el impostor tenía “${impGame.impostorWord}”)</small>` : ''}</div>
        <button class="btn btn-primary" style="padding:0.875rem 1.75rem;font-size:14px;background:var(--danger);border-color:var(--danger)" onclick="finalizeImpGame('noDescubierto')">
          Registrar → ${RULES_CONFIG.impostor.pts_noDescubierto} pts ${realNames.length>1?'a cada impostor':'al impostor'}
        </button>
      `;
      document.body.appendChild(cover);
    } else {
      const cover = document.createElement('div');
      cover.className = 'cover-overlay';
      cover.innerHTML = `
        <div class="cover-icon">❌</div>
        <div style="display:flex;align-items:center;gap:0.5rem;justify-content:center;margin-bottom:0.5rem">${impAvatar(accName, 32)}<div class="cover-title" style="margin:0"><b>${accName}</b> no era impostor</div></div>
        <div class="cover-sub" style="margin-bottom:0.5rem">El impostor sigue escondido. Sigan debatiendo.</div>
        <span class="score-pill bonus" style="margin-bottom:1.75rem">${remaining} oportunidad${remaining===1?'':'es'} restante${remaining===1?'':'s'}</span>
        <button class="btn btn-primary" style="padding:0.875rem 1.75rem;font-size:14px" onclick="document.querySelectorAll('.cover-overlay').forEach(e=>e.remove());impGame.accusedIdx=null;saveImpGame();goToVoting();">
          🎲 Nueva ruleta — seguir buscando
        </button>
        <button class="btn btn-ghost" style="margin-top:0.6rem;font-size:12px" onclick="finalizeImpGame('noDescubierto')">
          🏳️ Rendirse — el impostor gana
        </button>
      `;
      document.body.appendChild(cover);
    }
  }
}

function finalizeImpGame(legacyMode) {
  document.querySelectorAll('.cover-overlay').forEach(e => e.remove());
  let rd;
  if (impGame.impostorIdxs.length <= 1) {
    const impostorName = impGame.roundPlayers[impGame.impostorIdxs[0]];
    const accusedName = impGame.roundPlayers[impGame.accusedIdx];
    rd = {
      word: impGame.selectedWord,
      impostorWord: impGame.impostorWord || undefined,
      impostorName,
      mode: legacyMode,
      accusedName,
      players: [...impGame.roundPlayers],
      phase: impPlayingPhase() || undefined,
    };
  } else {
    const impostorNames = impGame.impostorIdxs.map(i => impGame.roundPlayers[i]);
    const caughtNames = impGame.caughtIdxs.map(i => impGame.roundPlayers[i]);
    const escapedNames = impostorNames.filter(n => !caughtNames.includes(n));
    rd = {
      word: impGame.selectedWord,
      impostorWord: impGame.impostorWord || undefined,
      mode: 'doble',
      impostorNames,
      caughtNames,
      escapedNames,
      players: [...impGame.roundPlayers],
      phase: impPlayingPhase() || undefined,
    };
  }
  try { impClearRound(); } catch (e) {}
  state.impostor.rounds.push(rd);
  saveState();
  saveImpGame();
  revealImpostor(rd, () => renderImpRoundDone(rd));
}

function revealImpostor(rd, done) {
  if (_prefersReduce()) { done(); return; }
  _resumeAudio();

  const names = rd.mode === 'doble'
    ? (rd.impostorNames || [])
    : [rd.impostorName].filter(Boolean);
  if (!names.length) { done(); return; }

  const full = names.map(n => (typeof FULL_NAMES !== 'undefined' && FULL_NAMES[n]) ? FULL_NAMES[n] : n);
  const texto = full.join('  &  ');

  const ov = document.createElement('div');
  ov.className = 'imp-reveal';
  ov.innerHTML =
    '<div class="ir-eyebrow">' + (names.length > 1 ? 'Los impostores eran' : 'El impostor era') + '…</div>' +
    '<div class="ir-name" id="ir-name"></div>' +
    '<div class="ir-word">La palabra era <b>' + _escC(rd.word || '—') + '</b>' + (rd.impostorWord ? ' <small>(impostor: ' + _escC(rd.impostorWord) + ')</small>' : '') + '</div>' +
    '<div class="ir-skip">Tocá para continuar</div>';
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add('show'));

  let finished = false;
  const timers = [];
  function finish() {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    ov.classList.remove('show');
    setTimeout(() => { ov.remove(); done(); }, 420);
  }
  ov.addEventListener('click', finish);

  try { if (typeof playDrumroll === 'function') playDrumroll(1.9); } catch (e) {}

  const target = ov.querySelector('#ir-name');
  timers.push(setTimeout(() => {
    let i = 0;
    (function type() {
      if (finished) return;
      target.textContent = texto.slice(0, ++i);
      if (i < texto.length) timers.push(setTimeout(type, 70));
      else {
        try { if (typeof playCymbal === 'function') playCymbal(); } catch (e) {}
        target.classList.add('done');
        if (!_prefersReduce() && typeof launchConfetti === 'function' && rd.mode === 'noDescubierto') {
          try { launchConfetti('imp-reveal'); } catch (e) {}
        }
        timers.push(setTimeout(finish, 3200));
      }
    })();
  }, 2000));
}


function renderImpRoundDone(rd) {
  const roundNum = state.impostor.rounds.length;
  const ndPts = (RULES_CONFIG && RULES_CONFIG.impostor) ? RULES_CONFIG.impostor.pts_noDescubierto : 4;
  const dPts  = (RULES_CONFIG && RULES_CONFIG.impostor) ? RULES_CONFIG.impostor.pts_descubierto : 2;

  let icon, title, sub, ptsHtml;

  if (rd.mode === 'doble') {
    const impostorNames = rd.impostorNames || [];
    const caughtNames = rd.caughtNames || [];
    const escapedNames = rd.escapedNames || impostorNames.filter(n => !caughtNames.includes(n));
    const total = impostorNames.length || 1;
    const crewPts = Math.round(dPts * caughtNames.length / total);

    ptsHtml = rd.players.map(name => {
      const isImp = impostorNames.includes(name);
      const pts = isImp ? (caughtNames.includes(name) ? 0 : ndPts) : crewPts;
      return `<div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;padding:0.4rem 0;border-bottom:0.5px solid var(--border)">
        <span style="display:flex;align-items:center;gap:0.5rem;font-size:13px">${impAvatar(name, 24)}${name}${isImp ? (caughtNames.includes(name) ? ' 🕵️✅' : ' 🕵️') : ''}</span>
        <span style="font-size:13px;font-weight:600;color:${pts > 0 ? 'var(--success)' : 'var(--muted)'}">${pts > 0 ? '+' + pts : '—'}</span>
      </div>`;
    }).join('');

    icon = caughtNames.length === total ? '🎉' : caughtNames.length === 0 ? '🕵️' : '🕵️‍♂️';
    title = caughtNames.length === total
      ? `Ronda ${roundNum} — ambos impostores descubiertos`
      : caughtNames.length === 0
        ? `Ronda ${roundNum} — impostores libres`
        : `Ronda ${roundNum} — ${caughtNames.length} de ${total} descubiertos`;
    sub = caughtNames.length === total
      ? `<b style="color:var(--success)">${impostorNames.join(' y ')}</b> eran los impostores. La palabra era <b style="color:var(--accent)">${impWordTxt(rd)}</b>.`
      : caughtNames.length === 0
        ? `<b style="color:var(--danger)">${impostorNames.join(' y ')}</b> se salvaron. La palabra era <b style="color:var(--accent)">${impWordTxt(rd)}</b>.`
        : `Atraparon a <b style="color:var(--success)">${caughtNames.join(' y ')}</b>, pero <b style="color:var(--danger)">${escapedNames.join(' y ')}</b> se salvó${escapedNames.length>1?'ron':''}. La palabra era <b style="color:var(--accent)">${impWordTxt(rd)}</b>.`;
  } else {
    ptsHtml = rd.players.map(name => {
      let pts = 0;
      if (rd.mode === 'noDescubierto') pts = name === rd.impostorName ? ndPts : 0;
      else pts = name === rd.impostorName ? 0 : dPts;
      return `<div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;padding:0.4rem 0;border-bottom:0.5px solid var(--border)">
        <span style="display:flex;align-items:center;gap:0.5rem;font-size:13px">${impAvatar(name, 24)}${name}${name === rd.impostorName ? ' 🕵️' : ''}</span>
        <span style="font-size:13px;font-weight:600;color:${pts > 0 ? 'var(--success)' : 'var(--muted)'}">${pts > 0 ? '+' + pts : '—'}</span>
      </div>`;
    }).join('');

    icon   = rd.mode === 'noDescubierto' ? '🕵️' : '🎉';
    title  = rd.mode === 'noDescubierto'
      ? `Ronda ${roundNum} — impostor libre`
      : `Ronda ${roundNum} — descubierto`;
    sub    = rd.mode === 'noDescubierto'
      ? `<b style="color:var(--danger)">${rd.impostorName}</b> se salvó. La palabra era <b style="color:var(--accent)">${impWordTxt(rd)}</b>.`
      : `<b style="color:var(--success)">${rd.impostorName}</b> era el impostor. La palabra era <b style="color:var(--accent)">${impWordTxt(rd)}</b>.`;
  }

  const cover = document.createElement('div');
  cover.className = 'cover-overlay';
  cover.innerHTML = `
    <div class="cover-icon">${icon}</div>
    <div class="cover-title">${title}</div>
    <div class="cover-sub">${sub}</div>
    <div class="card" style="padding:0.75rem 1rem;margin:1rem 0;max-width:380px;width:100%;text-align:left">${ptsHtml}</div>
    <button class="btn btn-primary" style="padding:0.875rem 1.75rem;font-size:14px;background:var(--gold);border-color:var(--gold);color:#111" onclick="goToImpSetup()">Nueva ronda →</button>
    <button class="btn btn-ghost" style="margin-top:0.6rem;font-size:12px" onclick="closeImpostorInPhase()">🏁 Terminar Impostor y cargar resultado</button>
  `;
  document.body.appendChild(cover);
}

function resetImpGameFull() {
  state.impostor = { rounds: [] };
  state.impostorClosed = null;
  state.impostorPhase = null;
  state.impostorManualResult = null;
  state.impGame = null;
  impGame = defaultImpGame();
  saveState();
  document.querySelectorAll('.cover-overlay').forEach(e => e.remove());
}

