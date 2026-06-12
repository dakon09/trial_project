import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/* ============================================================
   Procedural textures (no external assets needed)
   ============================================================ */

function canvasTexture(draw, size = 512) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d"), size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function woodTexture(base, grain, dark) {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * s;
      ctx.strokeStyle = Math.random() > 0.5 ? grain : dark;
      ctx.globalAlpha = 0.12 + Math.random() * 0.25;
      ctx.lineWidth = 1 + Math.random() * 3;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(
        x + (Math.random() - 0.5) * 40, s * 0.33,
        x + (Math.random() - 0.5) * 40, s * 0.66,
        x + (Math.random() - 0.5) * 30, s
      );
      ctx.stroke();
    }
    // knots
    ctx.globalAlpha = 0.25;
    for (let i = 0; i < 4; i++) {
      const x = Math.random() * s, y = Math.random() * s;
      const g = ctx.createRadialGradient(x, y, 1, x, y, 14 + Math.random() * 10);
      g.addColorStop(0, dark);
      g.addColorStop(1, "transparent");
      ctx.fillStyle = g;
      ctx.fillRect(x - 26, y - 26, 52, 52);
    }
    ctx.globalAlpha = 1;
  });
}

function marbleTexture(base, vein) {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 14; i++) {
      ctx.strokeStyle = vein;
      ctx.globalAlpha = 0.1 + Math.random() * 0.3;
      ctx.lineWidth = 0.5 + Math.random() * 2.5;
      ctx.beginPath();
      let x = Math.random() * s, y = 0;
      ctx.moveTo(x, y);
      while (y < s) {
        x += (Math.random() - 0.5) * 70;
        y += 18 + Math.random() * 30;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
}

function fabricTexture(base, fleck) {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 14000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? fleck : "rgba(0,0,0,0.5)";
      ctx.globalAlpha = 0.04 + Math.random() * 0.1;
      ctx.fillRect(Math.random() * s, Math.random() * s, 1.5, 1.5);
    }
    // weave lines
    ctx.globalAlpha = 0.05;
    ctx.strokeStyle = fleck;
    for (let y = 0; y < s; y += 3) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }, 256);
}

/* ============================================================
   Material library
   ============================================================ */

function mat(opts) {
  return new THREE.MeshStandardMaterial(opts);
}

const MATERIALS = [
  {
    id: "oak", name: "Kayu Oak",
    make: () => mat({ map: woodTexture("#c89b66", "#a87d4a", "#8a6238"), roughness: 0.7, metalness: 0 }),
  },
  {
    id: "walnut", name: "Kayu Walnut",
    make: () => mat({ map: woodTexture("#5e4128", "#46301c", "#33220f"), roughness: 0.6, metalness: 0 }),
  },
  {
    id: "mahogany", name: "Kayu Mahoni",
    make: () => mat({ map: woodTexture("#7a3b2a", "#5e2c1e", "#451f14"), roughness: 0.55, metalness: 0 }),
  },
  {
    id: "white", name: "Putih Matte",
    make: () => mat({ color: 0xf2f0eb, roughness: 0.85, metalness: 0 }),
  },
  {
    id: "black", name: "Hitam Glossy",
    make: () => mat({ color: 0x16161a, roughness: 0.15, metalness: 0.25 }),
  },
  {
    id: "marble-white", name: "Marmer Putih",
    make: () => mat({ map: marbleTexture("#e9e6e0", "#9b9890"), roughness: 0.2, metalness: 0.05 }),
  },
  {
    id: "marble-black", name: "Marmer Hitam",
    make: () => mat({ map: marbleTexture("#22252b", "#c8b98a"), roughness: 0.18, metalness: 0.1 }),
  },
  {
    id: "metal", name: "Metal Brushed",
    make: () => mat({ color: 0xb8bcc2, roughness: 0.35, metalness: 0.9 }),
  },
  {
    id: "fabric-grey", name: "Kain Abu",
    make: () => mat({ map: fabricTexture("#8a8d92", "#b9bcc1"), roughness: 1, metalness: 0 }),
  },
  {
    id: "fabric-green", name: "Kain Hijau",
    make: () => mat({ map: fabricTexture("#4d6b52", "#7a987f"), roughness: 1, metalness: 0 }),
  },
  {
    id: "fabric-blue", name: "Kain Navy",
    make: () => mat({ map: fabricTexture("#33415e", "#5a6b8e"), roughness: 1, metalness: 0 }),
  },
  {
    id: "leather", name: "Kulit Cokelat",
    make: () => mat({ map: fabricTexture("#6b4226", "#8a5c38"), roughness: 0.5, metalness: 0.05 }),
  },
];

