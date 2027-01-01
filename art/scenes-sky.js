/* Letters in text: night skies. */
(function () {
  'use strict';
  const A = window.ASCII;
  const { PI, TAU, clamp01, lerp, mod, smooth, easeOut, easeInOut, rng, hash, noise, fbm, dirChar, wind } = A;
  A.group = 'Night skies';

  /* ---------- starry night (after Van Gogh) ---------- */
  A.add({
    id: 'starry-night', title: 'Starry night',
    blurb: 'A swirling sky over a sleeping village, after Van Gogh.',
    alt: 'A night sky drawn in text characters in the manner of Van Gogh. Long strokes swirl around haloed stars and a crescent moon above a village with lit windows, a church spire and a tall cypress.',
    theme: { bg: '#04060f', halo: '#0c1a3c', accent: '#ffd45a', glow: '#9cc4ff' },
    build(g) {
      const { W, H } = g, rnd = rng(31), hy = H * .7, orbs = [];
      const spots = [[.1, .1], [.3, .26], [.22, .5], [.5, .09], [.66, .3], [.44, .55], [.88, .44], [.62, .6], [.04, .36]];
      for (const [x, y] of spots) orbs.push({ x: W * (x + (rnd() - .5) * .04), y: hy * (y + (rnd() - .5) * .05), r: Math.min(W, H) * (.024 + .022 * rnd()), ph: rnd() * TAU });
      const sw = Math.min(W, hy);
      return { hy, orbs, moon: { x: W * .84, y: hy * .17, r: Math.min(W, H) * .07 },
        vort: [{ x: W * .46, y: hy * .4, r: sw * .2, s: 1 }, { x: W * .7, y: hy * .52, r: sw * .13, s: -1 }] };
    },
    draw(g, s, t) {
      const { W, H, AR, cols, rows } = g, { hy, orbs, moon, vort } = s, fade = g.reduce ? 1 : clamp01(t / 3);
      const tm = g.reduce ? 0 : t;
      // every source of light bends the strokes around itself
      const psi = (x, y) => {
        let p = y * .16 + 1.3 * Math.sin(x * .045 + y * .03) + .8 * Math.sin(x * .017 - 1.2);
        for (const v of vort) { const d2 = ((x - v.x) * (x - v.x) + (y - v.y) * (y - v.y)) / (v.r * v.r); p += v.s * 5.5 * Math.exp(-d2 * .9); }
        for (const o of orbs) { const d2 = ((x - o.x) * (x - o.x) + (y - o.y) * (y - o.y)) / (o.r * o.r * 9); p += 2.6 * Math.exp(-d2 * 1.6); }
        { const d2 = ((x - moon.x) * (x - moon.x) + (y - moon.y) * (y - moon.y)) / (moon.r * moon.r * 6); p += 3 * Math.exp(-d2 * 1.4); }
        return p;
      };
      const rh = Math.floor(hy / AR);
      for (let r = 0; r <= rh; r++) for (let c = 0; c < cols; c++) {
        const x = c + .5, y = (r + .5) * AR, p = psi(x, y);
        const gx = psi(x + .6, y) - p, gy = psi(x, y + .6) - p, ang = Math.atan2(-gx, gy);       // along the stroke
        const band = mod(p * 1.15, 1), along = x * Math.cos(ang) + y * Math.sin(ang);
        const dash = .5 + .5 * Math.sin(along * .55 - tm * 1.5 + Math.floor(p * 1.15) * 2.4);
        if (band > .62 || dash < .22) continue;
        let warm = 0;
        for (const o of orbs) { const d = Math.hypot(x - o.x, y - o.y) / (o.r * 3.4); if (d < 1) warm = Math.max(warm, 1 - d); }
        { const d = Math.hypot(x - moon.x, y - moon.y) / (moon.r * 2.6); if (d < 1) warm = Math.max(warm, 1 - d); }
        const I = fade * (.5 + .7 * dash) * (.7 + .4 * (1 - Math.abs(band - .31) / .31));
        const k = hash(Math.floor(p * 1.15), 5);                                               // each stroke its own blue
        g.put(c, r, dirChar(ang), Math.min(255, lerp(lerp(50, 140, k), 255, warm) * I), Math.min(255, lerp(lerp(110, 196, k), 222, warm) * I), Math.min(255, lerp(255, 110, warm) * I));
      }
      for (const o of orbs) {
        const pulse = g.reduce ? 1 : .8 + .2 * Math.sin(t * 1.3 + o.ph);
        g.blob(o.x, o.y, o.r * pulse, o.r * pulse, '+*o#@', 255 * fade, 232 * fade, 120 * fade, 1.5);
      }
      g.blob(moon.x, moon.y, moon.r, moon.r, '=*#%@', 255 * fade, 196 * fade, 70 * fade, 1.4);
      const bite = moon.r * .74;                                                               // carve the crescent
      for (let r = Math.floor((moon.y - bite) / AR); r <= (moon.y + bite) / AR; r++) for (let c = Math.floor(moon.x - bite * .2); c <= moon.x + bite * 1.6; c++) {
        if (Math.hypot(c + .5 - moon.x - bite * .62, (r + .5) * AR - moon.y + bite * .18) < bite) g.put(c, r, 32, 0, 0, 0);
      }

      // the hills, the village, the cypress
      g.ridge(c => hy - 4 - 9 * fbm(c * .028 + 3, 1, 3) - 5 * Math.sin(c * .04 + 1), 70 * fade, 120 * fade, 230 * fade, 7, .2, '~-=', H);
      g.ridge(c => hy + 3 - 4 * fbm(c * .05 + 9, 2, 2), 40 * fade, 90 * fade, 170 * fade, 8, .14, '.:-', H);
      const base = Math.floor((hy + 5) / AR), lit = (i, k) => hash(i * 7 + k, 77 + Math.floor(t / 9 + hash(i, k) * 9)) < .7;
      const nh = Math.max(4, Math.round(W / 14));
      for (let i = 0; i < nh; i++) {
        const c = Math.floor(W * .2 + (W * .78) * (i + hash(i, 3) * .6) / nh), r = base + Math.floor(hash(i, 4) * (rows - base - 4));
        const on = lit(i, 1);
        g.sprite(c, r, [' /^\\ ', '/___\\', '|o_o|'], 96 * fade, 130 * fade, 220 * fade, 'o', (on ? 255 : 70) * fade, (on ? 206 : 90) * fade, (on ? 90 : 150) * fade);
      }
      const cc = Math.floor(W * .56), cr = base - 1;                                           // the church
      g.sprite(cc, cr - 5, ['  |  ', '  ^  ', ' /`\\ ', ' |`| ', ' |o|__ ', '/```\\_\\', '|`o`|o|'], 120 * fade, 150 * fade, 235 * fade, 'o', 255 * fade, 206 * fade, 90 * fade);
      // the cypress: a dark flame against the sky
      const cx = W * .17, cb = H - 1, ctop = hy * .26, cw = Math.max(4, W * .062);
      for (let r = Math.floor(ctop / AR); r < rows; r++) {
        const y = (r + .5) * AR, u = clamp01((y - ctop) / (cb - ctop));
        const lean = Math.sin(y * .16 + tm * .9) * (1 - u) * 1.6 + Math.sin(y * .05) * 2;
        const hw = cw * Math.pow(u, .58) * (.85 + .25 * Math.sin(y * .5 + 2)) + .4;
        for (let c = Math.floor(cx + lean - hw); c <= cx + lean + hw; c++) {
          const q = (c + .5 - cx - lean) / hw, wv = Math.sin(y * .7 + q * 3 - tm * 1.2), edge = Math.abs(q) > .62;
          const code = edge ? (q < 0 ? (wv > 0 ? 40 : 123) : (wv > 0 ? 41 : 125)) : (wv > .3 ? 47 : wv < -.3 ? 92 : 124);
          const I = fade * (edge ? .95 : .4 + .3 * hash(c, r));
          g.put(c, r, code, 40 * I + (edge ? 30 : 0), 150 * I, 110 * I);
        }
      }
    }
  });

  /* ---------- shooting stars ---------- */
  A.add({
    id: 'meteors', title: 'Shooting stars',
    blurb: 'A campfire by a lake, the Milky Way overhead, and wishes falling.',
    alt: 'A night scene drawn in text characters. Shooting stars cross a sky full of stars above mountains and a lake, where a small tent sits beside a campfire among pines.',
    theme: { bg: '#03050c', halo: '#0d1836', accent: '#8fd0ff', glow: '#d6ecff' },
    build(g) {
      const { W, H } = g, hy = H * .62;
      return { hy, stars: g.makeStars(Math.round(W * H / 70), 44, hy), flies: g.makeFlies(5, 12, W * .05, W * .6, hy + 4, H - 6) };
    },
    draw(g, s, t) {
      const { W, H, AR, cols, rows } = g, hy = s.hy, fade = g.reduce ? 1 : clamp01(t / 2.5), rh = Math.floor(hy / AR);
      // the Milky Way: a soft diagonal band of dust
      for (let r = 0; r < rh; r++) for (let c = 0; c < cols; c++) {
        const y = (r + .5) * AR, d = Math.abs((c - W * .5) * .55 + (y - hy * .45)) / (H * .16);
        if (d > 1) continue;
        const n = fbm(c * .07 + 5, y * .08, 3) * (1 - d * d), h = hash(c, r);
        if (n < .26 || h > n * 1.5) continue;
        const b = fade * clamp01((n - .2) * 3.2);
        g.put(c, r, h < .1 ? 42 : h < .3 ? 58 : 46, lerp(150, 255, h) * b, lerp(150, 200, h) * b, 255 * b);
      }
      g.stars(s.stars, t, 200, 220, 255, fade);
      // the meteors
      const first = g.reduce ? -99 : 3;
      for (let i = 0; i < 4; i++) {
        const per = 3.6 + i * 1.3, tt = (g.reduce ? 1.2 + i * .3 : t - first - i * 1.9), k = Math.floor(tt / per), age = tt - k * per, life = 1 + .6 * hash(k, i);
        if (tt < 0 || age > life + .5) continue;
        const x0 = W * (.2 + .9 * hash(k, i + 10)), y0 = hy * (.02 + .4 * hash(k, i + 20)), ang = PI * (.72 + .12 * hash(k, i + 30));
        const len = Math.min(W, H) * (.4 + .35 * hash(k, i + 40)), head = Math.min(1, age / life), dx = Math.cos(ang), dy = Math.sin(ang);
        const out = age > life ? 1 - (age - life) / .5 : 1;
        for (let j = 0; j < len * head; j += .7) {
          const u = j / (len * head + .01), b = fade * out * Math.pow(u, 1.4);
          if ((y0 + dy * j) > hy - 2) break;
          g.dot(x0 + dx * j, y0 + dy * j, u > .93 ? 42 : dirChar(ang), lerp(120, 255, u) * b, lerp(170, 255, u) * b, 255 * b);
        }
      }
      // mountains, then the lake that mirrors them
      const mt = c => hy - 3 - (H * .2) * Math.pow(fbm(c * .022 + 1.7, 4, 4), 1.4) - H * .03 * Math.sin(c * .05);
      g.ridge(mt, 150 * fade, 180 * fade, 255 * fade, 3, .2, '.:/', hy);
      for (let r = rh; r < rows; r++) {
        const y = (r + .5) * AR, d = (y - hy) / (H - hy);
        for (let c = 0; c < cols; c++) {
          const my = hy - (y - hy) * 1.6, under = my > mt(c);          // the mirrored mountain
          const n = noise(c * .12 + t * .1, y * .6 - t * .05), h = hash(c, r);
          if (under) { if (n > .5) g.put(c, r, 45, 70 * fade, 100 * fade, 180 * fade); }
          else if (h < .035) g.put(c, r, 46, 170 * fade * (.4 + .6 * n), 200 * fade * (.4 + .6 * n), 255 * fade * (.4 + .6 * n));
          else if (n > .6) g.put(c, r, 126, 90 * fade, 130 * fade, 220 * fade);
        }
      }
      // the near shore
      const shore = c => H - 4 - H * .1 * smooth((W * .62 - c) / (W * .5)) - 2 * fbm(c * .06, 8, 2);
      g.ridge(shore, 60 * fade, 110 * fade, 120 * fade, 5, .2, ".,'", H);
      [.04, .13, .2, .93].forEach((u, i) => g.pine(W * u, shore(W * u) + AR, H * (.22 + .1 * hash(i, 61)), 50 * fade, 130 * fade, 120 * fade));
      const tc = Math.floor(W * .36), tr = Math.floor(shore(W * .36) / AR);
      g.sprite(tc, tr - 3, ['   /\\   ', '  /``\\  ', ' /`/\\`\\ ', '/_/``\\_\\'], 220 * fade, 170 * fade, 120 * fade);
      const fx = tc + 13, fr = tr;                                    // the campfire
      const fl = g.reduce ? 0 : Math.floor(t * 9);
      g.text(fx - 1, fr, '=#=', 150 * fade, 90 * fade, 60 * fade);
      for (let i = 0; i < 3; i++) for (let k = -1; k <= 1; k++) {
        const h = hash(fl + i * 3, k + 5);
        if (h < .25 + i * .22 + Math.abs(k) * .2) continue;
        g.put(fx + k, fr - 1 - i, i === 2 ? 39 : h > .7 ? 94 : 42, 255 * fade, lerp(210, 110, i / 2) * fade, 60 * fade);
      }
      if (!g.reduce) for (let i = 0; i < 6; i++) {                    // sparks
        const a = mod(t * .5 + i / 6, 1);
        g.put(Math.floor(fx + Math.sin(t + i * 2.1) * (1 + a * 4)), fr - 4 - Math.floor(a * 9), 46, 255 * (1 - a), 170 * (1 - a), 70 * (1 - a));
      }
      g.flies(s.flies, t, 200, 255, 170, fade * .8);
    }
  });

  /* ---------- northern lights ---------- */
  A.add({
    id: 'aurora', title: 'Northern lights',
    blurb: 'Green and violet curtains ripple over a snowy valley and a lit cabin.',
    alt: 'The northern lights drawn in text characters. Green and violet curtains of light ripple over snowy mountains, pines, a frozen lake and a cabin with a lit window.',
    theme: { bg: '#02070b', halo: '#07262a', accent: '#6dffc4', glow: '#c9ffe9' },
    build(g) {
      const { W, H } = g, hy = H * .66;
      return { hy, stars: g.makeStars(Math.round(W * H / 150), 21, hy) };
    },
    draw(g, s, t) {
      const { W, H, AR, cols, rows } = g, hy = s.hy, fade = g.reduce ? 1 : clamp01(t / 4), rh = Math.floor(hy / AR), tm = g.reduce ? 3 : t;
      g.stars(s.stars, t, 200, 230, 255, .8);
      const mt = c => hy - 2 - (H * .17) * Math.pow(fbm(c * .026 + 6, 2, 4), 1.3);
      const CUR = [[.3, 1, 0], [.52, .9, 2.2], [.74, .7, 4.1]];                     // height, strength, phase of each curtain
      const glowAt = [];
      for (let c = 0; c < cols; c++) {
        let colSum = 0;
        for (const [h0, str, ph] of CUR) {
          const x = c / W, foot = hy * (h0 + .12 * Math.sin(x * 5 + tm * .22 + ph) + .07 * Math.sin(x * 11 - tm * .31 + ph * 2));
          const ray = fbm(c * .22 + ph * 7 + Math.sin(tm * .15 + ph) * 3, tm * .25 + ph, 3);
          const fold = .5 + .5 * Math.sin(x * 9 + tm * .4 + ph * 3 + ray * 3), amt = str * clamp01(ray * 1.9 - .45) * (.45 + .55 * fold);
          if (amt < .04) continue;
          colSum += amt;
          const tall = hy * (.2 + .42 * ray);
          for (let r = Math.max(0, Math.floor((foot - tall) / AR)); r <= foot / AR && r < rh; r++) {
            const u = (foot - (r + .5) * AR) / tall;                                // 0 at the bright hem, 1 at the faded top
            if (u < 0 || u > 1) continue;
            const I = fade * amt * 1.9 * Math.pow(1 - u, 1.15) * (.75 + .25 * hash(c, r + Math.floor(tm * 6)));
            if (I < .05) continue;
            const code = I > .62 ? 35 : I > .44 ? 124 : I > .28 ? 33 : I > .16 ? 58 : 46, b = Math.min(1.15, .35 + I);
            g.put(c, r, code, lerp(60, 190, u) * b, lerp(255, 110, u) * b, lerp(160, 255, u) * b);
          }
        }
        glowAt[c] = colSum;
      }
      g.ridge(mt, 190, 220, 235, 4, .22, '.:*', hy);
      // snow slopes pick the light up; the lake mirrors it
      const lake0 = hy + (H - hy) * .12, lake1 = hy + (H - hy) * .56;
      for (let r = rh; r < rows; r++) {
        const y = (r + .5) * AR;
        for (let c = 0; c < cols; c++) {
          const gl = (glowAt[c] || 0) * fade, h = hash(c, r);
          const inLake = y > lake0 && y < lake1 && Math.abs(c - W * .56) < W * .4 * Math.sqrt(1 - Math.pow((y - (lake0 + lake1) / 2) / ((lake1 - lake0) / 2), 2));
          if (inLake) {
            const n = noise(c * .1, y * .7 + tm * .2), b = gl * (.5 + .5 * n);
            if (b > .08 && h < .75) g.put(c, r, n > .6 ? 124 : 58, 70 * b, 255 * b, 190 * b);
            else if (h < .06) g.put(c, r, 45, 60, 110, 130);
          } else if (h < .12) g.put(c, r, h < .012 ? 42 : h < .05 ? 39 : 46, 110 + 40 * gl, 150 + 60 * gl, 170);
        }
      }
      [.05, .12, .2, .29, .78, .86, .95].forEach((u, i) => g.pine(W * u, lake0 - 1 + (i % 3) * AR, H * (.14 + .1 * hash(i, 17)), 60, 150, 130));
      const cc = Math.floor(W * .16), cr = Math.floor((lake1 + 3) / AR);
      g.sprite(cc, cr - 3, ['  ____[]_ ', ' /``````\\', '/________\\', '|`[o]`|`|'], 200, 190, 200, 'o', 255, 196, 90);
      if (!g.reduce) {
        for (let i = 0; i < 5; i++) { const a = mod(t * .22 + i / 5, 1); g.put(cc + 6 + Math.floor(Math.sin(t * .6 + i) * a * 3), cr - 4 - Math.floor(a * 7), a > .5 ? 46 : 111, 150 * (1 - a), 160 * (1 - a), 170 * (1 - a)); }
        g.drift(Math.round(W * .16), 5, t, W * .008, H * .03, 2, (x, y) => g.dot(x, y, 46, 220, 235, 245));
      }
    }
  });
})();
