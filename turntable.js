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

const LID_INITIAL_ANGLE = THREE.MathUtils.degToRad(39);
const LID_DEFAULT_OPEN_ANGLE = THREE.MathUtils.degToRad(45);
const LID_LOAD_ANGLE = THREE.MathUtils.degToRad(56);
const LID_MAX_ANGLE = THREE.MathUtils.degToRad(75);
const LID_SNAP_CLOSED_ANGLE = THREE.MathUtils.degToRad(4);
const ARM_PARK_X = 0.78;
const ARM_ENGAGE_X = 0.40;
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

  function drawCenterLabel(img, accentColor = "#8a4f2c", fallbackTitle = "FIRST LOVE") {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 166, 0, Math.PI * 2);
    ctx.clip();

    if (img && img.complete && img.naturalWidth > 0) {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const sx = (img.naturalWidth - side) / 2;
      const sy = (img.naturalHeight - side) / 2;
      ctx.drawImage(img, sx, sy, side, side, cx - 168, cy - 168, 336, 336);
      // Subtle warm analog paper print tint so bright covers integrate naturally under studio lighting
      ctx.fillStyle = "rgba(24, 20, 16, 0.08)";
      ctx.fillRect(cx - 168, cy - 168, 336, 336);
    } else {
      ctx.fillStyle = "#ece7dd";
      ctx.fillRect(cx - 168, cy - 168, 336, 336);
      ctx.fillStyle = "#171717";
      ctx.textAlign = "center";
      ctx.font = "500 22px Georgia, serif";
      ctx.fillText(fallbackTitle, cx, cy - 42);
      ctx.font = '400 15px "Helvetica Neue", Arial, sans-serif';
      ctx.fillStyle = "#5f5a52";
      ctx.fillText("SIDE A  ·  33⅓ RPM", cx, cy + 68);
    }
    ctx.restore();

    // Crisp outer label border + subtle inner pressing ring
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 164, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.stroke();

    // Matte label roughness region
    rCtx.fillStyle = "#b4b4b4";
    rCtx.beginPath();
    rCtx.arc(cx, cy, 166, 0, Math.PI * 2);
    rCtx.fill();

    // Tiny center spindle hole
    ctx.fillStyle = "#151414";
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  drawCenterLabel(null);

  const map = new THREE.CanvasTexture(colorCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  return {
    map,
    roughnessMap,
    updateLabel(img, accentColor, fallbackTitle) {
      drawCenterLabel(img, accentColor, fallbackTitle);
      map.needsUpdate = true;
    },
  };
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

  // Luminous warm drop-zone guide ring around platter (visible while dragging a vinyl from the shelf)
  const dropRingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#d98b44"),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const dropRingMesh = new THREE.Mesh(new THREE.RingGeometry(1.26, 1.335, 72), dropRingMat);
  dropRingMesh.rotation.x = -Math.PI / 2;
  dropRingMesh.position.set(PLATTER_CENTER_X, deckY + 0.042, PLATTER_CENTER_Z);
  root.add(dropRingMesh);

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

  // Generous invisible raycast hit-box around the tangential carriage & twin arms for effortless manual needle dragging
  const armHitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.36, 1.72),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  armHitMesh.position.set(0, 0.04, 0.64);
  armHitMesh.userData.interactive = "tonearm";
  carriageGroup.add(armHitMesh);

  // 7. Hinged Smoked Translucent Brown-Charcoal Acrylic Dust Cover (authentic 0°–75° Beogram 4000c friction hinge)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.56, -1.75);
  lidPivot.rotation.x = -LID_INITIAL_ANGLE;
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

  const lidMeshes = [];
  for (const part of lidParts) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(...part.size), smokedAcrylicMat);
    panel.position.set(...part.pos);
    panel.userData.interactive = "lid";
    lidPivot.add(panel);
    lidMeshes.push(panel);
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
    acrylicEdgeMat,
    dropRingMat,
    armHitMesh,
    rightControlDeck,
    lidMeshes,
    interactiveMeshes: [armHitMesh, rightControlDeck],
  };
}

