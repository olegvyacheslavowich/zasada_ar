'use strict';
/* =====================================================================
   Визуал стрельбы: оружие в кадре (рисуется кодом, без картинок),
   отдача, вспышка, трассеры, гильзы, искры, тряска экрана, лук.
   Локальные координаты оружия: ствол смотрит влево (-x), 1 ед. = размер/100.
   ===================================================================== */

const GUNS = {
  // muzzle — дульный срез, port — окно выброса гильзы, kick — отдача назад, rise — подброс ствола (рад)
  osa:    { muzzle: [-62, -6], port: [-8, -12], kick: 9,  rise: 0.20, casing: 'brass', shake: 4,  vib: [20],          tracer: '#ffe08a', draw: drawPistol },
  shkval: { muzzle: [-118, -4], port: [-20, -10], kick: 5, rise: 0.07, casing: 'brass', shake: 2.5, vib: [12],        tracer: '#ffd36b', draw: drawRifle },
  grom:   { muzzle: [-116, -6], port: [-10, -10], kick: 16, rise: 0.32, casing: 'shell', shake: 10, vib: [70, 30, 40], tracer: '#ffb36b', draw: drawShotgun, pellets: 7, casingDelay: 320 },
  igla:   { muzzle: [-140, -4], port: [-14, -12], kick: 14, rise: 0.22, casing: 'brass', shake: 7,  vib: [90],          tracer: '#ffffff', draw: drawSniper, casingDelay: 520 },
  luk:    { muzzle: [-96, 0],  port: null,        kick: 4,  rise: 0.05, casing: null,    shake: 2,  vib: [25],          tracer: null,      draw: drawBow, bow: true },
};

function metal(x, a, b, y0, y1, c0 = '#4a525c', c1 = '#1d2228') {
  const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g;
}
function rr(x, X, Y, W, H, r) { x.beginPath(); x.roundRect ? x.roundRect(X, Y, W, H, r) : x.rect(X, Y, W, H); }

