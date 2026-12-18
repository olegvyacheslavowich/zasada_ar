'use strict';
/* =====================================================================
   Режим «по внешности»: игроки без меток.
   1) MediaPipe Pose Landmarker находит людей в кадре (до 4 человек).
   2) По точкам плеч, бёдер и колен берём цвета верха и низа одежды
      и строим короткую гистограмму цветов (28 чисел на зону).
   3) При выстреле, если лицо видно крупно, face-api считает
      «отпечаток» лица (128 чисел) и уточняет, кто это.
   Фото никуда не отправляются: другим телефонам уходят только числа.
   ===================================================================== */

const LOOKS_BINS = 28;
const TORSO_HEIGHT_M = 0.5;   // от середины плеч до середины бёдер у взрослого
const SHOULDER_W_M = 0.38;

// Гистограмма: 4 «бесцветных» корзины по яркости + 12 оттенков × 2 яркости
function colorBin(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), v = max / 255, s = max ? (max - min) / max : 0;
  if (s < 0.22 || v < 0.18) return v < 0.18 ? 0 : v < 0.45 ? 1 : v < 0.72 ? 2 : 3;
  let h; const d = max - min;
  if (max === r) h = ((g - b) / d + 6) % 6; else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
  return 4 + Math.min(11, Math.floor(h * 2)) * 2 + (v < 0.55 ? 0 : 1);
}
function bc(p, q) { let s = 0; for (let i = 0; i < LOOKS_BINS; i++) s += Math.sqrt(p[i] * q[i]); return s; } // 1 = одинаково
function inPoly(x, y, pts) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; }
function segDist(x, y, a, b) { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy; let t = l ? ((x - a.x) * dx + (y - a.y) * dy) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - a.x - t * dx, y - a.y - t * dy); }
function polyDist(x, y, pts) { let d = 1e9; for (let i = 0; i < pts.length; i++) d = Math.min(d, segDist(x, y, pts[i], pts[(i + 1) % pts.length])); return d; }
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const round3 = a => a && Array.from(a, v => Math.round(v * 1000) / 1000);

