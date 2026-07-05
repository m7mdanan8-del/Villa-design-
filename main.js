import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Sky } from 'three/addons/objects/Sky.js';

// ---------------------------------------------------------------------------
// Renderer / scene / camera
// ---------------------------------------------------------------------------

const container = document.getElementById('app');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.72;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 800);
camera.position.set(26, 9, 30);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 2.2, 3);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minDistance = 8;
controls.maxDistance = 120;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.35;

// ---------------------------------------------------------------------------
// Procedural textures (no external assets needed)
// ---------------------------------------------------------------------------

function canvasTexture(size, draw, repeatX = 1, repeatY = 1, srgb = true) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

// Smooth value noise on a canvas-sized grid
function valueNoise(size, grid) {
  const g = grid + 1;
  const rnd = new Float32Array(g * g);
  for (let i = 0; i < rnd.length; i++) rnd[i] = Math.random();
  const out = new Float32Array(size * size);
  const cell = size / grid;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
      const fx = (x / cell) - gx, fy = (y / cell) - gy;
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const a = rnd[gy * g + gx], b = rnd[gy * g + gx + 1];
      const c2 = rnd[(gy + 1) * g + gx], d = rnd[(gy + 1) * g + gx + 1];
      out[y * size + x] = a + (b - a) * sx + (c2 - a) * sy + (a - b - c2 + d) * sx * sy;
    }
  }
  return out;
}

function grassTexture() {
  return canvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#49702f';
    ctx.fillRect(0, 0, s, s);
    const noise = valueNoise(s, 16);
    const img = ctx.getImageData(0, 0, s, s);
    for (let i = 0; i < s * s; i++) {
      const n = noise[i] * 40 - 20;
      img.data[i * 4] += n; img.data[i * 4 + 1] += n; img.data[i * 4 + 2] += n * 0.6;
    }
    ctx.putImageData(img, 0, 0);
    // grass blade streaks
    for (let i = 0; i < 9000; i++) {
      const x = Math.random() * s, y = Math.random() * s;
      const shade = 40 + Math.random() * 80;
      ctx.strokeStyle = `rgba(${shade * 0.55}, ${shade}, ${shade * 0.35}, 0.35)`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 3, y - 2 - Math.random() * 5);
      ctx.stroke();
    }
  }, 30, 30);
}

function paverTexture() {
  return canvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#9b968e';
    ctx.fillRect(0, 0, s, s);
    const tiles = 4, t = s / tiles;
    for (let i = 0; i < tiles; i++) {
      for (let j = 0; j < tiles; j++) {
        const v = 148 + Math.random() * 26;
        ctx.fillStyle = `rgb(${v}, ${v - 3}, ${v - 8})`;
        ctx.fillRect(i * t + 3, j * t + 3, t - 6, t - 6);
        // speckle
        for (let k = 0; k < 220; k++) {
          const a = Math.random() * 0.14;
          ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
          ctx.fillRect(i * t + 3 + Math.random() * (t - 6), j * t + 3 + Math.random() * (t - 6), 1.5, 1.5);
        }
      }
    }
  }, 14, 14);
}

function woodTexture() {
  return canvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(0, 0, s, s);
    const planks = 8, p = s / planks;
    for (let i = 0; i < planks; i++) {
      const base = 96 + Math.random() * 34;
      ctx.fillStyle = `rgb(${base + 26}, ${base - 8}, ${base - 46})`;
      ctx.fillRect(0, i * p + 1, s, p - 2);
      // grain
      for (let k = 0; k < 46; k++) {
        ctx.strokeStyle = `rgba(46, 26, 10, ${0.05 + Math.random() * 0.13})`;
        ctx.lineWidth = 0.6 + Math.random() * 1.1;
        const y = i * p + Math.random() * p;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(s * 0.3, y + (Math.random() - 0.5) * 6, s * 0.7, y + (Math.random() - 0.5) * 6, s, y);
        ctx.stroke();
      }
    }
  }, 1, 1);
}

