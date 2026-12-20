import * as THREE from "./assets/vendor/three.module.min.js";

const BEOGRAM_COLORS = {
  walnutBase: "#5a2e16",
  walnutDark: "#311709",
  walnutLight: "#7c4424",
  aluminumWarm: "#c2bbb0",
  aluminumLight: "#d2ccc2",
  aluminumShadow: "#999286",
  platterSilver: "#a9a399",
  chassisBlack: "#151414",
  railBlack: "#181717",
  rubberBlack: "#171616",
  smokedAcrylic: "#1d1815",
  acrylicEdge: "#3b332c",
  ledRed: "#e63a24",
};

const LID_OPEN_ANGLE = THREE.MathUtils.degToRad(39);
const ARM_PARK_X = 0.78;
const ARM_PLAY_START_X = 0.32;
const ARM_PLAY_END_X = -0.34;
const PLATTER_CENTER_X = -0.82;
const PLATTER_CENTER_Z = 0.14;
const RPM_33_RAD_PER_SEC = (33.333 * Math.PI * 2) / 60;

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color("#eceae5");

  const panelConfigs = [
    { pos: [-7, 9, 6], rot: [0.55, -0.5, 0], size: [12, 9], color: "#fff8ef", intensity: 2.3 },
    { pos: [8, 7, 5], rot: [0.45, 0.75, 0], size: [10, 8], color: "#f3f6fb", intensity: 1.4 },
    { pos: [0, 11, -7], rot: [-0.95, 0, 0], size: [14, 7], color: "#fff5e8", intensity: 1.6 },
    { pos: [-9, 2.5, -3], rot: [0, Math.PI / 2, 0], size: [10, 6], color: "#dfd8ce", intensity: 0.9 },
    { pos: [9, 2.5, -2], rot: [0, -Math.PI / 2, 0], size: [10, 6], color: "#d5d1ca", intensity: 0.75 },
    { pos: [0, -5, 0], rot: [-Math.PI / 2, 0, 0], size: [22, 22], color: "#c9c4bc", intensity: 0.65 },
  ];

  for (const cfg of panelConfigs) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(cfg.color).multiplyScalar(cfg.intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(cfg.size[0], cfg.size[1]), mat);
    mesh.position.set(...cfg.pos);
    mesh.rotation.set(...cfg.rot);
    envScene.add(mesh);
  }

  const target = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return target.texture;
}

