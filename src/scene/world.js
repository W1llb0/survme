// Атмосферная 3D-сцена: небо, день/ночь, погода, руины, лагерь, локации.
import * as THREE from 'three';

const GLSL_NOISE = /* glsl */ `
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float hash13(vec3 p3){ p3 = fract(p3 * .1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash12(i), hash12(i+vec2(1,0)), u.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<5;i++){ v += a*vnoise(p); p = p*2.03 + 17.1; a *= 0.5; } return v; }
`;

// ---------- палитры времени суток ----------
const KEYS = [
  { h: 0, top: '#03050b', hor: '#0d1322', sun: '#6a7cff', sunI: 0.12, hemi: 0.18, fog: '#0b101b', amb: '#1a2340' },
  { h: 5, top: '#0a0e1c', hor: '#2a2438', sun: '#8b7cff', sunI: 0.15, hemi: 0.22, fog: '#1a1a28', amb: '#262840' },
  { h: 6.5, top: '#28314d', hor: '#e2774f', sun: '#ff9a62', sunI: 0.9, hemi: 0.45, fog: '#5b4442', amb: '#6a4c4a' },
  { h: 9, top: '#4b6178', hor: '#c8a785', sun: '#ffd9a8', sunI: 1.5, hemi: 0.75, fog: '#8b7f74', amb: '#8a8078' },
  { h: 13, top: '#56708a', hor: '#cdb796', sun: '#fff0d6', sunI: 1.8, hemi: 0.9, fog: '#9a9284', amb: '#9a9088' },
  { h: 17, top: '#4a5673', hor: '#d79565', sun: '#ffc48a', sunI: 1.4, hemi: 0.7, fog: '#8a7464', amb: '#86706a' },
  { h: 19, top: '#2a2342', hor: '#ff6a3a', sun: '#ff7a45', sunI: 0.8, hemi: 0.42, fog: '#5a3a38', amb: '#5a3c44' },
  { h: 21, top: '#0b0d1d', hor: '#2c1f33', sun: '#7a6cff', sunI: 0.18, hemi: 0.24, fog: '#171523', amb: '#262438' },
  { h: 24, top: '#03050b', hor: '#0d1322', sun: '#6a7cff', sunI: 0.12, hemi: 0.18, fog: '#0b101b', amb: '#1a2340' },
];
const tmpA = new THREE.Color(), tmpB = new THREE.Color();
function samplePalette(hour) {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].h <= hour) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = THREE.MathUtils.clamp((hour - a.h) / (b.h - a.h), 0, 1);
  const lerpC = (k) => tmpA.set(a[k]).lerp(tmpB.set(b[k]), t).clone();
  return { top: lerpC('top'), hor: lerpC('hor'), sun: lerpC('sun'), fog: lerpC('fog'), amb: lerpC('amb'), sunI: a.sunI + (b.sunI - a.sunI) * t, hemi: a.hemi + (b.hemi - a.hemi) * t };
}