function plasterBump() {
  return canvasTexture(256, (ctx, s) => {
    const noise = valueNoise(s, 64);
    const img = ctx.createImageData(s, s);
    for (let i = 0; i < s * s; i++) {
      const v = 128 + (noise[i] - 0.5) * 56 + (Math.random() - 0.5) * 22;
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, 6, 3, false);
}

function poolTileTexture() {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#7fc4d8';
    ctx.fillRect(0, 0, s, s);
    const tiles = 8, t = s / tiles;
    for (let i = 0; i < tiles; i++) {
      for (let j = 0; j < tiles; j++) {
        const v = Math.random();
        ctx.fillStyle = `rgb(${120 + v * 40}, ${190 + v * 30}, ${210 + v * 30})`;
        ctx.fillRect(i * t + 1, j * t + 1, t - 2, t - 2);
      }
    }
  }, 6, 3);
}

// Height-field -> normal map, used for pool water ripples
function waterNormalTexture() {
  const s = 256;
  const h = new Float32Array(s * s);
  for (const grid of [8, 16, 32]) {
    const n = valueNoise(s, grid);
    for (let i = 0; i < s * s; i++) h[i] += n[i] * (8 / grid);
  }
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(s, s);
  const amp = 90;
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const xl = h[y * s + ((x - 1 + s) % s)], xr = h[y * s + ((x + 1) % s)];
      const yu = h[((y - 1 + s) % s) * s + x], yd = h[((y + 1) % s) * s + x];
      const v = new THREE.Vector3((xl - xr) * amp, (yu - yd) * amp, 1).normalize();
      const i = (y * s + x) * 4;
      img.data[i] = (v.x * 0.5 + 0.5) * 255;
      img.data[i + 1] = (v.y * 0.5 + 0.5) * 255;
      img.data[i + 2] = (v.z * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------

const MAT = {
  plaster: new THREE.MeshStandardMaterial({
    color: 0xf2efe6, roughness: 0.92,
    bumpMap: plasterBump(), bumpScale: 0.6,
  }),
  plasterDark: new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.88 }),
  wood: new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.72 }),
  frame: new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.4, metalness: 0.75 }),
  glass: new THREE.MeshPhysicalMaterial({
    color: 0xa8c8d0, roughness: 0.06, metalness: 0,
    transmission: 0.85, thickness: 0.05, ior: 1.5,
    envMapIntensity: 0.8,
  }),
  railGlass: new THREE.MeshPhysicalMaterial({
    color: 0xcfe8ee, roughness: 0.05, metalness: 0,
    transparent: true, opacity: 0.28, envMapIntensity: 1.3, side: THREE.DoubleSide,
  }),
  paver: new THREE.MeshStandardMaterial({ map: paverTexture(), roughness: 0.9 }),
  grass: new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 1 }),
  poolTile: new THREE.MeshStandardMaterial({ map: poolTileTexture(), roughness: 0.35 }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.95 }),
  frond: new THREE.MeshStandardMaterial({ color: 0x2e6b28, roughness: 0.85, side: THREE.DoubleSide }),
  hedge: new THREE.MeshStandardMaterial({ color: 0x2f5e26, roughness: 0.95 }),
  floorWood: new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.55 }),
  sofa: new THREE.MeshStandardMaterial({ color: 0xb9b2a6, roughness: 0.95 }),
  white: new THREE.MeshStandardMaterial({ color: 0xf5f5f2, roughness: 0.8 }),
};
MAT.floorWood.map = MAT.floorWood.map.clone();
MAT.floorWood.map.repeat.set(6, 4);