function createWalnutTextures() {
  const width = 1024;
  const height = 256;
  const colorCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  colorCanvas.width = bumpCanvas.width = width;
  colorCanvas.height = bumpCanvas.height = height;

  const ctx = colorCanvas.getContext("2d");
  const bCtx = bumpCanvas.getContext("2d");
  const rand = seededRandom(4000);

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#6c3a1d");
  grad.addColorStop(0.35, "#592d15");
  grad.addColorStop(0.7, "#4c2511");
  grad.addColorStop(1, "#3b1b0b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, width, height);

  // Flowing dark walnut streaks and warm cathedral grain waves
  for (let i = 0; i < 260; i++) {
    const y0 = rand() * height;
    const amp = 2 + rand() * 8;
    const freq = 0.004 + rand() * 0.012;
    const phase = rand() * Math.PI * 2;
    const thick = 0.7 + rand() * 2.8;
    const isDark = rand() > 0.34;
    const alpha = isDark ? 0.08 + rand() * 0.22 : 0.05 + rand() * 0.14;

    ctx.beginPath();
    bCtx.beginPath();
    for (let x = 0; x <= width; x += 24) {
      const y = y0 + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 0.45) * (amp * 0.35);
      if (x === 0) {
        ctx.moveTo(x, y);
        bCtx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
        bCtx.lineTo(x, y);
      }
    }
    ctx.strokeStyle = isDark ? `rgba(34, 14, 5, ${alpha})` : `rgba(155, 96, 54, ${alpha})`;
    ctx.lineWidth = thick;
    ctx.stroke();

    bCtx.strokeStyle = isDark ? `rgba(55, 55, 55, ${alpha * 1.4})` : `rgba(180, 180, 180, ${alpha})`;
    bCtx.lineWidth = thick;
    bCtx.stroke();
  }

  // Fine wood pores
  for (let i = 0; i < 900; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const len = 8 + rand() * 32;
    ctx.fillStyle = `rgba(26, 11, 4, ${0.08 + rand() * 0.15})`;
    ctx.fillRect(x, y, len, 1);
    bCtx.fillStyle = `rgba(30, 30, 30, ${0.15 + rand() * 0.2})`;
    bCtx.fillRect(x, y, len, 1);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return { map, bumpMap };
}

function createBrushedAluminumTextures(seed = 4001, baseHex = "#c4beb4") {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  colorCanvas.width = roughCanvas.width = size;
  colorCanvas.height = roughCanvas.height = size;

  const ctx = colorCanvas.getContext("2d");
  const rCtx = roughCanvas.getContext("2d");
  const rand = seededRandom(seed);

  const sheen = ctx.createLinearGradient(0, 0, size, size);
  sheen.addColorStop(0, "#cfc9bf");
  sheen.addColorStop(0.5, baseHex);
  sheen.addColorStop(1, "#b1aba0");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, size, size);

  rCtx.fillStyle = "#5c5c5c";
  rCtx.fillRect(0, 0, size, size);

  // Fine horizontal brushed hairline striations
  for (let i = 0; i < 2400; i++) {
    const y = rand() * size;
    const x = rand() * size;
    const len = 36 + rand() * 220;
    const bright = rand() > 0.48;
    const alpha = 0.025 + rand() * 0.065;
    ctx.fillStyle = bright ? `rgba(255, 252, 245, ${alpha})` : `rgba(88, 82, 74, ${alpha})`;
    ctx.fillRect(x, y, len, 0.9);

    const rVal = bright ? 68 : 112;
    rCtx.fillStyle = `rgba(${rVal}, ${rVal}, ${rVal}, ${alpha * 1.8})`;
    rCtx.fillRect(x, y, len, 1);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return { map, roughnessMap };
}

function createControlPanelTexture() {
  const width = 1024;
  const height = 768;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const rand = seededRandom(4002);

  // Warm champagne brushed aluminum base
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, "#cec8be");
  grad.addColorStop(0.55, "#c2bcb1");
  grad.addColorStop(1, "#b0aaa0");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < 3200; i++) {
    const y = rand() * height;
    const x = rand() * width;
    const len = 50 + rand() * 360;
    const bright = rand() > 0.5;
    ctx.fillStyle = bright ? "rgba(255,252,246,0.045)" : "rgba(84,78,70,0.045)";
    ctx.fillRect(x, y, len, 1.1);
  }

  // Subtle horizontal division below speed gauge
  ctx.strokeStyle = "rgba(40, 36, 32, 0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 250);
  ctx.lineTo(width - 46, 250);
  ctx.stroke();

  // Micro labels beneath the gauge window (matching photo details)
  ctx.fillStyle = "rgba(38, 34, 30, 0.72)";
  ctx.font = '600 17px "Helvetica Neue", Arial, sans-serif';
  ctx.letterSpacing = "1px";
  ctx.fillText("33", 218, 224);
  ctx.fillText("45", 456, 224);
  ctx.fillText("TURN", 780, 224);

  // Subtle tactile control touch-plate legends
  ctx.fillStyle = "rgba(42, 38, 34, 0.52)";
  ctx.font = '500 20px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText("<<", 112, 338);
  ctx.fillText(">>", 308, 338);
  ctx.fillText("LIFT", 516, 338);
  ctx.fillText("OFF", 760, 338);

  // Iconic subtle crosshair / touch-plate etching
  ctx.strokeStyle = "rgba(45, 41, 36, 0.16)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(54, 282, width - 108, 276);
  ctx.beginPath();
  ctx.moveTo(width * 0.5, 282);
  ctx.lineTo(width * 0.5, 558);
  ctx.moveTo(54, 420);
  ctx.lineTo(width - 54, 420);
  ctx.stroke();

  // Front-lower debossed BEOGRAM 4000 wordmark (matching photo placement)
  ctx.fillStyle = "rgba(36, 32, 28, 0.78)";
  ctx.font = '600 28px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.fillText("BEOGRAM 4000", 136, 658);

  // Subtle PLAY cue in lower-right quadrant
  ctx.fillStyle = "rgba(45, 40, 36, 0.5)";
  ctx.font = '500 20px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText("PLAY", 756, 514);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function createGaugeScaleTexture() {
  const width = 512;
  const height = 96;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#121111";
  ctx.fillRect(0, 0, width, height);

  // Warm recessed scale ticks
  for (let i = 0; i <= 32; i++) {
    const x = 28 + (i / 32) * (width - 56);
    const major = i % 4 === 0;
    ctx.strokeStyle = major ? "rgba(235, 224, 206, 0.75)" : "rgba(180, 170, 155, 0.35)";
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, major ? 18 : 28);
    ctx.lineTo(x, 54);
    ctx.stroke();
  }

  // Subtle amber-red B&O backlit speed/pitch scale accent line
  const barGrad = ctx.createLinearGradient(28, 0, width - 28, 0);
  barGrad.addColorStop(0, "rgba(218, 56, 34, 0.85)");
  barGrad.addColorStop(0.5, "rgba(232, 92, 46, 0.55)");
  barGrad.addColorStop(1, "rgba(218, 56, 34, 0.85)");
  ctx.fillStyle = barGrad;
  ctx.fillRect(28, 60, width - 56, 4);

  ctx.fillStyle = "rgba(240, 232, 220, 0.8)";
  ctx.font = '600 18px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText("33", 78, 84);
  ctx.fillText("45", 224, 84);
  ctx.fillText("CM", 422, 84);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function createPlatterTopTexture() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const cx = size / 2;
  const cy = size / 2;
  const rand = seededRandom(4003);

  ctx.fillStyle = "#a9a399";
  ctx.fillRect(0, 0, size, size);

  // Spun aluminum radial light sheen (subtle warm pewter-champagne matching photo)
  for (let deg = 0; deg < 360; deg += 1) {
    const rad = (deg * Math.PI) / 180;
    const wave = Math.sin(rad * 2 - 0.5) * 0.5 + 0.5;
    const lum = Math.round(134 + wave * 48);
    ctx.strokeStyle = `rgb(${lum + 4}, ${lum}, ${lum - 6})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(rad) * cx, cy + Math.sin(rad) * cy);
    ctx.stroke();
  }

  for (let r = 18; r < cx; r += 2) {
    const bright = rand() > 0.5;
    ctx.strokeStyle = bright ? "rgba(255,250,242,0.06)" : "rgba(70,66,60,0.07)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle dark outer lip ring
  ctx.strokeStyle = "#222020";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, cx - 7, 0, Math.PI * 2);
  ctx.stroke();

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function createVinylTextures() {
  const size = 1024;
  const colorCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  colorCanvas.width = roughCanvas.width = size;
  colorCanvas.height = roughCanvas.height = size;

  const ctx = colorCanvas.getContext("2d");
  const rCtx = roughCanvas.getContext("2d");
  const cx = size / 2;
  const cy = size / 2;
  const rand = seededRandom(4004);

  ctx.fillStyle = "#080809";
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#2e2e2e";
  rCtx.fillRect(0, 0, size, size);

  // Anisotropic-like hourglass specular reflection bands across pitch-black vinyl grooves
  for (let deg = 0; deg < 360; deg += 1) {
    const rad = (deg * Math.PI) / 180;
    const sheen = Math.pow(Math.max(0, Math.cos(rad * 2 - 0.75)), 4);
    const alpha = sheen * 0.13;
    if (alpha > 0.004) {
      ctx.strokeStyle = `rgba(210, 204, 196, ${alpha})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(rad) * cx, cy + Math.sin(rad) * cy);
      ctx.stroke();

      const rVal = Math.round(46 - sheen * 28);
      rCtx.strokeStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
      rCtx.lineWidth = 5;
      rCtx.beginPath();
      rCtx.moveTo(cx, cy);
      rCtx.lineTo(cx + Math.cos(rad) * cx, cy + Math.sin(rad) * cy);
      rCtx.stroke();
    }
  }

  // Fine concentric micro-grooves + track gap bands
  const trackGaps = new Set([268, 344, 412, 466]);
  for (let r = 178; r < cx - 10; r += 2) {
    const isGap = trackGaps.has(r) || trackGaps.has(r - 1);
    ctx.strokeStyle = isGap
      ? "rgba(8, 8, 9, 0.85)"
      : rand() > 0.5
        ? "rgba(255, 255, 255, 0.045)"
        : "rgba(0, 0, 0, 0.25)";
    ctx.lineWidth = isGap ? 2.4 : 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    rCtx.strokeStyle = isGap ? "#161616" : rand() > 0.5 ? "#525252" : "#262626";
    rCtx.lineWidth = 1.2;
    rCtx.beginPath();
    rCtx.arc(cx, cy, r, 0, Math.PI * 2);
    rCtx.stroke();
  }

  // Minimalist warm cream gallery record label matching homepage typography
  ctx.fillStyle = "#ece7dd";
  ctx.beginPath();
  ctx.arc(cx, cy, 166, 0, Math.PI * 2);
  ctx.fill();

  rCtx.fillStyle = "#b8b8b8";
  rCtx.beginPath();
  rCtx.arc(cx, cy, 166, 0, Math.PI * 2);
  rCtx.fill();

  ctx.strokeStyle = "#8a4f2c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 152, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(23, 23, 23, 0.25)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#171717";
  ctx.textAlign = "center";
  ctx.font = '500 22px Georgia, serif';
  ctx.fillText("GYMNOPÉDIE", cx, cy - 58);
  ctx.font = '400 15px "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = "#5f5a52";
  ctx.fillText("SIDE A  ·  33⅓ RPM", cx, cy + 72);
  ctx.fillText("SHANGHAI  ·  2026", cx, cy + 96);

  // Tiny center spindle hole
  ctx.fillStyle = "#151414";
  ctx.beginPath();
  ctx.arc(cx, cy, 15, 0, Math.PI * 2);
  ctx.fill();

  const map = new THREE.CanvasTexture(colorCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return { map, roughnessMap };
}

