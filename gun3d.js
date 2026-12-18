// 3D-оружие в кадре (three.js + модели Quaternius CC0). Анимацию (отдача, подброс, перезарядка,
// смена, покачивание) берём из состояния FX, чтобы 2D-эффекты (вспышка, трассеры, гильзы) совпадали.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from './vendor/three/addons/environments/RoomEnvironment.js';

const CFG = {   // pos — положение рукояти относительно камеры (м), yaw — доворот ствола к прицелу
  osa:    { file: 'Pistol_1',       pos: [0.15, -0.14, -0.50], yaw: 0.12, kickZ: 0.05, rise: 0.9 },
  shkval: { file: 'AssaultRifle_3', pos: [0.17, -0.16, -0.44], yaw: 0.10, kickZ: 0.03, rise: 0.5 },
  grom:   { file: 'Shotgun_1',      pos: [0.17, -0.16, -0.40], yaw: 0.10, kickZ: 0.08, rise: 0.9 },
  igla:   { file: 'SniperRifle_1',  pos: [0.17, -0.16, -0.36], yaw: 0.09, kickZ: 0.06, rise: 0.7 },
};

const Gun3D = {
  ready: false, guns: {}, current: null,
  async init(canvas) {
    const low = typeof LOW_END !== 'undefined' && LOW_END;
    const r = this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !low, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace; if (!low) { r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1; }
    this.scene = new THREE.Scene();
    this.scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    const key = new THREE.DirectionalLight(0xfff2dd, 2.2); key.position.set(-1, 2, 1.5); this.scene.add(key);
    this.scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x3a3226, 0.8));
    this.cam = new THREE.PerspectiveCamera(50, 1, 0.01, 10);
    this.resize();
    const loader = new GLTFLoader();
    await Promise.all(Object.entries(CFG).map(async ([k, c]) => {
      const g = await loader.loadAsync(new URL(`models/guns/${c.file}.glb`, location.href).href);
      const model = g.scene;
      model.traverse(o => { if (o.isMesh && o.material) { o.material.metalness = Math.max(o.material.metalness ?? 0, 0.35); o.material.roughness = Math.min(o.material.roughness ?? 1, 0.55); } });
      const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3());
      // дуло: среднее точек у самого переднего края (ствол смотрит в -Z)
      const v = new THREE.Vector3(), acc = new THREE.Vector3(); let n = 0;
      model.updateMatrixWorld(true);
      model.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.z < box.min.z + 0.015) { acc.add(v); n++; } } });
      const muzzle = new THREE.Object3D(); muzzle.position.copy(n ? acc.divideScalar(n) : new THREE.Vector3(0, box.max.y - size.y * 0.2, box.min.z));
      const port = new THREE.Object3D(); port.position.set(box.max.x, box.max.y - size.y * 0.25, box.min.z + size.z * 0.62);
      const holder = new THREE.Group(); holder.add(model, muzzle, port); holder.visible = false;
      this.scene.add(holder);
      this.guns[k] = { holder, muzzle, port, cfg: c };
    }));
    this.ready = true;
  },
  resize() {
    if (!this.r) return;
    this.r.setPixelRatio(typeof DPR === 'function' ? DPR() : 1); this.r.setSize(innerWidth, innerHeight, false);
    this.cam.aspect = innerWidth / innerHeight;
    this.cam.fov = innerWidth > innerHeight ? 50 : 70; this.cam.updateProjectionMatrix();
  },
  has(w) { return this.ready && !!this.guns[w]; },
  toScreen(obj) {
    const v = obj.getWorldPosition(new THREE.Vector3()).project(this.cam);
    return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight };
  },
  // fx — объект FX: recoil (ед.), rise (рад, <0 — ствол вверх), switchT 0..1, reloadP 0..1, t — время, shakeXY
  render(fx, weapon, hidden) {
    if (!this.ready) return;
    for (const [k, g] of Object.entries(this.guns)) g.holder.visible = k === weapon && !hidden;
    const g = this.guns[weapon];
    if (!g || hidden) { this.r.clear(); return; }
    const c = g.cfg, h = g.holder;
    const sway = [Math.sin(fx.t * 1.3) * 0.004, Math.cos(fx.t * 2.1) * 0.003];
    const drop = (1 - fx.easeOut(fx.switchT)) * 0.25 + Math.sin(fx.reloadP * Math.PI) * 0.12;
    h.position.set(c.pos[0] + sway[0], c.pos[1] + sway[1] - drop, c.pos[2] + fx.recoil * c.kickZ * 0.1);
    h.rotation.set(-fx.rise * c.rise - Math.sin(fx.reloadP * Math.PI) * 0.7, c.yaw, Math.sin(fx.reloadP * Math.PI) * 0.5);
    this.cam.position.set((fx.shakeXY?.[0] || 0) * 0.0008, (fx.shakeXY?.[1] || 0) * -0.0008, 0);
    this.r.render(this.scene, this.cam);
    g.muzzleScreen = this.toScreen(g.muzzle); g.portScreen = this.toScreen(g.port);
  },
  muzzle(w) { return this.guns[w]?.muzzleScreen; },
  port(w) { return this.guns[w]?.portScreen; },
};

window.Gun3D = Gun3D;
const canvas = document.getElementById('gun3d');
Gun3D.init(canvas).catch(e => { console.warn('3D-оружие не загрузилось, рисую 2D', e); Gun3D.ready = false; });
addEventListener('resize', () => Gun3D.resize());
