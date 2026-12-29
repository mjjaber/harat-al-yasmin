// Everything you hear: recorded Arabic voices, soft music, the murmur of the street, and small game sounds.
const Sound = (() => {
  let hall, ac = null, master, music, crowd, index = null, now = null, on = true, musicOn = true, opened = false;
  const packs = {}, clips = new Map(), get = u => fetch(u).then(r => { if (!r.ok) throw Error(u); return r.arrayBuffer(); });
  const idx = fetch('voice/index.json').then(r => r.json()).then(j => index = j).catch(() => index = {});
  const loop = (url, gain) => get(url).then(b => ac.decodeAudioData(b)).then(b => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .5; s.loopEnd = b.duration - .5; s.connect(gain); s.start(0, .5); }).catch(() => { });
  function start() { // browsers allow sound only after a tap
    if (ac) { if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => { }); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = on ? 1 : 0; const lim = ac.createDynamicsCompressor(); master.connect(lim).connect(ac.destination);
    { // a soft echo for voices inside the mosque
      const n = Math.floor(ac.sampleRate * 2.6), b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { const u = i / n; low += (Math.random() * 2 - 1 - low) * (.5 - .4 * u); d[i] = u < .008 ? 0 : low * Math.pow(1 - u, 2.6) * Math.exp(-3.2 * u); } }
      const cv = ac.createConvolver(); cv.buffer = b; hall = ac.createGain(); hall.gain.value = 0; hall.connect(cv).connect(master); }
    music = ac.createGain(); crowd = ac.createGain(); music.gain.value = crowd.gain.value = 0; music.connect(master); crowd.connect(master); loop('sound/music.mp3', music); loop('sound/crowd.mp3', crowd); ac.resume().catch(() => { });
  }
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  const has = (v, t) => !!(index && index[v] && index[v][t]);
  const pack = v => packs[v] || (packs[v] = get(`voice/${v}.mp3`).catch(() => { delete packs[v]; throw Error(v); }));
  async function clip(v, t) { // one mp3 per character; the index says where each line sits in it
    const k = v + '|' + t; if (clips.has(k)) return clips.get(k); await idx; if (!has(v, t)) { if (Sound.missing) Sound.missing.add(k); return null; }
    const [a, n] = index[v][t], b = await ac.decodeAudioData((await pack(v)).slice(a, a + n)), d = b.getChannelData(0); let e = d.length - 1; while (e > 0 && Math.abs(d[e]) < .012) e -= 8;
    b.end = Math.min(b.duration, e / b.sampleRate + .12); clips.set(k, b); if (clips.size > 80) clips.delete(clips.keys().next().value); return b;
  }
  const stop = () => { if (now) { const n = now; now = null; try { n.g.gain.setTargetAtTime(0, ac.currentTime, .03); n.s.stop(ac.currentTime + .15); } catch (e) { } n.done(); } };
  // speaks a line; resolves when it ends. far: {vol, pan} for people in the street
  let ticket = 0;
  async function say(v, t, far) {
    if (!ac || !on) return false; const my = far ? 0 : ++ticket; if (far && now) return false; if (!far) stop();
    let b; try { b = await clip(v, t); } catch (e) { } if (!b || (my && my !== ticket) || (far && now)) return false;
    return new Promise(res => {
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = far ? far.vol : 1; let end = g; s.connect(g); if (far && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = far.pan; g.connect(p); end = p; } end.connect(master); if (hall) end.connect(hall);
      let over = false; const me = { s, g, v, far, done: () => { if (over) return; over = true; if (now === me) now = null; res(true); } }; now = me; s.start(0, 0, b.end); s.onended = me.done; setTimeout(me.done, b.end * 1000 + 400);
    });
  }
  const tone = (f, at = 0, len = .4, vol = .07, type = 'triangle', to) => { if (!ac || !on) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(master); o.start(t); o.stop(t + len + .05); };
  const glide = (p, v) => p.gain.setTargetAtTime(v, ac.currentTime, .5);
  return {
    start, say, stop, has, missing: null, load: v => { if (ac) pack(v).catch(() => { }); },
    get talker() { return now && now.v; }, get far() { return !!(now && now.far); }, get audible() { return on && !!ac; }, get state() { return { ctx: ac && ac.state, music: music && music.gain.value, crowd: crowd && crowd.gain.value }; },
    set(s, m) { on = s; musicOn = m; if (ac) glide(master, on ? 1 : 0); if (!on) stop(); },
    mix(m, c) { if (!ac) return; const duck = now && !now.far ? .4 : 1; glide(music, musicOn ? m * duck : 0); glide(crowd, c * duck); },
    hall(v) { if (ac && hall) hall.gain.setTargetAtTime(v, ac.currentTime, .2); },
    good() { tone(587, 0, .35); tone(880, .08, .5); }, bad() { tone(220, 0, .22, .07, 'sine', 165); }, tap() { tone(740, 0, .1, .035); }, win() { [440, 587, 698, 880].forEach((f, i) => tone(f, i * .12, .8)); }, coin(k = 0) { tone(1318 * (1 + k * .06), 0, .12, .04, 'sine'); tone(1976 * (1 + k * .06), .06, .3, .045, 'sine'); }, chime() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .09, 1.3, .05, 'sine')); }, step() { tone(95, 0, .06, .03, 'sine', 55); }
  };
})();