const VINYL_COLLECTION = [
  {
    id: "first-love",
    title: "First Love",
    artist: { en: "Utada Hikaru", zh: "宇多田光" },
    year: "1999",
    sleeveCover: "assets/first-love-cover.jpg",
    accentColor: "#788aa6",
    tracks: [
      {
        title: "Automatic",
        labelCover: "assets/automatic-cover.jpg",
        youtubeIds: ["-9DxpPiE458"],
        durationHint: 257,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/fc/e4/4d/fce44d31-8347-fc2a-5b34-0fda0b7b14c2/mzaf_6410928549198808418.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/album/automatic-remastered-2014/1440763349?i=1440763351",
      },
      {
        title: "Movin’ on without you",
        labelCover: "assets/first-love-cover.jpg",
        youtubeIds: ["9qU-JVtvXKw", "aFHpC3n4Qts"],
        durationHint: 285,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/fb/c4/b3/fbc4b383-f2b8-0d57-400b-bf456bdb5aa0/mzaf_7412880680374671402.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/album/movin-on-without-you-remastered-2014/1440763349?i=1440763354",
      },
      {
        title: "In My Room",
        labelCover: "assets/first-love-cover.jpg",
        youtubeIds: ["S7x4NP2kWOo", "rm_UyhHuNqg"],
        durationHint: 260,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/b2/7e/70/b27e7046-97ca-a6ac-6bb3-61f4dacab0d3/mzaf_1663723554248989350.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/album/in-my-room-remastered-2014/1440763349?i=1440763356",
      },
      {
        title: "First Love",
        labelCover: "assets/first-love-cover.jpg",
        youtubeIds: ["iBUV7dxGhno", "o1sUaVJUeB0"],
        durationHint: 313,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/d0/b8/23/d0b823d5-e55b-6ee8-c1ec-2c91fd43aba3/mzaf_706648209162590351.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/album/first-love-remastered-2014/1440763349?i=1440763358",
      },
      {
        title: "甘いワナ ～Paint It, Black",
        labelCover: "assets/first-love-cover.jpg",
        youtubeIds: ["miAomPowZ70", "0NZJqMxgpYU"],
        durationHint: 303,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/d3/b2/84/d3b284a1-c4aa-c354-81ba-151acc26916f/mzaf_9627306690055953256.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/jp/album/%E7%94%98%E3%81%84%E3%83%AF%E3%83%8A-paint-it-black-remastered-2014/1440763349?i=1440763359",
      },
      {
        title: "time will tell",
        labelCover: "assets/automatic-cover.jpg",
        youtubeIds: ["Xm5cxq23mQk"],
        durationHint: 327,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/4c/57/1c/4c571c0b-0a58-d442-1dd3-fddbb4639584/mzaf_13279449789311515342.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/album/time-will-tell-remastered-2014/1440763349?i=1440763601",
      },
      {
        title: "Never Let Go",
        labelCover: "assets/first-love-cover.jpg",
        youtubeIds: ["5wr2PI4Uefo", "XZYb610qDbo"],
        durationHint: 240,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/71/5c/4e/715c4ed2-12f2-ecf9-8dba-1ba9bb941c1f/mzaf_540358716126863212.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/album/never-let-go-remastered-2014/1440763349?i=1440763603",
      },
      {
        title: "B & C",
        labelCover: "assets/first-love-cover.jpg",
        youtubeIds: ["sZNuAZr05ms", "-pVO59-sN4k"],
        durationHint: 265,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/9e/ed/4e/9eed4e8d-0cc5-5831-b6cc-6fbf9040c463/mzaf_10470435425085005883.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/album/b-c-remastered-2014/1440763349?i=1440763606",
      },
      {
        title: "Another Chance",
        labelCover: "assets/first-love-cover.jpg",
        youtubeIds: ["sX9R2b6SJoQ", "y6I1MWfLlF4"],
        durationHint: 325,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/42/f5/09/42f50919-9d8a-902c-26e4-0e8987b90519/mzaf_16537024420342649783.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/album/another-chance-remastered-2014/1440763349?i=1440763608",
      },
      {
        title: "Interlude",
        labelCover: "assets/first-love-cover.jpg",
        youtubeIds: ["rHnhSqhFesI"],
        durationHint: 20,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/ad/16/a7/ad16a73a-fbe0-be50-54ed-916dceb3c7d1/mzaf_4115757668967620597.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/album/interlude-remastered-2014/1440763349?i=1440763612",
      },
      {
        title: "Give Me A Reason",
        labelCover: "assets/first-love-cover.jpg",
        youtubeIds: ["ayR0q13JEcY", "ZqNwAgApzrc"],
        durationHint: 390,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b1/1f/d7/b11fd7fa-208b-b468-a8ef-4190d3c5d1d4/mzaf_13463969354713794490.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/album/give-me-a-reason-remastered-2014/1440763349?i=1440763616",
      },
    ],
  },
  {
    id: "quiet-emotion",
    title: "Quiet Emotion",
    artist: { en: "Naoko Gushima", zh: "具岛直子" },
    year: "1997",
    sleeveCover: "assets/quiet-emotion-cover.jpg",
    accentColor: "#b87634",
    tracks: [
      {
        title: "Tell Me Oh Mama",
        labelCover: "assets/quiet-emotion-cover.jpg",
        youtubeIds: ["X-YRZJpIaoY", "Qboa0V8PeB4"],
        durationHint: 241,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/1f/3e/bb/1f3ebb35-0c96-2146-7061-1e1c755315c8/mzaf_900168299437954021.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/jp/album/tell-me-oh-mama/720376672?i=720376738",
      },
      {
        title: "予感",
        labelCover: "assets/quiet-emotion-cover.jpg",
        youtubeIds: ["_bQRsgHFAkg", "I688rKIIVfU"],
        durationHint: 276,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/e3/f2/20/e3f220c2-e3aa-7b7c-a183-4d99dfa97e7c/mzaf_15138239877044734935.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/jp/album/%E4%BA%88%E6%84%9F/720376672?i=720376739",
      },
      {
        title: "Sunday",
        labelCover: "assets/quiet-emotion-cover.jpg",
        youtubeIds: ["Los4MsZC5R0", "jE-rHyOdT50"],
        durationHint: 259,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/c2/ee/71/c2ee7109-d726-8541-7014-123b95077fc8/mzaf_181812449764373683.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/jp/album/sunday/720376672?i=720376741",
      },
      {
        title: "No,no,no.",
        labelCover: "assets/quiet-emotion-cover.jpg",
        youtubeIds: ["Gc0mkPld5ng", "fQfzn_e7ISQ"],
        durationHint: 341,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/83/fd/64/83fd6442-7051-8a82-0316-3276ea13262d/mzaf_15478586583253194421.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/jp/album/no-no-no/720376672?i=720376742",
      },
      {
        title: "まどろみ",
        titleZh: "まどろみ（小睡）",
        labelCover: "assets/quiet-emotion-cover.jpg",
        youtubeIds: ["hqd6uZTsTqc", "ypavmefc4T4"],
        durationHint: 254,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/a2/1b/11/a21b110b-b958-e338-23a1-cdd48a6f7af3/mzaf_12250609564536157702.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/jp/album/%E3%81%BE%E3%81%A9%E3%82%8D%E3%81%BF/720376672?i=720376743",
      },
      {
        title: "愛はどうして",
        labelCover: "assets/quiet-emotion-cover.jpg",
        youtubeIds: ["9XTRI0ro9TA", "qPL1RS41usI"],
        durationHint: 297,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/54/a5/c1/54a5c159-2df9-d243-867e-4cdfb58d5031/mzaf_493324143274801855.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/jp/album/%E6%84%9B%E3%81%AF%E3%81%A9%E3%81%86%E3%81%97%E3%81%A6/720376672?i=720376745",
      },
      {
        title: "My Flame",
        labelCover: "assets/quiet-emotion-cover.jpg",
        youtubeIds: ["TDhnWCw4zb0", "UD2F0cgy7gs"],
        durationHint: 206,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/fe/3b/b1/fe3bb14b-324a-2d0c-592d-eafbdd131539/mzaf_5946303871633330645.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/jp/album/my-flame/720376672?i=720376747",
      },
      {
        title: "So High So High",
        labelCover: "assets/quiet-emotion-cover.jpg",
        youtubeIds: ["Yr7gEco4P7Q", "RUjbQsXYFC4"],
        durationHint: 311,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/76/c8/28/76c828d0-40fb-9743-7e15-7b97dc17105f/mzaf_2763624362418152851.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/jp/album/so-high-so-high/720376672?i=720376750",
      },
      {
        title: "かげろう",
        labelCover: "assets/quiet-emotion-cover.jpg",
        youtubeIds: ["fz7VYySIFyU", "pKBDbJqwVLo"],
        durationHint: 255,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/77/db/f1/77dbf114-80e4-401b-0a26-31f470dcf8c0/mzaf_11062634605881144768.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/jp/album/%E3%81%8B%E3%81%92%E3%82%8D%E3%81%86/720376672?i=720376755",
      },
      {
        title: "Tell me oh mama (Remix)",
        labelCover: "assets/quiet-emotion-cover.jpg",
        youtubeIds: ["5JDvVrfrrrA", "sMWazFOsyLI"],
        durationHint: 239,
        previewUrl:
          "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/75/40/d1/7540d140-9a1b-3a1e-99f6-588d41c9d22a/mzaf_11600167442627566428.plus.aac.p.m4a",
        appleMusicUrl:
          "https://music.apple.com/jp/album/tell-me-oh-mama-remix/720376672?i=720376760",
      },
    ],
  },
];

let youtubeApiPromise = null;
function loadYouTubeIframeAPI(timeoutMs = 4500) {
  if (window.YT && typeof window.YT.Player === "function") {
    return Promise.resolve(window.YT);
  }
  if (youtubeApiPromise) return youtubeApiPromise;

  youtubeApiPromise = new Promise((resolve) => {
    let settled = false;
    const finish = (yt) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(yt);
    };

    const timer = window.setTimeout(() => finish(null), timeoutMs);
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === "function") prevReady();
      finish(window.YT && typeof window.YT.Player === "function" ? window.YT : null);
    };

    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => finish(null);
    document.head.appendChild(script);
  });

  return youtubeApiPromise;
}

function formatTrackTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

const TURNTABLE_COPY = {
  en: {
    play: "Play",
    pause: "Pause",
    vinylOn: "Vinyl: On",
    vinylOff: "Vinyl: Off",
    lidOpenPrefix: "Lid: ",
    lidClosed: "Lid: Closed",
    audioOn: "Audio: On",
    audioMuted: "Audio: Muted",
    reset: "Reset view",
    statusPlaying: "33⅓ RPM · Playing",
    statusStandby: "Standby",
    hint: "Drag a vinyl onto the platter · Drag empty space to rotate",
    hintReady: "Drag the tonearm left onto the vinyl to start playing",
    hintPlaying: "Drag tonearm to scrub · Drag right to park & pause",
    dropCue: "Drop vinyl onto platter",
    needVinylNotice: "Drag a vinyl onto the platter first",
    readyNotice: "Vinyl loaded · Drag tonearm left to play",
    youtubeFull: "Full track · YouTube ↗",
    applePreview: "30s preview · Apple Music ↗",
    fallbackNotice: "Embed restricted · 30s preview",
    loading: "Loading…",
    audioError: "Audio unavailable",
    onPlatter: "On platter",
    shelfHide: "Hide",
    shelfShow: "Show",
    canvasAria: "Interactive 3D Bang & Olufsen Beogram 4000c turntable",
    controlsAria: "Turntable controls",
    progressAria: "Playback progress",
    tracksAria: "Album tracks",
    fallback: "Interactive 3D view requires WebGL.",
  },
  zh: {
    play: "播放",
    pause: "暂停",
    vinylOn: "黑胶：已放",
    vinylOff: "黑胶：裸盘",
    lidOpenPrefix: "防尘盖：",
    lidClosed: "防尘盖：关",
    audioOn: "声音：开",
    audioMuted: "声音：静音",
    reset: "重置视角",
    statusPlaying: "33⅓ RPM · 播放中",
    statusStandby: "待机",
    hint: "从左侧拖一张黑胶放到唱盘上 · 拖拽空白处旋转视角",
    hintReady: "按住 3D 唱臂向左拖到黑胶上，松手落针播放",
    hintPlaying: "左右拖动唱臂可移针选段 · 拖回右侧归位暂停",
    dropCue: "松手将黑胶放上唱盘",
    needVinylNotice: "请先从左侧拖一张黑胶放到唱盘上",
    readyNotice: "已放上唱片 · 向左拖动唱臂放针播放",
    youtubeFull: "完整版 · YouTube ↗",
    applePreview: "30秒试听 · Apple Music ↗",
    fallbackNotice: "版权限制嵌入 · 已切换 30 秒试听",
    loading: "加载中…",
    audioError: "音频暂不可用",
    onPlatter: "唱盘中",
    shelfHide: "收起",
    shelfShow: "展开",
    canvasAria: "可交互 3D Bang & Olufsen Beogram 4000c 黑胶唱片机",
    controlsAria: "唱片机控制按钮",
    progressAria: "播放进度",
    tracksAria: "专辑曲目",
    fallback: "当前浏览器不支持 WebGL 3D 视图。",
  },
};

