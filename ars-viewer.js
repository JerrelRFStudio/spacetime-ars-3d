// SPACETIME ARS interactive 3D module. Rocket Fuel Studio, Dec 2026.
// Real-time WebGL (three.js). Baked PBR atlases from the Blender master, Draco geometry.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/';
const DEFAULTS = {
  glb: 'out/ars.glb',
  // ktx2: files at base/<tier>/<name>.ktx2. 'lo' (2K) loads first, then 'hi' (4K) replaces it on desktop for the maps listed in hi.
  tex: { base: 'out/ktx/', ext: 'ktx2', tier: 'lo', hi: { basecolor: ['A0', 'A1', 'A2', 'A3', 'A4'], orm: ['A0', 'A1', 'A2', 'A3', 'A4'], normal: ['A3', 'A4'] } },
  accent: '#e93100',
  title: ['The Robotic Outpost:', 'Autonomous Response Station'],
  headline: 'The Robotic Outpost',
  launch: 'Launch interactive view',
  light: { warmth: 0.06, exposure: 1.0 },
  // anchor = point on the model (glTF axes, metres). n = outward normal for facing test. view = camera pose when active.
  hotspots: [
    { id: 'sensors', label: 'Sensors', anchor: [5.44, 4.12, 0.98], n: [-0.3, 0.2, 1],
      text: 'Cameras and sensors scan the site 24/7 from a telescopic mast.',
      view: { t: [5.6, 3.7, 0.92], az: 0.4, el: 0.14, d: 6.4 } },
    { id: 'comms', label: 'Communications', anchor: [2.3, 2.97, 0.3], n: [0, 1, 0.5],
      text: 'Communications are built in, with mesh gateways and a zero-trust network.',
      view: { t: [2.3, 2.75, 0.25], az: -0.45, el: 0.5, d: 5.6 } },
    { id: 'bays', label: 'Launch bays', anchor: [2.85, 1.25, 1.19], n: [0, 0, 1],
      text: 'Drones, ground robots and surface vessels, each launched, recovered and charged by the station.',
      view: { t: [3.6, 1.25, 1.15], az: 0.32, el: 0.07, d: 11.5 } },
    { id: 'iso', label: '20-ft ISO form factor', anchor: [0.03, 2.53, 1.2], n: [-1, 0.4, 1],
      text: 'A self-contained command and autonomy stack built into a standard 20-foot ISO container.',
      view: { t: [0.7, 1.85, 1.0], az: -0.98, el: 0.17, d: 7.6 } },
  ],
};