function box(w, h, d, mat, x, y, z, parent = scene, castShadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// ---------------------------------------------------------------------------
// Sky, sun, environment reflections
// ---------------------------------------------------------------------------

const sky = new Sky();
sky.scale.setScalar(2000);
scene.add(sky);
sky.material.uniforms.turbidity.value = 2.5;
sky.material.uniforms.rayleigh.value = 1.0;
sky.material.uniforms.mieCoefficient.value = 0.004;
sky.material.uniforms.mieDirectionalG.value = 0.85;

const sun = new THREE.Vector3();
const sunLight = new THREE.DirectionalLight(0xffffff, 3.2);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(4096, 4096);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 160;
sunLight.shadow.camera.left = -45;
sunLight.shadow.camera.right = 45;
sunLight.shadow.camera.top = 45;
sunLight.shadow.camera.bottom = -45;
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.02;
scene.add(sunLight);
scene.add(sunLight.target);

const hemi = new THREE.HemisphereLight(0xbdd7ee, 0x5a6a4a, 0.5);
scene.add(hemi);

// Warm interior lights — fade in as the sun goes down
const interiorLight = new THREE.PointLight(0xffc588, 0, 18, 2);
interiorLight.position.set(-2, 2.6, -1);
scene.add(interiorLight);
const interiorLight2 = new THREE.PointLight(0xffc588, 0, 14, 2);
interiorLight2.position.set(2, 5.6, -1.5);
scene.add(interiorLight2);
const poolLight = new THREE.PointLight(0x66ccee, 0, 10, 2);
poolLight.position.set(5, -0.6, 8.5);
scene.add(poolLight);

const pendantMat = new THREE.MeshStandardMaterial({
  color: 0x222222, emissive: 0xffc588, emissiveIntensity: 3,
});

const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;

function updateSun(elevationDeg, azimuthDeg) {
  const phi = THREE.MathUtils.degToRad(90 - elevationDeg);
  const theta = THREE.MathUtils.degToRad(azimuthDeg);
  sun.setFromSphericalCoords(1, phi, theta);

  sky.material.uniforms.sunPosition.value.copy(sun);
  sunLight.position.copy(sun).multiplyScalar(90);
  sunLight.target.position.set(0, 0, 0);

  // Warmer, dimmer light near the horizon
  const t = THREE.MathUtils.clamp(elevationDeg / 35, 0, 1);
  sunLight.color.setHSL(0.085 + 0.045 * t, 0.9 - 0.55 * t, 0.62 + 0.28 * t);
  sunLight.intensity = 0.7 + 2.6 * t;
  hemi.intensity = 0.14 + 0.42 * t;

  const dusk = 1 - THREE.MathUtils.clamp((elevationDeg - 4) / 12, 0, 1);
  interiorLight.intensity = dusk * 90;
  interiorLight2.intensity = dusk * 50;
  poolLight.intensity = dusk * 35;
  pendantMat.emissiveIntensity = 0.5 + dusk * 6;
  renderer.toneMappingExposure = 0.72 - dusk * 0.16;
  if (scene.fog) {
    scene.fog.color.copy(new THREE.Color(0xdce9f2).lerp(new THREE.Color(0xd8a878), dusk));
  }

  // Rebuild environment map so glass / water reflect the current sky
  if (envRT) envRT.dispose();
  const envScene = new THREE.Scene();
  envScene.add(sky);
  envRT = pmrem.fromScene(envScene);
  scene.add(sky); // fromScene detached it
  scene.environment = envRT.texture;

}

// ---------------------------------------------------------------------------
// Terrain
// ---------------------------------------------------------------------------

// Grass disc with a cut-out where the pool basin is dug in.
// Same (x, -z) shape coordinates as the terrace below.
const groundShape = new THREE.Shape();
groundShape.absarc(0, 0, 220, 0, Math.PI * 2, false);
const poolCut = new THREE.Path();
poolCut.moveTo(-1, -11.5); poolCut.lineTo(8, -11.5); poolCut.lineTo(8, -7.5); poolCut.lineTo(-1, -7.5);
poolCut.closePath();
groundShape.holes.push(poolCut);
MAT.grass.map.repeat.set(1 / 14, 1 / 14); // ShapeGeometry UVs are in meters
const ground = new THREE.Mesh(new THREE.ShapeGeometry(groundShape, 64), MAT.grass);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Distant treeline ring to soften the horizon
function treelineTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 1024, 128);
  for (let layer = 0; layer < 2; layer++) {
    ctx.fillStyle = layer === 0 ? 'rgba(74, 96, 74, 0.9)' : 'rgba(52, 74, 52, 0.95)';
    let x = 0;
    ctx.beginPath();
    ctx.moveTo(0, 128);
    while (x < 1024) {
      const w = 24 + Math.random() * 46;
      const h = 34 + Math.random() * (layer === 0 ? 42 : 30);
      ctx.arc(x + w / 2, 128 - h + w * 0.2, w * 0.55, Math.PI, 0);
      x += w * 0.7;
    }
    ctx.lineTo(1024, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(10, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const treeline = new THREE.Mesh(
  new THREE.CylinderGeometry(170, 170, 16, 64, 1, true),
  new THREE.MeshBasicMaterial({
    map: treelineTexture(), transparent: true, side: THREE.BackSide,
    depthWrite: false, fog: true,
  })
);
treeline.position.y = 8;
scene.add(treeline);

scene.fog = new THREE.Fog(0xdce9f2, 70, 420);

// Terrace slab around the house and pool, with a cut-out for the pool basin.
// Shape is built in (x, -z) coordinates: rotation.x = -PI/2 maps shape +y to world -z.
{
  const shape = new THREE.Shape();
  shape.moveTo(-15, -15); shape.lineTo(15, -15); shape.lineTo(15, 7); shape.lineTo(-15, 7);
  shape.closePath();
  const hole = new THREE.Path(); // pool opening: x -1..8, z 7.5..11.5
  hole.moveTo(-1, -11.5); hole.lineTo(8, -11.5); hole.lineTo(8, -7.5); hole.lineTo(-1, -7.5);
  hole.closePath();
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false });
  const mat = MAT.paver.clone();
  mat.map = MAT.paver.map.clone();
  mat.map.repeat.set(0.5, 0.5); // extrude UVs are in meters -> 0.5m pavers
  const terrace = new THREE.Mesh(geo, mat);
  terrace.rotation.x = -Math.PI / 2;
  terrace.receiveShadow = true;
  scene.add(terrace);
}

// Driveway
box(6, 0.1, 14, MAT.plasterDark, -14, 0.05, 14, scene, false);

// ---------------------------------------------------------------------------
// The villa
// ---------------------------------------------------------------------------

const villa = new THREE.Group();
scene.add(villa);

// ---- Ground floor -----------------------------------------------------------
// Solid rear/side volume
box(16, 3.4, 6, MAT.plaster, 0, 1.7 + 0.12, -3, villa);
// West solid wing (kitchen block)
box(4.5, 3.4, 4, MAT.plaster, -5.75, 1.7 + 0.12, 1, villa);
// Wood-slat feature wall on the east side
const slatGroup = new THREE.Group();
villa.add(slatGroup);
for (let i = 0; i < 14; i++) {
  box(0.12, 3.3, 0.3, MAT.wood, 8.06, 1.75 + 0.12, -5.8 + i * 0.42, slatGroup);
}
// interior floor + ceiling of the glazed living space
box(12, 0.1, 5, MAT.floorWood, 1.5, 0.2, 0.6, villa, false);
box(12.6, 0.25, 5.6, MAT.white, 1.2, 3.42, 0.6, villa);

// Floor-to-ceiling glazing across the front of the living space
function glazedWall(width, height, x, y, z, panels, parent, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);
  const pw = width / panels;
  // top & bottom rails
  box(width, 0.08, 0.1, MAT.frame, 0, height - 0.04, 0, g);
  box(width, 0.08, 0.1, MAT.frame, 0, 0.04, 0, g);
  for (let i = 0; i <= panels; i++) {
    box(0.07, height, 0.1, MAT.frame, -width / 2 + i * pw, height / 2, 0, g);
  }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(width, height - 0.16), MAT.glass);
  glass.position.set(0, height / 2, 0);
  g.add(glass);
  return g;
}
glazedWall(12, 3.2, 1.5, 0.12, 3.1, 6, villa);              // front living glass
glazedWall(4.8, 3.2, 7.9, 0.12, 0.6, 3, villa, Math.PI / 2); // east glass

