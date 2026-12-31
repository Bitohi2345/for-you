/* Letters in text: the shared engine.
   Every scene is drawn into a grid of small characters on a canvas. A scene is an
   object { id, title, blurb, theme, build(g), draw(g, state, t, dt) } registered with
   ASCII.add(). Distances are measured in cell widths: the grid is g.W wide and g.H
   tall, and a cell is g.AR times taller than it is wide. */
(function () {
  'use strict';

  const PI = Math.PI, TAU = PI * 2;
  const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const lerp = (a, b, t) => a + (b - a) * t;
  const mod = (a, n) => ((a % n) + n) % n;
  const smooth = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const easeOut = x => 1 - Math.pow(1 - clamp01(x), 3);
  const easeInOut = x => { x = clamp01(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const easeBack = x => { x = clamp01(x); const c = 1.25; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  // a repeatable random number for a pair of whole numbers
  function hash(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
  }
  function fbm(x, y, oct) {
    let a = .5, s = 0, n = 0;
    for (let i = 0; i < (oct || 4); i++) { s += a * noise(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; }
    return s / n;
  }
  // which stroke character follows a direction on screen (y points down)
  function dirChar(a) {
    const deg = mod(a, PI) * 180 / PI;
    if (deg < 22 || deg >= 158) return 45;   // -
    if (deg < 68) return 92;                 // \
    if (deg < 112) return 124;               // |
    return 47;                               // /
  }
  // the breeze comes and goes: 0 is still air, 1 is a gust
  const wind = t => clamp01(.45 + .4 * Math.sin(t * .31) + .25 * Math.sin(t * .83 + 1.3));

  const PETAL = " .'^:~vcoO0@";
  const LEAF = ".,:;=+*";
  const SOFT = " .:-=+*#%@";
  const NONE = {};
  const GLYPH = []; for (let i = 0; i < 128; i++) GLYPH[i] = String.fromCharCode(i);
  const BIRD = ['\\_/', '-v-', '/^\\'];

  const scenes = [];
  const byId = {};
  // scenes registered after `ASCII.group = 'Name'` are listed under that heading in the gallery
  function add(def) { def.group = def.group || window.ASCII.group || ''; scenes.push(def); byId[def.id] = def; }

  function mount(stage, def, opts) {
    opts = opts || {};
    const reduce = opts.reduce != null ? opts.reduce : matchMedia('(prefers-reduced-motion: reduce)').matches;
    const glow = document.createElement('canvas'), canvas = document.createElement('canvas');
    glow.className = 'ascii-glow'; glow.setAttribute('aria-hidden', 'true');
    canvas.className = 'ascii-canvas'; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', def.alt || def.title);
    stage.append(glow, canvas);
    const ctx = canvas.getContext('2d'), gctx = glow.getContext('2d');

    let AR = 1.9, cols = 0, rows = 0, cwD = 0, chD = 0, stW = 0, stH = 0;
    let CH, CR, CG, CB, PCH, PKEY, state = null;
    const styles = new Map();
    const g = { cols: 0, rows: 0, AR, W: 0, H: 0, reduce };

    function put(c, r, code, R, G, B) {
      if (c < 0 || r < 0 || c >= cols || r >= rows) return;
      const i = r * cols + c;
      CH[i] = code; CR[i] = R; CG[i] = G; CB[i] = B;
    }
    g.put = put;
    g.dot = (x, y, code, R, G, B) => put(Math.floor(x), Math.floor(y / AR), code, R, G, B);
    g.ch = (ramp, v) => ramp.charCodeAt(Math.max(0, Math.min(ramp.length - 1, Math.floor(v * ramp.length))));
    g.text = (c, r, str, R, G, B) => { for (let i = 0; i < str.length; i++) if (str[i] !== ' ') put(c + i, r, str.charCodeAt(i), R, G, B); };

    // a small picture made of lines of text; a space is see-through, a backtick is a solid blank,
    // and any character listed in `hi` takes the second colour (lit windows, lamps)
    g.sprite = (c, r, lines, R, G, B, hi, hR, hG, hB) => {
      for (let i = 0; i < lines.length; i++) {
        const ln = lines[i];
        for (let j = 0; j < ln.length; j++) {
          const k = ln[j];
          if (k === ' ') continue;
          if (k === '`') put(c + j, r + i, 32, 0, 0, 0);
          else if (hi && hi.indexOf(k) >= 0) put(c + j, r + i, ln.charCodeAt(j), hR, hG, hB);
          else put(c + j, r + i, ln.charCodeAt(j), R, G, B);
        }
      }
    };

    g.line = (x0, y0, x1, y1, R, G, B, code) => {
      const dx = x1 - x0, dy = y1 - y0, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy) / AR) * 1.25));
      const k = code || dirChar(Math.atan2(dy, dx));
      for (let i = 0; i <= n; i++) put(Math.floor(x0 + dx * i / n), Math.floor((y0 + dy * i / n) / AR), k, R, G, B);
    };

    // a point on a curve p = [x0, y0, controlX, controlY, x1, y1]
    g.bez = (p, t, out) => {
      const u = 1 - t;
      out.x = u * u * p[0] + 2 * u * t * p[2] + t * t * p[4];
      out.y = u * u * p[1] + 2 * u * t * p[3] + t * t * p[5];
      out.a = Math.atan2(2 * u * (p[3] - p[1]) + 2 * t * (p[5] - p[3]), 2 * u * (p[2] - p[0]) + 2 * t * (p[4] - p[2]));
      return out;
    };
    const Q = { x: 0, y: 0, a: 0 };
    // draw the curve from a to b (0..1), shifted by (ox, oy); sway(y) may bend it sideways
    g.curve = (p, a, b, R, G, B, ox, oy, sway) => {
      const n = Math.ceil((Math.hypot(p[2] - p[0], p[3] - p[1]) + Math.hypot(p[4] - p[2], p[5] - p[3])) * 1.3) || 1;
      ox = ox || 0; oy = oy || 0;
      for (let i = Math.ceil(a * n); i <= b * n; i++) {
        g.bez(p, i / n, Q);
        put(Math.floor(Q.x + ox + (sway ? sway(Q.y) : 0)), Math.floor((Q.y + oy) / AR), dirChar(Q.a), R, G, B);
      }
    };

    // a shaded ball or oval, lit from the upper left
    g.blob = (x, y, rx, ry, ramp, R, G, B, gain, tex) => {
      const c0 = Math.floor(x - rx), c1 = Math.floor(x + rx), r0 = Math.floor((y - ry) / AR), r1 = Math.floor((y + ry) / AR);
      gain = gain || 1;
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const dx = (c + .5 - x) / rx;
          let sum = 0, hit = 0;
          for (let k = 0; k < 2; k++) {
            const dy = ((r + .28 + k * .44) * AR - y) / ry, q = dx * dx + dy * dy;
            if (q > 1) continue;
            hit++; sum += clamp01(.3 + .7 * (-dx * .42 - dy * .5 + Math.sqrt(1 - q) * .72));
          }
          if (!hit) continue;
          let I = sum / 2 * gain;
          if (tex) I *= .72 + .5 * hash(c * 7 + tex, r * 13);
          I = clamp01(I);
          const m = .32 + .85 * I;
          put(c, r, g.ch(ramp, I * .999), R * m, G * m, B * m);
        }
      }
    };

    // a flower seen face-on: n petals around a centre. open runs 0 (bud) to 1.
    // o: { ramp, sq (squash top to bottom), pd, pa, pw (petal reach, length, width), cs (centre size),
    //      cc (centre character), cR cG cB (centre colour), gain, gap (false: no dark line between petals) }
    g.rosette = (x, y, r, n, rot, open, R, G, B, o) => {
      o = o || NONE;
      const oc = clamp01(open), sq = o.sq || 1, seg = TAU / n, pd = (o.pd || .54) * oc, pa = o.pa || .48;
      const pw = o.pw || Math.min(.48, Math.tan(seg / 2) * .62), cs = (o.cs == null ? .18 : o.cs) * oc;
      const gain = o.gain || 1, ramp = o.ramp || PETAL, last = ramp.length - 1;
      const ext = r * 1.15, c0 = Math.floor(x - ext), c1 = Math.floor(x + ext);
      const r0 = Math.floor((y - ext * sq) / AR), r1 = Math.floor((y + ext * sq) / AR);
      for (let rr = r0; rr <= r1; rr++) {
        for (let c = c0; c <= c1; c++) {
          const u = c + .5 - x;
          let sum = 0, hit = 0, centre = 0;
          for (let k = 0; k < 2; k++) {
            const v = ((rr + .28 + k * .44) * AR - y) / sq, rad = Math.hypot(u, v) / r;
            if (rad > 1.15) continue;
            if (rad < cs) { hit++; centre++; sum += 1; continue; }
            const a = mod(Math.atan2(v, u) - rot + seg / 2, seg) - seg / 2;
            const d = Math.hypot((rad * Math.cos(a) - pd) / pa, (rad * Math.sin(a)) / pw);
            if (d > (o.gap === false ? 1 : 1.1)) continue;
            hit++;
            sum += d > 1 ? .04 : (.45 + .55 * smooth((rad - .1) / .6)) * (1 - .38 * d * d * d);
          }
          if (!hit) continue;
          if (centre === 2 && o.cR != null) { put(c, rr, o.cc || 42, o.cR, o.cG, o.cB); continue; }
          const I = sum / 2 * gain, m = .42 + .9 * I, hi = I > .7 ? (I - .7) * 300 : 0;
          put(c, rr, ramp.charCodeAt(Math.max(0, Math.min(last, Math.floor(I * (last + 5))))), R * m + hi, G * m + hi, B * m + hi);
        }
      }
    };

    // one petal or leaf growing from (bx, by) along an angle: L long, Wd half as wide at its widest.
    // o: { p (below 1 widest near the base, above 1 widest near the tip), ramp, rib (draw a midrib),
    //      veins, saw (toothed edge), rim (false for no dark outline), base (brightness) }
    g.petal = (bx, by, ang, L, Wd, R, G, B, o) => {
      o = o || NONE;
      if (L < .6) return;
      const p = o.p || .8, ramp = o.ramp || PETAL, last = ramp.length - 1, rim = o.rim !== false, base = o.base == null ? .42 : o.base;
      const dx = Math.cos(ang), dy = Math.sin(ang), tx = bx + dx * L, ty = by + dy * L;
      const c0 = Math.floor(Math.min(bx, tx) - Wd - 1), c1 = Math.ceil(Math.max(bx, tx) + Wd + 1);
      const r0 = Math.floor((Math.min(by, ty) - Wd - 1) / AR), r1 = Math.ceil((Math.max(by, ty) + Wd + 1) / AR);
      const ribCh = dirChar(ang), per = Math.max(2.6, L / 6.5);
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const px = c + .5 - bx, py = (r + .5) * AR - by;
          const s = (px * dx + py * dy) / L;
          if (s < 0 || s > 1) continue;
          const q = -px * dy + py * dx, aq = Math.abs(q);
          let w = Wd * Math.pow(Math.sin(PI * Math.pow(s, p)), .7);
          if (o.saw) w *= .9 + .14 * Math.abs(((s * o.saw) % 1) - .5) * 2;
          if (aq > w) continue;
          const qn = aq / (w + .001);
          if (rim && qn > .84 && w > 1.2) { put(c, r, 32, 0, 0, 0); continue; }
          let I = base + .3 * s + (q < 0 ? .12 : -.06) - .22 * qn * qn, code = 0;
          if (o.rib && aq < .75 && s < .95) { code = ribCh; I += .34; }
          else if (o.veins) {
            const along = mod(s * L - aq * .9, per);
            if (along < 1.15 && qn > .08) { code = dirChar(ang + (q > 0 ? .95 : -.95)); I += .2; }
          }
          I = clamp01(I);
          if (!code) code = ramp.charCodeAt(Math.min(last, Math.floor(I * (last + 1))));
          const m = .36 + .86 * I;
          put(c, r, code, R * m, G * m, B * m);
        }
      }
    };

    // a line of hills or mountains: yFn(c) gives the top at each column. Everything below is
    // blanked (so stars do not show through) and dotted with a sparse texture.
    g.ridge = (yFn, R, G, B, seed, fill, tex, yEnd) => {
      tex = tex || ".:'";
      let prev = yFn(-1);
      const rEnd = yEnd == null ? rows - 1 : Math.min(rows - 1, Math.floor(yEnd / AR));
      for (let c = 0; c < cols; c++) {
        const y = yFn(c), next = yFn(c + 1), r0 = Math.floor(y / AR), slope = (next - prev) / 2;
        put(c, r0, slope < -.62 ? 47 : slope > .62 ? 92 : (y / AR - r0 < .5 ? 45 : 95), R, G, B);
        for (let r = r0 + 1; r <= rEnd; r++) {
          const h = hash(c + seed * 131, r * 7 + seed);
          if (h < fill) put(c, r, tex.charCodeAt((h * 9973 | 0) % tex.length), R * .42, G * .42, B * .42);
          else put(c, r, 32, 0, 0, 0);
        }
        prev = y;
      }
    };

    // a fir tree standing on yb, h tall
    g.pine = (x, yb, h, R, G, B) => {
      const rb = Math.floor(yb / AR), n = Math.max(3, Math.round(h / AR)), cx = Math.floor(x);
      for (let i = 0; i < n; i++) {
        const r = rb - n + 1 + i;
        if (i === n - 1) { put(cx, r, 124, R * .6, G * .45, B * .4); continue; }
        const hw = Math.floor(.5 + i * .4 + (i % 3) * .6);
        if (hw === 0) { put(cx, r, 94, R, G, B); continue; }
        for (let k = -hw; k <= hw; k++) {
          const m = k < 0 ? 1 : .62;
          put(cx + k, r, k === -hw ? 47 : k === hw ? 92 : hash(cx + k, r) < .5 ? 94 : 42, R * m, G * m, B * m);
        }
      }
    };

    // drifting cloud bank between y0 and y1. o: { speed, scale, cover, seed, R, G, B }
    g.clouds = (y0, y1, t, o) => {
      const sp = o.speed == null ? 1 : o.speed, sc = o.scale || 1, cov = o.cover == null ? .5 : o.cover, sd = o.seed || 0;
      const r0 = Math.max(0, Math.floor(y0 / AR)), r1 = Math.min(rows - 1, Math.floor(y1 / AR)), mid = (y0 + y1) / 2, half = (y1 - y0) / 2;
      for (let r = r0; r <= r1; r++) {
        const y = (r + .5) * AR, yy = (y - mid) / half;
        const shape = .26 * (1 - yy * yy) - (yy > .45 ? (yy - .45) * .9 : 0);      // billowing tops, flat bases
        for (let c = 0; c < cols; c++) {
          const x = (c + .5 - t * sp) * .034 / sc + sd, v = y * .075 / sc + sd * 1.7;
          const d = fbm(x, v, 4) + cov - .5 + shape;
          if (d < .6) continue;
          const D = clamp01((d - .6) * 5);
          const lit = clamp01(.5 + (d - (fbm(x - .07 / sc, v - .19 / sc, 4) + cov - .5 + shape)) * 9);
          const I = clamp01(.2 + .8 * D * (.45 + .55 * lit)), m = .3 + .8 * lit * (.5 + .5 * D);
          put(c, r, g.ch(SOFT, I * .999), o.R * m, o.G * m, lerp(o.B, 255, .25) * Math.min(1, m + .12));
        }
      }
    };

    g.makeStars = (n, seed, y1) => {
      const rnd = rng(seed), out = [];
      for (let i = 0; i < n; i++) out.push({ c: Math.floor(rnd() * cols), r: Math.floor(rnd() * y1 / AR), ph: rnd() * TAU, sp: .5 + rnd() * 1.6, code: [46, 46, 39, 43, 42, 46][Math.floor(rnd() * 6)], b: .3 + rnd() * .7 });
      return out;
    };
    g.stars = (list, t, R, G, B, a) => {
      a = a == null ? 1 : a;
      for (const s of list) {
        const b = a * s.b * (reduce ? .7 : .3 + .7 * (.5 + .5 * Math.sin(t * s.sp + s.ph)));
        put(s.c, s.r, s.code, R * b, G * b, B * b);
      }
    };

    // n things carried on the air: cb(x, y, i, phase) is called for each one, every frame
    g.drift = (n, seed, t, vx, vy, amp, cb) => {
      const Ww = cols + 8, Hh = g.H + 8;
      for (let i = 0; i < n; i++) {
        const a = hash(i, seed), b = hash(i, seed + 1), k = hash(i, seed + 2), ph = k * TAU;
        const x = mod(a * Ww + vx * (.6 + .8 * k) * t + Math.sin(t * (.7 + k) + ph) * amp, Ww) - 4;
        const y = mod(b * Hh + vy * (.6 + .8 * a) * t + Math.cos(t * (.5 + b) + ph) * amp * .5, Hh) - 4;
        cb(x, y, i, ph);
      }
    };

    g.makeFlies = (n, seed, x0, x1, y0, y1) => {
      const rnd = rng(seed), out = [];
      for (let i = 0; i < n; i++) out.push({ x: lerp(x0, x1, rnd()), y: lerp(y0, y1, rnd()), ax: 3 + rnd() * 6, ay: 1.5 + rnd() * 3, sp: .25 + rnd() * .35, ph: rnd() * TAU });
      return out;
    };
    g.flies = (list, t, R, G, B, a) => {
      a = a == null ? 1 : a;
      if (a <= 0) return;
      for (const f of list) {
        const tt = reduce ? f.ph : t;
        const x = f.x + Math.sin(tt * f.sp + f.ph) * f.ax + Math.sin(tt * f.sp * .37 + f.ph * 2) * f.ax * .6;
        const y = f.y + Math.cos(tt * f.sp * .8 + f.ph) * f.ay;
        const b = a * (.18 + .82 * Math.pow(Math.max(0, Math.sin(tt * (1.1 + f.sp) + f.ph * 3)), 2));
        put(Math.floor(x), Math.floor(y / AR), b > .5 ? 42 : 46, R * b, G * b, B * b);
      }
    };

    // a few birds crossing between y0 and y1
    g.birds = (n, seed, t, y0, y1, R, G, B) => {
      for (let i = 0; i < n; i++) {
        const a = hash(i, seed), b = hash(i, seed + 5), v = 3 + 4 * a;
        const x = mod(a * 300 + v * t, cols + 12) - 6, y = lerp(y0, y1, b) + Math.sin(t * .6 + a * 9) * 2;
        g.text(Math.floor(x), Math.floor(y / AR), BIRD[Math.floor(mod(t * 5 + a * 7, 3))], R, G, B);
      }
    };

    // the ground line with a few tufts of grass on it
    g.turf = (t, R, G, B, gR, gG, gB) => {
      const a = clamp01(t / .8);
      for (let c = 0; c < cols; c++) {
        const v = hash(c, 901), u = hash(c, 902);
        put(c, rows - 1, v < .7 ? 95 : v < .82 ? 46 : v < .92 ? 44 : 34, R * a, G * a, B * a);
        if (u < .12) put(c, rows - 2, u < .05 ? 34 : u < .09 ? 44 : 118, gR * a, gG * a, gB * a);
      }
    };

    /* ---------- painting the grid ---------- */
    function frame(t, dt) {
      CH.fill(32);
      def.draw(g, state, t, dt);
      let last = -1, changed = 0;
      const n = cols * rows;
      for (let i = 0; i < n; i++) {
        const code = CH[i];
        if (code <= 32 || code > 126) {
          if (PCH[i] > 32) { ctx.clearRect((i % cols) * cwD, ((i / cols) | 0) * chD, cwD, chD); PCH[i] = 32; changed++; }
          continue;
        }
        const key = (CR[i] >> 2) << 12 | (CG[i] >> 2) << 6 | (CB[i] >> 2);
        if (code === PCH[i] && key === PKEY[i]) continue;
        const c = i % cols, r = (i / cols) | 0;
        ctx.clearRect(c * cwD, r * chD, cwD, chD);
        if (key !== last) {
          let s = styles.get(key);
          if (!s) { s = `rgb(${(CR[i] >> 2) << 2},${(CG[i] >> 2) << 2},${(CB[i] >> 2) << 2})`; styles.set(key, s); }
          ctx.fillStyle = s; last = key;
        }
        ctx.fillText(GLYPH[code], (c + .5) * cwD, (r + .5) * chD);
        PCH[i] = code; PKEY[i] = key; changed++;
      }
      if (changed) {
        gctx.clearRect(0, 0, glow.width, glow.height);
        gctx.drawImage(canvas, 0, 0, glow.width, glow.height);
      }
    }

    // cells are a whole number of device pixels, so repainting one never smudges its neighbours
    function resize() {
      const r = stage.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return false;
      stW = r.width; stH = r.height;
      const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 3, Math.sqrt(3.4e6 / (stW * stH))));
      const want = opts.cols || Math.max(110, Math.min(180, Math.round(stW / lerp(3.4, 4.6, clamp01((stW - 430) / 400)))));
      cwD = Math.max(2, Math.round(stW * dpr / want));
      chD = Math.round(cwD * 1.9); AR = chD / cwD;
      cols = Math.floor(stW * dpr / cwD);
      rows = Math.max(12, Math.floor(stH * dpr / chD));
      canvas.width = cols * cwD; canvas.height = rows * chD;
      const w = canvas.width / dpr, h = canvas.height / dpr;
      for (const el of [canvas, glow]) {
        el.style.width = w + 'px'; el.style.height = h + 'px';
        el.style.left = (stW - w) / 2 + 'px'; el.style.top = (stH - h) + 'px';
      }
      glow.width = Math.max(1, Math.round(w / 2)); glow.height = Math.max(1, Math.round(h / 2));
      ctx.font = `500 ${(cwD * 1.56).toFixed(2)}px "DM Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const n = cols * rows;
      CH = new Uint8Array(n); CR = new Uint8ClampedArray(n); CG = new Uint8ClampedArray(n); CB = new Uint8ClampedArray(n);
      PCH = new Uint8Array(n).fill(32); PKEY = new Int32Array(n);
      g.cols = cols; g.rows = rows; g.AR = AR; g.W = cols; g.H = rows * AR;
      state = def.build(g);
      return true;
    }

    /* ---------- the clock ---------- */
    const END = 60, gap = 1000 / (opts.fps || 30) - 3, offset = (opts.offset || 0) * 1000;
    let t0 = 0, lastNow = 0, running = false, awake = true, ready = false;

    function tick(now) {
      if (!running) return;
      requestAnimationFrame(tick);
      if (!awake || document.hidden) { t0 += now - lastNow; lastNow = now; return; }
      if (now - lastNow < gap) return;
      const dt = Math.min(.1, (now - lastNow) / 1000);
      lastNow = now;
      frame((now - t0) / 1000, dt);
    }
    function play() {
      if (!resize()) return false;
      ready = true;
      if (reduce) { frame(END, 0); return true; }
      lastNow = performance.now(); t0 = lastNow - offset;
      frame(offset / 1000, 0);
      if (!running) { running = true; requestAnimationFrame(tick); }
      return true;
    }

    let rz = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(rz);
      rz = requestAnimationFrame(() => {
        const r = stage.getBoundingClientRect();
        if (!ready || (Math.abs(r.width - stW) < 1 && Math.abs(r.height - stH) < 1)) return;
        const keep = performance.now() - t0;
        if (resize()) { if (reduce) frame(END, 0); else t0 = performance.now() - keep; }
      });
    });
    ro.observe(stage);

    return {
      play,
      get ready() { return ready; },
      wake(on) { awake = on; },
      destroy() { running = false; ro.disconnect(); glow.remove(); canvas.remove(); }
    };
  }

  window.ASCII = { group: '', add, mount, scenes, byId, PI, TAU, clamp01, lerp, mod, smooth, easeOut, easeInOut, easeBack, rng, hash, noise, fbm, dirChar, wind, PETAL, LEAF, SOFT };
})();