const Looks = {
  ready: false, loading: null, pose: null, faceapi: null, faceReady: false,
  canvas: document.createElement('canvas'), ctx: null, hi: document.createElement('canvas'),
  people: [], lastAt: 0, ts: 0, k: 1, rect: null,

  load() {
    if (this.loading) return this.loading;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.loading = (async () => {
      const vision = await import('./vendor/mediapipe/vision_bundle.mjs');
      const fs = await vision.FilesetResolver.forVisionTasks(new URL('vendor/mediapipe/wasm', location.href).href);
      const opts = delegate => ({
        baseOptions: { modelAssetPath: new URL('models/pose_landmarker_lite.task', location.href).href, delegate },
        runningMode: 'VIDEO', numPoses: 4, minPoseDetectionConfidence: 0.45, minPosePresenceConfidence: 0.45, minTrackingConfidence: 0.45,
      });
      try { this.pose = await vision.PoseLandmarker.createFromOptions(fs, opts('GPU')); }
      catch (e) { this.pose = await vision.PoseLandmarker.createFromOptions(fs, opts('CPU')); }
      this.ready = true;
      this.loadFace().catch(e => console.warn('face-api не загрузился', e));
    })();
    return this.loading;
  },
  async loadFace() {
    const fa = await import('./vendor/face-api/face-api.esm.js');
    await fa.tf.ready();
    const uri = new URL('models/face', location.href).href;
    await Promise.all([fa.nets.tinyFaceDetector.loadFromUri(uri), fa.nets.faceLandmark68TinyNet.loadFromUri(uri), fa.nets.faceRecognitionNet.loadFromUri(uri)]);
    this.faceapi = fa; this.faceReady = true;
  },

  // Кадр видимой части экрана -> canvas (как в режиме меток), затем поиск людей
  detect(video, zoom) {
    if (!this.ready || !video.videoWidth) return;
    const r = this.rect = Vision.visibleRect(video, zoom), W = innerWidth, H = innerHeight;
    const k = this.k = Math.min(1, 480 / Math.max(W, H));
    const dw = Math.round(W * k), dh = Math.round(H * k);
    if (this.canvas.width !== dw || this.canvas.height !== dh) { this.canvas.width = dw; this.canvas.height = dh; }
    this.ctx.drawImage(video, r.x, r.y, r.w, r.h, 0, 0, dw, dh);
    this.ts = Math.max(this.ts + 1, Math.round(performance.now()));
    const res = this.pose.detectForVideo(this.canvas, this.ts);
    const img = this.ctx.getImageData(0, 0, dw, dh);
    this.people = (res.landmarks || []).map(lm => this.describe(lm, img, W, H, r)).filter(Boolean);
    this.lastAt = performance.now();
  },

  describe(lm, img, W, H, r) {
    const P = i => ({ x: lm[i].x * W, y: lm[i].y * H, v: lm[i].visibility ?? 1 });
    const pts = lm.map((p, i) => P(i)).filter(p => p.v > 0.3);
    if (pts.length < 6) return null;
    let x0 = Math.min(...pts.map(p => p.x)), x1 = Math.max(...pts.map(p => p.x)), y0 = Math.min(...pts.map(p => p.y)), y1 = Math.max(...pts.map(p => p.y));
    const padX = (x1 - x0) * 0.15 + 10, padY = (y1 - y0) * 0.08 + 10;
    const box = { x0: x0 - padX, x1: x1 + padX, y0: y0 - padY * 2, y1: y1 + padY };
    const ls = P(11), rs = P(12), lh = P(23), rh = P(24), lk = P(25), rk = P(26), nose = P(0);
    const sample = (points) => {
      const h = new Float32Array(LOOKS_BINS); let n = 0;
      for (const p of points) {
        const x = Math.round(p.x * this.k), y = Math.round(p.y * this.k);
        if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue;
        const i = (y * img.width + x) * 4; h[colorBin(img.data[i], img.data[i + 1], img.data[i + 2])]++; n++;
      }
      if (n < 12) return null;
      for (let i = 0; i < LOOKS_BINS; i++) h[i] /= n;
      return h;
    };
    let torso = null, legs = null, torsoPx = 0, shoulderPx = Math.hypot(ls.x - rs.x, ls.y - rs.y);
    if (ls.v > 0.4 && rs.v > 0.4 && lh.v > 0.3 && rh.v > 0.3) {
      const pts = [];
      for (let a = 0.15; a <= 0.86; a += 0.07) for (let b = 0.12; b <= 0.86; b += 0.07) pts.push(lerp(lerp(ls, rs, a), lerp(lh, rh, a), b));
      torso = sample(pts);
      torsoPx = Math.hypot((ls.x + rs.x - lh.x - rh.x) / 2, (ls.y + rs.y - lh.y - rh.y) / 2);
    }
    if (lk.v > 0.45 && rk.v > 0.45 && lh.v > 0.3 && rh.v > 0.3) {
      const pts = [], w = Math.hypot(lh.x - rh.x, lh.y - rh.y) * 0.12;
      for (const [h, kn] of [[lh, lk], [rh, rk]]) for (let t = 0.15; t <= 0.86; t += 0.06) for (const o of [-w, 0, w]) { const p = lerp(h, kn, t); pts.push({ x: p.x + o, y: p.y }); }
      legs = sample(pts);
    }
    // дистанция: по высоте корпуса, иначе по ширине плеч
    const f = (Math.max(r.vw, r.vh) / 2) / Math.tan(CAM_FOV_LONG_DEG * Math.PI / 360);
    const dist = torsoPx > 10 ? TORSO_HEIGHT_M * f / (torsoPx / r.scale) : shoulderPx > 10 ? SHOULDER_W_M * f / (shoulderPx / r.scale) : 5;
    const head = nose.v > 0.5 && shoulderPx > 0 ? { x: nose.x, y: nose.y, size: Math.max(shoulderPx, torsoPx * 0.8) } : null;
    // Зоны попадания: голова, корпус, руки, ноги (в координатах экрана)
    const body = Math.max(shoulderPx, torsoPx * 0.75, 20), V = q => q.v > 0.4;
    const headPts = [0, 2, 5, 7, 8].map(P).filter(V);
    const parts = { segs: [] };
    if (headPts.length) {
      const hx = headPts.reduce((a, q) => a + q.x, 0) / headPts.length, hy = headPts.reduce((a, q) => a + q.y, 0) / headPts.length;
      const ears = V(P(7)) && V(P(8)) ? Math.hypot(P(7).x - P(8).x, P(7).y - P(8).y) : 0;
      parts.head = { x: hx, y: hy - body * 0.04, r: Math.max(ears * 0.7, body * 0.26) };
    }
    if (V(ls) && V(rs) && lh.v > 0.3 && rh.v > 0.3) parts.torso = [ls, rs, rh, lh];
    else if (V(ls) && V(rs)) parts.torso = [ls, rs, { x: rs.x, y: rs.y + body * 1.2 }, { x: ls.x, y: ls.y + body * 1.2 }];
    const seg = (a, b, w, zone) => { const A = P(a), B = P(b); if (V(A) && V(B)) parts.segs.push({ a: A, b: B, r: body * w, zone }); };
    seg(11, 13, 0.16, 'arm'); seg(13, 15, 0.13, 'arm'); seg(12, 14, 0.16, 'arm'); seg(14, 16, 0.13, 'arm');
    seg(23, 25, 0.22, 'leg'); seg(25, 27, 0.17, 'leg'); seg(24, 26, 0.22, 'leg'); seg(26, 28, 0.17, 'leg');
    return { box, cx: (box.x0 + box.x1) / 2, cy: (box.y0 + box.y1) / 2, torso, legs, dist, head, parts, body };
  },

  // В какую часть тела смотрит прицел (X,Y). tol > 1 — зоны шире (дробовик), < 1 — уже (снайперка)
  zoneAt(p, X, Y, tol = 1) {
    const P = p.parts; if (!P) return null;
    if (P.head && Math.hypot(X - P.head.x, Y - P.head.y) <= P.head.r * tol) return 'head';
    if (P.torso && (inPoly(X, Y, P.torso) || polyDist(X, Y, P.torso) <= p.body * 0.08 * tol)) return 'torso';
    let best = null, bd = 1e9;
    for (const s of P.segs) { const d = segDist(X, Y, s.a, s.b); if (d <= s.r * tol && d < bd) { bd = d; best = s.zone; } }
    return best;
  },
  // Человек под прицелом и часть тела. Если попали в нескольких — ближний (крупнее)
  target(tol = 1) {
    if (performance.now() - this.lastAt > 400) return null;
    const X = innerWidth / 2, Y = innerHeight / 2; let best = null;
    for (const p of this.people) {
      if (X < p.box.x0 - 40 || X > p.box.x1 + 40 || Y < p.box.y0 - 40 || Y > p.box.y1 + 40) continue;
      const zone = this.zoneAt(p, X, Y, tol);
      if (zone && (!best || p.body > best.body)) best = { ...p, zone };
    }
    return best;
  },

  // Отпечаток лица по снимку в полном разрешении камеры (только когда голова крупная)
  async faceOf(person, video) {
    if (!this.faceReady || !person.head || person.head.size < 45) return null;
    const r = this.rect, s = person.head.size * 1.3;
    const sx = r.x + (person.head.x - s / 2) / r.scale, sy = r.y + (person.head.y - s * 0.55) / r.scale, sw = s / r.scale;
    const side = Math.min(320, Math.round(sw)); if (side < 48) return null;
    this.hi.width = this.hi.height = side;
    this.hi.getContext('2d').drawImage(video, sx, sy, sw, sw, 0, 0, side, side);
    const fa = this.faceapi;
    const d = await fa.detectSingleFace(this.hi, new fa.TinyFaceDetectorOptions({ inputSize: 160, scoreThreshold: 0.35 })).withFaceLandmarks(true).withFaceDescriptor();
    return d ? d.descriptor : null;
  },

  // Сравнение с профилями игроков: 0..1
  score(person, profile, face) {
    if (!profile || !profile.samples || !profile.samples.length) return 0;
    let clothes = 0;
    for (const s of profile.samples) {
      let t = person.torso && s.t ? bc(person.torso, s.t) : null, l = person.legs && s.l ? bc(person.legs, s.l) : null;
      const v = t != null && l != null ? t * 0.65 + l * 0.35 : t != null ? t : l != null ? l * 0.8 : 0;
      clothes = Math.max(clothes, v);
    }
    if (face && profile.faces && profile.faces.length) {
      let dmin = 9; for (const f of profile.faces) { let d = 0; for (let i = 0; i < 128; i++) d += (face[i] - f[i]) ** 2; dmin = Math.min(dmin, Math.sqrt(d)); }
      const faceSim = Math.max(0, Math.min(1, 1.25 - dmin * 1.25)); // 0.2 -> 1, 0.6 -> 0.5, 1.0 -> 0
      return clothes * 0.5 + faceSim * 0.5;
    }
    return clothes;
  },
  rank(person, players, face) {
    return players.filter(p => p.profile).map(p => ({ p, s: this.score(person, p.profile, face) })).sort((a, b) => b.s - a.s);
  },
  // Уверенно узнали? Порог и отрыв от второго места
  decide(ranked) {
    const a = ranked[0], b = ranked[1];
    if (!a || a.s < 0.55) return null;
    if (b && a.s - b.s < 0.03) return null;
    return a;
  },

  // Снимок для профиля: человек ближе всего к центру
  async capture(video) {
    this.detect(video, 1);
    const X = innerWidth / 2, Y = innerHeight / 2;
    const p = [...this.people].filter(q => q.torso).sort((a, b) => Math.hypot(a.cx - X, a.cy - Y) - Math.hypot(b.cx - X, b.cy - Y))[0];
    if (!p) return null;
    let face = null; try { face = await this.faceOf(p, video); } catch (e) { console.warn(e); }
    return { sample: { t: round3(p.torso), l: round3(p.legs) }, face: round3(face) };
  },
};
