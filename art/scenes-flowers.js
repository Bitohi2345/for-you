/* Letters in text: flowers. */
(function () {
  'use strict';
  const A = window.ASCII;
  const { PI, TAU, clamp01, lerp, mod, smooth, easeOut, easeInOut, easeBack, rng, hash, noise, fbm, dirChar, wind, LEAF } = A;
  const P = { x: 0, y: 0, a: 0 };
  A.group = 'Flowers';

  /* ---------- cherry blossom ---------- */
  A.add({
    id: 'sakura', title: 'Cherry blossom',
    blurb: 'A branch flowers under the moon and lets its petals go.',
    alt: 'A cherry branch drawn in text characters. Pink and white blossoms open along it in front of a pale moon, and petals fall.',
    theme: { bg: '#0a060c', halo: '#26101f', accent: '#ff7fbf', glow: '#ffc2e2' },
    build(g) {
      const { W, H } = g, rnd = rng(11), twigs = [], blooms = [];
      const sc = Math.max(.8, Math.min(W, H) / 120);
      const grow = (x, y, a, len, d, t0) => {
        const bend = (rnd() - .5) * (d ? 1 : .4);
        const p = [x, y, x + Math.cos(a) * len * .5, y + Math.sin(a) * len * .5, x + Math.cos(a + bend) * len, y + Math.sin(a + bend) * len];
        const dur = .8 + len / W * 2.4;
        twigs.push({ p, t0, dur, d });
        const nb = d === 0 ? 3 : 2 + Math.floor(rnd() * 2) + (d > 1 ? 1 : 0);
        for (let i = 0; i < nb; i++) {
          const u = .3 + rnd() * .7;
          g.bez(p, u, P);
          blooms.push({ x: P.x + (rnd() - .5) * 7 * sc, y: P.y + (rnd() - .5) * 7 * sc, r: (3.7 + rnd() * 2.6) * sc, rot: rnd() * TAU, t0: t0 + dur * u + 1.2 + rnd() * 1.8, white: rnd(), ph: rnd() * TAU });
        }
        if (d < 2) {
          const kids = d === 0 ? 5 : 2;
          for (let k = 0; k < kids; k++) {
            const u = d === 0 ? .16 + .76 * (k + rnd() * .6) / kids : .35 + .5 * (k + rnd()) / kids;
            g.bez(p, u, P);
            const side = k % 2 ? 1 : -1;
            grow(P.x, P.y, P.a + side * (.5 + rnd() * .5), len * (d === 0 ? .3 + rnd() * .16 : .5 + rnd() * .2), d + 1, t0 + dur * u);
          }
        }
      };
      grow(-3, H * .36, .1, W * 1.06, 0, .2);
      return { twigs, blooms, stars: g.makeStars(Math.round(W * H / 260), 4, H), moon: { x: W * .7, y: H * .22, r: Math.min(W, H) * .17 } };
    },
    draw(g, s, t) {
      const { W, H, AR } = g;
      g.stars(s.stars, t, 255, 150, 210, .75);
      g.blob(s.moon.x, s.moon.y, s.moon.r, s.moon.r, " .'.:", 255, 226, 240, .5 * clamp01(t / 2 + (g.reduce ? 1 : 0)));
      for (const tw of s.twigs) {
        const gr = easeInOut((t - tw.t0) / tw.dur);
        if (gr <= 0) continue;
        const th = tw.d === 0 ? 3 : tw.d === 1 ? 2 : 1;
        for (let k = 0; k < th; k++) g.curve(tw.p, 0, gr * (1 - k * .26), k ? 132 : 214, k ? 86 : 150, k ? 92 : 150, 0, k * AR * .95);
      }
      for (const b of s.blooms) {
        const o = easeBack((t - b.t0) / 1.1);
        if (o <= 0) continue;
        const w = b.white;
        g.rosette(b.x + Math.sin(t * 1.1 + b.ph) * .35, b.y, b.r * (.45 + .55 * o), 5, b.rot + .08 * Math.sin(t * .7 + b.ph), o,
          255, lerp(104, 196, w * w), lerp(178, 230, w * w), { cR: 255, cG: 226, cB: 140, cs: .2 });
      }
      const fall = g.reduce ? 1 : clamp01((t - 6) / 5);
      g.drift(Math.round(W * .2 * fall), 77, t, W * .03, H * .06, 3, (x, y, i) => {
        g.dot(x, y, i & 1 ? 111 : 99, 255, 156, 208); g.dot(x - 1, y, 126, 150, 84, 122);
      });
    }
  });

  /* ---------- sunflowers ---------- */
  A.add({
    id: 'sunflowers', title: 'Sunflowers',
    blurb: 'Tall sunflowers grow, open and nod while the bees look in.',
    alt: 'Sunflowers drawn in text characters grow from the ground, open their yellow heads and sway. Bees circle them.',
    theme: { bg: '#0b0803', halo: '#2b1c06', accent: '#ffc83a', glow: '#ffe9a0' },
    build(g) {
      const { W, H, AR } = g, rnd = rng(5), gy = (g.rows - 1) * AR;
      const n = W > 150 ? 5 : W > 100 ? 4 : 3, R0 = Math.min(W / (n * 2.2), H * .125), fl = [];
      for (let i = 0; i < n; i++) {
        const x = W * (i + .5) / n + (rnd() - .5) * W * .05, hgt = H * (.4 + .26 * rnd() + (i % 2 ? .12 : 0));
        const R = R0 * (.84 + rnd() * .3), hx = x + (rnd() - .5) * W * .05, hy = gy - hgt;
        fl.push({ hx, hy, R, t0: .3 + rnd() * 1.4, ph: rnd() * TAU, rot: rnd() * TAU,
          p: [x, gy, x + (rnd() - .5) * 10, gy - hgt * .5, hx, hy + R * .3],
          leaves: [.26, .44, .62].map((u, k) => ({ u, side: (k + i) % 2 ? 1 : -1, L: R * (1.5 - k * .22) * (.9 + rnd() * .3) })) });
      }
      fl.sort((a, b) => a.hy - b.hy);
      return { fl, gy, stars: g.makeStars(Math.round(W * H / 300), 6, H * .8) };
    },
    draw(g, s, t) {
      const { AR } = g;
      g.stars(s.stars, t, 255, 200, 120, .6);
      g.turf(t, 150, 110, 50, 80, 150, 60);
      for (const f of s.fl) {
        const gr = easeInOut((t - f.t0) / 3);
        if (gr <= 0) continue;
        const S = g.reduce ? 0 : f.R * (.1 * Math.sin(t * .6 + f.ph) + .22 * wind(t)) * clamp01((t - 3) / 3);
        const sway = y => S * Math.pow(clamp01((s.gy - y) / (s.gy - f.hy)), 1.6);
        g.curve(f.p, 0, gr, 104, 210, 100, 0, 0, sway); g.curve(f.p, 0, gr, 52, 134, 62, 1, 0, sway);
        for (const lf of f.leaves) {
          const lg = easeOut((t - f.t0 - 3 * lf.u) / 1.6);
          if (lg <= 0) continue;
          g.bez(f.p, lf.u, P);
          g.petal(P.x + sway(P.y), P.y, lf.side > 0 ? -.3 : PI + .3, lf.L * lg, lf.L * .4 * lg, 64, 196, 92, { p: .6, ramp: LEAF, rib: true, veins: true });
        }
        const o = easeBack((t - f.t0 - 2.8) / 1.6);
        if (o <= 0) continue;
        const hx = f.hx + S, hy = f.hy + .5 * Math.sin(t * .8 + f.ph), R = f.R * (.35 + .65 * o), sq = .92;
        g.rosette(hx, hy, R, 14, f.rot + PI / 14, o, 232, 126, 18, { sq, pd: .66, pa: .36, pw: .13, cs: 0, gap: false });
        g.rosette(hx, hy, R, 14, f.rot, o, 255, 206, 40, { sq, pd: .64, pa: .38, pw: .14, cs: 0, gap: false });
        // the seed head: two sets of spirals crossing, darker toward the middle
        const rs = R * .46, c0 = Math.floor(hx - rs), c1 = Math.floor(hx + rs), r0 = Math.floor((hy - rs * sq) / AR), r1 = Math.floor((hy + rs * sq) / AR);
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
          const u = c + .5 - hx, v = ((r + .5) * AR - hy) / sq, rad = Math.hypot(u, v) / rs;
          if (rad > 1) continue;
          const a = Math.atan2(v, u) - f.rot, lg = Math.log(rad + .08);
          const sp = Math.sin(13 * a + 9 * lg) * Math.sin(8 * a - 9 * lg);
          const I = clamp01(.42 + .32 * sp + .22 * rad), k = rad * rad;
          g.put(c, r, g.ch('.:*o%#@', I * .999), lerp(150, 255, k) * (.5 + .6 * I), lerp(86, 186, k) * (.5 + .6 * I), lerp(30, 60, k) * (.5 + .6 * I));
        }
      }
      if (g.reduce || t < 8) return;
      s.fl.forEach((f, i) => {
        const x = f.hx + Math.cos(t * 1.3 + i * 2) * f.R * 1.35, y = f.hy + Math.sin(t * 1.9 + i) * f.R * .9;
        g.dot(x, y, 42, 255, 226, 90); g.dot(x, y - AR, 34, 230, 240, 255);
      });
    }
  });

  /* ---------- lavender at dusk ---------- */
  A.add({
    id: 'lavender', title: 'Lavender at dusk',
    blurb: 'Rows of lavender run to the horizon as the sun goes down.',
    alt: 'A lavender field drawn in text characters. Purple rows run to the horizon under a setting sun, and the wind moves through them.',
    theme: { bg: '#08060f', halo: '#2a1230', accent: '#b98cff', glow: '#e2ccff' },
    build(g) { return { hy: g.H * .4, stars: g.makeStars(Math.round(g.W * .3), 3, g.H * .16) }; },
    draw(g, s, t) {
      const { W, H, AR, cols, rows } = g, hy = s.hy, rh = Math.floor(hy / AR), fade = g.reduce ? 1 : clamp01(t / 2.5);
      g.stars(s.stars, t, 200, 170, 255, .7 * fade);
      for (let r = Math.floor(rh * .3); r < rh; r++) {                 // sunset bands
        const k = (r - rh * .3) / (rh * .7), thr = .62 - .2 * k;
        for (let c = 0; c < cols; c++) {
          const n = fbm(c * .045 + t * .012, r * .55, 3);
          if (n < thr) continue;
          const b = fade * (.25 + .75 * k) * clamp01((n - thr) * 6 + .3);
          g.put(c, r, n > thr + .08 ? 61 : 45, lerp(190, 255, k) * b, lerp(90, 150, k) * b, lerp(200, 90, k) * b);
        }
      }
      const sr = Math.min(W, H) * .11;
      g.blob(W * .64, hy + sr * .2, sr, sr, ' .:-=+*#', 255, 172, 84, 1.3 * fade);
      g.ridge(c => hy - 2.5 - 6 * fbm(c * .03 + 4, 1, 3), 150 * fade, 100 * fade, 200 * fade, 2, .16, ".:'", hy + AR);
      const hc = Math.floor(W * .2);
      g.sprite(hc, rh - 2, [' _/\\_ ', '/____\\', '|[]_o|'], 170 * fade, 124 * fade, 214 * fade, 'o', 255 * fade, 204 * fade, 110 * fade);
      g.pine(hc - 3, hy + AR, 9, 120 * fade, 110 * fade, 190 * fade); g.pine(hc + 9, hy + AR, 11, 120 * fade, 110 * fade, 190 * fade);

      for (let r = rh + 1; r < rows; r++) {
        const y = (r + .5) * AR, d = (y - hy) / (H - hy), z = 1 / (d + .12);
        for (let c = 0; c < cols; c++) {
          const u = (c + .5 - W * .5) / W * z * 1.5, rowf = u * 4 + 100.5, f = rowf - Math.floor(rowf), row = Math.floor(rowf);
          const q = Math.abs(f - .5) * 2;                                // 0 on the crown of a row, 1 in the path between
          if (q > .8) { if (hash(c, r) < .16) g.put(c, r, 46, 60 * fade, 96 * fade, 84 * fade); continue; }
          const wv = g.reduce ? 0 : Math.sin(u * 5 + z * 1.4 - t * 1.3 + row);
          const tex = hash(c * 3 + row, r * 5), top = 1 - q;
          const I = fade * clamp01(.26 + .5 * top + .26 * tex + .13 * wv + (f < .5 ? .08 : 0));
          const code = d > .3 ? (tex > .66 ? (wv > .35 ? 47 : wv < -.35 ? 92 : 124) : tex > .4 ? 33 : tex > .2 ? 105 : 58)
                              : (tex > .6 ? 58 : tex > .3 ? 39 : 46);
          const pk = smooth(top * 1.15);
          g.put(c, r, code, lerp(110, 238, pk) * I, lerp(76, 152, pk) * I, lerp(214, 255, pk) * I);
        }
      }
      g.birds(3, 9, t, H * .06, H * .2, 190 * fade, 150 * fade, 230 * fade);
      if (!g.reduce) g.drift(Math.round(W * .1), 41, t, W * .02, -H * .012, 3, (x, y) => { if (y > hy) g.dot(x, y, 46, 255, 236, 170); });
    }
  });

  /* ---------- a single rose ---------- */
  A.add({
    id: 'rose', title: 'A single rose',
    blurb: 'One red rose unfurls, petal over petal.',
    alt: 'A single red rose drawn in text characters grows on its stem and unfurls ring by ring.',
    theme: { bg: '#0b0406', halo: '#2e0a15', accent: '#ff4d6d', glow: '#ffb3c1' },
    build(g) {
      const { W, H, AR } = g, gy = (g.rows - 1) * AR, R = Math.min(W * .27, H * .18), cx = W * .5, cy = Math.max(R * 1.35, gy - R * 3.6);
      const rnd = rng(8), petals = [];
      [[3, .1, .3], [4, .27, .34], [5, .45, .38], [6, .65, .42], [8, .87, .44]].forEach(([n, rad, size], k) => {
        const off = rnd() * TAU;
        for (let i = 0; i < n; i++) petals.push({ k, a: off + i * TAU / n + (rnd() - .5) * .25, rad, size: size * (.92 + rnd() * .16), t0: 3.2 + k * .8 + rnd() * .5 });
      });
      petals.sort((a, b) => b.k - a.k);
      return { petals, gy, R, cx, cy, stem: [cx + R * .2, gy, cx - R * .55, lerp(gy, cy, .5), cx, cy + R * .4], stars: g.makeStars(Math.round(W * H / 280), 12, H * .9) };
    },
    draw(g, s, t) {
      const { AR } = g, { R, cx, cy } = s, sq = .86;
      g.stars(s.stars, t, 255, 120, 150, .6);
      g.turf(t, 130, 60, 80, 40, 130, 90);
      const gr = easeInOut((t - .4) / 2.8);
      if (gr <= 0) return;
      for (let k = -1; k <= 1; k++) g.curve(s.stem, 0, gr, k ? 40 : 86, k ? 120 : 196, k ? 78 : 120, k);
      [.24, .42, .58, .72].forEach((u, i) => {                              // thorns
        if (u > gr) return;
        g.bez(s.stem, u, P); g.dot(P.x + (i % 2 ? 2 : -2), P.y, i % 2 ? 62 : 60, 120, 210, 130);
      });
      [[.34, -1], [.52, 1]].forEach(([u, side], i) => {                     // two sprays of three leaflets
        const lg = easeOut((t - 1.2 - i * .5) / 1.8);
        if (lg <= 0) return;
        g.bez(s.stem, u, P);
        const a0 = side < 0 ? PI + .25 : -.25, L = R * .95 * lg, ex = P.x + Math.cos(a0) * L * .55, ey = P.y + Math.sin(a0) * L * .55;
        g.line(P.x, P.y, ex, ey, 60, 160, 96);
        const o = { p: .62, ramp: LEAF, rib: true, veins: true, saw: 9 };
        g.petal(ex, ey, a0 - .75, L * .6, L * .2, 48, 168, 96, o); g.petal(ex, ey, a0 + .75, L * .6, L * .2, 48, 168, 96, o);
        g.petal(ex, ey, a0, L * .8, L * .25, 60, 196, 112, o);
      });
      const b = easeOut((t - 2.7) / 1.1);
      if (b <= 0) return;
      for (let i = 0; i < 5; i++) g.petal(cx, cy + R * .34 * b, PI / 2 + (i - 2) * .62, R * .7 * b, R * .12 * b, 70, 180, 104, { p: .6, ramp: LEAF, rim: false });   // sepals
      for (const p of s.petals) {
        const o = easeOut((t - p.t0) / 2.4), breathe = 1 + .02 * Math.sin(t * .9 + p.k);
        const rad = p.rad * R * (.22 + .78 * o) * breathe, size = p.size * R * (.5 + .5 * o) * b;
        const ca = Math.cos(p.a), sa = Math.sin(p.a), px = cx + ca * rad, py = cy + sa * rad * sq;
        const c0 = Math.floor(px - size), c1 = Math.floor(px + size), r0 = Math.floor((py - size * sq) / AR), r1 = Math.floor((py + size * sq) / AR);
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
          const u = (c + .5 - px) / size, v = ((r + .5) * AR - py) / (size * sq), q = Math.hypot(u, v);
          if (q > 1) continue;
          const out = u * ca + v * sa;                          // -1 on the side facing the heart, 1 on the outer lip
          if (q > .83 && out < -.1) { g.put(c, r, 32, 0, 0, 0); continue; }    // shadow where it tucks under the next petal in
          let I = .22 + .15 * (out + 1) + .08 * (1 - q) + (u + v < 0 ? .05 : -.03);
          if (q > .76 && out > -.1) I = .8 + .2 * out;           // the curled, lit edge
          I = clamp01(I);
          const m = .26 + .84 * I, hi = I > .74 ? (I - .74) * 200 : 0;
          g.put(c, r, g.ch(".:~vcoO0@@", I * .999), 255 * m + hi * .4, 30 * m + hi, 74 * m + hi);
        }
      }
      if (!g.reduce && t > 13) g.drift(5, 19, t, g.W * .012, g.H * .045, 4, (x, y) => { if (y > cy + R) { g.dot(x, y, 111, 255, 70, 110); g.dot(x - 1, y, 126, 150, 40, 70); } });
    }
  });

  /* ---------- tulips ---------- */
  const TULIP = [[255, 70, 92], [255, 168, 60], [255, 226, 96], [255, 122, 190], [190, 124, 255], [255, 244, 236], [255, 98, 62]];
  const WINGS = ['}|{', ')|(', ' | ', ')|('];
  A.add({
    id: 'tulips', title: 'Tulips',
    blurb: 'A row of tulips comes up in every colour, and a butterfly passes through.',
    alt: 'A row of tulips drawn in text characters grows and opens in red, orange, yellow, pink, purple and white. A butterfly flies past.',
    theme: { bg: '#07080c', halo: '#1b1626', accent: '#ff6b8b', glow: '#ffd0da' },
    build(g) {
      const { W, H, AR } = g, rnd = rng(21), gy = (g.rows - 1) * AR, n = W > 160 ? 9 : W > 115 ? 6 : 5, list = [];
      const s0 = Math.min(W / (n * 2), H * .085);
      for (let i = 0; i < n; i++) list.push({ x: W * (i + .5) / n + (rnd() - .5) * W * .04, hgt: H * (.34 + .28 * rnd()), s: s0 * (.85 + rnd() * .3), col: TULIP[(i * 3 + 1) % TULIP.length],
        t0: .3 + rnd() * 2.2, ph: rnd() * TAU, lean: (rnd() - .5) * .16, l1: .5 + rnd() * .28, l2: .45 + rnd() * .28 });
      list.sort((a, b) => b.hgt - a.hgt);
      return { list, gy, stars: g.makeStars(Math.round(W * H / 300), 2, H * .8) };
    },
    draw(g, s, t) {
      const { W, H } = g;
      g.stars(s.stars, t, 180, 190, 255, .6);
      g.turf(t, 90, 80, 120, 50, 150, 100);
      for (const f of s.list) {
        const gr = easeInOut((t - f.t0) / 2.6);
        if (gr <= 0) continue;
        const S = g.reduce ? 0 : (.8 * Math.sin(t * .8 + f.ph) + 2.4 * wind(t)) * clamp01((t - 3) / 3);
        const tx = f.x + f.lean * f.hgt + S, ty = s.gy - f.hgt * gr;
        const lg = easeOut((t - f.t0 - .4) / 2.2);
        g.petal(f.x, s.gy, -PI / 2 - .34 - .05 * Math.sin(t * .7 + f.ph), f.hgt * f.l1 * lg, f.s * .62, 50, 170, 110, { p: .55, ramp: LEAF, rib: true });
        g.petal(f.x, s.gy, -PI / 2 + .3 + .05 * Math.sin(t * .6 + f.ph), f.hgt * f.l2 * lg, f.s * .58, 64, 198, 126, { p: .55, ramp: LEAF, rib: true });
        const stem = [f.x, s.gy, f.x, lerp(s.gy, ty, .5), tx, ty];
        g.curve(stem, 0, 1, 92, 206, 130); g.curve(stem, 0, 1, 46, 130, 90, 1);
        const hb = easeBack((t - f.t0 - 2.3) / 1.2);
        if (hb <= 0) continue;
        const open = (.15 + .85 * easeOut((t - f.t0 - 3) / 2.5)) * (g.reduce ? 1 : .82 + .18 * Math.sin(t * .35 + f.ph));
        const L = f.s * 2.1 * hb, Wd = f.s * .78 * hb, [R, G, B] = f.col, a = -PI / 2 + f.lean, sp = .1 + .2 * open;
        g.blob(tx, ty - L * .2, Wd * .9, L * .26, ":~vco", R * .7, G * .7, B * .7, .8);          // the round base of the cup
        g.petal(tx, ty + 1, a - sp, L * .97, Wd, R * .78, G * .78, B * .78, { p: .6 });
        g.petal(tx, ty + 1, a + sp, L * .97, Wd, R * .78, G * .78, B * .78, { p: .6 });
        g.petal(tx, ty + 1, a, L, Wd * .92, R, G, B, { p: .6, base: .52 });
      }
      if (g.reduce || t < 7) return;
      const bx = W * (.5 + .42 * Math.sin(t * .23)), by = H * (.26 + .12 * Math.sin(t * .41 + 1)) + Math.sin(t * 5) * 1.5;
      g.text(Math.floor(bx) - 1, Math.floor(by / g.AR), WINGS[Math.floor(mod(t * 9, 4))], 255, 204, 120);
    }
  });

  /* ---------- lotus pond ---------- */
  A.add({
    id: 'lotus', title: 'Lotus pond',
    blurb: 'A lotus opens on still water while the moon lays a path across it.',
    alt: 'A pink lotus drawn in text characters opens on a pond at night. The moon is reflected in the rippling water among lily pads.',
    theme: { bg: '#04080c', halo: '#0d2132', accent: '#ff8fc0', glow: '#ffd3e8' },
    build(g) {
      const { W, H } = g, rnd = rng(14), wy = H * .5, R = Math.min(W * .36, H * .25), cx = W * .46, cy = H * .82;
      const pads = [];
      for (let i = 0; i < 7; i++) {
        const y = lerp(wy + H * .08, H - 3, rnd()), d = (y - wy) / (H - wy);
        pads.push({ x: W * (.06 + .88 * ((i + rnd() * .7) / 7)), y, rx: W * (.04 + .06 * d) * (.8 + rnd() * .5) });
      }
      pads.sort((a, b) => a.y - b.y);
      return { wy, R, cx, cy, pads, moon: { x: W * .72, y: H * .15, r: Math.min(W, H) * .075 },
        stars: g.makeStars(Math.round(W * H / 230), 15, wy - 6), flies: g.makeFlies(7, 3, W * .05, W * .95, wy - H * .1, H * .9) };
    },
    draw(g, s, t) {
      const { W, H, AR, cols, rows } = g, { wy, R, cx, cy, moon } = s, fade = g.reduce ? 1 : clamp01(t / 2);
      g.stars(s.stars, t, 170, 200, 255, .8 * fade);
      g.blob(moon.x, moon.y, moon.r, moon.r, ' .:-=+*#', 255, 238, 190, 1.25 * fade);
      g.ridge(c => wy - 2 - 5 * fbm(c * .05, 3, 3) - 3 * Math.max(0, Math.sin(c * .09 + 1)), 60 * fade, 120 * fade, 130 * fade, 4, .12, '.:', wy);
      for (let r = Math.floor(wy / AR); r < rows; r++) {                      // the water, with the moon's path on it
        const y = (r + .5) * AR, d = (y - wy) / (H - wy);
        for (let c = 0; c < cols; c++) {
          const n = noise(c * .11 + t * .12 * (1 + d), y * .5 - t * .08);
          const lit = Math.max(0, 1 - Math.abs(c + .5 - moon.x) / (2 + d * W * .1)), thr = .72 - .34 * lit;
          if (n < thr) continue;
          const b = fade * clamp01((n - thr) * 5 + .25) * (.4 + .6 * d + .3 * lit);
          g.put(c, r, n > thr + .12 ? 126 : 45, lerp(60, 255, lit) * b, lerp(124, 228, lit) * b, lerp(196, 156, lit) * b);
        }
      }
      if (!g.reduce) for (let i = 0; i < 3; i++) {                            // rings spreading where something touched the water
        const tt = t + i * 2.3, k = Math.floor(tt / 7), age = tt - k * 7;
        if (age > 4.5) continue;
        const x = W * (.1 + .8 * hash(k, i)), y = lerp(wy + 6, H - 6, hash(k, i + 9)), rad = 1.5 + age * 4.5, f = 1 - age / 4.5;
        for (let a = 0; a < TAU; a += .5 / rad) {
          const ca = Math.cos(a);
          g.dot(x + ca * rad, y + Math.sin(a) * rad * .3, Math.abs(ca) > .85 ? (ca > 0 ? 41 : 40) : 45, 150 * f, 210 * f, 255 * f);
        }
      }
      const pad = p => { g.blob(p.x, p.y, p.rx, p.rx * .3, '-=~=:', 56, 178, 124, .95); g.dot(p.x + p.rx * .2, p.y, 32, 0, 0, 0); g.dot(p.x + p.rx * .2 + 1, p.y, 32, 0, 0, 0); };
      for (const p of s.pads) if (p.y < cy) pad(p);

      const sc = easeOut((t - .8) / 2.2), open = easeInOut((t - 2.6) / 5.5) * (g.reduce ? 1 : .96 + .04 * Math.sin(t * .5));
      if (sc > 0) {
        const fan = (n, spread, L, Wd, R0, G0, B0) => {
          const order = [];
          for (let i = 0; i < n; i++) order.push(n > 1 ? (i / (n - 1) - .5) * 2 : 0);
          order.sort((a, b) => Math.abs(b) - Math.abs(a));               // the outermost first, the middle one on top
          for (const k of order) g.petal(cx, cy, -PI / 2 + k * spread, L * sc * (1 - .12 * Math.abs(k)), Wd * sc, R0, G0, B0, { p: .62, base: .4, ramp: ':~coO08@' });
        };
        fan(7, lerp(.3, 1.42, open), R * 1.1, R * .3, 214, 74, 150);
        fan(5, lerp(.2, .92, open), R, R * .31, 255, 122, 190);
        if (open > .45) g.blob(cx, cy - R * .36 * sc, R * .16, R * .14, '.:o*#@', 255, 206, 80, 1.1);
        fan(3, lerp(.14, .52, open), R * .66, R * .3, 255, 190, 226);
      }
      for (const p of s.pads) if (p.y >= cy) pad(p);
      g.flies(s.flies, t, 220, 255, 170, clamp01((t - 5) / 3));
    }
  });

  /* ---------- wisteria ---------- */
  A.add({
    id: 'wisteria', title: 'Wisteria',
    blurb: 'Purple clusters hang from a vine and sway together.',
    alt: 'Wisteria drawn in text characters. Long purple flower clusters grow down from a vine and sway in the breeze while petals fall.',
    theme: { bg: '#07050d', halo: '#1e1235', accent: '#b48cff', glow: '#e0d0ff' },
    build(g) {
      const { W, H } = g, rnd = rng(9), n = Math.round(W / 8.5), cl = [];
      for (let i = 0; i < n; i++) {
        const L = H * (.24 + .5 * rnd()), m = Math.round(L * 3.4), fl = [];
        for (let j = 0; j < m; j++) fl.push({ u: (j + rnd()) / m, off: (rnd() - .5) * 2, k: rnd() });
        cl.push({ x: W * (i + .5) / n + (rnd() - .5) * 4, L, wd: 2.3 + 2 * rnd(), t0: .4 + rnd() * 3.2, ph: rnd() * TAU, tint: rnd(), fl });
      }
      cl.sort((a, b) => a.L - b.L);
      return { cl, stars: g.makeStars(Math.round(W * H / 300), 8, H) };
    },
    draw(g, s, t) {
      const { W, H, AR, cols, rows } = g, vy = c => H * .06 + Math.sin(c * .05) * H * .018 + Math.sin(c * .13 + 2) * 1.2;
      g.stars(s.stars, t, 200, 170, 255, .55);
      const vg = g.reduce ? 1 : clamp01(t / 1.6);
      for (let c = 0; c < cols * vg; c++) {                                   // the vine
        const y = vy(c), up = vy(c + 1) < y;
        g.dot(c, y, up ? 47 : 61, 170, 120, 110); g.dot(c, y + AR, hash(c, 3) < .5 ? 126 : 45, 110, 76, 80);
        if (c % 9 === 4) g.petal(c, y + AR, PI / 2 + (hash(c, 1) - .5) * 1.5, 7, 1.8, 70, 190, 120, { rim: false, ramp: LEAF, p: .7 });
      }
      const amp = g.reduce ? 0 : 1.2 + 3.2 * wind(t);
      for (const k of s.cl) {
        const gr = g.reduce ? 1 : easeOut((t - k.t0) / 3.6);
        if (gr <= 0) continue;
        const y0 = vy(k.x) + AR * 1.5;
        for (const f of k.fl) {
          if (f.u > gr) break;
          const sw = amp * Math.sin(t * .9 + k.ph - f.u * 1.2) * Math.pow(f.u, 1.3);
          const w = k.wd * Math.pow(1 - f.u, .7) * (.3 + .7 * Math.min(1, f.u * 7));
          const code = f.u < .6 ? '@08O'.charCodeAt(f.k * 4 | 0) : f.u < .86 ? 'Ooc'.charCodeAt(f.k * 3 | 0) : ":.'".charCodeAt(f.k * 3 | 0);
          const I = .5 + .3 * f.k + (f.off < -.2 ? .22 : f.off > .45 ? -.2 : 0);
          g.dot(k.x + sw + f.off * w, y0 + f.u * k.L, code, (lerp(216, 138, f.u) + 34 * k.tint) * I, lerp(170, 94, f.u) * I, lerp(255, 238, f.u) * I);
        }
      }
      const fallen = g.reduce ? .25 : .3 * clamp01((t - 8) / 30);
      for (let c = 0; c < cols; c++) {
        g.put(c, rows - 1, hash(c, 71) < fallen ? 111 : 95, hash(c, 71) < fallen ? 180 : 70, hash(c, 71) < fallen ? 130 : 56, hash(c, 71) < fallen ? 255 : 110);
      }
      if (!g.reduce) g.drift(Math.round(W * .12 * clamp01((t - 6) / 5)), 13, t, W * .02, H * .07, 3, (x, y, i) => g.dot(x, y, i & 1 ? 111 : 39, 196, 150, 255));
    }
  });

  /* ---------- dandelion clock ---------- */
  A.add({
    id: 'dandelion', title: 'Dandelion clock',
    blurb: 'The wind takes a dandelion apart seed by seed, and then it grows back.',
    alt: 'A dandelion seed head drawn in text characters. The wind carries its seeds away one by one until it is bare, and then it grows again.',
    theme: { bg: '#06080b', halo: '#17242e', accent: '#e9f3ff', glow: '#bfe0ff' },
    build(g) {
      const { W, H, AR } = g, rnd = rng(17), gy = (g.rows - 1) * AR, R = Math.min(W * .25, H * .17), cx = W * .42, cy = Math.max(R * 1.4, gy - R * 3.4), seeds = [];
      for (let i = 0; i < 120; i++) {
        const nz = 1 - 2 * (i + .5) / 120, rr = Math.sqrt(1 - nz * nz), lam = i * 2.39996323;
        const nx = rr * Math.cos(lam), ny = rr * Math.sin(lam);
        seeds.push({ nx, ny, nz, tr: 8.5 + 27 * clamp01(.5 - .28 * nx - .2 * ny + (rnd() - .5) * .7), vx: W * (.07 + .07 * rnd()), vy: H * (.012 + .03 * rnd()), ph: rnd() * TAU });
      }
      seeds.sort((a, b) => a.nz - b.nz);
      return { seeds, gy, R, cx, cy, stem: [cx + R * .35, gy, cx + R * .5, lerp(gy, cy, .5), cx, cy], stars: g.makeStars(Math.round(W * H / 240), 10, H * .9) };
    },
    draw(g, s, t) {
      const { W, H, AR } = g, { R, cy } = s, PERIOD = 46;
      const cyc = g.reduce ? 1 : Math.floor(t / PERIOD), tt = g.reduce ? 6 : t - cyc * PERIOD;
      g.stars(s.stars, t, 180, 210, 255, .7);
      g.turf(t, 80, 110, 120, 60, 170, 110);
      const grown = cyc ? 1 : easeInOut((t - .3) / 2.5);
      if (grown <= 0) return;
      const S = g.reduce ? 0 : R * (.05 * Math.sin(t * .7) + .1 * wind(t)), sway = y => S * Math.pow(clamp01((s.gy - y) / (s.gy - cy)), 1.5);
      const lg = cyc ? 1 : easeOut((t - .6) / 2.2);
      [-1.25, -.85, .8, 1.2, -.45].forEach((a, i) => g.petal(s.stem[0], s.gy, -PI / 2 + a, R * (1.25 - i * .08) * lg, R * .2 * lg, 60, 180, 110, { p: .9, ramp: LEAF, rib: true, saw: 7 }));
      g.curve(s.stem, 0, grown, 150, 214, 170, 0, 0, sway); g.curve(s.stem, 0, grown, 80, 130, 100, 1, 0, sway);
      const sc = cyc ? easeOut(tt / 3.5) : easeOut((t - 2.6) / 2.4);
      if (sc <= 0) return;
      const hx = s.cx + S, hy = cy;
      g.blob(hx, hy, R * .1, R * .1, '.:o#', 190, 230, 190, 1);
      const gust = .4 + .9 * wind(t);
      for (const d of s.seeds) {
        const tx = hx + d.nx * R * sc, ty = hy + d.ny * R * .95 * sc, sh = .4 + .6 * (d.nz + 1) / 2, rel = tt - d.tr;
        if (rel <= 0 || g.reduce) {
          g.line(hx + d.nx * R * .13, hy + d.ny * R * .13, hx + d.nx * R * sc * .9, hy + d.ny * R * .95 * sc * .9, 110 * sh, 130 * sh, 140 * sh);
          if (d.nz > -.25) { g.dot(tx, ty, 42, 255 * sh, 255 * sh, 255 * sh); if (d.nz > .5) g.dot(tx + 1, ty, 39, 200 * sh, 220 * sh, 240 * sh); }
          else g.dot(tx, ty, 43, 150 * sh, 165 * sh, 185 * sh);
        } else {
          const x = tx + d.vx * rel * gust + Math.sin(rel * 1.3 + d.ph) * 3, y = ty - d.vy * rel + Math.sin(rel * .9 + d.ph) * 2.5 + rel * rel * .12;
          if (x > W + 3 || y < -6) continue;
          g.dot(x, y, 42, 240, 248, 255); g.dot(x - 1, y + AR, 47, 150, 170, 190); g.dot(x - 2, y + AR * 2, 46, 170, 150, 120);
        }
      }
    }
  });

  /* ---------- wildflower meadow ---------- */
  const KIND = [
    [11, 255, 250, 240, { cs: .28, cR: 255, cG: 205, cB: 60, pw: .13, pd: .62, pa: .4, gap: false, cc: 64 }],   // daisy
    [4, 255, 62, 52, { cs: .2, cR: 60, cG: 40, cB: 60, cc: 35 }],                                               // poppy
    [8, 112, 142, 255, { cs: .2, cR: 70, cG: 70, cB: 180, cc: 42, pw: .2 }],                                    // cornflower
    [5, 255, 222, 62, { cs: .16, cR: 255, cG: 170, cB: 40, cc: 42 }]                                            // buttercup
  ];
  A.add({
    id: 'meadow', title: 'Wildflower meadow',
    blurb: 'Daisies, poppies and cornflowers come up through the grass under slow clouds.',
    alt: 'A meadow drawn in text characters. Daisies, poppies, cornflowers and buttercups come up through moving grass while clouds and butterflies drift by.',
    theme: { bg: '#050a08', halo: '#10271c', accent: '#ffe27a', glow: '#fff3c4' },
    build(g) {
      const { W, H } = g, rnd = rng(23), hy = H * .46, fl = [], k = Math.max(.8, Math.min(W, H) / 125);
      for (let i = Math.round(W * .42); i > 0; i--) {
        const z = rnd();
        fl.push({ z, x: rnd() * W, y: lerp(hy + 3, H - 2, Math.pow(z, 1.25)), r: lerp(1.3, 5.4, z) * k, kind: Math.floor(rnd() * 4), stem: lerp(3, 17, z) * (.7 + .6 * rnd()), t0: 1 + rnd() * 8, ph: rnd() * TAU, rot: rnd() * TAU });
      }
      fl.sort((a, b) => a.z - b.z);
      return { hy, fl, stars: g.makeStars(Math.round(W * .4), 31, hy * .9), flies: g.makeFlies(6, 7, 0, W, hy, H - 4) };
    },
    draw(g, s, t) {
      const { W, H, AR, cols, rows } = g, hy = s.hy, fade = g.reduce ? 1 : clamp01(t / 2), gust = wind(t);
      g.stars(s.stars, t, 190, 220, 255, .6 * fade);
      g.clouds(H * .05, H * .3, t, { speed: .8, cover: .44, R: 150 * fade, G: 176 * fade, B: 235 * fade, seed: 3 });
      g.ridge(c => hy - 3 - 8 * fbm(c * .025 + 2, 2, 3), 70 * fade, 156 * fade, 124 * fade, 6, .1, ".,'", hy + AR);
      for (let r = Math.floor(hy / AR); r < rows; r++) {
        const d = ((r + .5) * AR - hy) / (H - hy);
        for (let c = 0; c < cols; c++) {
          const h = hash(c, r);
          if (h > .3 + .5 * d) continue;
          const wv = g.reduce ? 0 : Math.sin(c * .3 + r * .45 - t * (1.2 + 1.6 * gust));
          const code = d < .28 ? (h < .1 ? 39 : h < .2 ? 44 : 46) : h < .12 ? 44 : wv > .3 ? 47 : wv < -.3 ? 92 : 124;
          const b = fade * (.55 + .45 * hash(c + 5, r)) * (.5 + .5 * d + .12 * wv);
          g.put(c, r, code, lerp(30, 96, d) * b, lerp(116, 236, d) * b, lerp(84, 134, d) * b);
        }
      }
      for (const f of s.fl) {
        const o = easeBack((t - f.t0) / 1.2);
        if (o <= 0) continue;
        const sw = g.reduce ? 0 : Math.sin(t * 1.2 + f.ph + f.x * .1) * (.3 + 1.3 * gust) * f.z;
        const x = f.x + sw, y = f.y - f.stem * o, K = KIND[f.kind];
        g.line(f.x, f.y, x, y, 56, 170, 100);
        g.rosette(x, y, f.r * (.4 + .6 * o), K[0], f.rot, o, K[1], K[2], K[3], K[4]);
      }
      if (g.reduce) return;
      for (let i = 0; i < 2; i++) {
        const bx = W * (.5 + .44 * Math.sin(t * (.19 + i * .07) + i * 2)), by = lerp(hy, H * .8, .5 + .5 * Math.sin(t * .31 + i * 4)) + Math.sin(t * 5 + i) * 1.5;
        g.text(Math.floor(bx) - 1, Math.floor(by / AR), WINGS[Math.floor(mod(t * 9 + i * 2, 4))], i ? 150 : 255, i ? 200 : 190, i ? 255 : 110);
      }
      g.flies(s.flies, t, 255, 240, 150, clamp01((t - 6) / 3));
    }
  });
})();
