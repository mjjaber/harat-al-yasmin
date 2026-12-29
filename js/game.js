{
  const T = THREE, PI = Math.PI, $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), num = n => n.toLocaleString('ar-SY-u-nu-arab');
  const { shuffle } = Games, pick = a => a[Math.floor(Math.random() * a.length)];
  const STAR = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}" aria-hidden="true"><path d="M12 1l3 5.800 6.200-1.500-1.500 6.200L23 12l-3.300 2.500 1.500 6.200-6.200-1.500L12 23l-3-3.800-6.200 1.500 1.500-6.200L1 12l3.300-.5-1.500-6.200L9 6.800z"/></svg>`;
  const COLS = ['#c2334d', '#14858a', '#e0992b', '#4a63a8', '#5f8f45', '#8a4a86'], MORE = ['#1f9d6b', '#d9b23a', '#e58aa8', '#2b3f8f', '#5fb8c9', '#f2ede2']; // MORE opens one colour per rank

  // ---------- saved progress (this browser only) ----------
  const KEY = 'harat-yasmin-3', FRESH = () => ({ sex: 'f', col: COLS[1], stars: {}, jas: 0, hour: 8.2, day: 0, coins: 0, has: 0, fund: {}, tasks: null, prayed: '', gfx: 'high', begun: false, feast: false, taught: false, sound: true, music: true });
  // several players share one device; each has a name and a full save of their own
  let team = null, save;
  try { // older versions kept a single player; that player becomes the first in the list
    const get = k => JSON.parse(localStorage.getItem(k) || 'null'); team = get(KEY); if (!team || !Array.isArray(team.list) || !team.list.length) team = null;
    if (!team) { let old = get('harat-yasmin-2'); if (!old) { old = get('harat-yasmin-1') || {}; delete old.stars; delete old.feast; } if (old.has === undefined && old.stars) { const n = Object.values(old.stars).reduce((a, b) => a + b, 0); old.coins = n * 8; old.has = n * 10; } if (old.begun) team = { cur: '1', list: [{ id: '1', name: 'لاعب ١', save: old }] }; }
  } catch (e) { team = null; }
  if (!team) team = { cur: '1', list: [{ id: '1', name: 'لاعب ١', save: {} }] }; for (const p of team.list) p.save = Object.assign(FRESH(), p.save); if (!team.list.some(p => p.id === team.cur)) team.cur = team.list[0].id; save = team.list.find(p => p.id === team.cur).save;
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(team)); } catch (e) { } };
  const mine = () => team.list.find(p => p.id === team.cur), nameless = n => 'لاعب ' + num(n);
  const CO = n => { const m = n % 100; return n === 1 ? 'درهمٌ واحد' : n === 2 ? 'درهمان' : m > 2 && m < 11 ? num(n) + ' دراهم' : num(n) + ' درهمًا'; }, HA = n => { const m = n % 100; return m > 2 && m < 11 ? num(n) + ' حسنات' : num(n) + ' حسنة'; };
  const mission = id => MISSIONS.find(m => m.id === id);

  // ---------- 3D setup ----------
  const renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = T.ACESFilmicToneMapping; const fx = FX(renderer);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .15, 620); let lite = save.gfx === 'fast', ratio = Math.min(devicePixelRatio || 1, 1.8);
  const fit = () => { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); fx.resize(); cam.aspect = w / h; cam.fov = w < h ? 68 : 56; cam.updateProjectionMatrix(); }; addEventListener('resize', fit);

  let world, hero, mode = 'title', busy = false, guide = null, held = null, talkK = 0, praying = false; // held: {g, voice} the person we are with
  const P = { x: 0, z: 17.5, ry: 0, sp: 0 }, C = { yaw: 0, pitch: .24, dist: 6, cur: 6, free: 0 };
  const teachers = {}, cats = [], extras = [], birds = [], marks = {};
  let trail, path = [], pathAt = 0;

  const bloom = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.shadowColor = 'rgba(60,25,10,.55)'; g.shadowBlur = 9; for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(64 + Math.cos(a) * 28, 64 + Math.sin(a) * 28, 25, 14, a, 0, 7); g.fill(); } g.shadowBlur = 0; g.fillStyle = '#f2b83c'; g.beginPath(); g.arc(64, 64, 9, 0, 7); g.fill(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  function stray(a, b, x, z) { const g = People.cat(a, b); g.position.set(x, 0, z); g.rotation.y = Math.random() * 6; g.fed = -99; scene.add(g); cats.push(g); return g; }
  function newHero() { if (hero) scene.remove(hero); hero = People.hero(save.sex, save.col); scene.add(hero); }
  function populate() {
    const starG = new T.OctahedronGeometry(.2, 0); starG.scale(.8, 1.35, .8);
    for (const m of MISSIONS) {
      const s = World.SPOTS[m.id], g = People.person(People.LOOKS[m.id]); g.position.set(s[0], s[5], s[1]); g.rotation.y = s[2]; scene.add(g); teachers[m.id] = { g, m, x: s[3], z: s[4], ry: s[2] };
      const k = new T.Mesh(starG, new T.MeshBasicMaterial({ color: '#ffd24a' })); k.position.set(s[0], 2.35 + s[5], s[1]); scene.add(k); marks[m.id] = k; World.rounds.push([s[0], s[1], .5]);
    }
    Crowd.build(scene); Prayer.build(scene); for (const a of Life.build(scene)) { a.fed = -99; cats.push(a); }
    for (const [x, z, a, b] of [[3.9, 7.5, '#e79a4c', '#fff3df'], [26, -2.9, '#5d5662', '#f3f0ec'], [-24, 1.4, '#f3ead9', '#d99a5b'], [57, 6.5, '#d98a45', '#fff3df']]) stray(a, b, x, z);
    world.prop('box'); for (const p of PROJECTS) if (built(p)) erect(p); const cg = new T.CylinderGeometry(.18, .18, .045, 20); cg.rotateX(PI / 2); const rim = new T.MeshStandardMaterial({ color: '#e8a92e', metalness: .7, roughness: .3, emissive: '#c47a10', emissiveIntensity: .5 }), flat = new T.MeshStandardMaterial({ map: FACE(), metalness: .35, roughness: .35, emissive: '#c47a10', emissiveIntensity: .35 }); coinM = new T.InstancedMesh(cg, [rim, flat, flat], DROPS.length); coinM.frustumCulled = false; scene.add(coinM);
    for (let i = 0; i < 11; i++) { const g = People.pigeon(), x = 6 + Math.random() * 5, z = -9 + Math.random() * 5; g.position.set(x, 0, z); g.rotation.y = Math.random() * 6; scene.add(g); birds.push({ g, x, z, fly: 0, a: Math.random() * 6 }); }
    trail = new T.InstancedMesh(new T.PlaneGeometry(.34, .34).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: bloom(), color: new T.Color(1.25, 1.2, 1.05), transparent: true, depthWrite: false }), 22); trail.frustumCulled = false; trail.renderOrder = 2; scene.add(trail);
  }

  // ---------- rewards ----------
  // coins are earned by learning and helping. Giving them away turns each one into ten hasanat, which fill the progress bar
  const rank = () => { let i = 0; while (RANKS[i + 1] && save.has >= RANKS[i + 1][0]) i++; return i; }, funded = p => save.fund[p.id] || 0, built = p => funded(p) >= p.cost;
  const toasts = []; let toastT = 0, shown = -1;
  const toast = (text, kind = '') => { if (toasts.length < 4) toasts.push([text, kind]); };
  function toasting(dt) { const t = $('toast'); if (tut && tut !== 3) return; if (toastT > 0) { toastT -= dt; if (toastT <= .25) t.classList.remove('on'); return; } if (busy && !shot) return; const q = toasts.shift(); if (!q) return; t.textContent = q[0]; t.className = 'on ' + q[1]; toastT = 2.9; }
  function hud() {
    const r = rank(), a = RANKS[r][0], b = RANKS[r + 1] ? RANKS[r + 1][0] : save.has || 1; $('rkName').textContent = RANKS[r][1]; $('rkNum').textContent = save.has ? HA(save.has) : ''; $('rkBar').style.width = Math.min(100, Math.max(3, (save.has - a) / (b - a || 1) * 100)) + '%'; $('coins').textContent = save.coins ? num(save.coins) : '';
    if (shown >= 0 && r > shown) { save.coins += 30; $('coins').textContent = num(save.coins); toast(`منزلةٌ جديدة: ${RANKS[r][1]}`, 'big'); toast(`هديّةٌ لكم: ${CO(30)}${r <= MORE.length ? ' ولونُ ثيابٍ جديد' : ''}`); Sound.chime(); if (!Sound.talker) Sound.say('m', THANKS.rank); } shown = r;
  }
  function earn(coins, has) { save.coins += coins; save.has += has; hud(); store(); }
  const newTasks = () => { const old = save.tasks ? save.tasks.map(q => q.k) : [], open = Object.keys(TASKS).filter(k => k !== 'quiz' || true); save.tasks = shuffle(open.filter(k => !old.includes(k))).slice(0, 3).map(k => ({ k, n: 0 })); };
  function did(k, by = 1) { const q = save.tasks.find(q => q.k === k); if (!q || q.n >= TASKS[k].n) return; q.n = Math.min(TASKS[k].n, q.n + by); if (q.n === TASKS[k].n) { toast(`عملٌ مكتمل: ${CO(TASKS[k].c)}`, 'ok'); earn(TASKS[k].c, 10); if (save.tasks.every(q => q.n >= TASKS[q.k].n)) { toast(`اكتملتِ الأعمالُ الثلاثة: ${CO(20)}`, 'big'); newTasks(); earn(20, 20); } } store(); }
  const ICON = { cats: '<path d="M5 9V4l4 3h6l4-3v9a7 7 0 01-14 0zM9 12v.5M15 12v.5M12 15v1"/>', water: '<path d="M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11zM9 15a3 3 0 003 3"/>', trees: '<path d="M12 21v-9M12 15l4-3M12 3a5 5 0 015 5 4 4 0 01-1 7H8a4 4 0 01-1-7 5 5 0 015-5zM8 21h8"/>', food: '<path d="M3 11h18a9 9 0 01-6 8H9a9 9 0 01-6-8zM8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/>', kites: '<path d="M14 2l6 7-9 6-3-8zM14 2l-3 13M8 7l12 2M11 15c-1 3-4 1-5 4s-2 2-3 2"/>', lights: '<path d="M12 2v3M8 8h8l1 9H7zM9 5h6l1 3H8zM9 20h6M12 11v3"/>', books: '<path d="M12 6c-2-2-5-2.500-9-2v14c4-.5 7 0 9 2 2-2 5-2.500 9-2V4c-4-.5-7 0-9 2zM12 6v14"/>', clinic: '<path d="M3 20L12 4l9 16zM12 11v6M9 14h6"/>', any: '<path d="M4 10h16v10H4zM8 10V7a4 4 0 018 0v3M10 14h4"/>' };
  const COIN = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.500" fill="#d99a1f"/><circle cx="12" cy="12" r="8" fill="#ffd257"/><path d="M12 6.500l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z" fill="#c07f12"/></svg>';
  function charity() {
    const row = p => { const f = funded(p), ok = built(p); return `<div class="deed${ok ? ' done' : ''}"><i><svg class="i" viewBox="0 0 24 24">${ICON[p.id]}</svg></i><div><b>${esc(p.name)}</b><p>${esc(p.why)}</p><div class="fund"><i style="width:${Math.max(ok ? 100 : 0, f / p.cost * 100)}%"></i></div><small>${ok ? 'صدقةٌ جارية: ' + HA(15) + ' كلَّ يوم' : num(f) + ' من ' + CO(p.cost)}</small></div>${ok ? `<button class="soft" data-see="${p.id}">نراه</button>` : `<button class="go" data-give="${p.id}"${save.coins ? '' : ' disabled'}>${num(Math.min(10, p.cost - f, save.coins || 10))} ${COIN}</button>`}</div>`; };
    const top = body.scrollTop, again = !sheet.hidden && body.querySelector('.deed'); open(`<div class="top"><div><h2>الصدقة</h2><p>كلُّ درهمٍ نتصدّقُ بهِ يصيرُ عشرَ حسنات.</p></div>${X}</div><div class="purse">${COIN}<b>${CO(save.coins)}</b><span>${save.coins ? '' : 'نلعبُ لنكسبَ الدراهم'}</span></div>${[...PROJECTS].sort((a, b) => built(a) - built(b)).map(row).join('')}<div class="deed"><i><svg class="i" viewBox="0 0 24 24">${ICON.any}</svg></i><div><b>صدقةٌ عامّة</b><p>لكلِّ محتاجٍ في الحارةِ وخارجَها.</p></div><button class="go" data-give="any"${save.coins ? '' : ' disabled'}>${num(Math.min(10, save.coins || 10))} ${COIN}</button></div><small>النقاطُ هنا للتشجيع، والأجرُ الحقيقيُّ عندَ اللهِ وحدَه.</small>`); if (again) body.scrollTop = top;
    body.querySelectorAll('[data-give]').forEach(b => b.onclick = () => give(b.dataset.give, b)); body.querySelectorAll('[data-see]').forEach(b => b.onclick = () => { close(); fly(b.dataset.see); }); if (tut === 1) tutor(2);
  }
  function give(id, b) {
    const p = PROJECTS.find(p => p.id === id), n = Math.min(10, save.coins, p ? p.cost - funded(p) : 10); if (n <= 0) return; Games.burst(b); save.coins -= n; if (p) save.fund[id] = funded(p) + n; Sound.coin(p ? funded(p) / p.cost * 6 : 0); earn(0, n * 10); did('give');
    if (p && built(p)) { const first = tut === 2; if (first) { tutor(3); setTimeout(() => { if (tut === 3) tutor(4); }, 6800); } earn(0, 50); close(); erect(p, true); fly(id); if (first) shot.t = 1e9; Sound.chime(); toast(`اكتملَ: ${p.name}`, 'big'); setTimeout(() => { if (!busy) Sound.say(p.v, p.say); }, 1300); } else { charity(); toast('+' + HA(n * 10), 'ok'); if (!p && !Sound.talker) Sound.say('m', THANKS.any); }
  }
  // what each finished project adds to the town, with the people who enjoy it
  const FOLK = { food: [['m', 6, -6.5, -8.5, [-5, -9.7]], ['f', 4, -3.6, -8.5, [-5, -9.7]], ['k', 2, -5, -8.4, [-5, -9.7]]], kites: [['k', 1, 3.4, 9.6, [2, -9]], ['k', 4, -2.6, 9.4, [-3, -9]]], clinic: [['f', 7, 48.5, -7.5, [48.2, -4]], ['m', 3, 47.6, -5.5, [48.5, -7.5]]], water: [['k', 5, 11, 7.1, [12.7, 6.3]]], cats: [['k', 3, 10.4, -9.9, [11.7, -9.6]]], books: [['m', 5, -10.9, -36.6, [-12.6, -38]]] };
  function erect(p, animate) { world.prop(p.id, animate); for (const [k, i, x, z, f] of FOLK[p.id] || []) extras.push({ w: Crowd.settle(scene, k, i, x, z, f) }); if (p.id === 'cats') for (const [a, b, x, z] of [['#d98a45', '#fff3df', 10.55, -9], ['#f3ead9', '#8f8a94', 11.75, -8.1]]) extras.push({ c: stray(a, b, x, z) }); }
  // another player takes over: the town shows what that player has built
  function swap(id) {
    store(); const { gfx, sound, music } = save; team.cur = id; save = Object.assign(FRESH(), mine().save, { gfx, sound, music }); mine().save = save;
    for (const p of PROJECTS) world.unprop(p.id); for (const e of extras.splice(0)) if (e.w) Crowd.unsettle(scene, e.w); else { scene.remove(e.c); cats.splice(cats.indexOf(e.c), 1); }
    for (const p of PROJECTS) if (built(p)) erect(p); taken.clear(); toasts.length = 0; guide = call = near = null; skip = daylight = 0; shown = -1; wins = 0; won = false; tutor(0); world.setDay(save.hour, save.day, true); store();
  }
  let shot = null; const eye = new T.Vector3(), aim = new T.Vector3();
  function fly(id) { const s = world.shot(id); shot = { t: 5, k: 0, eye: s.eye, look: s.look }; if (Math.hypot(P.x - s.eye[0], P.z - s.eye[2]) > 34) shot.k = 1; }

  // coins on the paths, back again every morning
  const DROPS = [[0, 27], [1.2, 23.500], [-1.2, 20], [.6, 14], [-6, 4.500], [6.500, 3], [9.500, -2], [3.500, -8.200], [-8.500, -3], [-11.500, 4], [16, 0], [20, 1.600], [27, -1.600], [31, 1.500], [38, -1.200], [44, 1], [50, -2], [54, 2.500], [57.500, 5.500], [-17, -.8], [-22, .9], [-32, -.9], [-38.500, .8], [-45, 2.500], [-46.500, -3.500], [-28, -5], [-32, -9.500], [-24.500, -14.500], [0, -15], [-7, -20], [7, -26], [3.500, -29.500], [0, 34], [-4, 44], [5, 44.500], [15, 46], [-15, 44], [24, 47], [0, 55], [0, 62], [-1, 71], [-12, 73.500], [12, 73.500], [-19, 82], [19, 82], [0, 86], [-57, 0], [-64, 0], [-75.500, 3], [-67, -8.500], [-67, 8.500]]; let coinM, taken = new Set(), combo = 0, comboT = 0;
  const FACE = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#ffce4a'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#b87a12'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.stroke(); g.fillStyle = '#b87a12'; for (const a of [0, PI / 4]) { g.save(); g.translate(64, 64); g.rotate(a); g.fillRect(-21, -21, 42, 42); g.restore(); } g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(64, 64, 11, 0, 7); g.fill(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const DO = new T.Object3D(); function coinsTick(dt, t) {
    comboT -= dt; if (comboT < 0) combo = 0; DROPS.forEach(([x, z], i) => { const off = taken.has(i); if (!off && mode === 'play' && !busy && (P.x - x) ** 2 + (P.z - z) ** 2 < .8) { taken.add(i); Sound.coin(combo++); comboT = 3; earn(1, 0); did('coins'); $('bGive').classList.remove('pop'); void $('bGive').offsetWidth; $('bGive').classList.add('pop'); } DO.position.set(x, .72 + Math.sin(t * 2.4 + i) * .08, z); DO.rotation.set(0, t * 2.2 + i, 0); DO.scale.setScalar(off ? 0 : 1); DO.updateMatrix(); coinM.setMatrixAt(i, DO.matrix); }); coinM.instanceMatrix.needsUpdate = true;
  }

  // ---------- the day passes: twenty-four minutes from one sunrise to the next ----------
  let skip = 0, call = null, daylight = 0, storeT = 20; const STOPS = PRAYERS.map(p => p[0] - .12), CALL = 45;
  const hourTo = h => ((h - save.hour) % 24 + 24) % 24;
  function passTime(dt) {
    if (tut) return; // the clock waits while we learn to give
    const rate = skip > 0 ? Math.min(3.2, .5 + skip * 1.4) : 1 / 60, step = Math.min(skip > 0 ? skip : 1, dt * rate), was = save.hour; let h = was + step; if (skip > 0) { skip -= step; if (skip < .002) skip = 0; } else daylight += step;
    if (h >= 24) { h -= 24; save.day++; } save.hour = h; world.setDay(h, save.day - (h < 12 ? 1 : 0) + 1); const crossed = q => was < q && h >= q;
    if (mode === 'play') {
      for (const p of PRAYERS) if (crossed(p[0]) && !skip) { call = { p, left: CALL, tick: 0 }; Crowd.call(); if (!busy) showQuest(); }
      if (crossed(6.500)) { taken.clear(); const n = PROJECTS.filter(built).length; if (n && daylight > 8) { toast(`صدقةٌ جارية: +${HA(n * 15)}`, 'ok'); earn(0, n * 15); } daylight = 0; }
      if (call && skip) { call = null; if (!busy) showQuest(); }
      if (call && !busy) { // the clock waits while a game is open, and stops once the circle is reached
        if (!call.said) { call.said = true; toast(call.p[2], 'big'); Sound.chime(); Sound.say('m', call.p[2]); }
        const inside = inZone(); if (inside && !call.in) { Sound.good(); Sound.say('m', GO.pray); } if (inside !== call.in) call.tick = -1; call.in = inside; if (!inside) call.left -= dt;
        const s = Math.ceil(call.left); if (s !== call.tick) { call.tick = s; $('quest').lastElementChild.textContent = inside ? 'وصلنا في الوقت' : `إلى الدائرةِ المضيئة: ${num(Math.max(0, s))}`; if (s <= 10 && !inside) Sound.tap(); } $('quest').style.setProperty('--left', call.left / CALL * 100 + '%');
        if (call.left <= 0) { call = null; toast('فاتتنا الجماعةُ هذه المرّة', 'big'); Sound.say('m', GO.miss); showQuest(); }
      }
      storeT -= dt; if (storeT < 0) { storeT = 20; store(); }
    }
    const day = h > 6 && h < 18.4, u = day ? (h - 6) / 12.4 : ((h + 24 - 18.4) % 24) / 11.6; $('orb').setAttribute('transform', `translate(${(4 + u * 16).toFixed(1)} ${(16 - Math.sin(u * PI) * 10).toFixed(1)})`); $('orb').setAttribute('class', day ? 'sun' : 'moon');
  }

  // ---------- prayer ----------
  const inZone = () => Math.hypot(P.x - Prayer.ZONE[0], P.z - Prayer.ZONE[1]) < Prayer.R, prayed = () => save.pr && save.pr.d === save.day ? save.pr.l : [];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function pray() {
    const p = call.p; call = null; busy = true; near = null; Sound.stop(); Sound.load('quran'); stick.id = null; drag = null; stick.x = stick.y = 0; home(); hush(); $('hud').hidden = true; $('fade').classList.add('on'); await wait(420);
    $('cine').hidden = false; $('cineName').textContent = 'صلاةُ ' + p[1]; $('cineSub').textContent = p[3]; $('cineSay').textContent = ''; $('cine').classList.remove('roll'); void $('cine').offsetWidth; $('cine').classList.add('roll'); talkK = 0; praying = true;
    Prayer.begin({ sex: save.sex, col: save.col, caption: t => { const e = $('cineSay'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }, done: () => prayedNow(p) }); $('fade').classList.remove('on');
  }
  async function prayedNow(p) {
    $('fade').classList.add('on'); $('cine').hidden = true; praying = false; P.x = Prayer.ZONE[0]; P.z = Prayer.ZONE[1]; P.ry = PI; P.sp = 0; C.yaw = 0; C.pitch = .2; C.cur = 4; busy = false; $('hud').hidden = false; $('act').hidden = true; $('act').textContent = '';
    const l = prayed().filter(x => x !== p[1]).concat(p[1]); save.pr = { d: save.day, l }; toast(`صلاةُ الجماعة: +${HA(27)}`, 'ok'); Sound.chime(); earn(5, 27); did('mosque'); showQuest(); setTimeout(() => $('fade').classList.remove('on'), 80); quiet = 0;
    const five = l.length === PRAYERS.length; if (five) { toast(`الصلواتُ الخمسُ اليوم: +${HA(50)}`, 'big'); earn(15, 50); } await wait(500); if (!busy && await Sound.say('quran', AFTER) && five && !busy) Sound.say('m', GO.five);
  }

  // ---------- spoken directions ----------
  let quiet = 0, won = false, wins = 0;
  function direct() { quiet = 0; if (call) return; const k = !guide ? 'all' : won && save.coins >= 40 && ++wins % 3 === 0 ? 'give' : guide; won = false; toast(GO[k]); setTimeout(() => { if (!busy && !call) Sound.say('m', GO[k]); }, 350); }

  // ---------- the first reward: we learn to give by feeding the cats ----------
  let tut = 0; const tutBox = $('tut'), ring = $('tutRing'), TARGET = () => tut === 1 ? $('bGive') : tut === 2 ? body.querySelector('[data-give=cats]') : tut === 4 ? $('tutOk') : null;
  function tutor(n) {
    tut = n; tutBox.hidden = !n || n === 3; $('tutOk').hidden = n !== 4; ring.hidden = n === 4; $('tutSkip').hidden = n === 4; if (!n || n === 3) return; const line = n === 1 ? TUT.open : n === 2 ? TUT.give : TUT.end; $('tutText').textContent = line; $('tutCard').classList.toggle('end', n === 4); if (n === 4) $('tutCard').style.top = innerHeight - 40 - Math.min(230, innerHeight * .55) + 'px'; Sound.stop(); Sound.say('m', line);
    if (n === 1) { won = false; toasts.length = 0; toastT = 0; $('toast').classList.remove('on'); stick.id = null; stick.x = stick.y = 0; const lack = PROJECTS[0].cost - funded(PROJECTS[0]) - save.coins; if (lack > 0) { save.coins += lack; hud(); store(); } } // enough for a whole meal
  }
  function tutTick() { const e = TARGET(); if (!e || tut === 4 || tutBox.hidden) return; const r = e.getBoundingClientRect(), p = 7, low = r.top < innerHeight * .5; ring.style.cssText = `left:${r.left - p}px;top:${r.top - p}px;width:${r.width + p * 2}px;height:${r.height + p * 2}px`; const q = $('tutCard'), h = q.offsetHeight; q.style.top = Math.max(8, Math.min(innerHeight - h - 8, low ? r.bottom + 26 : r.top - h - 26)) + 'px'; }
  function endTutor() { save.taught = true; if (shot) shot.t = Math.min(shot.t, .85); tutor(0); store(); Sound.stop(); quiet = 0; }
  tutBox.addEventListener('click', e => { if (e.target.id === 'tutSkip' || e.target.id === 'tutOk') return endTutor(); const q = TARGET(); if (!q || tut === 4) return; const r = q.getBoundingClientRect(), k = 14; if (e.clientX > r.left - k && e.clientX < r.right + k && e.clientY > r.top - k && e.clientY < r.bottom + k) q.click(); else { const c = $('tutCard'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); } });

  // ---------- who to visit next ----------
  const doneCount = () => MISSIONS.filter(m => save.stars[m.id]).length;
  function showQuest() {
    if (!guide || save.stars[guide]) { const m = MISSIONS.find(m => !save.stars[m.id]); guide = m ? m.id : null; } const q = $('quest'), m = guide && mission(guide);
    q.firstElementChild.textContent = call ? 'صلاةُ ' + call.p[1] : m ? m.who : 'اكتملت كلُّ الألعاب'; q.lastElementChild.textContent = call ? 'إلى الدائرةِ المضيئة' : m ? 'لعبة: ' + m.topic : 'كلُّ مَنْ في الحارةِ عندَهُ لعبة'; q.classList.toggle('call', !!call);
    for (const k of MISSIONS) marks[k.id].material.color.set(save.stars[k.id] ? '#5fc9a0' : '#ffd24a'); pathAt = 0;
  }

  // ---------- panels ----------
  const body = $('body'), sheet = $('sheet'); const X = '<button class="x" data-close aria-label="إغلاق"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  function open(html, play) { busy = true; toastT = 0; $('toast').classList.remove('on'); stick.id = null; drag = null; stick.x = stick.y = 0; home(); sheet.hidden = false; sheet.classList.toggle('play', !!play); $('hud').hidden = true; body.innerHTML = html; body.scrollTop = 0; const c = body.querySelector('[data-close]'); if (c) c.onclick = close; }
  function close() { busy = false; held = null; run++; sheet.hidden = true; body.innerHTML = ''; sheet.classList.remove('form'); $('hud').hidden = mode !== 'play'; $('title').hidden = mode !== 'title'; hush(); Sound.stop(); for (const k in keys) delete keys[k]; showQuest(); quiet = 0; if (won) !save.taught && !built(PROJECTS[0]) ? tutor(1) : direct(); }

  // speech bubble above whoever is talking
  const bub = $('say'); let bubG = null, bubT = 0;
  const hush = () => { bubG = null; bub.hidden = true; };
  function speak(voice, text, g, bubble = true) { if (bubble) { bub.textContent = text; bubG = g; bubT = 2.2 + text.length * .07; } return Sound.say(voice, text); }

  // ---------- talking to someone opens a game at once ----------
  let run = 0;
  async function play(who) { // who: {g, voice, name, hi, games, set, id}
    const my = ++run; held = who; won = false; let asked = null, turnN = 0; const say = t => speak(who.voice, t, who.g, false), alive = () => my === run; let slips = 0, praised = 0;
    const hello = speak(who.voice, who.hi, who.g);
    open(`<div class="bar"><h2>${esc(who.name)}</h2><div class="prog"></div><button class="x" id="rep" aria-label="سماعُ السؤالِ مرّةً أخرى"><svg class="i" viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6M18.500 6.500a8 8 0 010 11"/></svg></button>${X}</div><div id="game"></div>`, true); const prog = body.querySelector('.prog');
    const games = who.games.filter(g => g.t !== 'listen' || Sound.audible), voice = async (t, polite) => { // resolves true when the line was heard to its end
      const n = ++turnN, mine = () => alive() && n === turnN; if (polite) await hello; if (!mine()) return false; hush(); $('rep').classList.add('on'); const ok = await say(t); if (mine() && $('rep')) $('rep').classList.remove('on'); return ok && mine(); };
    let first = true; $('rep').onclick = () => { if (asked) voice(asked); };
    for (const g of games) {
      const at = games.indexOf(g); const c = {
        step(i, n) { prog.innerHTML = games.map((_, k) => k === at ? Array.from({ length: n }, (_, j) => `<i class="${j < i ? 'y' : ''}"></i>`).join('') : `<i class="${k < at ? 'y' : ''}"></i>`).join(''); },
        ask(t) { asked = t; const f = first; first = false; return voice(t, f); }, say: t => voice(t),
        wrong(quiet) { Sound.bad(); if (!quiet && praised++ % 2 === 0) { turnN++; $('rep').classList.remove('on'); speak(who.voice, pick(RETRY[who.set]), who.g); } }
      };
      const n = await Games.play($('game'), g, c); if (!alive()) return; slips += n; asked = null;
    }
    turnN++; $('rep').remove(); won = true; finish(who, slips);
  }
  function finish(who, slips) {
    const s = slips <= 1 ? 3 : slips <= 5 ? 2 : 1; Sound.win(); speak(who.voice, s > 1 ? pick(PRAISE[who.set]) : BYE[who.set], who.g); let html, all = false;
    const old = who.id ? save.stars[who.id] || 0 : 0, c = who.id ? 6 + s * 4 + Math.max(0, s - old) * 6 : 6, h = who.id ? s * 10 : 10;
    if (who.id) { save.stars[who.id] = Math.max(s, old); all = doneCount() === MISSIONS.length && !save.feast; const m = mission(who.id); html = `<div class="stars" role="img" aria-label="${num(s)} من ${num(3)}">${[1, 2, 3].map(k => STAR(k <= s)).join('')}</div><h3>${s === 3 ? 'ممتاز!' : s === 2 ? 'رائع!' : 'بدايةٌ جميلة!'}</h3>${m.note ? `<p>${esc(m.note)}</p>` : ''}`; }
    else { save.jas++; html = `<div class="stars">${FLOWER}</div><h3>ياسمينةٌ جديدة!</h3><p>في السلّةِ الآنَ ${num(save.jas)} من الياسمين.</p>`; }
    html += `<div class="gain"><span>${COIN} +${num(c)}</span><span>+${HA(h)}</span></div>`; earn(c, h); did(who.id ? 'quiz' : 'street'); if (who.id && s === 3) did('best'); $('game').className = 'game'; $('game').innerHTML = html + `<div class="row"><button class="soft" id="again">لعبةٌ أخرى</button><button class="go" id="next">${all ? 'ليلةُ الفوانيس' : 'إلى الحارة'}</button></div>`; Games.burst($('game').firstElementChild); Games.solve = () => $('next').click();
    $('again').onclick = () => play(who.id ? teacher(who.id) : passer(who.w)); $('next').onclick = () => all ? feast() : close();
  }
  const FLOWER = `<svg viewBox="0 0 64 64" aria-hidden="true">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="32" cy="15" rx="8" ry="14" fill="#fff" stroke="#e8d5b5" transform="rotate(${a} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="6" fill="#f3bd45"/></svg>`;
  const seen = {}, teacher = id => { const m = mission(id); seen[id] = (seen[id] || 0) + 1; return { id, g: teachers[id].g, voice: id, name: m.who, hi: m.hi[seen[id] % m.hi.length], games: m.games, set: m.track }; };
  let last = 0; const passer = w => { const list = STREET.filter(g => g.t !== 'listen' || Sound.audible), g = list[last++ % list.length]; return { w, g: w.g, voice: w.base, name: w.name, hi: w.base === 'k' ? pick(CHAT.kid) : pick(CHAT.play), games: [g], set: 'town' }; };
  const face = g => { P.ry = Math.atan2(g.position.x - P.x, g.position.z - P.z); };
  function talk(id) { face(teachers[id].g); return play(teacher(id)); }
  function stop(w) { face(w.g); return play(passer(w)); }
  function go(id) { const q = teachers[id]; P.x = q.x; P.z = q.z; C.yaw = q.ry; C.pitch = .2; talk(id); }
  function feast() { run++; save.feast = true; skip = hourTo(20.8); store(); held = null; open(`<div class="top"><h2>ليلةُ الفوانيس</h2>${X}</div><p>اكتملت كلُّ الألعابِ، فأضاءَ الجيرانُ الفوانيسَ في الحارة.</p><button class="go" id="next">نمشي تحتَ الأضواء</button>`); $('next').onclick = close; }

  function journal() {
    const row = m => `<div class="m"><div><b>${esc(m.who)}</b> <span class="mini">${[1, 2, 3].map(k => STAR(k <= (save.stars[m.id] || 0))).join('')}</span><p>${esc(m.role)}: ${esc(m.topic)}</p></div><button class="go" data-go="${m.id}">نلعب</button></div>`;
    open(`<div class="top"><div><h2>دفترُ ${esc(mine().name)}</h2><p>النجوم ${num(Object.values(save.stars).reduce((a, b) => a + b, 0))} من ${num(MISSIONS.length * 3)}، والياسمين ${num(save.jas)}</p></div>${X}</div><canvas id="map" width="1200" height="1130" role="img" aria-label="خريطةُ الحارة"></canvas><div><h3>في الحارة</h3>${MISSIONS.filter(m => m.track === 'town').map(row).join('')}</div><div><h3>في المسجد</h3>${MISSIONS.filter(m => m.track === 'mosque').map(row).join('')}</div><div class="row"><button class="soft" id="snd"></button><button class="soft" id="mus"></button><button class="soft" id="gfx"></button><button class="soft" id="look">تبديلُ اللاعب</button></div>`);
    const names = () => { $('snd').textContent = 'الصوت: ' + (save.sound ? 'يعمل' : 'متوقّف'); $('mus').textContent = 'الموسيقى: ' + (save.music ? 'تعمل' : 'متوقّفة'); $('gfx').textContent = 'الرسوم: ' + (save.gfx === 'high' ? 'عالية' : 'سريعة'); }, flip = () => { store(); names(); Sound.set(save.sound, save.music); }; names();
    drawMap(); body.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go)); $('snd').onclick = () => { save.sound = !save.sound; flip(); }; $('mus').onclick = () => { save.music = !save.music; flip(); };
    $('gfx').onclick = () => { save.gfx = save.gfx === 'high' ? 'fast' : 'high'; lite = save.gfx === 'fast'; ratio = Math.min(devicePixelRatio || 1, lite ? 1.25 : 1.8); fx.quality(!lite); fit(); flip(); }; $('look').onclick = () => { close(); toTitle(); };
  }
  function progress() {
    const r = rank(), next = RANKS[r + 1]; open(`<div class="top"><div><h2>${RANKS[r][1]}</h2><p>${next ? `بقيَ ${HA(next[0] - save.has)} إلى منزلةِ «${next[1]}»` : 'هذه أعلى منزلةٍ في الحارة'}</p></div>${X}</div><div class="fund tall"><i style="width:${next ? (save.has - RANKS[r][0]) / (next[0] - RANKS[r][0]) * 100 : 100}%"></i></div><ol class="ranks">${RANKS.map(([n, s], i) => `<li class="${i < r ? 'past' : i === r ? 'now' : ''}"><span>${s}</span><small>${num(n)}</small></li>`).join('')}</ol><div><h3>صلواتُ اليوم</h3><div class="five">${PRAYERS.map(p => `<span class="${prayed().includes(p[1]) ? 'on' : ''}">${p[1]}</span>`).join('')}</div></div><div><h3>أعمالٌ مفتوحة</h3>${save.tasks.map(q => { const T = TASKS[q.k], ok = q.n >= T.n; return `<div class="task${ok ? ' done' : ''}"><div><b>${T.text}</b><div class="fund"><i style="width:${q.n / T.n * 100}%"></i></div></div><span>${ok ? 'تمّ' : num(q.n) + '/' + num(T.n)}</span><em>${COIN}${num(T.c)}</em></div>`; }).join('')}</div><button class="go" id="toGive">إلى الصدقة</button><small>النقاطُ هنا للتشجيع، والأجرُ الحقيقيُّ عندَ اللهِ وحدَه.</small>`); $('toGive').onclick = charity;
  }
  function drawMap() {
    const c = $('map'), g = c.getContext('2d'), k = 8.1, X = x => (x + 85) * k, Z = z => (z + 49) * k; g.fillStyle = '#b9cc86'; g.fillRect(0, Z(36), 1200, 900); g.fillStyle = '#4fb3bd'; g.fillRect(0, Z(57.4), 1200, 9 * k); g.fillStyle = '#fff3da'; for (const r of World.walk) g.fillRect(X(r[0]) - 4, Z(r[1]) - 4, (r[2] - r[0]) * k + 8, (r[3] - r[1]) * k + 8);
    for (const p of PROJECTS) if (built(p) && p.id !== 'kites' && p.id !== 'lights') { const e = world.shot(p.id).look; g.fillStyle = '#c2577a'; g.fillRect(X(e[0]) - 9, Z(e[2]) - 9, 18, 18); }
    g.fillStyle = '#4fb3bd'; for (const [x, z, r] of [[0, 0, 3], [0, -23, 2.4], [-28, -12.6, 1.7], [-70.5, 0, 2.2]]) { g.beginPath(); g.arc(X(x), Z(z), r * k, 0, 7); g.fill(); }
    g.font = '500 38px "Readex Pro",sans-serif'; g.textAlign = 'center'; g.fillStyle = '#5e1026'; for (const [s, x, z] of [['المسجد', 22, -38], ['السوق', 30, -6.5], ['المقهى', 51, -11.5], ['البيت', -28, -23], ['البئر', -49, -10], ['الباب', 10, 29], ['الساحة', 0, 8.8], ['القوافل', 14, 49], ['النهر', -20, 63.4], ['البستان', -14, 84], ['الخان', -70.5, -7]]) g.fillText(s, X(x), Z(z));
    for (const m of MISSIONS) { const t = teachers[m.id]; g.beginPath(); g.arc(X(t.x), Z(t.z), 13, 0, 7); g.fillStyle = save.stars[m.id] ? '#1c7a4c' : '#e09a1c'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); }
    g.save(); g.translate(X(P.x), Z(P.z)); g.rotate(-P.ry); g.beginPath(); g.moveTo(0, 26); g.lineTo(-17, -16); g.lineTo(0, -7); g.lineTo(17, -16); g.closePath(); g.fillStyle = '#8f1d38'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); g.restore();
  }

  // ---------- input ----------
  const stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, keys = {}; let drag = null; const st = $('stick'), nub = st.firstElementChild, view = $('view');
  const home = () => { st.style.left = st.style.top = st.style.bottom = ''; nub.style.transform = ''; };
  view.addEventListener('pointerdown', e => { if (mode !== 'play' || busy) return; try { view.setPointerCapture(e.pointerId); } catch (x) { } if (e.pointerType !== 'mouse' && e.clientX < innerWidth * .5 && stick.id === null) { stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; st.style.bottom = 'auto'; st.style.left = e.clientX - 58 + 'px'; st.style.top = e.clientY - 58 + 'px'; } else drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  view.addEventListener('pointermove', e => { if (e.pointerId === stick.id) { let x = (e.clientX - stick.ox) / 48, y = (e.clientY - stick.oy) / 48; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } stick.x = x; stick.y = y; nub.style.transform = `translate(${x * 40}px,${y * 40}px)`; } else if (drag && e.pointerId === drag.id) { C.yaw -= (e.clientX - drag.x) * .0062; C.pitch = Math.min(.95, Math.max(-.62, C.pitch + (e.clientY - drag.y) * .0042)); drag.x = e.clientX; drag.y = e.clientY; C.free = 1.6; } });
  const up = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; home(); } if (drag && e.pointerId === drag.id) drag = null; }; view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  view.addEventListener('wheel', e => { C.dist = Math.min(9, Math.max(3.5, C.dist + e.deltaY * .004)); }, { passive: true });
  addEventListener('keydown', e => { if (praying) { if (e.key === 'Escape') Prayer.skip(); return; } if (busy) { if (e.key === 'Escape' && !sheet.hidden) close(); return; } if (mode !== 'play' || tut) return; keys[e.code] = 1; if ((e.code === 'KeyE' || e.code === 'Enter') && !$('act').hidden && document.activeElement.tagName !== 'BUTTON') $('act').click(); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); }); addEventListener('keyup', e => delete keys[e.code]); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });

  addEventListener('pointerdown', () => Sound.start(), true); addEventListener('pointerup', () => Sound.start(), true); addEventListener('keydown', () => Sound.start(), true);

  // ---------- play ----------
  let near = null, where = null, whereT = 0, hiT = 3, callT = 6;
  const PLACES = [[-60, -9, -13.5, 9, 'زقاقُ الياسمين'], [-38, -22, -19, -4.5, 'البيتُ الشاميّ'], [14, -9, 46, 9, 'السوق'], [46, -9, 62, 9, 'ساحةُ الراوي'], [-13, -47, 13, -31.5, 'المصلّى'], [-13, -31.5, 13, -15, 'صحنُ المسجد'], [-14, -12, 14, 12, 'ساحةُ الحارة'], [-4, 13, 4, 35, 'بابُ الحارة'], [-28, 38, 28, 56, 'ساحةُ القوافل'], [-4, 57, 4, 67, 'جسرُ النهر'], [-28, 67.6, 28, 90, 'البستان'], [-84, -14, -58.5, 14, 'خانُ المسافرين']];
  const v = new T.Vector3(), talkAt = new T.Vector3(), talkLook = new T.Vector3(), look = new T.Vector3(), M4 = new T.Matrix4(), turn = (a, b, k) => { let d = (b - a) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return a + d * k; };
  let stepT = 0, faceY = innerHeight * .2;
  const heard = g => { const dx = g.position.x - P.x, dz = g.position.z - P.z, d = Math.hypot(dx, dz) || 1; return { vol: Math.min(.8, 2.2 / (d + 1.2)), pan: Math.max(-.8, Math.min(.8, (dx * Math.cos(C.yaw) - dz * Math.sin(C.yaw)) / d * .8)) }; };
  const shout = (voice, text, g, w) => { if (!Sound.has(voice, text) || Sound.talker) return; bub.textContent = text; bubG = g; bubT = 2.4; if (w) w.saying = true; Sound.say(voice, text, heard(g)).then(() => { if (w) w.saying = false; }); };

  // real shadows for people close by, sun rays, and a soft background while someone speaks
  function picture() {
    const L = world.look, f = fx.film; f.sun.copy(world.sunDir); f.color.copy(L.sun); f.rays = L.n < .5 && world.sunDir.y > -.05 ? .34 + L.dk * .5 : 0; f.dof = praying || shot ? 0 : talkK > .4 ? (talkK - .4) / .6 : 0; f.focus = 2.4;
    const real = !lite && world.sun.intensity > .25; if (real) People.light(world, cam, renderer); People.shadows(hero, real); for (const id in teachers) { const g = teachers[id].g; if (g.visible) People.shadows(g, real && Math.hypot(g.position.x - cam.position.x, g.position.z - cam.position.z) < 17); } for (const w of Crowd.all) if (w.g.visible) People.shadows(w.g, real && Math.hypot(w.g.position.x - cam.position.x, w.g.position.z - cam.position.z) < 15);
  }

  function tick(dt, t) {
    // movement
    let mx = stick.x + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), my = stick.y + (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0); const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
    tutTick(); const go = mode === 'play' && !busy && !tut && l > .12, want = go ? Math.min(1, l) * 4.7 : 0; P.sp += (want - P.sp) * Math.min(1, dt * 11);
    if (go) { const sy = Math.sin(C.yaw), cy = Math.cos(C.yaw), dx = sy * my + cy * mx, dz = cy * my - sy * mx; P.ry = turn(P.ry, Math.atan2(dx, dz), Math.min(1, dt * 12)); const n = Math.hypot(dx, dz) || 1, s = P.sp * dt, [nx, nz] = World.slide(P.x + dx / n * s, P.z + dz / n * s); if (World.free(nx, nz)) { P.x = nx; P.z = nz; } else if (World.free(nx, P.z)) P.x = nx; else if (World.free(P.x, nz)) P.z = nz; else P.sp *= .5; if (C.free <= 0) C.yaw -= mx * dt * 1.25; stepT -= dt * P.sp; if (stepT < 0) { stepT = 1.5; Sound.step(); } }
    C.free -= dt; const indoors = P.z < -32.4 && Math.abs(P.x) < 13;
    hero.position.set(P.x, 0, P.z); hero.rotation.y = P.ry; hero.userData.anim(dt, P.sp, t); hero.userData.shoes(!indoors);

    // people and animals
    for (const id in teachers) { const q = teachers[id], d = Math.hypot(q.g.position.x - P.x, q.g.position.z - P.z); q.g.visible = d < 46; if (!q.g.visible) continue; q.g.rotation.y = turn(q.g.rotation.y, d < 5 ? Math.atan2(P.x - q.g.position.x, P.z - q.g.position.z) : q.ry, dt * 4); q.g.userData.anim(dt, 0, t, Sound.talker === id); const k = marks[id]; k.visible = !busy; k.rotation.y = t * 2; k.position.y = 2.4 + World.SPOTS[id][5] + Math.sin(t * 2.4) * .09; }
    Crowd.update(dt, t, P, (held && held.w) || (!busy && P.sp < 1.2 && near && near.w) || null);
    cats.forEach((c, i) => { c.userData.tail.rotation.z = Math.sin(t * 2 + i) * .5; const d = Math.hypot(P.x - c.position.x, P.z - c.position.z); if (d < 3 && !c.still) c.rotation.y = turn(c.rotation.y, Math.atan2(P.x - c.position.x, P.z - c.position.z), dt * 3); });
    for (const b of birds) { if (b.fly <= 0 && Math.hypot(P.x - b.x, P.z - b.z) < 2.6 && mode === 'play') { b.fly = 1; b.a = Math.random() * 6.28; } if (b.fly > 0) { b.fly -= dt * .16; const u = 1 - b.fly, h = Math.sin(Math.min(1, u) * PI) * 6.5, r = Math.sin(u * PI) * 6; b.g.position.set(b.x + Math.cos(b.a + u * 5) * r, Math.max(0, h), b.z + Math.sin(b.a + u * 5) * r); b.g.rotation.y = -b.a - u * 5; b.g.userData.wings.forEach((w, i) => w.rotation.z = (i ? 1 : -1) * Math.sin(t * 28) * .9); } else { b.g.position.y = 0; b.g.rotation.x = Math.max(0, Math.sin(t * 3 + b.a * 5)) * .3; b.g.userData.wings.forEach(w => w.rotation.z = 0); } }
    // music is soft and stops at the mosque; the murmur follows the busy places
    Sound.hall(praying ? .55 : indoors ? .3 : 0); const holy = P.z < -14 && Math.abs(P.x) < 14, busyAt = holy ? .02 : P.z > 58 ? .04 : P.z > 36 ? .24 : P.x < -58 ? .16 : P.x > 13 ? .3 : P.x < -14 ? .09 : P.z > 13 ? .13 : .2; Sound.mix(mode === 'title' ? .15 : holy ? 0 : .11, mode === 'title' ? .08 : busyAt * (1 - world.night * .4)); toasting(dt); coinsTick(dt, t); Life.tick(dt, t, P, world.night); Prayer.zone(dt, t, mode === 'play' && call ? call.left / CALL : null, !!call && inZone());
    if (bubG) { bubT -= dt; v.setFromMatrixPosition(bubG.matrixWorld); v.y += 2.12 * bubG.scale.y; v.project(cam); const on = v.z < 1 && Math.abs(v.x) < 1.1 && bubT > 0; bub.hidden = !on; if (on) { const w = bub.offsetWidth / 2 + 8; bub.style.transform = `translate(${Math.min(innerWidth - w, Math.max(w, (v.x + 1) / 2 * innerWidth))}px,${Math.max(bub.offsetHeight + 12 + (busy ? 0 : 74), (1 - v.y) / 2 * innerHeight)}px) translate(-50%,-100%)`; } if (bubT <= 0) hush(); }

    if (mode === 'play') {
      // petals lead to the next teacher
      const q = !busy && (call ? { x: Prayer.ZONE[0], z: Prayer.ZONE[1] } : guide && teachers[guide]); pathAt -= dt; if (pathAt <= 0) { pathAt = .4; path = q ? World.route([P.x, P.z], [q.x, q.z]) : []; } if (!q) path = [];
      let n = 0; if (path.length > 1) { let off = 1.1 + (t * 1.1) % .8; for (let i = 0; i < path.length - 1 && n < 22; i++) { const [a, b] = [path[i], path[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); while (off < d && n < 22) { M4.makeRotationY(off * 3).setPosition(a[0] + (b[0] - a[0]) * off / d, .06, a[1] + (b[1] - a[1]) * off / d); trail.setMatrixAt(n++, M4); off += .8; } off -= d; } } trail.count = n; trail.instanceMatrix.needsUpdate = true;

      // who is near
      let best = null, bd = 2.3; for (const id in teachers) { const q = teachers[id], d = Math.min(Math.hypot(q.x - P.x, q.z - P.z), Math.hypot(q.g.position.x - P.x, q.g.position.z - P.z)); if (d < bd) { bd = d; best = { id }; } } if (!best) for (const w of Crowd.all) if (w.d < Math.min(bd, 1.9)) { bd = w.d; best = { w }; }
      if (!best) { const c = cats.find(c => t - c.fed > 45 && Math.hypot(c.position.x - P.x, c.position.z - P.z) < 1.7); if (c) best = { cat: c }; else if (Math.hypot(P.x - 4.3, P.z + 10.3) < 1.9) best = { box: 1 }; } if (call && inZone()) best = { pray: 1 };
      const label = !best ? '' : best.pray ? 'نُصلّي معَ الجماعة' : best.cat ? best.cat.feed || 'نُطعمُ القطّة' : best.box ? 'نتصدّق' : 'نتحدّثُ مع ' + (best.id ? mission(best.id).who.replace(/^أبو /, 'أبي ') : best.w.base === 'k' ? 'الطفل' : best.w.base === 'f' ? 'الجارة' : 'الجار'); near = best; const a = $('act'); a.style.visibility = shot ? 'hidden' : ''; if (a.textContent !== label) { a.textContent = label; a.hidden = !best; a.classList.toggle('pray', !!(best && best.pray)); if (best && (best.id || best.w)) Sound.load(best.id || best.w.base); }
      // greetings from people passing by, and calls from the shops
      hiT -= dt; callT -= dt; if (!busy && !tut && !Sound.talker && (quiet += dt) > 70 && !shot) direct(); if (!busy && !tut && hiT < 0 && !Sound.talker) { const w = Crowd.all.find(w => w.d < 4 && w.hi < t && !w.stand); if (w) { w.hi = t + 45; hiT = 7 + Math.random() * 6; shout(w.voice, pick(w.kind === 'k' ? CHAT.kid : CHAT.greet), w.g, w); } }
      if (!busy && !tut && callT < 0 && !Sound.talker) { const near = Object.keys(CHAT.call).filter(id => Math.hypot(teachers[id].x - P.x, teachers[id].z - P.z) < 13); callT = near.length ? 13 + Math.random() * 9 : 2; if (near.length) { const id = pick(near); shout(id, CHAT.call[id], teachers[id].g); } }
      const w = PLACES.find(r => P.x > r[0] && P.x < r[2] && P.z > r[1] && P.z < r[3]); if (w && w !== where) { where = w; $('place').firstElementChild.textContent = w[4]; $('place').classList.add('on'); whereT = 2.6; } if (whereT > 0 && (whereT -= dt) <= 0) $('place').classList.remove('on');

      // camera stays inside open space unless it is above the roofs
      const pc = Math.max(-.06, C.pitch), up = C.pitch < pc ? Math.tan(pc - C.pitch) : 0, cp = Math.cos(pc), dx = Math.sin(C.yaw) * cp, dz = Math.cos(C.yaw) * cp, dy = Math.sin(pc); let d = 1.3; while (d < C.dist) { const x = P.x + dx * d, z = P.z + dz * d, y = 1.45 + dy * d; if (!World.camFree(x, y, z)) break; d += .15; } d = Math.max(1.3, d - .2); C.cur += (d - C.cur) * Math.min(1, dt * (d < C.cur ? 14 : 3));
      const lift = Math.max(0, 1 - C.cur / 4) * .7; v.set(P.x + dx * C.cur, 1.45 + dy * C.cur + lift, P.z + dz * C.cur); cam.position.copy(v); look.set(P.x, 1.55 + up * C.cur, P.z); if (!held) cam.lookAt(look);
      // while talking, the camera moves in front of the speaker and the picture shifts to leave room for the game
      talkK += ((held ? 1 : 0) - talkK) * Math.min(1, dt * 6); if (talkK < .004) talkK = 0; const W = innerWidth, H = innerHeight, wide = W >= 700; if (held && !wide) { const y = $('box').getBoundingClientRect().top; faceY += (y * .5 - faceY) * Math.min(1, dt * 12); }
      if (held) { const g = held.g, s = g.scale.y, p = g.position, a = Math.atan2(P.x - p.x, P.z - p.z) + (held.id === 'spice' ? .6 : 0); const near = 1.75 * (wide ? 1 : Math.min(1.45, Math.max(1, H * .36 / Math.max(80, faceY * 2)))); talkAt.set(p.x + Math.sin(a) * near, p.y + 1.86 * s, p.z + Math.cos(a) * near); talkLook.set(p.x, p.y + 1.6 * s, p.z); }
      if (talkK) { cam.position.lerp(talkAt, talkK); look.lerp(talkLook, talkK); cam.lookAt(look); cam.setViewOffset(W, H, wide ? W * .29 * talkK : 0, wide ? 0 : (H * .5 - faceY) * talkK, W, H); for (const w of Crowd.all) if (held && w !== held.w && Math.hypot(w.g.position.x - talkAt.x, w.g.position.z - talkAt.z) < 1.5) w.g.visible = false; } else if (cam.view) cam.clearViewOffset();
      if (!held) for (const w of Crowd.all) if (Math.hypot(w.g.position.x - cam.position.x, w.g.position.z - cam.position.z) < 1.9) w.g.visible = false; // nobody blocks the view
      if (shot) { shot.t -= dt; shot.k += ((shot.t > .9 && !held ? 1 : 0) - shot.k) * Math.min(1, dt * 3.2); eye.set(...shot.eye); aim.set(...shot.look); eye.x += Math.sin(t * .5) * .5; cam.position.lerp(eye, shot.k); look.lerp(aim, shot.k); cam.lookAt(look); for (const w of Crowd.all) if (w.stand && Math.hypot(w.g.position.x - aim.x, w.g.position.z - aim.z) < 12) w.g.visible = true; if (shot.t < 0 || held) shot = null; }
      hero.visible = C.cur > .9 && talkK < .35 && !praying;
      if (praying) { if (cam.view) cam.clearViewOffset(); teachers.quran.g.visible = false; for (const w of Crowd.all) if (w.g.position.z < -33) w.g.visible = false; Prayer.tick(dt, t, cam); }
    } else { const wide = innerWidth > innerHeight && innerWidth >= 700; if (wide) cam.setViewOffset(innerWidth, innerHeight, innerWidth * .24, 0, innerWidth, innerHeight); else if (cam.view) cam.clearViewOffset(); const a = Math.sin(t * .22) * .16; cam.position.set(Math.sin(a) * 5, 1.75, 17.5 + Math.cos(a) * 3.7); cam.lookAt(0, wide ? 1.05 : .75, 17.5); trail.count = 0; }
    passTime(dt); world.update(t, P); picture(dt);
  }

  // ---------- start, title, loop ----------
  function toTitle() { mode = 'title'; P.x = 0; P.z = 17.5; P.ry = 0; $('title').hidden = false; $('hud').hidden = true; players(); look2(); }
  function look2() { palette(); $('pickF').setAttribute('aria-pressed', save.sex === 'f'); $('pickM').setAttribute('aria-pressed', save.sex === 'm'); $('cols').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === save.col)); newHero(); }
  function players() {
    $('team').innerHTML = team.list.map(p => `<button data-p="${p.id}" aria-pressed="${p.id === team.cur}"><i style="background:${esc(p.save.col)}">${esc([...p.name][0])}</i><span>${esc(p.name)}</span></button>`).join('') + (team.list.length < 6 ? '<button data-p="new"><i class="plus">+</i><span>لاعبٌ جديد</span></button>' : '') + '<button data-p="edit"><i class="plus"><svg class="i" viewBox="0 0 24 24"><path d="M4 20l1-5L16 4l4 4L9 19zM13 7l4 4"/></svg></i><span>تعديل</span></button>';
    const on = $('team').querySelector('[aria-pressed=true]'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  $('team').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; const id = b.dataset.p; if (id === 'new') card(null); else if (id === 'edit') card(mine()); else if (id !== team.cur) { swap(id); players(); look2(); } };
  function card(p) { // a new player, or changing a name
    open(`<div class="top"><h2>${p ? 'تعديلُ اللاعب' : 'لاعبٌ جديد'}</h2>${X}</div><form id="pf"><label for="pn">الاسم</label><input id="pn" maxlength="14" autocomplete="off" enterkeyhint="done" value="${p ? esc(p.name) : ''}"><button class="go">${p ? 'حفظ' : 'إضافة'}</button></form>${p ? '<button class="soft" id="pd">حذفُ هذا اللاعب</button>' : ''}<small>لكلِّ لاعبٍ نجومُهُ ودراهمُهُ وحسناتُه. ويبقى كلُّ شيءٍ في هذا الجهازِ فقط.</small>`); sheet.classList.add('form'); $('title').hidden = true; $('pn').focus();
    $('pf').onsubmit = e => { e.preventDefault(); const n = $('pn').value.trim(); if (p) p.name = n || p.name; else { const k = Math.max(0, ...team.list.map(q => +q.id)) + 1, id = String(k); team.list.push({ id, name: n || nameless(team.list.length + 1), save: { ...FRESH(), sex: save.sex, col: COLS[k % COLS.length] } }); swap(id); } store(); close(); players(); look2(); };
    if (p) $('pd').onclick = () => { open(`<div class="top"><h2>حذفُ ${esc(p.name)}؟</h2>${X}</div><p>تُحذفُ نجومُ هذا اللاعبِ ودراهمُهُ وحسناتُهُ كلُّها، ولا يمكنُ استرجاعُها.</p><div class="row"><button class="soft" id="no">لا، نُبقيه</button><button class="go" id="yes">نعم، نحذفُه</button></div>`); $('title').hidden = true; $('no').onclick = close; $('yes').onclick = () => { let next = team.list.find(q => q !== p); if (!next) team.list.push(next = { id: String(+p.id + 1), name: nameless(1), save: FRESH() }); swap(next.id); team.list = team.list.filter(q => q !== p); store(); close(); players(); look2(); }; };
  }
  const palette = () => $('cols').innerHTML = [...COLS, ...MORE.slice(0, rank())].map((c, i) => `<button data-c="${c}" style="background:${c}" aria-label="لون ${num(i + 1)}"></button>`).join(''); $('cols').onclick = e => { if (e.target.dataset.c) { save.col = e.target.dataset.c; look2(); players(); store(); } }; $('pickF').onclick = () => { save.sex = 'f'; look2(); store(); }; $('pickM').onclick = () => { save.sex = 'm'; look2(); store(); };
  $('start').onclick = () => { Sound.start(); mode = 'play'; $('title').hidden = true; $('hud').hidden = false; P.x = 0; P.z = 25; P.ry = PI; C.yaw = 0; C.pitch = .2; C.cur = 5; save.begun = true; if (!save.tasks) newTasks(); hud(); store(); where = null; showQuest(); quiet = 0; setTimeout(() => { if (busy || mode !== 'play') return; toast(GO.welcome); Sound.say('m', GO.welcome); }, 900); };
  $('act').onclick = () => { if (!near || busy) return; quiet = 0; if (near.pray) pray(); else if (near.cat) { near.cat.fed = performance.now() / 1000; face({ position: near.cat.position }); Sound.coin(); toast(`${near.cat.did || 'في إطعامِ القطّة'}: +${HA(10)}`, 'ok'); earn(0, 10); if (!near.cat.feed) did('cat'); if (!Sound.talker && !near.cat.feed) Sound.say('k', THANKS.cat); } else if (near.box) charity(); else near.id ? talk(near.id) : stop(near.w); };
  $('bBook').onclick = $('quest').onclick = journal; $('bGive').onclick = charity; $('bRank').onclick = progress; $('bTime').onclick = () => { if (skip || call) return; skip = Math.min(...STOPS.map(h => hourTo(h)).filter(d => d > .4)); }; $('cineSkip').onclick = () => Prayer.skip(); // time runs fast until just before the next prayer

  async function boot() {
    const bar = w => { $('bar').firstElementChild.style.width = w + '%'; return new Promise(r => setTimeout(r, 30)); };
    await bar(25); await Promise.race([Promise.all([document.fonts.load('66px Lalezar', 'حارة'), document.fonts.load('700 62px Amiri', 'علم')]).catch(() => { }), new Promise(r => setTimeout(r, 2000))]);
    await bar(50); world = World.build(scene, renderer, fx); await bar(80); populate(); fit(); world.setDay(save.hour, save.day, true); toTitle(); fx.render(scene, cam); await bar(100); $('load').hidden = true;
    Sound.set(save.sound, save.music); if (lite) fx.quality(false); let last = performance.now(), slow = 0, frames = 0, sum = 0;
    renderer.setAnimationLoop(now => { const raw = (now - last) / 1000; last = now; const dt = Math.min(.05, raw); tick(dt, now / 1000); fx.render(scene, cam); if (raw < .2) { sum += raw; if (++frames === 60) { if (sum / 60 > .027) { if (++slow > 1) { slow = 0; if (ratio > 1.3) { ratio = Math.max(1.25, ratio - .3); fit(); } else if (!lite) { lite = true; fx.quality(false); } else if (ratio > 1) { ratio = 1; fit(); } } } else slow = 0; frames = 0; sum = 0; } } });
  }
  if (location.hostname === 'localhost') { Sound.missing = new Set(); window.__game = { P, C, get save() { return save; }, get team() { return team; }, get tut() { return tut; }, teachers, swap, renderer, scene, cam, fx, World, Crowd, Sound, charity, progress, give, earn, did, fly, look, get world() { return world; }, set skip(v) { skip = v; }, get call() { return call; }, set hour(h) { save.hour = h; }, get praying() { return praying; }, pray, get shot() { return shot; }, get near() { return near; }, cats, Games, talk, stop, go, tick, mission, close, get mode() { return mode; }, get held() { return held; } }; }
  boot().catch(e => { console.error(e); $('loadText').textContent = 'لم يعمل المشهدُ في هذا المتصفّح. يمكنُ تجربةُ أحدثِ نسخةٍ من كروم أو سفاري.'; $('bar').hidden = true; });
}