// Ground-floor roof slab (cantilevers over the terrace)
box(18.5, 0.35, 12.2, MAT.plaster, 0.4, 3.72, -0.6, villa);
box(18.7, 0.12, 12.4, MAT.plasterDark, 0.4, 3.52, -0.6, villa);

// ---- Upper floor ------------------------------------------------------------
// Main bedroom volume, offset for a modern stacked look
box(11, 3.1, 6.5, MAT.plaster, -1.5, 3.9 + 1.55, -2.4, villa);
// Dark accent volume
box(4.5, 3.1, 6.9, MAT.plasterDark, 3.9, 3.9 + 1.55, -2.6, villa);

// Upper-floor strip windows
function stripWindow(w, h, x, y, z, parent) {
  box(w + 0.15, h + 0.15, 0.12, MAT.frame, x, y, z, parent);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), MAT.glass);
  glass.position.set(x, y, z + 0.08);
  parent.add(glass);
}
stripWindow(7.5, 1.7, -2.5, 5.6, 0.86, villa);   // front bedroom glass
stripWindow(3.2, 1.5, 3.9, 5.6, 0.92, villa);    // accent volume window
stripWindow(2.2, 1.3, -5.2, 5.6, -5.72, villa);  // rear window

// Upper roof slab
box(17, 0.35, 7.6, MAT.plaster, 0.9, 7.15, -2.5, villa);
box(17.2, 0.1, 7.8, MAT.plasterDark, 0.9, 6.97, -2.5, villa);

