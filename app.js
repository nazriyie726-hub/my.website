// ==========================================================
// DUNIA HAIWAN: KENALI HAIWAN DAN HABITATNYA (TAHUN 1)
// Enjin Pembelajaran Interaktif, Audio Haiwan, Animasi & Kuiz
// ==========================================================

// 1. GLOBAL STATE & GAMIFICATION
let currentTextMode = 'standard'; // 'standard' | 'besar'
let currentTilawahUnit = 1;
let currentBacaanSub = 'darat';
let currentKefTopic = 'herbivor';
let currentActiveTab = 'welcome';
let animalsCollected = new Set();
let isPeekBlind = false;
let isAudioPlayingWelcome = false;

const tabOrder = ['welcome', 'tilawah', 'bacaan', 'hafazan', 'kefahaman', 'dusun', 'kuiz'];
const tabLabels = {
  welcome: 'Utama (Kulit Hadapan)',
  tilawah: '7 Unit Dunia Haiwan',
  bacaan: 'Kenali Habitat & Padankan',
  hafazan: 'Bunyi & Gerak Haiwan',
  kefahaman: 'Makanan & Kitaran Hidup',
  dusun: 'Kumpul Mengikut Habitat',
  kuiz: 'Kuiz Bintang'
};

// ==========================================================
// 2. WEB AUDIO SYNTHESIZER & SPEECH ENGINE (NO EXTERNAL MP3)
// ==========================================================
let sharedAudioCtx = null;
function getAudioCtx() {
  if (!sharedAudioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playBeep(freq = 520, type = 'sine', duration = 0.15) {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {}
}

function playPop() { playBeep(660, 'sine', 0.08); }
function playChime() { playBeep(880, 'triangle', 0.22); }
function playWrongBuzz() { playBeep(210, 'sawtooth', 0.24); }

function playFanfare() {
  const notes = [523.25, 659.25, 783.99, 1046.50];
  notes.forEach((freq, idx) => {
    setTimeout(() => playBeep(freq, 'triangle', 0.18), idx * 110);
  });
  triggerConfetti();
}

function sebutPerkataan(text) {
  if (!text) return;
  try {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      const msVoice = voices.find(v => v.lang && (v.lang.toLowerCase().startsWith('ms') || v.lang.toLowerCase().startsWith('id')));
      if (msVoice) utter.voice = msVoice;
      utter.lang = msVoice ? msVoice.lang : 'ms-MY';
      utter.rate = 0.92;
      utter.pitch = 1.08;
      window.speechSynthesis.speak(utter);
    }
  } catch (e) {}
}

// Synthesized Animal Sound Effects (Web Audio API)
function playAnimalSound(animalId) {
  try {
    const ctx = getAudioCtx();
    if (!ctx) {
      sebutPerkataan(animalId);
      return;
    }
    const now = ctx.currentTime;

    if (animalId === 'kucing') {
      // Meow: smooth pitch rise then fall
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(860, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.55);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.62);
    } else if (animalId === 'lembu') {
      // Moo: deep resonant sawtooth through lowpass filter
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.linearRampToValueAtTime(145, now + 0.25);
      osc.frequency.linearRampToValueAtTime(110, now + 0.85);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(380, now);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.92);
    } else if (animalId === 'ayam') {
      // Kok-kok-kok! 3 cheerful clucks + crow
      [0, 0.18, 0.36].forEach((offset, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(460 + i * 35, now + offset);
        osc.frequency.exponentialRampToValueAtTime(720 + i * 40, now + offset + 0.06);
        osc.frequency.exponentialRampToValueAtTime(360, now + offset + 0.12);
        gain.gain.setValueAtTime(0.18, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now + offset); osc.stop(now + offset + 0.14);
      });
    } else if (animalId === 'kambing') {
      // Mbek! Bleat with vibrato LFO
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(270, now);
      osc.frequency.linearRampToValueAtTime(240, now + 0.65);
      lfo.frequency.setValueAtTime(18, now);
      lfoGain.gain.setValueAtTime(26, now);
      lfo.connect(lfoGain); lfoGain.connect(osc.frequency);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.setValueAtTime(950, now);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
      osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      lfo.start(now); osc.start(now);
      lfo.stop(now + 0.7); osc.stop(now + 0.7);
    } else if (animalId === 'anjing') {
      // Guk-guk! Double punchy bark
      [0, 0.24].forEach(offset => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(340, now + offset);
        osc.frequency.exponentialRampToValueAtTime(150, now + offset + 0.14);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass'; filter.frequency.setValueAtTime(850, now + offset);
        gain.gain.setValueAtTime(0.24, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
        osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
        osc.start(now + offset); osc.stop(now + offset + 0.17);
      });
    } else if (animalId === 'katak') {
      // Ong-ong! Ribbit croak
      [0, 0.26].forEach(offset => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(160, now + offset);
        osc.frequency.exponentialRampToValueAtTime(330, now + offset + 0.13);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass'; filter.frequency.setValueAtTime(600, now + offset);
        gain.gain.setValueAtTime(0.14, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
        osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
        osc.start(now + offset); osc.stop(now + offset + 0.17);
      });
    } else if (animalId === 'burung') {
      // Cip-cip-cip! Sweet bird chirps
      [0, 0.15, 0.30].forEach(offset => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1350, now + offset);
        osc.frequency.exponentialRampToValueAtTime(2100, now + offset + 0.06);
        osc.frequency.exponentialRampToValueAtTime(1500, now + offset + 0.1);
        gain.gain.setValueAtTime(0.14, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now + offset); osc.stop(now + offset + 0.12);
      });
    } else if (animalId === 'singa' || animalId === 'harimau') {
      // Roar: deep sawtooth growl
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(130, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.65);
      filter.type = 'lowpass'; filter.frequency.setValueAtTime(420, now);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.72);
    } else if (animalId === 'lebah') {
      // Buzzing bzzz
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(215, now);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.52);
    } else {
      // Gentle playful animal chime
      playChime();
    }
  } catch (e) {}
}

function playWelcomeAudio() {
  playChime();
  const text = 'Selamat datang ke Dunia Haiwan Tahun 1! Mari kenali haiwan di sekeliling kita, habitat darat, air dan udara, bunyi haiwan, serta bermain kuiz yang menyeronokkan!';
  sebutPerkataan(text);
  isAudioPlayingWelcome = true;
  const badge = document.getElementById('ustazah-avatar-sound-badge');
  if (badge) {
    badge.textContent = '🎵';
    setTimeout(() => {
      isAudioPlayingWelcome = false;
      badge.textContent = '🔊';
    }, 3500);
  }
}

function toggleUstazahAvatarAudio() {
  playPop();
  if (isAudioPlayingWelcome && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    isAudioPlayingWelcome = false;
    const badge = document.getElementById('ustazah-avatar-sound-badge');
    if (badge) badge.textContent = '🔊';
  } else {
    playWelcomeAudio();
  }
}

// ==========================================================
// 3. CONFETTI, STARS, ANIMATIONS & TEXT SIZE TOGGLE
// ==========================================================
function triggerConfetti() {
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const particles = [];
  const colors = ['#10b981', '#0ea5e9', '#f59e0b', '#92400e', '#84cc16'];
  for (let i = 0; i < 48; i++) {
    particles.push({
      x: canvas.width / 2,
      y: canvas.height / 2,
      vx: (Math.random() - 0.5) * 14,
      vy: (Math.random() - 0.5) * 14 - 3,
      size: Math.random() * 8 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1
    });
  }
  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.3;
      p.alpha -= 0.016;
      if (p.alpha > 0) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
        ctx.restore();
      }
    });
    if (alive && typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(animate);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  animate();
}

function addStars(num) {
  const countEl = document.getElementById('star-counter');
  if (!countEl) return;
  let curr = parseInt(countEl.textContent, 10) || 0;
  curr += num;
  countEl.textContent = curr;
}

function triggerCardAnim(el, animClass) {
  if (!el) return;
  const target = el.querySelector('.animal-emoji') || el;
  target.classList.remove('anim-hop', 'anim-fly', 'anim-swim', 'anim-prowl', 'anim-stomp');
  void target.offsetWidth;
  target.classList.add(animClass || 'anim-hop');
}

const mascotSayings = [
  'Tahukah kamu? Gajah ialah haiwan darat paling besar di dunia!',
  'Ikan paus dan ikan lumba-lumba bernafas di permukaan air!',
  'Kucing, ayam dan beruang ialah contoh haiwan omnivor!',
  'Burung, rama-rama, lebah dan kelawar bergerak dengan terbang di udara!',
  'Syabas penjelajah alam! Teruskan mengumpul bintang!'
];
let mascotIdx = 0;
function touchMascot() {
  playChime();
  addStars(1);
  triggerConfetti();
  mascotIdx = (mascotIdx + 1) % mascotSayings.length;
  sebutPerkataan(mascotSayings[mascotIdx]);
}

function setTextMode(mode) {
  currentTextMode = mode;
  playPop();
  const banner = document.getElementById('large-mode-indicator');
  const btnStd = document.getElementById('btn-text-standard');
  const btnBig = document.getElementById('btn-text-besar');

  if (mode === 'besar') {
    document.body.classList.add('text-large-mode');
    if (banner) banner.classList.remove('hidden');
    if (btnBig) btnBig.className = 'px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold transition-all bg-emerald-600 text-white shadow-2xs';
    if (btnStd) btnStd.className = 'px-2 py-0.5 rounded-lg text-[11px] font-extrabold transition-all text-slate-700 hover:bg-amber-100';
  } else {
    document.body.classList.remove('text-large-mode');
    if (banner) banner.classList.add('hidden');
    if (btnStd) btnStd.className = 'px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold transition-all bg-emerald-600 text-white shadow-2xs';
    if (btnBig) btnBig.className = 'px-2 py-0.5 rounded-lg text-[11px] font-extrabold transition-all text-slate-700 hover:bg-amber-100';
  }
}

// ==========================================================
// 4. TAB SWITCHER & PAGE NAVIGATION (SEBELUMNYA / SETERUSNYA)
// ==========================================================
const tabThemeMap = {
  welcome: { active: 'bg-emerald-600 text-white border-emerald-700 shadow-md', inactive: 'bg-white text-slate-800 border-emerald-400 hover:bg-emerald-100' },
  tilawah: { active: 'bg-emerald-600 text-white border-emerald-700 shadow-md', inactive: 'bg-white text-slate-800 border-emerald-400 hover:bg-emerald-100' },
  bacaan: { active: 'bg-sky-600 text-white border-sky-700 shadow-md', inactive: 'bg-white text-slate-800 border-sky-400 hover:bg-sky-100' },
  hafazan: { active: 'bg-amber-500 text-white border-amber-600 shadow-md', inactive: 'bg-white text-slate-800 border-amber-400 hover:bg-amber-100' },
  kefahaman: { active: 'bg-amber-700 text-white border-amber-800 shadow-md', inactive: 'bg-white text-slate-800 border-amber-700 hover:bg-amber-50' },
  dusun: { active: 'bg-lime-600 text-white border-lime-700 shadow-md', inactive: 'bg-white text-slate-800 border-lime-500 hover:bg-lime-100' },
  kuiz: { active: 'bg-indigo-600 text-white border-indigo-700 shadow-md', inactive: 'bg-white text-slate-800 border-indigo-400 hover:bg-indigo-100' }
};

