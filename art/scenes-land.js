/* Letters in text: quiet places. Original landscapes in the mood of a hand-painted summer film. */
(function () {
  'use strict';
  const A = window.ASCII;
  const { PI, TAU, clamp01, lerp, mod, smooth, easeOut, easeInOut, rng, hash, noise, fbm, dirChar, wind, LEAF, SOFT } = A;
  A.group = 'Quiet places';

  // a field of grass between rows r0 and r1 whose blades lean with the wind; top(c) may raise the upper edge
  function grass(g, t, r0, r1, col, top) {
    const { AR, cols } = g, gust = g.reduce ? 0 : wind(t);
    for (let r = r0; r <= r1; r++) {
      const d = (r - r0) / Math.max(1, r1 - r0);
      for (let c = 0; c < cols; c++) {
        if (top && (r + .5) * AR < top(c)) continue;
        const h = hash(c, r);
        if (h > .34 + .5 * d) { g.put(c, r, 32, 0, 0, 0); continue; }
        const wv = g.reduce ? 0 : Math.sin(c * .22 + r * .5 - t * (1 + 1.8 * gust)) + .5 * Math.sin(c * .07 - t * .6);
        const code = d < .22 ? (h < .1 ? 39 : h < .2 ? 44 : 46) : h < .1 ? 44 : wv > .35 ? 47 : wv < -.35 ? 92 : 124;
        const b = (.5 + .5 * hash(c + 9, r)) * (.5 + .5 * d + .14 * wv);
        g.put(c, r, code, lerp(col[0], col[3], d) * b, lerp(col[1], col[4], d) * b, lerp(col[2], col[5], d) * b);
      }
    }
  }

  /* ---------- summer hill ---------- */
  A.add({
    id: 'summer-hill', title: 'Summer hill',
    blurb: 'Tall clouds pile up over a green hill, one big tree and a small house.',
    alt: 'A summer hillside drawn in text characters. Towering clouds drift over a grassy hill with one large tree and a small house with a lit window, while the grass moves in the wind.',
    theme: { bg: '#04080f', halo: '#0e2440', accent: '#8fe3a0', glow: '#d8f5ff' },
    build(g) {
      const { W, H } = g, rnd = rng(3), puffs = [];
      const hill = c => H * .7 - H * .17 * Math.exp(-Math.pow((c - W * .34) / (W * .42), 2)) + H * .02 * Math.sin(c * .06);
      const tx = W * .3, ty = hill(tx), R = Math.min(W * .2, H * .15);
      for (let i = 0; i < 9; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * R * .78; puffs.push({ x: Math.cos(a) * d * 1.25, y: -R * 1.45 + Math.sin(a) * d * .7, r: R * (.34 + .3 * rnd()), ph: rnd() * TAU }); }
      puffs.sort((a, b) => a.y - b.y);
      return { hill, tx, ty, R, puffs, stars: g.makeStars(Math.round(W * .4), 2, H * .2) };
    },
    draw(g, s, t) {
      const { W, H, AR, rows } = g, fade = g.reduce ? 1 : clamp01(t / 2.5), gust = g.reduce ? 0 : wind(t);
      g.stars(s.stars, t, 180, 210, 255, .5 * fade);
      // two decks of cumulus, the far one slower and dimmer
      g.clouds(H * .2, H * .62, t, { speed: .35, scale: 2.1, cover: .45, seed: 2, R: 120 * fade, G: 150 * fade, B: 215 * fade });
      g.clouds(H * .04, H * .5, t, { speed: .7, scale: 2.8, cover: .56, seed: 7, R: 235 * fade, G: 240 * fade, B: 255 * fade });
      g.birds(3, 4, t, H * .1, H * .3, 210 * fade, 220 * fade, 240 * fade);
      g.ridge(c => H * .64 - H * .06 * fbm(c * .03 + 2, 5, 3), 60 * fade, 130 * fade, 150 * fade, 4, .12, ".,'", H);
      g.ridge(s.hill, 120 * fade, 230 * fade, 140 * fade, 5, 0, '.', H);
      grass(g, t, Math.floor(H * .5 / AR), rows - 1, [50, 170, 100, 130, 255, 140].map(v => v * fade), s.hill);
      // a path winding down from the house
      const hx = W * .68, hyy = s.hill(hx);
      for (let y = hyy + 2; y < H; y += AR * .5) {
        const u = (y - hyy) / (H - hyy), x = hx - 3 + Math.sin(u * 3.2) * W * .09 - u * W * .12, wd = 1 + u * 3.5;
        for (let k = -wd; k <= wd; k++) g.dot(x + k, y, hash(Math.floor(x + k), Math.floor(y)) < .3 ? 46 : 32, 190 * fade, 170 * fade, 130 * fade);
      }
      const hc = Math.floor(hx) - 5, hr = Math.floor(hyy / AR);
      g.sprite(hc, hr - 4, ['    _[]____  ', '  _/```````\\_', ' /___________\\', ' |`[o]`|``|`| ', ' |`````|_`|`| '], 235 * fade, 210 * fade, 190 * fade, 'o_/\\', 255 * fade, 150 * fade, 110 * fade);
      g.put(hc + 4, hr - 1, 111, 255 * fade, 214 * fade, 110 * fade);
      // the tree
      const { tx, ty, R } = s, sway = g.reduce ? 0 : (Math.sin(t * .7) * .6 + gust * 2.2);
      for (let k = -2; k <= 2; k++) g.line(tx + k * .9, ty + 1, tx + k * .35 + sway * .3, ty - R * 1.05, (k < 0 ? 170 : 110) * fade, (k < 0 ? 120 : 80) * fade, 70 * fade, k === -2 ? 40 : k === 2 ? 41 : 124);
      g.line(tx, ty - R * .6, tx - R * .5 + sway * .5, ty - R * 1.15, 150 * fade, 104 * fade, 70 * fade);
      g.line(tx, ty - R * .7, tx + R * .55 + sway * .5, ty - R * 1.2, 120 * fade, 84 * fade, 60 * fade);
      for (const p of s.puffs) {
        const px = tx + p.x + sway * (1 + .3 * Math.sin(p.ph)) + (g.reduce ? 0 : Math.sin(t * 1.1 + p.ph) * .5), py = ty + p.y;
        g.blob(px, py, p.r * 1.2, p.r * .82, '.:;oO&8@', 70 * fade, 215 * fade, 110 * fade, 1.05, 3 + Math.floor(p.ph * 3));
      }
      if (!g.reduce) g.drift(Math.round(W * .08), 9, t, W * (.02 + .03 * gust), -H * .01, 3, (x, y, i) => { if (y > H * .4) g.dot(x, y, i % 3 ? 46 : 42, 240, 250, 220); });
    }
  });

  /* ---------- deep forest ---------- */
  A.add({
    id: 'forest', title: 'Deep forest',
    blurb: 'Old trunks, ferns, and shafts of light with dust turning in them.',
    alt: 'A forest drawn in text characters. Tall old trunks rise out of ferns and moss, shafts of light slant down between them, and small lights float in the air.',
    theme: { bg: '#030906', halo: '#0c2616', accent: '#9dffb0', glow: '#e6ffc9' },
    build(g) {
      const { W, H } = g, rnd = rng(19), trunks = [], n = Math.round(W / 9);
      for (let i = 0; i < n; i++) {
        const z = Math.pow(rnd(), 1.6);
        trunks.push({ x: W * (i + rnd() * .9) / n, z, w: lerp(1.2, W * .075, z), lean: (rnd() - .5) * .05, seed: rnd() * 99, foot: lerp(H * .7, H * .97, z) });
      }
      trunks.sort((a, b) => a.z - b.z);
      const ferns = [];
      for (let i = Math.round(W / 6); i > 0; i--) { const z = rnd(); ferns.push({ x: rnd() * W, y: lerp(H * .78, H - 1, z), z, s: lerp(3, 9, z) * (.7 + .6 * rnd()), ph: rnd() * TAU }); }
      ferns.sort((a, b) => a.y - b.y);
      return { trunks, ferns, flies: g.makeFlies(Math.round(W / 9), 6, 0, W, H * .35, H * .92) };
    },
    draw(g, s, t) {
      const { W, H, AR, cols, rows } = g, fade = g.reduce ? 1 : clamp01(t / 3), tm = g.reduce ? 0 : t;
      // light slanting down from the upper right, in a few broad shafts that slowly shift
      const shaft = (x, y) => {
        const u = (x + y * .55) / W, n = fbm(u * 3.2 + tm * .012, 7, 2);
        return clamp01((n - .46) * 5) * clamp01(1.15 - y / H);
      };
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const y = (r + .5) * AR, L = shaft(c, y), h = hash(c, r + Math.floor(tm * 3 + c * .13));
        if (L < .08 || h > .3 + .6 * L) continue;
        const b = fade * Math.min(1, L * (.6 + 1.2 * h));
        g.put(c, r, h < .05 ? 39 : h < .16 ? 47 : 46, 200 * b, 255 * b, 150 * b);
      }
      // the forest floor
      for (let r = Math.floor(H * .7 / AR); r < rows; r++) {
        const d = ((r + .5) * AR - H * .7) / (H * .3);
        for (let c = 0; c < cols; c++) {
          const n = fbm(c * .08, r * .3, 2), h = hash(c, r), L = shaft(c, (r + .5) * AR);
          if (h > .3 + .4 * d) continue;
          const b = fade * (.35 + .5 * d) * (.6 + .8 * n) * (1 + 1.6 * L);
          g.put(c, r, n > .55 ? (h < .1 ? 34 : 44) : (h < .15 ? 58 : 46), 50 * b, 170 * b, 90 * b);
        }
      }
      for (const k of s.trunks) {
        const b = fade * lerp(.22, 1, k.z), top = -2, sh = lerp(.3, 1, k.z);
        for (let r = 0; r <= k.foot / AR; r++) {
          const y = (r + .5) * AR, u = y / k.foot, flare = u > .9 ? (u - .9) * k.w * 4 : 0;
          const cx = k.x + (y - k.foot) * k.lean, hw = k.w * (.82 + .18 * u) + flare;
          for (let c = Math.floor(cx - hw); c <= cx + hw; c++) {
            const q = (c + .5 - cx) / (hw + .01), bark = noise(c * .9 + k.seed, y * .12 + k.seed), L = shaft(c, y);
            const edge = Math.abs(q) > .8;
            let I = (.26 + .5 * (1 - (q + 1) / 2) + .25 * bark) * (edge && q > 0 ? .6 : 1);       // lit from the left
            I = clamp01(I * (1 + 1.2 * L * sh));
            const code = k.w < 2 ? 124 : edge ? (q < 0 ? 40 : 41) : bark > .62 ? 124 : bark > .5 ? 108 : bark > .36 ? 58 : bark > .28 ? 59 : 46;
            g.put(c, r, code, lerp(70, 190, I) * b, lerp(64, 150, I) * b, lerp(60, 110, I) * b);
          }
          if (k.z > .5 && u > .55 && hash(r, k.seed | 0) < .16) {                                   // moss
            const side = hash(r + 1, k.seed | 0) < .5 ? -1 : 1;
            g.put(Math.floor(cx + side * hw * .6), r, 35, 70 * b, 200 * b, 110 * b);
          }
        }
      }
      // the canopy closes over the top
      for (let r = 0; r < H * .3 / AR; r++) for (let c = 0; c < cols; c++) {
        const y = (r + .5) * AR, n = fbm(c * .06 + (g.reduce ? 0 : Math.sin(t * .4 + c * .05) * .12), y * .09 + 3, 3) - y / (H * .34) * .42;
        if (n < .2) continue;
        const h = hash(c, r), I = fade * clamp01(.3 + (n - .2) * 2.2 * (.5 + h));
        g.put(c, r, g.ch(LEAF + '&8', h * .999), 40 * I, lerp(120, 235, h) * I, 90 * I);
      }
      for (const f of s.ferns) {                                                                    // ferns
        const sw = g.reduce ? 0 : Math.sin(t * .9 + f.ph) * .12, b = fade * lerp(.4, 1, f.z);
        for (let k = -2; k <= 2; k++) {
          const a = -PI / 2 + k * .52 + sw;
          g.petal(f.x, f.y, a, f.s * (1 - Math.abs(k) * .13), f.s * .2, 50 * b, 215 * b, 110 * b, { p: .7, ramp: LEAF, rib: true, saw: 9, rim: false });
        }
      }
      for (let i = 0; i < 4; i++) {                                                                 // small glowing mushrooms
        const x = Math.floor(W * (.12 + .25 * i + .1 * hash(i, 8))), r = rows - 2 - Math.floor(hash(i, 9) * 3), p = g.reduce ? 1 : .7 + .3 * Math.sin(t * 1.2 + i * 2);
        g.sprite(x, r - 1, ['.-.', ' | '], 140 * p * fade, 255 * p * fade, 220 * p * fade);
      }
      g.flies(s.flies, t, 230, 255, 170, fade);
    }
  });

  /* ---------- rain on the terraces ---------- */
  A.add({
    id: 'rain-terraces', title: 'Rain on the terraces',
    blurb: 'Rain comes and goes over flooded terraces under misty mountains.',
    alt: 'A rainy valley drawn in text characters. Mist drifts across layered mountains above flooded terraced fields and a farmhouse with a lit window, while rain falls and rings spread on the water.',
    theme: { bg: '#04080a', halo: '#11282c', accent: '#8fdcd0', glow: '#d2f4ee' },
    build(g) { return { hy: g.H * .44 }; },
    draw(g, s, t) {
      const { W, H, AR, cols, rows } = g, hy = s.hy, fade = g.reduce ? 1 : clamp01(t / 2.5), tm = g.reduce ? 8 : t;
      const rain = g.reduce ? .6 : clamp01(.55 + .5 * Math.sin(t * .14 - 1) + .15 * Math.sin(t * .37));     // showers pass over
      // three ranges of mountains, each paler than the one in front
      [[.24, .03, 1.2, 90, 120, 150], [.17, .04, 4.4, 80, 140, 150], [.1, .055, 8.1, 60, 150, 130]].forEach(([hgt, f, sd, R, G, B], i) => {
        g.ridge(c => hy - 2 - H * hgt * Math.pow(fbm(c * f + sd, i, 4), 1.2) + i * H * .012, R * fade, G * fade, B * fade, 11 + i, .1 + .05 * i, ".:'", hy + AR);
      });
      g.clouds(hy - H * .22, hy + H * .02, tm, { speed: .5, scale: 1.8, cover: .47, seed: 5, R: 150 * fade, G: 180 * fade, B: 190 * fade });     // mist in the valleys
      g.clouds(-H * .1, H * .16, tm, { speed: .9, scale: 2.4, cover: .6, seed: 1, R: 110 * fade, G: 130 * fade, B: 160 * fade });
      // the terraces: bands of still water held by curved banks
      const NB = Math.max(6, Math.round((H - hy) / 9));
      const bank = (k, c) => hy + (H - hy) * Math.pow(k / NB, 1.35) + Math.sin(c * .035 + k * 1.3) * (2 + k * 1.1) + Math.sin(c * .011 + k) * 4;
      for (let c = 0; c < cols; c++) {
        let k = 0;
        for (let r = Math.floor(hy / AR); r < rows; r++) {
          const y = (r + .5) * AR;
          while (k < NB && bank(k + 1, c) < y) k++;
          const top = bank(k, c), d = (y - hy) / (H - hy), h = hash(c, r);
          if (y - top < AR) {                                                           // the bank itself, with rice shoots on it
            const sl = bank(k, c + 1) - bank(k, c - 1);
            g.put(c, r, h < .3 ? 34 : sl < -.9 ? 47 : sl > .9 ? 92 : 61, lerp(60, 130, d) * fade, lerp(150, 235, d) * fade, lerp(90, 120, d) * fade);
          } else {
            const n = noise(c * .09 + tm * .08, y * .5), shoot = hash(c * 3, r * 2 + k) < .1 + .1 * d;
            if (shoot) g.put(c, r, h < .5 ? 39 : 105, 80 * fade, 200 * fade, 120 * fade);
            else if (n > .6) g.put(c, r, n > .74 ? 126 : 45, lerp(70, 150, d) * fade, lerp(120, 200, d) * fade, lerp(150, 215, d) * fade);
          }
        }
      }
      // the farmhouse and its trees
      const fc = Math.floor(W * .6), fr = Math.floor((hy + (H - hy) * .2) / AR);
      g.pine(fc - 4, (fr + 1) * AR, H * .1, 70 * fade, 170 * fade, 120 * fade); g.pine(fc + 16, (fr + 1) * AR, H * .13, 70 * fade, 170 * fade, 120 * fade);
      g.sprite(fc, fr - 3, ['  _________  ', ' /`````````\\ ', '/___________\\', ' |`[o]`|`|`| '], 200 * fade, 180 * fade, 160 * fade, 'o', 255 * fade, 200 * fade, 100 * fade);
      if (g.reduce) return;
      for (let i = 0; i < 5; i++) {                                                     // rings where the drops land
        const tt = t * 1.4 + i * 1.7, k = Math.floor(tt / 2.2), age = (tt - k * 2.2) / 2.2;
        if (hash(k, i + 50) > rain) continue;
        const x = W * hash(k, i), y = lerp(hy + (H - hy) * .3, H - 3, hash(k, i + 9)), rad = 1 + age * 5, f = (1 - age) * fade;
        for (let a = 0; a < TAU; a += .6 / rad) g.dot(x + Math.cos(a) * rad, y + Math.sin(a) * rad * .3, Math.abs(Math.cos(a)) > .8 ? (Math.cos(a) > 0 ? 41 : 40) : 45, 170 * f, 230 * f, 240 * f);
      }
      g.drift(Math.round(W * H * .0075 * rain), 3, t, -W * .12, H * 1.5, 0, (x, y, i) => {
        const b = fade * (.35 + .65 * hash(i, 4));
        g.dot(x, y, 47, 150 * b, 200 * b, 225 * b); if (i % 3 === 0) g.dot(x + 1, y - AR, 47, 90 * b, 130 * b, 160 * b);
      });
    }
  });

  /* ---------- lighthouse ---------- */
  A.add({
    id: 'seaside', title: 'Lighthouse',
    blurb: 'Waves roll in under a low moon while a lighthouse sweeps its beam.',
    alt: 'A seashore drawn in text characters. Waves roll toward the beach under a low moon, a lighthouse on a cliff sweeps its beam across the water, and a small sailboat crosses the horizon.',
    theme: { bg: '#03070d', halo: '#0b2038', accent: '#7fd6ff', glow: '#fff0b8' },
    build(g) {
      const { W, H } = g, hy = H * .42;
      return { hy, stars: g.makeStars(Math.round(W * H / 170), 6, hy - 2), moon: { x: W * .68, y: hy - Math.min(W, H) * .13, r: Math.min(W, H) * .07 } };
    },
    draw(g, s, t) {
      const { W, H, AR, cols, rows } = g, { hy, moon } = s, fade = g.reduce ? 1 : clamp01(t / 2.5), tm = g.reduce ? 4 : t, rh = Math.floor(hy / AR);
      g.stars(s.stars, t, 190, 215, 255, .8 * fade);
      g.clouds(hy - H * .16, hy - H * .02, tm, { speed: .4, scale: 1.6, cover: .42, seed: 8, R: 90 * fade, G: 110 * fade, B: 170 * fade });
      g.blob(moon.x, moon.y, moon.r, moon.r, '-=+*#%@', 255 * fade, 234 * fade, 170 * fade, 1.25);
      // the lighthouse stands on a headland to the left; its lamp turns
      const lx = W * .17, cliff = c => hy - H * .09 * smooth((W * .36 - c) / (W * .3)) - 1.5 * fbm(c * .1, 2, 2);
      const ltop = cliff(lx) - H * .2, beamA = tm * .55, bx = Math.cos(beamA), side = bx > 0 ? 1 : -1, reach = Math.abs(bx);
      if (reach > .12) {
        const len = W * 1.1 * reach;
        for (let r = 0; r < rh + 6; r++) for (let c = 0; c < cols; c++) {
          const dx = (c + .5 - lx) * side, dy = (r + .5) * AR - ltop - 1;
          if (dx < 2 || dx > len) continue;
          const spread = .05 + dx * .16, q = Math.abs(dy - dx * .06) / spread;
          if (q > 1 || hash(c, r) > .5) continue;
          const b = fade * reach * (1 - q * q) * (1 - dx / len) * .8;
          g.put(c, r, q < .3 ? 61 : 45, 255 * b, 236 * b, 160 * b);
        }
      }
      // the sea: swells in rows that grow as they come in, a path of moonlight down the middle
      const beach = c => H * .86 + H * .05 * Math.sin(c * .03 + 1) + c * H * .0006;
      for (let r = rh; r < rows; r++) {
        const y = (r + .5) * AR, d = (y - hy) / (H - hy), z = 1 / (d + .1);
        for (let c = 0; c < cols; c++) {
          if (y > beach(c)) continue;
          const ph = z * 3.1 + tm * .55 + Math.sin(c * .04 + z) * .5 + fbm(c * .03, z, 2) * 2, w = mod(ph, 1);
          const lit = Math.max(0, 1 - Math.abs(c + .5 - moon.x) / (2 + d * W * .14)), h = hash(c, r);
          const crest = w < .16 + .1 * d;
          if (crest) {
            const b = fade * (.45 + .55 * d + .5 * lit);
            g.put(c, r, d > .5 ? (h < .5 ? 126 : 94) : (h < .5 ? 45 : 126), lerp(120, 255, lit) * b, lerp(200, 240, lit) * b, lerp(255, 190, lit) * b);
          } else if (h < .1 + .5 * lit) {
            const b = fade * (.25 + .45 * d + .6 * lit);
            g.put(c, r, lit > .3 ? 61 : h < .04 ? 46 : 45, lerp(40, 255, lit) * b, lerp(100, 226, lit) * b, lerp(190, 150, lit) * b);
          }
        }
      }
      // surf running up the sand and sliding back
      const run = g.reduce ? .5 : .5 + .5 * Math.sin(t * .8);
      for (let c = 0; c < cols; c++) {
        const yb = beach(c), edge = yb - 1 + run * H * .035 + Math.sin(c * .2 + tm) * .8;
        for (let r = Math.floor((yb - 2) / AR); r < rows; r++) {
          const y = (r + .5) * AR, h = hash(c, r);
          if (y < yb - 1) continue;
          if (y < edge) g.put(c, r, h < .5 ? 111 : h < .8 ? 79 : 46, 220 * fade, 245 * fade, 255 * fade);
          else if (y < edge + AR * 1.2) g.put(c, r, h < .5 ? 46 : 95, 150 * fade, 190 * fade, 210 * fade);
          else if (h < .2) g.put(c, r, h < .03 ? 111 : h < .1 ? 58 : 46, 190 * fade, 160 * fade, 110 * fade);
          else g.put(c, r, 32, 0, 0, 0);
        }
      }
      // a sailboat far out
      const sx = Math.floor(mod(W * .9 - tm * .9, W + 14) - 7), bob = Math.sin(tm * 1.2) > .3 ? 1 : 0;
      g.sprite(sx, rh - 3 + bob, [' |\\ ', ' |`\\', '_|__\\', '\\___/'], 235 * fade, 240 * fade, 255 * fade);
      // the headland and the tower
      g.ridge(cliff, 90 * fade, 130 * fade, 150 * fade, 9, .2, '.:/', hy + H * .06);
      const lc = Math.floor(lx), lr = Math.floor(cliff(lx) / AR), n = Math.max(5, Math.round(H * .2 / AR));
      for (let i = 0; i < n; i++) {
        const r = lr - i, hw = i > n - 3 ? 1 : 2 - Math.floor(i / n * 1.2), band = Math.floor(i / 2) % 2;
        for (let k = -hw; k <= hw; k++) g.put(lc + k, r, k === -hw ? 124 : k === hw ? 124 : band ? 61 : 32, (band ? 255 : 230) * fade, (band ? 110 : 230) * fade, (band ? 110 : 230) * fade);
      }
      const glowL = .6 + .4 * Math.abs(bx);
      g.text(lc - 1, lr - n, '[*]', 255 * fade * glowL, 236 * fade * glowL, 150 * fade * glowL); g.text(lc - 1, lr - n - 1, '/^\\', 230 * fade, 120 * fade, 120 * fade);
      g.birds(3, 14, tm, hy * .3, hy * .75, 220 * fade, 230 * fade, 245 * fade);
    }
  });

  /* ---------- windmill ---------- */
  A.add({
    id: 'windmill', title: 'Windmill in the wheat',
    blurb: 'A windmill turns over a field of gold as the evening wind goes through it.',
    alt: 'A wheat field at dusk drawn in text characters. A windmill turns its four sails on a low rise while waves of wind pass through the golden wheat and birds cross a sunset sky.',
    theme: { bg: '#0a0704', halo: '#2e1a0a', accent: '#ffcf6b', glow: '#ffe9bd' },
    build(g) {
      const { W, H } = g, hy = H * .55;
      return { hy, stars: g.makeStars(Math.round(W * .35), 5, hy * .5), mx: W * .66, R: Math.min(W * .26, H * .19) };
    },
    draw(g, s, t) {
      const { W, H, AR, cols, rows } = g, { hy, mx, R } = s, fade = g.reduce ? 1 : clamp01(t / 2.5), tm = g.reduce ? 2 : t, gust = g.reduce ? .5 : wind(t), rh = Math.floor(hy / AR);
      g.stars(s.stars, t, 255, 220, 180, .6 * fade);
      for (let r = Math.floor(rh * .25); r < rh; r++) {                                   // sunset bands
        const k = (r - rh * .25) / (rh * .75), thr = .6 - .22 * k;
        for (let c = 0; c < cols; c++) {
          const n = fbm(c * .04 + tm * .015, r * .5, 3);
          if (n < thr) continue;
          const b = fade * (.25 + .75 * k) * clamp01((n - thr) * 6 + .3);
          g.put(c, r, n > thr + .08 ? 61 : 45, 255 * b, lerp(110, 170, k) * b, lerp(150, 70, k) * b);
        }
      }
      const sr = Math.min(W, H) * .1;
      g.blob(W * .26, hy + sr * .15, sr, sr, ' .:-=+*#', 255 * fade, 150 * fade, 70 * fade, 1.3);
      g.birds(4, 23, tm, H * .08, H * .26, 255 * fade, 200 * fade, 160 * fade);
      const rise = c => hy - H * .07 * Math.exp(-Math.pow((c - mx) / (W * .3), 2)) - 1.5 * fbm(c * .05, 6, 2);
      g.ridge(c => hy - 3 - H * .05 * fbm(c * .03 + 8, 1, 3), 150 * fade, 100 * fade, 90 * fade, 2, .14, ".:'", hy + AR);
      g.ridge(rise, 230 * fade, 180 * fade, 90 * fade, 3, 0, '.', H);
      // the wheat: ears nod in long waves that cross the field
      for (let r = rh - 3; r < rows; r++) {
        const y = (r + .5) * AR, d = clamp01((y - hy) / (H - hy)), z = 1 / (d + .15);
        for (let c = 0; c < cols; c++) {
          if (y < rise(c) + 1) continue;
          const h = hash(c, r), wv = Math.sin(c * .09 * (.6 + .4 * z) + z * 2.2 - tm * (1.1 + 1.6 * gust)) + .4 * Math.sin(c * .31 - tm * 2);
          if (h > .5 + .4 * d) { g.put(c, r, 32, 0, 0, 0); continue; }
          const ear = hash(c * 5, r * 3) < .16 + .14 * d;
          const code = d < .18 ? (h < .2 ? 39 : 46) : ear ? (wv > 0 ? 125 : 123) : wv > .4 ? 47 : wv < -.4 ? 92 : 124;
          const b = fade * (.5 + .5 * hash(c + 3, r)) * (.5 + .5 * d + .2 * wv) * (ear ? 1.25 : 1);
          g.put(c, r, code, lerp(170, 255, d) * b, lerp(120, 206, d) * b, lerp(50, 80, d) * b);
        }
      }
      // the mill
      const by = rise(mx) + 1, hubY = by - R * 1.2, tw = Math.max(3, R * .26);
      for (let r = Math.floor(hubY / AR) - 1; r <= by / AR; r++) {
        const y = (r + .5) * AR, u = clamp01((y - hubY) / (by - hubY)), hw = tw * (.5 + .5 * u);
        for (let c = Math.floor(mx - hw); c <= mx + hw; c++) {
          const q = (c + .5 - mx) / hw, edge = Math.abs(q) > .78;
          g.put(c, r, edge ? (q < 0 ? 47 : 92) : hash(c, r) < .3 ? 58 : 46, (q < 0 ? 235 : 150) * fade, (q < 0 ? 200 : 126) * fade, (q < 0 ? 170 : 110) * fade);
        }
      }
      g.text(Math.floor(mx) - 2, Math.floor(hubY / AR) - 2, ' /^\\ ', 220 * fade, 110 * fade, 90 * fade); g.text(Math.floor(mx) - 2, Math.floor(hubY / AR) - 1, '/___\\', 220 * fade, 110 * fade, 90 * fade);
      g.put(Math.floor(mx), Math.floor((hubY + (by - hubY) * .55) / AR), 111, 255 * fade, 214 * fade, 110 * fade);
      g.text(Math.floor(mx) - 1, Math.floor(by / AR), '[_]', 200 * fade, 150 * fade, 110 * fade);
      const spin = g.reduce ? .4 : t * .6;                                                  // steady turning
      for (let k = 0; k < 4; k++) {
        const a = spin + k * PI / 2, ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca;
        g.line(mx, hubY, mx + ca * R, hubY + sa * R, 255 * fade, 236 * fade, 200 * fade);
        const o = R * .17;                                                                // the lattice of each sail
        g.line(mx + ca * R * .28 + nx * o, hubY + sa * R * .28 + ny * o, mx + ca * R + nx * o, hubY + sa * R + ny * o, 230 * fade, 190 * fade, 140 * fade);
        for (let j = .28; j <= 1.001; j += .18) g.line(mx + ca * R * j, hubY + sa * R * j, mx + ca * R * j + nx * o, hubY + sa * R * j + ny * o, 200 * fade, 160 * fade, 120 * fade);
      }
      g.put(Math.floor(mx), Math.floor(hubY / AR), 64, 255 * fade, 240 * fade, 210 * fade);
      if (!g.reduce) g.drift(Math.round(W * .07), 31, t, W * (.03 + .04 * gust), -H * .008, 3, (x, y) => { if (y > hy) g.dot(x, y, 46, 255, 226, 150); });
    }
  });
})();