// ---- Balcony ----------------------------------------------------------------
box(8, 0.22, 2.4, MAT.plaster, -2.5, 3.95, 1.6, villa);
box(8, 0.06, 2.4, MAT.wood, -2.5, 4.1, 1.6, villa, false);
// glass railing
const rail = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 1.0), MAT.railGlass);
rail.position.set(-2.5, 4.65, 2.78);
villa.add(rail);
for (const side of [-1, 1]) {
  const railS = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.0), MAT.railGlass);
  railS.rotation.y = Math.PI / 2;
  railS.position.set(-2.5 + side * 3.9, 4.65, 1.6);
  villa.add(railS);
}
box(7.9, 0.05, 0.05, MAT.frame, -2.5, 5.17, 2.78, villa);

// ---- Interior furniture (visible through the glass) -------------------------
const interior = new THREE.Group();
villa.add(interior);
// sofa
box(3.2, 0.45, 1.1, MAT.sofa, 0.5, 0.5, -0.6, interior);
box(3.2, 0.6, 0.3, MAT.sofa, 0.5, 0.95, -1.15, interior);
// coffee table
box(1.3, 0.06, 0.7, MAT.wood, 0.5, 0.65, 0.8, interior);
box(0.08, 0.3, 0.08, MAT.frame, 0.05, 0.45, 0.6, interior);
box(0.08, 0.3, 0.08, MAT.frame, 0.95, 0.45, 0.6, interior);
box(0.08, 0.3, 0.08, MAT.frame, 0.05, 0.45, 1.0, interior);
box(0.08, 0.3, 0.08, MAT.frame, 0.95, 0.45, 1.0, interior);
// dining table + warm pendant glow
box(2.2, 0.07, 1.0, MAT.wood, 4.8, 1.0, -0.4, interior);
const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), pendantMat);
pendant.position.set(4.8, 2.6, -0.4);
interior.add(pendant);

// ---- Entrance ---------------------------------------------------------------
box(0.35, 3.4, 4.4, MAT.wood, -8.2, 1.7 + 0.12, -3, villa); // entry feature wall
box(1.4, 2.6, 0.14, MAT.wood, -8.42, 1.42, -2.2, villa);    // door
box(0.05, 0.7, 0.05, MAT.frame, -8.52, 1.42, -1.8, villa);  // handle
// entrance path
const pathMat = MAT.paver.clone();
pathMat.map = MAT.paver.map.clone();
pathMat.map.repeat.set(1, 1);
for (let i = 0; i < 5; i++) {
  box(1.5, 0.07, 0.9, pathMat, -11.5 - i * 1.6, 0.05, -2.2, scene, false);
}

// ---------------------------------------------------------------------------
// Pool
// ---------------------------------------------------------------------------

const POOL = { x: 3.5, z: 9.5, w: 9, d: 4, depth: 1.6 };

