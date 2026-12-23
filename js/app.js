/* Didao 地道 — Prototype v0.1
 * Pure client-side app (works directly via file:// — double-click index.html)
 */
(function () {
  'use strict';

  const PHRASES = window.PHRASES || [];
  const $app = document.getElementById('app');
  const $toast = document.getElementById('toast');

  const CATS = [
    { id: 'greetings',   icon: '👋', en: 'Greetings',     zh: '日常寒暄' },
    { id: 'replies',     icon: '💬', en: 'Quick Replies', zh: '高频回应' },
    { id: 'feelings',    icon: '😤', en: 'Feelings',      zh: '情绪吐槽' },
    { id: 'compliments', icon: '✨', en: 'Compliments',   zh: '夸人赞美' },
    { id: 'food',        icon: '🍜', en: 'Food & Dining', zh: '点餐干饭' },
    { id: 'shopping',    icon: '🛍️', en: 'Shopping',      zh: '购物砍价' },
    { id: 'work',        icon: '💼', en: 'Work & Office', zh: '职场办公' },
    { id: 'dating',      icon: '💛', en: 'Social & Dating', zh: '社交约会' },
    { id: 'slang',       icon: '🔥', en: 'Internet Slang', zh: '网络流行语' },
    { id: 'life',        icon: '📱', en: 'Life in China', zh: '在华生活' }
  ];
  const CAT_MAP = Object.fromEntries(CATS.map(c => [c.id, c]));

  const COUNTRIES = [
    ['US', '🇺🇸 United States'], ['GB', '🇬🇧 United Kingdom'], ['CA', '🇨🇦 Canada'],
    ['AU', '🇦🇺 Australia'], ['DE', '🇩🇪 Germany'], ['FR', '🇫🇷 France'],
    ['JP', '🇯🇵 Japan'], ['KR', '🇰🇷 South Korea'], ['SG', '🇸🇬 Singapore'],
    ['MY', '🇲🇾 Malaysia'], ['CN', '🇨🇳 China'], ['OT', '🌍 Other']
  ];

  // ---------- storage helpers ----------
  const LS = {
    get(k, def) {
      try { const v = localStorage.getItem('didao_' + k); return v ? JSON.parse(v) : def; }
      catch { return def; }
    },
    set(k, v) {
      try { localStorage.setItem('didao_' + k, JSON.stringify(v)); } catch {}
    }
  };

  // Seed realistic initial hot-search counts
  function getHits() {
    let hits = LS.get('hits', null);
    if (!hits) {
      hits = {
        'im-so-tired': 1284, 'no-worries': 1142, 'yyds': 1089, 'how-are-you': 976,
        'slacking-off': 893, 'so-embarrassing': 841, 'too-competitive': 788,
        'lying-flat': 735, 'my-treat': 690, 'speechless': 642,
        'scan-my-qr-code': 598, 'you-got-this': 564, 'im-broke': 521, 'awesome': 495
      };
      LS.set('hits', hits);
    }
    return hits;
  }
  function addHit(slug, n = 1) {
    const hits = getHits();
    hits[slug] = (hits[slug] || 20) + n;
    LS.set('hits', hits);
  }

  function getSaved() { return LS.get('saved', []); }
  function toggleSaved(slug) {
    const s = getSaved();
    const i = s.indexOf(slug);
    if (i >= 0) { s.splice(i, 1); toast('Removed from Saved'); }
    else { s.unshift(slug); toast('★ Saved to your list'); }
    LS.set('saved', s);
    return i < 0;
  }

  function getMissed() { return LS.get('missed', []); }
  function logMissed(q) {
    const clean = q.trim();
    if (!clean) return;
    const list = getMissed();
    const found = list.find(x => x.q.toLowerCase() === clean.toLowerCase());
    if (found) { found.n++; found.at = Date.now(); }
    else list.unshift({ q: clean, n: 1, at: Date.now() });
    LS.set('missed', list.slice(0, 100));
  }

  function getReviews() { return LS.get('reviews', {}); }
  function setReview(id, patch) {
    const all = getReviews();
    all[id] = Object.assign({ status: '', note: '' }, all[id] || {}, patch);
    LS.set('reviews', all);
  }

  function getBoard() {
    let b = LS.get('board', null);
    if (!b) {
      const now = Date.now(), h = 3600e3, d = 86400e3;
      b = [
        { name: 'AlexK', cc: 'US', score: 1380, acc: 100, ts: now - 2 * h },
        { name: 'Mina_T', cc: 'JP', score: 1290, acc: 100, ts: now - 5 * h },
        { name: 'LiamUK', cc: 'GB', score: 1210, acc: 90, ts: now - 1 * d },
        { name: 'Sophie_P', cc: 'FR', score: 1140, acc: 90, ts: now - 2 * d },
        { name: 'DanielW', cc: 'AU', score: 1050, acc: 90, ts: now - 3 * d },
        { name: 'Hana_KR', cc: 'KR', score: 980, acc: 80, ts: now - 4 * d },
        { name: 'Marco_D', cc: 'DE', score: 910, acc: 80, ts: now - 6 * d },
        { name: 'ChloeSG', cc: 'SG', score: 860, acc: 80, ts: now - 9 * d },
        { name: 'BenCA', cc: 'CA', score: 790, acc: 70, ts: now - 12 * d }
      ];
      LS.set('board', b);
    }
    return b;
  }
  function addScore(entry) {
    const b = getBoard();
    b.push(entry);
    b.sort((a, c) => c.score - a.score);
    LS.set('board', b.slice(0, 100));
  }

  // ---------- utilities ----------
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function stripTone(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }
  let toastTimer = null;
  function toast(msg) {
    $toast.textContent = msg;
    $toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $toast.classList.remove('show'), 2200);
  }
  // ---------- voice engine (prioritizes Neural / Natural voices) ----------
  function scoreVoice(v) {
    const name = v.name || '';
    const lang = v.lang || '';
    if (!/^zh/i.test(lang)) return -999;
    let s = /zh[-_]?CN/i.test(lang) ? 20 : 10;
    if (/Natural|Neural/i.test(name)) s += 100;
    if (/Online/i.test(name)) s += 30;
    if (/Xiaoxiao|Yunxi|Xiaoyi|Yunjian|Yunyang/i.test(name)) s += 25;
    if (/Xiaoxiao/i.test(name)) s += 10;
    if (/Google/i.test(name)) s += 45;
    if (/Ting-?ting|Mei-?Jia|Sin-?ji|Siri|Premium|Enhanced/i.test(name)) s += 40;
    if (/Huihui|Kangkang|Yaoyao/i.test(name)) s -= 60;
    return s;
  }
  function getChineseVoices() {
    if (!('speechSynthesis' in window)) return [];
    return window.speechSynthesis.getVoices()
      .filter(v => /^zh/i.test(v.lang))
      .sort((a, b) => scoreVoice(b) - scoreVoice(a));
  }
  function prettyVoiceName(v) {
    const n = v.name || '';
    const map = [
      [/Xiaoxiao/i, '晓晓 · 自然女声 (推荐)'],
      [/Yunxi/i,    '云希 · 自然男声 (推荐)'],
      [/Xiaoyi/i,   '晓伊 · 活泼女声'],
      [/Yunjian/i,  '云健 · 沉稳男声'],
      [/Yunyang/i,  '云扬 · 播音男声'],
      [/Yunxia/i,   '云夏 · 少年音'],
      [/Xiaobei/i,  '晓北 · 东北话'],
      [/Xiaoni/i,   '晓妮 · 陕西话'],
      [/HsiaoChen/i,'晓臻 · 台湾女声'],
      [/YunJhe/i,   '云哲 · 台湾男声'],
      [/HiuGaai|HiuMaan/i, '粤语自然女声'],
      [/Google.*普通话|Google.*Mandarin/i, 'Google 普通话']
    ];
    for (const [re, label] of map) {
      if (re.test(n)) return (/Natural|Neural/i.test(n) ? '✨ ' : '') + label;
    }
    return n.replace(/^Microsoft\s+/i, '').replace(/\s*-\s*Chinese.*$/i, '');
  }
  function getAudioPref() {
    return LS.get('audio', { voice: '', rate: 1.0 });
  }
  function pickVoice() {
    const list = getChineseVoices();
    if (!list.length) return null;
    const pref = getAudioPref();
    if (pref.voice) {
      const exact = list.find(v => v.name === pref.voice);
      if (exact) return exact;
    }
    return list[0];
  }
  function hasNaturalVoice() {
    return getChineseVoices().some(v => /Natural|Neural|Google/i.test(v.name || ''));
  }
  // ---------- real human audio store (IndexedDB + static manifest + local studio server) ----------
  const IS_HTTP = location.protocol === 'http:' || location.protocol === 'https:';
  const IS_LOCALHOST = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  const IS_PUBLIC_SITE = IS_HTTP && !IS_LOCALHOST;
  if (IS_PUBLIC_SITE) document.body.classList.add('is-public');
  let STUDIO_ONLINE = false;
  const MANIFEST_AUDIO = Object.assign({}, window.AUDIO_MANIFEST || {});
  const SERVER_AUDIO = {}; // key -> url (e.g. "audio/1-nat-0.webm?v=...")
  const IDB_AUDIO = {};    // key -> blob object URL
  const DELETED_KEYS = new Set();
  let currentAudioEl = null;

  function openAudioDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) { reject(new Error('no idb')); return; }
      const req = indexedDB.open('didao_audio_v1', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('clips');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function loadAllIdbAudio() {
    try {
      const db = await openAudioDB();
      await new Promise(resolve => {
        const tx = db.transaction('clips', 'readonly');
        const store = tx.objectStore('clips');
        const req = store.openCursor();
        req.onsuccess = e => {
          const cur = e.target.result;
          if (cur) {
            IDB_AUDIO[cur.key] = URL.createObjectURL(cur.value);
            cur.continue();
          } else resolve();
        };
        req.onerror = () => resolve();
      });
    } catch {}
  }
  async function saveClip(key, blob, ext = 'webm') {
    DELETED_KEYS.delete(key);
    if (IDB_AUDIO[key]) { try { URL.revokeObjectURL(IDB_AUDIO[key]); } catch {} }
    IDB_AUDIO[key] = URL.createObjectURL(blob);
    try {
      const db = await openAudioDB();
      await new Promise((res, rej) => {
        const tx = db.transaction('clips', 'readwrite');
        tx.objectStore('clips').put(blob, key);
        tx.oncomplete = res;
        tx.onerror = rej;
      });
    } catch {}
    if (STUDIO_ONLINE) {
      try {
        const r = await fetch(`/api/save-audio?name=${encodeURIComponent(key + '.' + ext)}`, {
          method: 'POST',
          body: blob
        });
        const j = await r.json();
        if (j && j.ok && j.url) SERVER_AUDIO[key] = j.url;
      } catch {}
    }
  }
  async function deleteClip(key) {
    DELETED_KEYS.add(key);
    delete MANIFEST_AUDIO[key];
    if (IDB_AUDIO[key]) { try { URL.revokeObjectURL(IDB_AUDIO[key]); } catch {} delete IDB_AUDIO[key]; }
    delete SERVER_AUDIO[key];
    try {
      const db = await openAudioDB();
      await new Promise(res => {
        const tx = db.transaction('clips', 'readwrite');
        tx.objectStore('clips').delete(key);
        tx.oncomplete = res;
        tx.onerror = res;
      });
    } catch {}
    if (STUDIO_ONLINE) {
      try { await fetch(`/api/delete-audio?key=${encodeURIComponent(key)}`, { method: 'POST' }); } catch {}
    }
  }
  // ----- export every clip stored inside this browser (IndexedDB) as a ZIP -----
  async function getAllIdbBlobs() {
    const out = [];
    try {
      const db = await openAudioDB();
      await new Promise(resolve => {
        const tx = db.transaction('clips', 'readonly');
        const req = tx.objectStore('clips').openCursor();
        req.onsuccess = e => {
          const cur = e.target.result;
          if (cur) { out.push({ key: String(cur.key), blob: cur.value }); cur.continue(); }
          else resolve();
        };
        req.onerror = () => resolve();
      });
    } catch {}
    return out;
  }
  function crc32(buf) {
    if (!crc32.t) {
      crc32.t = [];
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        crc32.t[n] = c >>> 0;
      }
    }
    let crc = -1;
    for (let i = 0; i < buf.length; i++) crc = crc32.t[(crc ^ buf[i]) & 255] ^ (crc >>> 8);
    return (crc ^ -1) >>> 0;
  }
  function buildZip(files) { // files: [{name, data: Uint8Array}] — "stored" (no compression)
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0, cdSize = 0;
    for (const f of files) {
      const nameB = enc.encode(f.name);
      const len = f.data.length;
      const crc = crc32(f.data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true); lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, len, true); lh.setUint32(22, len, true);
      lh.setUint16(26, nameB.length, true); lh.setUint16(28, 0, true);
      parts.push(lh.buffer, nameB, f.data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, len, true); ch.setUint32(24, len, true);
      ch.setUint16(28, nameB.length, true);
      ch.setUint32(42, offset, true);
      central.push(ch.buffer, nameB);
      cdSize += 46 + nameB.length;
      offset += 30 + nameB.length + len;
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
  }
  async function exportAllRecordingsZip() {
    const items = await getAllIdbBlobs();
    if (!items.length) { toast('这个浏览器里没有找到任何录音（换一个浏览器录的？）'); return; }
    const extOf = t => /webm/.test(t) ? 'webm' : /mp4|m4a|aac/.test(t) ? 'm4a' : /wav/.test(t) ? 'wav' : /mpeg|mp3/.test(t) ? 'mp3' : /ogg/.test(t) ? 'ogg' : 'webm';
    const files = [];
    for (const it of items) {
      const data = new Uint8Array(await it.blob.arrayBuffer());
      files.push({ name: `${it.key}.${extOf(it.blob.type || '')}`, data });
    }
    const zip = buildZip(files);
    const a = document.createElement('a');
    a.download = 'didao-recordings.zip';
    a.href = URL.createObjectURL(zip);
    a.click();
    toast(`📦 已导出 ${files.length} 条录音：解压到 didao\\audio 文件夹即可`);
  }

  async function syncServerAudio() {
    if (!IS_LOCALHOST) return;
    try {
      const r = await fetch('/api/audio-list');
      if (!r.ok) return;
      const j = await r.json();
      if (j && j.ok) {
        STUDIO_ONLINE = true;
        Object.keys(SERVER_AUDIO).forEach(k => delete SERVER_AUDIO[k]);
        Object.assign(SERVER_AUDIO, j.files || {});
      }
    } catch {}
  }
  function getClipUrl(key) {
    if (!key || DELETED_KEYS.has(key)) return '';
    if (STUDIO_ONLINE) return SERVER_AUDIO[key] || IDB_AUDIO[key] || '';
    return IDB_AUDIO[key] || MANIFEST_AUDIO[key] || '';
  }
  function hasRealAudio(key) {
    return !!getClipUrl(key);
  }
  function stopAudioPlayback() {
    if (currentAudioEl) {
      try { currentAudioEl.pause(); currentAudioEl.currentTime = 0; } catch {}
      currentAudioEl = null;
    }
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
  }

  function speak(text, rateOverride, audioKey) {
    stopAudioPlayback();
    const pref = getAudioPref();
    const rate = rateOverride != null ? rateOverride : (pref.rate || 1.0);
    const clipUrl = getClipUrl(audioKey);
    if (clipUrl) {
      try {
        const a = new Audio(clipUrl);
        a.playbackRate = rate;
        currentAudioEl = a;
        a.play().catch(() => speakTTS(text, rate));
        return;
      } catch {}
    }
    // Also probe static audio/<key>.mp3 when running as static site
    if (audioKey && !IS_HTTP) {
      const a = new Audio(`audio/${audioKey}.mp3`);
      a.playbackRate = rate;
      currentAudioEl = a;
      a.addEventListener('error', () => {
        if (currentAudioEl === a) currentAudioEl = null;
        speakTTS(text, rate);
      }, { once: true });
      a.play().catch(() => {
        if (currentAudioEl === a) currentAudioEl = null;
        speakTTS(text, rate);
      });
      return;
    }
    speakTTS(text, rate);
  }
  function speakTTS(text, rate) {
    if (!('speechSynthesis' in window)) { toast('Audio not supported in this browser'); return; }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const v = pickVoice();
      u.lang = (v && v.lang) || 'zh-CN';
      u.rate = rate || 1.0;
      if (v) u.voice = v;
      window.speechSynthesis.speak(u);
    } catch { toast('Could not play audio'); }
  }
  function voiceBarHtml() {
    const list = getChineseVoices();
    const cur = pickVoice();
    const pref = getAudioPref();
    const natural = hasNaturalVoice();
    return `
      <div class="vbar">
        <label class="vbar-sel">
          <span>🎙 Voice:</span>
          <select id="voiceSel">
            ${list.length ? list.map(v => `<option value="${esc(v.name)}" ${cur && cur.name === v.name ? 'selected' : ''}>${esc(prettyVoiceName(v))}</option>`).join('') : '<option>Default Chinese</option>'}
          </select>
        </label>
        <div class="vbar-spd">
          <button type="button" data-rate="1" class="${pref.rate >= 0.9 ? 'on' : ''}">1.0x Normal</button>
          <button type="button" data-rate="0.72" class="${pref.rate < 0.9 ? 'on' : ''}">🐢 0.7x Slow</button>
        </div>
        ${!natural ? '<div class="vbar-hint zh">💡 当前浏览器只有系统旧版机械音；用 <b>Microsoft Edge</b> 打开会自动解锁微软免费“晓晓/云希”自然神经语音。</div>' : ''}
      </div>
    `;
  }
  function bindVoiceBar() {
    const sel = document.getElementById('voiceSel');
    if (sel) {
      sel.addEventListener('change', () => {
        const pref = getAudioPref();
        pref.voice = sel.value;
        LS.set('audio', pref);
        speak('最近咋样？这样听起来自然多了吧！');
      });
    }
    document.querySelectorAll('.vbar-spd button').forEach(btn => {
      btn.addEventListener('click', () => {
        const pref = getAudioPref();
        pref.rate = Number(btn.dataset.rate);
        LS.set('audio', pref);
        document.querySelectorAll('.vbar-spd button').forEach(b => b.classList.toggle('on', b === btn));
        toast(pref.rate < 0.9 ? '🐢 Slow speed (0.7x)' : '🔊 Normal speed (1.0x)');
      });
    });
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function phraseOfTheDay() {
    const day = Math.floor(Date.now() / 86400e3);
    return PHRASES[day % PHRASES.length];
  }
  function searchPhrases(q) {
    const raw = q.trim().toLowerCase();
    const plain = stripTone(raw);
    if (!raw) return [];
    const scored = [];
    for (const p of PHRASES) {
      let s = 0;
      const en = p.en.toLowerCase();
      if (en === raw) s += 100;
      else if (en.includes(raw)) s += 50;
      if (p.sit.toLowerCase().includes(raw)) s += 20;
      if (p.tb[0].includes(raw) || stripTone(p.tb[1]).includes(plain)) s += 30;
      for (const n of p.nat) {
        if (n[0].includes(raw)) s += 60;
        if (stripTone(n[1]).includes(plain)) s += 35;
        if ((n[3] || '').toLowerCase().includes(raw)) s += 15;
      }
      if (p.tip.toLowerCase().includes(raw)) s += 10;
      if (s > 0) scored.push([s, p]);
    }
    scored.sort((a, b) => b[0] - a[0]);
    return scored.map(x => x[1]);
  }
  function phraseCard(p) {
    const c = CAT_MAP[p.cat] || { icon: '💬', en: p.cat };
    const real = hasRealAudio(p.id + '-nat-0');
    return `<a class="pcard" href="#/p/${esc(p.slug)}">
      <div class="pcard-top">
        <span class="chip">${c.icon} ${esc(c.en)}</span>
        <span class="tone tone-${esc(p.nat[0][2])}">${esc(p.nat[0][2])}</span>
      </div>
      <div class="pcard-en">${esc(p.en)}</div>
      <div class="pcard-zh zh">${esc(p.nat[0][0])}${real ? ' <span class="real-dot" title="Real native voice">🎙</span>' : ''}</div>
      <div class="pcard-py">${esc(p.nat[0][1])}</div>
    </a>`;
  }

  // ---------- views ----------
  function renderHome() {
    const hits = getHits();
    const top10 = PHRASES.slice()
      .sort((a, b) => (hits[b.slug] || 0) - (hits[a.slug] || 0))
      .slice(0, 10);
    const pod = phraseOfTheDay();
    const featured = shuffle(PHRASES).slice(0, 8);

    $app.innerHTML = `
      <section class="hero">
        <div class="hero-badge">100 real expressions · Free to use</div>
        <h1>Textbooks teach <span class="strike zh">你好吗</span>.<br>Natives say <span class="hl zh">最近咋样</span>.</h1>
        <p class="hero-sub">Search any everyday English phrase and see how Chinese people <b>actually</b> say it — with pinyin, audio, tone tags, and what NOT to say.</p>
        <form class="hero-search" data-search>
          <input name="q" placeholder="Try: I'm so tired, no worries, YYDS, 摸鱼..." autocomplete="off">
          <button class="btn" type="submit">Search</button>
        </form>
        <div class="try">
          <span>Popular:</span>
          <a href="#/p/im-so-tired">I'm so tired</a>
          <a href="#/p/no-worries">No worries</a>
          <a href="#/p/slacking-off">Slacking off</a>
          <a href="#/p/yyds">YYDS</a>
          <a href="#/p/scan-my-qr-code">Scan QR code</a>
        </div>
      </section>

      <div class="grid2">
        <section class="panel">
          <div class="panel-h">
            <h2>🔥 Most Searched</h2>
            <span class="muted small">Live ranking</span>
          </div>
          <ol class="rank">
            ${top10.map((p, i) => `
              <li><a href="#/p/${esc(p.slug)}">
                <span class="rk ${i < 3 ? 'rk' + (i + 1) : ''}">${i + 1}</span>
                <span class="rk-main">
                  <span class="rk-zh-top zh">${esc(p.nat[0][0])}<span class="rk-py">${esc(p.nat[0][1])}</span></span>
                  <span class="rk-en-sub">${esc(p.en)}</span>
                </span>
                <span class="rk-n">${(hits[p.slug] || 0).toLocaleString()}</span>
              </a></li>
            `).join('')}
          </ol>
        </section>

        <div class="stack">
          <section class="panel pod">
            <div class="lbl lbl-red">Phrase of the Day</div>
            <div class="pod-en">${esc(pod.en)}</div>
            <div class="muted small">${esc(pod.sit)}</div>
            <div class="pod-zh zh">
              <span>${esc(pod.nat[0][0])}</span>
              <button class="spk ${hasRealAudio(pod.id + '-nat-0') ? 'spk-real' : ''}" type="button" data-akey="${pod.id}-nat-0" data-speak="${esc(pod.nat[0][0])}" title="${hasRealAudio(pod.id + '-nat-0') ? 'Listen (Real Native Voice)' : 'Listen'}">${hasRealAudio(pod.id + '-nat-0') ? '🎙' : '🔊'}</button>
            </div>
            <div class="py">${esc(pod.nat[0][1])} · <span class="muted">Textbook: <span class="zh">${esc(pod.tb[0])}</span></span></div>
            <a class="more" href="#/p/${esc(pod.slug)}">See all ${pod.nat.length} native ways →</a>
          </section>

          <a class="panel cta" href="#/challenge">
            <div class="cta-bg zh" aria-hidden="true">
              <div class="cta-row r1">
                <span>累死了 · 没事儿 · 最近咋样 · 摸鱼 · 太卷了 · 客气啥 · 干饭了 · 加油 · </span>
                <span>累死了 · 没事儿 · 最近咋样 · 摸鱼 · 太卷了 · 客气啥 · 干饭了 · 加油 · </span>
              </div>
              <div class="cta-row r2">
                <span>摆烂了 · 破防了 · 躺平 · 牛啊 · 收到 · 吃了吗 · 好尴尬 · 买单 · </span>
                <span>摆烂了 · 破防了 · 躺平 · 牛啊 · 收到 · 吃了吗 · 好尴尬 · 买单 · </span>
              </div>
              <div class="cta-row r3">
                <span>人山人海 · 打个车吧 · 真的假的 · 辛苦了 · 多喝热水 · 笑死 · 吃土了 · </span>
                <span>人山人海 · 打个车吧 · 真的假的 · 辛苦了 · 多喝热水 · 笑死 · 吃土了 · </span>
              </div>
            </div>
            <div class="cta-fg">
              <div class="lbl" style="color:rgba(255,255,255,.9)">⚡ 60-Second Quiz</div>
              <h3>How native is your Chinese?</h3>
              <p>10 rapid-fire questions. Beat the clock and climb the global leaderboard.</p>
              <span class="go">Start Challenge →</span>
            </div>
          </a>
        </div>
      </div>

      <h2 class="sec-h">Browse by Topic</h2>
      <div class="cats">
        ${CATS.map(c => {
          const cnt = PHRASES.filter(p => p.cat === c.id).length;
          return `<a class="cat" href="#/cat/${c.id}">
            <span class="cat-i">${c.icon}</span>
            <span class="cat-en">${esc(c.en)}</span>
            <span class="cat-zh zh">${esc(c.zh)} · ${cnt}</span>
          </a>`;
        }).join('')}
      </div>

      <h2 class="sec-h" style="margin-top:36px">Fresh Picks</h2>
      <div class="cards">${featured.map(phraseCard).join('')}</div>
    `;
  }

  function renderSearch(q) {
    const list = searchPhrases(q);
    if (list.length > 0) {
      addHit(list[0].slug, 1);
    } else if (q.trim()) {
      logMissed(q);
    }
    const topInput = document.querySelector('#topSearch input');
    if (topInput) topInput.value = q;

    $app.innerHTML = `
      <div class="page-h">
        <a class="back" href="#/">← Back to Explore</a>
        <h1>Results for “${esc(q)}”</h1>
        <p class="muted">${list.length} ${list.length === 1 ? 'expression' : 'expressions'} found</p>
      </div>
      ${list.length ? `<div class="cards">${list.map(phraseCard).join('')}</div>` : `
        <div class="panel empty">
          <div class="empty-i">🔍</div>
          <h2>We don't have “${esc(q)}” yet</h2>
          <p>We've logged your search automatically! Our native editors use missed searches to decide what to add next.</p>
          <a class="btn" href="#/">Browse all 100 expressions</a>
        </div>
      `}
    `;
  }

  function renderCat(catId) {
    const c = CAT_MAP[catId];
    if (!c) { renderHome(); return; }
    const list = PHRASES.filter(p => p.cat === catId);
    $app.innerHTML = `
      <div class="page-h">
        <a class="back" href="#/">← All Topics</a>
        <h1>${c.icon} ${esc(c.en)} <span class="muted zh" style="font-size:20px;font-weight:500">${esc(c.zh)}</span></h1>
        <p class="muted">${list.length} expressions</p>
      </div>
      <div class="cards">${list.map(phraseCard).join('')}</div>
    `;
  }

  function renderDetail(slug) {
    const p = PHRASES.find(x => x.slug === slug);
    if (!p) {
      $app.innerHTML = `<div class="panel empty"><div class="empty-i">🤔</div><h2>Expression not found</h2><a class="btn" href="#/">Go Home</a></div>`;
      return;
    }
    addHit(p.slug, 1);
    const c = CAT_MAP[p.cat] || { icon: '💬', en: p.cat };
    const saved = getSaved().includes(p.slug);
    const related = PHRASES.filter(x => x.cat === p.cat && x.slug !== p.slug).slice(0, 4);

    $app.innerHTML = `
      <div class="crumbs"><a href="#/">Home</a> / <a href="#/cat/${c.id}">${c.icon} ${esc(c.en)}</a></div>
      <article class="detail">
        <div class="d-h">
          <div>
            <h1>${esc(p.en)}</h1>
            <p class="sit">Situation: ${esc(p.sit)}</p>
          </div>
          <button class="fav ${saved ? 'on' : ''}" id="favBtn" type="button">${saved ? '★ Saved' : '☆ Save'}</button>
        </div>

        ${voiceBarHtml()}

        <section>
          <div class="lbl">📘 Textbook Chinese</div>
          <div class="tb">
            <div class="tb-row">
              <span class="tb-zh zh">${esc(p.tb[0])}</span>
              <button class="spk" type="button" data-speak="${esc(p.tb[0])}" title="Listen">🔊</button>
            </div>
            <div class="py">${esc(p.tb[1])}</div>
          </div>
        </section>

        <section>
          <div class="lbl lbl-red">🔥 What Natives Actually Say</div>
          <div class="nats">
            ${p.nat.map((n, i) => {
              const akey = `${p.id}-nat-${i}`;
              const real = hasRealAudio(akey);
              return `
              <div class="nat">
                <div class="nat-top">
                  <span class="nat-i">${i + 1}</span>
                  <span class="nat-zh zh">${esc(n[0])}</span>
                  <button class="spk ${real ? 'spk-real' : ''}" type="button" data-akey="${akey}" data-speak="${esc(n[0])}" title="${real ? 'Listen (Real Native Voice)' : 'Listen'}">${real ? '🎙' : '🔊'}</button>
                  ${real ? '<span class="real-tag">Real Native Voice</span>' : ''}
                </div>
                <div class="nat-meta">
                  <span class="py">${esc(n[1])}</span>
                  <span class="tone tone-${esc(n[2])}">${esc(n[2])}</span>
                  <span class="muted">${esc(n[3])}</span>
                </div>
              </div>
            `;
            }).join('')}
          </div>
        </section>

        <section>
          <div class="lbl">🚫 Don't Say (Translationese)</div>
          ${p.bad.map(b => `
            <div class="bad-row">
              <span class="zh">${esc(b[0])}</span>
              <span class="py">${esc(b[1])}</span>
            </div>
          `).join('')}
        </section>

        <section>
          <div class="lbl">💬 Mini Dialogue</div>
          <div class="dlg">
            ${p.ex.map((line, i) => {
              const akey = `${p.id}-ex-${i}`;
              const real = hasRealAudio(akey);
              return `
              <div class="bubble ${i % 2 === 0 ? 'l' : 'r'}">
                <div class="b-zh zh">
                  <span>${esc(line[0])}</span>
                  <button class="spk ${real ? 'spk-real' : ''}" type="button" data-akey="${akey}" data-speak="${esc(line[0])}" title="${real ? 'Listen (Real Native Voice)' : 'Listen'}">${real ? '🎙' : '🔊'}</button>
                </div>
                <div class="b-en">${esc(line[1])}</div>
              </div>
            `;
            }).join('')}
          </div>
        </section>

        <section class="tip">
          <div class="lbl" style="color:#9a6b00;margin-bottom:4px">💡 Native Speaker Note</div>
          <p>${esc(p.tip)}</p>
        </section>
      </article>

      <h2 class="sec-h">More in ${esc(c.en)}</h2>
      <div class="cards">${related.map(phraseCard).join('')}</div>
    `;

    document.getElementById('favBtn').addEventListener('click', function () {
      const on = toggleSaved(p.slug);
      this.classList.toggle('on', on);
      this.textContent = on ? '★ Saved' : '☆ Save';
    });
    bindVoiceBar();
  }

  // ---------- 60s Challenge ----------
  let gameTimer = null;
  let keyHandler = null;
  function stopGame() {
    if (gameTimer) { clearInterval(gameTimer); gameTimer = null; }
    if (keyHandler) { document.removeEventListener('keydown', keyHandler); keyHandler = null; }
  }

  function renderChallengeStart() {
    stopGame();
    const prof = LS.get('profile', { name: '', cc: 'US', pinyin: true });
    $app.innerHTML = `
      <div class="panel ch-start">
        <div class="ch-emoji">⚡</div>
        <h1>60-Second Native Challenge</h1>
        <p>Can you spot what a real Chinese speaker would say — not a textbook or Google Translate?</p>
        <ul class="rules">
          <li>🎯 <b>10 questions</b> · <b>60 seconds</b> on the clock</li>
          <li>🔥 Faster answers + streaks earn bonus points</li>
          <li>🏆 Post your score to the global leaderboard</li>
        </ul>
        <div class="form-row">
          <label>Nickname
            <input id="pName" maxlength="16" placeholder="e.g. AlexK" value="${esc(prof.name)}">
          </label>
          <label>Country / Region
            <select id="pCC">
              ${COUNTRIES.map(([code, label]) =>
                `<option value="${code}" ${prof.cc === code ? 'selected' : ''}>${esc(label)}</option>`
              ).join('')}
            </select>
          </label>
        </div>
        <label class="check">
          <input type="checkbox" id="pPy" ${prof.pinyin ? 'checked' : ''}>
          Show pinyin on choices
        </label>
        <button class="btn btn-big" id="startBtn" type="button">Start Challenge →</button>
        <div class="muted small">Tip: On desktop, press keys <b>1–4</b> to answer even faster.</div>
      </div>
    `;
    document.getElementById('startBtn').addEventListener('click', () => {
      const name = document.getElementById('pName').value.trim() || 'Guest_' + Math.floor(100 + Math.random() * 900);
      const cc = document.getElementById('pCC').value;
      const pinyin = document.getElementById('pPy').checked;
      LS.set('profile', { name, cc, pinyin });
      startChallenge({ name, cc, pinyin });
    });
  }

  function buildQuestion(p) {
    // 1 correct native answer + 1 textbook (if different) + 2 bad/other distractors
    const correct = { zh: p.nat[0][0], py: p.nat[0][1], ok: true };
    const pool = [];
    if (p.tb[0] !== correct.zh) pool.push({ zh: p.tb[0], py: p.tb[1], ok: false, why: 'Too textbook!' });
    for (const b of p.bad) pool.push({ zh: b[0], py: b[1], ok: false, why: 'Sounds like machine translation!' });
    while (pool.length < 3) {
      const other = PHRASES[Math.floor(Math.random() * PHRASES.length)];
      if (other.id !== p.id) pool.push({ zh: other.nat[0][0], py: other.nat[0][1], ok: false, why: 'Different meaning!' });
    }
    return { p, opts: shuffle([correct, ...pool.slice(0, 3)]) };
  }

  function startChallenge(prof) {
    stopGame();
    const qs = shuffle(PHRASES).slice(0, 10).map(buildQuestion);
    const TOTAL_MS = 60000;
    const state = {
      idx: 0, score: 0, streak: 0, maxStreak: 0, right: 0,
      mistakes: [], locked: false, startTs: Date.now(), qStartTs: Date.now(),
      remain: TOTAL_MS
    };

    function renderQ() {
      if (state.idx >= qs.length) { finish(false); return; }
      state.locked = false;
      state.qStartTs = Date.now();
      const q = qs[state.idx];

      $app.innerHTML = `
        <div class="game">
          <div class="g-bar">
            <div class="g-time"><div class="g-fill ${state.remain < 15000 ? 'low' : ''}" id="gFill" style="width:${(state.remain / TOTAL_MS) * 100}%"></div></div>
            <div class="g-stats">
              <span>⏱ <b id="gSec">${Math.ceil(state.remain / 1000)}s</b></span>
              <span>Q <b>${state.idx + 1}/${qs.length}</b></span>
              <span>Score <b>${state.score}</b></span>
              <span class="streak">${state.streak >= 2 ? '🔥 ' + state.streak + 'x' : ''}</span>
            </div>
          </div>

          <div class="g-q">
            <div class="q-k">How would a native say…</div>
            <div class="q-en">“${esc(q.p.en)}”</div>
            <div class="q-sit">${esc(q.p.sit)}</div>
            <div class="opts">
              ${q.opts.map((o, i) => `
                <button class="opt" type="button" data-i="${i}">
                  <span class="opt-k">${i + 1}</span>
                  <span class="opt-zh zh">${esc(o.zh)}</span>
                  ${prof.pinyin ? `<span class="opt-py">${esc(o.py)}</span>` : ''}
                </button>
              `).join('')}
            </div>
            <div class="fb" id="gFb"></div>
          </div>
        </div>
      `;

      $app.querySelectorAll('.opt').forEach(btn => {
        btn.addEventListener('click', () => pick(Number(btn.dataset.i)));
      });
    }

    function pick(i) {
      if (state.locked) return;
      state.locked = true;
      const q = qs[state.idx];
      const chosen = q.opts[i];
      const btns = $app.querySelectorAll('.opt');
      btns.forEach((b, idx) => {
        b.disabled = true;
        if (q.opts[idx].ok) b.classList.add('right');
        else if (idx === i) b.classList.add('wrong');
      });

      const fb = document.getElementById('gFb');
      if (chosen.ok) {
        const elapsed = (Date.now() - state.qStartTs) / 1000;
        const speedBonus = Math.max(0, Math.round((6 - elapsed) * 8));
        state.streak++;
        state.maxStreak = Math.max(state.maxStreak, state.streak);
        const streakBonus = (state.streak - 1) * 15;
        const pts = 100 + speedBonus + streakBonus;
        state.score += pts;
        state.right++;
        fb.innerHTML = `<div class="fb-ok">✓ Native! +${pts} pts</div>`;
      } else {
        state.streak = 0;
        state.mistakes.push(q.p);
        fb.innerHTML = `<div class="fb-no">✗ ${esc(chosen.why || 'Not quite!')} Natives say <b class="zh">${esc(q.p.nat[0][0])}</b> (${esc(q.p.nat[0][1])})</div>`;
      }

      setTimeout(() => {
        if (state.remain > 0) {
          state.idx++;
          renderQ();
        }
      }, chosen.ok ? 650 : 1250);
    }

    keyHandler = (e) => {
      if (['1', '2', '3', '4'].includes(e.key)) pick(Number(e.key) - 1);
    };
    document.addEventListener('keydown', keyHandler);

    renderQ();
    gameTimer = setInterval(() => {
      state.remain = Math.max(0, TOTAL_MS - (Date.now() - state.startTs));
      const fill = document.getElementById('gFill');
      const sec = document.getElementById('gSec');
      if (fill) {
        fill.style.width = (state.remain / TOTAL_MS) * 100 + '%';
        fill.classList.toggle('low', state.remain < 15000);
      }
      if (sec) sec.textContent = Math.ceil(state.remain / 1000) + 's';
      if (state.remain <= 0) finish(true);
    }, 100);

    function finish(timedOut) {
      stopGame();
      const usedSec = Math.min(60, Math.round((Date.now() - state.startTs) / 1000));
      const acc = Math.round((state.right / qs.length) * 100);
      const prevBest = LS.get('best', 0);
      const isNewBest = state.score > prevBest;
      if (isNewBest) LS.set('best', state.score);

      const level = state.score >= 1200 ? '🔥 Native-Level Street Boss'
        : state.score >= 900 ? '🐉 Smooth Local Speaker'
        : state.score >= 600 ? '🥟 Getting Truly Didao'
        : '📘 Still Stuck in Textbook Mode';

      addScore({ name: prof.name, cc: prof.cc, score: state.score, acc, ts: Date.now(), me: true });

      $app.innerHTML = `
        <div class="panel result">
          <div class="lbl">${timedOut ? "⏱ Time's up!" : '🎉 Challenge Complete'}</div>
          <div class="res-score">${state.score}</div>
          <div class="res-level">${level}</div>
          ${isNewBest && state.score > 0 ? '<div class="newbest">🏆 New Personal Best!</div>' : ''}
          <div class="res-stats">
            <div><b>${state.right}/${qs.length}</b><span>Correct (${acc}%)</span></div>
            <div><b>${usedSec}s</b><span>Time Used</span></div>
            <div><b>${state.maxStreak}x</b><span>Best Streak</span></div>
          </div>
          <div class="res-btns">
            <button class="btn" id="againBtn" type="button">Play Again</button>
            <button class="btn btn-ghost" id="shareBtn" type="button">📥 Save Share Card</button>
            <a class="btn btn-ghost" href="#/leaderboard">🏆 Leaderboard</a>
          </div>
          ${state.mistakes.length ? `
            <div class="mistakes">
              <h3>Review Your Mistakes (${state.mistakes.length})</h3>
              ${state.mistakes.map(m => `
                <a class="mistake" href="#/p/${esc(m.slug)}">
                  <span>${esc(m.en)}</span>
                  <span class="zh">${esc(m.nat[0][0])} · ${esc(m.nat[0][1])}</span>
                </a>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `;
      document.getElementById('againBtn').addEventListener('click', () => startChallenge(prof));
      document.getElementById('shareBtn').addEventListener('click', () => downloadShareCard(prof.name, state.score, acc, level));
    }
  }

  function downloadShareCard(name, score, acc, level) {
    const c = document.createElement('canvas');
    c.width = 1080; c.height = 1080;
    const g = c.getContext('2d');
    // Background
    g.fillStyle = '#faf7f2';
    g.fillRect(0, 0, 1080, 1080);
    // Top red banner
    const grad = g.createLinearGradient(0, 0, 1080, 320);
    grad.addColorStop(0, '#d9412b'); grad.addColorStop(1, '#ec7a3f');
    g.fillStyle = grad;
    g.fillRect(0, 0, 1080, 300);
    g.fillStyle = '#fff';
    g.font = 'bold 56px -apple-system,Segoe UI,PingFang SC,Microsoft YaHei,sans-serif';
    g.textAlign = 'center';
    g.fillText('地道 Didao · Native Chinese Quiz', 540, 145);
    g.font = '34px -apple-system,Segoe UI,sans-serif';
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.fillText('60-Second Challenge Result', 540, 215);
    // Score
    g.fillStyle = '#d9412b';
    g.font = '900 220px -apple-system,Segoe UI,sans-serif';
    g.fillText(String(score), 540, 560);
    g.fillStyle = '#1d1d1f';
    g.font = 'bold 44px -apple-system,Segoe UI,sans-serif';
    g.fillText(level.replace(/^[^\s]+\s/, ''), 540, 660);
    g.fillStyle = '#6e6e73';
    g.font = '34px -apple-system,Segoe UI,sans-serif';
    g.fillText(`${name}  ·  ${acc}% Accuracy`, 540, 740);
    g.fillStyle = '#ebe4d8';
    g.fillRect(140, 830, 800, 2);
    g.fillStyle = '#6e6e73';
    g.font = '30px -apple-system,Segoe UI,sans-serif';
    g.fillText('Can you beat my score? Learn real Chinese on Didao', 540, 920);
    const a = document.createElement('a');
    a.download = `didao-score-${score}.png`;
    a.href = c.toDataURL('image/png');
    a.click();
    toast('Share card downloaded!');
  }

  // ---------- Leaderboard ----------
  function renderLeaderboard(tab = 'all') {
    const now = Date.now(), d = 86400e3;
    const rows = getBoard()
      .filter(r => tab === 'today' ? (now - r.ts) < d : tab === 'week' ? (now - r.ts) < 7 * d : true)
      .sort((a, b) => b.score - a.score)
      .slice(0, 30);

    $app.innerHTML = `
      <div class="lb">
        <h1>🏆 Global Leaderboard</h1>
        <p class="muted">Top scores from the 60-Second Native Chinese Challenge</p>
        <div class="tabs">
          <a href="#/leaderboard?t=today" class="${tab === 'today' ? 'on' : ''}">Today</a>
          <a href="#/leaderboard?t=week" class="${tab === 'week' ? 'on' : ''}">This Week</a>
          <a href="#/leaderboard?t=all" class="${tab === 'all' ? 'on' : ''}">All Time</a>
        </div>
        <div class="panel lb-list">
          ${rows.length ? rows.map((r, i) => `
            <div class="lb-row ${r.me ? 'me' : ''}">
              <span class="lb-rk">${i === 0 ? '<span class="medal">🥇</span>' : i === 1 ? '<span class="medal">🥈</span>' : i === 2 ? '<span class="medal">🥉</span>' : '#' + (i + 1)}</span>
              <span class="lb-name">
                <span class="cc">${esc(r.cc || 'GL')}</span>
                <span class="n">${esc(r.name)}</span>
                ${r.me ? '<span class="you">YOU</span>' : ''}
              </span>
              <span class="muted small">${r.acc != null ? r.acc + '%' : ''}</span>
              <span class="lb-score">${r.score.toLocaleString()}</span>
            </div>
          `).join('') : '<div class="empty"><p>No scores in this period yet. Be the first!</p></div>'}
        </div>
        <a class="btn btn-wide" href="#/challenge">⚡ Take the Challenge &amp; Rank Up</a>
      </div>
    `;
  }

  // ---------- Saved ----------
  function renderSaved() {
    const slugs = getSaved();
    const list = slugs.map(s => PHRASES.find(p => p.slug === s)).filter(Boolean);
    $app.innerHTML = `
      <div class="page-h">
        <h1>★ Saved Expressions</h1>
        <p class="muted">${list.length} saved in your browser</p>
      </div>
      ${list.length ? `<div class="cards">${list.map(phraseCard).join('')}</div>` : `
        <div class="panel empty">
          <div class="empty-i">⭐</div>
          <h2>Nothing saved yet</h2>
          <p>Tap <b>☆ Save</b> on any expression to build your personal review deck.</p>
          <a class="btn" href="#/">Explore expressions</a>
        </div>
      `}
    `;
  }

  // ---------- Native Speaker Review & Recording Studio (审核台 + 录音棚) ----------
  let activeRec = null; // { key, mr, stream, chunks, timer, sec, btn }

  function stopActiveRecording() {
    if (!activeRec) return;
    const rec = activeRec;
    activeRec = null;
    clearInterval(rec.timer);
    try { if (rec.mr && rec.mr.state !== 'inactive') rec.mr.stop(); } catch {}
    try { if (rec.stream) rec.stream.getTracks().forEach(t => t.stop()); } catch {}
  }

  function recRowHtml(key, labelHtml) {
    const has = hasRealAudio(key);
    const isRec = activeRec && activeRec.key === key;
    return `
      <div class="rec-line" data-rkey="${esc(key)}">
        <div class="rec-txt">${labelHtml}</div>
        <div class="rec-ctrl">
          <button type="button" class="rbtn rbtn-rec ${isRec ? 'recording' : ''}" data-rec="${esc(key)}">
            ${isRec ? '⏹ 停止' : (has ? '🔴 重录' : '🔴 录音')}
          </button>
          ${has ? `<button type="button" class="rbtn rbtn-play" data-rplay="${esc(key)}" title="试听你的真人录音">▶ 试听</button>` : ''}
          <label class="rbtn rbtn-up" title="从本地选音频文件替换这条">📂<input type="file" accept="audio/*" data-rup="${esc(key)}" hidden></label>
          ${has ? `<button type="button" class="rbtn rbtn-del" data-rdel="${esc(key)}" title="删除录音">🗑</button>` : ''}
        </div>
      </div>
    `;
  }

  async function toggleRecord(key, btn, onDone) {
    // If clicking the currently recording button -> stop & save
    if (activeRec && activeRec.key === key) {
      const rec = activeRec;
      activeRec = null;
      clearInterval(rec.timer);
      rec.mr.stop();
      return;
    }
    // Stop any other ongoing recording first
    if (activeRec) stopActiveRecording();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('请双击文件夹里的「启动录音版.bat」打开网页，即可解锁麦克风录音！');
      return;
    }
    stopAudioPlayback();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']
        .find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
      const ext = mime.includes('mp4') ? 'm4a' : 'webm';
      const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      const chunks = [];
      mr.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };
      mr.onstop = async () => {
        try { stream.getTracks().forEach(t => t.stop()); } catch {}
        if (!chunks.length) { onDone(); return; }
        const blob = new Blob(chunks, { type: mime || 'audio/webm' });
        await saveClip(key, blob, ext);
        toast(STUDIO_ONLINE ? `✅ 已保存真人录音到 audio/${key}.${ext}` : '✅ 已保存录音到浏览器（用「启动录音版.bat」可同步写入硬盘）');
        onDone();
      };
      mr.start();
      let sec = 0;
      btn.classList.add('recording');
      btn.textContent = '⏹ 停止 0s';
      const timer = setInterval(() => {
        sec++;
        if (btn) btn.textContent = `⏹ 停止 ${sec}s`;
        if (sec >= 30) { // safety cap
          if (activeRec && activeRec.key === key) toggleRecord(key, btn, onDone);
        }
      }, 1000);
      activeRec = { key, mr, stream, chunks, timer, sec, btn };
    } catch (err) {
      toast('无法打开麦克风：请允许浏览器麦克风权限，或双击「启动录音版.bat」打开');
    }
  }

  function renderReview(filter = 'all') {
    stopActiveRecording();
    const reviews = getReviews();
    const counts = { all: PHRASES.length, todo: 0, ok: 0, edit: 0, del: 0, rec: 0, unrec: 0 };
    for (const p of PHRASES) {
      const st = (reviews[p.id] && reviews[p.id].status) || '';
      if (!st) counts.todo++;
      else if (counts[st] != null) counts[st]++;
      if (hasRealAudio(p.id + '-nat-0')) counts.rec++;
      else counts.unrec++;
    }
    const done = counts.ok + counts.edit + counts.del;
    const pct = Math.round((done / counts.all) * 100);
    const recPct = Math.round((counts.rec / counts.all) * 100);
    const list = PHRASES.filter(p => {
      const st = (reviews[p.id] && reviews[p.id].status) || '';
      if (filter === 'all') return true;
      if (filter === 'todo') return !st;
      if (filter === 'rec') return hasRealAudio(p.id + '-nat-0');
      if (filter === 'unrec') return !hasRealAudio(p.id + '-nat-0');
      return st === filter;
    });
    const missed = getMissed();

    $app.innerHTML = `
      <div class="rv-h zh">
        <h1>母语者审核台 &amp; 录音棚（仅你可见）</h1>
        <div class="studio-banner ${STUDIO_ONLINE ? 'ok' : 'warn'}">
          ${STUDIO_ONLINE
            ? `🟢 <b>本地录音服务已连接</b> — 点「🔴 录音」后自动保存到 <code>audio/</code> 文件夹，全站即刻播放你的真人原声！（已录主句 <b>${counts.rec}/${counts.all}</b> · ${recPct}%）`
            : `🟡 <b>当前为纯文件打开模式</b> — 如需在页面内直接录音并自动写入硬盘，请双击文件夹里的 <b>启动录音版.bat</b> 打开网页。（手机连录的音频放到 <code>audio/raw_phone/</code> 交给我批量切分）`}
        </div>
        <p class="muted">内容审核：已审 <b>${done}/${counts.all}</b>（${pct}%） · 真人配音主句：<b>${counts.rec}/${counts.all}</b>（${recPct}%）</p>
        <div class="rv-prog"><div style="width:${pct}%"></div></div>
        <div class="rv-tabs">
          <a href="#/review?f=all" class="${filter === 'all' ? 'on' : ''}">全部 (${counts.all})</a>
          <a href="#/review?f=todo" class="${filter === 'todo' ? 'on' : ''}">未审 (${counts.todo})</a>
          <a href="#/review?f=ok" class="${filter === 'ok' ? 'on' : ''}">✅ 通过 (${counts.ok})</a>
          <a href="#/review?f=edit" class="${filter === 'edit' ? 'on' : ''}">✏️ 需修改 (${counts.edit})</a>
          <a href="#/review?f=del" class="${filter === 'del' ? 'on' : ''}">🗑 删除 (${counts.del})</a>
          <a href="#/review?f=unrec" class="${filter === 'unrec' ? 'on' : ''}">🎙 未录主句 (${counts.unrec})</a>
          <a href="#/review?f=rec" class="${filter === 'rec' ? 'on' : ''}">✨ 已录主句 (${counts.rec})</a>
        </div>
        <div class="rv-actions">
          <a class="btn" href="#/script">📖 打开 100 条大字提词器（手机连录用）</a>
          <button class="btn btn-ghost" id="zipBtn" type="button">📦 导出浏览器里的全部录音 (ZIP)</button>
          <button class="btn btn-ghost" id="expBtn" type="button">📥 导出审核结果 (JSON)</button>
          <button class="btn btn-ghost" id="copyEditBtn" type="button">📋 复制“需修改/删除”清单</button>
        </div>
      </div>

      <details class="panel zh">
        <summary>🔎 用户搜不到的词（共 ${missed.length} 条 — 下一批选题灵感）</summary>
        <div style="margin-top:10px">
          ${missed.length ? missed.map(m => `<span class="chip" style="margin:3px;display:inline-block">${esc(m.q)} (${m.n})</span>`).join('') : '<span class="muted small">暂无记录。在搜索框搜一个库里没有的词试试看！</span>'}
        </div>
      </details>

      <div class="rv-list zh">
        ${list.map(p => {
          const r = reviews[p.id] || { status: '', note: '' };
          const c = CAT_MAP[p.cat] || { zh: p.cat };
          const mainRec = hasRealAudio(p.id + '-nat-0');
          return `
            <div class="rv ${r.status ? 'rv-' + r.status : ''}" data-id="${p.id}">
              <div class="rv-top">
                <span class="rv-id">#${p.id}</span>
                <span class="chip">${esc(c.zh)}</span>
                ${mainRec ? '<span class="real-tag">🎙 已录主句</span>' : ''}
                <span style="font-weight:700">${esc(p.en)}</span>
                <a class="small" href="#/p/${esc(p.slug)}">预览页面 →</a>
              </div>
              <div class="muted small">场景：${esc(p.sit)}</div>
              <table class="rv-t">
                <tr><th>课本说法</th><td><span class="zh">${esc(p.tb[0])}</span> <span class="muted small">${esc(p.tb[1])}（建议保留机器音作对比）</span></td></tr>
                <tr><th>地道说法</th><td>${p.nat.map((n, i) => recRowHtml(`${p.id}-nat-${i}`, `<b>${i + 1}.</b> <span class="zh">${esc(n[0])}</span> <span class="muted small">${esc(n[1])} · ${esc(n[3])}</span>`)).join('')}</td></tr>
                <tr><th>别这么说</th><td>${p.bad.map(b => `<span class="muted" style="margin-right:12px;text-decoration:line-through">${esc(b[0])}</span>`).join('')}</td></tr>
                <tr><th>例句对话</th><td>${p.ex.map((e, i) => recRowHtml(`${p.id}-ex-${i}`, `<span>${esc(e[0])}</span> <span class="muted small">${esc(e[1])}</span>`)).join('')}</td></tr>
                <tr><th>提示</th><td class="small">${esc(p.tip)}</td></tr>
              </table>
              <div class="rv-btns">
                <button type="button" data-st="ok" class="${r.status === 'ok' ? 'on' : ''}">✅ 通过</button>
                <button type="button" data-st="edit" class="${r.status === 'edit' ? 'on' : ''}">✏️ 需修改</button>
                <button type="button" data-st="del" class="${r.status === 'del' ? 'on' : ''}">🗑 删除</button>
              </div>
              <textarea placeholder="备注修改意见（例：把第2个换成“没啥事”，或者补充南方说法）">${esc(r.note || '')}</textarea>
            </div>
          `;
        }).join('')}
      </div>
    `;

    $app.querySelectorAll('.rv').forEach(card => {
      const id = Number(card.dataset.id);
      card.querySelectorAll('.rv-btns button').forEach(btn => {
        btn.addEventListener('click', () => {
          const cur = (getReviews()[id] || {}).status;
          const next = cur === btn.dataset.st ? '' : btn.dataset.st;
          setReview(id, { status: next });
          renderReview(filter);
        });
      });
      const ta = card.querySelector('textarea');
      ta.addEventListener('input', () => setReview(id, { note: ta.value }));
    });

    // Recording studio bindings
    $app.querySelectorAll('[data-rec]').forEach(btn => {
      btn.addEventListener('click', () => toggleRecord(btn.dataset.rec, btn, () => renderReview(filter)));
    });
    $app.querySelectorAll('[data-rplay]').forEach(btn => {
      btn.addEventListener('click', () => speak('', 1.0, btn.dataset.rplay));
    });
    $app.querySelectorAll('[data-rdel]').forEach(btn => {
      btn.addEventListener('click', async () => {
        await deleteClip(btn.dataset.rdel);
        toast('已删除该条录音');
        renderReview(filter);
      });
    });
    $app.querySelectorAll('[data-rup]').forEach(inp => {
      inp.addEventListener('change', async () => {
        const f = inp.files && inp.files[0];
        if (!f) return;
        const ext = (f.name.split('.').pop() || 'mp3').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp3';
        await saveClip(inp.dataset.rup, f, ['mp3', 'm4a', 'wav', 'webm', 'ogg'].includes(ext) ? ext : 'mp3');
        toast('✅ 已导入音频文件');
        renderReview(filter);
      });
    });

    document.getElementById('zipBtn').addEventListener('click', exportAllRecordingsZip);

    document.getElementById('expBtn').addEventListener('click', () => {
      const data = { exportedAt: new Date().toISOString(), reviews: getReviews(), missedSearches: getMissed() };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.download = 'didao-review.json';
      a.href = URL.createObjectURL(blob);
      a.click();
      toast('已导出 didao-review.json');
    });

    document.getElementById('copyEditBtn').addEventListener('click', () => {
      const revs = getReviews();
      const lines = PHRASES
        .filter(p => revs[p.id] && (revs[p.id].status === 'edit' || revs[p.id].status === 'del'))
        .map(p => `#${p.id} [${revs[p.id].status === 'del' ? '删除' : '修改'}] ${p.en} (${p.nat[0][0]})：${revs[p.id].note || '无备注'}`);
      const text = lines.length ? lines.join('\n') : '目前没有标记为“需修改”或“删除”的条目。';
      navigator.clipboard ? navigator.clipboard.writeText(text).then(() => toast('已复制到剪贴板，直接发给我即可')) : toast(text);
    });
  }

  // ---------- 100-item Big-Font Teleprompter View (#/script) ----------
  function renderScript(groupNum = 1) {
    const g = Math.max(1, Math.min(10, Number(groupNum) || 1));
    const start = (g - 1) * 10;
    const slice = PHRASES.slice(start, start + 10);
    const cat = CAT_MAP[slice[0].cat] || { zh: '' };
    $app.innerHTML = `
      <div class="rv-h zh">
        <a class="back" href="#/review">← 返回审核台</a>
        <h1>📖 100 条大字提词器（第 ${g} / 10 组 · ${esc(cat.zh)}）</h1>
        <p class="muted">手机打开录音机，照着下面大字一口气读完 10 句，<b>每句之间停顿 2 秒</b>。念错不用停，停 2 秒重念一遍即可。</p>
        <div class="rv-tabs" style="margin:14px 0">
          ${Array.from({ length: 10 }, (_, i) => `<a href="#/script?g=${i + 1}" class="${g === i + 1 ? 'on' : ''}">第${i + 1}组 (${i * 10 + 1}-${(i + 1) * 10})</a>`).join('')}
        </div>
      </div>
      <div class="tp-list zh">
        ${slice.map(p => `
          <div class="tp-card">
            <div class="tp-num">#${String(p.id).padStart(2, '0')}</div>
            <div class="tp-main">
              <div class="tp-zh">${esc(p.nat[0][0])}</div>
              <div class="tp-sub">${esc(p.en)} · ${esc(p.nat[0][3])}</div>
            </div>
            ${hasRealAudio(p.id + '-nat-0') ? '<span class="real-tag">🎙 已录</span>' : ''}
          </div>
        `).join('')}
      </div>
      <div class="res-btns" style="margin-top:24px">
        ${g > 1 ? `<a class="btn btn-ghost" href="#/script?g=${g - 1}">← 上一组</a>` : ''}
        ${g < 10 ? `<a class="btn" href="#/script?g=${g + 1}">下一组（第 ${g + 1} 组）→</a>` : '<a class="btn" href="#/review">🎉 全部读完！回审核台</a>'}
      </div>
    `;
  }

  // ---------- iOS-style app icon open / close transitions ----------
  // Uses full-viewport opaque layers (exact clientWidth, no scrollbar shift) and
  // uniform FLIP scale + matching rounded clip-path from/to the exact tapped card.
  // Content stays 100% solid throughout expansion (zero ghosting at the end).
  const IOS_OPEN_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const IOS_CLOSE_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
  const OPEN_MS = 440;
  const CLOSE_MS = 380;
  let lastPath = null;
  let lastHash = null;
  let lastDepth = 0;
  let homeScrollY = 0;
  let navIntent = null; // { rect, dir: 'in'|'out'|'swap', bg }
  let runningAnims = [];
  let cleanupTimer = null;
  const REDUCED_MOTION = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CAN_ANIMATE = typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';

  function routeDepth(path) {
    if (!path || path === '/') return 0;
    if (path.startsWith('/p/') || path.startsWith('/script')) return 2;
    return 1;
  }
  function track(a) { runningAnims.push(a); return a; }
  function resetAppStyle() {
    ['visibility', 'transformOrigin', 'transform', 'filter'].forEach(p => { $app.style[p] = ''; });
  }
  function cleanupTransitions() {
    if (cleanupTimer) { clearTimeout(cleanupTimer); cleanupTimer = null; }
    runningAnims.forEach(a => { try { a.cancel(); } catch {} });
    runningAnims = [];
    document.querySelectorAll('.ios-stage').forEach(n => n.remove());
    resetAppStyle();
  }
  function getViewportBox() {
    const hdr = document.querySelector('.top');
    const top = hdr ? Math.max(0, Math.round(hdr.getBoundingClientRect().bottom)) : 0;
    const width = document.documentElement.clientWidth || window.innerWidth;
    const height = Math.max(100, window.innerHeight - top);
    return { left: 0, top, width, height };
  }
  function isUsableRect(r, V) {
    if (!r || r.width < 12 || r.height < 12) return false;
    return r.bottom > V.top + 8 && r.top < window.innerHeight - 8 && r.right > 0 && r.left < V.width;
  }
  function clampRectToViewport(r, V) {
    const left = Math.max(V.left, r.left);
    const top = Math.max(V.top, r.top);
    const right = Math.min(V.left + V.width, r.left + r.width);
    const bottom = Math.min(V.top + V.height, r.top + r.height);
    return { left, top, width: Math.max(24, right - left), height: Math.max(24, bottom - top) };
  }
  function makeStageLayer(V, z) {
    const appRect = $app.getBoundingClientRect();
    const stage = document.createElement('div');
    stage.className = 'ios-stage';
    stage.setAttribute('aria-hidden', 'true');
    stage.style.left = V.left + 'px';
    stage.style.top = V.top + 'px';
    stage.style.width = V.width + 'px';
    stage.style.height = V.height + 'px';
    stage.style.zIndex = String(z);

    const clone = $app.cloneNode(true);
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
    clone.style.visibility = 'visible';
    clone.style.transform = `translateY(${appRect.top - V.top}px)`;
    stage.appendChild(clone);
    document.body.appendChild(stage);
    return stage;
  }
  function computeMorphFrame(V, rawRect, radiusPx) {
    const r = clampRectToViewport(rawRect, V);
    const s = Math.max(r.width / V.width, r.height / V.height);
    const visW = Math.min(V.width, r.width / s);
    const visH = Math.min(V.height, r.height / s);
    const clipL = Math.max(0, (V.width - visW) / 2);
    const clipR = Math.max(0, V.width - visW - clipL);
    const clipT = 0;
    const clipB = Math.max(0, V.height - visH);
    const dx = (r.left - V.left) - clipL * s;
    const dy = r.top - V.top;
    const rad = Math.round(radiusPx / s);
    return {
      transform: `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${s.toFixed(4)})`,
      clipPath: `inset(${clipT.toFixed(1)}px ${clipR.toFixed(1)}px ${clipB.toFixed(1)}px ${clipL.toFixed(1)}px round ${rad}px)`
    };
  }

  function animateOpen(oldStage, V, originRect, cardBg) {
    // Freeze the newly rendered page inside a full-viewport opaque stage; hide live $app underneath
    const newStage = makeStageLayer(V, 12);
    $app.style.visibility = 'hidden';

    // Subtle card-surface veil that dissolves quickly during the first 28% (morphing icon -> app)
    if (cardBg) {
      const veil = document.createElement('div');
      veil.className = 'ios-veil';
      veil.style.background = cardBg;
      newStage.appendChild(veil);
      track(veil.animate([
        { opacity: 0.9, offset: 0 },
        { opacity: 0, offset: 1 }
      ], { duration: Math.round(OPEN_MS * 0.3), easing: 'ease-out', fill: 'forwards' }));
    }

    // Old page recedes smoothly behind like the iOS Home Screen
    const cx = originRect.left + originRect.width / 2 - V.left;
    const cy = originRect.top + originRect.height / 2 - V.top;
    oldStage.style.transformOrigin = `${cx}px ${cy}px`;
    track(oldStage.animate([
      { transform: 'scale(1)', filter: 'brightness(1)' },
      { transform: 'scale(0.92)', filter: 'brightness(0.86)' }
    ], { duration: OPEN_MS, easing: IOS_OPEN_EASE, fill: 'forwards' }));

    // New app window expands cleanly from the tapped card rectangle to full viewport
    const start = computeMorphFrame(V, originRect, 18);
    newStage.style.transformOrigin = '0 0';
    const mainAnim = track(newStage.animate([
      { transform: start.transform, clipPath: start.clipPath, boxShadow: '0 14px 40px rgba(25,18,12,0.22)' },
      { transform: 'translate3d(0, 0, 0) scale(1)', clipPath: 'inset(0px 0px 0px 0px round 0px)', boxShadow: '0 0 0 rgba(25,18,12,0)' }
    ], { duration: OPEN_MS, easing: IOS_OPEN_EASE, fill: 'forwards' }));

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      $app.style.visibility = '';
      oldStage.remove();
      newStage.remove();
      resetAppStyle();
      runningAnims = [];
      if (cleanupTimer) { clearTimeout(cleanupTimer); cleanupTimer = null; }
    };
    mainAnim.onfinish = finish;
    cleanupTimer = setTimeout(finish, OPEN_MS + 90);
  }

  function animateClose(closingStage, V, targetRect) {
    // Destination page ($app) sits underneath and springs forward from 0.93 -> 1.0 (exact reverse of Open)
    const appRect = $app.getBoundingClientRect();
    let endRect = targetRect;
    let hasCardTarget = !!endRect;
    if (!endRect) {
      const w = Math.min(V.width * 0.56, 320);
      const h = Math.min(V.height * 0.42, 300);
      endRect = { left: V.left + (V.width - w) / 2, top: V.top + (V.height - h) / 2, width: w, height: h };
    }
    const cx = endRect.left + endRect.width / 2 - appRect.left;
    const cy = endRect.top + endRect.height / 2 - appRect.top;
    $app.style.transformOrigin = `${cx}px ${cy}px`;
    track($app.animate([
      { transform: 'scale(0.93)', filter: 'brightness(0.88)' },
      { transform: 'scale(1)', filter: 'brightness(1)' }
    ], { duration: CLOSE_MS, easing: IOS_CLOSE_EASE }));

    // Leaving page shrinks solidly back into the target card; dissolves only in the final ~50ms
    const end = computeMorphFrame(V, endRect, 20);
    closingStage.style.transformOrigin = '0 0';
    const fadeStart = hasCardTarget ? 0.85 : 0.68;
    const mainAnim = track(closingStage.animate([
      { transform: 'translate3d(0, 0, 0) scale(1)', clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1, offset: 0 },
      { opacity: 1, offset: fadeStart },
      { transform: end.transform, clipPath: end.clipPath, opacity: 0, offset: 1 }
    ], { duration: CLOSE_MS, easing: IOS_CLOSE_EASE, fill: 'forwards' }));

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      closingStage.remove();
      resetAppStyle();
      runningAnims = [];
      if (cleanupTimer) { clearTimeout(cleanupTimer); cleanupTimer = null; }
    };
    mainAnim.onfinish = finish;
    cleanupTimer = setTimeout(finish, CLOSE_MS + 90);
  }

  function animateSwap() {
    track($app.animate([
      { opacity: 0, transform: 'translateY(10px) scale(0.985)' },
      { opacity: 1, transform: 'translateY(0) scale(1)' }
    ], { duration: 260, easing: IOS_OPEN_EASE }));
  }

  function findCardFor(hash, V) {
    if (!hash) return null;
    const clean = hash.split('?')[0];
    const links = $app.querySelectorAll('a[href]');
    for (const a of links) {
      const h = (a.getAttribute('href') || '').split('?')[0];
      if (h === clean) {
        const r = a.getBoundingClientRect();
        if (isUsableRect(r, V)) return { top: r.top, left: r.left, width: r.width, height: r.height };
      }
    }
    return null;
  }

  // ---------- router & global events ----------
  function route() {
    stopGame();
    stopActiveRecording();
    cleanupTransitions();
    const raw = (location.hash || '#/').slice(1);
    const [path, qs] = raw.split('?');
    const params = new URLSearchParams(qs || '');
    const normPath = path || '/';
    const fromHash = lastHash;

    if (lastPath === '/' && normPath !== '/') homeScrollY = window.scrollY || 0;

    const nextDepth = routeDepth(normPath);
    const samePath = lastPath === normPath;
    const isFirstLoad = lastPath === null;
    const intent = navIntent;
    navIntent = null;

    let dir = 'swap';
    if (!isFirstLoad && !samePath) {
      if (intent && intent.dir) dir = intent.dir;
      else if (nextDepth > lastDepth) dir = 'in';
      else if (nextDepth < lastDepth) dir = 'out';
    }
    const V = getViewportBox();
    const animate = !isFirstLoad && !samePath && CAN_ANIMATE && !REDUCED_MOTION();
    const originRect = intent && isUsableRect(intent.rect, V) ? intent.rect : null;
    if (dir === 'in' && !originRect) dir = 'swap';

    let snapStage = null;
    if (animate && dir === 'in') snapStage = makeStageLayer(V, 10);
    else if (animate && dir === 'out') snapStage = makeStageLayer(V, 12);

    let navKey = 'home';
    if (normPath.startsWith('/challenge')) navKey = 'challenge';
    else if (normPath.startsWith('/leaderboard')) navKey = 'leaderboard';
    else if (normPath.startsWith('/saved')) navKey = 'saved';
    else if (normPath.startsWith('/review') || normPath.startsWith('/script')) navKey = 'review';
    document.querySelectorAll('.nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === navKey));

    if (normPath === '/') renderHome();
    else if (normPath === '/search') renderSearch(params.get('q') || '');
    else if (normPath.startsWith('/cat/')) renderCat(decodeURIComponent(normPath.slice(5)));
    else if (normPath.startsWith('/p/')) renderDetail(decodeURIComponent(normPath.slice(3)));
    else if (normPath === '/challenge') renderChallengeStart();
    else if (normPath === '/leaderboard') renderLeaderboard(params.get('t') || 'all');
    else if (normPath === '/saved') renderSaved();
    else if (normPath === '/review') renderReview(params.get('f') || 'all');
    else if (normPath === '/script') renderScript(params.get('g') || 1);
    else renderHome();

    if (normPath === '/' && dir === 'out' && homeScrollY > 0) window.scrollTo(0, homeScrollY);
    else if (!samePath) window.scrollTo(0, 0);

    if (animate) {
      if (snapStage && dir === 'in') animateOpen(snapStage, V, originRect, intent && intent.bg);
      else if (snapStage && dir === 'out') animateClose(snapStage, V, findCardFor(fromHash, V));
      else animateSwap();
    }

    lastPath = normPath;
    lastHash = location.hash || '#/';
    lastDepth = nextDepth;
  }

  document.addEventListener('submit', e => {
    const form = e.target.closest('form[data-search]');
    if (!form) return;
    e.preventDefault();
    const q = (form.querySelector('input[name="q"]').value || '').trim();
    if (q) {
      const r = form.getBoundingClientRect();
      navIntent = {
        rect: r,
        xPct: ((r.left + r.width / 2) / window.innerWidth) * 100,
        yPct: ((r.top + r.height / 2) / window.innerHeight) * 100,
        dir: 'in',
        bg: '#fff'
      };
      location.hash = '#/search?q=' + encodeURIComponent(q);
    }
  });

  document.addEventListener('click', e => {
    const spk = e.target.closest('[data-speak]');
    if (spk) {
      e.preventDefault();
      e.stopPropagation();
      speak(spk.dataset.speak, null, spk.dataset.akey || '');
      return;
    }
    const link = e.target.closest('a[href^="#/"]');
    if (link) {
      const targetHref = link.getAttribute('href') || '#/';
      const targetPath = targetHref.slice(1).split('?')[0] || '/';
      const r = link.getBoundingClientRect();
      const xPct = ((r.left + r.width / 2) / Math.max(1, window.innerWidth)) * 100;
      const yPct = ((r.top + r.height / 2) / Math.max(1, window.innerHeight)) * 100;
      const isBack = link.classList.contains('back') || link.classList.contains('logo') || !!link.closest('.crumbs');
      const curD = routeDepth(lastPath || '/');
      const nxtD = routeDepth(targetPath);
      const dir = isBack || nxtD < curD ? 'out' : (nxtD > curD || link.classList.contains('cta') || link.classList.contains('pcard') || link.classList.contains('cat') || !!link.closest('.rank') ? 'in' : 'swap');
      const bg = link.classList.contains('cta') ? 'linear-gradient(135deg,#d9412b,#ec7a3f)' : '#fff';
      navIntent = { rect: r, xPct, yPct, dir, bg };
    }
  }, true);

  window.addEventListener('hashchange', route);
  if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = () => {
      if ((location.hash || '').startsWith('#/p/')) {
        const bar = document.querySelector('.vbar');
        if (bar) {
          const tmp = document.createElement('div');
          tmp.innerHTML = voiceBarHtml();
          bar.replaceWith(tmp.firstElementChild);
          bindVoiceBar();
        }
      }
    };
  }

  // Never let a slow/blocked IndexedDB (some file:// or in-app browsers) keep the page blank.
  const bootTimeout = new Promise(res => setTimeout(res, 900));
  Promise.race([Promise.all([loadAllIdbAudio(), syncServerAudio()]), bootTimeout])
    .catch(() => {})
    .finally(() => route());
})();