function buildBeogram4000c(textures) {
  const root = new THREE.Group();

  // Shared calibrated PBR materials matching uploaded Beogram 4000c reference
  const walnutMat = new THREE.MeshPhysicalMaterial({
    map: textures.walnut.map,
    bumpMap: textures.walnut.bumpMap,
    bumpScale: 0.012,
    roughness: 0.44,
    metalness: 0.02,
    clearcoat: 0.22,
    clearcoatRoughness: 0.38,
  });

  const aluminumMat = new THREE.MeshStandardMaterial({
    map: textures.aluminum.map,
    roughnessMap: textures.aluminum.roughnessMap,
    color: new THREE.Color("#ece8df"),
    metalness: 0.8,
    roughness: 0.34,
  });

  const aluminumBrightMat = new THREE.MeshStandardMaterial({
    map: textures.aluminum.map,
    roughnessMap: textures.aluminum.roughnessMap,
    color: new THREE.Color("#f3efe7"),
    metalness: 0.86,
    roughness: 0.25,
  });

  const controlDeckMat = new THREE.MeshStandardMaterial({
    map: textures.controlPanel,
    roughnessMap: textures.aluminum.roughnessMap,
    color: new THREE.Color("#ede9e0"),
    metalness: 0.78,
    roughness: 0.35,
  });

  const matteBlackMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(BEOGRAM_COLORS.chassisBlack),
    metalness: 0.22,
    roughness: 0.62,
  });

  const railBlackMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(BEOGRAM_COLORS.railBlack),
    metalness: 0.38,
    roughness: 0.44,
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(BEOGRAM_COLORS.rubberBlack),
    metalness: 0.05,
    roughness: 0.86,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#e8e4dc"),
    metalness: 0.94,
    roughness: 0.14,
  });

  const sensorLedMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(BEOGRAM_COLORS.ledRed),
    emissive: new THREE.Color(BEOGRAM_COLORS.ledRed),
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.1,
  });

  const gaugeLedMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#ff472b"),
    emissive: new THREE.Color("#ff3a1f"),
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });

  // 1. Recessed matte-black under-chassis base + rubber feet
  const subChassis = new THREE.Mesh(new THREE.BoxGeometry(4.62, 0.16, 3.52), matteBlackMat);
  subChassis.position.set(0, 0.09, 0);
  subChassis.castShadow = true;
  subChassis.receiveShadow = true;
  root.add(subChassis);

  const footGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.04, 24);
  for (const [fx, fz] of [
    [-2.02, -1.48],
    [2.02, -1.48],
    [-2.02, 1.48],
    [2.02, 1.48],
  ]) {
    const foot = new THREE.Mesh(footGeo, rubberMat);
    foot.position.set(fx, 0.02, fz);
    foot.castShadow = true;
    root.add(foot);
  }

  // 2. Warm walnut outer plinth frame (4 mitered-look side rails wrapping metal deck)
  const woodH = 0.34;
  const woodY = 0.31;
  const wallT = 0.14;
  const plinthW = 4.92;
  const plinthD = 3.82;

  const frontWood = new THREE.Mesh(new THREE.BoxGeometry(plinthW, woodH, wallT), walnutMat);
  frontWood.position.set(0, woodY, plinthD / 2 - wallT / 2);
  frontWood.castShadow = true;
  frontWood.receiveShadow = true;
  root.add(frontWood);

  const backWood = new THREE.Mesh(new THREE.BoxGeometry(plinthW, woodH, wallT), walnutMat);
  backWood.position.set(0, woodY, -(plinthD / 2 - wallT / 2));
  backWood.castShadow = true;
  backWood.receiveShadow = true;
  root.add(backWood);

  const leftWood = new THREE.Mesh(new THREE.BoxGeometry(wallT, woodH, plinthD - wallT * 2), walnutMat);
  leftWood.position.set(-(plinthW / 2 - wallT / 2), woodY, 0);
  leftWood.castShadow = true;
  leftWood.receiveShadow = true;
  root.add(leftWood);

  const rightWood = new THREE.Mesh(new THREE.BoxGeometry(wallT, woodH, plinthD - wallT * 2), walnutMat);
  rightWood.position.set(plinthW / 2 - wallT / 2, woodY, 0);
  rightWood.castShadow = true;
  rightWood.receiveShadow = true;
  root.add(rightWood);

  // Dark interior recess floor so seam lines read crisp and architectural
  const deckBase = new THREE.Mesh(new THREE.BoxGeometry(4.66, 0.28, 3.56), matteBlackMat);
  deckBase.position.set(0, 0.33, 0);
  deckBase.receiveShadow = true;
  root.add(deckBase);

  // 3. Brushed champagne-silver aluminum top deck panels (stepping cleanly above walnut rim)
  const deckY = 0.49;
  const deckThick = 0.055;

  // Left main platter plate (extruded with circular platter aperture)
  const leftPlateW = 2.94;
  const leftPlateD = 3.06;
  const leftPlateCenterX = -0.84;
  const leftPlateCenterZ = 0.21;
  const wellRadius = 1.315;

  const leftShape = new THREE.Shape();
  const hw = leftPlateW / 2;
  const hd = leftPlateD / 2;
  leftShape.moveTo(-hw, -hd);
  leftShape.lineTo(hw, -hd);
  leftShape.lineTo(hw, hd);
  leftShape.lineTo(-hw, hd);
  leftShape.closePath();

  const holePath = new THREE.Path();
  const holeCx = PLATTER_CENTER_X - leftPlateCenterX;
  const holeCy = -(PLATTER_CENTER_Z - leftPlateCenterZ);
  holePath.absarc(holeCx, holeCy, wellRadius, 0, Math.PI * 2, true);
  leftShape.holes.push(holePath);

  const leftDeckGeo = new THREE.ExtrudeGeometry(leftShape, {
    depth: deckThick,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 64,
  });
  leftDeckGeo.rotateX(-Math.PI / 2);
  // Normalize UVs for smooth brushed aluminum grain
  const posAttr = leftDeckGeo.attributes.position;
  const uvAttr = leftDeckGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    uvAttr.setXY(i, (posAttr.getX(i) + hw) / leftPlateW, (posAttr.getZ(i) + hd) / leftPlateD);
  }
  const leftDeck = new THREE.Mesh(leftDeckGeo, aluminumMat);
  leftDeck.position.set(leftPlateCenterX, deckY - deckThick / 2, leftPlateCenterZ);
  leftDeck.castShadow = true;
  leftDeck.receiveShadow = true;
  root.add(leftDeck);

  // Dark inner platter well collar
  const wellRing = new THREE.Mesh(
    new THREE.RingGeometry(wellRadius - 0.04, wellRadius + 0.008, 72),
    matteBlackMat
  );
  wellRing.rotation.x = -Math.PI / 2;
  wellRing.position.set(PLATTER_CENTER_X, deckY + 0.003, PLATTER_CENTER_Z);
  root.add(wellRing);

  // Right upper arm-deck plate
  const rightUpperDeck = new THREE.Mesh(new THREE.BoxGeometry(1.64, deckThick + 0.012, 1.84), aluminumMat);
  rightUpperDeck.position.set(1.48, deckY + 0.004, -0.39);
  rightUpperDeck.castShadow = true;
  rightUpperDeck.receiveShadow = true;
  root.add(rightUpperDeck);

  // Right lower control deck plate (clickable play/pause surface)
  const rightControlDeck = new THREE.Mesh(new THREE.BoxGeometry(1.64, deckThick + 0.012, 1.18), controlDeckMat);
  rightControlDeck.position.set(1.48, deckY + 0.004, 1.15);
  rightControlDeck.castShadow = true;
  rightControlDeck.receiveShadow = true;
  rightControlDeck.userData.interactive = "control-deck";
  root.add(rightControlDeck);

  // Recessed speed & tracking scale window on right lower control deck
  const gaugeBezel = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.036, 0.16), matteBlackMat);
  gaugeBezel.position.set(1.48, deckY + 0.026, 0.78);
  root.add(gaugeBezel);

  const gaugeFaceMat = new THREE.MeshStandardMaterial({
    map: textures.gaugeScale,
    emissiveMap: textures.gaugeScale,
    emissive: new THREE.Color("#ff8e6b"),
    emissiveIntensity: 0.28,
    roughness: 0.22,
    metalness: 0.1,
  });
  const gaugeFace = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.12), gaugeFaceMat);
  gaugeFace.rotation.x = -Math.PI / 2;
  gaugeFace.position.set(1.48, deckY + 0.045, 0.78);
  root.add(gaugeFace);

  // Illuminated red 33 RPM status indicator LED in the gauge strip
  const statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.014, 0.028), gaugeLedMat);
  statusLed.position.set(1.06, deckY + 0.047, 0.795);
  root.add(statusLed);

  // 4. Rear matte-black tangential rail & hinge housing
  const rearHousing = new THREE.Mesh(new THREE.BoxGeometry(4.64, 0.25, 0.44), railBlackMat);
  rearHousing.position.set(0, 0.59, -1.54);
  rearHousing.castShadow = true;
  rearHousing.receiveShadow = true;
  root.add(rearHousing);

  // Recessed chrome guide bar inside rear rail slot
  const railSlot = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.065, 0.04), matteBlackMat);
  railSlot.position.set(0.18, 0.59, -1.32);
  root.add(railSlot);

  const guideRod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 3.65, 16), chromeMat);
  guideRod.rotation.z = Math.PI / 2;
  guideRod.position.set(0.18, 0.59, -1.31);
  root.add(guideRod);

  // 5. Iconic B&O Radial-Slotted Aluminum Platter + Optional 12" Black Vinyl Record
  const platterGroup = new THREE.Group();
  platterGroup.position.set(PLATTER_CENTER_X, deckY + 0.025, PLATTER_CENTER_Z);
  root.add(platterGroup);

  const platterRadius = 1.27;
  const platterSideMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#222020"),
    metalness: 0.45,
    roughness: 0.42,
  });
  const platterTopMat = new THREE.MeshStandardMaterial({
    map: textures.platterTop,
    metalness: 0.84,
    roughness: 0.26,
  });

  const platterDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(platterRadius, platterRadius + 0.015, 0.052, 72),
    [platterSideMat, platterTopMat, platterSideMat]
  );
  platterDisc.castShadow = true;
  platterDisc.receiveShadow = true;
  platterGroup.add(platterDisc);

  // 24 iconic matte-black tapered radial rubber ribs/slots (exact Beogram 4000 sunburst signature!)
  const ribCount = 24;
  const ribShape = new THREE.Shape();
  ribShape.moveTo(-0.011, 0.36);
  ribShape.lineTo(0.011, 0.36);
  ribShape.lineTo(0.022, 1.21);
  ribShape.lineTo(-0.022, 1.21);
  ribShape.closePath();
  const ribGeo = new THREE.ExtrudeGeometry(ribShape, { depth: 0.008, bevelEnabled: false });
  ribGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < ribCount; i++) {
    const angle = (i / ribCount) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, rubberMat);
    rib.position.y = 0.0295;
    rib.rotation.y = angle;
    rib.receiveShadow = true;
    platterGroup.add(rib);
  }

  // Tapered brushed stainless steel center spindle
  const spindleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.018, 24), chromeMat);
  spindleBase.position.y = 0.034;
  platterGroup.add(spindleBase);

  const spindlePin = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.028, 0.145, 24), chromeMat);
  spindlePin.position.y = 0.105;
  spindlePin.castShadow = true;
  platterGroup.add(spindlePin);

  // Optional 12" glossy black vinyl record (smooth drop-in when enabled)
  const vinylGroup = new THREE.Group();
  vinylGroup.visible = false;
  platterGroup.add(vinylGroup);

  const vinylTopMat = new THREE.MeshPhysicalMaterial({
    map: textures.vinyl.map,
    roughnessMap: textures.vinyl.roughnessMap,
    color: new THREE.Color("#d8d8da"),
    metalness: 0.04,
    roughness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.14,
  });
  const vinylEdgeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#141415"),
    roughness: 0.35,
    metalness: 0.1,
  });
  const vinylDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.245, 1.245, 0.018, 72),
    [vinylEdgeMat, vinylTopMat, vinylEdgeMat]
  );
  vinylDisc.position.y = 0.044;
  vinylDisc.castShadow = true;
  vinylDisc.receiveShadow = true;
  vinylGroup.add(vinylDisc);

  // 6. Iconic Jacob Jensen Twin Tangential Tonearm Carriage
  const carriageGroup = new THREE.Group();
  carriageGroup.position.set(ARM_PARK_X, 0.62, -1.24);
  root.add(carriageGroup);

  // Machined aluminum carriage housing block riding the rear track
  const carriageBlock = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.42), aluminumBrightMat);
  carriageBlock.position.set(0, 0.03, -0.05);
  carriageBlock.castShadow = true;
  carriageBlock.receiveShadow = true;
  carriageGroup.add(carriageBlock);

  const carriageCap = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.045, 0.43), railBlackMat);
  carriageCap.position.set(0, 0.15, -0.05);
  carriageCap.castShadow = true;
  carriageGroup.add(carriageCap);

  // Twin parallel arms sub-pivot (pitches subtly downward when playing)
  const armsPivot = new THREE.Group();
  armsPivot.position.set(0, 0.05, 0.14);
  carriageGroup.add(armsPivot);

  // Left arm: Optical detector arm (iconic red square sensor lens at front tip!)
  const sensorArm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.052, 1.12), aluminumBrightMat);
  sensorArm.position.set(-0.088, 0, 0.56);
  sensorArm.castShadow = true;
  armsPivot.add(sensorArm);

  const sensorHead = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.072, 0.13), matteBlackMat);
  sensorHead.position.set(-0.088, -0.01, 1.14);
  sensorHead.castShadow = true;
  armsPivot.add(sensorHead);

  // Iconic warm red square optical sensor lens on the front face of the left detector head
  const sensorLensBorder = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.054, 0.012), chromeMat);
  sensorLensBorder.position.set(-0.088, -0.01, 1.204);
  armsPivot.add(sensorLensBorder);

  const sensorLed = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.038, 0.014), sensorLedMat);
  sensorLed.position.set(-0.088, -0.01, 1.208);
  armsPivot.add(sensorLed);

  const sensorGlow = new THREE.PointLight(BEOGRAM_COLORS.ledRed, 0.14, 0.65);
  sensorGlow.position.set(-0.088, -0.03, 1.24);
  armsPivot.add(sensorGlow);

  // Right arm: Main tangential tonearm + sleek black B&O MMC cartridge + stylus aligned to platter centerline (z = +0.14)
  const mainArm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.054, 1.22), aluminumBrightMat);
  mainArm.position.set(0.082, 0.002, 0.61);
  mainArm.castShadow = true;
  armsPivot.add(mainArm);

  const cartridgeBody = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.052, 0.15), matteBlackMat);
  cartridgeBody.position.set(0.082, -0.014, 1.22);
  cartridgeBody.castShadow = true;
  armsPivot.add(cartridgeBody);

  const stylusPin = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.045, 10), chromeMat);
  stylusPin.rotation.x = Math.PI;
  stylusPin.position.set(0.082, -0.052, 1.24);
  armsPivot.add(stylusPin);

  // Sleek dark rear cross-bridge uniting the twin arms
  const armBridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.034, 0.08), railBlackMat);
  armBridge.position.set(-0.003, 0.006, 0.12);
  armsPivot.add(armBridge);

  // 7. Hinged Smoked Translucent Brown-Charcoal Acrylic Dust Cover
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.56, -1.75);
  lidPivot.rotation.x = -LID_OPEN_ANGLE;
  root.add(lidPivot);

  const smokedAcrylicMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(BEOGRAM_COLORS.smokedAcrylic),
    transparent: true,
    opacity: 0.58,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.96,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const acrylicEdgeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(BEOGRAM_COLORS.acrylicEdge),
    transparent: true,
    opacity: 0.86,
    roughness: 0.14,
    metalness: 0.32,
  });

  const lidW = 4.68;
  const lidD = 3.54;
  const lidH = 0.52;
  const acrylicT = 0.034;

  const lidParts = [
    // Top roof panel
    { size: [lidW, acrylicT, lidD], pos: [0, lidH, lidD / 2] },
    // Front lip wall
    { size: [lidW, lidH, acrylicT], pos: [0, lidH / 2, lidD - acrylicT / 2] },
    // Left wall
    { size: [acrylicT, lidH, lidD - acrylicT], pos: [-(lidW / 2 - acrylicT / 2), lidH / 2, (lidD - acrylicT) / 2] },
    // Right wall
    { size: [acrylicT, lidH, lidD - acrylicT], pos: [lidW / 2 - acrylicT / 2, lidH / 2, (lidD - acrylicT) / 2] },
    // Rear partial hinge wall
    { size: [lidW - acrylicT * 2, lidH * 0.65, acrylicT], pos: [0, lidH * 0.675, acrylicT / 2] },
  ];

  for (const part of lidParts) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(...part.size), smokedAcrylicMat);
    panel.position.set(...part.pos);
    panel.userData.interactive = "lid";
    lidPivot.add(panel);
  }

  // Crisp polished bevel edge highlights along the smoked cover frame (like real thick acrylic)
  const edgeBars = [
    { size: [lidW + 0.004, 0.016, 0.016], pos: [0, lidH + 0.012, lidD - 0.01] },
    { size: [lidW + 0.004, 0.014, 0.014], pos: [0, 0.008, lidD - 0.01] },
    { size: [0.016, 0.016, lidD], pos: [-lidW / 2, lidH + 0.012, lidD / 2] },
    { size: [0.016, 0.016, lidD], pos: [lidW / 2, lidH + 0.012, lidD / 2] },
    { size: [0.014, lidH, 0.014], pos: [-lidW / 2, lidH / 2, lidD - 0.01] },
    { size: [0.014, lidH, 0.014], pos: [lidW / 2, lidH / 2, lidD - 0.01] },
  ];
  for (const bar of edgeBars) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(...bar.size), acrylicEdgeMat);
    edge.position.set(...bar.pos);
    lidPivot.add(edge);
  }

  // Satin black rear hinge brackets
  for (const hx of [-1.72, 1.72]) {
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.09), railBlackMat);
    hinge.position.set(hx, 0.07, 0.03);
    lidPivot.add(hinge);
  }

  return {
    root,
    platterGroup,
    vinylGroup,
    carriageGroup,
    armsPivot,
    lidPivot,
    sensorLedMat,
    sensorGlow,
    gaugeLedMat,
    gaugeFaceMat,
    interactiveMeshes: [rightControlDeck],
  };
}

class VinylAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.crackleGain = null;
    this.musicGain = null;
    this.stepTimer = null;
    this.stepIndex = 0;
    this.active = false;
  }

  ensureContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(this.ctx.destination);

    // Subtle warm low-pass master tone filter (like an analog warm hi-fi stage)
    const toneFilter = this.ctx.createBiquadFilter();
    toneFilter.type = "lowpass";
    toneFilter.frequency.value = 2400;
    toneFilter.Q.value = 0.6;
    toneFilter.connect(this.masterGain);

    // Procedural gentle room reverb
    const convolver = this.ctx.createConvolver();
    const irLength = this.ctx.sampleRate * 2.2;
    const irBuffer = this.ctx.createBuffer(2, irLength, this.ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = irBuffer.getChannelData(ch);
      for (let i = 0; i < irLength; i++) {
        const decay = Math.pow(1 - i / irLength, 2.8);
        data[i] = (Math.random() * 2 - 1) * decay * 0.25;
      }
    }
    convolver.buffer = irBuffer;

    const wetGain = this.ctx.createGain();
    wetGain.gain.value = 0.32;
    convolver.connect(wetGain);
    wetGain.connect(toneFilter);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.55;
    this.musicGain.connect(toneFilter);
    this.musicGain.connect(convolver);

    // Subtle warm vinyl surface hiss + delicate rare micro-pops
    const noiseLen = this.ctx.sampleRate * 4;
    const noiseBuf = this.ctx.createBuffer(1, noiseLen, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < noiseLen; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      let sample = last * 0.16;
      if (Math.random() > 0.99965) {
        sample += (Math.random() * 2 - 1) * 0.28;
      }
      data[i] = sample;
    }

    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.value = 1450;
    noiseFilter.Q.value = 0.7;

    this.crackleGain = this.ctx.createGain();
    this.crackleGain.gain.value = 0.055;
    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(this.crackleGain);
    this.crackleGain.connect(this.masterGain);
    noiseSrc.start();

    return true;
  }

  playVoice(freq, startTime, duration, volume) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    // Slight natural analog pitch warmth
    const drift = (Math.random() - 0.5) * 0.4;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq + drift, startTime);

    overtone.type = "sine";
    overtone.frequency.setValueAtTime((freq + drift) * 2, startTime);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.value = 0.14;

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(volume, startTime + 0.12);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(env);
    overtone.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(this.musicGain);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.05);
    overtone.stop(startTime + duration + 0.05);
  }

  scheduleChord() {
    if (!this.active || !this.ctx) return;
    // Slow warm Satie-inspired progression: Gmaj7 -> Dmaj7 -> Gmaj7 -> Dmaj7 -> F#m7 -> Bm7 -> Em7 -> A9sus4
    const chords = [
      { bass: 98.0, notes: [246.94, 293.66, 369.99, 440.0], melody: 739.99 },
      { bass: 73.42, notes: [220.0, 277.18, 329.63, 369.99], melody: 659.25 },
      { bass: 98.0, notes: [246.94, 293.66, 369.99, 493.88], melody: 587.33 },
      { bass: 73.42, notes: [220.0, 277.18, 369.99, 440.0], melody: 554.37 },
      { bass: 92.5, notes: [220.0, 277.18, 329.63, 369.99], melody: 493.88 },
      { bass: 123.47, notes: [246.94, 293.66, 369.99, 440.0], melody: 587.33 },
      { bass: 82.41, notes: [196.0, 246.94, 293.66, 329.63], melody: 493.88 },
      { bass: 110.0, notes: [220.0, 293.66, 329.63, 392.0], melody: 440.0 },
    ];

    const chord = chords[this.stepIndex % chords.length];
    this.stepIndex += 1;

    const now = this.ctx.currentTime + 0.04;
    this.playVoice(chord.bass, now, 3.4, 0.16);
    chord.notes.forEach((freq, idx) => {
      this.playVoice(freq, now + 0.65 + idx * 0.045, 2.7, 0.065);
    });
    if (this.stepIndex % 2 === 1) {
      this.playVoice(chord.melody, now + 1.55, 2.2, 0.048);
    }
  }

  start() {
    if (!this.ensureContext()) return;
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    this.active = true;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.45, now, 0.35);

    if (!this.stepTimer) {
      this.scheduleChord();
      this.stepTimer = window.setInterval(() => this.scheduleChord(), 3200);
    }
  }

  stop() {
    this.active = false;
    if (this.stepTimer) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.2);
    }
  }
}