// basin (tiled walls + floor)
box(POOL.w, 0.15, POOL.d, MAT.poolTile, POOL.x, -POOL.depth, POOL.z, scene, false);
box(POOL.w, POOL.depth, 0.15, MAT.poolTile, POOL.x, -POOL.depth / 2, POOL.z - POOL.d / 2, scene, false);
box(POOL.w, POOL.depth, 0.15, MAT.poolTile, POOL.x, -POOL.depth / 2, POOL.z + POOL.d / 2, scene, false);
box(0.15, POOL.depth, POOL.d, MAT.poolTile, POOL.x - POOL.w / 2, -POOL.depth / 2, POOL.z, scene, false);
box(0.15, POOL.depth, POOL.d, MAT.poolTile, POOL.x + POOL.w / 2, -POOL.depth / 2, POOL.z, scene, false);

// stone coping around the edge
box(POOL.w + 0.9, 0.14, 0.45, MAT.white, POOL.x, 0.13, POOL.z - POOL.d / 2 - 0.22, scene, false);
box(POOL.w + 0.9, 0.14, 0.45, MAT.white, POOL.x, 0.13, POOL.z + POOL.d / 2 + 0.22, scene, false);
box(0.45, 0.14, POOL.d, MAT.white, POOL.x - POOL.w / 2 - 0.22, 0.13, POOL.z, scene, false);
box(0.45, 0.14, POOL.d, MAT.white, POOL.x + POOL.w / 2 + 0.22, 0.13, POOL.z, scene, false);

// clear rippling water: you see the tiled bottom through it, with
// physically-correct fresnel reflections of the sky at glancing angles
const waterRipples = waterNormalTexture();
waterRipples.repeat.set(2, 1);
const waterMat = new THREE.MeshPhysicalMaterial({
  color: 0xbfe8f0,
  transmission: 0.97,
  roughness: 0.04,
  ior: 1.33,
  metalness: 0,
  normalMap: waterRipples,
  normalScale: new THREE.Vector2(0.09, 0.09),
  thickness: 1.4,
  attenuationColor: new THREE.Color(0x2fa6c0),
  attenuationDistance: 1.8,
});
const water = new THREE.Mesh(new THREE.PlaneGeometry(POOL.w - 0.1, POOL.d - 0.1), waterMat);
water.rotation.x = -Math.PI / 2;
water.position.set(POOL.x, -0.12, POOL.z);
scene.add(water);

// ---------------------------------------------------------------------------
// Pool furniture
// ---------------------------------------------------------------------------

function lounger(x, z, rotY) {
  const g = new THREE.Group();
  g.position.set(x, 0.12, z);
  g.rotation.y = rotY;
  scene.add(g);
  box(0.7, 0.12, 1.9, MAT.white, 0, 0.3, 0, g);
  const back = box(0.7, 0.1, 0.85, MAT.white, 0, 0.62, -1.15, g);
  back.rotation.x = -0.6;
  back.position.z = -0.98; back.position.y = 0.52;
  for (const [lx, lz] of [[-0.28, -0.8], [0.28, -0.8], [-0.28, 0.8], [0.28, 0.8]]) {
    box(0.06, 0.26, 0.06, MAT.frame, lx, 0.12, lz, g);
  }
}
lounger(0.8, 13.2, 0);
lounger(2.2, 13.2, 0);

// umbrella
const umb = new THREE.Group();
umb.position.set(6.5, 0.12, 13.2);
scene.add(umb);
box(0.07, 2.6, 0.07, MAT.frame, 0, 1.3, 0, umb);
const canopy = new THREE.Mesh(
  new THREE.ConeGeometry(1.7, 0.5, 10),
  new THREE.MeshStandardMaterial({ color: 0xd9d3c4, roughness: 0.9, side: THREE.DoubleSide })
);
canopy.position.y = 2.55;
canopy.castShadow = true;
umb.add(canopy);

// ---------------------------------------------------------------------------
// Landscaping
// ---------------------------------------------------------------------------