function drawPistol(x) {
  x.fillStyle = metal(x, 0, 0, 0, 50, '#2b3038', '#14171b');                  // рукоять
  x.beginPath(); x.moveTo(-6, 2); x.lineTo(18, 2); x.lineTo(30, 52); x.lineTo(6, 56); x.closePath(); x.fill();
  x.strokeStyle = '#0006'; x.lineWidth = 1; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(4 + i * 3, 14 + i * 6); x.lineTo(22 + i * 1.2, 12 + i * 6); x.stroke(); }
  x.strokeStyle = '#2b3038'; x.lineWidth = 3; x.beginPath(); x.arc(-10, 8, 9, 0, Math.PI); x.stroke();  // скоба
  x.fillStyle = metal(x, 0, 0, -16, 4, '#6d7682', '#2c3239'); rr(x, -64, -16, 90, 18, 3); x.fill();     // затвор
  x.fillStyle = '#0005'; for (let i = 0; i < 5; i++) x.fillRect(8 + i * 3.4, -14, 1.6, 14);
  x.fillStyle = '#ffb020'; x.fillRect(-60, -19, 4, 3); x.fillRect(18, -19, 6, 3);                        // мушка, целик
  x.fillStyle = '#111'; x.fillRect(-12, -14, 14, 5);                                                     // окно
}
function drawRifle(x) {
  x.fillStyle = '#1c2026'; rr(x, -120, -7, 50, 6, 2); x.fill();                                          // ствол
  x.fillStyle = metal(x, 0, 0, -14, 10, '#3f4a3a', '#1f261c'); rr(x, -78, -14, 40, 20, 4); x.fill();      // цевьё
  x.fillStyle = '#000a'; for (let i = 0; i < 4; i++) x.fillRect(-74 + i * 9, -9, 5, 9);
  x.fillStyle = metal(x, 0, 0, -16, 10, '#58616c', '#23282e'); rr(x, -40, -16, 64, 24, 3); x.fill();      // ствольная коробка
  x.fillStyle = '#23282e'; x.fillRect(-36, -22, 52, 6);                                                  // планка
  x.fillStyle = '#ff4d4d'; x.beginPath(); x.arc(-8, -26, 3, 0, 7); x.fill();                             // коллиматор
  x.strokeStyle = '#23282e'; x.lineWidth = 3; x.strokeRect(-16, -32, 18, 10);
  x.fillStyle = '#1a1d22'; x.beginPath(); x.moveTo(-30, 8); x.quadraticCurveTo(-34, 34, -22, 50); x.lineTo(-8, 46); x.quadraticCurveTo(-16, 30, -14, 8); x.fill(); // магазин
  x.fillStyle = '#2b3038'; x.beginPath(); x.moveTo(6, 8); x.lineTo(16, 8); x.lineTo(24, 40); x.lineTo(12, 42); x.fill();     // рукоять
  x.fillStyle = metal(x, 0, 0, -14, 16, '#3a3f46', '#16191d'); x.beginPath(); x.moveTo(24, -12); x.lineTo(80, -8); x.lineTo(84, 18); x.lineTo(24, 6); x.fill(); // приклад
  x.fillStyle = '#111'; x.fillRect(-26, -12, 14, 5);
}
function drawShotgun(x) {
  x.fillStyle = metal(x, 0, 0, -12, 0, '#5a6069', '#262a30'); rr(x, -118, -12, 112, 8, 3); x.fill();    // ствол
  x.fillStyle = '#2c3036'; rr(x, -104, -3, 84, 7, 3); x.fill();                                           // магазин-труба
  x.fillStyle = metal(x, 0, 0, -6, 12, '#7a4a2a', '#3d2412'); rr(x, -86, -6, 36, 16, 5); x.fill();        // цевьё (pump)
  x.strokeStyle = '#0004'; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(-82 + i * 5, -4); x.lineTo(-82 + i * 5, 8); x.stroke(); }
  x.fillStyle = metal(x, 0, 0, -16, 8, '#4d535b', '#1e2226'); rr(x, -8, -16, 34, 22, 3); x.fill();        // коробка
  x.fillStyle = metal(x, 0, 0, -16, 30, '#8a5530', '#3d2412'); x.beginPath(); x.moveTo(24, -12); x.lineTo(90, -2); x.lineTo(92, 26); x.lineTo(30, 12); x.lineTo(20, 40); x.lineTo(8, 38); x.lineTo(16, 6); x.fill(); // приклад
  x.fillStyle = '#ff4d4d'; x.beginPath(); x.arc(-114, -14, 2, 0, 7); x.fill();
}
function drawSniper(x) {
  x.fillStyle = metal(x, 0, 0, -8, 0, '#4b525a', '#1d2125'); rr(x, -142, -8, 110, 7, 2); x.fill();       // длинный ствол
  x.fillStyle = '#16191c'; rr(x, -146, -9, 10, 9, 2); x.fill();                                           // ДТК
  x.fillStyle = metal(x, 0, 0, -12, 14, '#5b6b4e', '#27301f'); x.beginPath(); x.moveTo(-80, -8); x.lineTo(30, -12); x.lineTo(96, -6); x.lineTo(98, 24); x.lineTo(40, 12); x.lineTo(24, 40); x.lineTo(10, 38); x.lineTo(16, 8); x.lineTo(-80, 6); x.fill(); // ложа
  x.fillStyle = metal(x, 0, 0, -38, -22, '#3a3f45', '#111417'); rr(x, -50, -38, 70, 14, 7); x.fill();      // прицел
  x.fillStyle = '#2b3038'; rr(x, -58, -40, 14, 18, 4); x.fill(); rr(x, 14, -39, 12, 16, 4); x.fill();
  x.fillStyle = '#4da3ff88'; x.beginPath(); x.ellipse(-57, -31, 2.5, 6, 0, 0, 7); x.fill();
  x.fillStyle = '#2b3038'; x.fillRect(-30, -24, 6, 10); x.fillRect(4, -24, 6, 10);
  x.strokeStyle = '#8a929c'; x.lineWidth = 3; x.beginPath(); x.moveTo(-4, -8); x.lineTo(4, -20); x.stroke(); // рукоять затвора
  x.beginPath(); x.arc(5, -22, 3, 0, 7); x.fillStyle = '#8a929c'; x.fill();
}
function drawBow(x, drawArg) {
  const draw = Math.max(0, drawArg), pull = draw * 46;                                                       // натяжение тетивы
  const tipT = [-8 + draw * 6, -70 + draw * 6], tipB = [-8 + draw * 6, 70 - draw * 6];
  x.lineCap = 'round';
  x.strokeStyle = metal(x, 0, 0, -70, 70, '#a8743f', '#5c3a1a'); x.lineWidth = 6;    // плечи лука
  x.beginPath(); x.moveTo(tipT[0], tipT[1]); x.quadraticCurveTo(-46 - draw * 8, -36, -30, 0); x.quadraticCurveTo(-46 - draw * 8, 36, tipB[0], tipB[1]); x.stroke();
  x.fillStyle = '#2b1a0c'; rr(x, -36, -12, 12, 24, 4); x.fill();               // рукоять
  x.strokeStyle = '#e8e2d0'; x.lineWidth = 1.4;                                 // тетива
  x.beginPath(); x.moveTo(tipT[0], tipT[1]); x.lineTo(14 + pull, 0); x.lineTo(tipB[0], tipB[1]); x.stroke();
  if (drawArg >= 0) {                                                           // стрела на тетиве
    const tail = 14 + pull, head = -96 + pull * 0.35;
    x.strokeStyle = '#c9a36b'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(tail, 0); x.lineTo(head + 6, 0); x.stroke();
    x.fillStyle = '#9aa3ad'; x.beginPath(); x.moveTo(head - 6, 0); x.lineTo(head + 6, -4); x.lineTo(head + 6, 4); x.fill();
    x.fillStyle = '#ff4d4d'; x.beginPath(); x.moveTo(tail - 2, 0); x.lineTo(tail - 14, -6); x.lineTo(tail - 10, 0); x.lineTo(tail - 14, 6); x.fill();
  }
  x.lineCap = 'butt';
}

