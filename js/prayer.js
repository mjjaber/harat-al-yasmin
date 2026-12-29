// Prayer time: a circle of light in the mosque that fades as the time runs out, and a short scene of praying in congregation.
// The scene is a summary, not a lesson in counting: one bowing and two prostrations stand for the whole prayer.
const Prayer = (() => {
  const T = THREE, PI = Math.PI, ZONE = [0, -38.6], R = 1.5;
  // a pose bends the robe along a line: [height in the robe, y, z, lean, depth]. h: head lean, a: arms forward, o: arms outward, f: feet back
  const UP = [[0, 0, 0, 0, 1], [.2, .2, 0, 0, 1], [.45, .45, 0, 0, 1], [.72, .72, 0, 0, 1], [.85, .85, 0, 0, 1], [.95, .95, 0, 0, 1], [1.08, 1.08, 0, 0, 1], [1.2, 1.2, 0, 0, 1], [1.35, 1.35, 0, 0, 1]];
  const SIT = [[0, 0, -.12, 0, 1.5], [.2, .08, -.12, 0, 1.45], [.45, .2, -.12, 0, 1.3], [.72, .34, -.12, 0, 1.05], [.85, .46, -.11, 0, 1], [.95, .56, -.1, 0, 1], [1.08, .69, -.09, 0, 1], [1.2, .81, -.08, 0, 1], [1.35, .96, -.08, 0, 1]];
  const POSE = {
    stand: { c: UP, h: .12, a: -.05, o: .17, f: 0 }, takbir: { c: UP, h: 0, a: -2.5, o: .3, f: 0 }, fold: { c: UP, h: .3, a: -.86, o: -.52, f: 0 },
    ruku: { c: [[0, 0, 0, 0, 1], [.2, .2, -.02, 0, 1], [.45, .45, -.05, 0, 1], [.72, .69, -.06, .4, 1], [.85, .79, .02, 1.02, 1], [.95, .83, .11, 1.4, 1], [1.08, .855, .24, 1.5, 1], [1.2, .86, .36, 1.52, 1], [1.35, .865, .51, 1.52, 1]], h: 1.36, a: .5, o: .1, f: 0 },
    sujud: { c: [[0, 0, -.27, 0, 1.5], [.2, .1, -.26, 0, 1.5], [.45, .24, -.23, .1, 1.35], [.72, .4, -.16, .6, 1.1], [.85, .47, -.05, 1.2, 1], [.95, .475, .06, 1.58, 1], [1.08, .44, .19, 1.78, 1], [1.2, .385, .31, 1.88, 1], [1.35, .325, .45, 1.95, 1]], h: 1.86, a: -1.2, o: .3, f: -.42 },
    sit: { c: SIT, h: .16, a: -.62, o: -.1, f: -.3 }
  };
  const TB = 'اللهُ أكبر', SAM = 'سمعَ اللهُ لِمَنْ حمدَهُ', SAL = 'السلامُ عليكم ورحمةُ اللهِ';
  // [second, pose, spoken, head turn]
  const LINE = [[0, 'stand'], [.7, 'takbir', TB], [2.3, 'fold'], [6.2, 'ruku', TB], [8.8, 'stand', SAM], [11, 'sujud', TB], [14, 'sit', TB], [15.8, 'sujud', TB], [18.4, 'sit', TB], [21, 'sit', SAL, -1.05], [23.2, 'sit', SAL, 1.05], [25.2, 'sit']], END = 26.8;
  let scene, disc, beam, dust, dustG, group = null, folk = [], hero = null, on = 0, act = null, seeds;
  const smooth = u => u * u * (3 - 2 * u), mix = (a, b, u) => a + (b - a) * u;

  function build(s) {
    scene = s; const g = new T.Group(); g.position.set(ZONE[0], .05, ZONE[1]); scene.add(g); g.visible = false; group = g;
    disc = new T.Mesh(new T.PlaneGeometry(R * 2.5, R * 2.5).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 }, o: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float t,k,o;
      float band(float r,float c,float w){return smoothstep(w,0.,abs(r-c));}
      void main(){float r=length(u)*1.25,a=atan(u.x,u.y)/6.2832+.5;vec3 gold=mix(vec3(1.,.42,.16),vec3(1.,.8,.32),smoothstep(.1,.45,k)),green=vec3(.25,1.,.66);
        float left=step(a,k),v=band(r,.98,.05)*(left*1.7+.14)+band(r,.87,.012)*.8;float p=fract(t*.45);v+=band(r,p*.86,.05)*(1.-p)*.55;
        vec2 q=u*1.25;float c=cos(t*.25),s=sin(t*.25);q=mat2(c,-s,s,c)*q;vec2 w=abs(q);float sq=max(w.x,w.y),di=(w.x+w.y)*.7071,star=min(max(sq,0.),di);v+=band(max(sq,di)*.5+min(sq,di)*.5,.52,.02)*.7+smoothstep(.62,.0,star)*.16;
        gl_FragColor=vec4(mix(gold,green,smoothstep(.9,.2,r)*.6)*v*o*1.6*smoothstep(1.24,1.,r),1.);}` })); disc.renderOrder = 4; g.add(disc);
    const bm = through => { const m = new T.Mesh(new T.CylinderGeometry(R * .97, R * .97, 60, 40, 1, true).translate(0, 30, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !through, toneMapped: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { o: { value: 0 }, t: { value: 0 }, k: { value: through ? .2 : .5 } }, vertexShader: 'varying float y;varying vec2 u;varying float e;void main(){u=uv;y=position.y;vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);e=abs(dot(n,normalize(-p.xyz)));gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float y;varying vec2 u;varying float e;uniform float o,t,k;void main(){float s=.75+.25*sin(u.x*50.+t*1.3);gl_FragColor=vec4(mix(vec3(1.,.82,.4),vec3(.45,1.,.75),.35)*o*k*s*mix(.25,1.,e)*(exp(-y*.42)*1.1+.34*smoothstep(60.,20.,y)),1.);}' })); m.frustumCulled = false; m.renderOrder = 5; g.add(m); return m; }; beam = [bm(false), bm(true)];
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(.3, 'rgba(255,235,170,.8)'); gr.addColorStop(1, 'rgba(255,210,120,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    seeds = Array.from({ length: 70 }, () => [Math.random(), Math.random(), Math.random(), Math.random()]); dustG = new T.BufferGeometry(); dustG.setAttribute('position', new T.BufferAttribute(new Float32Array(210), 3)); dust = new T.Points(dustG, new T.PointsMaterial({ map: new T.CanvasTexture(c), size: .13, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, opacity: 0 })); dust.frustumCulled = false; scene.add(dust);
  }
  const float = (t, cx, cz, rx, rz, h, o, cam) => { const p = dustG.attributes.position; seeds.forEach(([a, b, c, d], i) => { const f = (t * (.07 + d * .08) + a) % 1; const x = cx + (b - .5) * 2 * rx + Math.sin(t + i) * .1, z = cz + (c - .5) * 2 * rz; p.setXYZ(i, x, cam && Math.hypot(x - cam.x, f * h - cam.y, z - cam.z) < 1.9 ? -5 : f * h, z); }); p.needsUpdate = true; dust.material.opacity = o; dust.visible = o > .01; };

  // people who join the prayer are made one by one while the call lasts, so nothing stutters
  const ROWS = (() => { const r = [{ look: 'imam', x: 0, z: -43.7, d: 0 }]; [-2.7, -1.35, 0, 1.35, 2.7].forEach((x, i) => r.push({ sex: 'm', i, x, z: -41.3, d: .22 + i * .05 })); [-2.7, -1.35, 0, 1.35, 2.7].forEach((x, i) => r.push({ sex: 'f', i, x, z: -38.2, d: .3 + i * .05 })); return r; })();
  const MEN = [['#8a9aa8', 'kufiyah', '#ffffff', '#2e1e18', '#5a6d3f'], ['#efe6d4', 'cap', '#ffffff', '#5a3a26', '#8c2f3f'], ['#d7c39d', 'tarboush', '#a51d35', '#1f1512', '#2f4d73'], ['#b9cfd6', 'turban', '#fff3dc', '#c9c2ba', '#7a4326'], ['#6f7f5a', 'cap', '#fff3dc', null, null]], WOMEN = [['#2b7f8c', '#ffffff'], ['#a83a52', '#f7d9a3'], ['#8a4a86', '#dbe9ff'], ['#4c4660', '#c9b2e0'], ['#6d9b58', '#e6d3bd']];
  function make() { const q = ROWS[folk.length]; if (!q) return false; const g = q.look ? People.person({ ...People.LOOKS.quran, q: .8 }) : q.sex === 'm' ? (([robe, head, headCol, beard, vest]) => People.person({ sex: 'm', robe, head, headCol, beard, vest, skin: ['#e6ab80', '#d99c73', '#f0bd93'][q.i % 3], q: .7 }))(MEN[q.i]) : (([robe, headCol]) => People.person({ sex: 'f', robe, headCol, skin: ['#f0bd93', '#d99c73', '#e6ab80'][q.i % 3], q: .7 }))(WOMEN[q.i]); g.position.set(q.x, .03, q.z); g.rotation.y = PI; g.visible = false; scene.add(g); folk.push({ g, q, key: '' }); return true; }

  function pose(m, t) { // t: seconds in the scene for this person
    let i = 0; while (i < LINE.length - 1 && LINE[i + 1][0] <= t) i++; const now = LINE[i], was = LINE[Math.max(0, i - 1)], len = now[1] === 'sujud' || was[1] === 'sujud' ? 1.15 : .85, u = i ? smooth(Math.min(1, Math.max(0, (t - now[0]) / len))) : 1, key = i + '|' + u.toFixed(3); if (key === m.key) return; m.key = key;
    const A = POSE[was[1]], B = POSE[now[1]], c = A.c.map((a, k) => a.map((v, j) => mix(v, B.c[k][j], u))); m.g.userData.pray({ c, h: mix(A.h, B.h, u), y: mix(was[3] || 0, now[3] || 0, u), a: mix(A.a, B.a, u), o: mix(A.o, B.o, u), f: mix(A.f, B.f, u) });
  }
  const eye = new T.Vector3(), look = new T.Vector3();
  // [until, from eye, to eye, from look, to look]. Points are relative to the player's place, h is that place's z
  const SHOTS = h => [[6, [1.9, 3, -35], [.5, 2, -36.2], [0, 1.7, -44], [0, 1.35, -44]], [10.6, [1.9, 1.35, h - 2.5], [1.3, 1.1, h - 2.7], [0, .95, h], [0, .95, h]], [14, [1.5, .75, h - 2.2], [.7, .5, h - 2.35], [0, .4, h - .3], [0, .42, h - .3]], [20.6, [-1.6, 4.4, h + 3.4], [1, 4, h + 2.6], [0, .3, h - 1.6], [0, .4, h - 1.4]], [99, [-.9, 1.25, h - 2.1], [-.35, 1.2, h - 1.95], [0, .98, h], [0, 1, h]]];

  function begin(o) { // o: {sex, col, caption(text), done}
    while (make()); hero = People.hero(o.sex, o.col); const z = o.sex === 'f' ? -38.2 : -41.3; hero.position.set(0, .03, z); hero.rotation.y = PI; hero.userData.shoes(false); scene.add(hero); act = { ...o, t: 0, z, line: -1, me: { g: hero, key: '' }, shots: SHOTS(z) };
    for (const m of folk) { m.g.visible = !(m.q.x === 0 && m.q.sex === o.sex); m.key = ''; m.g.userData.shoes(false); }
  }
  function finish() { if (!act) return; const a = act; act = null; for (const m of folk) m.g.visible = false; scene.remove(hero); hero.traverse(m => { if (m.geometry) m.geometry.dispose(); }); hero = null; dust.visible = false; a.done(); }
  function tick(dt, t, cam) {
    if (!act) return; act.t += dt; const s = act.t; for (const m of folk) if (m.g.visible) pose(m, s - m.q.d); pose(act.me, s - .4);
    while (act.line < LINE.length - 1 && LINE[act.line + 1][0] <= s) { const l = LINE[++act.line]; if (l[2]) { Sound.say('quran', l[2]); act.caption(l[2]); } }
    let i = 0; while (act.shots[i][0] < s) i++; const S = act.shots[i], t0 = i ? act.shots[i - 1][0] : 0, u = smooth(Math.min(1, (s - t0) / (Math.min(S[0], END) - t0))), w = innerWidth > innerHeight ? 1 : 1.12; eye.set(...S[1].map((v, k) => mix(v, S[2][k], u))); look.set(...S[3].map((v, k) => mix(v, S[4][k], u))); eye.sub(look).multiplyScalar(w).add(look); cam.position.copy(eye); cam.lookAt(look);
    folk[0].g.visible = Math.hypot(folk[0].q.x - eye.x, folk[0].q.z - eye.z) > 1.3; float(t, 0, act.z, 3.4, 2.2, 3.4, Math.min(.85, .25 + s * .028), eye); if (s > END) finish();
  }
  // left: share of the time that remains, or null when there is no call
  let soft = 1; function zone(dt, t, left, inside) {
    soft += ((inside ? .3 : 1) - soft) * Math.min(1, dt * 4);
    on += ((left === null || act ? 0 : 1) - on) * Math.min(1, dt * 3); group.visible = on > .01; if (left !== null && !act && folk.length < ROWS.length) make(); if (!group.visible) { if (!act) dust.visible = false; return; }
    const hurry = left !== null && left < .3 ? .75 + .25 * Math.sin(t * 9) : 1; disc.material.uniforms.t.value = t; disc.material.uniforms.k.value = left || 0; disc.material.uniforms.o.value = on * hurry; for (const b of beam) { b.material.uniforms.o.value = on * hurry * soft; b.material.uniforms.t.value = t; } if (!act) float(t, ZONE[0], ZONE[1], R * .8, R * .8, 3, on * .8);
  }
  return { build, zone, begin, tick, skip: finish, ZONE, R, LINES: [TB, SAM, SAL], get active() { return !!act; }, get time() { return act && act.t; }, folk };
})();