const TURNTABLE_COPY = {
  en: {
    play: "Play",
    pause: "Pause",
    vinylOn: "Vinyl: On",
    vinylOff: "Vinyl: Off",
    lidOpen: "Lid: Open",
    lidClosed: "Lid: Closed",
    soundOn: "Sound: On",
    soundOff: "Sound: Off",
    reset: "Reset view",
    statusPlaying: "33⅓ RPM · Playing",
    statusStandby: "Standby",
    hint: "Drag to rotate · Click deck to play",
    canvasAria: "Interactive 3D Bang & Olufsen Beogram 4000c turntable",
    controlsAria: "Turntable controls",
    fallback: "Interactive 3D view requires WebGL.",
  },
  zh: {
    play: "播放",
    pause: "暂停",
    vinylOn: "黑胶：已放",
    vinylOff: "黑胶：裸盘",
    lidOpen: "防尘盖：开",
    lidClosed: "防尘盖：关",
    soundOn: "声音：开",
    soundOff: "声音：关",
    reset: "重置视角",
    statusPlaying: "33⅓ RPM · 播放中",
    statusStandby: "待机",
    hint: "拖拽旋转视角 · 点击唱机面板播放",
    canvasAria: "可交互 3D Bang & Olufsen Beogram 4000c 黑胶唱片机",
    controlsAria: "唱片机控制按钮",
    fallback: "当前浏览器不支持 WebGL 3D 视图。",
  },
};