function switchTab(tabId) {
  currentActiveTab = tabId;
  playPop();

  Object.keys(tabThemeMap).forEach(key => {
    const btn = document.getElementById(`tab-${key}`);
    const content = document.getElementById(`content-${key}`);
    if (btn) btn.className = `tab-btn btn-3d py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 font-extrabold text-xs sm:text-sm transition-all border-2 ${tabThemeMap[key].inactive}`;
    if (content) content.classList.add('hidden');
  });

  const activeBtn = document.getElementById(`tab-${tabId}`);
  const activeContent = document.getElementById(`content-${tabId}`);
  if (activeBtn) activeBtn.className = `tab-btn btn-3d py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 font-extrabold text-xs sm:text-sm transition-all border-2 ${tabThemeMap[tabId].active}`;
  if (activeContent) activeContent.classList.remove('hidden');

  // Update page indicator & prev/next buttons
  const idx = tabOrder.indexOf(tabId);
  const pageLabel = document.getElementById('page-indicator-label');
  if (pageLabel) pageLabel.textContent = `Halaman ${idx + 1} / ${tabOrder.length} • ${tabLabels[tabId] || ''}`;
  const btnPrev = document.getElementById('btn-page-prev');
  const btnNext = document.getElementById('btn-page-next');
  if (btnPrev) btnPrev.disabled = (idx <= 0);
  if (btnNext) btnNext.disabled = (idx >= tabOrder.length - 1);
  if (btnPrev) btnPrev.style.opacity = idx <= 0 ? '0.5' : '1';
  if (btnNext) btnNext.style.opacity = idx >= tabOrder.length - 1 ? '0.5' : '1';

  if (tabId === 'tilawah') loadTilawahUnit(currentTilawahUnit || 1);
  if (tabId === 'bacaan') switchBacaanSub(currentBacaanSub || 'darat');
  if (tabId === 'hafazan') {
    renderTekaBunyiGame();
    renderKidsHafazan();
  }
  if (tabId === 'kefahaman') switchKefahamanSurah(currentKefTopic || 'herbivor');
  if (tabId === 'dusun') renderFruitsOrchard();
  if (tabId === 'kuiz') renderGlobalQuiz();
}