// Base instances (used for swatch previews). Each category gets its own
// clone so highlight effects on one object never bleed into another.
const materialCache = {};
for (const m of MATERIALS) materialCache[m.id] = m.make();

const categoryMaterials = {};
function getMaterial(category, matId) {
  const key = `${category}:${matId}`;
  if (!categoryMaterials[key]) categoryMaterials[key] = materialCache[matId].clone();
  return categoryMaterials[key];
}

const DEFAULTS = { kabinet: "walnut", meja: "oak", kursi: "fabric-grey" };

/* ============================================================
   Renderer / scene / camera
   ============================================================ */

const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1c22);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(4.2, 2.6, 5.2);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.9, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI / 2 - 0.02;
controls.minDistance = 1.5;
controls.maxDistance = 12;

/* ============================================================
   Lighting
   ============================================================ */

scene.add(new THREE.AmbientLight(0xfff3e0, 0.35));

const sun = new THREE.DirectionalLight(0xfff0d8, 2.2);
sun.position.set(-6, 6, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -8;
sun.shadow.camera.right = 8;
sun.shadow.camera.top = 8;
sun.shadow.camera.bottom = -8;
sun.shadow.bias = -0.0004;
scene.add(sun);

const ceilingLight = new THREE.PointLight(0xffe6c0, 18, 14, 2);
ceilingLight.position.set(0, 2.75, 0);
ceilingLight.castShadow = true;
ceilingLight.shadow.bias = -0.004;
scene.add(ceilingLight);

const fillLight = new THREE.PointLight(0xc8d8ff, 4, 10, 2);
fillLight.position.set(3, 1.8, 3.5);
scene.add(fillLight);

/* ============================================================
   Room shell
   ============================================================ */

const ROOM_W = 8, ROOM_D = 7, ROOM_H = 3;

const floorTex = woodTexture("#9a7550", "#7d5c3c", "#64472c");
floorTex.repeat.set(4, 4);
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(ROOM_W, ROOM_D),
  mat({ map: floorTex, roughness: 0.55 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const wallMat = mat({ color: 0xd8d2c6, roughness: 0.95 });
const wallBack = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_H), wallMat);
wallBack.position.set(0, ROOM_H / 2, -ROOM_D / 2);
wallBack.receiveShadow = true;
scene.add(wallBack);

const wallLeft = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, ROOM_H), mat({ color: 0xcfc6b8, roughness: 0.95 }));
wallLeft.rotation.y = Math.PI / 2;
wallLeft.position.set(-ROOM_W / 2, ROOM_H / 2, 0);
wallLeft.receiveShadow = true;
scene.add(wallLeft);

const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), mat({ color: 0xe8e4dc, roughness: 1 }));
ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = ROOM_H;
scene.add(ceiling);

// Baseboards
const baseMat = mat({ color: 0xf5f2ea, roughness: 0.8 });
const baseBack = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.12, 0.03), baseMat);
baseBack.position.set(0, 0.06, -ROOM_D / 2 + 0.015);
scene.add(baseBack);
const baseLeft = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, ROOM_D), baseMat);
baseLeft.position.set(-ROOM_W / 2 + 0.015, 0.06, 0);
scene.add(baseLeft);

// Window on the left wall, with a bright "sky" behind it
const winFrame = new THREE.Group();
const frameMat = mat({ color: 0xffffff, roughness: 0.6 });
const fw = 2.4, fh = 1.6, ft = 0.07;
for (const [w, h, x, y] of [
  [fw, ft, 0, fh / 2], [fw, ft, 0, -fh / 2],
  [ft, fh, fw / 2, 0], [ft, fh, -fw / 2, 0], [ft, fh, 0, 0],
]) {
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, h + ft, w), frameMat);
  bar.position.set(0, y, x);
  winFrame.add(bar);
}
const sky = new THREE.Mesh(
  new THREE.PlaneGeometry(fw, fh),
  new THREE.MeshBasicMaterial({ color: 0xbfdcff })
);
sky.rotation.y = Math.PI / 2;
sky.position.x = -0.04;
winFrame.add(sky);
winFrame.position.set(-ROOM_W / 2 + 0.02, 1.6, -0.8);
scene.add(winFrame);