function initTurntable() {
  const stage = document.getElementById("beogram-stage");
  if (!stage) return;

  const btnPlay = document.getElementById("turntable-play");
  const btnVinyl = document.getElementById("turntable-vinyl");
  const btnLid = document.getElementById("turntable-lid");
  const btnSound = document.getElementById("turntable-sound");
  const btnReset = document.getElementById("turntable-reset");
  const statusDot = document.getElementById("turntable-status-dot");
  const statusText = document.getElementById("turntable-status-text");
  const hintText = document.getElementById("turntable-hint");

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    const lang = document.documentElement.lang === "zh" ? "zh" : "en";
    stage.innerHTML = `<p class="turntable-fallback">${TURNTABLE_COPY[lang].fallback}</p>`;
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = "turntable-canvas";
  renderer.domElement.setAttribute("aria-label", "Interactive 3D Bang & Olufsen Beogram 4000c turntable");
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.environment = createStudioEnvironment(renderer);

  // Camera calibrated to match the uploaded Beogram 4000c hero photo (front-right ¾ angle, full plinth & open lid uncropped)
  const defaultTarget = new THREE.Vector3(-0.06, 0.98, -0.06);
  const defaultSpherical = {
    baseRadius: 10.2,
    radius: 10.2,
    theta: 0.56,  // front-right ¾ angle matching the reference photograph
    phi: 1.16,    // elevated gallery angle showing platter, twin arm, control panel & open smoked lid
  };

  const camera = new THREE.PerspectiveCamera(28, stage.clientWidth / stage.clientHeight, 0.1, 40);
  const orbit = {
    theta: defaultSpherical.theta,
    phi: defaultSpherical.phi,
    targetTheta: defaultSpherical.theta,
    targetPhi: defaultSpherical.phi,
    dragging: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
  };

  function applyOrbitCamera() {
    const sinPhi = Math.sin(orbit.phi);
    camera.position.set(
      defaultTarget.x + defaultSpherical.radius * sinPhi * Math.sin(orbit.theta),
      defaultTarget.y + defaultSpherical.radius * Math.cos(orbit.phi),
      defaultTarget.z + defaultSpherical.radius * sinPhi * Math.cos(orbit.theta)
    );
    camera.lookAt(defaultTarget);
  }
  applyOrbitCamera();

  // Warm gallery daylight lighting matching the uploaded photograph
  const hemiLight = new THREE.HemisphereLight("#fffaf2", "#d6d1c8", 0.82);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight("#fff3e2", 1.78);
  keyLight.position.set(-4.8, 7.2, 5.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 20;
  keyLight.shadow.camera.left = -4.6;
  keyLight.shadow.camera.right = 4.6;
  keyLight.shadow.camera.top = 4.6;
  keyLight.shadow.camera.bottom = -4.6;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.radius = 4;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight("#eef3fa", 0.65);
  fillLight.position.set(5.5, 4.5, 4.2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight("#ffebd2", 0.8);
  rimLight.position.set(1.5, 5.4, -6.2);
  scene.add(rimLight);

  // Seamless transparent shadow-catcher plane resting on #f7f7f7 page surface
  const shadowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.ShadowMaterial({ opacity: 0.22 })
  );
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = 0;
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  // Build procedural textures & Beogram 4000c 3D assembly
  const textures = {
    walnut: createWalnutTextures(),
    aluminum: createBrushedAluminumTextures(),
    controlPanel: createControlPanelTexture(),
    gaugeScale: createGaugeScaleTexture(),
    platterTop: createPlatterTopTexture(),
    vinyl: createVinylTextures(),
  };

  const beogram = buildBeogram4000c(textures);
  scene.add(beogram.root);

  const audio = new VinylAudioEngine();

  // Interactive turntable state (initial state mirrors the uploaded reference photo: lid open, bare radial platter)
  const state = {
    playing: false,
    hasVinyl: false,
    lidOpen: true,
    soundOn: false,
    platterSpeed: 0,
    armX: ARM_PARK_X,
    armPitch: 0,
    playTrackProgress: 0,
    lidAngle: LID_OPEN_ANGLE,
    vinylDrop: 0,
    resettingView: false,
    visible: true,
  };

  function syncAudio() {
    if (state.playing && state.soundOn) {
      audio.start();
    } else {
      audio.stop();
    }
  }

  function updateLabels() {
    const lang = document.documentElement.lang === "zh" ? "zh" : "en";
    const copy = TURNTABLE_COPY[lang];

    if (btnPlay) {
      btnPlay.textContent = state.playing ? copy.pause : copy.play;
      btnPlay.setAttribute("aria-pressed", String(state.playing));
      btnPlay.classList.toggle("is-active", state.playing);
    }
    if (btnVinyl) {
      btnVinyl.textContent = state.hasVinyl ? copy.vinylOn : copy.vinylOff;
      btnVinyl.setAttribute("aria-pressed", String(state.hasVinyl));
      btnVinyl.classList.toggle("is-active", state.hasVinyl);
    }
    if (btnLid) {
      btnLid.textContent = state.lidOpen ? copy.lidOpen : copy.lidClosed;
      btnLid.setAttribute("aria-pressed", String(state.lidOpen));
    }
    if (btnSound) {
      btnSound.textContent = state.soundOn ? copy.soundOn : copy.soundOff;
      btnSound.setAttribute("aria-pressed", String(state.soundOn));
      btnSound.classList.toggle("is-active", state.soundOn);
    }
    if (btnReset) {
      btnReset.textContent = copy.reset;
    }
    if (statusText) {
      statusText.textContent = state.playing ? copy.statusPlaying : copy.statusStandby;
    }
    if (statusDot) {
      statusDot.classList.toggle("is-lit", state.playing);
    }
    if (hintText) {
      hintText.textContent = copy.hint;
    }
    renderer.domElement.setAttribute("aria-label", copy.canvasAria);
    const controlsGroup = document.querySelector(".turntable-controls");
    if (controlsGroup) {
      controlsGroup.setAttribute("aria-label", copy.controlsAria);
    }
  }

  function togglePlay() {
    state.playing = !state.playing;
    // Authentic Beogram 4000 behavior: place a vinyl record on platter when starting playback
    if (state.playing && !state.hasVinyl) {
      state.hasVinyl = true;
    }
    syncAudio();
    updateLabels();
  }

  function toggleVinyl() {
    state.hasVinyl = !state.hasVinyl;
    if (!state.hasVinyl && state.playing) {
      state.playing = false;
      syncAudio();
    }
    updateLabels();
  }

  function toggleLid() {
    state.lidOpen = !state.lidOpen;
    updateLabels();
  }

  function toggleSound() {
    state.soundOn = !state.soundOn;
    if (state.soundOn && !state.playing) {
      state.playing = true;
      state.hasVinyl = true;
    }
    syncAudio();
    updateLabels();
  }

  btnPlay?.addEventListener("click", togglePlay);
  btnVinyl?.addEventListener("click", toggleVinyl);
  btnLid?.addEventListener("click", toggleLid);
  btnSound?.addEventListener("click", toggleSound);
  btnReset?.addEventListener("click", () => {
    orbit.targetTheta = defaultSpherical.theta;
    orbit.targetPhi = defaultSpherical.phi;
  });

  // Smooth custom spherical drag orbit + click-on-deck play/pause raycasting
  const raycaster = new THREE.Raycaster();
  const pointerDownPos = new THREE.Vector2();

  renderer.domElement.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    orbit.dragging = true;
    orbit.pointerId = event.pointerId;
    orbit.lastX = event.clientX;
    orbit.lastY = event.clientY;
    pointerDownPos.set(event.clientX, event.clientY);
    renderer.domElement.setPointerCapture(event.pointerId);
  });

  renderer.domElement.addEventListener("pointermove", (event) => {
    if (!orbit.dragging || event.pointerId !== orbit.pointerId) return;
    const dx = event.clientX - orbit.lastX;
    const dy = event.clientY - orbit.lastY;
    orbit.lastX = event.clientX;
    orbit.lastY = event.clientY;
    orbit.targetTheta -= dx * 0.0075;
    orbit.targetPhi = THREE.MathUtils.clamp(
      orbit.targetPhi - dy * 0.006,
      THREE.MathUtils.degToRad(18),
      THREE.MathUtils.degToRad(81)
    );
  });

  function endDrag(event) {
    if (!orbit.dragging || event.pointerId !== orbit.pointerId) return;
    orbit.dragging = false;
    orbit.pointerId = null;
    if (renderer.domElement.hasPointerCapture(event.pointerId)) {
      renderer.domElement.releasePointerCapture(event.pointerId);
    }
    const moved = Math.hypot(event.clientX - pointerDownPos.x, event.clientY - pointerDownPos.y);
    if (moved > 6) return;
    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(beogram.interactiveMeshes, false);
    if (hits.length > 0 && hits[0].object.userData.interactive === "control-deck") {
      togglePlay();
    }
  }

  renderer.domElement.addEventListener("pointerup", endDrag);
  renderer.domElement.addEventListener("pointercancel", endDrag);

  function resize() {
    const rect = stage.getBoundingClientRect();
    const w = Math.floor(rect.width);
    const h = Math.floor(rect.height);
    if (!w || !h) return;
    const aspect = w / h;
    defaultSpherical.radius =
      aspect < 1.32 ? defaultSpherical.baseRadius * (1.32 / Math.max(aspect, 0.85)) : defaultSpherical.baseRadius;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    applyOrbitCamera();
  }
  resize();

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);

  const visibilityObserver = new IntersectionObserver(
    (entries) => {
      state.visible = entries[0]?.isIntersecting ?? true;
    },
    { threshold: 0.02 }
  );
  visibilityObserver.observe(stage);

  window.addEventListener("homepage:languagechange", updateLabels);
  updateLabels();

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    if (!state.visible) {
      clock.getDelta();
      return;
    }

    const dt = Math.min(clock.getDelta(), 0.05);
    const ease = 1 - Math.exp(-6.5 * dt);

    // 1. Platter spin-up / spin-down inertia
    const targetSpeed = state.playing ? (reducedMotion.matches ? RPM_33_RAD_PER_SEC * 0.35 : RPM_33_RAD_PER_SEC) : 0;
    state.platterSpeed += (targetSpeed - state.platterSpeed) * (1 - Math.exp(-3.4 * dt));
    beogram.platterGroup.rotation.y -= state.platterSpeed * dt;

    // 2. Smooth vinyl drop-in visibility
    const targetDrop = state.hasVinyl ? 1 : 0;
    state.vinylDrop += (targetDrop - state.vinylDrop) * (1 - Math.exp(-9 * dt));
    beogram.vinylGroup.visible = state.vinylDrop > 0.02;
    beogram.vinylGroup.position.y = (1 - state.vinylDrop) * 0.24;

    // 3. Linear tangential arm carriage glide + subtle tracking across grooves
    if (state.playing) {
      state.playTrackProgress = (state.playTrackProgress + dt * 0.0085) % 1;
    } else {
      state.playTrackProgress += (0 - state.playTrackProgress) * ease;
    }
    const targetArmX = state.playing
      ? THREE.MathUtils.lerp(ARM_PLAY_START_X, ARM_PLAY_END_X, state.playTrackProgress)
      : ARM_PARK_X;
    state.armX += (targetArmX - state.armX) * (1 - Math.exp(-4.2 * dt));
    beogram.carriageGroup.position.x = state.armX;

    // Lower stylus gently only once carriage is over the record
    const armOverRecord = Math.abs(state.armX - targetArmX) < 0.08 && state.playing;
    const targetPitch = armOverRecord ? THREE.MathUtils.degToRad(2.6) : 0;
    state.armPitch += (targetPitch - state.armPitch) * ease;
    beogram.armsPivot.rotation.x = state.armPitch;

    // 4. Illuminated optical sensor LED & gauge glow
    const targetSensorIntensity = state.playing ? 2.4 : 0.75;
    beogram.sensorLedMat.emissiveIntensity += (targetSensorIntensity - beogram.sensorLedMat.emissiveIntensity) * ease;
    beogram.sensorGlow.intensity += ((state.playing ? 0.45 : 0.12) - beogram.sensorGlow.intensity) * ease;
    beogram.gaugeLedMat.emissiveIntensity += ((state.playing ? 2.0 : 0.35) - beogram.gaugeLedMat.emissiveIntensity) * ease;
    beogram.gaugeFaceMat.emissiveIntensity += ((state.playing ? 0.62 : 0.22) - beogram.gaugeFaceMat.emissiveIntensity) * ease;

    // 5. Smoked translucent acrylic dust cover hinge animation
    const targetLidAngle = state.lidOpen ? LID_OPEN_ANGLE : 0;
    state.lidAngle += (targetLidAngle - state.lidAngle) * (1 - Math.exp(-5.5 * dt));
    beogram.lidPivot.rotation.x = -state.lidAngle;

    // 6. Smooth damped spherical camera orbit
    orbit.theta += (orbit.targetTheta - orbit.theta) * (1 - Math.exp(-8.5 * dt));
    orbit.phi += (orbit.targetPhi - orbit.phi) * (1 - Math.exp(-8.5 * dt));
    applyOrbitCamera();

    renderer.render(scene, camera);
  }

  animate();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initTurntable);
} else {
  initTurntable();
}