const WEATHER_FX = {
  clear: { fog: 0.018, cloud: 0.35, dim: 1, grey: 0, particles: 'ash', pCount: 0.25 },
  rain: { fog: 0.03, cloud: 0.95, dim: 0.65, grey: 0.45, particles: 'rain', pCount: 1 },
  fog: { fog: 0.06, cloud: 0.8, dim: 0.75, grey: 0.5, particles: 'ash', pCount: 0.15 },
  snow: { fog: 0.035, cloud: 0.85, dim: 0.8, grey: 0.35, particles: 'snow', pCount: 1 },
  storm: { fog: 0.035, cloud: 1, dim: 0.5, grey: 0.55, particles: 'rain', pCount: 1, lightning: true },
  ash: { fog: 0.04, cloud: 0.7, dim: 0.7, grey: 0.1, tint: '#a0603a', particles: 'ash', pCount: 1 },
};
const SEASON_GROUND = { autumn: '#3b3128', winter: '#9aa2ad', spring: '#2f3a28', summer: '#4a3f2a' };

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class World {
  constructor(canvas, { quality = 'auto' } = {}) {
    this.canvas = canvas;
    const dpr = window.devicePixelRatio || 1;
    this.lowEnd = quality === 'low' || (quality === 'auto' && (navigator.hardwareConcurrency || 4) <= 4 && dpr > 2);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: dpr < 2, powerPreference: 'high-performance', alpha: false });
    this.pixelRatio = Math.min(dpr, this.lowEnd ? 1.25 : 1.75);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x101420, 0.02);
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
    this.camBase = new THREE.Vector3(0, 2.1, 9.5);
    this.camLook = new THREE.Vector3(0, 2.6, 0);
    this.lean = 0; this.leanT = 0;
    this.shake = 0;
    this.hour = 8; this.hourT = 8;
    this.weather = 'clear';
    this.season = 'autumn';
    this.location = 'camp';
    this.clock = new THREE.Clock();
    this.time = 0;
    this.lightning = 0;
    this.nextLightning = 4;
    this.groups = {};

    this.buildSky();
    this.buildLights();
    this.buildGround();
    this.buildSkyline();
    this.buildParticles();
    this.buildCamp();
    this.buildLocationSets();
    this.applyLocation('camp');

    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize);
    this.resize();
    this.running = true;
    document.addEventListener('visibilitychange', () => {
      this.running = !document.hidden;
      if (this.running) { this.clock.getDelta(); this.loop(); }
    });
    this.frameTimes = [];
    this.loop = this.loop.bind(this);
    this.loop();
  }

  // ---------- Небо ----------
  buildSky() {
    const geo = new THREE.SphereGeometry(300, 32, 16);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uBottom: { value: new THREE.Color('#07080c') },
        uSunDir: { value: new THREE.Vector3(0, 1, -1).normalize() }, uSunColor: { value: new THREE.Color() },
        uTime: { value: 0 }, uCloud: { value: 0.4 }, uCloudColor: { value: new THREE.Color('#333') }, uStars: { value: 0 }, uLightning: { value: 0 }, uMoon: { value: 0 },
      },
      vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
      fragmentShader: /* glsl */ `
        varying vec3 vDir; uniform vec3 uTop,uHor,uBottom,uSunDir,uSunColor,uCloudColor; uniform float uTime,uCloud,uStars,uLightning,uMoon;
        ${GLSL_NOISE}
        void main(){
          vec3 d = normalize(vDir); float h = d.y;
          vec3 col = mix(uHor, uTop, smoothstep(-0.02, 0.55, h));
          col = mix(col, uBottom, smoothstep(0.0, -0.25, h));
          float s = max(dot(d, uSunDir), 0.0);
          col += uSunColor * (pow(s, 900.0) * 4.0 * (1.0 - uMoon*0.5) + pow(s, 14.0) * 0.28 + pow(s, 3.0) * 0.08);
          vec2 cuv = d.xz / (max(h, 0.0) + 0.18);
          float c = fbm(cuv * 0.9 + vec2(uTime * 0.012, uTime*0.004));
          c = smoothstep(0.42, 0.9, c) * smoothstep(-0.02, 0.22, h);
          vec3 cc = mix(uCloudColor, uSunColor, pow(s, 6.0) * 0.5);
          col = mix(col, cc, c * uCloud);
          vec3 sd = floor(d * 260.0);
          float st = step(0.9975, hash13(sd)) * uStars * smoothstep(0.02, 0.35, h) * (1.0 - c * uCloud * 1.2);
          st *= 0.6 + 0.4 * sin(uTime * 2.0 + hash13(sd + 1.0) * 40.0);
          col += vec3(st);
          col += uLightning * vec3(0.55, 0.6, 0.85) * smoothstep(-0.1, 0.5, h) * (0.4 + c);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.sky = new THREE.Mesh(geo, this.skyMat);
    this.sky.renderOrder = -10;
    this.scene.add(this.sky);
  }

  buildLights() {
    this.hemi = new THREE.HemisphereLight(0xb0b8c8, 0x2a221c, 0.6);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffeedd, 1.2);
    this.sun.position.set(-20, 30, -40);
    this.scene.add(this.sun);
    this.fireLight = new THREE.PointLight(0xff7a30, 6, 16, 1.6);
    this.fireLight.position.set(0, 1.0, 3.2);
    this.scene.add(this.fireLight);
    this.accentLight = new THREE.PointLight(0xff2020, 0, 30, 1.5);
    this.scene.add(this.accentLight);
  }

  buildGround() {
    const size = 260, seg = 90;
    const geo = new THREE.PlaneGeometry(size, size, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const n2 = (x, z) => Math.sin(x * 0.11) * Math.cos(z * 0.13) + Math.sin(x * 0.031 + z * 0.047) * 2.2 + Math.sin(x * 0.53 + z * 0.37) * 0.15;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const d = Math.hypot(x, z - 2);
      const flat = THREE.MathUtils.smoothstep(d, 6, 22);
      pos.setY(i, n2(x, z) * 0.6 * flat - 0.05);
      const v = 0.75 + Math.sin(x * 1.7 + z * 2.3) * 0.08 + (Math.sin(x * 0.3) * Math.cos(z * 0.27)) * 0.1;
      colors[i * 3] = v; colors[i * 3 + 1] = v; colors[i * 3 + 2] = v;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    this.groundMat = new THREE.MeshLambertMaterial({ color: SEASON_GROUND.autumn, vertexColors: true, flatShading: true });
    this.ground = new THREE.Mesh(geo, this.groundMat);
    this.scene.add(this.ground);

    // дорога
    const road = new THREE.Mesh(new THREE.PlaneGeometry(5, 200), new THREE.MeshLambertMaterial({ color: 0x1b1c1f }));
    road.rotation.x = -Math.PI / 2;
    road.rotation.z = 0.35;
    road.position.set(-9, 0.02, -40);
    this.road = road;
    this.scene.add(road);
  }

  // Здания с процедурными окнами
  makeBuildingMaterial(color = '#24272d', litChance = 0.985) {
    const mat = new THREE.MeshLambertMaterial({ color });
    mat.userData.uniforms = { uNight: { value: 1 }, uTime: { value: 0 }, uLit: { value: litChance } };
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, mat.userData.uniforms);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLocal; varying vec3 vNrm; varying float vSeed;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 sc = vec3(1.0); vSeed = 0.0;
          #ifdef USE_INSTANCING
            sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
            vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
          #endif
          vLocal = (position + vec3(0.5, 0.0, 0.5)) * sc; vNrm = normal;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vLocal; varying vec3 vNrm; varying float vSeed; uniform float uNight; uniform float uTime; uniform float uLit;\n${GLSL_NOISE}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if (abs(vNrm.y) < 0.5) {
            vec2 wuv = abs(vNrm.x) > 0.5 ? vLocal.zy : vLocal.xy;
            vec2 cs = vec2(1.15, 1.5);
            vec2 cell = floor(wuv / cs); vec2 f = fract(wuv / cs);
            float win = step(0.28, f.x) * step(f.x, 0.72) * step(0.32, f.y) * step(f.y, 0.78) * step(1.0, wuv.y);
            float h = hash12(cell + vSeed * 91.7 + vNrm.xz * 13.0);
            float lit = step(uLit, h);
            float flick = 0.75 + 0.25 * sin(uTime * (2.0 + h * 5.0) + h * 30.0);
            vec3 wc = mix(vec3(1.0, 0.62, 0.28), vec3(0.6, 0.8, 1.0), step(0.5, fract(h * 7.0)) * 0.3);
            diffuseColor.rgb *= mix(1.0, 0.45, win);
            totalEmissiveRadiance += win * lit * wc * flick * (0.25 + uNight * 1.6);
            float grime = fbm(wuv * 0.35 + vSeed * 10.0);
            diffuseColor.rgb *= 0.7 + grime * 0.5;
          }`);
    };
    this.buildingMats = this.buildingMats || [];
    this.buildingMats.push(mat);
    return mat;
  }

  buildSkyline() {
    const rnd = seeded(7);
    const geo = new THREE.BoxGeometry(1, 1, 1);
    geo.translate(0, 0.5, 0);
    const count = this.lowEnd ? 90 : 150;
    const mesh = new THREE.InstancedMesh(geo, this.makeBuildingMaterial('#262a31', 0.982), count);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const tops = [];
    for (let i = 0; i < count; i++) {
      const a = (rnd() * 1.1 - 0.55) * Math.PI - Math.PI / 2 + (rnd() - 0.5) * 0.4;
      const r = 32 + rnd() * 60;
      const x = Math.cos(a) * r, z = Math.sin(a) * r - 5;
      const h = 4 + Math.pow(rnd(), 1.6) * 26;
      const w = 3 + rnd() * 6, d = 3 + rnd() * 6;
      const broken = rnd() < 0.3;
      e.set(broken ? (rnd() - 0.5) * 0.12 : 0, rnd() * Math.PI, broken ? (rnd() - 0.5) * 0.1 : 0);
      q.setFromEuler(e);
      m.compose(new THREE.Vector3(x, -0.5, z), q, new THREE.Vector3(w, h, d));
      mesh.setMatrixAt(i, m);
      tops.push({ x, z, h, w, d, ry: e.y, broken });
    }
    this.skyline = mesh;
    this.scene.add(mesh);

    // обломанные верхушки, перекрытия, арматура
    const chunkMat = new THREE.MeshLambertMaterial({ color: '#23262b' });
    const chunks = new THREE.InstancedMesh(geo, chunkMat, count * 2);
    let ci = 0;
    const lights = [];
    const mastGeo = new THREE.BoxGeometry(1, 1, 1); mastGeo.translate(0, 0.5, 0);
    const masts = new THREE.InstancedMesh(mastGeo, chunkMat, 40);
    let mi = 0;
    for (const b of tops) {
      if (b.broken || rnd() < 0.35) {
        for (let k = 0; k < 2 && ci < count * 2; k++) {
          const cw = b.w * (0.3 + rnd() * 0.4), ch = 1 + rnd() * 3.5, cd = b.d * (0.3 + rnd() * 0.5);
          e.set((rnd() - 0.5) * 0.6, b.ry, (rnd() - 0.5) * 0.7);
          q.setFromEuler(e);
          m.compose(new THREE.Vector3(b.x + (rnd() - 0.5) * b.w * 0.5, b.h - 0.8, b.z + (rnd() - 0.5) * b.d * 0.5), q, new THREE.Vector3(cw, ch, cd));
          chunks.setMatrixAt(ci++, m);
        }
      } else if (b.h > 16 && mi < 40) {
        const mh = 3 + rnd() * 7;
        m.compose(new THREE.Vector3(b.x, b.h - 0.5, b.z), q.identity(), new THREE.Vector3(0.18, mh, 0.18));
        masts.setMatrixAt(mi++, m);
        lights.push(b.x, b.h - 0.5 + mh + 0.1, b.z);
      }
    }
    chunks.count = ci;
    masts.count = mi;
    this.scene.add(chunks, masts);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lights, 3));
    this.beaconMat = new THREE.PointsMaterial({ color: 0xff3020, size: 0.9, map: radialTexture(), sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    this.scene.add(new THREE.Points(lg, this.beaconMat));

    // дальний слой — силуэты мегаполиса в тумане
    const far = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#1d2026' }), 70);
    for (let i = 0; i < 70; i++) {
      const a = -Math.PI / 2 + (rnd() - 0.5) * Math.PI * 1.3;
      const r = 120 + rnd() * 50;
      const h = 12 + Math.pow(rnd(), 1.3) * 45;
      e.set(0, rnd() * Math.PI, 0); q.setFromEuler(e);
      m.compose(new THREE.Vector3(Math.cos(a) * r, -1, Math.sin(a) * r - 5), q, new THREE.Vector3(6 + rnd() * 10, h, 6 + rnd() * 10));
      far.setMatrixAt(i, m);
    }
    this.scene.add(far);

    // строительные краны
    const craneMat = new THREE.MeshLambertMaterial({ color: '#2c2a2a' });
    for (const [x, z, h, rot] of [[-38, -60, 34, 0.6], [44, -78, 40, -0.9]]) {
      const cg = new THREE.Group();
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.8, h, 0.8), craneMat);
      tower.position.y = h / 2;
      const jib = new THREE.Mesh(new THREE.BoxGeometry(22, 0.6, 0.6), craneMat);
      jib.position.set(6, h, 0);
      const cable = new THREE.Mesh(new THREE.BoxGeometry(0.06, 8, 0.06), craneMat);
      cable.position.set(13, h - 4, 0);
      const hook = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 1.2), craneMat);
      hook.position.set(13, h - 8.5, 0);
      cg.add(tower, jib, cable, hook);
      cg.position.set(x, -0.5, z);
      cg.rotation.y = rot;
      this.scene.add(cg);
    }
  }

  // ---------- Частицы ----------
  buildParticles() {
    const N = this.lowEnd ? 900 : 1800;
    const box = new THREE.Vector3(34, 16, 26);
    const pos = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) { pos[i * 3] = Math.random() * box.x; pos[i * 3 + 1] = Math.random() * box.y; pos[i * 3 + 2] = Math.random() * box.z; seed[i] = Math.random(); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    this.pMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTime: { value: 0 }, uSpeed: { value: 0.4 }, uDrift: { value: 0.3 }, uSize: { value: 2 }, uColor: { value: new THREE.Color('#bbb') }, uShape: { value: 0 }, uBox: { value: box }, uCenter: { value: new THREE.Vector3(0, 6, 2) }, uScale: { value: 300 }, uOpacity: { value: 0.6 }, uCount: { value: 1 } },
      vertexShader: /* glsl */ `
        uniform float uTime,uSpeed,uDrift,uSize,uScale,uCount; uniform vec3 uBox,uCenter; attribute float aSeed; varying float vA;
        void main(){
          vec3 p = position;
          p.y = mod(p.y - uTime * uSpeed * (0.6 + aSeed * 0.8), uBox.y);
          p.x = mod(p.x + uTime * uDrift * (0.5 + aSeed) + sin(uTime * 0.7 + aSeed * 40.0) * 0.4, uBox.x);
          p += uCenter - uBox * 0.5;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = uSize * (0.5 + aSeed) * (uScale / -mv.z);
          gl_Position = projectionMatrix * mv;
          vA = step(aSeed, uCount) * smoothstep(0.0, 2.0, p.y + 0.5) * smoothstep(40.0, 6.0, -mv.z) * smoothstep(0.5, 2.5, -mv.z);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; uniform float uShape, uOpacity; varying float vA;
        void main(){
          vec2 c = gl_PointCoord - 0.5;
          float a = uShape < 0.5 ? smoothstep(0.5, 0.05, length(c)) : smoothstep(0.06, 0.0, abs(c.x)) * smoothstep(0.5, 0.1, abs(c.y));
          gl_FragColor = vec4(uColor, a * vA * uOpacity);
        }`,
    });
    this.particles = new THREE.Points(geo, this.pMat);
    this.particles.frustumCulled = false;
    this.scene.add(this.particles);

    // искры костра
    const E = 70;
    const ep = new Float32Array(E * 3), es = new Float32Array(E);
    for (let i = 0; i < E; i++) es[i] = Math.random();
    const eg = new THREE.BufferGeometry();
    eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
    eg.setAttribute('aSeed', new THREE.BufferAttribute(es, 1));
    this.emberMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uOrigin: { value: new THREE.Vector3(0, 0.6, 3.2) }, uScale: { value: 300 }, uWind: { value: 0.3 } },
      vertexShader: /* glsl */ `
        uniform float uTime, uScale, uWind; uniform vec3 uOrigin; attribute float aSeed; varying float vA;
        void main(){
          float life = fract(uTime * (0.25 + aSeed * 0.35) + aSeed * 7.0);
          vec3 p = uOrigin + vec3(sin(aSeed * 50.0 + uTime * 1.5) * 0.3 * life + uWind * life * 1.5, life * (2.5 + aSeed * 2.0), cos(aSeed * 30.0 + uTime) * 0.3 * life);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (1.0 + aSeed * 2.5) * (1.0 - life) * (uScale / -mv.z) * 1.4;
          gl_Position = projectionMatrix * mv;
          vA = (1.0 - life) * smoothstep(0.0, 0.1, life);
        }`,
      fragmentShader: /* glsl */ `varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vec3(1.0, 0.55, 0.18) * 2.0, a * vA); }`,
    });
    this.embers = new THREE.Points(eg, this.emberMat);
    this.embers.frustumCulled = false;
    this.scene.add(this.embers);
  }

  // ---------- Лагерь ----------
  buildCamp() {
    const g = new THREE.Group();
    const dark = new THREE.MeshLambertMaterial({ color: 0x2a2622 });
    const metal = new THREE.MeshLambertMaterial({ color: 0x3a3431 });
    const rust = new THREE.MeshLambertMaterial({ color: 0x5a3322 });
    const cloth = new THREE.MeshLambertMaterial({ color: 0x4a4a3a, side: THREE.DoubleSide });

    // костёр
    const fire = new THREE.Group();
    fire.position.set(0, 0, 3.2);
    for (let i = 0; i < 5; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.9, 6), dark);
      log.rotation.z = Math.PI / 2 - 0.5;
      log.rotation.y = (i / 5) * Math.PI * 2;
      log.position.y = 0.18;
      fire.add(log);
    }
    for (let i = 0; i < 9; i++) {
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), new THREE.MeshLambertMaterial({ color: 0x4b4743 }));
      const a = (i / 9) * Math.PI * 2;
      st.position.set(Math.cos(a) * 0.55, 0.06, Math.sin(a) * 0.55);
      fire.add(st);
    }
    this.flameMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { uTime: { value: 0 }, uPower: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform float uTime, uPower; ${GLSL_NOISE}
        void main(){
          vec2 uv = vUv; vec2 p = uv - vec2(0.5, 0.05);
          float n = fbm(vec2(p.x * 3.5, p.y * 2.2 - uTime * 2.2));
          float w = 0.3 * (1.0 - uv.y * 0.9);
          float d = abs(p.x + (n - 0.5) * 0.3 * uv.y);
          float body = smoothstep(w, w * 0.15, d) * smoothstep(0.95, 0.15, uv.y + n * 0.4 - 0.1);
          body *= uPower;
          vec3 col = mix(vec3(0.9, 0.18, 0.02), vec3(1.0, 0.82, 0.45), smoothstep(0.3, 0.95, body));
          gl_FragColor = vec4(col * 1.6, body);
        }`,
    });
    this.flame = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.6), this.flameMat);
    this.flame.position.set(0, 0.85, 0);
    fire.add(this.flame);
    const glowTex = radialTexture();
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff6a20, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55, fog: false }));
    this.glow.scale.set(5, 4, 1);
    this.glow.position.y = 0.7;
    fire.add(this.glow);
    g.add(fire);
    this.fire = fire;

    // палатка / навес
    const tent = new THREE.Mesh(new THREE.ConeGeometry(1.7, 2.2, 4, 1, true), cloth);
    tent.position.set(-3.6, 1.1, 0.5);
    tent.rotation.y = Math.PI / 4 + 0.3;
    g.add(tent);
    // сгоревшая машина
    const car = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.9, 1.7), rust);
    body.position.y = 0.65;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.75, 1.55), rust);
    cab.position.set(-0.2, 1.45, 0);
    car.add(body, cab);
    for (const [x, z] of [[-1.2, 0.85], [1.2, 0.85], [-1.2, -0.85], [1.2, -0.85]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.25, 10), dark);
      w.rotation.x = Math.PI / 2;
      w.position.set(x, 0.38, z);
      car.add(w);
    }
    this.headlights = new THREE.Group();
    for (const z of [0.55, -0.55]) {
      const hl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff0c0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
      hl.scale.set(1, 1, 1);
      hl.position.set(1.85, 0.75, z);
      this.headlights.add(hl);
    }
    this.headlights.visible = false;
    car.add(this.headlights);
    car.position.set(4.6, 0, -1.2);
    car.rotation.y = -0.5;
    g.add(car);
    this.carBody = { body, cab };
    // разрушенная стена
    for (let i = 0; i < 5; i++) {
      const h = 1.2 + Math.random() * 2.2;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.4, h, 0.35), new THREE.MeshLambertMaterial({ color: 0x3b3936 }));
      wall.position.set(-7 + i * 1.45, h / 2, -4.5 - (i % 2) * 0.3);
      wall.rotation.z = (Math.random() - 0.5) * 0.08;
      g.add(wall);
    }
    // бочки
    for (const [x, z] of [[2.6, 1.0], [3.0, 1.5], [-2.0, -1.0]]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.95, 12), metal);
      b.position.set(x, 0.47, z);
      g.add(b);
    }
    // фонарный столб
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.5, 6), metal);
    pole.position.set(-5.5, 2.6, -2.5);
    pole.rotation.z = 0.18;
    g.add(pole);

    // ---- постройки игрока ----
    const props = {};
    // укрепления: ограда из кольев полукругом
    props.walls = [1, 2, 3].map((lvl) => {
      const gr = new THREE.Group();
      const n = 10 + lvl * 4;
      for (let i = 0; i < n; i++) {
        const a = Math.PI * 0.95 + (i / (n - 1)) * Math.PI * 1.1;
        const r = 8.5 + lvl * 0.2;
        const h = 0.9 + lvl * 0.45 + Math.random() * 0.3;
        const m = new THREE.Mesh(lvl === 1 ? new THREE.BoxGeometry(0.9, h, 0.12) : new THREE.BoxGeometry(0.85, h, 0.18), lvl === 3 ? metal : dark);
        m.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r * 0.55 + 1.5);
        m.lookAt(0, h / 2, 1.5);
        gr.add(m);
      }
      gr.visible = false;
      g.add(gr);
      return gr;
    });
    // огород
    props.garden = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.2, 0.6), new THREE.MeshLambertMaterial({ color: 0x3a2a1c }));
      bed.position.set(-5.2, 0.1, 3 + i * 0.85);
      props.garden.add(bed);
      for (let j = 0; j < 5; j++) {
        const pl = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.35, 5), new THREE.MeshLambertMaterial({ color: 0x4f7a32 }));
        pl.position.set(-5.8 + j * 0.3, 0.35, 3 + i * 0.85);
        props.garden.add(pl);
      }
    }
    // сборщик воды
    props.collector = new THREE.Group();
    const funnel = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.6, 8, 1, true), cloth);
    funnel.rotation.x = Math.PI;
    funnel.position.y = 1.8;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.1, 12), new THREE.MeshLambertMaterial({ color: 0x2c4a5a }));
    barrel.position.y = 0.55;
    props.collector.add(funnel, barrel);
    props.collector.position.set(2.2, 0, -2.2);
    // радиомачта
    props.radio = new THREE.Group();
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 7, 5), metal);
    mast.position.y = 3.5;
    this.radioBlink = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff2a2a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.radioBlink.scale.set(0.9, 0.9, 1);
    this.radioBlink.position.y = 7.05;
    props.radio.add(mast, this.radioBlink);
    props.radio.position.set(-4.4, 0, -1.6);
    // верстак
    props.bench = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.7), new THREE.MeshLambertMaterial({ color: 0x5a4632 }));
    top.position.y = 0.85;
    props.bench.add(top);
    for (const [x, z] of [[-0.7, 0.28], [0.7, 0.28], [-0.7, -0.28], [0.7, -0.28]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.08), dark);
      leg.position.set(x, 0.42, z);
      props.bench.add(leg);
    }
    props.bench.position.set(-1.8, 0, 0.2);
    props.bench.rotation.y = 0.4;
    // ловушки
    props.traps = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.03, 4, 10), metal);
      t.rotation.x = Math.PI / 2;
      t.position.set(6 - i * 0.9, 0.05, 4.2 + (i % 2) * 0.6);
      props.traps.add(t);
    }
    // печь
    props.stove = new THREE.Group();
    const stoveBody = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.7), metal);
    stoveBody.position.y = 0.45;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.8, 8), metal);
    pipe.position.set(0.2, 1.7, 0);
    this.stoveGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff5a10, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 }));
    this.stoveGlow.position.set(0, 0.4, 0.4);
    props.stove.add(stoveBody, pipe, this.stoveGlow);
    props.stove.position.set(-2.6, 0, -1.8);
    // лежанка
    props.bed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.25, 0.8), new THREE.MeshLambertMaterial({ color: 0x4b3f35 }));
    props.bed.position.set(-3.2, 0.12, 2.2);
    props.bed.rotation.y = 0.3;
    for (const k of ['garden', 'collector', 'radio', 'bench', 'traps', 'stove', 'bed']) { props[k].visible = false; g.add(props[k]); }
    this.props = props;

    // силуэты спутников у костра
    this.people = [];
    const personMat = new THREE.MeshLambertMaterial({ color: 0x1d1b1a });
    for (let i = 0; i < 7; i++) {
      const p = new THREE.Group();
      const isDog = i === 0;
      if (isDog) {
        const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.5, 3, 6), personMat);
        b.rotation.z = Math.PI / 2;
        b.position.y = 0.3;
        const h = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), personMat);
        h.position.set(0.38, 0.45, 0);
        p.add(b, h);
      } else {
        const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.55, 3, 6), personMat);
        b.position.y = 0.55;
        const h = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), personMat);
        h.position.y = 1.12;
        p.add(b, h);
      }
      const a = -Math.PI * 0.15 - (i * 0.55);
      p.position.set(Math.cos(a) * 1.35, 0, 3.2 + Math.sin(a) * 1.1);
      p.lookAt(0, 0, 3.2);
      p.visible = false;
      g.add(p);
      this.people.push(p);
    }

    this.groups.camp = g;
    this.scene.add(g);
  }

  buildLocationSets() {
    const rnd = seeded(42);
    const box = new THREE.BoxGeometry(1, 1, 1);
    box.translate(0, 0.5, 0);
    const mk = (n, mat, place) => {
      const mesh = new THREE.InstancedMesh(box, mat, n);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion();
      for (let i = 0; i < n; i++) {
        const { x, z, w, h, d, ry = 0 } = place(i);
        q.setFromEuler(new THREE.Euler(0, ry, 0));
        m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(w, h, d));
        mesh.setMatrixAt(i, m);
      }
      return mesh;
    };
    // Город: улица из зданий
    const city = new THREE.Group();
    city.add(mk(26, this.makeBuildingMaterial('#2b2e35', 0.975), (i) => {
      const side = i % 2 ? 1 : -1;
      return { x: side * (7 + rnd() * 4), z: 4 - Math.floor(i / 2) * 7 - rnd() * 2, w: 5 + rnd() * 3, h: 6 + rnd() * 18, d: 5 + rnd() * 2 };
    }));
    const wreckMat = new THREE.MeshLambertMaterial({ color: 0x3a2c26 });
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.1, 3.6), wreckMat);
      c.position.set((rnd() - 0.5) * 7, 0.55, -2 - i * 7 + rnd() * 3);
      c.rotation.y = (rnd() - 0.5) * 1.2;
      city.add(c);
    }
    // Пригород: домики с крышами
    const suburbs = new THREE.Group();
    const houseMat = this.makeBuildingMaterial('#3a352f', 0.995);
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x3a2420, flatShading: true });
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1;
      const hx = side * (6 + rnd() * 5), hz = 3 - Math.floor(i / 2) * 8 - rnd() * 2;
      const w = 4 + rnd() * 2, d = 4 + rnd() * 2, h = 2.8 + rnd() * 1.5;
      const hm = new THREE.Mesh(box, houseMat);
      hm.scale.set(w, h, d);
      hm.position.set(hx, 0, hz);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 2, 4), roofMat);
      roof.position.set(hx, h + 1, hz);
      roof.rotation.y = Math.PI / 4;
      if (rnd() < 0.3) roof.rotation.z = 0.3;
      suburbs.add(hm, roof);
    }
    // Лес
    const forest = new THREE.Group();
    const treeGeo = new THREE.ConeGeometry(1, 1, 6);
    treeGeo.translate(0, 0.5, 0);
    const tN = this.lowEnd ? 140 : 240;
    const trees = new THREE.InstancedMesh(treeGeo, new THREE.MeshLambertMaterial({ color: 0x1d2a20, flatShading: true }), tN);
    const trunkGeo = new THREE.CylinderGeometry(0.12, 0.18, 1, 5);
    trunkGeo.translate(0, 0.5, 0);
    const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: 0x2a2018 }), tN);
    const m = new THREE.Matrix4();
    const colors = [new THREE.Color('#1f3326'), new THREE.Color('#2b3a2a'), new THREE.Color('#3a3a33'), new THREE.Color('#18261d')];
    for (let i = 0; i < tN; i++) {
      let x, z;
      do { x = (rnd() - 0.5) * 80; z = 6 - rnd() * 80; } while (Math.abs(x) < 2.2 && z > -10);
      const h = 4 + rnd() * 6, r = 0.9 + rnd() * 1.1;
      m.compose(new THREE.Vector3(x, 1.2, z), new THREE.Quaternion(), new THREE.Vector3(r, h, r));
      trees.setMatrixAt(i, m);
      trees.setColorAt(i, colors[Math.floor(rnd() * colors.length)]);
      m.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(1, 1.6, 1));
      trunks.setMatrixAt(i, m);
    }
    forest.add(trees, trunks);
    // Промзона
    const industrial = new THREE.Group();
    industrial.add(mk(12, this.makeBuildingMaterial('#30302e', 0.99), (i) => {
      const side = i % 2 ? 1 : -1;
      return { x: side * (8 + rnd() * 8), z: 2 - Math.floor(i / 2) * 11, w: 8 + rnd() * 8, h: 5 + rnd() * 6, d: 7 + rnd() * 5 };
    }));
    const chimMat = new THREE.MeshLambertMaterial({ color: 0x45403b });
    this.blinkers = [];
    for (let i = 0; i < 4; i++) {
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 22, 10), chimMat);
      const x = (i % 2 ? 1 : -1) * (10 + i * 3), z = -18 - i * 9;
      ch.position.set(x, 11, z);
      industrial.add(ch);
      const bl = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: 0xff2020, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      bl.position.set(x, 22.3, z);
      bl.scale.set(2, 2, 1);
      industrial.add(bl);
      this.blinkers.push(bl);
    }
    // Метро: тоннель
    const metro = new THREE.Group();
    const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 120, 16, 1, true), new THREE.MeshLambertMaterial({ color: 0x23201e, side: THREE.BackSide }));
    tunnel.rotation.x = Math.PI / 2;
    tunnel.position.set(0, 2.6, -50);
    metro.add(tunnel);
    this.tunnelLights = [];
    for (let i = 0; i < 8; i++) {
      const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: 0xffc070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      l.position.set(i % 2 ? 3.4 : -3.4, 4.4, 4 - i * 10);
      l.scale.set(1.4, 1.4, 1);
      metro.add(l);
      this.tunnelLights.push(l);
    }
    for (const x of [-1.2, 1.2]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 120), new THREE.MeshLambertMaterial({ color: 0x5a5550 }));
      rail.position.set(x, 0.05, -50);
      metro.add(rail);
    }
    const wagon = new THREE.Mesh(new THREE.BoxGeometry(3, 3.2, 16), this.makeBuildingMaterial('#3a4a44', 0.6));
    wagon.position.set(0.3, 0, -26);
    metro.add(wagon);
    // Телевышка
    const tower = new THREE.Group();
    const lat = new THREE.MeshLambertMaterial({ color: 0x55504a });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 48, 5), lat);
      leg.position.set(Math.cos(a) * 1.6, 24, -12 + Math.sin(a) * 1.6);
      leg.rotation.z = Math.cos(a) * 0.05;
      leg.rotation.x = -Math.sin(a) * 0.05;
      tower.add(leg);
    }
    for (let i = 0; i < 12; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.8 - i * 0.08, 0.05, 3, 4), lat);
      ring.rotation.x = Math.PI / 2;
      ring.rotation.z = Math.PI / 4;
      ring.position.set(0, 3 + i * 4, -12);
      tower.add(ring);
    }
    const tb = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: 0xff2020, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    tb.position.set(0, 48.5, -12);
    tb.scale.set(3, 3, 1);
    tower.add(tb);
    this.towerBlink = tb;

    this.groups.city = city;
    this.groups.suburbs = suburbs;
    this.groups.forest = forest;
    this.groups.industrial = industrial;
    this.groups.metro = metro;
    this.groups.tower = tower;
    for (const k of ['city', 'suburbs', 'forest', 'industrial', 'metro', 'tower']) { this.groups[k].visible = false; this.scene.add(this.groups[k]); }
  }

  // ---------- API ----------
  setLocation(sceneId, variant) {
    if (sceneId === this.location && variant === this.variant) return;
    this.location = sceneId;
    this.variant = variant;
    this.applyLocation(sceneId, variant);
  }

  applyLocation(id, variant) {
    for (const [k, g] of Object.entries(this.groups)) g.visible = k === id;
    const inMetro = id === 'metro';
    this.skyline.visible = !inMetro && id !== 'forest';
    this.sky.visible = !inMetro;
    this.ground.visible = true;
    this.road.visible = id === 'camp' || id === 'suburbs';
    this.fire.visible = id === 'camp';
    this.embers.visible = id === 'camp';
    this.fireLight.intensity = id === 'camp' ? 6 : 0;
    this.locFog = { camp: 1, city: 1.1, suburbs: 1, forest: 1.6, industrial: 1.2, metro: 2.4, tower: 0.9 }[id] || 1;
    this.camBase.set(0, id === 'tower' ? 1.6 : 2.1, id === 'metro' ? 9 : 9.5);
    this.camLook.set(0, id === 'tower' ? 8 : 2.6, 0);
    this.accent = variant === 'police' ? 'police' : variant === 'hospital' ? 'hospital' : variant === 'military' ? 'military' : null;
    this.accentLight.position.set(-3, 3, -6);
  }

  setTime(hour, instant = false) {
    this.hourT = hour;
    if (instant) this.hour = hour;
  }
  setWeather(w) { this.weather = w in WEATHER_FX ? w : 'clear'; }
  setSeason(s) { this.season = s; this.groundMat.color.set(SEASON_GROUND[s] || SEASON_GROUND.autumn); }
  setLean(x) { this.leanT = THREE.MathUtils.clamp(x, -1, 1); }
  hit(power = 1) { this.shake = Math.min(1.2, this.shake + 0.5 * power); }

  setCamp({ buildings = {}, companions = [] } = {}) {
    const p = this.props;
    p.walls.forEach((g, i) => (g.visible = (buildings.walls || 0) === i + 1));
    for (const k of ['garden', 'collector', 'radio', 'bench', 'traps', 'stove', 'bed']) p[k].visible = (buildings[k] || 0) > 0;
    const fixed = (buildings.car || 0) > 0;
    this.headlights.visible = fixed;
    this.carBody.body.material = this.carBody.cab.material = new THREE.MeshLambertMaterial({ color: fixed ? 0x3d4a3a : 0x5a3322 });
    const hasDog = companions.includes('dog');
    this.people[0].visible = hasDog;
    const humans = companions.filter((c) => c !== 'dog').length;
    for (let i = 1; i < this.people.length; i++) this.people[i].visible = i <= humans;
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.75 ? 62 : 50;
    this.camera.updateProjectionMatrix();
    const scale = h * this.pixelRatio * 0.012;
    this.pMat.uniforms.uScale.value = scale;
    this.emberMat.uniforms.uScale.value = scale;
  }

  update(dt) {
    this.time += dt;
    const t = this.time;
    // плавное время суток
    let dh = this.hourT - this.hour;
    if (dh < -12) dh += 24;
    if (dh > 12) dh -= 24;
    this.hour = (this.hour + dh * Math.min(1, dt * 1.6) + 24) % 24;
    const pal = samplePalette(this.hour);
    const wf = WEATHER_FX[this.weather];
    const grey = new THREE.Color().setRGB(0.32, 0.33, 0.36);
    const greyN = new THREE.Color().setRGB(0.05, 0.06, 0.08);
    const night = THREE.MathUtils.clamp(1 - pal.sunI / 0.9, 0, 1);
    const g = grey.lerp(greyN, night);
    pal.top.lerp(g, wf.grey);
    pal.hor.lerp(g, wf.grey * 0.8);
    pal.fog.lerp(g, wf.grey * 0.7);
    if (wf.tint) { const tc = new THREE.Color(wf.tint).multiplyScalar(1 - night * 0.8); pal.hor.lerp(tc, 0.5); pal.fog.lerp(tc, 0.55); }

    // молнии
    if (wf.lightning) {
      this.nextLightning -= dt;
      if (this.nextLightning <= 0) { this.lightning = 1; this.nextLightning = 3 + Math.random() * 7; }
    }
    this.lightning = Math.max(0, this.lightning - dt * 3.5);
    const flash = this.lightning > 0 ? this.lightning * (0.6 + Math.random() * 0.4) : 0;

    const su = this.skyMat.uniforms;
    su.uTop.value.copy(pal.top);
    su.uHor.value.copy(pal.hor);
    su.uSunColor.value.copy(pal.sun).multiplyScalar(wf.dim);
    su.uCloudColor.value.copy(pal.hor).lerp(pal.top, 0.5).multiplyScalar(0.7);
    su.uCloud.value = wf.cloud;
    su.uStars.value = night * (1 - wf.cloud * 0.6);
    if (this.beaconMat) this.beaconMat.opacity = (0.25 + night * 0.75) * (Math.sin(t * 2.4) > 0.2 ? 1 : 0.15);
    su.uTime.value = t;
    su.uLightning.value = flash;
    // солнце / луна
    const isNightSun = this.hour < 5.5 || this.hour > 20.5;
    su.uMoon.value = isNightSun ? 1 : 0;
    const sa = isNightSun ? ((this.hour + 6) % 24) / 24 : (this.hour - 5.5) / 15;
    const ang = sa * Math.PI;
    const sunDir = new THREE.Vector3(-Math.cos(ang) * 0.9, Math.sin(ang) * 0.75 + 0.03, -0.55).normalize();
    su.uSunDir.value.copy(sunDir);
    this.sun.position.copy(sunDir).multiplyScalar(60);
    this.sun.color.copy(pal.sun);
    this.sun.intensity = pal.sunI * wf.dim + flash * 2;
    this.hemi.color.copy(pal.top).lerp(new THREE.Color(1, 1, 1), 0.35);
    this.hemi.groundColor.copy(pal.amb).multiplyScalar(0.6);
    this.hemi.intensity = pal.hemi * wf.dim + 0.15 + flash * 1.5;

    this.scene.fog.color.copy(pal.fog);
    this.scene.fog.density = wf.fog * this.locFog * (this.location === 'metro' ? 1 : 1);
    this.renderer.setClearColor(pal.fog);
    if (this.location === 'metro') { this.scene.fog.color.set(0x0a0908); this.hemi.intensity = 0.25; this.sun.intensity = 0; }

    // окна
    for (const m of this.buildingMats) { m.userData.uniforms.uNight.value = night; m.userData.uniforms.uTime.value = t; }

    // огонь
    const flick = 0.85 + Math.sin(t * 13) * 0.06 + Math.sin(t * 7.3) * 0.08 + Math.random() * 0.06;
    if (this.fire.visible) {
      this.fireLight.intensity = (3 + night * 6) * flick;
      this.glow.material.opacity = (0.35 + night * 0.4) * flick;
      this.flameMat.uniforms.uTime.value = t;
      this.flame.quaternion.copy(this.camera.quaternion);
      this.emberMat.uniforms.uTime.value = t;
    }
    if (this.stoveGlow) this.stoveGlow.material.opacity = 0.4 + 0.2 * flick;
    if (this.radioBlink) this.radioBlink.material.opacity = Math.sin(t * 3) > 0.3 ? 1 : 0.1;
    for (const [i, b] of (this.blinkers || []).entries()) b.material.opacity = Math.sin(t * 2.2 + i) > 0.4 ? 1 : 0.05;
    if (this.towerBlink) this.towerBlink.material.opacity = Math.sin(t * 2.5) > 0.2 ? 1 : 0.05;
    for (const [i, l] of this.tunnelLights.entries()) l.material.opacity = 0.5 + 0.5 * (Math.sin(t * 20 + i * 3) > -0.9 ? 1 : 0.1) * (i === 3 && Math.sin(t * 7) > 0.6 ? 0.1 : 1);
    // мигалки
    if (this.accent === 'police') {
      const ph = Math.sin(t * 6) > 0;
      this.accentLight.color.set(ph ? 0xff2030 : 0x2050ff);
      this.accentLight.intensity = 8;
    } else if (this.accent === 'military') {
      this.accentLight.color.set(0xff3010);
      this.accentLight.intensity = Math.sin(t * 2) > 0.5 ? 6 : 0;
    } else if (this.accent === 'hospital') {
      this.accentLight.color.set(0x60ffd0);
      this.accentLight.intensity = 3 + Math.sin(t * 9) * (Math.random() > 0.95 ? 3 : 0.3);
    } else this.accentLight.intensity = 0;

    // частицы
    const pu = this.pMat.uniforms;
    pu.uTime.value = t;
    const type = this.location === 'metro' ? 'dust' : wf.particles;
    if (type === 'rain') { pu.uSpeed.value = 16; pu.uDrift.value = 1.2; pu.uSize.value = 9; pu.uShape.value = 1; pu.uColor.value.set(0xa8b8cc); pu.uOpacity.value = 0.42; }
    else if (type === 'snow') { pu.uSpeed.value = 1.1; pu.uDrift.value = 0.6; pu.uSize.value = 3.2; pu.uShape.value = 0; pu.uColor.value.set(0xffffff); pu.uOpacity.value = 0.85; }
    else if (type === 'dust') { pu.uSpeed.value = 0.15; pu.uDrift.value = 0.1; pu.uSize.value = 1.4; pu.uShape.value = 0; pu.uColor.value.set(0xffd8a0); pu.uOpacity.value = 0.5; }
    else { pu.uSpeed.value = 0.55; pu.uDrift.value = this.weather === 'ash' ? 2.2 : 0.5; pu.uSize.value = 2.0; pu.uShape.value = 0; pu.uColor.value.set(this.weather === 'ash' ? 0xd09070 : 0xb8b4ae); pu.uOpacity.value = 0.6; }
    pu.uCount.value = type === 'dust' ? 0.4 : wf.pCount;
    this.emberMat.uniforms.uWind.value = this.weather === 'ash' || this.weather === 'storm' ? 0.8 : 0.25;

    // камера
    this.lean += (this.leanT - this.lean) * Math.min(1, dt * 6);
    this.shake = Math.max(0, this.shake - dt * 2.2);
    const sx = (Math.random() - 0.5) * this.shake * 0.25, sy = (Math.random() - 0.5) * this.shake * 0.25;
    const bob = Math.sin(t * 0.25) * 0.25;
    this.camera.position.set(this.camBase.x + bob + this.lean * 1.1 + sx, this.camBase.y + Math.sin(t * 0.33) * 0.08 + sy, this.camBase.z);
    const look = this.camLook.clone();
    look.x += this.lean * 2.4 + bob * 0.5;
    this.camera.lookAt(look);
    this.sky.position.copy(this.camera.position);
  }

  loop() {
    if (!this.running) return;
    requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
    // адаптивное качество
    this.frameTimes.push(dt);
    if (this.frameTimes.length >= 90) {
      const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
      this.frameTimes.length = 0;
      if (avg > 0.024 && this.pixelRatio > 0.8) {
        this.pixelRatio = Math.max(0.75, this.pixelRatio - 0.25);
        this.renderer.setPixelRatio(this.pixelRatio);
        this.resize();
      }
    }
  }
}

let _radial;
function radialTexture() {
  if (_radial) return _radial;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.2, 'rgba(255,255,255,0.55)');
  gr.addColorStop(0.5, 'rgba(255,255,255,0.12)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  _radial = new THREE.CanvasTexture(c);
  _radial.colorSpace = THREE.SRGBColorSpace;
  return _radial;
}
