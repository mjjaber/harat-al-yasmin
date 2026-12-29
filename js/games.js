// The mini-games. Each one draws into a box and resolves with the number of slips.
const Games = (() => {
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const kick = (e, cls, ms = 450) => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); setTimeout(() => e.classList.remove(cls), ms); };
  const fly = async (e, to) => { const a = e.getBoundingClientRect(), b = to.getBoundingClientRect(); if (e.animate) await Promise.race([e.animate([{ transform: 'none' }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.9)` }], { duration: 240, easing: 'ease-in' }).finished, wait(350)]); };
  const burst = at => { const r = at.getBoundingClientRect(); for (let i = 0; i < 9; i++) { const p = el('i', 'petal'), a = i / 9 * 6.28; p.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;--x:${Math.cos(a) * 70}px;--y:${Math.sin(a) * 60 - 20}px;--r:${i * 50}deg`; document.body.append(p); setTimeout(() => p.remove(), 750); } };
  const button = (text, cls = 'go') => { const b = el('button', cls, text); b.type = 'button'; return b; };
  const why = (box, text) => new Promise(r => { const w = el('div', 'why'), b = button('التالي'); w.append(el('p', '', text), b); box.append(w); w.scrollIntoView({ block: 'nearest' }); b.onclick = r; api.solve = () => b.click(); });
  const good = (c, at) => { Sound.good(); burst(at); };

  const games = {
    async fill(box, g, c) {
      let slips = 0;
      for (const [i, q] of g.items.entries()) {
        c.step(i, g.items.length); box.replaceChildren(el('h3', '', g.title || (g.story ? 'نُكملُ القصّة' : 'نُكملُ المعلومة')));
        const line = el('p', 'line ar'), [a, b] = q[0].split('…'), gap = el('span', 'gap', '\u00a0'), tiles = el('div', 'tiles'); line.append(a, gap, b); box.append(line, tiles); c.ask(ask(q));
        await new Promise(done => { for (const o of choices(q)) { const t = button(o, 'tile ar'); tiles.append(t); t.onclick = async () => { if (t.disabled || gap.dataset.ok) return; if (o !== q[1][0]) { slips++; t.disabled = true; kick(t, 'shake'); c.wrong(); return; } gap.dataset.ok = 1; Sound.tap(); await fly(t, gap); gap.textContent = o; tiles.remove(); good(c, gap); c.say(tell(q)); done(); }; } api.solve = () => [...tiles.children].find(t => t.textContent === q[1][0]).click(); });
        await why(box, q[2]);
      } return slips;
    },
    async order(box, g, c) {
      let slips = 0;
      for (const [i, q] of g.items.entries()) {
        c.step(i, g.items.length); const long = q[1].some(w => w.length > 12); box.replaceChildren(el('h3', '', 'نرتّبُ القِطع'), el('p', 'cue ar', q[0])); c.ask(HOW.order(q));
        const row = el('div', 'thread' + (long ? ' down' : '')), tiles = el('div', 'tiles'); for (const _ of q[1]) row.append(el('span', 'hole ar', '\u00a0')); box.append(row, tiles); let k = 0; let mix = shuffle(q[1]); if (mix.join() === q[1].join()) mix.reverse();
        await new Promise(done => { for (const w of mix) { const t = button(w, 'tile ar'); tiles.append(t); t.onclick = async () => { if (t.disabled) return; if (w !== q[1][k]) { slips++; kick(t, 'shake'); c.wrong(); return; } t.disabled = true; const h = row.children[k++]; Sound.tap(); await fly(t, h); h.textContent = w; h.classList.add('on'); t.style.visibility = 'hidden'; if (row.querySelectorAll('.on').length === q[1].length) { tiles.remove(); good(c, row); c.say(HOW.done(q)); done(); } }; } api.solve = () => { const t = [...tiles.children].find(t => t.textContent === q[1][k] && !t.disabled); if (t) t.click(); }; });
        await why(box, q[2]);
      } return slips;
    },
    async listen(box, g, c) {
      let slips = 0;
      for (const [i, q] of g.items.entries()) {
        c.step(i, g.items.length); box.replaceChildren(el('h3', '', 'ماذا سمعتم؟')); const ear = button('', 'ear'), tiles = el('div', 'tiles col'); ear.setAttribute('aria-label', 'سماعُ الجملةِ مرّةً أخرى'); ear.innerHTML = '<svg class="i" viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/></svg>'; ear.onclick = () => { kick(ear, 'pulse', 700); c.ask(q[0]); }; box.append(ear, tiles); i ? setTimeout(() => ear.isConnected && ear.click(), 250) : c.ask(HOW.listen).then(ok => ok && ear.isConnected && ear.click());
        await new Promise(done => { for (const o of shuffle(q)) { const t = button(o, 'tile ar'); tiles.append(t); t.onclick = () => { if (t.disabled || tiles.dataset.ok) return; if (o !== q[0]) { slips++; t.disabled = true; kick(t, 'shake'); c.wrong(true); return; } tiles.dataset.ok = 1; t.classList.add('yes'); good(c, t); done(); }; } api.solve = () => [...tiles.children].find(t => t.textContent === q[0]).click(); });
        await wait(1000); if (!box.isConnected) return new Promise(() => { });
      } return slips;
    },
    async memory(box, g, c) {
      c.step(0, g.items.length); box.replaceChildren(el('h3', '', g.title || 'كلُّ بطاقةٍ ورفيقتُها')); const cards = shuffle(g.items.flatMap((p, k) => [[p[0], k, 0], [p[1], k, 1]])), grid = el('div', 'cards n' + cards.length); box.append(grid); c.ask(HOW.memory(g)); let open = null, lock = true, left = g.items.length, miss = 0;
      return new Promise(done => {
        for (const [text, k, side] of cards) {
          const b = button('', 'card s' + side), f = el('span', 'face ar' + (text.length > 11 ? ' small' : ''), text); b.append(el('span', 'back'), f); b.k = k; b.setAttribute('aria-label', 'بطاقة'); grid.append(b);
          b.onclick = async () => {
            if (lock || b.classList.contains('up')) return; b.classList.add('up'); b.setAttribute('aria-label', text); Sound.tap(); c.say(text); if (!open) { open = b; return; } const a = open; open = null;
            if (a.k === k) { lock = true; await wait(300); lock = false; a.classList.add('won'); b.classList.add('won'); good(c, b); c.step(g.items.length - --left, g.items.length); if (!left) { await wait(900); done(Math.max(0, Math.round((miss - g.items.length) / 2))); } }
            else { miss++; lock = true; await wait(1100); for (const x of [a, b]) { x.classList.remove('up'); x.setAttribute('aria-label', 'بطاقة'); } lock = false; }
          };
        }
        const all = [...grid.children]; all.forEach(b => b.classList.add('up')); setTimeout(() => { all.forEach(b => b.classList.remove('up')); lock = false; }, 700 + 260 * all.length); // a first look at the cards
        api.solve = () => { if (lock) return; const a = open || all.find(b => !b.classList.contains('up')); if (!a) return; if (!open) a.click(); else all.find(b => b !== a && b.k === a.k).click(); };
      });
    },
    async sort(box, g, c) {
      let slips = 0; box.replaceChildren(el('h3', '', g.title || 'كلٌّ في سلّتِهِ')); const deck = el('div', 'deck'), bins = el('div', 'bins b' + g.bins.length); box.append(deck, bins); const B = g.bins.map(b => { const e = button('', 'bin'), n = el('i', '', '\u00a0'); e.append(el('span', '', b), n); e.n = 0; bins.append(e); return e; }); let intro = c.ask(HOW.sort(g));
      for (const [i, q] of g.items.entries()) {
        c.step(i, g.items.length); const card = el('div', 'drag ar' + (q[0].length > 26 ? ' long' : q[0].length > 12 ? ' small' : ''), q[0]); deck.replaceChildren(card); if (i) c.ask(q[0]); else intro.then(ok => ok && card.isConnected && c.ask(q[0]));
        await new Promise(done => {
          let from = null, busy = false; const move = (x, y) => card.style.transform = x || y ? `translate(${x}px,${y}px) rotate(${x * .06}deg)` : '';
          const drop = async k => { if (busy) return; if (k !== q[1]) { slips++; kick(B[k], 'shake'); move(0, 0); c.wrong(); return; } busy = true; Sound.tap(); const r = B[k].getBoundingClientRect(), s = card.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(card).transform); card.style.transition = 'transform .25s ease-in,opacity .25s'; card.style.transform = `translate(${m.e + r.left + r.width / 2 - s.left - s.width / 2}px,${m.f + r.top + r.height / 2 - s.top - s.height / 2}px) scale(.35)`; card.style.opacity = .2; await wait(260); B[k].lastChild.textContent = (++B[k].n).toLocaleString('ar-SY-u-nu-arab'); good(c, B[k]); await wait(350); done(); };
          B.forEach((b, k) => b.onclick = () => drop(k)); card.onpointerdown = e => { from = [e.clientX, e.clientY]; card.setPointerCapture(e.pointerId); card.style.transition = 'none'; }; const over = e => B.findIndex(b => { const r = b.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top - 24 && e.clientY < r.bottom; });
          card.onpointermove = e => { if (!from || busy) return; move(e.clientX - from[0], e.clientY - from[1]); const k = over(e); B.forEach((b, j) => b.classList.toggle('over', j === k)); }; card.onpointerup = card.onpointercancel = e => { if (!from) return; from = null; card.style.transition = ''; const k = e.type === 'pointerup' ? over(e) : -1; B.forEach(b => b.classList.remove('over')); k < 0 ? move(0, 0) : drop(k); };
          api.solve = () => B[q[1]].click();
        });
      } return slips;
    },
    async pop(box, g, c) {
      let slips = 0;
      for (const [i, q] of g.items.entries()) {
        c.step(i, g.items.length); const h = el('h3', '', 'نلتقطُ فوانيسَ: '); h.append(el('b', '', q.goal)); const sky = el('div', 'sky'), tray = el('div', 'tray'); for (const _ of q.yes) tray.append(el('span', 'ar', '\u00a0')); box.replaceChildren(h, sky, tray); c.ask(HOW.pop(q)); let left = shuffle(q.yes), lane = 0, n = 0;
        await new Promise(done => {
          const add = () => {
            if (!sky.isConnected) return clearInterval(tm); const live = [...sky.children], fresh = left.filter(w => !live.some(l => l.w === w)), others = shuffle(q.no).filter(w => !live.some(l => l.w === w)); if (live.length > 8) return; const yes = fresh.length && (!others.length || !live.some(l => left.includes(l.w)) || Math.random() < .5), w = yes ? fresh[Math.floor(Math.random() * fresh.length)] : others[0]; if (!w) return;
            const b = button('', 'lan ar'); b.w = w; b.append(el('span', '', w)); lane = (lane + 1 + Math.floor(Math.random() * 2)) % 4; b.style.left = lane * 25 + 1 + '%'; b.style.setProperty('--d', 6 + Math.random() * 2.5 + 's'); b.style.setProperty('--h', ['#c2334d', '#14858a', '#c98216', '#8a4a86'][n++ % 4]); b.onanimationend = e => { if (e.animationName === 'rise') b.remove(); };
            const hit = e => { e.preventDefault(); if (b.dead) return; if (q.yes.includes(w)) { b.dead = 1; const s = tray.children[q.yes.length - left.length]; left = left.filter(x => x !== w); s.textContent = w; s.className = 'ar on'; good(c, b); c.say(w); b.remove(); if (!left.length) { clearInterval(tm); setTimeout(done, 900); } } else { slips++; b.dead = 1; b.classList.add('off'); c.wrong(); } }; b.onpointerdown = hit; b.onclick = hit; sky.append(b);
          }; const tm = setInterval(add, 620); add(); add(); api.solve = () => { const b = [...sky.children].find(b => left.includes(b.w)); if (b) b.click(); };
        });
      } return slips;
    },
    async wheel(box, g, c) {
      let slips = 0;
      for (const q of g.items) {
        const words = q.words.map(w => ({ v: w[0], p: bare(w[0]), clue: w[1] })), n = q.letters.length; box.replaceChildren(el('h3', '', 'نصلُ الحروفَ لنصنعَ الكلمات')); const list = el('div', 'clues'), W = el('div', 'wheel'), out = el('div', 'made ar', '\u00a0'), tip = button('تلميح', 'soft'); box.append(list, out, W, tip); c.step(0, words.length);
        for (const w of words) { const r = el('div', 'clue'), s = el('span', 'cells ar'); for (const _ of w.p) s.append(el('i', '', '\u00a0')); r.append(el('span', '', w.clue), s); list.append(r); w.row = r; w.shown = 0; r.onclick = () => { if (!w.done) c.ask(w.clue); }; }
        const hint = () => { const w = words.find(w => !w.done); if (w && list.isConnected) c.ask(w.clue); }; c.ask(HOW.wheel).then(ok => ok && hint());
        W.innerHTML = '<svg viewBox="0 0 240 240" aria-hidden="true"><polyline points=""/></svg>'; const lineEl = W.querySelector('polyline'), L = shuffle([...q.letters]).map((ch, k) => { const a = -Math.PI / 2 + k / n * Math.PI * 2, b = button(ch, 'let ar'); b.cx = 120 + Math.cos(a) * 86; b.cy = 120 + Math.sin(a) * 86; b.style.left = b.cx / 2.4 + '%'; b.style.top = b.cy / 2.4 + '%'; W.append(b); return b; });
        await new Promise(done => {
          let sel = [], drag = false, ptr = null; const text = () => sel.map(b => b.textContent).join(''), draw = () => { L.forEach(b => b.classList.toggle('on', sel.includes(b))); out.textContent = text() || '\u00a0'; lineEl.setAttribute('points', [...sel.map(b => b.cx + ',' + b.cy), ...(drag && ptr ? [ptr.join()] : [])].join(' ')); }, clear = () => { sel = []; draw(); };
          const check = last => { const t = text(), w = words.find(w => w.p === t); if (w && !w.done) { w.done = true; w.row.classList.add('on'); w.row.lastChild.textContent = w.v; good(c, w.row); c.say(w.v).then(ok => ok && hint()); clear(); drag = false; const k = words.filter(w => w.done).length; c.step(k, words.length); if (k === words.length) setTimeout(done, 1200); } else if (last && t.length > 1) { kick(out, 'shake'); Sound.bad(); clear(); } };
          const near = e => { const r = W.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 240, y = (e.clientY - r.top) / r.height * 240; ptr = [x, y]; return L.find(b => Math.hypot(b.cx - x, b.cy - y) < 27); }, add = b => { if (!b) return; const k = sel.indexOf(b); if (k < 0) { sel.push(b); Sound.tap(); } else if (k === sel.length - 2) sel.pop(); };
          W.onpointerdown = e => { const b = near(e); if (!b) return clear(); e.preventDefault(); W.setPointerCapture(e.pointerId); drag = true; if (sel.length && sel[sel.length - 1] === b) sel.pop(); else add(b); draw(); }; W.onpointermove = e => { if (!drag) return; add(near(e)); draw(); }; W.onpointerup = W.onpointercancel = () => { if (!drag) return; drag = false; ptr = null; W.moved = sel.length; check(W.swept); W.swept = false; draw(); };
          W.addEventListener('pointermove', () => { if (drag && sel.length > 1) W.swept = true; }); L.forEach(b => b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); add(b); draw(); check(false); } });
          tip.onclick = () => { const w = words.find(w => !w.done && w.shown < w.p.length); if (!w) return; slips++; w.row.querySelectorAll('i')[w.shown].textContent = w.p[w.shown]; w.shown++; };
          api.solve = () => { const w = words.find(w => !w.done); if (!w) return; const r = W.getBoundingClientRect(), at = (type, b) => W.dispatchEvent(new PointerEvent(type, { pointerId: 1, bubbles: true, clientX: r.left + b.cx / 240 * r.width, clientY: r.top + b.cy / 240 * r.height })); const used = []; for (const ch of w.p) used.push(L.find(b => b.textContent === ch && !used.includes(b))); const cap = W.setPointerCapture; W.setPointerCapture = () => { }; at('pointerdown', used[0]); used.slice(1).forEach(b => at('pointermove', b)); at('pointermove', used[used.length - 1]); at('pointerup', used[used.length - 1]); W.setPointerCapture = cap; };
        });
      } return slips;
    }
  };
  const api = { solve: null, shuffle, el, burst, play: (box, g, c) => { box.className = 'game g-' + g.t; return games[g.t](box, { ...g, items: g.story ? g.items : shuffle(g.items).slice(0, g.n) }, c); } };
  return api;
})();