// Rug
const rug = new THREE.Mesh(
  new THREE.CylinderGeometry(1.7, 1.7, 0.02, 48),
  mat({ map: fabricTexture("#7d6a55", "#a8957e"), roughness: 1 })
);
rug.position.set(0.2, 0.01, 0.4);
rug.receiveShadow = true;
scene.add(rug);

/* ============================================================
   Furniture builders
   Every mesh that should swap material gets userData.swap = true
   and is added to a category group.
   ============================================================ */

const configurables = { kabinet: [], meja: [], kursi: [] };

function box(w, h, d, material, swap = false) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.castShadow = true;
  m.receiveShadow = true;
  m.userData.swap = swap;
  return m;
}

function registerGroup(group, category) {
  group.traverse((o) => {
    if (o.isMesh) o.userData.category = category;
  });
  configurables[category].push(group);
  scene.add(group);
}

const handleMat = mat({ color: 0x2a2a2e, roughness: 0.4, metalness: 0.8 });
const legMat = mat({ color: 0x1f1d1a, roughness: 0.5, metalness: 0.6 });

/* ---------- Kabinet (TV sideboard against back wall) ---------- */
function buildKabinet() {
  const g = new THREE.Group();
  const m = getMaterial("kabinet", DEFAULTS.kabinet);

  const body = box(2.4, 0.62, 0.45, m, true);
  body.position.y = 0.45;
  g.add(body);

  // Door fronts (slightly proud of the body)
  for (let i = 0; i < 4; i++) {
    const door = box(0.55, 0.54, 0.02, m, true);
    door.position.set(-0.885 + i * 0.59, 0.45, 0.235);
    g.add(door);
    const handle = box(0.02, 0.16, 0.025, handleMat);
    handle.position.set(-0.885 + i * 0.59 + 0.2, 0.45, 0.255);
    g.add(handle);
  }

  // Top slab
  const top = box(2.46, 0.035, 0.5, m, true);
  top.position.y = 0.78;
  g.add(top);

  // Legs
  for (const x of [-1.1, 1.1]) {
    for (const z of [-0.17, 0.17]) {
      const leg = box(0.04, 0.14, 0.04, legMat);
      leg.position.set(x, 0.07, z);
      g.add(leg);
    }
  }

  // TV on top (static)
  const tv = box(1.3, 0.72, 0.04, mat({ color: 0x0a0a0c, roughness: 0.3 }));
  tv.position.set(0, 1.22, -0.1);
  g.add(tv);
  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.24, 0.66),
    new THREE.MeshBasicMaterial({ color: 0x10141f })
  );
  tvScreen.position.set(0, 1.22, -0.075);
  g.add(tvScreen);
  const tvStand = box(0.3, 0.08, 0.18, legMat);
  tvStand.position.set(0, 0.84, -0.1);
  g.add(tvStand);

  g.position.set(0.2, 0, -ROOM_D / 2 + 0.35);
  registerGroup(g, "kabinet");
}

/* ---------- Meja (coffee table) ---------- */
function buildMeja() {
  const g = new THREE.Group();
  const m = getMaterial("meja", DEFAULTS.meja);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 40), m);
  top.castShadow = true;
  top.receiveShadow = true;
  top.userData.swap = true;
  top.position.y = 0.42;
  g.add(top);

  const shelf = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 40), m);
  shelf.castShadow = true;
  shelf.userData.swap = true;
  shelf.position.y = 0.16;
  g.add(shelf);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 12), legMat);
    leg.castShadow = true;
    leg.position.set(Math.cos(a) * 0.42, 0.21, Math.sin(a) * 0.42);
    g.add(leg);
  }

  // Decorative book + vase (static)
  const book = box(0.22, 0.03, 0.16, mat({ color: 0xa33b2f, roughness: 0.8 }));
  book.position.set(-0.15, 0.46, 0.05);
  book.rotation.y = 0.4;
  g.add(book);
  const vase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.065, 0.16, 20),
    mat({ color: 0xe2d8c4, roughness: 0.4 })
  );
  vase.castShadow = true;
  vase.position.set(0.18, 0.53, -0.05);
  g.add(vase);

  g.position.set(0.2, 0, 0.4);
  registerGroup(g, "meja");
}