function initTurntable() {
  const stage = document.getElementById("beogram-stage");
  if (!stage) return;

  const btnPlay = document.getElementById("turntable-play");
  const btnVinyl = document.getElementById("turntable-vinyl");
  const btnLid = document.getElementById("turntable-lid");
  const btnMute = document.getElementById("turntable-mute");
  const btnReset = document.getElementById("turntable-reset");
  const statusDot = document.getElementById("turntable-status-dot");
  const statusText = document.getElementById("turntable-status-text");
  const timeText = document.getElementById("turntable-time");
  const hintText = document.getElementById("turntable-hint");
  const progressBar = document.getElementById("turntable-progress");
  const progressFill = document.getElementById("turntable-progress-fill");
  const trackTitleEl = document.getElementById("turntable-track-title");
  const trackArtistEl = document.getElementById("turntable-track-artist");
  const trackAlbumEl = document.getElementById("turntable-track-album");
  const audioNoticeEl = document.getElementById("turntable-audio-notice");
  const appleLinkEl = document.getElementById("turntable-apple-link");
  const tracklistEl = document.getElementById("turntable-tracklist");
  const rackEl = document.getElementById("vinyl-rack");
  const rackToggleBtn = document.getElementById("vinyl-rack-toggle");
  const rackToggleTextEl = document.getElementById("vinyl-rack-toggle-text");
  const rackCountEl = document.getElementById("vinyl-rack-count");
  const rackTiersEl = document.getElementById("vinyl-rack-tiers");
  const audioEl = document.getElementById("turntable-audio");
  const ytHostEl = document.getElementById("turntable-yt-host");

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

  const dropPillEl = document.createElement("div");
  dropPillEl.className = "turntable-drop-pill";
  dropPillEl.setAttribute("aria-hidden", "true");
  stage.appendChild(dropPillEl);

  const anglePillEl = document.createElement("div");
  anglePillEl.className = "turntable-angle-pill";
  anglePillEl.setAttribute("aria-hidden", "true");
  stage.appendChild(anglePillEl);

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

  function applyOrbitCamera(currentLidAngle = LID_INITIAL_ANGLE) {
    const sinPhi = Math.sin(orbit.phi);
    // Gently accommodate wider lid angles (39°–75°) so the upright smoked acrylic cover stays 100% uncropped
    const extraOpen = Math.max(0, currentLidAngle - LID_INITIAL_ANGLE);
    const openRatio = extraOpen / Math.max(0.01, LID_MAX_ANGLE - LID_INITIAL_ANGLE);
    const dynamicRadius = defaultSpherical.radius * (1 + openRatio * 0.28);
    const dynamicTargetY = defaultTarget.y + openRatio * 0.56;
    camera.position.set(
      defaultTarget.x + dynamicRadius * sinPhi * Math.sin(orbit.theta),
      dynamicTargetY + dynamicRadius * Math.cos(orbit.phi),
      defaultTarget.z + dynamicRadius * sinPhi * Math.cos(orbit.theta)
    );
    camera.lookAt(defaultTarget.x, dynamicTargetY, defaultTarget.z);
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

  // Cache cover artwork images so 3D vinyl center labels swap instantaneously
  const coverImageCache = new Map();
  function loadCoverImage(src, onReady) {
    if (coverImageCache.has(src)) {
      const cached = coverImageCache.get(src);
      if (cached.complete && cached.naturalWidth > 0) {
        onReady(cached);
      } else {
        cached.addEventListener("load", () => onReady(cached), { once: true });
      }
      return;
    }
    const img = new Image();
    img.decoding = "async";
    img.addEventListener("load", () => onReady(img), { once: true });
    img.src = src;
    coverImageCache.set(src, img);
  }

  // Interactive turntable state (initial pose matches uploaded Beogram 4000c photo: lid open, bare radial platter)
  const state = {
    albumIndex: 0,
    trackIndex: 0,
    playing: false,
    hasVinyl: false,
    lidOpen: true,
    lidTargetAngle: LID_INITIAL_ANGLE,
    lidHovered: false,
    draggingLid: false,
    shelfOpen: true,
    muted: false,
    draggingArm: false,
    armHovered: false,
    draggingVinyl: false,
    vinylDropHover: false,
    pendingStartRatio: null,
    sourceMode: "youtube", // "youtube" (full track) | "apple" (30s automatic fallback)
    activeYoutubeId: "",
    ytAttemptIdx: 0,
    ytStatus: "loading", // "loading" | "ready" | "unavailable"
    noticeKey: "",
    currentTime: 0,
    duration: 257,
    platterSpeed: 0,
    armX: ARM_PARK_X,
    armPitch: 0,
    playTrackProgress: 0,
    lidAngle: LID_INITIAL_ANGLE,
    vinylDrop: 0,
    visible: true,
  };

  let ytPlayer = null;
  let ytLoadedVideoId = "";
  let ytWatchdogTimer = null;
  let ytProgressTimer = null;
  let playbackToken = 0;

  function getActiveAlbum() {
    return VINYL_COLLECTION[state.albumIndex] ?? VINYL_COLLECTION[0];
  }

  function getActiveTrack() {
    const album = getActiveAlbum();
    return album.tracks[state.trackIndex] ?? album.tracks[0];
  }

  function clearYtTimers() {
    if (ytWatchdogTimer) {
      window.clearTimeout(ytWatchdogTimer);
      ytWatchdogTimer = null;
    }
    if (ytProgressTimer) {
      window.clearInterval(ytProgressTimer);
      ytProgressTimer = null;
    }
  }

  function startYtProgressPolling() {
    if (ytProgressTimer) window.clearInterval(ytProgressTimer);
    ytProgressTimer = window.setInterval(() => {
      if (state.sourceMode !== "youtube" || !ytPlayer || typeof ytPlayer.getCurrentTime !== "function") return;
      const cur = ytPlayer.getCurrentTime();
      const dur = ytPlayer.getDuration();
      if (Number.isFinite(cur) && cur >= 0) state.currentTime = cur;
      if (Number.isFinite(dur) && dur > 0) state.duration = dur;
      syncProgressUI();
    }, 250);
  }

  function applyVinylArtwork() {
    const album = getActiveAlbum();
    const track = getActiveTrack();
    const labelSrc = track.labelCover || album.sleeveCover;
    textures.vinyl.updateLabel(null, album.accentColor, album.title.toUpperCase());
    loadCoverImage(labelSrc, (img) => {
      if (getActiveTrack() === track && getActiveAlbum() === album) {
        textures.vinyl.updateLabel(img, album.accentColor, album.title.toUpperCase());
      }
    });
  }

  function syncAudioSource(resetTime = true) {
    if (!audioEl) return;
    const track = getActiveTrack();
    if (audioEl.getAttribute("src") !== track.previewUrl) {
      audioEl.src = track.previewUrl;
      audioEl.load();
    } else if (resetTime) {
      audioEl.currentTime = 0;
    }
    audioEl.muted = state.muted;
  }

  function syncProgressUI() {
    let duration = state.duration || getActiveTrack().durationHint || 30;
    let current = state.currentTime || 0;

    if (state.sourceMode === "apple" && audioEl) {
      duration = Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : 30;
      current = audioEl.currentTime || 0;
      state.duration = duration;
      state.currentTime = current;
    }

    const ratio = duration > 0 ? Math.min(1, Math.max(0, current / duration)) : 0;
    if (state.playing || current > 0) {
      state.playTrackProgress = ratio;
    } else {
      state.playTrackProgress = 0;
    }

    if (progressFill) progressFill.style.width = `${(ratio * 100).toFixed(2)}%`;
    if (progressBar) progressBar.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
    if (timeText) timeText.textContent = `${formatTrackTime(current)} / ${formatTrackTime(duration)}`;
  }

  function handleTrackEnded() {
    const album = getActiveAlbum();
    if (state.trackIndex + 1 < album.tracks.length) {
      selectAlbumAndTrack(state.albumIndex, state.trackIndex + 1, true);
      return;
    }
    clearYtTimers();
    state.playing = false;
    state.currentTime = 0;
    state.playTrackProgress = 0;
    state.noticeKey = "";
    if (audioEl) audioEl.currentTime = 0;
    updateLabels();
  }

  async function fallbackToApplePreview(token, showNotice = true) {
    if (token !== playbackToken || !state.playing) return;
    clearYtTimers();
    if (ytPlayer && typeof ytPlayer.pauseVideo === "function") {
      try {
        ytPlayer.pauseVideo();
      } catch {
        // ignore
      }
    }
    state.sourceMode = "apple";
    const startSec =
      typeof state.pendingStartRatio === "number" ? Math.max(0, Math.min(29, state.pendingStartRatio * 30)) : 0;
    state.pendingStartRatio = null;
    state.currentTime = startSec;
    state.duration = 30;
    state.noticeKey = showNotice ? "fallbackNotice" : "loading";
    syncAudioSource(startSec === 0);
    if (audioEl && startSec > 0) {
      try {
        audioEl.currentTime = startSec;
      } catch {
        // ignore if metadata not yet ready
      }
    }
    updateLabels();

    if (!audioEl) return;
    try {
      await audioEl.play();
      if (token === playbackToken) {
        state.noticeKey = showNotice ? "fallbackNotice" : "";
        updateLabels();
      }
    } catch {
      if (token === playbackToken) {
        state.noticeKey = "audioError";
        updateLabels();
      }
    }
  }

  function tryYouTubePlayback(token, resumeOnly = false) {
    if (token !== playbackToken || !state.playing) return;
    const track = getActiveTrack();
    const ids = track.youtubeIds || [];
    const vid = ids[state.ytAttemptIdx];

    if (!vid || !ytPlayer || state.ytStatus !== "ready") {
      fallbackToApplePreview(token, true);
      return;
    }

    if (audioEl) audioEl.pause();
    clearYtTimers();
    state.sourceMode = "youtube";
    state.activeYoutubeId = vid;
    state.duration = track.durationHint || 240;
    state.noticeKey = "loading";
    updateLabels();

    try {
      if (state.muted && typeof ytPlayer.mute === "function") {
        ytPlayer.mute();
      } else if (!state.muted && typeof ytPlayer.unMute === "function") {
        ytPlayer.unMute();
      }

      const desiredSec =
        typeof state.pendingStartRatio === "number"
          ? Math.max(0, state.pendingStartRatio * (track.durationHint || 240))
          : null;

      if (ytLoadedVideoId === vid && desiredSec !== null && typeof ytPlayer.seekTo === "function") {
        state.currentTime = desiredSec;
        ytPlayer.seekTo(desiredSec, true);
        ytPlayer.playVideo();
      } else if (
        ytLoadedVideoId === vid &&
        (resumeOnly || state.currentTime === 0) &&
        desiredSec === null &&
        typeof ytPlayer.playVideo === "function"
      ) {
        ytPlayer.playVideo();
      } else {
        ytLoadedVideoId = vid;
        const startSec = desiredSec ?? 0;
        state.currentTime = startSec;
        ytPlayer.loadVideoById({ videoId: vid, startSeconds: startSec });
      }
      state.pendingStartRatio = null;
    } catch {
      handleYouTubeError(token);
      return;
    }

    // Watchdog: if YouTube doesn't enter PLAYING within 4s (geo-block / network block), try backup ID or fall back to Apple Music
    ytWatchdogTimer = window.setTimeout(() => {
      if (token !== playbackToken || !state.playing || state.sourceMode !== "youtube") return;
      const ytStateNow = typeof ytPlayer.getPlayerState === "function" ? ytPlayer.getPlayerState() : -1;
      if (ytStateNow !== 1) {
        handleYouTubeError(token);
      }
    }, 4000);
  }

  function handleYouTubeError(token) {
    if (token !== playbackToken || !state.playing) return;
    const track = getActiveTrack();
    const ids = track.youtubeIds || [];
    if (state.ytAttemptIdx + 1 < ids.length) {
      state.ytAttemptIdx += 1;
      tryYouTubePlayback(token, false);
      return;
    }
    fallbackToApplePreview(token, true);
  }

  // Pre-warm YouTube IFrame API in background (4.5s timeout so China direct connections instantly know to use Apple Music)
  const ytReadyPromise = new Promise((resolve) => {
    if (!ytHostEl) {
      state.ytStatus = "unavailable";
      resolve(false);
      return;
    }
    loadYouTubeIframeAPI(4500).then((YT) => {
      if (!YT) {
        state.ytStatus = "unavailable";
        state.sourceMode = "apple";
        state.duration = 30;
        updateLabels();
        resolve(false);
        return;
      }
      const initialVid = VINYL_COLLECTION[0].tracks[0].youtubeIds[0];
      const playerMount = document.createElement("div");
      ytHostEl.appendChild(playerMount);

      const initFallbackTimer = window.setTimeout(() => {
        if (state.ytStatus === "loading") {
          state.ytStatus = "unavailable";
          state.sourceMode = "apple";
          state.duration = 30;
          updateLabels();
          resolve(false);
        }
      }, 4500);

      try {
        ytPlayer = new YT.Player(playerMount, {
          width: "2",
          height: "2",
          videoId: initialVid,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              window.clearTimeout(initFallbackTimer);
              ytLoadedVideoId = initialVid;
              state.ytStatus = "ready";
              resolve(true);
            },
            onStateChange: (event) => {
              if (state.sourceMode !== "youtube") return;
              if (event.data === YT.PlayerState.PLAYING) {
                if (ytWatchdogTimer) {
                  window.clearTimeout(ytWatchdogTimer);
                  ytWatchdogTimer = null;
                }
                state.noticeKey = "";
                const dur = ytPlayer.getDuration();
                if (Number.isFinite(dur) && dur > 0) state.duration = dur;
                startYtProgressPolling();
                updateLabels();
              } else if (event.data === YT.PlayerState.ENDED) {
                handleTrackEnded();
              }
            },
            onError: () => {
              if (state.sourceMode === "youtube" && state.playing) {
                handleYouTubeError(playbackToken);
              }
            },
          },
        });
      } catch {
        window.clearTimeout(initFallbackTimer);
        state.ytStatus = "unavailable";
        resolve(false);
      }
    });
  });

  function getTrackDisplayTitle(track, lang) {
    return lang === "zh" && track.titleZh ? track.titleZh : track.title;
  }

  function renderTracklist() {
    if (!tracklistEl) return;
    const lang = document.documentElement.lang === "zh" ? "zh" : "en";
    const album = getActiveAlbum();
    tracklistEl.innerHTML = "";
    album.tracks.forEach((track, idx) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "turntable-track-chip" + (idx === state.trackIndex ? " is-current" : "");
      chip.setAttribute("aria-pressed", String(idx === state.trackIndex));
      const num = String(idx + 1).padStart(2, "0");
      const title = getTrackDisplayTitle(track, lang);
      const dur = formatTrackTime(track.durationHint || 0);
      chip.innerHTML = `
        <span class="turntable-track-chip-main">
          <span class="turntable-track-num">${num}</span>
          <span class="turntable-track-name">${title}</span>
        </span>
        <span class="turntable-track-dur">${dur}</span>
      `;
      chip.addEventListener("click", () => selectAlbumAndTrack(state.albumIndex, idx, true));
      tracklistEl.appendChild(chip);
    });
  }

  function renderShelf() {
    if (!rackTiersEl) return;
    const lang = document.documentElement.lang === "zh" ? "zh" : "en";
    const copy = TURNTABLE_COPY[lang];
    rackTiersEl.innerHTML = "";

    if (rackCountEl) rackCountEl.textContent = String(VINYL_COLLECTION.length);
    if (rackEl) rackEl.classList.toggle("is-collapsed", !state.shelfOpen);
    if (rackToggleBtn) rackToggleBtn.setAttribute("aria-expanded", String(state.shelfOpen));
    if (rackToggleTextEl) rackToggleTextEl.textContent = state.shelfOpen ? copy.shelfHide : copy.shelfShow;

    VINYL_COLLECTION.forEach((album, idx) => {
      const isSelected = idx === state.albumIndex;
      const isOnPlatter = isSelected && state.hasVinyl;
      const artistName = album.artist[lang] ?? album.artist.en;

      const tier = document.createElement("article");
      tier.className = "vinyl-tier";

      const stageRow = document.createElement("div");
      stageRow.className = "vinyl-tier-stage-row";

      const card = document.createElement("button");
      card.type = "button";
      card.className =
        "vinyl-sleeve-card" +
        (isSelected ? " is-selected" : "") +
        (isOnPlatter ? " is-on-platter" : "");
      card.setAttribute("aria-pressed", String(isOnPlatter));
      card.setAttribute("aria-label", `${album.title} — ${artistName} (${album.year})`);
      card.innerHTML = `
        <span class="vinyl-sleeve-stage">
          <span class="vinyl-disc-peek" style="--disc-accent: ${album.accentColor}" aria-hidden="true"></span>
          <span class="vinyl-sleeve-jacket">
            <img class="vinyl-sleeve-cover" src="${album.sleeveCover}" alt="${album.title} — ${artistName}" width="600" height="600" loading="lazy" draggable="false" />
            <span class="vinyl-sleeve-badge">
              <span class="vinyl-sleeve-badge-dot" aria-hidden="true"></span>
              <span>${copy.onPlatter}</span>
            </span>
          </span>
        </span>
      `;
      card.addEventListener("dragstart", (event) => event.preventDefault());
      card.addEventListener("pointerdown", (event) => beginSleeveDragOrClick(event, idx, card));
      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleShelfSelection(idx);
        }
      });
      stageRow.appendChild(card);

      const ledge = document.createElement("div");
      ledge.className = "vinyl-shelf-ledge";
      ledge.setAttribute("aria-hidden", "true");

      const labelBtn = document.createElement("button");
      labelBtn.type = "button";
      labelBtn.className = "vinyl-label-btn" + (isSelected ? " is-selected" : "");
      labelBtn.innerHTML = `
        <span class="vinyl-sleeve-title">${album.title}</span>
        <span class="vinyl-sleeve-artist">${artistName} · ${album.year}</span>
      `;
      labelBtn.addEventListener("click", () => handleShelfSelection(idx));

      tier.appendChild(stageRow);
      tier.appendChild(ledge);
      tier.appendChild(labelBtn);
      rackTiersEl.appendChild(tier);
    });
  }

  function updateLabels() {
    const lang = document.documentElement.lang === "zh" ? "zh" : "en";
    const copy = TURNTABLE_COPY[lang];
    const album = getActiveAlbum();
    const track = getActiveTrack();
    const artistName = album.artist[lang] ?? album.artist.en;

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
      const deg = Math.round(THREE.MathUtils.radToDeg(state.lidTargetAngle));
      btnLid.textContent = deg > 0 ? `${copy.lidOpenPrefix}${deg}°` : copy.lidClosed;
      btnLid.setAttribute("aria-pressed", String(deg > 0));
    }
    anglePillEl.textContent = `${Math.round(THREE.MathUtils.radToDeg(state.lidTargetAngle))}°`;
    if (btnMute) {
      btnMute.textContent = state.muted ? copy.audioMuted : copy.audioOn;
      btnMute.setAttribute("aria-pressed", String(state.muted));
      btnMute.classList.toggle("is-active", state.muted);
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
      hintText.textContent = state.playing
        ? copy.hintPlaying
        : state.hasVinyl
          ? copy.hintReady
          : copy.hint;
    }
    dropPillEl.textContent = copy.dropCue;
    if (trackTitleEl) {
      trackTitleEl.textContent = getTrackDisplayTitle(track, lang);
    }
    if (trackArtistEl) {
      trackArtistEl.textContent = artistName;
    }
    if (trackAlbumEl) {
      trackAlbumEl.textContent = `· ${album.title} (${album.year})`;
    }
    if (appleLinkEl) {
      if (state.sourceMode === "youtube" && (state.activeYoutubeId || track.youtubeIds?.[0])) {
        const vid = state.activeYoutubeId || track.youtubeIds[0];
        appleLinkEl.href = `https://www.youtube.com/watch?v=${vid}`;
        appleLinkEl.textContent = copy.youtubeFull;
      } else {
        appleLinkEl.href = track.appleMusicUrl;
        appleLinkEl.textContent = copy.applePreview;
      }
    }
    if (audioNoticeEl) {
      audioNoticeEl.textContent = state.noticeKey ? copy[state.noticeKey] ?? "" : "";
    }
    renderer.domElement.setAttribute("aria-label", copy.canvasAria);
    const controlsGroup = document.querySelector(".turntable-controls");
    if (controlsGroup) controlsGroup.setAttribute("aria-label", copy.controlsAria);
    if (progressBar) progressBar.setAttribute("aria-label", copy.progressAria);
    if (tracklistEl) tracklistEl.setAttribute("aria-label", copy.tracksAria);

    renderTracklist();
    renderShelf();
    syncProgressUI();
  }

  async function startPlayback(resumeOnly = false, startRatio = null) {
    playbackToken += 1;
    const token = playbackToken;
    state.hasVinyl = true;
    state.playing = true;
    state.noticeKey = "loading";
    state.pendingStartRatio = typeof startRatio === "number" ? Math.min(0.98, Math.max(0, startRatio)) : null;
    if (!resumeOnly) state.ytAttemptIdx = 0;
    updateLabels();

    if (state.ytStatus === "ready") {
      tryYouTubePlayback(token, resumeOnly);
      return;
    }

    if (state.ytStatus === "loading") {
      const ready = await Promise.race([
        ytReadyPromise,
        new Promise((resolve) => window.setTimeout(() => resolve(false), 2400)),
      ]);
      if (token !== playbackToken || !state.playing) return;
      if (ready && state.ytStatus === "ready") {
        tryYouTubePlayback(token, resumeOnly);
        return;
      }
    }

    await fallbackToApplePreview(token, true);
  }

  function pausePlayback() {
    playbackToken += 1;
    clearYtTimers();
    state.playing = false;
    state.noticeKey = "";
    if (ytPlayer && typeof ytPlayer.pauseVideo === "function") {
      try {
        ytPlayer.pauseVideo();
      } catch {
        // ignore
      }
    }
    if (audioEl) audioEl.pause();
    updateLabels();
  }

  function togglePlay() {
    if (state.playing) {
      pausePlayback();
    } else {
      const track = getActiveTrack();
      const canResume =
        (state.sourceMode === "youtube" &&
          ytLoadedVideoId === (state.activeYoutubeId || track.youtubeIds?.[0]) &&
          state.currentTime > 0) ||
        (state.sourceMode === "apple" && audioEl && audioEl.currentTime > 0);
      startPlayback(Boolean(canResume));
    }
  }

  function selectAlbumAndTrack(albumIdx, trackIdx, autoPlay = true) {
    const albumChanged = albumIdx !== state.albumIndex;
    playbackToken += 1;
    clearYtTimers();
    state.albumIndex = albumIdx;
    state.trackIndex = trackIdx;
    state.hasVinyl = true;
    state.ytAttemptIdx = 0;
    state.currentTime = 0;
    state.playTrackProgress = 0;
    state.duration = getActiveTrack().durationHint || 240;
    state.sourceMode = state.ytStatus === "unavailable" ? "apple" : "youtube";
    state.activeYoutubeId = getActiveTrack().youtubeIds?.[0] || "";
    if (albumChanged) {
      state.vinylDrop = 0.08;
    }
    applyVinylArtwork();
    syncAudioSource(true);
    if (autoPlay) {
      startPlayback(false);
    } else {
      updateLabels();
    }
  }

  function handleShelfSelection(albumIdx) {
    if (albumIdx === state.albumIndex && state.hasVinyl) {
      togglePlay();
      return;
    }
    selectAlbumAndTrack(albumIdx, 0, true);
  }

  // Physically place a dragged vinyl record onto the 3D platter (ready for the user to drag the tonearm & drop the needle!)
  function placeVinylOnPlatter(albumIdx) {
    playbackToken += 1;
    clearYtTimers();
    if (ytPlayer && typeof ytPlayer.pauseVideo === "function") {
      try {
        ytPlayer.pauseVideo();
      } catch {
        // ignore
      }
    }
    if (audioEl) {
      audioEl.pause();
      audioEl.currentTime = 0;
    }
    state.albumIndex = albumIdx;
    state.trackIndex = 0;
    state.playing = false;
    state.hasVinyl = true;
    if (state.lidTargetAngle < LID_DEFAULT_OPEN_ANGLE) {
      state.lidTargetAngle = LID_LOAD_ANGLE;
      state.lidOpen = true;
    }
    state.ytAttemptIdx = 0;
    state.currentTime = 0;
    state.playTrackProgress = 0;
    state.duration = getActiveTrack().durationHint || 240;
    state.sourceMode = state.ytStatus === "unavailable" ? "apple" : "youtube";
    state.activeYoutubeId = getActiveTrack().youtubeIds?.[0] || "";
    state.vinylDrop = 0.04;
    state.noticeKey = "readyNotice";
    applyVinylArtwork();
    syncAudioSource(true);
    updateLabels();
  }

  // Tactile drag-and-drop vinyl LP from Record Shelf -> 3D Turntable Platter
  let activeSleeveDrag = null;
  function beginSleeveDragOrClick(event, albumIdx, cardEl) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    if (activeSleeveDrag) return;

    const startX = event.clientX;
    const startY = event.clientY;
    const pointerId = event.pointerId;
    const isTouch = event.pointerType === "touch";
    if (!isTouch) event.preventDefault();
    const album = VINYL_COLLECTION[albumIdx];
    const coverSrc = album.tracks[0]?.labelCover || album.sleeveCover;

    let startedDrag = false;
    let cancelledForScroll = false;
    let ghostEl = null;
    let lastX = startX;

    function isPointOverStage(clientX, clientY) {
      const rect = stage.getBoundingClientRect();
      return (
        clientX >= rect.left - 12 &&
        clientX <= rect.right + 12 &&
        clientY >= rect.top - 12 &&
        clientY <= rect.bottom + 12
      );
    }

    function createGhost(clientX, clientY) {
      const el = document.createElement("div");
      el.className = "vinyl-drag-ghost";
      el.style.setProperty("--disc-accent", album.accentColor);
      el.innerHTML = `
        <span class="vinyl-drag-ghost-label"><img src="${coverSrc}" alt="" /></span>
        <span class="vinyl-drag-ghost-spindle"></span>
      `;
      el.style.transform = `translate3d(${clientX}px, ${clientY}px, 0) translate(-50%, -50%)`;
      document.body.appendChild(el);
      return el;
    }

    function onMove(moveEvent) {
      if (moveEvent.pointerId !== pointerId || cancelledForScroll) return;
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      const dist = Math.hypot(dx, dy);

      if (!startedDrag) {
        if (isTouch) {
          // Allow natural horizontal/vertical scrolling on mobile unless dragging noticeably toward the turntable
          if (dist < 14) return;
          if (Math.abs(dx) > Math.abs(dy) * 1.15) {
            cancelledForScroll = true;
            cleanup();
            return;
          }
        } else if (dist < 8) {
          return;
        }
        startedDrag = true;
        state.draggingVinyl = true;
        if (state.lidTargetAngle < LID_DEFAULT_OPEN_ANGLE) {
          state.lidTargetAngle = LID_LOAD_ANGLE;
          state.lidOpen = true;
          updateLabels();
        }
        cardEl.classList.add("is-dragging-out");
        stage.classList.add("is-drop-ready");
        ghostEl = createGhost(moveEvent.clientX, moveEvent.clientY);
      }

      moveEvent.preventDefault();
      const over = isPointOverStage(moveEvent.clientX, moveEvent.clientY);
      state.vinylDropHover = over;
      stage.classList.toggle("is-drop-hover", over);
      if (ghostEl) {
        ghostEl.classList.toggle("is-over-platter", over);
        const vx = THREE.MathUtils.clamp((moveEvent.clientX - lastX) * 0.7, -14, 14);
        lastX = moveEvent.clientX;
        ghostEl.style.transform = over
          ? `translate3d(${moveEvent.clientX}px, ${moveEvent.clientY}px, 0) translate(-50%, -50%) perspective(420px) rotateX(38deg) rotateZ(${vx * 0.4}deg)`
          : `translate3d(${moveEvent.clientX}px, ${moveEvent.clientY}px, 0) translate(-50%, -50%) rotateZ(${vx}deg)`;
      }
    }

    function cleanup() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      activeSleeveDrag = null;
      state.draggingVinyl = false;
      state.vinylDropHover = false;
      cardEl.classList.remove("is-dragging-out");
      stage.classList.remove("is-drop-ready", "is-drop-hover");
      if (ghostEl) {
        ghostEl.remove();
        ghostEl = null;
      }
    }

    function onUp(upEvent) {
      if (upEvent.pointerId !== pointerId) return;
      const wasDrag = startedDrag;
      const droppedOnStage = wasDrag && isPointOverStage(upEvent.clientX, upEvent.clientY);
      cleanup();
      if (droppedOnStage) {
        placeVinylOnPlatter(albumIdx);
      } else if (!wasDrag && !cancelledForScroll) {
        handleShelfSelection(albumIdx);
      }
    }

    function onCancel(cancelEvent) {
      if (cancelEvent.pointerId !== pointerId) return;
      cleanup();
    }

    activeSleeveDrag = { pointerId };
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
  }

  function toggleVinyl() {
    state.hasVinyl = !state.hasVinyl;
    if (!state.hasVinyl) {
      playbackToken += 1;
      clearYtTimers();
      state.playing = false;
      state.noticeKey = "";
      state.currentTime = 0;
      state.playTrackProgress = 0;
      if (ytPlayer && typeof ytPlayer.stopVideo === "function") {
        try {
          ytPlayer.stopVideo();
        } catch {
          // ignore
        }
      }
      if (audioEl) {
        audioEl.pause();
        audioEl.currentTime = 0;
      }
    }
    updateLabels();
  }

  function setLidTargetAngle(rad) {
    const clamped = THREE.MathUtils.clamp(rad, 0, LID_MAX_ANGLE);
    state.lidTargetAngle = clamped;
    state.lidOpen = clamped > LID_SNAP_CLOSED_ANGLE;
    const lang = document.documentElement.lang === "zh" ? "zh" : "en";
    const copy = TURNTABLE_COPY[lang];
    const deg = Math.round(THREE.MathUtils.radToDeg(clamped));
    if (btnLid) {
      btnLid.textContent = deg > 0 ? `${copy.lidOpenPrefix}${deg}°` : copy.lidClosed;
      btnLid.setAttribute("aria-pressed", String(deg > 0));
    }
    anglePillEl.textContent = `${deg}°`;
  }

  function toggleLid() {
    if (state.lidTargetAngle > LID_SNAP_CLOSED_ANGLE) {
      setLidTargetAngle(0);
    } else {
      setLidTargetAngle(LID_DEFAULT_OPEN_ANGLE);
    }
  }

  function toggleMute() {
    state.muted = !state.muted;
    if (audioEl) audioEl.muted = state.muted;
    if (ytPlayer) {
      try {
        if (state.muted && typeof ytPlayer.mute === "function") ytPlayer.mute();
        if (!state.muted && typeof ytPlayer.unMute === "function") ytPlayer.unMute();
      } catch {
        // ignore
      }
    }
    updateLabels();
  }

  function seekToRatio(ratio) {
    const clamped = Math.min(1, Math.max(0, ratio));
    const duration =
      state.sourceMode === "apple"
        ? audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0
          ? audioEl.duration
          : 30
        : state.duration || getActiveTrack().durationHint || 240;
    const targetSec = clamped * duration;

    if (!state.hasVinyl) state.hasVinyl = true;
    state.currentTime = targetSec;

    if (state.sourceMode === "youtube" && ytPlayer && typeof ytPlayer.seekTo === "function") {
      try {
        ytPlayer.seekTo(targetSec, true);
      } catch {
        // ignore
      }
    } else if (audioEl) {
      syncAudioSource(false);
      audioEl.currentTime = targetSec;
    }
    syncProgressUI();
    renderShelf();
  }

  btnPlay?.addEventListener("click", togglePlay);
  btnVinyl?.addEventListener("click", toggleVinyl);
  btnLid?.addEventListener("click", toggleLid);
  btnMute?.addEventListener("click", toggleMute);
  rackToggleBtn?.addEventListener("click", () => {
    state.shelfOpen = !state.shelfOpen;
    renderShelf();
  });
  btnReset?.addEventListener("click", () => {
    orbit.targetTheta = defaultSpherical.theta;
    orbit.targetPhi = defaultSpherical.phi;
  });

  if (progressBar) {
    progressBar.addEventListener("click", (event) => {
      const rect = progressBar.getBoundingClientRect();
      if (rect.width > 0) {
        seekToRatio((event.clientX - rect.left) / rect.width);
      }
    });
    progressBar.addEventListener("keydown", (event) => {
      const duration = state.duration || 30;
      const step = state.sourceMode === "youtube" ? 10 : 3;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        seekToRatio((state.currentTime - step) / duration);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        seekToRatio((state.currentTime + step) / duration);
      }
    });
  }

  if (audioEl) {
    audioEl.addEventListener("timeupdate", () => {
      if (state.sourceMode === "apple") syncProgressUI();
    });
    audioEl.addEventListener("loadedmetadata", () => {
      if (state.sourceMode === "apple") syncProgressUI();
    });
    audioEl.addEventListener("playing", () => {
      if (state.sourceMode === "apple" && state.noticeKey === "loading") {
        state.noticeKey = "";
        updateLabels();
      }
    });
    audioEl.addEventListener("ended", () => {
      if (state.sourceMode === "apple") handleTrackEnded();
    });
    audioEl.addEventListener("error", () => {
      if (state.sourceMode === "apple") {
        state.noticeKey = "audioError";
        updateLabels();
      }
    });
  }

  state.duration = getActiveTrack().durationHint || 257;
  state.activeYoutubeId = getActiveTrack().youtubeIds?.[0] || "";
  applyVinylArtwork();
  syncAudioSource(true);

  // Smooth custom spherical drag orbit + manual 3D tonearm drag + interactive smoked lid click/drag + click-on-deck
  const raycaster = new THREE.Raycaster();
  const pointerDownPos = new THREE.Vector2();
  const armDragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.62);
  const armPlaneHit = new THREE.Vector3();
  let canvasDragMode = null; // "arm" | "lid" | "orbit" | null
  let activePointerId = null;
  let armGrabOffsetX = 0;
  let lidDragStartY = 0;
  let lidDragStartAngle = LID_INITIAL_ANGLE;

  function getPointerNdc(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    return new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
  }

  function pickInteractiveTarget(event) {
    raycaster.setFromCamera(getPointerNdc(event), camera);
    // When lid is closed, clicking/dragging anywhere on the cover operates the lid first
    if (state.lidAngle < LID_SNAP_CLOSED_ANGLE) {
      const lidHits = raycaster.intersectObjects(beogram.lidMeshes, false);
      return lidHits.length > 0 ? "lid" : null;
    }
    // When lid is open, prioritize tonearm & control deck first, then the smoked acrylic cover
    const deckHits = raycaster.intersectObjects(beogram.interactiveMeshes, false);
    if (deckHits.length > 0) {
      return deckHits[0].object.userData.interactive ?? null;
    }
    const lidHits = raycaster.intersectObjects(beogram.lidMeshes, false);
    return lidHits.length > 0 ? "lid" : null;
  }

  function updateCanvasHoverCursor(event) {
    if (canvasDragMode || state.draggingVinyl) return;
    const topTarget = pickInteractiveTarget(event);
    state.armHovered = topTarget === "tonearm";
    state.lidHovered = topTarget === "lid";
    stage.classList.toggle("is-arm-hover", topTarget === "tonearm");
    stage.classList.toggle("is-deck-hover", topTarget === "control-deck");
    stage.classList.toggle("is-lid-hover", topTarget === "lid");
  }

  renderer.domElement.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    pointerDownPos.set(event.clientX, event.clientY);
    activePointerId = event.pointerId;

    const hitKind = pickInteractiveTarget(event);

    if (hitKind === "tonearm") {
      canvasDragMode = "arm";
      state.draggingArm = true;
      stage.classList.add("is-arm-dragging");
      stage.classList.remove("is-arm-hover", "is-deck-hover", "is-lid-hover");
      if (raycaster.ray.intersectPlane(armDragPlane, armPlaneHit)) {
        armGrabOffsetX = state.armX - armPlaneHit.x;
      } else {
        armGrabOffsetX = 0;
      }
      renderer.domElement.setPointerCapture(event.pointerId);
      event.preventDefault();
      return;
    }

    if (hitKind === "lid") {
      canvasDragMode = "lid";
      state.draggingLid = true;
      lidDragStartY = event.clientY;
      lidDragStartAngle = state.lidTargetAngle;
      stage.classList.add("is-lid-dragging");
      stage.classList.remove("is-arm-hover", "is-deck-hover", "is-lid-hover");
      renderer.domElement.setPointerCapture(event.pointerId);
      event.preventDefault();
      return;
    }

    canvasDragMode = "orbit";
    orbit.dragging = true;
    orbit.pointerId = event.pointerId;
    orbit.lastX = event.clientX;
    orbit.lastY = event.clientY;
    stage.classList.add("is-orbiting");
    renderer.domElement.setPointerCapture(event.pointerId);
  });

  renderer.domElement.addEventListener("pointermove", (event) => {
    if (!canvasDragMode) {
      updateCanvasHoverCursor(event);
      return;
    }
    if (event.pointerId !== activePointerId) return;

    if (canvasDragMode === "lid") {
      const dy = event.clientY - lidDragStartY;
      const nextAngle = lidDragStartAngle - dy * (LID_MAX_ANGLE / 210);
      setLidTargetAngle(nextAngle);
      return;
    }

    if (canvasDragMode === "arm") {
      raycaster.setFromCamera(getPointerNdc(event), camera);
      if (raycaster.ray.intersectPlane(armDragPlane, armPlaneHit)) {
        const nextX = THREE.MathUtils.clamp(armPlaneHit.x + armGrabOffsetX, ARM_PLAY_END_X, ARM_PARK_X);
        state.armX = nextX;
        if (state.hasVinyl && nextX <= ARM_ENGAGE_X) {
          const ratio = THREE.MathUtils.clamp(
            (ARM_PLAY_START_X - nextX) / (ARM_PLAY_START_X - ARM_PLAY_END_X),
            0,
            1
          );
          const dur =
            state.sourceMode === "apple"
              ? audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0
                ? audioEl.duration
                : 30
              : state.duration || getActiveTrack().durationHint || 240;
          state.playTrackProgress = ratio;
          state.currentTime = ratio * dur;
          if (progressFill) progressFill.style.width = `${(ratio * 100).toFixed(2)}%`;
          if (timeText) timeText.textContent = `${formatTrackTime(state.currentTime)} / ${formatTrackTime(dur)}`;
        }
      }
      return;
    }

    if (canvasDragMode === "orbit" && orbit.dragging) {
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
    }
  });

  renderer.domElement.addEventListener("pointerleave", () => {
    state.armHovered = false;
    state.lidHovered = false;
    stage.classList.remove("is-arm-hover", "is-deck-hover", "is-lid-hover");
  });

  function endDrag(event) {
    if (!canvasDragMode || event.pointerId !== activePointerId) return;
    const mode = canvasDragMode;
    canvasDragMode = null;
    activePointerId = null;
    orbit.dragging = false;
    orbit.pointerId = null;
    stage.classList.remove("is-orbiting", "is-arm-dragging", "is-lid-dragging");
    if (renderer.domElement.hasPointerCapture(event.pointerId)) {
      renderer.domElement.releasePointerCapture(event.pointerId);
    }

    if (mode === "lid") {
      state.draggingLid = false;
      const moved = Math.hypot(event.clientX - pointerDownPos.x, event.clientY - pointerDownPos.y);
      if (moved <= 6) {
        // Click on closed lid opens to 45°; click on open lid closes smoothly to 0°
        toggleLid();
      } else if (state.lidTargetAngle < LID_SNAP_CLOSED_ANGLE) {
        // Soft magnetic close near 0°
        setLidTargetAngle(0);
      }
      return;
    }

    if (mode === "arm") {
      state.draggingArm = false;
      const moved = Math.hypot(event.clientX - pointerDownPos.x, event.clientY - pointerDownPos.y);
      // Simple tap on the tonearm toggles playback if a vinyl is already on the platter
      if (moved <= 6) {
        if (state.hasVinyl) {
          togglePlay();
        } else {
          state.noticeKey = "needVinylNotice";
          updateLabels();
        }
        return;
      }

      if (state.armX <= ARM_ENGAGE_X) {
        if (!state.hasVinyl) {
          // Authentic Beogram 4000 optical detector: refuses to drop needle onto bare aluminum platter
          state.noticeKey = "needVinylNotice";
          updateLabels();
          return;
        }
        const rawRatio = THREE.MathUtils.clamp(
          (ARM_PLAY_START_X - state.armX) / (ARM_PLAY_START_X - ARM_PLAY_END_X),
          0,
          0.96
        );
        const startRatio = rawRatio < 0.05 ? 0 : rawRatio;
        if (state.playing) {
          seekToRatio(startRatio);
        } else {
          startPlayback(false, startRatio);
        }
      } else {
        // Dragged back to right park zone -> pause & park
        state.currentTime = 0;
        state.playTrackProgress = 0;
        if (audioEl) audioEl.currentTime = 0;
        pausePlayback();
      }
      return;
    }

    const moved = Math.hypot(event.clientX - pointerDownPos.x, event.clientY - pointerDownPos.y);
    if (moved > 6) return;
    if (pickInteractiveTarget(event) === "control-deck") {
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
    applyOrbitCamera(state.lidAngle);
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
    const elapsed = clock.elapsedTime;
    const ease = 1 - Math.exp(-6.5 * dt);

    // 1. Platter spin-up / spin-down inertia
    const targetSpeed = state.playing ? (reducedMotion.matches ? RPM_33_RAD_PER_SEC * 0.35 : RPM_33_RAD_PER_SEC) : 0;
    state.platterSpeed += (targetSpeed - state.platterSpeed) * (1 - Math.exp(-3.4 * dt));
    beogram.platterGroup.rotation.y -= state.platterSpeed * dt;

    // 2. Smooth vinyl drop-in visibility + drop-zone platter highlight ring
    const targetDrop = state.hasVinyl ? 1 : 0;
    state.vinylDrop += (targetDrop - state.vinylDrop) * (1 - Math.exp(-9 * dt));
    beogram.vinylGroup.visible = state.vinylDrop > 0.02;
    beogram.vinylGroup.position.y = (1 - state.vinylDrop) * 0.24;

    const targetDropRingOpacity = state.draggingVinyl
      ? state.vinylDropHover
        ? 0.88
        : 0.42 + Math.sin(elapsed * 5.2) * 0.14
      : 0;
    beogram.dropRingMat.opacity += (targetDropRingOpacity - beogram.dropRingMat.opacity) * (1 - Math.exp(-10 * dt));

    // 3. Linear tangential arm carriage glide (manual fingertip drag OR synchronized with real audio progress)
    if (state.draggingArm) {
      beogram.carriageGroup.position.x += (state.armX - beogram.carriageGroup.position.x) * (1 - Math.exp(-26 * dt));
    } else {
      if (state.playing && state.duration <= 0) {
        state.playTrackProgress = (state.playTrackProgress + dt * 0.006) % 1;
      } else if (!state.playing && state.currentTime === 0) {
        state.playTrackProgress += (0 - state.playTrackProgress) * ease;
      }
      const armEngaged = state.hasVinyl && (state.playing || state.currentTime > 0);
      const targetArmX = armEngaged
        ? THREE.MathUtils.lerp(ARM_PLAY_START_X, ARM_PLAY_END_X, state.playTrackProgress)
        : ARM_PARK_X;
      state.armX += (targetArmX - state.armX) * (1 - Math.exp(-4.2 * dt));
      beogram.carriageGroup.position.x = state.armX;
    }

    // Lift tonearm gently while dragging manually; lower stylus gently onto groove when playing
    const armOverRecord = !state.draggingArm && state.hasVinyl && state.playing && state.armX <= ARM_ENGAGE_X;
    const targetPitch = state.draggingArm
      ? THREE.MathUtils.degToRad(-4.2)
      : armOverRecord
        ? THREE.MathUtils.degToRad(2.6)
        : 0;
    state.armPitch += (targetPitch - state.armPitch) * (1 - Math.exp(-10 * dt));
    beogram.armsPivot.rotation.x = state.armPitch;

    // 4. Illuminated optical sensor LED & gauge glow (pulses gently to invite dragging tonearm when vinyl is ready!)
    const waitingForNeedle = state.hasVinyl && !state.playing && !state.draggingArm;
    const targetSensorIntensity = state.playing
      ? 2.4
      : state.draggingArm || state.armHovered
        ? 2.8
        : waitingForNeedle
          ? 1.35 + Math.sin(elapsed * 4.4) * 0.6
          : 0.75;
    beogram.sensorLedMat.emissiveIntensity += (targetSensorIntensity - beogram.sensorLedMat.emissiveIntensity) * ease;
    const targetGlow = state.playing
      ? 0.45
      : state.draggingArm || state.armHovered
        ? 0.55
        : waitingForNeedle
          ? 0.28
          : 0.12;
    beogram.sensorGlow.intensity += (targetGlow - beogram.sensorGlow.intensity) * ease;
    beogram.gaugeLedMat.emissiveIntensity += ((state.playing ? 2.0 : 0.35) - beogram.gaugeLedMat.emissiveIntensity) * ease;
    beogram.gaugeFaceMat.emissiveIntensity += ((state.playing ? 0.62 : 0.22) - beogram.gaugeFaceMat.emissiveIntensity) * ease;

    // 5. Smoked translucent acrylic dust cover friction hinge (0°–75° continuous) + bevel hover feedback
    const lidEase = state.draggingLid ? 1 - Math.exp(-22 * dt) : 1 - Math.exp(-5.8 * dt);
    state.lidAngle += (state.lidTargetAngle - state.lidAngle) * lidEase;
    beogram.lidPivot.rotation.x = -state.lidAngle;

    const targetEdgeOpacity = state.draggingLid ? 1.0 : state.lidHovered ? 0.96 : 0.86;
    beogram.acrylicEdgeMat.opacity += (targetEdgeOpacity - beogram.acrylicEdgeMat.opacity) * ease;

    // 6. Smooth damped spherical camera orbit (dynamically frames wider lid opening angles cleanly)
    orbit.theta += (orbit.targetTheta - orbit.theta) * (1 - Math.exp(-8.5 * dt));
    orbit.phi += (orbit.targetPhi - orbit.phi) * (1 - Math.exp(-8.5 * dt));
    applyOrbitCamera(state.lidAngle);

    renderer.render(scene, camera);
  }

  animate();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initTurntable);
} else {
  initTurntable();
}
