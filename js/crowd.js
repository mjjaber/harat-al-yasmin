// People who live in the quarter: they walk between places, stop to chat, greet you, and can be stopped for a quick game.
const Crowd = (() => {
  const PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const SKIN = ['#f0bd93', '#e6ab80', '#d99c73', '#c98d66', '#a86f4c'], ROBE = { m: ['#e7ddc8', '#d7c39d', '#8a9aa8', '#6f7f5a', '#efe6d4', '#7c6a8a', '#b9cfd6'], f: ['#a83a52', '#2b7f8c', '#6d9b58', '#4c4660', '#e58b5b', '#345a8f', '#8a4a86', '#c98216'] }, VEIL = ['#f7d9a3', '#ffffff', '#e98fa6', '#7cc4bf', '#c9b2e0', '#e6d3bd', '#dbe9ff'], VEST = ['#5a6d3f', '#8c2f3f', '#2f4d73', '#7a4326', '#28586b', null];
  const look = (kind, i) => kind === 'f' ? { sex: 'f', robe: ROBE.f[i % 8], headCol: VEIL[i % 7], skin: SKIN[i % 5], trim: pick(['#e2b65a', '#fff1c9', '#d8c6f0']) } : kind === 'k' ? (i % 2 ? { sex: 'f', robe: ROBE.f[(i * 3) % 8], headCol: VEIL[(i * 2) % 7], skin: SKIN[i % 4], scale: .68 } : { sex: 'm', robe: ['#4f93b8', '#c2693f', '#5f8f45'][i % 3], head: 'cap', headCol: ['#ffd45c', '#ffffff', '#c2334d'][i % 3], skin: SKIN[i % 4], scale: .66 })
    : { sex: 'm', robe: ROBE.m[i % 7], vest: VEST[i % 6], sash: pick(['#a5283c', '#28586b', '#d39a35']), head: ['tarboush', 'kufiyah', 'cap', 'turban'][i % 4], headCol: ['#a51d35', '#ffffff', '#ffffff', '#fff3dc'][i % 4], beard: i % 5 === 4 ? null : ['#2e1e18', '#5a3a26', '#c9c2ba', '#1f1512'][i % 4], skin: SKIN[i % 5] };
  // places worth walking to
  const STOPS = [[-1.5, 28], [1.6, 21], [-1.4, 15], [-6, 8.8], [6, 8.6], [10.6, 3.5], [5.6, -7.5], [-6, -7], [-11, 1], [17, 1.8], [21.5, -2.3], [26, 2.3], [30.5, -2.2], [36.5, 2.2], [41, -2], [49.5, 4.5], [53, 0.6], [57, -3.5], [56.5, 3], [-17, 1.2], [-24, -1], [-36, 1.1], [-43.6, 4.6], [-46, -5.2], [-28, -7.5], [-32.6, -16], [-2, -17.4], [5.5, -18.5], [-5.6, -28.6], [-6, 45], [6, 46.5], [14, 43.8], [-17, 45.5], [1.2, 53], [-1, 62], [1, 70], [-11, 76], [11, 76], [1.3, 77.6], [-57.5, .4], [-65, -5], [-65, 5.5], [-75, -7], [-74, 7]];
  const NEAR = s => s[1] < 34 && s[0] > -56;
  // [x, z, who, facing point] people standing in small talking groups
  const GROUPS = [[[5.8, 7.2], ['m', 'm', 'm']], [[43.5, 2.2], ['f', 'f']], [[52.6, 4.6], ['m', 'm']], [[-38.6, -1], ['f', 'f', 'k']], [[-6.4, -26.2], ['m', 'm']], [[18.2, -2.2], ['f', 'm']], [[-5.4, 6.2], ['f', 'f', 'k']], [[2, 19], ['m', 'm']], [[6.6, -5.2], ['m', 'f']], [[-18, 45.2], ['m', 'm', 'm']], [[8.6, 48.6], ['f', 'f', 'k']], [[17.4, 44], ['m', 'f']], [[-3.4, 73], ['k', 'k', 'f']], [[-66.5, 7], ['m', 'm']], [[-72, -7.4], ['m', 'm', 'm']]];
  const all = [];
  function add(scene, kind, i, x, z) { const g = People.person({ ...look(kind, i), q: .55 }); g.position.set(x, 0, z); scene.add(g); const w = { g, kind, voice: kind === 'k' ? 'k' : kind + ['', '2', '3'][i % 3], base: kind, name: kind === 'k' ? 'طفلٌ من الحارة' : kind === 'f' ? 'جارةٌ من الحارة' : 'جارٌ من الحارة', path: [], wait: rnd(0, 3), sp: 0, v: kind === 'k' ? rnd(1.9, 2.5) : rnd(1, 1.45), lane: rnd(-.55, .55), stuck: 0, hi: 0 }; all.push(w); return w; }
  function build(scene) {
    const kinds = 'mfmfmkfmfmmfkmfmfmkfmfmmfkmfmfmfkmfmmfkm'.split('');
    kinds.forEach((k, i) => { const s = STOPS[(i * 7 + 3) % STOPS.length], [x, z] = World.slide(s[0] + rnd(-.5, .5), s[1] + rnd(-.5, .5), .3); add(scene, k, i, x, z); });
    GROUPS.forEach(([c, who], n) => who.forEach((k, i) => { const a = i / who.length * PI * 2 + n, r = who.length > 2 ? .75 : .6, w = add(scene, k, n * 3 + i + 1, c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r); w.stand = c; w.ph = rnd(0, 9); w.g.rotation.y = Math.atan2(c[0] - w.g.position.x, c[1] - w.g.position.z); World.rounds.push([w.g.position.x, w.g.position.z, .28]); }));
  }
  // someone who stays at a charity project, looking at a point
  function settle(scene, kind, i, x, z, face) { const w = add(scene, kind, i, x, z); w.stand = face; w.ph = rnd(0, 9); w.g.rotation.y = Math.atan2(face[0] - x, face[1] - z); World.rounds.push([x, z, .28]); return w; }
  function unsettle(scene, w) { const i = all.indexOf(w); if (i < 0) return; all.splice(i, 1); scene.remove(w.g); w.g.traverse(m => { if (m.geometry) m.geometry.dispose(); }); const p = w.g.position, r = World.rounds.findIndex(r => r[0] === p.x && r[1] === p.z && r[2] === .28); if (r >= 0) World.rounds.splice(r, 1); }
  // at prayer time some neighbours set off for the mosque
  function call() { let n = 0; for (const w of all) if (!w.stand && !w.goal && n < 13 && w.g.position.z > -15 && NEAR([w.g.position.x, w.g.position.z])) { w.goal = [rnd(-7, 7), rnd(-29, -17.5)]; n++; } }
  const turn = (a, b, k) => { let d = (b - a) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return a + d * Math.min(1, k); };
  function update(dt, t, P, held) { // held: the person the player is with
    let routed = false;
    for (const w of all) {
      const p = w.g.position, dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz); w.d = d; w.g.visible = d < 34; let sp = 0; const mine = w === held;
      if (mine) w.g.rotation.y = turn(w.g.rotation.y, Math.atan2(dx, dz), dt * 7);
      else if (w.stand) { const f = d < 1.8 ? [P.x, P.z] : w.stand; w.g.rotation.y = turn(w.g.rotation.y, Math.atan2(f[0] - p.x, f[1] - p.z), dt * 4); }
      else if (w.wait > 0) { w.wait -= dt; if (d < 1.7) w.g.rotation.y = turn(w.g.rotation.y, Math.atan2(dx, dz), dt * 5); }
      else if (w.goal && !routed) { routed = true; const to = World.slide(w.goal[0], w.goal[1], .4); w.path = World.route([p.x, p.z], to).slice(1); w.goal = null; w.pray = true; }
      else if (!w.path.length) { if (!routed) { routed = true; const close = STOPS.filter(s => { const r = Math.hypot(s[0] - P.x, s[1] - P.z); return r > 3 && r < 19; }), s = pick(close.length > 2 && Math.random() < .6 ? close : STOPS), to = World.slide(s[0] + rnd(-.6, .6), s[1] + rnd(-.6, .6), .3); w.path = World.route([p.x, p.z], to).slice(1); w.stuck = 0; } }
      else {
        const q = w.path[0]; let ax = q[0] - p.x, az = q[1] - p.z; const l = Math.hypot(ax, az); if (l < (w.path.length > 1 ? .9 : .35)) { w.path.shift(); if (!w.path.length) { w.wait = w.pray ? rnd(14, 30) : w.kind === 'k' ? rnd(.3, 2) : rnd(1, 6); w.pray = false; } }
        else {
          ax /= l; az /= l; const side = l > 2 ? w.lane * .35 : 0; let mx = ax - az * side, mz = az + ax * side;
          for (const o of all) if (o !== w) { const ox = p.x - o.g.position.x, oz = p.z - o.g.position.z, r = ox * ox + oz * oz; if (r < 1 && r > 1e-4) { const k = (1 - Math.sqrt(r)) * 1.3 / Math.sqrt(r); mx += ox * k - oz * k * .5; mz += oz * k + ox * k * .5; } }
          if (d < 1.2 && d > .01) { const k = (1.2 - d) * 1.6 / d; mx += -dx * k + dz * k * .6; mz += -dz * k - dx * k * .6; }
          const m = Math.hypot(mx, mz) || 1; sp = w.v; const [nx, nz] = World.slide(p.x + mx / m * sp * dt, p.z + mz / m * sp * dt, .3), ok = World.free(nx, nz, .28), bx = p.x, bz = p.z; if (ok) { p.x = nx; p.z = nz; } else { const [sx, sz] = World.slide(p.x + ax * sp * dt, p.z + az * sp * dt, .3); if (World.free(sx, sz, .2)) { p.x = sx; p.z = sz; } }
          const went = Math.hypot(p.x - bx, p.z - bz); w.stuck = went < sp * dt * .3 ? w.stuck + dt : Math.max(0, w.stuck - dt); if (w.stuck > 1.2) { w.path = []; w.stuck = 0; w.wait = .2; } w.g.rotation.y = turn(w.g.rotation.y, Math.atan2(mx, mz), dt * 7);
        }
      }
      if (w.g.visible) w.g.userData.anim(dt, sp, t, Sound.talker === w.voice && (mine || w.saying) || (!!w.stand && !mine && Math.sin(t * .6 + w.ph) > .35));
    }
  }
  return { build, update, all, settle, unsettle, call };
})();
