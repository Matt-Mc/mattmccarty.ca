/*
  Starfield for mattmccarty.ca
  - drifting stars and red gas across the hero, slowly pulled into space patterns
  - patterns form beside and between sections as you scroll
  - the cursor is a black hole that grows as it swallows stars; at full mass it swallows the page, then explodes and resets
  Plain JS, no dependencies. Respects prefers-reduced-motion.
*/
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const self = {
    dead: false,
    el: {
      Canvas: $('sky'), Root: $('root'), Header: $('hero'), Main: $('main'), Title: $('title'), Tag: $('tagline'),
      Bio: $('bio'), Setup: $('setup'), Exp: $('experience'), Contact: $('contact'), Footer: $('footer'),
    },
  };
  async function start() {
  const cv = self.el.Canvas; if (!cv) return;
  const holeInput = window.matchMedia('(hover: hover) and (pointer: fine)');
  let lightweight = !holeInput.matches, dpr = 0;
  let pausedAt = document.hidden ? performance.now() : null, pausedTime = 0;
  const animationNow = () => (pausedAt === null ? performance.now() : pausedAt) - pausedTime;
  const ctx = cv.getContext('2d');
  const WHITE = [236, 236, 242], BLUE = [140, 170, 255], HL = [255, 214, 170];
  const ACCENTS = [[255, 70, 40], [255, 60, 130], [255, 120, 30], [200, 70, 255], [255, 40, 70], [255, 95, 160]];
  const RED = [255, 70, 40], ACC_T = [255, 70, 40]; let accI = 0;
  // space patterns: each returns a target for one star, around a centre (cx, cy) with scale R
  const PAT = {
    galaxy: (p, cx, cy, R, now) => {
      const a = p.arm * Math.PI + p.u * 5.2 + now * 0.00006, rr = Math.pow(p.u, 0.8) * R * 0.5, j = (p.v - 0.5) * (0.04 + 0.1 * (1 - p.u)) * R;
      const gx = Math.cos(a) * rr + Math.cos(a + 1.57) * j, gy = (Math.sin(a) * rr + Math.sin(a + 1.57) * j) * 0.5;
      return [cx + gx * 0.94 - gy * 0.34, cy + gx * 0.34 + gy * 0.94, p.u < 0.25 ? RED : p.sc, 1.6 - p.u * 0.7, 0.45 + (1 - p.u) * 0.55];
    },
    ring: (p, cx, cy, R, now) => {
      const a = p.u * Math.PI * 2 + now * 0.00008, rr = R * 0.36 + (p.v - 0.5) * R * 0.08 * (p.band + 1);
      const gx = Math.cos(a) * rr, gy = Math.sin(a) * rr * 0.36;
      return [cx + gx * 0.97 - gy * 0.26, cy + gx * 0.26 + gy * 0.97, p.band === 0 ? RED : p.sc, 1.2, 0.5 + p.sb * 0.5];
    },
    cluster: (p, cx, cy, R, now) => {
      const a = p.u * Math.PI * 2 + now * 0.00005 * (1.5 - p.v), rr = Math.pow(p.v, 2.2) * R * 0.38;
      return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.9, p.v < 0.3 ? RED : p.sc, 1.5 - p.v * 0.6, 0.4 + (1 - p.v) * 0.6];
    },
    quasar: (p, cx, cy, R, now) => {
      const tilt = -0.5, ca = Math.cos(tilt), sa = Math.sin(tilt);
      let gx, gy, c, r, a;
      if (p.band === 0) {
        const f = (p.u + now * 0.00004) % 1, d = (0.04 + f * 0.62) * R * (p.arm ? 1 : -1), wdt = (p.v - 0.5) * R * (0.01 + f * 0.07);
        gx = wdt; gy = d; c = f < 0.35 ? WHITE : RED; r = 1.3 - f * 0.6; a = 1 - f * 0.75;
      } else if (p.v < 0.08) {
        const ang = p.u * Math.PI * 2, rr = p.v * R * 0.3; gx = Math.cos(ang) * rr; gy = Math.sin(ang) * rr; c = WHITE; r = 2; a = 1;
      } else {
        const ang = p.u * Math.PI * 2 + now * 0.0004 / (0.3 + p.v), rr = (0.05 + Math.pow(p.v, 1.3) * 0.33) * R;
        gx = Math.cos(ang) * rr; gy = Math.sin(ang) * rr * 0.2; c = p.v < 0.4 ? RED : p.sc; r = 1.5 - p.v * 0.6; a = 0.5 + (1 - p.v) * 0.5;
      }
      return [cx + gx * ca - gy * sa, cy + gx * sa + gy * ca, c, r, a];
    },
    band: (p, cx, cy, R, now, W) => {
      const gz = ((p.v + p.u * 0.37) % 1 - 0.5) * ((p.v - 0.5) * 2);
      return [W * (0.03 + 0.94 * p.u), cy + Math.sin(p.u * 7 + now * 0.00025 + p.band) * R * 0.16 + gz * R * 0.55, p.band === 0 ? RED : p.sc, 1.1 + (0.5 - Math.abs(gz)) * 0.6, 0.45 + p.sb * 0.5];
    },
    wave: (p, cx, cy, R, now, W, V) => [p.u * W, V * (0.32 + p.band * 0.18) + Math.sin(p.u * 9 + now * 0.00035 + p.band * 1.7) * V * 0.07 + (p.v - 0.5) * 26, p.band === 1 ? RED : p.sc, 1.1, 0.5 + p.sb * 0.5],
  };
  // gas clouds: [x, y, radius, strength, speed, phase]
  const GAS = [[0.68, 0.42, 0.42, 0.26, 0.00006, 0], [0.82, 0.72, 0.32, 0.2, 0.00005, 2], [0.3, 0.3, 0.38, 0.16, 0.00007, 4],
    [0.18, 0.62, 0.3, 0.22, 0.000055, 1], [0.5, 0.18, 0.28, 0.18, 0.000065, 3], [0.45, 0.8, 0.34, 0.14, 0.00005, 5]];
  const STEPS = [
    { t: 'stars', d: 5000 }, { t: 'galaxy', d: 16000 }, { t: 'stars', d: 6000 }, { t: 'quasar', d: 16000 },
    { t: 'stars', d: 6000 }, { t: 'ring', d: 16000 }, { t: 'stars', d: 6000 }, { t: 'cluster', d: 15000 },
    { t: 'stars', d: 6000 }, { t: 'wave', d: 16000 },
  ];
  // once scrolled, patterns form in the margins beside sections and in the gaps between them
  const ANCH = [
    { el: 'Bio', at: 'right', pat: 'galaxy', pad: 0 }, { el: 'Setup', at: 'left', pat: 'ring', pad: 200 },
    { el: 'Exp', at: 'gap', pat: 'band', pad: 200 }, { el: 'Exp', at: 'right', pat: 'quasar', pad: 200 },
    { el: 'Contact', at: 'left', pat: 'cluster', pad: 200 }, { el: 'Footer', at: 'gapBefore', pat: 'band', pad: 0 },
  ].map(a => Object.assign(a, { on: false, t0: 0, x: 0, y: 0, R: 0 }));
  const MAX_STARS = 1700, MOBILE_STARS = 420, JOIN = 0.55;
  let N = lightweight ? MOBILE_STARS : window.innerWidth < 700 ? 800 : MAX_STARS;
  const P = [];
  // Keep a stable pool so resizing or changing input devices never regenerates stars.
  for (let i = 0; i < MAX_STARS; i++) {
    const q = Math.random();
    P.push({ x: 0, y: 0, vx: 0, vy: 0, r: 0, al: 0, u: Math.random(), v: Math.random(), arm: i % 2, band: i % 3,
      sr: 0.5 + Math.pow(Math.random(), 3) * 2.1, sb: 0.35 + Math.random() * 0.65, tw: 0.5 + Math.random() * 2,
      slot: i % 6, sj: Math.random() < 0.7, sc: q < 0.7 ? WHITE : q < 0.9 ? RED : BLUE, acc: q >= 0.7 && q < 0.9, col: [236, 236, 242], join: false, mini: i < 420, dl: Math.random(), h: 0, seed: Math.random() * 1000, placed: false });
  }
  let step = 0, t0 = animationNow(), zone = 'hero', hole = 0, mass = 0, seq = null;
  const FULL = 600, SMALL = 120;
  const GROWTH_RATE = 0.5;
  let restoreContent = null;
  const easeIn = (t) => t * t * t;
  // the page gets swallowed: content spirals into the hole, then springs back out of the explosion
  const swallowContent = (hx, hy, back) => {
    const cr = cv.getBoundingClientRect();
    [self.el.Header, self.el.Main].forEach(n => {
      if (!n) return;
      if (back) {
        n.style.transition = 'transform 1.8s cubic-bezier(.16,1,.3,1), opacity 1.2s ease-out, filter 1.4s ease-out';
        n.style.transform = 'none'; n.style.opacity = '1'; n.style.filter = 'none';
      } else {
        const b = n.getBoundingClientRect();
        n.style.transformOrigin = (cr.left + hx - b.left) + 'px ' + (cr.top + hy - b.top) + 'px';
        n.style.transition = 'transform 3.2s cubic-bezier(.55,0,.85,.3), opacity 2.8s ease-in, filter 3s ease-in';
        n.style.transform = 'scale(0.02) rotate(50deg)'; n.style.opacity = '0'; n.style.filter = 'blur(6px)';
      }
    });
  };
  // a Gargantua-style black hole: lensed glow, flat accretion disk, dark shadow, thin photon ring
  const drawHole = (x, y, r, disk, now) => {
    if (r < 0.5) return;
    const warm = '255,236,210', rc = (RED[0] | 0) + ',' + (RED[1] | 0) + ',' + (RED[2] | 0), sp = now * 0.04;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(x, y, r, x, y, r * 4);
    halo.addColorStop(0, 'rgba(' + warm + ',' + (0.35 * disk) + ')'); halo.addColorStop(0.3, 'rgba(' + rc + ',' + (0.22 * disk) + ')'); halo.addColorStop(1, 'rgba(' + rc + ',0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, r * 4, 0, Math.PI * 2); ctx.fill();
    const band = (alpha) => {
      ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.17);
      const dg = ctx.createRadialGradient(0, 0, r * 1.02, 0, 0, r * 5);
      dg.addColorStop(0, 'rgba(' + warm + ',0)'); dg.addColorStop(0.06, 'rgba(255,248,235,' + (0.95 * alpha) + ')');
      dg.addColorStop(0.25, 'rgba(' + rc + ',' + (0.75 * alpha) + ')'); dg.addColorStop(1, 'rgba(' + rc + ',0)');
      ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(0, 0, r * 5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    };
    band(disk);
    // light bent over the top and under the bottom of the hole
    ctx.lineCap = 'round';
    for (let j = 0; j < 4; j++) {
      ctx.strokeStyle = 'rgba(' + (j < 2 ? warm : rc) + ',' + ((0.5 - j * 0.1) * disk) + ')';
      ctx.lineWidth = r * (0.22 - j * 0.04); ctx.setLineDash([r * (0.6 + j * 0.3), r * 0.25]); ctx.lineDashOffset = -sp * (1 + j * 0.3);
      ctx.beginPath(); ctx.arc(x, y, r * (1.25 + j * 0.16), Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
      ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.arc(x, y, r * (1.2 + j * 0.12), Math.PI * 0.08, Math.PI * 0.92); ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.setLineDash([]); ctx.restore();
    ctx.fillStyle = 'rgb(4,4,6)'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255,240,225,' + (0.85 * Math.max(0.3, disk)) + ')'; ctx.lineWidth = Math.max(1, r * 0.04);
    ctx.beginPath(); ctx.arc(x, y, r * 1.03, 0, Math.PI * 2); ctx.stroke();
    // the near side of the disk passes in front of the shadow
    ctx.beginPath(); ctx.rect(x - r * 6, y, r * 12, r * 2); ctx.clip(); band(disk * 0.9);
    ctx.restore();
  };
  const recruit = (shift) => { P.forEach(p => { p.join = Math.random() < JOIN; p.dl = Math.random(); }); t0 = animationNow(); if (shift) { accI = (accI + 1) % ACCENTS.length; ACC_T.splice(0, 3, ...ACCENTS[accI]); } };
  const root = self.el.Root || cv.parentElement;
  // Only a hovering mouse on a fine-pointer device can activate the black hole.
  const acceptsHoleInput = (e) => holeInput.matches && e.pointerType === 'mouse';
  let px = -9999, py = -9999, W = 0, V = 0;
  const onMove = (e) => {
    if (!acceptsHoleInput(e)) { onLeave(); return; }
    if (document.hidden || !document.hasFocus()) return;
    const b = cv.getBoundingClientRect(); px = e.clientX - b.left; py = e.clientY - b.top;
  };
  const onLeave = () => {
    // Touch moves on an inactive field need no reset or particle traversal.
    if (px === -9999 && py === -9999 && mass === 0 && hole === 0 && !seq && !restoreContent) return;
    px = py = -9999;
    mass = hole = 0;
    seq = null;
    if (restoreContent) { restoreContent(); restoreContent = null; }
    // Reveal swallowed stars in place; preserve the field's motion and pattern phase.
    P.forEach(p => { if (p.gone) p.gone = false; });
  };
  const onVisibility = () => {
    if (document.hidden) {
      onLeave();
      if (pausedAt === null) pausedAt = performance.now();
      cancelAnimationFrame(self.raf); self.raf = null;
    } else if (pausedAt !== null) {
      pausedTime += performance.now() - pausedAt; pausedAt = null;
      if (!self.dead) self.raf = requestAnimationFrame(frame);
    }
  };
  const onInputChange = () => { if (!holeInput.matches) onLeave(); };
  const onDown = (e) => {
    if (!acceptsHoleInput(e)) { onLeave(); return; }
    const b = cv.getBoundingClientRect(), bx = e.clientX - b.left, by = e.clientY - b.top;
    P.forEach(p => { const dx = p.x - bx, dy = p.y - by, d = Math.hypot(dx, dy); if (d < 240 && d > 0) { const f = (240 - d) / 240 * 10; p.vx += dx / d * f; p.vy += dy / d * f; p.h = 1; } });
  };
  root.addEventListener('pointermove', onMove); root.addEventListener('pointerleave', onLeave); root.addEventListener('pointerdown', onDown);
  document.documentElement.addEventListener('pointerleave', onLeave);
  window.addEventListener('blur', onLeave);
  document.addEventListener('visibilitychange', onVisibility);
  holeInput.addEventListener('change', onInputChange);
  self.off = () => {
    self.dead = true; cancelAnimationFrame(self.raf); self.raf = null;
    root.removeEventListener('pointermove', onMove); root.removeEventListener('pointerleave', onLeave); root.removeEventListener('pointerdown', onDown);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('blur', onLeave);
    document.removeEventListener('visibilitychange', onVisibility);
    holeInput.removeEventListener('change', onInputChange);
    onLeave();
  };
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const gc = document.createElement('canvas'); const g = gc.getContext('2d');
  const frame = (now) => {
    self.raf = null;
    if (self.dead || document.hidden) return;
    // Freeze animation time while hidden, rather than restarting or skipping a pattern.
    now -= pausedTime;
    lightweight = !holeInput.matches;
    N = lightweight ? MOBILE_STARS : window.innerWidth < 700 ? 800 : MAX_STARS;
    const nextDpr = Math.min(window.devicePixelRatio || 1, lightweight ? 1 : 1.5);
    const sy = window.scrollY || 0, vh = window.innerHeight || 900;
    const heroH = self.el.Header ? self.el.Header.offsetHeight : 900;
    const w = root.clientWidth, v = vh > 1400 ? heroH : vh;
    if (w !== W || v !== V || nextDpr !== dpr) {
      W = w; V = v; dpr = nextDpr; cv.width = W * dpr; cv.height = V * dpr; cv.style.height = V + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      P.forEach(p => { if (!p.placed) { p.x = p.u * W; p.y = p.v * V; p.placed = true; } });
    }
    const glowW = lightweight ? 0 : Math.ceil(W / 3), glowH = lightweight ? 0 : Math.ceil(V / 3);
    if (gc.width !== glowW || gc.height !== glowH) { gc.width = glowW; gc.height = glowH; }
    cv.style.top = sy + 'px';
    const t = Math.min(1, Math.max(0, sy / (heroH * 0.7))), k = ease(t);
    const heroMode = sy < heroH * 0.5;
    if (heroMode !== (zone === 'hero')) { zone = heroMode ? 'hero' : 'page'; if (heroMode) recruit(); }
    if (heroMode && !reduce && now - t0 > STEPS[step].d) { step = (step + 1) % STEPS.length; recruit(STEPS[step].t !== 'stars'); }
    // place the section anchors (canvas coords = viewport coords)
    const colL = (W - 640) / 2, sideOK = colL > 170;
    ANCH.forEach(a => {
      const n = self.el[a.el]; a.vis = false; if (!n || heroMode) { a.on = false; return; }
      const rc = n.getBoundingClientRect(), top = rc.top + a.pad, mid = (top + rc.bottom) / 2;
      if (a.at === 'left' || a.at === 'right') { if (!sideOK) { a.on = false; return; } a.R = Math.min(colL * 0.9, 440); a.x = a.at === 'left' ? colL / 2 : W - colL / 2; a.y = mid; }
      else { a.R = 200; a.x = W / 2; a.y = a.at === 'gap' ? rc.top + a.pad / 2 : rc.top - 120; }
      a.vis = a.y > -a.R * 0.4 && a.y < V + a.R * 0.4;
      if (a.vis && !a.on) { a.on = true; a.t0 = now; if (Math.random() < 0.5) { accI = (accI + 1) % ACCENTS.length; ACC_T.splice(0, 3, ...ACCENTS[accI]); } }
      if (!a.vis) a.on = false;
    });
    const pat = heroMode ? STEPS[step].t : null, el = now - t0;
    const sq = seq ? (seq.s === 'devour' ? 1 - Math.min(1, (now - seq.t) / 2600) : seq.s === 'boom' ? Math.min(1, (now - seq.t) / 2600) : 0) : 1;
    const starsAlpha = 1 - k * 0.45, nebAlpha = (1 - k * 0.7) * sq;
    for (let c = 0; c < 3; c++) RED[c] += (ACC_T[c] - RED[c]) * 0.01;
    let eaten = 0;
    // the cursor starts as a light pull and grows into a small black hole as it swallows stars
    const pin = px > -999;
    if (pin && !seq && !reduce) mass = Math.min(FULL, mass + 0.04 * GROWTH_RATE);
    if (!seq && mass >= FULL) {
      const hx = px, hy = py; seq = { s: 'devour', t: now, x: hx, y: hy, r0: 12 + 26 * Math.min(1, (mass - SMALL) / (FULL - SMALL)) };
      const content = [self.el.Header, self.el.Main].filter(Boolean).map(n => ({
        node: n, styles: ['transition', 'transform', 'transformOrigin', 'opacity', 'filter'].map(key => [key, n.style[key]]),
      }));
      const overflow = document.documentElement.style.overflow;
      restoreContent = () => {
        content.forEach(({ node, styles }) => {
          node.style.transition = 'none';
          styles.forEach(([key, value]) => { if (key !== 'transition') node.style[key] = value; });
          // Flush restoration without playing the interrupted swallow transition.
          void node.offsetWidth;
          node.style.transition = styles[0][1];
        });
        document.documentElement.style.overflow = overflow;
      };
      swallowContent(hx, hy, false); document.documentElement.style.overflow = 'hidden';
    }
    if (seq) {
      const se = now - seq.t;
      if (seq.s === 'devour' && se > 3400) seq = Object.assign(seq, { s: 'dark', t: now });
      else if (seq.s === 'dark' && se > 2800) seq = Object.assign(seq, { s: 'shrink', t: now });
      else if (seq.s === 'shrink' && se > 1400) {
        seq = Object.assign(seq, { s: 'boom', t: now });
        P.forEach(p => { const a = Math.random() * Math.PI * 2, v = 3 + Math.pow(Math.random(), 0.6) * 26; p.gone = false; p.x = seq.x; p.y = seq.y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.al = p.sb; p.r = p.sr * 1.4; p.h = 1; });
        swallowContent(seq.x, seq.y, true); mass = 0;
      } else if (seq.s === 'boom' && se > 2600) {
        seq = null;
        if (restoreContent) { restoreContent(); restoreContent = null; }
      }
    }
    const big = Math.max(0, Math.min(1, (mass - SMALL) / (FULL - SMALL)));
    const gm = Math.min(1, mass / SMALL), reach = 110 + 80 * gm + 120 * big, grip = 0.18 + 0.82 * gm + 0.6 * big, eat = 4 + 8 * gm + 16 * big;
    const hX = seq ? seq.x : px, hY = seq ? seq.y : py;
    let holeR = 0;
    if (seq) {
      const se = now - seq.t, Rmax = Math.hypot(W, V);
      holeR = seq.s === 'devour' ? seq.r0 + (Rmax - seq.r0) * easeIn(Math.min(1, se / 3400)) : seq.s === 'dark' ? Rmax : seq.s === 'shrink' ? Rmax * Math.pow(1 - Math.min(1, se / 1400), 3) : 0;
    }
    for (let i = 0; i < N; i++) {
      const p = P[i];
      if (p.gone) continue;
      // free stars drift across the whole screen, with a little parallax as you scroll
      const par = (0.08 + p.sr * 0.05) * sy;
      let fy = ((p.v * V - par) % V + V) % V;
      let tx = p.u * W + Math.sin(now * 0.0001 + p.seed) * 30, ty = fy + Math.cos(now * 0.00008 + p.seed) * 30;
      let tc = p.sc, tr = p.sr, ta = p.sb * starsAlpha, kk = 0.0012, damp = 0.97, nz = 0.02;
      let res = null;
      if (heroMode) {
        if (pat !== 'stars' && p.join && el > p.dl * 4500) res = PAT[pat](p, W * 0.62, V * 0.5, Math.min(W, V), now, W, V);
      } else {
        const a = ANCH[p.slot];
        if (a.on && p.sj && now - a.t0 > p.dl * 4000) res = PAT[a.pat](p, a.x, a.y, a.R, now, W, V);
      }
      if (res) { tx = res[0]; ty = res[1]; tc = res[2]; tr = p.sr * res[3] * (heroMode ? 1 : 0.85); ta = res[4]; kk = 0.0016; damp = 0.965; nz = 0.006; }
      else if (p.pfy !== undefined && Math.abs(fy - p.pfy) > V * 0.5) { p.y += fy - p.pfy; }
      p.pfy = fy;
      if (reduce) { p.x = tx; p.y = ty; p.vx = p.vy = 0; }
      else {
        p.vx += (tx - p.x) * kk; p.vy += (ty - p.y) * kk;
        const ang = Math.sin(p.x * 0.004 + now * 0.00015 + p.seed) * 3 + Math.cos(p.y * 0.005 - now * 0.00012) * 3;
        p.vx += Math.cos(ang) * nz; p.vy += Math.sin(ang) * nz;
        const qx = hX - p.x, qy = hY - p.y, d = (pin || seq) ? Math.hypot(qx, qy) : 9999;
        if (seq && (seq.s === 'devour' || seq.s === 'dark') && d > 0) {
          const f = 0.5 + 2.5 * Math.min(1, (now - seq.t) / 2500);
          p.vx += qx / d * f - qy / d * f * 0.6; p.vy += qy / d * f + qx / d * f * 0.6; p.h = Math.max(p.h, 0.6);
          if (d < Math.max(14, holeR * 0.9)) { p.gone = true; continue; }
        } else if (d < reach && d > 0 && !seq) {
          const f = Math.min(1.4, 26 / (d + 8)) * (1 - d / reach) * grip;
          p.vx += qx / d * f + (-qy / d) * f * (0.4 + 0.5 * gm); p.vy += qy / d * f + (qx / d) * f * (0.4 + 0.5 * gm);
          p.h = Math.max(p.h, (1 - d / reach) * (0.4 + 0.6 * gm));
          if (d < eat) { p.x = Math.random() * W; p.y = Math.random() * V; p.vx = p.vy = 0; p.al = 0; p.r = 0; p.h = 0; eaten++; }
        }
        const sp = Math.hypot(p.vx, p.vy), mx = seq ? (seq.s === 'boom' ? 30 : 22) : d < reach ? 3.5 + 5.5 * gm + 4 * big : 3.5; if (sp > mx) { p.vx *= mx / sp; p.vy *= mx / sp; }
        p.vx *= damp; p.vy *= damp; p.x += p.vx; p.y += p.vy;
      }
      p.h *= 0.96; p.r += (tr - p.r) * 0.03; p.al += (ta - p.al) * 0.03;
      if (tc === p.sc && p.acc) tc = RED;
      for (let c = 0; c < 3; c++) p.col[c] += (tc[c] - p.col[c]) * 0.025;
    }
    ctx.clearRect(0, 0, W, V);
    const R = Math.min(W, V);
    // drifting gas clouds; heavy patches tint the hero text as they pass over it
    const nc = (RED[0] | 0) + ',' + (RED[1] * 0.75 | 0) + ',' + (RED[2] * 0.7 | 0);
    const clouds = GAS.map(c => ({
      x: W * (c[0] + 0.16 * Math.sin(now * c[4] + c[5]) + 0.07 * Math.sin(now * c[4] * 2.3 + c[5] * 3)),
      y: V * (c[1] + 0.13 * Math.cos(now * c[4] * 0.8 + c[5] * 1.7)) - sy * 0.25,
      r: R * c[2] * (1 + 0.15 * Math.sin(now * c[4] * 1.6 + c[5])), a: c[3] * nebAlpha,
    }));
    if (nebAlpha > 0.02) {
      clouds.forEach(cl => {
        const gr = ctx.createRadialGradient(cl.x, cl.y, 0, cl.x, cl.y, cl.r);
        gr.addColorStop(0, 'rgba(' + nc + ',' + cl.a + ')'); gr.addColorStop(0.5, 'rgba(' + nc + ',' + (cl.a * 0.4) + ')'); gr.addColorStop(1, 'rgba(' + nc + ',0)');
        ctx.fillStyle = gr; ctx.fillRect(cl.x - cl.r, cl.y - cl.r, cl.r * 2, cl.r * 2);
      });
    }
    const tint = (node) => {
      if (!node) return;
      const b = node.getBoundingClientRect(), cr = cv.getBoundingClientRect();
      const tc = Math.min(255, RED[0] * 0.8 + 70 | 0) + ',' + Math.min(255, RED[1] * 0.8 + 60 | 0) + ',' + Math.min(255, RED[2] * 0.8 + 60 | 0);
      const layers = clouds.filter(cl => cl.a > 0.12).map(cl => {
        const x = cl.x + cr.left - b.left, y = cl.y + cr.top - b.top, k2 = Math.min(0.95, (cl.a - 0.1) * 3.2);
        return 'radial-gradient(circle ' + (cl.r * 0.75 | 0) + 'px at ' + (x | 0) + 'px ' + (y | 0) + 'px, rgba(' + tc + ',' + k2.toFixed(2) + '), rgba(' + tc + ',0))';
      });
      layers.push('linear-gradient(#ececea, #ececea)');
      node.style.backgroundImage = layers.join(',');
      node.style.webkitBackgroundClip = 'text'; node.style.backgroundClip = 'text'; node.style.color = 'transparent';
    };
    if ((heroMode || sy < heroH) && !seq) { tint(self.el.Title); tint(self.el.Tag); }
    // Mobile keeps sharp stars and nebulae, omitting the extra per-star glow and full-canvas blur.
    if (!lightweight) {
      g.clearRect(0, 0, gc.width, gc.height); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < N; i++) {
        const p = P[i]; if (p.gone || p.al < 0.05 || p.r < 0.3) continue;
        g.fillStyle = 'rgba(' + (p.col[0] | 0) + ',' + (p.col[1] | 0) + ',' + (p.col[2] | 0) + ',' + (0.12 * p.al) + ')';
        g.beginPath(); g.arc(p.x / 3, p.y / 3, (p.r * 2.2 + 2) / 3, 0, Math.PI * 2); g.fill();
      }
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.filter = 'blur(6px)'; ctx.drawImage(gc, 0, 0, W, V); ctx.restore();
    }
    for (let i = 0; i < N; i++) {
      const p = P[i]; if (p.gone || p.r < 0.3 || p.al < 0.02) continue;
      const tw = 0.7 + 0.3 * Math.sin(now * 0.002 * p.tw + p.seed);
      const h = p.h, r = p.col[0] + (HL[0] - p.col[0]) * h, gg = p.col[1] + (HL[1] - p.col[1]) * h, b = p.col[2] + (HL[2] - p.col[2]) * h;
      ctx.fillStyle = 'rgba(' + (r | 0) + ',' + (gg | 0) + ',' + (b | 0) + ',' + Math.min(1, p.al * tw + h * 0.6).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + h * 0.8), 0, Math.PI * 2); ctx.fill();
    }
    if (seq) {
      const se = now - seq.t;
      if (seq.s === 'dark') { ctx.fillStyle = 'rgb(4,4,6)'; ctx.fillRect(0, 0, W, V); }
      else if (seq.s === 'devour' || seq.s === 'shrink') drawHole(hX, hY, holeR, seq.s === 'shrink' ? 1 : Math.max(0.2, 1 - se / 3400), now);
      else {
        // the explosion: a hot flash and a shockwave ring
        const f = Math.min(1, se / 900), fr = 40 + f * Math.hypot(W, V) * 0.9;
        const fl = ctx.createRadialGradient(hX, hY, 0, hX, hY, fr), rc = (RED[0] | 0) + ',' + (RED[1] | 0) + ',' + (RED[2] | 0);
        fl.addColorStop(0, 'rgba(255,250,240,' + (1 - f) + ')'); fl.addColorStop(0.25, 'rgba(' + rc + ',' + (0.6 * (1 - f)) + ')'); fl.addColorStop(1, 'rgba(' + rc + ',0)');
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = fl; ctx.fillRect(0, 0, W, V);
        ctx.strokeStyle = 'rgba(255,236,210,' + (0.7 * (1 - f)) + ')'; ctx.lineWidth = 3 * (1 - f) + 0.5; ctx.beginPath(); ctx.arc(hX, hY, fr * 0.7, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
    } else if (pin && !reduce) {
      mass = Math.min(FULL, mass + eaten * GROWTH_RATE);
      hole += (1 - hole) * 0.08;
      const hr = 2 + 10 * gm, rc = (RED[0] | 0) + ',' + (RED[1] | 0) + ',' + (RED[2] | 0);
      const halo = ctx.createRadialGradient(px, py, hr * 0.6, px, py, 14 + hr * 3.5);
      halo.addColorStop(0, 'rgba(' + rc + ',' + ((0.12 + 0.35 * gm) * hole) + ')'); halo.addColorStop(0.4, 'rgba(' + rc + ',' + ((0.04 + 0.1 * gm) * hole) + ')'); halo.addColorStop(1, 'rgba(' + rc + ',0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(px, py, 14 + hr * 3.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      if (big > 0.02) drawHole(px, py, (12 + 26 * big) * hole, Math.min(1, big * 2) * hole, now);
      else if (gm > 0.08) {
        ctx.fillStyle = 'rgba(4,4,6,' + (Math.min(1, gm * 1.6) * 0.96 * hole) + ')'; ctx.beginPath(); ctx.arc(px, py, hr, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,230,210,' + (0.5 * gm * hole) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(px, py, hr + 1.5, 0, Math.PI * 2); ctx.stroke();
      }
    } else hole = 0;
    self.raf = requestAnimationFrame(frame);
  };
  if (!document.hidden) self.raf = requestAnimationFrame(frame);

  }
  start();
})();
