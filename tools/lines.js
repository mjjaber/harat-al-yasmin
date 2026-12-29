// Lists every spoken line per voice, as JSON.
const MAN = process.env.MAN || 'SA-Hamed', WOMAN = process.env.WOMAN || 'SA-Zariyah';
const L = require('../js/lessons.js'), V = {
  // natural voices: no pitch change, and only a slightly calmer pace for the elders
  ...Object.fromEntries('baker spice copper weaver books story home garden khan quran tajwid hadith fiqh sira m f k m2 m3 f2 f3'.split(' ').map(v => [v, [/^(spice|weaver|home|tajwid|sira|f|k)\d?$/.test(v) ? WOMAN : MAN, /^(copper|story|quran|hadith)$/.test(v) ? -5 : v === 'k' ? 4 : 0, 0]]))
}, out = {};
for (const v in V) {
  const m = L.MISSIONS.find(x => x.id === v); let t;
  if (m) { const k = m.track; t = [...m.hi, ...m.games.flatMap(L.voiced), ...L.PRAISE[k], ...L.RETRY[k], L.BYE[k], ...(L.CHAT.call[v] ? [L.CHAT.call[v]] : []), ...(v === 'quran' ? ['اللهُ أكبر', 'سمعَ اللهُ لِمَنْ حمدَهُ', 'السلامُ عليكم ورحمةُ اللهِ', L.AFTER] : [])]; }
  else { t = v === 'k' ? [...L.CHAT.kid] : [...L.CHAT.greet]; if (v.length === 1) t.push(...L.PROJECTS.filter(p => p.v === v).map(p => p.say), ...(v === 'm' ? [...L.PRAYERS.map(p => p[2]), L.THANKS.any, L.THANKS.rank, ...Object.values(L.GO), ...Object.values(L.TUT)] : v === 'k' ? [L.THANKS.cat] : []), ...L.CHAT.play, ...L.STREET.flatMap(L.voiced), ...L.PRAISE.town, ...L.RETRY.town, L.BYE.town); }
  out[v] = { voice: V[v], lines: [...new Set(t)].map(x => [x, L.speakable(x)]) };
}
process.stdout.write(JSON.stringify(out));