const CSS = `
.ars{position:relative;width:100%;height:84vh;height:84svh;min-height:560px;background:#000;color:#fff;overflow:hidden;font-family:var(--ars-font,Graphie,"Helvetica Neue",Arial,sans-serif);-webkit-font-smoothing:antialiased;touch-action:pan-y}
.ars *{box-sizing:border-box}
/* full-screen view: the section box itself grows from its place on the page to fill the window (Anduril-style), and shrinks back on close */
.ars.is-modal{position:fixed;left:0;right:0;top:var(--ars-t,0px);height:var(--ars-h,100%);z-index:2147483000;touch-action:none}
.ars.is-grow{transition:top .95s cubic-bezier(.65,0,.25,1),height .95s cubic-bezier(.65,0,.25,1)}
.ars.is-grow .ars-hs{opacity:0}
.ars.is-modal.is-closing .ars-ui{opacity:0;transition:opacity .3s}
.ars.is-modal.is-closing .ars-sec{opacity:1;visibility:visible;transition:opacity .45s .35s}
.ars canvas{position:absolute;left:0;top:0;width:100%;height:var(--ars-vh,100vh);display:block;outline:none;cursor:default;will-change:transform}
.ars.is-modal canvas{cursor:grab}
.ars.is-modal canvas:active{cursor:grabbing}
.ars-veil{position:absolute;inset:0;background:#000;opacity:1;pointer-events:none;transition:opacity .45s ease;z-index:6}
.ars.is-ready .ars-veil{opacity:0}
.ars-load{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:7;font-family:var(--ars-mono,"JetBrains Mono",ui-monospace,Menlo,monospace);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#9a9a9a;text-align:center;transition:opacity .3s}
.ars-load i{display:block;width:160px;height:1px;background:#2a2a2a;margin:12px auto 0;position:relative;overflow:hidden}
.ars-load i:after{content:"";position:absolute;inset:0;background:#fff;transform-origin:0 50%;transform:scaleX(var(--p,0));transition:transform .25s}
.ars.is-ready .ars-load{opacity:0;pointer-events:none}
.ars-mono{font-family:var(--ars-mono,"JetBrains Mono",ui-monospace,Menlo,monospace);font-size:11px;line-height:1.25;letter-spacing:.08em;text-transform:uppercase}
/* section (inline) chrome */
.ars-sec{position:absolute;inset:0;pointer-events:none;z-index:3;transition:opacity .3s}
.ars.is-modal .ars-sec{opacity:0;visibility:hidden}
.ars-head{position:absolute;left:0;right:0;top:clamp(72px,11vh,120px);margin:0;text-align:center;font-weight:400;text-transform:uppercase;letter-spacing:normal;line-height:1.04;font-size:clamp(44px,10.4vw,168px);white-space:nowrap}
.ars.has-gl-head .ars-head{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.ars-foot{position:absolute;left:32px;right:32px;bottom:36px;display:flex;justify-content:flex-end;align-items:flex-end;gap:24px}
.ars-btn{pointer-events:auto;appearance:none;border:0;border-radius:0;background:#fff;color:#000;font:inherit;font-size:14px;font-weight:500;padding:0 28px;height:52px;cursor:pointer;transition:background .2s,color .2s;white-space:nowrap}
.ars-btn:hover{background:var(--ars-accent);color:#fff}
/* modal chrome */
.ars-ui{position:absolute;inset:0;pointer-events:none;z-index:4;opacity:0;visibility:hidden;transition:opacity .35s}
.ars.is-modal .ars-ui{opacity:1;visibility:visible;transition:opacity .45s .35s}
.ars-ui:before{content:"";position:absolute;top:0;right:0;bottom:0;width:60%;background:linear-gradient(270deg,rgba(0,0,0,.86) 0%,rgba(0,0,0,.66) 48%,rgba(0,0,0,0) 100%)}
.ars-panel{position:absolute;right:32px;top:40px;width:min(36vw,440px);pointer-events:auto}
.ars-title{font-size:clamp(26px,2.6vw,40px);line-height:1.08;letter-spacing:-.015em;font-weight:500;margin:0 64px 40px 0}
.ars-list{list-style:none;margin:0;padding:0;border-top:1px solid rgba(255,255,255,.28)}
.ars-item{border-bottom:1px solid rgba(255,255,255,.28)}
.ars-item button{appearance:none;background:none;border:0;color:#8d8d8d;width:100%;display:grid;grid-template-columns:56px 1fr 16px;align-items:center;text-align:left;padding:10px 0;font:inherit;font-size:14px;text-transform:uppercase;letter-spacing:.01em;cursor:pointer;transition:color .2s}
.ars-item button:hover,.ars-item.on button{color:#fff}
.ars-item .pm{position:relative;width:11px;height:11px;justify-self:end}
.ars-item .pm:before,.ars-item .pm:after{content:"";position:absolute;left:0;right:0;top:5px;height:1px;background:currentColor;transition:transform .3s}
.ars-item .pm:after{transform:rotate(90deg)}.ars-item.on .pm:after{transform:rotate(0)}
.ars-body{display:grid;grid-template-rows:0fr;transition:grid-template-rows .5s cubic-bezier(.2,.7,.2,1)}
.ars-item.on .ars-body{grid-template-rows:1fr}
.ars-body>div{overflow:hidden}
.ars-body p{margin:0;padding:14px 0 34px;font-size:clamp(17px,1.45vw,21px);line-height:1.22;font-weight:500;opacity:0;transform:translateY(6px);transition:opacity .4s .12s,transform .4s .12s}
.ars-item.on .ars-body p{opacity:1;transform:none}
.ars-x,.ars-nav button{pointer-events:auto;appearance:none;border:0;width:44px;height:44px;border-radius:50%;cursor:pointer;display:grid;place-items:center;padding:0;transition:background .2s,color .2s,border-color .2s}
.ars-x{position:absolute;right:32px;top:32px;background:#6f6f6f;color:#fff;z-index:2}.ars-x:hover{background:#fff;color:#000}
.ars-nav{position:absolute;right:32px;bottom:32px;display:flex;gap:8px}
.ars-nav button{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.8)}.ars-nav button:hover{background:#fff;color:#000}
.ars-logo{position:absolute;left:32px;bottom:34px;height:22px;opacity:.95}
.ars-logo img,.ars-logo svg{height:100%;width:auto;display:block}
/* hotspots */
.ars-hs{position:absolute;inset:0;pointer-events:none;z-index:2}
.ars-h{position:absolute;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;pointer-events:auto;cursor:pointer;background:none;border:0;padding:0;color:#fff;opacity:0;transition:opacity .35s,color .25s;will-change:transform}
.ars-h.vis{opacity:1}.ars-h.hid{pointer-events:none}
.ars-h:before{content:"";position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px;border-radius:50%;background:currentColor}
.ars-h svg{position:absolute;inset:6px;width:32px;height:32px;animation:arsspin 14s linear infinite}
.ars-h:hover svg{animation-duration:4s}
.ars-h span{position:absolute;left:46px;top:50%;transform:translateY(-50%);white-space:nowrap;opacity:0;transition:opacity .3s;pointer-events:none}
.ars-h.on{color:var(--ars-accent)}.ars-h.on span{opacity:1}
@keyframes arsspin{to{transform:rotate(360deg)}}
@media (max-width:767px){
 .ars-head{top:88px;font-size:13.5vw;white-space:normal;padding:0 16px}
 .ars-foot{left:20px;right:20px;bottom:24px;flex-direction:column;align-items:stretch}.ars-btn{width:100%}
 .ars-ui:before{top:auto;left:0;width:auto;height:62%;background:linear-gradient(0deg,rgba(0,0,0,.92) 0%,rgba(0,0,0,.75) 55%,rgba(0,0,0,0) 100%)}
 .ars-panel{left:20px;right:20px;width:auto;top:auto;bottom:88px}.ars-title{font-size:24px;margin:0 0 18px;position:fixed;left:20px;top:26px;right:76px}
 .ars-x{right:20px;top:20px}.ars-nav{right:20px;bottom:24px}.ars-logo{left:20px;bottom:36px;height:18px}
 .ars-item button{grid-template-columns:40px 1fr 16px;font-size:13px}.ars-body p{font-size:16px;padding:10px 0 18px}
}
@media (prefers-reduced-motion:reduce){.ars-h svg{animation:none}}
`;