/* ---------- Kursi (two armchairs) ---------- */
function buildKursi(x, z, rotY) {
  const g = new THREE.Group();
  const m = getMaterial("kursi", DEFAULTS.kursi);

  const seat = box(0.62, 0.16, 0.58, m, true);
  seat.position.y = 0.38;
  g.add(seat);

  const back = box(0.62, 0.55, 0.14, m, true);
  back.position.set(0, 0.68, -0.26);
  back.rotation.x = -0.12;
  g.add(back);

  for (const side of [-1, 1]) {
    const arm = box(0.12, 0.3, 0.55, m, true);
    arm.position.set(side * 0.31, 0.5, -0.02);
    g.add(arm);
  }

  // Seat cushion (also swappable, slightly lighter look comes from lighting)
  const cushion = box(0.5, 0.08, 0.44, m, true);
  cushion.position.set(0, 0.48, 0.02);
  g.add(cushion);

  for (const sx of [-0.26, 0.26]) {
    for (const sz of [-0.22, 0.22]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.3, 10), legMat);
      leg.castShadow = true;
      leg.position.set(sx, 0.15, sz);
      g.add(leg);
    }
  }

  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  registerGroup(g, "kursi");
}

/* ---------- Static sofa for ambience ---------- */
function buildSofa() {
  const g = new THREE.Group();
  const sofaMat = mat({ map: fabricTexture("#5a5e66", "#83878f"), roughness: 1 });

  const base = box(2.0, 0.35, 0.85, sofaMat);
  base.position.y = 0.3;
  g.add(base);
  const back = box(2.0, 0.55, 0.2, sofaMat);
  back.position.set(0, 0.72, -0.32);
  g.add(back);
  for (const side of [-1, 1]) {
    const arm = box(0.2, 0.32, 0.85, sofaMat);
    arm.position.set(side * 0.9, 0.63, 0);
    g.add(arm);
  }
  for (let i = 0; i < 3; i++) {
    const cushion = box(0.56, 0.14, 0.6, sofaMat);
    cushion.position.set(-0.6 + i * 0.6, 0.54, 0.05);
    g.add(cushion);
  }
  const pillow = box(0.35, 0.35, 0.12, mat({ map: fabricTexture("#b08a4f", "#d4af6e"), roughness: 1 }));
  pillow.position.set(-0.6, 0.78, -0.18);
  pillow.rotation.z = 0.15;
  g.add(pillow);

  g.position.set(0.2, 0, 2.3);
  g.rotation.y = Math.PI;
  scene.add(g);
}

/* ---------- Plant + floor lamp (static decor) ---------- */
function buildDecor() {
  // Plant
  const plant = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.14, 0.3, 20),
    mat({ color: 0xb05c3a, roughness: 0.8 })
  );
  pot.castShadow = true;
  pot.position.y = 0.15;
  plant.add(pot);
  const leafMat = mat({ color: 0x3d7042, roughness: 0.9 });
  for (let i = 0; i < 8; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.7, 6), leafMat);
    leaf.castShadow = true;
    const a = (i / 8) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.1, 0.62, Math.sin(a) * 0.1);
    leaf.rotation.set(Math.sin(a) * 0.5, 0, Math.cos(a) * -0.5);
    plant.add(leaf);
  }
  plant.position.set(-3.1, 0, -2.7);
  scene.add(plant);

  // Floor lamp
  const lamp = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 10), legMat);
  pole.position.y = 0.75;
  lamp.add(pole);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 20), legMat);
  lampBase.position.y = 0.015;
  lamp.add(lampBase);
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.2, 0.28, 20, 1, true),
    mat({ color: 0xf0e0c0, roughness: 1, side: THREE.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: 0.5 })
  );
  shade.position.y = 1.55;
  lamp.add(shade);
  const bulb = new THREE.PointLight(0xffd9a0, 6, 6, 2);
  bulb.position.y = 1.5;
  lamp.add(bulb);
  lamp.position.set(3.2, 0, 2.6);
  scene.add(lamp);

  // Wall art
  const art = new THREE.Group();
  const artFrame = box(0.9, 1.2, 0.04, mat({ color: 0x2c2620, roughness: 0.6 }));
  art.add(artFrame);
  const artCanvas = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 1.1),
    mat({ map: marbleTexture("#c4956a", "#7a4f3a"), roughness: 0.9 })
  );
  artCanvas.position.z = 0.025;
  art.add(artCanvas);
  art.position.set(-2.6, 1.7, -ROOM_D / 2 + 0.04);
  scene.add(art);
}

buildKabinet();
buildMeja();
buildKursi(-1.6, 0.6, Math.PI / 2.6);
buildKursi(2.0, 0.6, -Math.PI / 2.6);
buildSofa();
buildDecor();