function prevPageTab() {
  const idx = tabOrder.indexOf(currentActiveTab);
  if (idx > 0) {
    switchTab(tabOrder[idx - 1]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function nextPageTab() {
  const idx = tabOrder.indexOf(currentActiveTab);
  if (idx < tabOrder.length - 1) {
    switchTab(tabOrder[idx + 1]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

// ==========================================================
// 5. CORE ANIMAL DATABASE (USED ACROSS ALL UNITS & GAMES)
// ==========================================================
const animalMasterList = [
  { id: 'kucing', name: 'Kucing', emoji: '🐱', habitat: 'darat', tempat: 'Rumah & Halaman', makanan: 'Ikan dan daging', diet: 'Omnivor', gerak: 'Berjalan dan melompat', anim: 'anim-prowl', soundText: 'Meow! Meow!', fact: 'Kucing suka membersihkan bulunya dan mempunyai misai untuk mengesan ruang.' },
  { id: 'anjing', name: 'Anjing', emoji: '🐶', habitat: 'darat', tempat: 'Rumah & Halaman', makanan: 'Daging dan tulang', diet: 'Omnivor', gerak: 'Berjalan dan berlari pantas', anim: 'anim-prowl', soundText: 'Guk! Guk!', fact: 'Anjing mempunyai deria bau dan pendengaran yang sangat tajam.' },
  { id: 'gajah', name: 'Gajah', emoji: '🐘', habitat: 'darat', tempat: 'Hutan Rimba', makanan: 'Daun, rumput dan buah-buahan', diet: 'Herbivor', gerak: 'Berjalan dan mengayun belalai', anim: 'anim-stomp', soundText: 'Prrrrooo!', fact: 'Gajah ialah haiwan darat terbesar dan menggunakan belalainya untuk mengambil makanan.' },
  { id: 'harimau', name: 'Harimau', emoji: '🐯', habitat: 'darat', tempat: 'Hutan Belantara', makanan: 'Daging haiwan lain', diet: 'Karnivor', gerak: 'Berlari laju dan menerkam', anim: 'anim-prowl', soundText: 'Auuumm!', fact: 'Harimau mempunyai belang jingga dan hitam serta suka memburu pada waktu senja dan malam.' },
  { id: 'singa', name: 'Singa', emoji: '🦁', habitat: 'darat', tempat: 'Padang Rumput (Savana)', makanan: 'Daging haiwan lain', diet: 'Karnivor', gerak: 'Berlari pantas', anim: 'anim-prowl', soundText: 'Roooaaar!', fact: 'Singa hidup berkumpulan dan digelar Raja Rimba kerana ngaumannya yang kuat.' },
  { id: 'arnab', name: 'Arnab', emoji: '🐰', habitat: 'darat', tempat: 'Lubang Tanah & Padang', makanan: 'Lobak merah, daun dan rumput', diet: 'Herbivor', gerak: 'Melompat dengan kaki belakang', anim: 'anim-hop', soundText: 'Kruk-kruk!', fact: 'Arnab mempunyai telinga yang panjang dan menggali lubang di bawah tanah sebagai tempat tinggal.' },
  { id: 'ikan', name: 'Ikan', emoji: '🐠', habitat: 'air', tempat: 'Sungai, Kolam & Laut', makanan: 'Rumpai air dan plankton', diet: 'Omnivor', gerak: 'Berenang menggunakan sirip dan ekor', anim: 'anim-swim', soundText: 'Blub-blub!', fact: 'Ikan bernafas di dalam air menggunakan insang dan bergerak dengan sirip.' },
  { id: 'paus', name: 'Ikan Paus', emoji: '🐋', habitat: 'air', tempat: 'Lautan Luas', makanan: 'Udang kecil dan ikan kecil', diet: 'Karnivor', gerak: 'Berenang di lautan dalam', anim: 'anim-swim', soundText: 'Woooooh!', fact: 'Ikan paus biru ialah haiwan terbesar di dunia dan naik ke permukaan laut untuk bernafas.' },
  { id: 'lumba', name: 'Ikan Lumba-lumba', emoji: '🐬', habitat: 'air', tempat: 'Lautan Biru', makanan: 'Ikan kecil dan sotong', diet: 'Karnivor', gerak: 'Berenang dan melompat di permukaan air', anim: 'anim-swim', soundText: 'Kik-kik-kik!', fact: 'Ikan lumba-lumba sangat pintar dan bernafas melalui lubang udara di atas kepalanya.' },
  { id: 'penyu', name: 'Penyu', emoji: '🐢', habitat: 'air', tempat: 'Lautan & Pantai', makanan: 'Rumpai laut dan obor-obor', diet: 'Omnivor', gerak: 'Berenang dengan kaki pendayung', anim: 'anim-swim', soundText: 'Shhh...', fact: 'Penyu mempunyai cengkerang keras di belakangnya dan bertelur di pantai berpasir.' },
  { id: 'sotong', name: 'Sotong', emoji: '🐙', habitat: 'air', tempat: 'Dasar Laut & Terumbu Karang', makanan: 'Ketam kecil dan ikan kecil', diet: 'Karnivor', gerak: 'Berenang menggunakan sesungut', anim: 'anim-swim', soundText: 'Swish!', fact: 'Sotong mempunyai lapan sesungut dan boleh menyembur dakwat hitam untuk melindungi diri.' },
  { id: 'burung', name: 'Burung', emoji: '🐦', habitat: 'udara', tempat: 'Sarang di Atas Pokok', makanan: 'Bijirin, buah dan ulat kecil', diet: 'Omnivor', gerak: 'Terbang tinggi mengepakkan sayap', anim: 'anim-fly', soundText: 'Cip! Cip! Cip!', fact: 'Burung mempunyai bulu pelepah yang ringan dan sayap untuk terbang di udara.' },
  { id: 'ramarama', name: 'Rama-rama', emoji: '🦋', habitat: 'udara', tempat: 'Taman Bunga & Hutan', makanan: 'Nektar (madu) bunga', diet: 'Herbivor', gerak: 'Terbang melayang dari bunga ke bunga', anim: 'anim-fly', soundText: 'Flap-flap!', fact: 'Sayap rama-rama berwarna-warni dan berasal daripada ulat beluncas yang masuk ke dalam kepompong.' },
  { id: 'lebah', name: 'Lebah', emoji: '🐝', habitat: 'udara', tempat: 'Sarang Lebah di Pokok', makanan: 'Nektar dan debunga bunga', diet: 'Herbivor', gerak: 'Terbang pantas sambil berdengung', anim: 'anim-fly', soundText: 'Bzzzzzz!', fact: 'Lebah menghasilkan madu yang manis dan hidup bersama di dalam sarang berbentuk heksagon.' },
  { id: 'kelawar', name: 'Kelawar', emoji: '🦇', habitat: 'udara', tempat: 'Gua Gelap & Dahan Pokok', makanan: 'Buah-buahan dan serangga', diet: 'Omnivor', gerak: 'Terbang pada waktu malam', anim: 'anim-fly', soundText: 'Kik-kik!', fact: 'Kelawar ialah satu-satunya mamalia yang boleh terbang dengan sayap dan tidur bergantung terbalik!' },
  { id: 'lembu', name: 'Lembu', emoji: '🐄', habitat: 'darat', tempat: 'Ladang & Padang Rumput', makanan: 'Rumput segar', diet: 'Herbivor', gerak: 'Berjalan di padang rumput', anim: 'anim-stomp', soundText: 'Moooo!', fact: 'Lembu membekalkan susu berkhasiat dan makan tumbuhan sahaja.' },
  { id: 'ayam', name: 'Ayam', emoji: '🐔', habitat: 'darat', tempat: 'Reban & Halaman Kampung', makanan: 'Bijirin, jagung dan cacing', diet: 'Omnivor', gerak: 'Berjalan dan mengais tanah', anim: 'anim-hop', soundText: 'Kok-kok-kok!', fact: 'Ayam bertelur dan mengeramkan telurnya hingga menetas menjadi anak ayam yang comel.' },
  { id: 'kambing', name: 'Kambing', emoji: '🐐', habitat: 'darat', tempat: 'Kandang & Padang', makanan: 'Daun dan rumput', diet: 'Herbivor', gerak: 'Berjalan dan memanjat batu', anim: 'anim-hop', soundText: 'Mbeeeek!', fact: 'Kambing gemar makan pucuk daun hijau dan mengeluarkan bunyi mbek.' },
  { id: 'katak', name: 'Katak', emoji: '🐸', habitat: 'darat', tempat: 'Kolam, Tasik & Kawasan Lembap', makanan: 'Serangga dan lalat', diet: 'Karnivor', gerak: 'Melompat jauh dengan kaki belakang', anim: 'anim-hop', soundText: 'Ong! Ong!', fact: 'Anak katak (berudu) hidup di dalam air dan membesar menjadi katak dewasa yang melompat.' }
];

function interactAnimalCard(el, animalId, customSpeech) {
  const animal = animalMasterList.find(a => a.id === animalId);
  if (!animal) return;
  triggerCardAnim(el, animal.anim);
  playAnimalSound(animal.id);
  sebutPerkataan(customSpeech || `${animal.name}. ${animal.fact}`);
  addStars(1);
}

// Helper to render a standardized large animal card
function renderUnitAnimalCard(animal, borderColorClass, bgClass, extraInfoHtml) {
  return `
    <div onclick="interactAnimalCard(this, '${animal.id}')" class="lesson-card-pop cursor-pointer p-4 rounded-3xl ${bgClass} border-3 ${borderColorClass} hover:shadow-lg hover:scale-[1.02] active:scale-95 transition-all flex flex-col justify-between gap-2.5 shadow-sm">
      <div class="flex items-start justify-between gap-2">
        <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white border-2 ${borderColorClass} flex items-center justify-center shadow-xs flex-shrink-0">
          <span class="animal-emoji text-5xl sm:text-6xl">${animal.emoji}</span>
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between gap-1 flex-wrap">
            <h4 class="text-lg sm:text-xl font-black text-slate-900">${animal.name}</h4>
            <span class="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-white border ${borderColorClass} text-slate-800">${animal.diet}</span>
          </div>
          ${extraInfoHtml}
        </div>
      </div>
      <div class="flex items-center justify-between gap-2 pt-2 border-t border-black/10">
        <span class="text-xs font-bold text-slate-700">🐾 Gerak: ${animal.gerak}</span>
        <button onclick="event.stopPropagation(); playAnimalSound('${animal.id}'); sebutPerkataan('${animal.name}');" class="btn-3d px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-500 text-amber-950 font-extrabold text-xs flex items-center gap-1 flex-shrink-0">
          <span>🔊</span> <span>Sebut</span>
        </button>
      </div>
    </div>
  `;
}

// ==========================================================
// 6. 7 UNIT PEMBELAJARAN DUNIA HAIWAN (UNIT 1 - UNIT 7)
// ==========================================================
const unitDescriptions = {
  1: 'Unit 1: Mengenali Haiwan',
  2: 'Unit 2: Haiwan Darat',
  3: 'Unit 3: Haiwan Air',
  4: 'Unit 4: Haiwan Udara',
  5: 'Unit 5: Makanan Haiwan',
  6: 'Unit 6: Bunyi Haiwan',
  7: 'Unit 7: Kitaran Hidup Haiwan'
};

const tilawahUnitsData = {
  1: {
    title: unitDescriptions[1],
    render: () => {
      const aroundIds = ['kucing', 'ayam', 'burung', 'ikan', 'ramarama', 'anjing', 'lembu', 'katak'];
      const aroundAnimals = aroundIds.map(id => animalMasterList.find(a => a.id === id)).filter(Boolean);
      return `
        <div class="space-y-5">
          <!-- Maksud Haiwan -->
          <div class="bg-gradient-to-r from-emerald-50 via-yellow-50 to-sky-50 p-4 sm:p-5 rounded-3xl border-2 border-emerald-300 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
            <div class="space-y-1.5">
              <div class="inline-flex items-center gap-1.5 bg-emerald-600 text-white text-xs font-black px-3 py-1 rounded-full">
                <span>🐾</span> <span>Maksud Haiwan</span>
              </div>
              <p class="text-sm sm:text-base font-bold text-slate-800 leading-relaxed readable-text">
                <strong>Haiwan</strong> ialah <strong>benda hidup</strong> yang boleh bernafas, bergerak dari satu tempat ke tempat lain, memerlukan makanan serta air, membesar dan membiak.
              </p>
            </div>
            <button onclick="sebutPerkataan('Haiwan ialah benda hidup yang boleh bernafas, bergerak, makan, minum, membesar dan membiak.')" class="btn-3d px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm flex items-center gap-1.5 flex-shrink-0">
              <span>🔊</span> <span>Dengar Maksud</span>
            </button>
          </div>

          <!-- Ciri-ciri Haiwan -->
          <div>
            <h4 class="text-base sm:text-lg font-black text-emerald-950 mb-3 flex items-center gap-2">
              <span>🌟</span> <span>5 Ciri-Ciri Haiwan (Klik Kad Untuk Dengar):</span>
            </h4>
            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              ${[
                { icon: '🌬️', title: 'Bernafas', desc: 'Menyedut udara untuk terus hidup.', color: 'border-sky-300 bg-sky-50' },
                { icon: '🏃', title: 'Bergerak', desc: 'Berjalan, berlari, terbang atau berenang.', color: 'border-emerald-300 bg-emerald-50' },
                { icon: '🍎', title: 'Makan & Minum', desc: 'Perlukan makanan dan air untuk tenaga.', color: 'border-amber-300 bg-amber-50' },
                { icon: '📈', title: 'Membesar', desc: 'Daripada kecil bertambah saiz menjadi dewasa.', color: 'border-lime-400 bg-lime-50' },
                { icon: '🐣', title: 'Membiak', desc: 'Melahirkan anak atau bertelur.', color: 'border-amber-500/50 bg-yellow-50' }
              ].map((c, idx) => `
                <button onclick="triggerCardAnim(this, 'anim-hop'); playPop(); sebutPerkataan('${c.title}. ${c.desc}'); addStars(1);" class="letter-card-pop p-3.5 rounded-2xl border-2 ${c.color} hover:scale-105 active:scale-95 transition-all text-center shadow-sm space-y-1" style="animation-delay: ${(idx * 0.06).toFixed(2)}s;">
                  <div class="animal-emoji text-4xl">${c.icon}</div>
                  <div class="text-sm sm:text-base font-black text-slate-900">${c.title}</div>
                  <div class="text-xs font-semibold text-slate-600 leading-snug">${c.desc}</div>
                </button>
              `).join('')}
            </div>
          </div>

          <!-- Contoh Haiwan di Sekeliling Kita -->
          <div>
            <h4 class="text-base sm:text-lg font-black text-emerald-950 mb-3 flex items-center gap-2">
              <span>🏡</span> <span>Contoh Haiwan di Sekeliling Kita:</span>
            </h4>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
              ${aroundAnimals.map((a, idx) => `
                <button onclick="interactAnimalCard(this, '${a.id}', '${a.name}. Hidup di ${a.tempat}.')" class="letter-card-pop p-3.5 rounded-2xl bg-white border-2 border-emerald-300 hover:border-amber-500 hover:bg-emerald-50 transition-all text-center shadow-sm space-y-1.5" style="animation-delay: ${(idx * 0.05).toFixed(2)}s;">
                  <div class="animal-emoji text-5xl">${a.emoji}</div>
                  <div class="text-base font-black text-emerald-950">${a.name}</div>
                  <div class="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">${a.tempat}</div>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    }
  },
  2: {
    title: unitDescriptions[2],
    render: () => {
      const ids = ['kucing', 'anjing', 'gajah', 'harimau', 'singa', 'arnab'];
      const animals = ids.map(id => animalMasterList.find(a => a.id === id));
      return `
        <div class="space-y-4">
          <div class="bg-gradient-to-r from-emerald-50 to-amber-50 p-3.5 rounded-2xl border-2 border-emerald-300 text-sm font-bold text-emerald-950 flex items-center justify-between flex-wrap gap-2">
            <span>🌳 Haiwan Darat tinggal di atas tanah, hutan, padang rumput atau rumah. Klik kad untuk animasi &amp; suara!</span>
            <button onclick="sebutPerkataan('Haiwan darat ialah haiwan yang tinggal di darat seperti kucing, anjing, gajah, harimau, singa dan arnab.')" class="btn-3d px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold">🔊 Terangkan Unit 2</button>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            ${animals.map(a => renderUnitAnimalCard(a, 'border-emerald-400', 'bg-gradient-to-br from-emerald-50 to-white', `
              <p class="text-xs sm:text-sm font-bold text-amber-900 mt-1">🏡 Tempat Tinggal: ${a.tempat}</p>
              <p class="text-xs sm:text-sm font-semibold text-slate-700">🍽️ Makanan: ${a.makanan}</p>
            `)).join('')}
          </div>
        </div>
      `;
    }
  },
  3: {
    title: unitDescriptions[3],
    render: () => {
      const ids = ['ikan', 'paus', 'lumba', 'penyu', 'sotong'];
      const animals = ids.map(id => animalMasterList.find(a => a.id === id));
      return `
        <div class="space-y-4">
          <div class="bg-gradient-to-r from-sky-50 to-cyan-50 p-3.5 rounded-2xl border-2 border-sky-300 text-sm font-bold text-sky-950 flex items-center justify-between flex-wrap gap-2">
            <span>🌊 Haiwan Air hidup di lautan, sungai dan tasik. Ada yang bernafas guna insang, ada yang naik ke permukaan air!</span>
            <button onclick="sebutPerkataan('Haiwan air ialah haiwan yang hidup di dalam air seperti ikan, ikan paus, ikan lumba-lumba, penyu dan sotong.')" class="btn-3d px-3 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-extrabold">🔊 Terangkan Unit 3</button>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            ${animals.map(a => renderUnitAnimalCard(a, 'border-sky-400', 'bg-gradient-to-br from-sky-50 to-white', `
              <p class="text-xs sm:text-sm font-bold text-sky-900 mt-1">🌊 Habitat Air: ${a.tempat}</p>
              <p class="text-xs sm:text-sm font-semibold text-slate-700">💡 Fakta: ${a.fact}</p>
            `)).join('')}
          </div>
        </div>
      `;
    }
  },
  4: {
    title: unitDescriptions[4],
    render: () => {
      const ids = ['burung', 'ramarama', 'lebah', 'kelawar'];
      const animals = ids.map(id => animalMasterList.find(a => a.id === id));
      return `
        <div class="space-y-4">
          <div class="bg-gradient-to-r from-amber-50 to-sky-50 p-3.5 rounded-2xl border-2 border-amber-300 text-sm font-bold text-amber-950 flex items-center justify-between flex-wrap gap-2">
            <span>☁️ Haiwan Udara mempunyai sayap untuk terbang tinggi, meluncur di udara dan hinggap di pokok atau bunga!</span>
            <button onclick="sebutPerkataan('Haiwan udara boleh terbang menggunakan sayap seperti burung, rama-rama, lebah dan kelawar.')" class="btn-3d px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-extrabold">🔊 Terangkan Unit 4</button>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            ${animals.map(a => renderUnitAnimalCard(a, 'border-amber-400', 'bg-gradient-to-br from-amber-50 to-white', `
              <p class="text-xs sm:text-sm font-bold text-amber-900 mt-1">☁️ Tempat Tinggal: ${a.tempat}</p>
              <p class="text-xs sm:text-sm font-semibold text-slate-700">💡 Fakta: ${a.fact}</p>
            `)).join('')}
          </div>
        </div>
      `;
    }
  },
  5: {
    title: unitDescriptions[5],
    render: () => {
      const groups = [
        {
          name: 'Haiwan Herbivor',
          badge: 'Makan Tumbuhan Sahaja',
          icon: '🌿',
          bg: 'from-emerald-50 to-lime-50 border-emerald-400',
          desc: 'Haiwan herbivor makan daun, rumput, buah-buahan atau madu bunga.',
          examples: [
            { id: 'gajah', note: 'Makan daun & buah' },
            { id: 'arnab', note: 'Makan lobak & rumput' },
            { id: 'lembu', note: 'Makan rumput segar' },
            { id: 'kambing', note: 'Makan pucuk daun' }
          ]
        },
        {
          name: 'Haiwan Karnivor',
          badge: 'Makan Daging / Haiwan Lain',
          icon: '🥩',
          bg: 'from-amber-50 to-orange-50 border-amber-500',
          desc: 'Haiwan karnivor makan daging atau memburu haiwan lain sebagai makanan.',
          examples: [
            { id: 'harimau', note: 'Makan daging' },
            { id: 'singa', note: 'Memburu di savana' },
            { id: 'paus', note: 'Makan ikan & udang kecil' },
            { id: 'katak', note: 'Makan serangga & lalat' }
          ]
        },
        {
          name: 'Haiwan Omnivor',
          badge: 'Makan Tumbuhan & Haiwan',
          icon: '🍽️',
          bg: 'from-sky-50 to-yellow-50 border-sky-400',
          desc: 'Haiwan omnivor makan kedua-dua jenis makanan iaitu tumbuhan dan daging haiwan.',
          examples: [
            { id: 'ayam', note: 'Makan bijirin & cacing' },
            { id: 'kucing', note: 'Makan ikan & makanan kucing' },
            { id: 'ikan', note: 'Makan rumpai & plankton' },
            { id: 'burung', note: 'Makan buah & ulat' }
          ]
        }
      ];

      return `
        <div class="space-y-4">
          ${groups.map(g => `
            <div class="p-4 sm:p-5 rounded-3xl bg-gradient-to-r ${g.bg} border-3 shadow-sm space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div class="flex items-center gap-2">
                  <span class="text-3xl">${g.icon}</span>
                  <div>
                    <h4 class="text-base sm:text-lg font-black text-slate-900">${g.name}</h4>
                    <p class="text-xs sm:text-sm font-semibold text-slate-700">${g.desc}</p>
                  </div>
                </div>
                <button onclick="sebutPerkataan('${g.name}. ${g.desc}')" class="btn-3d px-3 py-1.5 rounded-xl bg-white border-2 border-slate-300 text-slate-800 text-xs font-extrabold">🔊 Sebut</button>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                ${g.examples.map(ex => {
                  const a = animalMasterList.find(item => item.id === ex.id);
                  if (!a) return '';
                  return `
                    <button onclick="interactAnimalCard(this, '${a.id}', '${a.name} ialah haiwan ${g.name.replace('Haiwan ', '')}. ${ex.note}.')" class="p-3 rounded-2xl bg-white border-2 border-slate-200 hover:border-emerald-500 transition-all text-center shadow-2xs space-y-1">
                      <div class="animal-emoji text-4xl">${a.emoji}</div>
                      <div class="text-sm font-black text-slate-900">${a.name}</div>
                      <div class="text-[11px] font-bold text-slate-600">${ex.note}</div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }
  },
  6: {
    title: unitDescriptions[6],
    render: () => {
      const soundIds = ['kucing', 'lembu', 'ayam', 'kambing', 'anjing'];
      const animals = soundIds.map(id => animalMasterList.find(a => a.id === id));
      return `
        <div class="space-y-4">
          <div class="bg-gradient-to-r from-amber-50 to-yellow-50 p-3.5 rounded-2xl border-2 border-amber-400 text-sm font-bold text-amber-950 flex items-center justify-between flex-wrap gap-2">
            <span>🔊 Tekan butang <strong>"Dengar Bunyi"</strong> pada setiap haiwan untuk mendengar bunyi haiwan dan menyebut namanya!</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            ${animals.map((a, idx) => `
              <div class="lesson-card-pop p-4 rounded-3xl bg-gradient-to-b from-white to-amber-50 border-3 border-amber-400 shadow-sm flex flex-col justify-between gap-3" style="animation-delay: ${(idx * 0.06).toFixed(2)}s;">
                <div class="flex items-center gap-3">
                  <div class="w-16 h-16 rounded-2xl bg-white border-2 border-amber-300 flex items-center justify-center shadow-xs">
                    <span class="animal-emoji text-5xl">${a.emoji}</span>
                  </div>
                  <div>
                    <h4 class="text-lg sm:text-xl font-black text-slate-900">${a.name}</h4>
                    <span class="inline-block bg-amber-200 text-amber-950 font-black text-xs px-2.5 py-0.5 rounded-full">Bunyi: "${a.soundText}"</span>
                  </div>
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <button onclick="triggerCardAnim(this.closest('.lesson-card-pop'), '${a.anim}'); playAnimalSound('${a.id}'); addStars(1);" class="btn-3d py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1">
                    <span>🔊</span> <span>Dengar Bunyi</span>
                  </button>
                  <button onclick="sebutPerkataan('${a.name}, bunyinya ${a.soundText}')" class="btn-3d py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1">
                    <span>🗣️</span> <span>Sebut Nama</span>
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }
  },
  7: {
    title: unitDescriptions[7],
    render: () => {
      const lifecycles = [
        {
          title: 'Kitaran Hidup Ayam (Telur kepada Anak Ayam)',
          color: 'border-amber-400 from-amber-50 to-yellow-50',
          stages: [
            { icon: '🥚', label: '1. Telur', desc: 'Ibu ayam bertelur dan mengeramkannya.' },
            { icon: '🐣', label: '2. Anak Ayam', desc: 'Telur menetas menjadi anak ayam berbulu lembut.' },
            { icon: '🐔', label: '3. Ayam Dewasa', desc: 'Anak ayam membesar menjadi ayam dewasa.' }
          ]
        },
        {
          title: 'Kitaran Hidup Rama-rama (Ulat kepada Rama-rama)',
          color: 'border-emerald-400 from-emerald-50 to-sky-50',
          stages: [
            { icon: '🥚', label: '1. Telur', desc: 'Telur kecil diletakkan di atas daun.' },
            { icon: '🐛', label: '2. Ulat Beluncas', desc: 'Ulat keluar daripada telur dan makan daun.' },
            { icon: '🫛', label: '3. Kepompong', desc: 'Ulat membina kepompong untuk bertukar rupa.' },
            { icon: '🦋', label: '4. Rama-rama', desc: 'Rama-rama cantik keluar dan terbang!' }
          ]
        },
        {
          title: 'Kitaran Hidup Katak (Anak Katak kepada Katak Dewasa)',
          color: 'border-sky-400 from-sky-50 to-lime-50',
          stages: [
            { icon: '🫧', label: '1. Telur Katak', desc: 'Telur katak terapung di dalam air.' },
            { icon: '🐟', label: '2. Berudu (Anak Katak)', desc: 'Berenang di air dengan ekor dan insang.' },
            { icon: '🐸', label: '3. Katak Muda', desc: 'Kaki mula tumbuh dan ekor makin pendek.' },
            { icon: '🐸', label: '4. Katak Dewasa', desc: 'Boleh melompat di darat dan berenang di air!' }
          ]
        }
      ];

      return `
        <div class="space-y-4">
          ${lifecycles.map(lc => `
            <div class="p-4 sm:p-5 rounded-3xl bg-gradient-to-r ${lc.color} border-3 shadow-sm space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <h4 class="text-base sm:text-lg font-black text-slate-900">🔄 ${lc.title}</h4>
                <button onclick="sebutPerkataan('${lc.title}')" class="btn-3d px-3 py-1 rounded-xl bg-white border border-slate-300 text-xs font-extrabold">🔊 Dengar</button>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-${lc.stages.length} gap-2.5">
                ${lc.stages.map(st => `
                  <button onclick="triggerCardAnim(this, 'anim-hop'); playChime(); sebutPerkataan('${st.label}. ${st.desc}'); addStars(1);" class="p-3 rounded-2xl bg-white border-2 border-slate-200 hover:border-emerald-500 transition-all text-center shadow-2xs space-y-1">
                    <div class="animal-emoji text-4xl sm:text-5xl">${st.icon}</div>
                    <div class="text-sm font-black text-emerald-950">${st.label}</div>
                    <div class="text-xs font-semibold text-slate-600 leading-snug">${st.desc}</div>
                  </button>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }
  }
};

function loadTilawahUnit(unitNum) {
  currentTilawahUnit = unitNum;
  playPop();

  for (let i = 1; i <= 7; i++) {
    const btn = document.getElementById(`btn-unit-${i}`);
    if (btn) {
      btn.className = (i === unitNum)
        ? 'unit-btn px-2 py-2.5 rounded-2xl font-extrabold text-xs sm:text-sm transition-all bg-emerald-600 text-white shadow-md'
        : 'unit-btn px-2 py-2.5 rounded-2xl font-extrabold text-xs sm:text-sm transition-all bg-emerald-50 text-emerald-900 border border-emerald-300 hover:bg-emerald-100';
    }
  }

  const unit = tilawahUnitsData[unitNum];
  if (unit) {
    const titleEl = document.getElementById('tilawah-active-title');
    if (titleEl) titleEl.textContent = unit.title;
    const stageEl = document.getElementById('tilawah-stage-content');
    if (stageEl) stageEl.innerHTML = unit.render();
  }

  const badge = document.getElementById('unit-step-badge');
  if (badge) badge.textContent = `Unit ${unitNum} / 7`;
  const btnPrev = document.getElementById('btn-unit-prev');
  const btnNext = document.getElementById('btn-unit-next');
  if (btnPrev) btnPrev.disabled = (unitNum <= 1);
  if (btnNext) btnNext.disabled = (unitNum >= 7);
  if (btnPrev) btnPrev.style.opacity = unitNum <= 1 ? '0.5' : '1';
  if (btnNext) btnNext.style.opacity = unitNum >= 7 ? '0.5' : '1';
}

function prevUnit() {
  if (currentTilawahUnit > 1) loadTilawahUnit(currentTilawahUnit - 1);
}

function nextUnit() {
  if (currentTilawahUnit < 7) loadTilawahUnit(currentTilawahUnit + 1);
}

// ==========================================================
// 7. TAB 2: KENALI HABITAT + PADANKAN GAMBAR + TEKA HABITAT
// ==========================================================
let matchPairs = [];
let selectedMatchPic = null;
let matchedIds = new Set();
let matchRound = 0;

let habitatQuizIdx = 0;
let habitatQuizScore = 0;
const habitatQuizItems = [
  { id: 'gajah', answer: 'darat' },
  { id: 'lumba', answer: 'air' },
  { id: 'burung', answer: 'udara' },
  { id: 'arnab', answer: 'darat' },
  { id: 'sotong', answer: 'air' },
  { id: 'lebah', answer: 'udara' },
  { id: 'harimau', answer: 'darat' },
  { id: 'penyu', answer: 'air' }
];

function startPadankanGame() {
  const pool = ['kucing', 'gajah', 'harimau', 'arnab', 'ikan', 'penyu', 'burung', 'ramarama', 'lebah', 'lembu', 'ayam', 'sotong'];
  const startOffset = (matchRound * 6) % pool.length;
  const chosenIds = [];
  for (let i = 0; i < 6; i++) {
    chosenIds.push(pool[(startOffset + i) % pool.length]);
  }
  matchPairs = chosenIds.map(id => animalMasterList.find(a => a.id === id)).filter(Boolean);
  selectedMatchPic = null;
  matchedIds = new Set();
  renderPadankanUI();
}

function renderPadankanUI() {
  const stage = document.getElementById('bacaan-stage-content');
  if (!stage) return;

  const shuffledNames = [...matchPairs].sort((a, b) => a.name.localeCompare(b.name));
  const doneAll = matchedIds.size === matchPairs.length;

  stage.innerHTML = `
    <div class="space-y-4">
      <div class="bg-gradient-to-r from-emerald-50 via-yellow-50 to-sky-50 p-4 rounded-2xl border-2 border-emerald-300 flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 class="text-base sm:text-lg font-black text-emerald-950">🧩 Aktiviti 1: Padankan Gambar Haiwan Dengan Nama</h3>
          <p class="text-xs sm:text-sm font-semibold text-slate-700">Langkah 1: Tekan satu gambar haiwan. Langkah 2: Tekan nama haiwan yang betul!</p>
        </div>
        <div class="flex items-center gap-2">
          <span class="px-3 py-1 rounded-full bg-emerald-600 text-white text-xs sm:text-sm font-black">Betul: ${matchedIds.size} / ${matchPairs.length}</span>
          <button onclick="matchRound++; startPadankanGame();" class="btn-3d px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-amber-950 font-extrabold text-xs">🔄 Pusingan Baru</button>
        </div>
      </div>

      ${doneAll ? `
        <div class="p-4 rounded-2xl bg-emerald-100 border-2 border-emerald-500 text-center space-y-2">
          <div class="text-4xl">🎉</div>
          <p class="text-base sm:text-lg font-black text-emerald-950">Syabas! Semua ${matchPairs.length} haiwan berjaya dipadankan!</p>
          <button onclick="matchRound++; startPadankanGame();" class="btn-3d px-4 py-2 rounded-xl bg-emerald-600 text-white font-extrabold text-xs sm:text-sm">Main Pusingan Seterusnya ➡️</button>
        </div>
      ` : ''}

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="space-y-2">
          <h4 class="text-xs sm:text-sm font-black text-sky-900">1️⃣ Pilih Gambar Haiwan:</h4>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            ${matchPairs.map(a => {
              const isMatched = matchedIds.has(a.id);
              const isSelected = selectedMatchPic === a.id;
              return `
                <button ${isMatched ? 'disabled' : ''} onclick="selectMatchPicture('${a.id}')" class="p-4 rounded-2xl border-3 transition-all text-center ${isMatched ? 'bg-emerald-100 border-emerald-500 opacity-70' : isSelected ? 'bg-amber-100 border-amber-500 scale-105 shadow-md' : 'bg-white border-sky-300 hover:border-sky-500'}">
                  <div class="text-5xl">${a.emoji}</div>
                  <div class="text-xs font-extrabold mt-1 text-slate-600">${isMatched ? '✅ ' + a.name : isSelected ? 'Dipilih!' : 'Klik Saya'}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="space-y-2">
          <h4 class="text-xs sm:text-sm font-black text-amber-900">2️⃣ Pilih Nama Haiwan:</h4>
          <div class="grid grid-cols-2 gap-2.5">
            ${shuffledNames.map(a => {
              const isMatched = matchedIds.has(a.id);
              return `
                <button ${isMatched ? 'disabled' : ''} onclick="selectMatchName('${a.id}')" class="btn-3d p-4 rounded-2xl border-3 transition-all text-center font-black text-base sm:text-lg ${isMatched ? 'bg-emerald-500 text-white border-emerald-600' : 'bg-white text-slate-900 border-amber-400 hover:bg-amber-50'}">
                  ${isMatched ? '✅ ' : '🏷️ '}${a.name}
                </button>
              `;
            }).join('')}
          </div>
          <div id="padankan-feedback" class="hidden p-3 rounded-2xl text-xs sm:text-sm font-extrabold text-center"></div>
        </div>
      </div>
    </div>
  `;
}

function selectMatchPicture(id) {
  playPop();
  selectedMatchPic = id;
  renderPadankanUI();
}

function selectMatchName(id) {
  if (!selectedMatchPic) {
    const fb = document.getElementById('padankan-feedback');
    if (fb) {
      fb.className = 'p-3 rounded-2xl text-xs sm:text-sm font-extrabold text-center bg-amber-100 text-amber-950 border border-amber-400';
      fb.textContent = '👆 Sila pilih gambar haiwan dahulu di sebelah kiri!';
      fb.classList.remove('hidden');
    }
    return;
  }

  const target = animalMasterList.find(a => a.id === id);
  if (selectedMatchPic === id) {
    matchedIds.add(id);
    selectedMatchPic = null;
    playFanfare();
    addStars(2);
    sebutPerkataan(`Betul! Ini ${target ? target.name : ''}.`);
    renderPadankanUI();
  } else {
    playWrongBuzz();
    selectedMatchPic = null;
    renderPadankanUI();
    const fb = document.getElementById('padankan-feedback');
    if (fb) {
      fb.className = 'p-3 rounded-2xl text-xs sm:text-sm font-extrabold text-center bg-rose-100 text-rose-900 border border-rose-300';
      fb.textContent = '💡 Belum tepat! Cuba padankan semula ya.';
      fb.classList.remove('hidden');
    }
  }
}

function renderTekaHabitatUI() {
  const stage = document.getElementById('bacaan-stage-content');
  if (!stage) return;

  const item = habitatQuizItems[habitatQuizIdx];
  const animal = animalMasterList.find(a => a.id === item.id);
  if (!animal) return;

  stage.innerHTML = `
    <div class="space-y-4">
      <div class="bg-gradient-to-r from-sky-50 to-emerald-50 p-4 rounded-2xl border-2 border-sky-300 flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 class="text-base sm:text-lg font-black text-sky-950">🗺️ Aktiviti 3: Kenal Pasti Habitat Haiwan</h3>
          <p class="text-xs sm:text-sm font-semibold text-slate-700">Lihat haiwan di bawah dan pilih habitat yang betul!</p>
        </div>
        <span class="px-3 py-1 rounded-full bg-indigo-600 text-white text-xs sm:text-sm font-black">Skor: ${habitatQuizScore} • Soalan ${habitatQuizIdx + 1}/${habitatQuizItems.length}</span>
      </div>

      <div class="p-6 rounded-3xl bg-gradient-to-b from-white to-sky-50 border-3 border-sky-300 text-center space-y-4 shadow-sm">
        <div onclick="interactAnimalCard(this, '${animal.id}')" class="cursor-pointer inline-block">
          <div class="animal-emoji text-7xl sm:text-8xl">${animal.emoji}</div>
        </div>
        <h4 class="text-2xl sm:text-3xl font-black text-emerald-950">${animal.name}</h4>
        <p class="text-sm font-bold text-slate-600">Di manakah habitat bagi haiwan ini?</p>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto">
          <button onclick="checkTekaHabitat('darat')" class="btn-3d p-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-base flex items-center justify-center gap-2">
            <span class="text-2xl">🌳</span> <span>Habitat Darat</span>
          </button>
          <button onclick="checkTekaHabitat('air')" class="btn-3d p-4 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-black text-base flex items-center justify-center gap-2">
            <span class="text-2xl">🌊</span> <span>Habitat Air</span>
          </button>
          <button onclick="checkTekaHabitat('udara')" class="btn-3d p-4 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-black text-base flex items-center justify-center gap-2">
            <span class="text-2xl">☁️</span> <span>Habitat Udara</span>
          </button>
        </div>

        <div id="teka-habitat-feedback" class="hidden p-3.5 rounded-2xl text-sm font-extrabold max-w-xl mx-auto"></div>
        <div class="pt-1">
          <button onclick="nextTekaHabitat()" id="btn-next-teka-habitat" class="hidden btn-3d px-5 py-2.5 rounded-2xl bg-indigo-600 text-white font-extrabold text-sm">Haiwan Seterusnya ➡️</button>
        </div>
      </div>
    </div>
  `;
}

function checkTekaHabitat(choice) {
  const item = habitatQuizItems[habitatQuizIdx];
  const animal = animalMasterList.find(a => a.id === item.id);
  const fb = document.getElementById('teka-habitat-feedback');
  const nextBtn = document.getElementById('btn-next-teka-habitat');
  if (!fb || !animal) return;

  if (choice === item.answer) {
    habitatQuizScore++;
    playFanfare();
    addStars(2);
    sebutPerkataan(`Betul! ${animal.name} tinggal di habitat ${item.answer}.`);
    fb.className = 'p-3.5 rounded-2xl text-sm font-extrabold max-w-xl mx-auto bg-emerald-100 text-emerald-950 border-2 border-emerald-400';
    fb.textContent = `🎉 Betul! ${animal.name} hidup di ${animal.tempat} (${item.answer.toUpperCase()}). +2 Bintang!`;
  } else {
    playWrongBuzz();
    fb.className = 'p-3.5 rounded-2xl text-sm font-extrabold max-w-xl mx-auto bg-rose-100 text-rose-950 border-2 border-rose-300';
    fb.textContent = `💡 Kurang tepat. Cuba fikir: ${animal.name} bergerak dengan cara "${animal.gerak}".`;
  }
  fb.classList.remove('hidden');
  if (nextBtn) nextBtn.classList.remove('hidden');
}

function nextTekaHabitat() {
  playPop();
  habitatQuizIdx = (habitatQuizIdx + 1) % habitatQuizItems.length;
  renderTekaHabitatUI();
}

function switchBacaanSub(subId) {
  currentBacaanSub = subId;
  playPop();

  ['darat', 'air', 'udara', 'padankan', 'kenalhabitat'].forEach(k => {
    const b = document.getElementById(`btn-bacaan-${k}`);
    if (b) {
      b.className = (k === subId)
        ? 'bacaan-sub-btn px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all bg-emerald-600 text-white shadow-sm'
        : 'bacaan-sub-btn px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all text-slate-700 hover:bg-white';
    }
  });

  if (subId === 'padankan') {
    if (matchPairs.length === 0) startPadankanGame();
    else renderPadankanUI();
    return;
  }
  if (subId === 'kenalhabitat') {
    renderTekaHabitatUI();
    return;
  }

  const stage = document.getElementById('bacaan-stage-content');
  if (!stage) return;

  const meta = {
    darat: { title: '🌳 Habitat Darat (Hutan, Padang & Rumah)', desc: 'Haiwan darat berjalan, berlari atau melompat di atas tanah.', bg: 'from-emerald-50 to-amber-50 border-emerald-400' },
    air: { title: '🌊 Habitat Air (Lautan, Sungai & Terumbu Karang)', desc: 'Haiwan air berenang di dalam air menggunakan sirip atau sesungut.', bg: 'from-sky-50 to-cyan-50 border-sky-400' },
    udara: { title: '☁️ Habitat Udara (Langit, Pokok & Gua)', desc: 'Haiwan udara mempunyai sayap untuk terbang bebas di udara.', bg: 'from-amber-50 to-sky-50 border-amber-400' }
  }[subId];

  const list = animalMasterList.filter(a => a.habitat === subId);

  stage.innerHTML = `
    <div class="space-y-4">
      <div class="bg-gradient-to-r ${meta.bg} p-4 rounded-2xl border-2 flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 class="text-base sm:text-lg font-black text-slate-900">${meta.title}</h3>
          <p class="text-xs sm:text-sm font-semibold text-slate-700">${meta.desc}</p>
        </div>
        <button onclick="sebutPerkataan('${meta.title}. ${meta.desc}')" class="btn-3d px-3 py-1.5 rounded-xl bg-white border-2 border-slate-300 text-xs font-extrabold">🔊 Dengar</button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        ${list.map(a => renderUnitAnimalCard(a, subId === 'air' ? 'border-sky-400' : subId === 'udara' ? 'border-amber-400' : 'border-emerald-400', 'bg-white', `
          <p class="text-xs font-bold text-slate-700 mt-1">🏡 ${a.tempat}</p>
          <p class="text-xs font-semibold text-slate-600">🍽️ ${a.makanan}</p>
        `)).join('')}
      </div>
    </div>
  `;
}

// ==========================================================
// 8. TAB 3: TEKA BUNYI HAIWAN & KAD GERAK (AKTIVITI 4)
// ==========================================================
const tekaBunyiQuestions = [
  { id: 'kucing', soundHint: 'Meow! Meow!', choices: ['kucing', 'anjing', 'lembu', 'ayam'] },
  { id: 'lembu', soundHint: 'Moooo!', choices: ['kambing', 'lembu', 'kucing', 'burung'] },
  { id: 'ayam', soundHint: 'Kok-kok-kok!', choices: ['burung', 'katak', 'ayam', 'anjing'] },
  { id: 'kambing', soundHint: 'Mbeeeek!', choices: ['lembu', 'kucing', 'kambing', 'singa'] },
  { id: 'anjing', soundHint: 'Guk! Guk!', choices: ['anjing', 'ayam', 'kambing', 'katak'] },
  { id: 'katak', soundHint: 'Ong! Ong!', choices: ['burung', 'katak', 'kucing', 'lembu'] }
];
let tekaBunyiIdx = 0;
let tekaBunyiScore = 0;

function renderTekaBunyiGame() {
  const box = document.getElementById('teka-bunyi-box');
  if (!box) return;
  const q = tekaBunyiQuestions[tekaBunyiIdx];
  const answerAnimal = animalMasterList.find(a => a.id === q.id);

  box.innerHTML = `
    <div class="flex items-center justify-between flex-wrap gap-2">
      <div>
        <h3 class="text-base sm:text-xl font-black text-amber-950">🎵 Aktiviti 4: Teka Bunyi Haiwan Misteri!</h3>
        <p class="text-xs sm:text-sm font-semibold text-amber-900">Tekan butang dengar bunyi, kemudian teka haiwan mana yang bersuara!</p>
      </div>
      <span class="px-3 py-1 rounded-full bg-amber-600 text-white text-xs sm:text-sm font-black">Skor: ${tekaBunyiScore} • Soalan ${tekaBunyiIdx + 1}/${tekaBunyiQuestions.length}</span>
    </div>

    <div class="flex flex-col sm:flex-row items-center gap-3 pt-1">
      <button onclick="playAnimalSound('${q.id}'); sebutPerkataan('${q.soundHint}');" class="btn-3d px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm sm:text-base flex items-center gap-2 shadow-md">
        <span class="text-2xl">🔊</span> <span>Mainkan Bunyi Haiwan!</span>
      </button>
      <span class="text-xs sm:text-sm font-extrabold text-slate-700 bg-white px-3 py-1.5 rounded-xl border border-amber-300">Petunjuk Bunyi: "${q.soundHint}"</span>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
      ${q.choices.map(cid => {
        const ca = animalMasterList.find(a => a.id === cid);
        if (!ca) return '';
        return `
          <button onclick="checkTekaBunyi('${ca.id}')" class="btn-3d p-3 rounded-2xl bg-white border-2 border-amber-400 hover:bg-amber-100 text-center space-y-1 transition-all">
            <div class="text-4xl">${ca.emoji}</div>
            <div class="text-sm font-black text-slate-900">${ca.name}</div>
          </button>
        `;
      }).join('')}
    </div>

    <div id="teka-bunyi-feedback" class="hidden p-3 rounded-2xl text-xs sm:text-sm font-extrabold"></div>
    <div class="flex justify-end">
      <button onclick="nextTekaBunyi()" id="btn-next-teka-bunyi" class="hidden btn-3d px-4 py-2 rounded-xl bg-indigo-600 text-white font-extrabold text-xs sm:text-sm">Bunyi Seterusnya ➡️</button>
    </div>
  `;
}

function checkTekaBunyi(chosenId) {
  const q = tekaBunyiQuestions[tekaBunyiIdx];
  const ans = animalMasterList.find(a => a.id === q.id);
  const fb = document.getElementById('teka-bunyi-feedback');
  const nextBtn = document.getElementById('btn-next-teka-bunyi');
  if (!fb || !ans) return;

  if (chosenId === q.id) {
    tekaBunyiScore++;
    playFanfare();
    addStars(2);
    sebutPerkataan(`Hebat! Itu bunyi ${ans.name}.`);
    fb.className = 'p-3 rounded-2xl text-xs sm:text-sm font-extrabold bg-emerald-100 text-emerald-950 border-2 border-emerald-400';
    fb.textContent = `🎉 Betul! Itu ialah ${ans.name} (${ans.soundText}). +2 Bintang!`;
  } else {
    playWrongBuzz();
    fb.className = 'p-3 rounded-2xl text-xs sm:text-sm font-extrabold bg-rose-100 text-rose-950 border-2 border-rose-300';
    fb.textContent = '💡 Cuba dengar bunyi itu sekali lagi ya!';
  }
  fb.classList.remove('hidden');
  if (nextBtn) nextBtn.classList.remove('hidden');
}

function nextTekaBunyi() {
  playPop();
  tekaBunyiIdx = (tekaBunyiIdx + 1) % tekaBunyiQuestions.length;
  renderTekaBunyiGame();
}

function renderKidsHafazan() {
  const sel = document.getElementById('kids-hafazan-select');
  const key = (sel && sel.value) || 'semua';
  const container = document.getElementById('kids-hafazan-verses');
  if (!container) return;

  const filterMap = {
    semua: ['kucing', 'lembu', 'ayam', 'kambing', 'anjing', 'katak', 'burung', 'singa'],
    ladang: ['kucing', 'lembu', 'ayam', 'kambing', 'anjing'],
    hutan: ['singa', 'harimau', 'gajah', 'burung', 'katak']
  };
  const ids = filterMap[key] || filterMap.semua;
  const animals = ids.map(id => animalMasterList.find(a => a.id === id)).filter(Boolean);

  container.innerHTML = animals.map((a, idx) => `
    <div class="lesson-card-pop p-4 rounded-3xl bg-gradient-to-r from-amber-50 via-yellow-50 to-white border-2 border-amber-300 shadow-sm space-y-3" style="animation-delay: ${(idx * 0.06).toFixed(2)}s;">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-16 h-16 rounded-2xl bg-white border-2 border-amber-400 flex items-center justify-center shadow-xs">
            <span class="animal-emoji text-5xl">${a.emoji}</span>
          </div>
          <div>
            <h4 class="text-lg sm:text-xl font-black text-slate-900 ${isPeekBlind ? 'blur-md select-none' : ''}">${a.name}</h4>
            <p class="text-xs sm:text-sm font-bold text-amber-800">Bunyi: "${a.soundText}" • ${a.gerak}</p>
          </div>
        </div>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-200">
        <div class="flex items-center gap-1.5">
          <button onclick="playAnimalSound('${a.id}'); triggerCardAnim(this.closest('.lesson-card-pop'), '${a.anim}');" class="btn-3d px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-extrabold">🔊 Bunyi</button>
          <button onclick="sebutPerkataan('${a.name}. ${a.gerak}');" class="btn-3d px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold">🗣️ Sebut</button>
          <button onclick="triggerCardAnim(this.closest('.lesson-card-pop'), '${a.anim}'); playPop();" class="btn-3d px-3 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-extrabold">✨ Gerak!</button>
        </div>
        <div class="flex items-center gap-1">
          ${[1, 2, 3, 4, 5].map(() => `
            <button onclick="bloomFlower(this, event)" class="w-7 h-7 rounded-lg text-xs border border-amber-400 bg-white text-amber-700 hover:scale-110 transition-all flex items-center justify-center shadow-2xs" title="Tekan untuk kumpul bintang ulangan!">🐾</button>
          `).join('')}
        </div>
      </div>
    </div>
  `).join('');
}

function bloomFlower(btn, event) {
  if (event && event.stopPropagation) event.stopPropagation();
  playBeep(740, 'triangle', 0.1);
  if (btn.classList.contains('bg-emerald-600')) {
    btn.classList.remove('bg-emerald-600', 'text-white');
    btn.innerHTML = '🐾';
  } else {
    btn.classList.add('bg-emerald-600', 'text-white');
    btn.innerHTML = '⭐';
    addStars(1);
  }
}

function togglePeekEye() {
  isPeekBlind = !isPeekBlind;
  playPop();
  const btn = document.getElementById('btn-peek-eye');
  const label = document.getElementById('label-peek-eye');
  if (label) label.textContent = isPeekBlind ? 'Buka Nama' : 'Tutup Nama';
  if (btn && btn.firstElementChild) btn.firstElementChild.textContent = isPeekBlind ? '👀' : '🙈';
  renderKidsHafazan();
}

// ==========================================================
// 9. TAB 4: MAKANAN HAIWAN & KITARAN HIDUP
// ==========================================================
const kefTopicsData = {
  herbivor: {
    badge: 'Pemakan Tumbuhan Sahaja',
    latar: 'Haiwan herbivor ialah haiwan yang hanya makan tumbuh-tumbuhan seperti daun hijau, rumput, sayur-sayuran, buah-buahan dan nektar bunga.',
    inti: [
      'Mempunyai gigi geraham yang rata untuk mengisar dan melumatkan tumbuhan.',
      'Biasanya tinggal di kawasan yang mempunyai banyak rumput dan pokok seperti hutan dan padang.',
      'Contoh utama: Gajah, Arnab, Lembu, Kambing, Rama-rama dan Lebah.'
    ],
    pengajaran: [
      'Gajah menggunakan belalainya yang panjang untuk mencapai daun tinggi di atas pokok (Buku PDF m/s 34).',
      'Kita perlu menjaga tumbuh-tumbuhan dan hutan agar haiwan herbivor sentiasa mendapat makanan.'
    ],
    animals: ['gajah', 'arnab', 'lembu', 'kambing', 'ramarama', 'lebah']
  },
  karnivor: {
    badge: 'Pemakan Daging / Haiwan Lain',
    latar: 'Haiwan karnivor ialah haiwan yang hanya makan daging atau memburu haiwan lain sebagai sumber tenaga untuk hidup.',
    inti: [
      'Mempunyai gigi taring yang tajam dan cakar yang kuat untuk menangkap mangsa.',
      'Bergerak pantas untuk memburu di darat atau di dalam lautan.',
      'Contoh utama: Harimau, Singa, Ikan Paus, Ikan Lumba-lumba, Sotong dan Katak.'
    ],
    pengajaran: [
      'Singa dan harimau tergolong dalam keluarga kucing besar yang memburu daging (Buku PDF m/s 12–15).',
      'Haiwan karnivor membantu mengawal keseimbangan populasi haiwan di alam semula jadi.'
    ],
    animals: ['harimau', 'singa', 'paus', 'lumba', 'sotong', 'katak']
  },
  omnivor: {
    badge: 'Pemakan Tumbuhan & Haiwan',
    latar: 'Haiwan omnivor ialah haiwan yang makan kedua-dua jenis makanan iaitu tumbuh-tumbuhan dan daging atau haiwan kecil.',
    inti: [
      'Mempunyai gabungan gigi tajam dan gigi rata supaya mudah makan pelbagai makanan.',
      'Mudah menyesuaikan diri di pelbagai habitat seperti rumah, kampung, hutan dan sungai.',
      'Contoh utama: Ayam, Kucing, Anjing, Burung, Penyu, Ikan dan Kelawar.'
    ],
    pengajaran: [
      'Ayam suka makan bijirin jagung serta ulat atau cacing kecil di halaman.',
      'Beruang panda makan buluh, manakala kebanyakan beruang lain dan kelawar buah juga makan serangga atau buah (Buku PDF m/s 19 & 29).'
    ],
    animals: ['ayam', 'kucing', 'anjing', 'burung', 'penyu', 'kelawar']
  },
  kitaran: {
    badge: '3 Kitaran Hidup Tahun 1',
    latar: 'Setiap haiwan mengalami perubahan saiz dan rupa daripada kecil hingga menjadi haiwan dewasa. Proses ini dipanggil kitaran hidup haiwan.',
    inti: [
      'Ayam: Telur 🥚 ➔ Anak Ayam 🐣 ➔ Ayam Dewasa 🐔.',
      'Rama-rama: Telur 🥚 ➔ Ulat Beluncas 🐛 ➔ Kepompong 🫛 ➔ Rama-rama 🦋.',
      'Katak: Telur 🫧 ➔ Berudu (Anak Katak) 🐟 ➔ Katak Muda 🐸 ➔ Katak Dewasa 🐸.'
    ],
    pengajaran: [
      'Anak burung dan anak penyu menetas daripada telur yang dijaga dengan baik (Buku PDF m/s 52 & 64).',
      'Kita hendaklah menyayangi anak-anak haiwan dan tidak mengganggu sarang atau telurnya.'
    ],
    animals: ['ayam', 'ramarama', 'katak']
  }
};

function switchKefahamanSurah(key) {
  currentKefTopic = key;
  playPop();

  ['herbivor', 'karnivor', 'omnivor', 'kitaran'].forEach(k => {
    const b = document.getElementById(`kef-btn-${k}`);
    if (b) {
      b.className = (k === key)
        ? 'kef-filter-btn px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold bg-emerald-600 text-white shadow-sm'
        : 'kef-filter-btn px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold bg-white text-slate-700 hover:bg-amber-100';
    }
  });

  const d = kefTopicsData[key];
  if (!d) return;

  const badgeEl = document.getElementById('kef-badge');
  if (badgeEl) badgeEl.textContent = d.badge;
  const latarEl = document.getElementById('kef-latar');
  if (latarEl) latarEl.textContent = d.latar;
  const intiEl = document.getElementById('kef-inti');
  if (intiEl) intiEl.innerHTML = d.inti.map(i => `<li>${i}</li>`).join('');
  const pengEl = document.getElementById('kef-pengajaran');
  if (pengEl) pengEl.innerHTML = d.pengajaran.map(p => `<li>${p}</li>`).join('');

  const stream = document.getElementById('kef-verses-stream');
  if (stream) {
    stream.innerHTML = d.animals.map(id => {
      const a = animalMasterList.find(item => item.id === id);
      if (!a) return '';
      return renderUnitAnimalCard(a, 'border-amber-400', 'bg-white', `
        <p class="text-xs sm:text-sm font-bold text-emerald-800 mt-1">🍽️ Makanan: ${a.makanan}</p>
        <p class="text-xs font-semibold text-slate-600">💡 ${a.fact}</p>
      `);
    }).join('');
  }
}

// ==========================================================
// 10. TAB 5: KUMPUL HAIWAN MENGIKUT HABITAT (AKTIVITI 5)
// ==========================================================
const orchardAnimalIds = ['kucing', 'gajah', 'harimau', 'arnab', 'ikan', 'paus', 'penyu', 'sotong', 'burung', 'ramarama', 'lebah', 'kelawar'];
let activeFruitIndex = 0;

function renderFruitsOrchard() {
  const grid = document.getElementById('fruits-orchard-grid');
  if (!grid) return;
  grid.innerHTML = '';

  orchardAnimalIds.forEach((id, idx) => {
    const item = animalMasterList.find(a => a.id === id);
    if (!item) return;
    const isDone = animalsCollected.has(item.id);
    const btn = document.createElement('button');
    btn.className = `fruit-btn p-3 rounded-2xl border-3 ${isDone ? 'bg-emerald-100 border-emerald-500' : idx === activeFruitIndex ? 'border-amber-500 bg-amber-50 scale-105' : 'bg-white border-lime-400'} hover:border-amber-500 hover:scale-105 shadow-sm flex flex-col items-center justify-center transition-all group`;
    btn.innerHTML = `
      <span class="text-3xl sm:text-4xl group-hover:scale-110 transition-transform">${item.emoji}</span>
      <span class="text-xs sm:text-sm font-black text-emerald-950 mt-1 truncate max-w-[90px]">${item.name}</span>
      <span class="text-[10px] font-bold px-2 py-0.5 rounded-full mt-0.5 ${isDone ? 'bg-emerald-600 text-white' : 'bg-amber-100 text-amber-900'}">${isDone ? '✅ Pulang' : 'Pilih'}</span>
    `;
    btn.onclick = () => selectFruitDrill(idx);
    grid.appendChild(btn);
  });

  updateActiveFruitCard();
  updateHabitatBasketsUI();
}

function selectFruitDrill(idx) {
  activeFruitIndex = idx;
  playChime();
  renderFruitsOrchard();
  playHarvestVoice();
}

function updateActiveFruitCard() {
  const id = orchardAnimalIds[activeFruitIndex];
  const item = animalMasterList.find(a => a.id === id);
  if (!item) return;

  const iconEl = document.getElementById('fruit-big-icon');
  const badgeEl = document.getElementById('fruit-badge');
  const nameEl = document.getElementById('fruit-arabic');
  const clueEl = document.getElementById('fruit-translit');
  const foodEl = document.getElementById('fruit-tajweed');

  if (iconEl) iconEl.textContent = item.emoji;
  if (badgeEl) badgeEl.textContent = animalsCollected.has(item.id) ? '✅ Sudah Di Habitat' : 'Haiwan Pilihan';
  if (nameEl) nameEl.textContent = item.name;
  if (clueEl) clueEl.textContent = `Petunjuk: ${item.gerak}.`;
  if (foodEl) foodEl.textContent = `Makanan: ${item.makanan} (${item.diet})`;
}

function playHarvestVoice() {
  const id = orchardAnimalIds[activeFruitIndex];
  const item = animalMasterList.find(a => a.id === id);
  if (!item) return;
  playAnimalSound(item.id);
  sebutPerkataan(`${item.name}. ${item.gerak}.`);
}

function updateHabitatBasketsUI() {
  const daratList = [];
  const airList = [];
  const udaraList = [];
  animalsCollected.forEach(id => {
    const a = animalMasterList.find(x => x.id === id);
    if (!a) return;
    if (a.habitat === 'darat') daratList.push(a.emoji);
    if (a.habitat === 'air') airList.push(a.emoji);
    if (a.habitat === 'udara') udaraList.push(a.emoji);
  });

  const dEl = document.getElementById('basket-darat-list');
  const aEl = document.getElementById('basket-air-list');
  const uEl = document.getElementById('basket-udara-list');
  if (dEl) dEl.textContent = daratList.length ? daratList.join(' ') : '—';
  if (aEl) aEl.textContent = airList.length ? airList.join(' ') : '—';
  if (uEl) uEl.textContent = udaraList.length ? udaraList.join(' ') : '—';

  const countEl = document.getElementById('orchard-plucked-count');
  const headerCountEl = document.getElementById('fruit-counter');
  if (countEl) countEl.textContent = `${animalsCollected.size} / ${orchardAnimalIds.length}`;
  if (headerCountEl) headerCountEl.textContent = animalsCollected.size;
}

function confirmHabitatDrop(chosenHabitat) {
  const id = orchardAnimalIds[activeFruitIndex];
  const item = animalMasterList.find(a => a.id === id);
  const fb = document.getElementById('habitat-game-feedback');
  if (!item || !fb) return;

  if (chosenHabitat === item.habitat) {
    const isNew = !animalsCollected.has(item.id);
    animalsCollected.add(item.id);
    playFanfare();
    if (isNew) addStars(2);
    sebutPerkataan(`Betul! ${item.name} pulang ke habitat ${item.habitat}.`);

    fb.className = 'mt-2.5 p-2.5 rounded-xl text-xs sm:text-sm font-extrabold text-center bg-emerald-100 text-emerald-950 border-2 border-emerald-400';
    fb.textContent = animalsCollected.size === orchardAnimalIds.length
      ? '🏆 Syabas! Semua 12 haiwan sudah pulang ke habitat masing-masing!'
      : `🎉 Betul! ${item.name} tinggal di ${item.tempat}! (+2 Bintang)`;
    fb.classList.remove('hidden');

    // Auto-select next uncollected animal
    const nextIdx = orchardAnimalIds.findIndex(aid => !animalsCollected.has(aid));
    if (nextIdx !== -1) activeFruitIndex = nextIdx;
    renderFruitsOrchard();
  } else {
    playWrongBuzz();
    fb.className = 'mt-2.5 p-2.5 rounded-xl text-xs sm:text-sm font-extrabold text-center bg-rose-100 text-rose-950 border-2 border-rose-300';
    fb.textContent = `💡 Kurang tepat! Cuba ingat semula di mana ${item.name} tinggal.`;
    fb.classList.remove('hidden');
  }
}

// ==========================================================
// 11. TAB 6: KUIZ BINTANG DUNIA HAIWAN (10 SOALAN + MARKAH)
// ==========================================================
const allQuizQuestions = [
  {
    emoji: '🐾',
    q: 'Manakah antara berikut merupakan ciri-ciri benda hidup bagi haiwan?',
    options: ['Tidak boleh bergerak', 'Bernafas, bergerak, makan dan membiak', 'Boleh membuat makanan sendiri seperti pokok', 'Diperbuat daripada batu'],
    correct: 1,
    explain: 'Haiwan ialah benda hidup yang bernafas, bergerak, makan, minum, membesar dan membiak.'
  },
  {
    emoji: '🐘',
    q: 'Haiwan manakah yang tinggal di darat dan mempunyai belalai panjang?',
    options: ['Ikan Paus', 'Gajah', 'Kelawar', 'Penyu'],
    correct: 1,
    explain: 'Gajah tinggal di hutan (darat) dan menggunakan belalainya untuk mengambil daun dan air.'
  },
  {
    emoji: '🐬',
    q: 'Di manakah habitat bagi ikan, ikan paus, ikan lumba-lumba, penyu dan sotong?',
    options: ['Habitat Udara', 'Habitat Darat', 'Habitat Air', 'Di dalam gua batu'],
    correct: 2,
    explain: 'Semua haiwan tersebut hidup di dalam air seperti lautan dan sungai (Habitat Air).'
  },
  {
    emoji: '🦇',
    q: 'Haiwan udara manakah yang aktif terbang pada waktu malam?',
    options: ['Kelawar', 'Arnab', 'Lembu', 'Sotong'],
    correct: 0,
    explain: 'Kelawar ialah mamalia bersayap yang terbang mencari makanan pada waktu malam.'
  },
  {
    emoji: '🐰',
    q: 'Arnab hanya makan lobak merah, rumput dan daun. Apakah kumpulan makanan arnab?',
    options: ['Karnivor', 'Omnivor', 'Herbivor', 'Serangga'],
    correct: 2,
    explain: 'Haiwan yang makan tumbuh-tumbuhan sahaja dipanggil Herbivor.'
  },
  {
    emoji: '🐯',
    q: 'Harimau dan singa hanya makan daging haiwan lain. Kumpulan apakah ini?',
    options: ['Herbivor', 'Karnivor', 'Omnivor', 'Tumbuhan'],
    correct: 1,
    explain: 'Haiwan yang makan daging atau haiwan lain dipanggil Karnivor.'
  },
  {
    emoji: '🐔',
    q: 'Ayam makan bijirin jagung dan juga cacing kecil. Ayam ialah haiwan:',
    options: ['Omnivor', 'Herbivor', 'Karnivor', 'Haiwan Air'],
    correct: 0,
    explain: 'Haiwan yang makan tumbuhan dan haiwan lain dipanggil Omnivor.'
  },
  {
    emoji: '🐐',
    q: 'Haiwan manakah yang mengeluarkan bunyi "Mbeeeek!"?',
    options: ['Kucing', 'Anjing', 'Kambing', 'Ayam'],
    correct: 2,
    explain: 'Kambing berbunyi "Mbek!", manakala kucing berbunyi "Meow!" dan anjing berbunyi "Guk-guk!".'
  },
  {
    emoji: '🦋',
    q: 'Dalam kitaran hidup rama-rama, apakah peringkat selepas ulat beluncas?',
    options: ['Berudu', 'Kepompong', 'Anak Ayam', 'Telur Katak'],
    correct: 1,
    explain: 'Urutan rama-rama: Telur ➔ Ulat Beluncas ➔ Kepompong ➔ Rama-rama.'
  },
  {
    emoji: '🐸',
    q: 'Apakah nama anak katak yang hidup di dalam air sebelum menjadi katak dewasa?',
    options: ['Anak ayam', 'Ulat beluncas', 'Berudu', 'Anak ikan paus'],
    correct: 2,
    explain: 'Telur katak menetas menjadi berudu (anak katak) yang berenang di dalam air.'
  }
];

let currentQuizIndex = 0;
let quizAnswers = new Array(allQuizQuestions.length).fill(null);

function getQuizScore() {
  return quizAnswers.reduce((acc, ans, idx) => acc + (ans === allQuizQuestions[idx].correct ? 1 : 0), 0);
}

function renderGlobalQuiz() {
  const q = allQuizQuestions[currentQuizIndex];
  const score = getQuizScore();

  const summaryBox = document.getElementById('quiz-summary-box');
  const interactiveBox = document.getElementById('quiz-interactive-box');
  if (summaryBox) summaryBox.classList.add('hidden');
  if (interactiveBox) interactiveBox.classList.remove('hidden');

  const scoreBadge = document.getElementById('kuiz-score-badge');
  if (scoreBadge) scoreBadge.textContent = `Markah: ${score} / ${allQuizQuestions.length}`;

  const progressLabel = document.getElementById('kuiz-progress-label');
  if (progressLabel) progressLabel.textContent = `Soalan ${currentQuizIndex + 1} / ${allQuizQuestions.length}`;

  const bar = document.getElementById('kuiz-progress-bar');
  if (bar) bar.style.width = `${((currentQuizIndex + 1) / allQuizQuestions.length) * 100}%`;

  const visualBadge = document.getElementById('quiz-visual-badge');
  if (visualBadge) visualBadge.textContent = q.emoji;

  const qText = document.getElementById('quiz-question-text');
  if (qText) qText.textContent = `${currentQuizIndex + 1}. ${q.q}`;

  const prevAns = quizAnswers[currentQuizIndex];
  const optContainer = document.getElementById('quiz-options-container');
  if (optContainer) {
    optContainer.innerHTML = '';
    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      let btnStyle = 'bg-white border-indigo-200 hover:border-indigo-500 hover:bg-indigo-50 text-slate-800';
      if (prevAns !== null) {
        if (idx === q.correct) btnStyle = 'border-emerald-500 bg-emerald-100 text-emerald-950';
        else if (idx === prevAns) btnStyle = 'border-rose-400 bg-rose-100 text-rose-950';
        else btnStyle = 'bg-white/70 border-slate-200 text-slate-500';
      }
      btn.className = `p-3.5 rounded-2xl border-2 font-extrabold text-sm sm:text-base text-left transition-all flex items-center gap-2.5 shadow-sm ${btnStyle}`;
      btn.disabled = prevAns !== null;
      btn.innerHTML = `
        <span class="w-7 h-7 rounded-full bg-indigo-100 text-indigo-900 text-xs flex items-center justify-center font-black flex-shrink-0">${String.fromCharCode(65 + idx)}</span>
        <span>${opt}</span>
      `;
      btn.onclick = () => checkQuizAnswer(idx);
      optContainer.appendChild(btn);
    });
  }

  const feedback = document.getElementById('quiz-feedback-box');
  if (feedback) {
    if (prevAns === null) {
      feedback.className = 'hidden';
      feedback.innerHTML = '';
    } else {
      const isRight = prevAns === q.correct;
      feedback.className = isRight
        ? 'p-4 rounded-2xl text-xs sm:text-sm font-bold bg-emerald-100 border-2 border-emerald-400 text-emerald-950'
        : 'p-4 rounded-2xl text-xs sm:text-sm font-bold bg-rose-100 border-2 border-rose-300 text-rose-950';
      feedback.innerHTML = `
        <div class="flex items-center gap-2 mb-1">
          <span class="text-lg">${isRight ? '🎉' : '💡'}</span>
          <span>${isRight ? 'Tahniah, jawapan kamu BETUL! (+2 Bintang ⭐)' : 'Jawapan kurang tepat. Perhatikan penerangan ini:'}</span>
        </div>
        <p>${q.explain}</p>
      `;
    }
  }

  const prevBtn = document.getElementById('btn-quiz-prev');
  const nextBtn = document.getElementById('btn-quiz-next');
  if (prevBtn) {
    prevBtn.disabled = currentQuizIndex === 0;
    prevBtn.style.opacity = currentQuizIndex === 0 ? '0.5' : '1';
  }
  if (nextBtn) {
    nextBtn.textContent = currentQuizIndex === allQuizQuestions.length - 1 ? 'Lihat Markah Akhir 🏆' : 'Soalan Seterusnya ➡️';
  }
}

function speakCurrentQuizQuestion() {
  const q = allQuizQuestions[currentQuizIndex];
  if (q) sebutPerkataan(q.q);
}

function checkQuizAnswer(selectedIdx) {
  if (quizAnswers[currentQuizIndex] !== null) return;
  quizAnswers[currentQuizIndex] = selectedIdx;
  const q = allQuizQuestions[currentQuizIndex];

  if (selectedIdx === q.correct) {
    playFanfare();
    addStars(2);
    sebutPerkataan('Tahniah, jawapan kamu betul!');
  } else {
    playWrongBuzz();
    sebutPerkataan(`Jawapan kurang tepat. ${q.explain}`);
  }
  renderGlobalQuiz();
}

function prevQuizQuestion() {
  if (currentQuizIndex > 0) {
    playPop();
    currentQuizIndex--;
    renderGlobalQuiz();
  }
}

function nextQuizQuestion() {
  playPop();
  if (currentQuizIndex < allQuizQuestions.length - 1) {
    currentQuizIndex++;
    renderGlobalQuiz();
  } else {
    showQuizSummary();
  }
}

function showQuizSummary() {
  const score = getQuizScore();
  const total = allQuizQuestions.length;
  const pct = Math.round((score / total) * 100);

  const summaryBox = document.getElementById('quiz-summary-box');
  const interactiveBox = document.getElementById('quiz-interactive-box');
  if (interactiveBox) interactiveBox.classList.add('hidden');
  if (summaryBox) summaryBox.classList.remove('hidden');

  const scoreText = document.getElementById('quiz-final-score-text');
  if (scoreText) scoreText.textContent = `Markah Akhir Kamu: ${score} / ${total} (${pct}%)`;

  const remark = document.getElementById('quiz-final-remark');
  if (remark) {
    if (pct >= 80) remark.textContent = 'Cemerlang! Kamu memang Pakar Dunia Haiwan Tahun 1! 🌟';
    else if (pct >= 50) remark.textContent = 'Bagus! Teruskan belajar dan cuba lagi untuk markah penuh! 👍';
    else remark.textContent = 'Usaha lagi ya! Jom ulang kaji Unit 1 hingga Unit 7 dan cuba semula! 💪';
  }
  playFanfare();
  sebutPerkataan(`Tahniah! Markah akhir kamu ialah ${score} daripada ${total}.`);
}

function restartQuiz() {
  playPop();
  currentQuizIndex = 0;
  quizAnswers = new Array(allQuizQuestions.length).fill(null);
  renderGlobalQuiz();
}

// ==========================================================
// 12. LIVE POINTER HELPERS (BACKWARD COMPATIBLE)
// ==========================================================
function dismissUstazahPointer() {
  const pointer = document.getElementById('ustazah-live-pointer');
  if (pointer) pointer.classList.add('hidden');
}
function repeatPointerAudio() { playWelcomeAudio(); }
function navigatePointer() { nextPageTab(); }

// ==========================================================
// 13. APP BOOTSTRAP
// ==========================================================
window.addEventListener('DOMContentLoaded', () => {
  loadTilawahUnit(1);
  switchBacaanSub('darat');
  renderTekaBunyiGame();
  renderKidsHafazan();
  switchKefahamanSurah('herbivor');
  renderFruitsOrchard();
  renderGlobalQuiz();
  switchTab('welcome');
});