const ease = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3)/2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const RING = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><circle cx="16" cy="16" r="15" stroke-dasharray="19 4.56"/></svg>';
const ARROW = d => `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="${d}"/></svg>`;

export function mountARS(root, options = {}) {
  const cfg = { ...DEFAULTS, ...options, tex: { ...DEFAULTS.tex, ...(options.tex || {}) }, light: { ...DEFAULTS.light, ...(options.light || {}) } };
  if (!document.getElementById('ars-css')) { const s = document.createElement('style'); s.id = 'ars-css'; s.textContent = CSS; document.head.appendChild(s); }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('ars'); root.style.setProperty('--ars-accent', cfg.accent);
  root.innerHTML = `
    <div class="ars-load ars-mono" role="status"><span>Loading 0%</span><i></i></div>
    <div class="ars-hs"></div>
    <div class="ars-sec">
      <h2 class="ars-head">${cfg.headline}</h2>
      <div class="ars-foot"><button class="ars-btn" type="button">${cfg.launch}</button></div>
    </div>
    <div class="ars-ui" role="dialog" aria-modal="true" aria-label="${cfg.title.join(' ')}">
      <button class="ars-x" type="button" aria-label="Close interactive view">${ARROW('M4 4l10 10M14 4L4 14')}</button>
      <div class="ars-panel"><h3 class="ars-title">${cfg.title.join('<br>')}</h3><ul class="ars-list"></ul></div>
      <div class="ars-logo">${cfg.logoHTML || ''}</div>
      <div class="ars-nav"><button type="button" aria-label="Previous feature">${ARROW('M15 9H3M8 4L3 9l5 5')}</button><button type="button" aria-label="Next feature">${ARROW('M3 9h12M10 4l5 5-5 5')}</button></div>
    </div>
    <div class="ars-veil"></div>`;
  const $ = s => root.querySelector(s);
  const hsWrap = $('.ars-hs'), list = $('.ars-list'), loadEl = $('.ars-load');
  const hs = cfg.hotspots.map((h, i) => {
    const b = document.createElement('button'); b.className = 'ars-h'; b.type = 'button'; b.setAttribute('aria-label', h.label);
    b.innerHTML = RING + `<span class="ars-mono">${h.label}</span>`; hsWrap.appendChild(b);
    const li = document.createElement('li'); li.className = 'ars-item';
    li.innerHTML = `<button type="button" aria-expanded="false"><span>${String(i + 1).padStart(2, '0')}</span><span>${h.label}</span><span class="pm"></span></button><div class="ars-body"><div><p>${h.text}</p></div></div>`;
    list.appendChild(li);
    b.addEventListener('click', () => { if (!state.modal) open(i); else select(state.active === i ? -1 : i); });
    li.firstElementChild.addEventListener('click', () => select(state.active === i ? -1 : i));
    return { ...h, el: b, li, p: new THREE.Vector3(...h.anchor), nrm: new THREE.Vector3(...h.n).normalize() };
  });

  // ---------- renderer ----------
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' });
  const mobile = matchMedia('(max-width: 767px)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
  const DPR = Math.min(window.devicePixelRatio || 1, mobile ? 1.75 : 2);
  renderer.setPixelRatio(DPR);
  renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = cfg.light.exposure;
  renderer.setClearColor(0x000000, 1);
  root.insertBefore(renderer.domElement, root.firstChild);
  const canvas = renderer.domElement; canvas.setAttribute('aria-label', 'Interactive 3D model of the Autonomous Response Station'); canvas.setAttribute('role', 'img');
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
  const camera = new THREE.PerspectiveCamera(26, 1, 0.3, 120);
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: mobile ? 2 : 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.2, 0.6, 3.6); composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---------- studio environment (soft boxes on black) ----------
  const C = new THREE.Vector3(3.06, 1.3, 0.09);                   // container centre
  function buildEnv() {
    const s = new THREE.Scene();
    const w = cfg.light.warmth, tint = new THREE.Color(1, 1 - w * 0.55, 1 - w * 1.6);
    const room = new THREE.Mesh(new THREE.BoxGeometry(60, 40, 60), new THREE.MeshBasicMaterial({ color: 0x050505, side: THREE.BackSide })); s.add(room);
    const panel = (pos, size, power, col = tint) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(power), side: THREE.DoubleSide }));
      m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
    };
    panel([-6, 9, 9], [9, 6], 9);                 // key, front left high
    panel([0, 12, 0.5], [14, 3.2], 11);           // top strip along the length
    panel([10, 4, 9], [6, 4], 3.2);               // front fill, right
    panel([13, 5, -6], [1.6, 9], 16);             // rim right back
    panel([-9, 5, -9], [1.6, 8], 12);             // rim left back
    panel([0, 2.5, 16], [22, 1.2], 2.2);          // long low front strip (door/wall glints)
    panel([0, 3, -16], [18, 5], 1.4);             // back wash
    panel([0, -6, 0], [30, 30], 0.05, new THREE.Color(1, 1, 1));   // dark floor bounce
    const pm = new THREE.PMREMGenerator(renderer); const t = pm.fromScene(s, 0.012).texture; pm.dispose();
    s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    return t;
  }
  scene.environment = buildEnv(); scene.environmentIntensity = 1.55;
  const key = new THREE.DirectionalLight(0xfff4e8, 1.5); key.position.set(-6, 9, 9).add(C); key.target.position.copy(C); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xffffff, 0.9); rim.position.set(13, 5, -6).add(C); rim.target.position.copy(C); scene.add(rim, rim.target);

  // ---------- floor with radial falloff ----------
  const floor = new THREE.Mesh(new THREE.CircleGeometry(15, 72), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 v;void main(){float r=length(v-.5)*2.;float g=pow(smoothstep(1.,0.,r),2.4);gl_FragColor=vec4(vec3(0.05,0.048,0.046)*g,1.);}' }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(C.x, -0.004, C.z); floor.renderOrder = -2; scene.add(floor);
  // headline lives in the 3D scene, behind the station, so the model passes in front of it
  const headC = document.createElement('canvas'), headT = new THREE.CanvasTexture(headC); headT.colorSpace = THREE.SRGBColorSpace;
  const headM = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: headT, transparent: true, depthWrite: false, color: new THREE.Color(3.2, 3.2, 3.2) }));
  headM.renderOrder = -5; headM.frustumCulled = false; camera.add(headM); scene.add(camera);
  const headS = { w: 1, h: 1, cy: 0, ok: false };
  const HEAD_Y = 3.86; // height on the mast where the headline centres in the still view: about halfway up the antenna, below the white sensors
  function drawHead() {
    const W = state.w, H = state.h; if (!W) return;
    const txt = cfg.headline.toUpperCase(), fam = getComputedStyle(root).fontFamily, x = headC.getContext('2d');
    let lines = [txt];
    if (W < 768) { // two balanced lines on phones so the headline stays large
      const wds = txt.split(' '); let best = 1, bd = 1e9;
      for (let i = 1; i < wds.length; i++) { const d = Math.abs(wds.slice(0, i).join(' ').length - wds.slice(i).join(' ').length); if (d < bd) { bd = d; best = i; } }
      if (wds.length > 1) lines = [wds.slice(0, best).join(' '), wds.slice(best).join(' ')];
    }
    x.font = `400 100px ${fam}`; if ('letterSpacing' in x) x.letterSpacing = '0px'; // same Graphie as the site headlines: Regular, normal tracking
    const widest = Math.max(...lines.map(l => x.measureText(l).width));
    const fs = Math.min(168, 100 * (W * (W < 768 ? 0.88 : 0.86)) / widest), lh = fs * 1.04;
    headC.width = Math.ceil(W * DPR); headC.height = Math.ceil((lh * lines.length + fs * 0.14) * DPR);
    x.font = `400 ${fs * DPR}px ${fam}`; if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach((l, i) => x.fillText(l, headC.width / 2, (fs * 0.07 + lh * (i + 0.54)) * DPR));
    headS.w = W; headS.h = lh * lines.length + fs * 0.14; headS.ok = true;
    headT.needsUpdate = true; kick();
  }
  (document.fonts && document.fonts.load ? document.fonts.load('400 100px Graphie').catch(() => {}) : Promise.resolve()).then(() => { drawHead(); root.classList.add('has-gl-head'); });

  // ---------- assets ----------
  let loaded = 0, total = 1;
  const tick = () => { loaded++; const p = loaded / total; loadEl.firstElementChild.textContent = 'Loading ' + Math.round(p * 100) + '%'; loadEl.style.setProperty('--p', p); };
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  let ktx = null;
  const texCache = {};
  function tex(name, srgb, tier = cfg.tex.tier) {
    const key = tier + '/' + name; if (texCache[key]) return texCache[key];
    const url = cfg.tex.base + (cfg.tex.ext === 'ktx2' ? tier + (cfg.tex.flat ? '_' : '/') : '') + name + '.' + cfg.tex.ext; total++;
    const fin = t => { t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = Math.min(8, maxAniso); t.needsUpdate = true; tick(); return t; };
    if (cfg.tex.ext === 'ktx2') {
      if (!ktx) ktx = new KTX2Loader().setTranscoderPath(CDN + 'basis/').detectSupport(renderer);
      return texCache[key] = ktx.loadAsync(url).then(fin).catch(e => { if (!cfg.dev || tier !== cfg.tex.tier) throw e; tick(); return null; });
    }
    return texCache[key] = new THREE.TextureLoader().loadAsync(url).then(fin).catch(e => { if (!cfg.dev) throw e; tick(); return null; });
  }
  const model = new THREE.Group(); scene.add(model);
  const byAtlas = {};
  async function materialFor(name, hasTangent) {
    const [atlas, cls] = name.includes('_') ? name.split('_') : ['', name];
    if (cls === 'led') return new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.97, 0.92).multiplyScalar(6), toneMapped: true });
    if (cls === 'screen') return new THREE.MeshStandardMaterial({ color: 0x020403, roughness: 0.15, emissive: new THREE.Color(0.004, 0.01, 0.007), emissiveIntensity: 2 });
    if (cls === 'dome') return new THREE.MeshPhysicalMaterial({ color: 0x030304, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.86 });
    const [map, nrm, orm] = await Promise.all([tex(atlas + '_basecolor', true), tex(atlas + '_normal', false), tex(atlas + '_orm', false)]);
    if (!map || !nrm || !orm) return new THREE.MeshPhysicalMaterial({ color: 0x0b0b0c, roughness: 0.42, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.3 });
    const base = { map, normalMap: nrm, aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, aoMapIntensity: 1 };
    const m = cls === 'paint' ? new THREE.MeshPhysicalMaterial({ ...base, clearcoat: 0.25, clearcoatRoughness: 0.32 }) : new THREE.MeshStandardMaterial(base);
    if (hasTangent) m.normalScale.set(1, -1);
    (byAtlas[atlas] = byAtlas[atlas] || []).push(m);
    if (cls !== 'decal') micro(m, cls === 'paint' ? '0.055' : '0.03', cls === 'paint' ? '380.0' : '520.0');
    if (cls === 'decal') { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; }
    return m;
  }
  // fine surface grain (paint orange peel) added in the shader so close-ups stay crisp beyond the baked texel size
  function micro(m, amp, scale) {
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vArsW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvArsW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vArsW;
float arsH(vec3 p){p=fract(p*0.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float arsN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(arsH(i),arsH(i+vec3(1,0,0)),f.x),mix(arsH(i+vec3(0,1,0)),arsH(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(arsH(i+vec3(0,0,1)),arsH(i+vec3(1,0,1)),f.x),mix(arsH(i+vec3(0,1,1)),arsH(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 q = vArsW * ${scale}; float fw = length(fwidth(q)); float fade = clamp(1.3 - fw * 1.1, 0.0, 1.0);
  if (fade > 0.0) { float e = 0.35; float n0 = arsN(q);
    vec3 g = vec3(arsN(q + vec3(e,0.,0.)) - n0, arsN(q + vec3(0.,e,0.)) - n0, arsN(q + vec3(0.,0.,e)) - n0) / e;
    normal = normalize(normal - mat3(viewMatrix) * g * ${amp} * fade); } }`);
    };
    m.customProgramCacheKey = () => 'ars-micro-' + amp + '-' + scale;
  }
  const draco = new DRACOLoader().setDecoderPath(CDN + 'draco/gltf/');
  const ready = new GLTFLoader().setDRACOLoader(draco).loadAsync(cfg.glb).then(async g => {
    tick();
    const meshes = []; g.scene.traverse(o => { if (o.isMesh) meshes.push(o); });
    await Promise.all(meshes.map(async o => { o.material = await materialFor(o.name, !!o.geometry.attributes.tangent); o.frustumCulled = false; }));
    model.add(g.scene); draco.dispose();
    buildContactShadow();
    renderer.compile(scene, camera);
  });
  // sharper textures after first paint (desktop only, not on data-saver connections)
  async function upgrade() {
    const hi = cfg.tex.hi; if (!hi || cfg.tex.ext !== 'ktx2' || mobile || (navigator.connection && navigator.connection.saveData)) return;
    for (const atlas of Object.keys(byAtlas)) {
      for (const [kind, srgb] of [['basecolor', true], ['orm', false], ['normal', false]]) {
        if (!(hi[kind] || []).includes(atlas)) continue;
        try {
          const t = await tex(atlas + '_' + kind, srgb, 'hi'); const olds = new Set();
          for (const m of byAtlas[atlas]) {
            if (kind === 'basecolor') { olds.add(m.map); m.map = t; }
            else if (kind === 'normal') { olds.add(m.normalMap); m.normalMap = t; }
            else { olds.add(m.aoMap); m.aoMap = m.roughnessMap = m.metalnessMap = t; }
          }
          olds.forEach(o => o && o !== t && o.dispose()); kick();
        } catch (e) { console.warn('[ARS] hi texture skipped', atlas, kind); }
      }
    }
  }

  // ---------- contact shadow (rendered once) ----------
  function buildContactShadow() {
    const S = 1024, W = 11, D = 7, H = 1.4;
    const a = new THREE.WebGLRenderTarget(S, S), b = new THREE.WebGLRenderTarget(S, S); a.texture.generateMipmaps = b.texture.generateMipmaps = false;
    const cam = new THREE.OrthographicCamera(-W / 2, W / 2, D / 2, -D / 2, 0, H); cam.position.set(C.x, 0, C.z); cam.up.set(0, 0, -1); cam.lookAt(C.x, 1, C.z);
    const depth = new THREE.MeshDepthMaterial(); depth.depthTest = true; depth.side = THREE.DoubleSide;
    depth.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );', 'gl_FragColor = vec4( vec3( 0.0 ), ( 1.0 - fragCoordZ ) );'); };
    const blurMat = (dir) => new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: dir } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'uniform sampler2D t;uniform vec2 d;varying vec2 v;void main(){vec4 s=vec4(0.);float w=0.;for(float i=-12.;i<=12.;i++){float g=exp(-i*i/60.);s+=texture2D(t,v+d*i)*g;w+=g;}gl_FragColor=s/w;}' });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null), qs = new THREE.Scene(), qc = new THREE.Camera(); qs.add(quad);
    const prevBg = scene.background, prevOv = scene.overrideMaterial; floor.visible = false; scene.background = null; scene.overrideMaterial = depth;
    renderer.setRenderTarget(a); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
    scene.overrideMaterial = prevOv; scene.background = prevBg; floor.visible = true;
    const pass = (src, dst, dir) => { quad.material = blurMat(dir); quad.material.uniforms.t.value = src.texture; renderer.setRenderTarget(dst); renderer.clear(); renderer.render(qs, qc); };
    for (const r of [3.2, 1.4]) { pass(a, b, new THREE.Vector2(r / S, 0)); pass(b, a, new THREE.Vector2(0, r / S)); }
    renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 1);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ map: a.texture, transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false }));
    pl.rotation.x = -Math.PI / 2; pl.scale.y = -1; pl.position.set(C.x, 0.002, C.z); pl.renderOrder = -1; scene.add(pl); b.dispose();
  }

  // ---------- camera rig ----------
  const state = { modal: false, active: -1, visible: false, w: 0, h: 0, t0: performance.now() };
  const cur = { t: C.clone(), az: -0.62, el: 0.13, d: 16 }, from = { t: new THREE.Vector3(), az: 0, el: 0, d: 0 }, to = { t: new THREE.Vector3(), az: 0, el: 0, d: 0 };
  let tw = 1, twDur = 1.5;
  const user = { yaw: 0, pitch: 0, vyaw: 0, vpitch: 0, tyaw: 0, tpitch: 0, zoom: 1, tzoom: 1, drag: false, px: 0, py: 0, mx: 0, my: 0 };
  const shift = { x: 0, y: 0, tx: 0, ty: 0 };
  function fit() { // distance that frames the whole station for the current aspect
    const a = state.w / Math.max(1, state.h), v = THREE.MathUtils.degToRad(camera.fov) / 2, hfov = Math.atan(Math.tan(v) * a);
    const usable = state.modal ? (a > 1 ? 0.58 : 0.95) : (a > 1 ? 0.74 : 0.95);
    return Math.max(3.55 / Math.tan(hfov * usable), 2.75 / Math.tan(v * (state.modal ? 0.8 : 0.86)));
  }
  function homeView() { return { t: C.clone().setY(state.modal ? 1.7 : 1.75), az: state.modal ? -0.55 : 0, el: state.modal ? 0.2 : 0.03, d: fit() }; } // the still view on the page is a straight front view; the full-screen view opens at three-quarter
  function go(v, dur = 1.5) {
    from.t.copy(cur.t); from.az = cur.az; from.el = cur.el; from.d = cur.d;
    to.t.copy(v.t.isVector3 ? v.t : new THREE.Vector3(...v.t)); to.el = v.el; to.d = v.d;
    let da = (v.az - cur.az) % (Math.PI * 2); if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2; to.az = cur.az + da;
    tw = reduce ? 1 : 0; twDur = dur; if (reduce) { cur.t.copy(to.t); cur.az = to.az; cur.el = to.el; cur.d = to.d; }
    user.tyaw = 0; user.tpitch = 0; user.tzoom = 1;
  }
  function hsView(h) { const a = state.w / Math.max(1, state.h); return { t: h.view.t, az: h.view.az, el: h.view.el, d: h.view.d * (a < 1 ? clamp(1.05 / a, 1, 2.4) : 1) }; }
  function select(i) {
    state.active = i;
    hs.forEach((h, k) => { h.el.classList.toggle('on', k === i); h.li.classList.toggle('on', k === i); h.li.firstElementChild.setAttribute('aria-expanded', k === i); });
    go(i < 0 ? homeView() : hsView(hs[i]), 1.6);
  }
  function setShift() { const a = state.w / Math.max(1, state.h); shift.tx = state.modal && a > 1 ? 0.21 : 0; shift.ty = state.modal && a <= 1 ? 0.2 : (!state.modal ? 0.05 : 0); }
  let lastFocus = null, busy = false, spacer = null;
  // keep the page still while the full-screen view is open (works with the site's Lenis smooth scroll when present)
  function pageLock(on) { const L = window.stLenis; if (L && L.stop) on ? L.stop() : L.start(); document.documentElement.style.overflow = on ? 'hidden' : ''; }
  function open(i = -1) {
    if (state.modal || busy) return; busy = true; lastFocus = document.activeElement;
    const r = root.getBoundingClientRect();
    spacer = document.createElement('div'); spacer.setAttribute('aria-hidden', 'true'); spacer.style.height = r.height + 'px';
    root.parentNode.insertBefore(spacer, root); pageLock(true);                  // a placeholder holds the section's place in the page
    root.style.setProperty('--ars-t', r.top + 'px'); root.style.setProperty('--ars-h', r.height + 'px');
    root.classList.add('is-modal'); void root.offsetHeight;                     // start exactly where the section sits
    root.classList.add('is-grow'); root.style.setProperty('--ars-t', '0px'); root.style.setProperty('--ars-h', innerHeight + 'px');
    state.modal = true; setShift(); user.yaw = user.pitch = 0;
    select(i); if (i < 0) go(homeView(), 1.6);                                   // the camera glides from the page view into the full view
    setTimeout(() => { root.classList.remove('is-grow'); root.style.setProperty('--ars-h', '100%'); busy = false; $('.ars-x').focus({ preventScroll: true }); }, 1000);
  }
  function close() {
    if (!state.modal || busy) return; busy = true;
    const ph = spacer ? spacer.offsetHeight : root.offsetHeight;
    const top = Math.round((spacer || root).getBoundingClientRect().top + scrollY), L = window.stLenis;
    const align = () => { scrollTo(0, top); if (L && L.scrollTo) L.scrollTo(top, { immediate: true, force: true }); };
    align();                                                                         // behind the full view, line the page up with the section
    root.classList.add('is-closing');
    root.style.setProperty('--ars-h', innerHeight + 'px'); void root.offsetHeight;
    root.classList.add('is-grow'); root.style.setProperty('--ars-h', ph + 'px');   // shrink back into the page
    state.modal = false; setShift(); state.active = -1; hs.forEach(h => { h.el.classList.remove('on'); h.li.classList.remove('on'); });
    user.yaw = user.pitch = user.tyaw = user.tpitch = 0; user.zoom = user.tzoom = 1; user.mx = user.my = 0; user.drag = false;
    go(homeView(), 1.2);
    setTimeout(() => {
      root.classList.remove('is-grow', 'is-modal', 'is-closing'); root.style.removeProperty('--ars-t'); root.style.removeProperty('--ars-h'); if (spacer) { spacer.remove(); spacer = null; }
      pageLock(false); align(); busy = false; if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }, 1000);
  }
  $('.ars-btn').addEventListener('click', () => open(-1));
  $('.ars-x').addEventListener('click', close);
  const nav = root.querySelectorAll('.ars-nav button');
  nav[0].addEventListener('click', () => select((state.active <= 0 ? hs.length : state.active) - 1));
  nav[1].addEventListener('click', () => select((state.active + 1) % hs.length));
  addEventListener('keydown', e => { if (!state.modal) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') nav[1].click(); if (e.key === 'ArrowLeft') nav[0].click(); });

  // pointer: the inline section is a still view; nothing moves until Launch. In the full-screen view, drag to orbit with inertia: free 360 in overview, limited and sprung on a feature.
  canvas.addEventListener('pointerdown', e => { if (!state.modal) return; user.drag = true; user.px = e.clientX; user.py = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!state.modal) { user.mx = user.my = 0; return; }
    const r = canvas.getBoundingClientRect(); user.mx = ((e.clientX - r.left) / r.width - 0.5) * 2; user.my = ((e.clientY - r.top) / r.height - 0.5) * 2;
    if (!user.drag) return; const dx = e.clientX - user.px, dy = e.clientY - user.py; user.px = e.clientX; user.py = e.clientY;
    user.tyaw -= dx * 0.0042; user.tpitch += dy * 0.003;
    if (state.active >= 0) { user.tyaw = clamp(user.tyaw, -0.55, 0.55); user.tpitch = clamp(user.tpitch, -0.14, 0.3); }
  });
  const up = () => { user.drag = false; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { if (!state.modal) return; e.preventDefault(); user.tzoom = clamp(user.tzoom * Math.exp(e.deltaY * 0.0011), 0.72, 1.3); }, { passive: false });

  // ---------- frame ----------
  function resize() {
    const w = root.clientWidth, h = innerHeight; if (!w || !h || (w === state.w && h === state.h)) return; state.w = w; state.h = h; root.style.setProperty('--ars-vh', h + 'px');
    renderer.setSize(w, h, false); composer.setSize(w, h); kick(); camera.aspect = w / h; camera.updateProjectionMatrix(); setShift(); drawHead();
    if (tw >= 1 && state.active < 0) { const hv = homeView(); cur.d = hv.d; }
  }
  new ResizeObserver(resize).observe(root); addEventListener('resize', resize);
  const v3 = new THREE.Vector3(), camDir = new THREE.Vector3();
  let last = performance.now(), raf = 0, started = false;
  // render on demand: the inline view is a still, so only redraw when the camera, headline or textures change (keeps page scrolling smooth)
  let dirty = 3, sig = '', lastCrop = null;
  function kick() { dirty = 3; }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (tw < 1) { tw = Math.min(1, tw + dt / twDur); const k = ease(tw); cur.t.lerpVectors(from.t, to.t, k); cur.az = from.az + (to.az - from.az) * k; cur.el = from.el + (to.el - from.el) * k; cur.d = from.d + (to.d - from.d) * k; }
    if (!user.drag && state.active >= 0) { user.tyaw *= Math.exp(-dt * 1.6); user.tpitch *= Math.exp(-dt * 1.6); }
    const kd = 1 - Math.exp(-dt * 6.5);
    user.yaw += (user.tyaw - user.yaw) * kd; user.pitch += (user.tpitch - user.pitch) * kd; user.zoom += (user.tzoom - user.zoom) * kd;
    shift.x += (shift.tx - shift.x) * kd; shift.y += (shift.ty - shift.y) * kd;
    const time = (now - state.t0) / 1000, still = !state.modal, drift = reduce || still ? 0 : Math.sin(time * 0.23) * 0.035, par = reduce || user.drag || still ? 0 : 1;
    const az = cur.az + user.yaw + drift - user.mx * 0.03 * par;
    const el = clamp(cur.el + user.pitch + user.my * 0.012 * par, 0.03, 1.25), d = cur.d * user.zoom;
    camera.position.set(cur.t.x + d * Math.cos(el) * Math.sin(az), cur.t.y + d * Math.sin(el), cur.t.z + d * Math.cos(el) * Math.cos(az));
    camera.lookAt(cur.t);
    const W = state.w, H = state.h; camera.setViewOffset(W, H, shift.x * W, shift.y * H, W, H);
    const crop = (H - root.clientHeight) / 2; if (crop !== lastCrop) { lastCrop = crop; canvas.style.transform = `translateY(${(-crop).toFixed(1)}px)`; } // canvas is window-sized and centred on the section box
    const headTop = crop + clamp(root.clientHeight * 0.11, 72, 120);
    { // headline plane: fixed on screen, far behind the model
      const D = d + 9, vh = 2 * D * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), vw = vh * camera.aspect;
      headM.visible = headS.ok; headM.material.opacity += ((state.modal ? 0 : 1) - headM.material.opacity) * kd;
      headM.scale.set(vw * headS.w / W, vh * headS.h / H, 1);
      if (W >= 768 && !state.modal && tw >= 1) { camera.updateMatrixWorld(); v3.set(C.x, HEAD_Y, C.z).project(camera); headS.cy = Math.max(headTop + headS.h / 2, (1 - v3.y) / 2 * H); } // follows the mast; never higher than the default spot, so it stays clear of the top edge on short screens
      const cy = W >= 768 && headS.cy ? headS.cy : headTop + headS.h / 2; // phones keep the two-line headline at the top of the section
      headM.position.set(shift.x * vw, (0.5 - cy / H) * vh - shift.y * vh, -D);
    }
    const s = state.modal ? '' : [camera.position.x, camera.position.y, camera.position.z, shift.x, shift.y, headM.material.opacity, headM.position.y, W, H, crop].map(v => v.toFixed(4)).join();
    if (state.modal || s !== sig || dirty > 0) { composer.render(dt); sig = s; if (dirty > 0) dirty--; }
    // hotspots
    camera.getWorldPosition(camDir);
    for (const h of hs) {
      v3.copy(h.p).project(camera); const x = (v3.x * 0.5 + 0.5) * W, y = (-v3.y * 0.5 + 0.5) * H;
      const facing = v3.copy(camDir).sub(h.p).normalize().dot(h.nrm);
      const under = state.modal && ((x > W - 96 && y < 110) || (W < 768 ? y > H * 0.58 || y < 120 : x > W - Math.min(W * 0.36, 440) - 64));
      const vis = state.modal && facing > 0.08 && x > 10 && x < W - 10 && y > 10 && y < H - 10 && started && !(under && h !== hs[state.active]);
      h.el.style.transform = `translate3d(${x.toFixed(1)}px,${(y - crop).toFixed(1)}px,0)`; h.el.classList.toggle('vis', vis); h.el.classList.toggle('hid', !vis);
    }
  }
  new IntersectionObserver(es => { state.visible = es[0].isIntersecting; cancelAnimationFrame(raf); if (state.visible) { last = performance.now(); raf = requestAnimationFrame(frame); } }, { rootMargin: '200px' }).observe(root);
  resize();
  ready.then(() => { resize(); kick(); const hv = homeView(); Object.assign(cur, { az: hv.az, el: hv.el, d: hv.d }); cur.t.copy(hv.t); started = true; root.classList.add('is-ready'); setTimeout(upgrade, 1800); })
       .catch(e => { console.error('[ARS]', e); loadEl.firstElementChild.textContent = '3D view unavailable'; if (cfg.fallback) cfg.fallback(root, e); });
  const shot = (type = 'image/jpeg', q = 0.93) => { composer.render(0); return canvas.toDataURL(type, q); };
  return { open, close, select, shot, renderer, scene, camera, cfg, state, cur };
}