/* ============================================================
   Material switching
   ============================================================ */

const currentSelection = { ...DEFAULTS };
let activeCategory = "kabinet";

function applyMaterial(category, matId) {
  const material = getMaterial(category, matId);
  for (const group of configurables[category]) {
    group.traverse((o) => {
      if (o.isMesh && o.userData.swap) o.material = material;
    });
  }
  currentSelection[category] = matId;
  updateInfo();
  updateSwatchHighlight();
}

/* ============================================================
   UI: tabs + swatches
   ============================================================ */

const CATEGORY_LABELS = { kabinet: "Kabinet", meja: "Meja", kursi: "Kursi" };
const swatchContainer = document.getElementById("swatches");
const tabs = document.querySelectorAll(".tab");

function swatchPreviewCSS(def) {
  // Build a tiny canvas preview from the material's map or color.
  const m = materialCache[def.id];
  if (m.map) return `url(${m.map.image.toDataURL()})`;
  return `#${m.color.getHexString()}`;
}

function buildSwatches() {
  swatchContainer.innerHTML = "";
  for (const def of MATERIALS) {
    const btn = document.createElement("button");
    btn.className = "swatch";
    btn.dataset.matId = def.id;
    const preview = document.createElement("div");
    preview.className = "preview";
    const css = swatchPreviewCSS(def);
    if (css.startsWith("url")) preview.style.backgroundImage = css;
    else preview.style.backgroundColor = css;
    const label = document.createElement("div");
    label.className = "label";
    label.textContent = def.name;
    btn.append(preview, label);
    btn.addEventListener("click", () => applyMaterial(activeCategory, def.id));
    swatchContainer.appendChild(btn);
  }
  updateSwatchHighlight();
}

function updateSwatchHighlight() {
  for (const el of swatchContainer.children) {
    el.classList.toggle("active", el.dataset.matId === currentSelection[activeCategory]);
  }
}

function updateInfo() {
  document.getElementById("info-object").textContent = CATEGORY_LABELS[activeCategory];
  const matDef = MATERIALS.find((m) => m.id === currentSelection[activeCategory]);
  document.getElementById("info-material").textContent = matDef ? matDef.name : "—";
}

function setActiveCategory(category) {
  activeCategory = category;
  for (const t of tabs) t.classList.toggle("active", t.dataset.target === category);
  updateInfo();
  updateSwatchHighlight();
  flashCategory(category);
}

for (const t of tabs) {
  t.addEventListener("click", () => setActiveCategory(t.dataset.target));
}

document.getElementById("reset-btn").addEventListener("click", () => {
  for (const [cat, matId] of Object.entries(DEFAULTS)) applyMaterial(cat, matId);
});

buildSwatches();
updateInfo();

/* ============================================================
   Click-to-select via raycasting + highlight flash
   ============================================================ */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = null;

canvas.addEventListener("pointerdown", (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener("pointerup", (e) => {
  // Ignore drags (camera orbit)
  if (!downPos || Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const targets = Object.values(configurables).flat();
  const hits = raycaster.intersectObjects(targets, true);
  if (hits.length && hits[0].object.userData.category) {
    setActiveCategory(hits[0].object.userData.category);
  }
});

// Brief emissive flash so the user sees which object is selected
let flashState = null;

function flashCategory(category) {
  clearFlash();
  const meshes = [];
  for (const group of configurables[category]) {
    group.traverse((o) => {
      if (o.isMesh && o.userData.swap) meshes.push(o);
    });
  }
  flashState = { meshes, t: 0 };
}

function clearFlash() {
  if (!flashState) return;
  for (const m of flashState.meshes) {
    m.material.emissive?.set(0x000000);
    m.material.emissiveIntensity = 1;
  }
  flashState = null;
}

function updateFlash(dt) {
  if (!flashState) return;
  flashState.t += dt;
  const duration = 0.9;
  if (flashState.t >= duration) {
    clearFlash();
    return;
  }
  const pulse = Math.sin((flashState.t / duration) * Math.PI) * 0.35;
  for (const m of flashState.meshes) {
    if (m.material.emissive) {
      m.material.emissive.set(0xe8a85c);
      m.material.emissiveIntensity = pulse;
    }
  }
}

/* ============================================================
   Resize + render loop
   ============================================================ */

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  updateFlash(dt);
  controls.update();
  renderer.render(scene, camera);
}

animate();