const FX = {
  c: null, x: null, W: 0, H: 0, d: 1, t: 0,
  weapon: 'osa', recoil: 0, rise: 0, flash: 0, flashRot: 0, shake: 0, switchT: 1, reloadP: 0,
  bowDraw: 0, arrowReady: true, parts: [], tracers: [], arrows: [], puffs: [],

  init(canvas) { this.c = canvas; this.x = canvas.getContext('2d'); this.resize(); },
  resize() { this.d = devicePixelRatio || 1; this.W = innerWidth; this.H = innerHeight; this.c.width = this.W * this.d; this.c.height = this.H * this.d; },
  setWeapon(w) { if (w !== this.weapon) { this.weapon = w; this.switchT = 0; } },

  // Положение оружия: справа снизу, ствол смотрит в прицел
  pose() {
    const W = this.W, H = this.H, m = Math.min(W, H);
    const S = m * 0.6 * ({ osa: 1, shkval: 0.72, grom: 0.7, igla: 0.62, luk: 0.8 }[this.weapon] || 1), u = S / 100;
    let ox = W - m * 0.3, oy = H - m * 0.05;
    const sw = Math.sin(this.t * 1.3) * u * 1.2, sw2 = Math.cos(this.t * 2.1) * u * 0.8;
    const drop = (1 - this.easeOut(this.switchT)) * S * 0.9 + Math.sin(this.reloadP * Math.PI) * S * 0.35;
    ox += sw; oy += sw2 + drop;
    const cx = W / 2, cy = H / 2;
    let th = Math.atan2(-(cy - oy), -(cx - ox));
    th += this.rise + Math.sin(this.reloadP * Math.PI) * 0.6;
    return { ox, oy, th, u, S };
  },
  easeOut(t) { t = Math.min(1, Math.max(0, t)); return 1 - (1 - t) ** 3; },
  // 3D-модель есть? Тогда дуло и окно выброса берём из неё
  use3D(w) { return !!(window.Gun3D && Gun3D.has(w) && !GUNS[w].bow); },
  muzzleAt(w, p) { const G = GUNS[w]; return (this.use3D(w) && Gun3D.muzzle(w)) || this.toWorld(p, G.muzzle[0], G.muzzle[1]); },
  portAt(w, p) { const G = GUNS[w]; return (this.use3D(w) && Gun3D.port(w)) || this.toWorld(p, G.port[0], G.port[1]); },
  toWorld(p, lx, ly) { const c = Math.cos(p.th), s = Math.sin(p.th); lx = (lx + this.recoil) * p.u; ly *= p.u; return { x: p.ox + lx * c - ly * s, y: p.oy + lx * s + ly * c }; },

  // Выстрел: hit — попали ли (для искр); charge — сила натяжения лука
  fire(w, hit, charge = 1) {
    const G = GUNS[w]; if (!G) return;
    this.recoil += G.kick; this.rise -= G.rise * (0.8 + Math.random() * 0.4); this.shake = Math.max(this.shake, G.shake);
    if (navigator.vibrate) navigator.vibrate(G.vib);
    const p = this.pose(), m = this.muzzleAt(w, p);
    const cx = this.W / 2, cy = this.H / 2;
    if (G.bow) {
      this.arrows.push({ sx: m.x, sy: m.y, t: 0, dur: 0.18 + 0.25 * (1 - charge), hit });
      this.bowDraw = 0; this.arrowReady = false;
      return;
    }
    this.flash = 1; this.flashRot = Math.random() * Math.PI;
    const n = G.pellets || 1, spread = G.pellets ? Math.min(this.W, this.H) * 0.06 : Math.min(this.W, this.H) * 0.008;
    for (let i = 0; i < n; i++) {
      const tx = cx + (Math.random() - 0.5) * spread * 2, ty = cy + (Math.random() - 0.5) * spread * 2;
      this.tracers.push({ sx: m.x, sy: m.y, tx, ty, t: 0, dur: w === 'igla' ? 0.07 : 0.09, col: G.tracer, hit: hit && i === 0 });
    }
    if (G.casing) setTimeout(() => this.casing(G, w), G.casingDelay || 0);
  },
  casing(G, w) {
    const p = this.pose(), e = this.portAt(w, p);
    const big = G.casing === 'shell';
    this.parts.push({ type: G.casing, x: e.x, y: e.y, vx: (180 + Math.random() * 160) * (big ? 0.8 : 1), vy: -(260 + Math.random() * 160), r: Math.random() * 6, vr: (Math.random() - 0.3) * 30, life: 1.4, u: p.u, bounced: 0 });
  },
  impact(x, y, hit) {
    const n = hit ? 14 : 6;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 80 + Math.random() * (hit ? 260 : 120);
      this.parts.push({ type: hit ? 'spark' : 'dust', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: hit ? 0.35 : 0.5, max: hit ? 0.35 : 0.5 });
    }
  },

  scope() {
    const x = this.x, W = this.W, H = this.H, r = Math.min(W, H) * 0.47, cx = W / 2 - this.recoil * 2, cy = H / 2 + this.rise * 120;
    x.save(); x.fillStyle = '#000'; x.beginPath(); x.rect(-20, -20, W + 40, H + 40); x.arc(cx, cy, r, 0, Math.PI * 2, true); x.fill('evenodd');
    const g = x.createRadialGradient(cx, cy, r * 0.75, cx, cy, r); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000c');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
    x.strokeStyle = '#000'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx - r, cy); x.lineTo(cx - 14, cy); x.moveTo(cx + 14, cy); x.lineTo(cx + r, cy); x.moveTo(cx, cy - r); x.lineTo(cx, cy - 14); x.moveTo(cx, cy + 14); x.lineTo(cx, cy + r); x.stroke();
    x.lineWidth = 4; x.beginPath(); x.moveTo(cx - r, cy); x.lineTo(cx - r * 0.55, cy); x.moveTo(cx + r * 0.55, cy); x.lineTo(cx + r, cy); x.moveTo(cx, cy + r * 0.55); x.lineTo(cx, cy + r); x.stroke();
    x.fillStyle = '#ff3b3b'; for (let i = 1; i <= 4; i++) { x.fillRect(cx - 3, cy + i * r * 0.1, 6, 1.5); }
    x.restore();
    if (this.reloadP > 0) { x.fillStyle = `rgba(0,0,0,${Math.sin(this.reloadP * Math.PI) * 0.85})`; x.fillRect(0, 0, W, H); }
  },
  frame(dt, reloadP) {
    if (!this.x) return;
    this.t += dt; this.reloadP = reloadP || 0; this.switchT = Math.min(1, this.switchT + dt * 3.5);
    this.recoil *= Math.exp(-dt * 14); this.rise *= Math.exp(-dt * 9); this.flash = Math.max(0, this.flash - dt * 11); this.shake *= Math.exp(-dt * 12);
    const x = this.x, d = this.d;
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, this.W, this.H);
    const shx = (Math.random() - 0.5) * this.shake, shy = (Math.random() - 0.5) * this.shake;
    x.translate(shx, shy);
    this.shakeXY = [shx, shy];

    // трассеры
    for (const tr of this.tracers) {
      tr.t += dt; const k = Math.min(1, tr.t / tr.dur), k0 = Math.max(0, k - 0.35);
      const ax = tr.sx + (tr.tx - tr.sx) * k0, ay = tr.sy + (tr.ty - tr.sy) * k0, bx = tr.sx + (tr.tx - tr.sx) * k, by = tr.sy + (tr.ty - tr.sy) * k;
      const g = x.createLinearGradient(ax, ay, bx, by); g.addColorStop(0, tr.col + '00'); g.addColorStop(1, tr.col);
      x.strokeStyle = g; x.lineWidth = 3 * (1 - k * 0.7); x.lineCap = 'round'; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
      if (k >= 1 && !tr.done) { tr.done = true; this.impact(tr.tx, tr.ty, tr.hit); }
    }
    this.tracers = this.tracers.filter(t => t.t < t.dur + 0.02);

    // стрелы: летят в прицел, уменьшаясь (уходят вдаль), по небольшой дуге
    for (const a of this.arrows) {
      a.t += dt; const k = Math.min(1, a.t / a.dur), cx = this.W / 2, cy = this.H / 2;
      const px = a.sx + (cx - a.sx) * k, py = a.sy + (cy - a.sy) * k - Math.sin(k * Math.PI) * this.H * 0.06;
      const sc = (1 - k * 0.85) * Math.min(this.W, this.H) / 100 * 0.6, ang = Math.atan2(cy - a.sy, cx - a.sx) - Math.cos(k * Math.PI) * 0.15;
      x.save(); x.translate(px, py); x.rotate(ang); x.scale(sc, sc);
      x.strokeStyle = '#c9a36b'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(-60, 0); x.lineTo(0, 0); x.stroke();
      x.fillStyle = '#9aa3ad'; x.beginPath(); x.moveTo(8, 0); x.lineTo(-4, -4); x.lineTo(-4, 4); x.fill();
      x.fillStyle = '#ff4d4d'; x.beginPath(); x.moveTo(-58, 0); x.lineTo(-70, -6); x.lineTo(-66, 0); x.lineTo(-70, 6); x.fill();
      x.restore();
      if (k >= 1 && !a.done) { a.done = true; this.impact(cx, cy, a.hit); }
    }
    this.arrows = this.arrows.filter(a => a.t < a.dur + 0.02);

    // частицы: гильзы, искры, пыль
    for (const p of this.parts) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.type === 'brass' || p.type === 'shell') {
        p.vy += 1400 * dt; p.r += p.vr * dt;
        if (p.y > this.H - 12 && p.vy > 0 && p.bounced < 2) { p.vy *= -0.35; p.vx *= 0.6; p.bounced++; }
        const w = (p.type === 'shell' ? 13 : 7) * p.u, h = (p.type === 'shell' ? 5 : 2.6) * p.u;
        x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.globalAlpha = Math.min(1, p.life * 3);
        if (p.type === 'shell') { x.fillStyle = '#c0392b'; x.fillRect(-w / 2, -h / 2, w * 0.7, h); x.fillStyle = '#d4a84a'; x.fillRect(w * 0.2, -h / 2, w * 0.3, h); }
        else { const g = x.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#ffe39a'); g.addColorStop(1, '#a8761c'); x.fillStyle = g; x.fillRect(-w / 2, -h / 2, w, h); }
        x.restore(); x.globalAlpha = 1;
      } else {
        p.vx *= 0.9; p.vy = p.vy * 0.9 + (p.type === 'dust' ? -20 : 300) * dt;
        const a = Math.max(0, p.life / p.max);
        x.fillStyle = p.type === 'spark' ? `rgba(255,${180 + Math.random() * 60 | 0},80,${a})` : `rgba(200,200,200,${a * 0.5})`;
        x.beginPath(); x.arc(p.x, p.y, p.type === 'spark' ? 2.2 : 5 * (1.5 - a), 0, 7); x.fill();
      }
    }
    this.parts = this.parts.filter(p => p.life > 0);

    // оружие (у снайперки вместо оружия — вид через прицел)
    const G = GUNS[this.weapon]; if (!G) return;
    const three = this.use3D(this.weapon);
    if (window.Gun3D) Gun3D.render(this, this.weapon, !three || this.weapon === 'igla');
    if (this.weapon === 'igla') return this.scope();
    const p = this.pose();
    if (!three) {
      x.save(); x.translate(p.ox, p.oy); x.rotate(p.th); x.translate(this.recoil * p.u, 0); x.scale(p.u, p.u);
      x.shadowColor = '#000a'; x.shadowBlur = 14; x.shadowOffsetY = 6;
      G.draw(x, G.bow ? (this.arrowReady && this.reloadP === 0 ? this.bowDraw : -1) : 0);
      x.restore();
    }

    // вспышка у дула
    if (this.flash > 0 && !G.bow) {
      const m = this.muzzleAt(this.weapon, p), r = p.u * (this.weapon === 'grom' ? 30 : 20) * (0.6 + this.flash * 0.6) * (three ? 1.4 : 1);
      const g = x.createRadialGradient(m.x, m.y, 0, m.x, m.y, r * 1.6); g.addColorStop(0, `rgba(255,250,220,${this.flash})`); g.addColorStop(0.4, `rgba(255,190,80,${this.flash * 0.8})`); g.addColorStop(1, 'rgba(255,120,0,0)');
      x.fillStyle = g; x.beginPath(); x.arc(m.x, m.y, r * 1.6, 0, 7); x.fill();
      x.save(); x.translate(m.x, m.y); x.rotate(this.flashRot); x.fillStyle = `rgba(255,240,200,${this.flash})`; x.beginPath();
      for (let i = 0; i < 10; i++) { const rr2 = i % 2 ? r * 0.35 : r * (0.8 + Math.random() * 0.5), a = i / 10 * Math.PI * 2; x.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
      x.fill(); x.restore();
    }
  },
};