function palmTree(x, z, height = 6, lean = 0.12) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  scene.add(g);
  const segs = 7;
  let px = 0, py = 0;
  for (let i = 0; i < segs; i++) {
    const h = height / segs;
    const r0 = 0.22 * (1 - i / (segs + 3));
    const r1 = 0.22 * (1 - (i + 1) / (segs + 3));
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 8), MAT.trunk);
    px += lean * (i / segs);
    seg.position.set(px, py + h / 2, 0);
    seg.rotation.z = -lean * 0.8;
    seg.castShadow = true;
    g.add(seg);
    py += h * 0.98;
  }
  // fronds: curved planes fanned around the crown
  const crown = new THREE.Group();
  crown.position.set(px, py + 0.1, 0);
  g.add(crown);
  const frondGeo = new THREE.PlaneGeometry(0.55, 3.2, 1, 10);
  const pos = frondGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);                       // -1.6 .. 1.6 along the frond
    const tt = THREE.MathUtils.clamp((y + 1.6) / 3.2, 0, 1); // 0 at base, 1 at tip
    pos.setZ(i, -Math.pow(tt, 1.8) * 1.4);       // droop toward the tip
    pos.setX(i, pos.getX(i) * (1 - tt * 0.85));  // taper
  }
  frondGeo.computeVertexNormals();
  for (let i = 0; i < 11; i++) {
    // each frond hangs outward from the crown on its own rotated holder
    const holder = new THREE.Group();
    holder.rotation.y = (i / 11) * Math.PI * 2 + Math.random() * 0.2;
    const f2 = new THREE.Mesh(frondGeo, MAT.frond);
    f2.position.z = 1.1;
    f2.rotation.x = -0.55 - Math.random() * 0.3;
    f2.castShadow = true;
    holder.add(f2);
    crown.add(holder);
  }
  return g;
}

palmTree(13.5, 10, 6.5, 0.35);
palmTree(15.5, 5, 5.5, -0.2);
palmTree(-13, 6, 7, 0.25);
palmTree(-16, -4, 6, -0.3);
palmTree(12, -8, 5.8, 0.15);

// hedges along the back and side
for (const [w, d, x, z] of [
  [26, 1.2, 0, -13], [1.2, 18, -19, -3], [1.2, 16, 19.5, 2],
]) {
  const hedge = box(w, 1.5, d, MAT.hedge, x, 0.75, z);
  hedge.castShadow = true;
}

// bushes
function bush(x, z, r) {
  const geo = new THREE.IcosahedronGeometry(r, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    v.multiplyScalar(1 + (Math.random() - 0.5) * 0.25);
    p.setXYZ(i, v.x, v.y * 0.75, v.z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, MAT.hedge);
  m.position.set(x, r * 0.55, z);
  m.castShadow = true;
  m.receiveShadow = true;
  scene.add(m);
}
bush(-9.5, 5.5, 0.8);
bush(-10.8, 4.2, 0.6);
bush(9.5, 1.5, 0.7);
bush(10.6, 3.0, 0.55);
bush(-11.5, 12, 0.9);
bush(14, 14.5, 0.7);

// stepping stones to the pool
for (let i = 0; i < 3; i++) {
  box(0.9, 0.06, 0.6, MAT.white, 1.5 + i * 0.2, 0.14, 5.9 + i * 1.0, scene, false);
}

// ---------------------------------------------------------------------------
// UI wiring
// ---------------------------------------------------------------------------

const elevSlider = document.getElementById('elevation');
const azimSlider = document.getElementById('azimuth');
const elevVal = document.getElementById('elevVal');
const azimVal = document.getElementById('azimVal');
const orbitBox = document.getElementById('orbit');

function applySun() {
  const e = parseFloat(elevSlider.value);
  const a = parseFloat(azimSlider.value);
  elevVal.textContent = `${Math.round(e)}°`;
  azimVal.textContent = `${Math.round(a)}°`;
  updateSun(e, a);
}
elevSlider.addEventListener('input', applySun);
azimSlider.addEventListener('input', applySun);
orbitBox.addEventListener('change', () => { controls.autoRotate = orbitBox.checked; });

applySun();

// ---------------------------------------------------------------------------
// Resize + render loop
// ---------------------------------------------------------------------------

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  waterRipples.offset.x += dt * 0.018;
  waterRipples.offset.y += dt * 0.011;
  controls.update();
  renderer.render(scene, camera);
}
animate();
