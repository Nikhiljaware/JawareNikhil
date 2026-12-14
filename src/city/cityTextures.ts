import * as THREE from 'three';

export interface CityTexturePack {
  roadAlbedo: THREE.CanvasTexture;
  roadNormal: THREE.CanvasTexture;
  roadRoughness: THREE.CanvasTexture;
  sidewalkAlbedo: THREE.CanvasTexture;
  sidewalkNormal: THREE.CanvasTexture;
  concreteNormal: THREE.CanvasTexture;
  urbanTurfAlbedo: THREE.CanvasTexture;
  sandAlbedo: THREE.CanvasTexture;
  sandNormal: THREE.CanvasTexture;
  surfFoamTex: THREE.CanvasTexture;
  crosswalkTex: THREE.CanvasTexture;
  skyscraperAlbedo: THREE.CanvasTexture;
  skyscraperEmissive: THREE.CanvasTexture;
  skyscraperRoughness: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  boardwalkAlbedo: THREE.CanvasTexture;
  boardwalkNormal: THREE.CanvasTexture;
  awningStripeTex: THREE.CanvasTexture;
  waterfallTex: THREE.CanvasTexture;
  cricketOutfieldTex: THREE.CanvasTexture;
  scoreboardTex: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  createSignTexture: (kicker: string, title: string, accent: string) => THREE.CanvasTexture;
  dispose: () => void;
}

/** Generates a tileable tangent-space normal map from a 2D scalar height evaluator */
function buildHeightToNormalTexture(
  size: number,
  heightAt: (u: number, v: number) => number,
  strength: number,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      heights[y * size + x] = heightAt(x / size, v);
    }
  }

  for (let y = 0; y < size; y += 1) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x += 1) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const dX = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dY = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const nx = -dX;
      const ny = -dY;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(((nx * invLen) * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round(((ny * invLen) * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round(((nz * invLen) * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createCityTextures(maxAnisotropy: number): CityTexturePack {
  const extraTextures: THREE.CanvasTexture[] = [];

  // 1. Wide 4-Lane Asphalt Boulevard Albedo + Asphalt Grain Normal + Wet-Puddle Roughness
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 512;
  const rCtx = roadCanvas.getContext('2d')!;
  rCtx.fillStyle = '#1D2028';
  rCtx.fillRect(0, 0, 512, 512);

  // Realistic shoulder curb shadow & 4-lane tire-wear tracks
  rCtx.fillStyle = 'rgba(8, 10, 14, 0.42)';
  [54, 156, 306, 408].forEach((tx) => {
    rCtx.fillRect(tx, 0, 52, 512);
  });

  // Subtle weathered tar seam lines along lanes
  rCtx.strokeStyle = 'rgba(8, 10, 14, 0.55)';
  rCtx.lineWidth = 1.5;
  rCtx.beginPath();
  rCtx.moveTo(96, 0);
  rCtx.lineTo(98, 512);
  rCtx.moveTo(412, 0);
  rCtx.lineTo(409, 512);
  rCtx.stroke();

  // High-frequency mineral asphalt aggregate grit
  for (let i = 0; i < 8200; i += 1) {
    const x = (i * 97 + (i % 19) * 13) % 512;
    const y = (i * 173 + (i % 23) * 7) % 512;
    rCtx.fillStyle =
      i % 4 === 0
        ? 'rgba(226, 232, 240, 0.045)'
        : i % 2 === 0
        ? 'rgba(255, 255, 255, 0.025)'
        : 'rgba(0, 0, 0, 0.14)';
    rCtx.fillRect(x, y, 2, 2);
  }

  // Outer white curb edge stripes with subtle asphalt weathering
  rCtx.fillStyle = '#E2E8F0';
  rCtx.fillRect(14, 0, 5, 512);
  rCtx.fillRect(493, 0, 5, 512);

  // Double amber center median divider
  rCtx.fillStyle = '#F59E0B';
  rCtx.fillRect(248, 0, 5, 512);
  rCtx.fillRect(259, 0, 5, 512);

  // Dashed lane dividers for 4 lanes (two lanes each direction)
  rCtx.fillStyle = 'rgba(241, 245, 249, 0.84)';
  for (let y = 14; y < 512; y += 56) {
    rCtx.fillRect(132, y, 4, 30);
    rCtx.fillRect(376, y, 4, 30);
  }

  const roadAlbedo = new THREE.CanvasTexture(roadCanvas);
  roadAlbedo.colorSpace = THREE.SRGBColorSpace;
  roadAlbedo.wrapS = THREE.RepeatWrapping;
  roadAlbedo.wrapT = THREE.RepeatWrapping;
  roadAlbedo.repeat.set(1, 12);
  roadAlbedo.anisotropy = maxAnisotropy;

  const roadNormal = buildHeightToNormalTexture(
    256,
    (u, v) => {
      const h1 = Math.sin(u * 94.2 + v * 62.8) * Math.cos(u * 138.2 - v * 106.8) * 0.5;
      const h2 = Math.sin(u * 251.3 + v * 213.6) * 0.35;
      const rut = Math.cos(u * Math.PI * 8) * 0.18;
      return h1 + h2 + rut;
    },
    2.2,
    1,
    12,
    maxAnisotropy
  );

  // Linear Roughness Map (wet asphalt specular sheen)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rgCtx = roughCanvas.getContext('2d')!;
  rgCtx.fillStyle = '#BCBCBC';
  rgCtx.fillRect(0, 0, 256, 256);

  for (let p = 0; p < 18; p += 1) {
    const px = (p * 67 + 18) % 224;
    const py = (p * 113 + 12) % 224;
    const grad = rgCtx.createRadialGradient(px, py, 6, px, py, 42);
    grad.addColorStop(0, '#303030');
    grad.addColorStop(1, 'rgba(188,188,188,0)');
    rgCtx.fillStyle = grad;
    rgCtx.beginPath();
    rgCtx.arc(px, py, 42, 0, Math.PI * 2);
    rgCtx.fill();
  }

  const roadRoughness = new THREE.CanvasTexture(roughCanvas);
  roadRoughness.colorSpace = THREE.NoColorSpace;
  roadRoughness.wrapS = THREE.RepeatWrapping;
  roadRoughness.wrapT = THREE.RepeatWrapping;
  roadRoughness.repeat.set(1, 12);
  roadRoughness.anisotropy = maxAnisotropy;

  // 2. Brushed Concrete Sidewalk Pavers + Paver Bevel Normal
  const sideCanvas = document.createElement('canvas');
  sideCanvas.width = 256;
  sideCanvas.height = 256;
  const scCtx = sideCanvas.getContext('2d')!;
  scCtx.fillStyle = '#737B88';
  scCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const shade = ((row * 7 + col * 11) % 5) - 2;
      const base = 114 + shade * 4;
      scCtx.fillStyle = `rgb(${base}, ${base + 5}, ${base + 12})`;
      scCtx.fillRect(col * 64 + 1, row * 64 + 1, 62, 62);
    }
  }
  for (let i = 0; i < 3200; i += 1) {
    scCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
    scCtx.fillRect((i * 53) % 256, (i * 97) % 256, 2, 2);
  }
  scCtx.strokeStyle = 'rgba(24, 32, 46, 0.45)';
  scCtx.lineWidth = 2;
  for (let k = 0; k <= 256; k += 64) {
    scCtx.beginPath();
    scCtx.moveTo(k, 0);
    scCtx.lineTo(k, 256);
    scCtx.stroke();
    scCtx.beginPath();
    scCtx.moveTo(0, k);
    scCtx.lineTo(256, k);
    scCtx.stroke();
  }
  const sidewalkAlbedo = new THREE.CanvasTexture(sideCanvas);
  sidewalkAlbedo.colorSpace = THREE.SRGBColorSpace;
  sidewalkAlbedo.wrapS = THREE.RepeatWrapping;
  sidewalkAlbedo.wrapT = THREE.RepeatWrapping;
  sidewalkAlbedo.repeat.set(14, 14);
  sidewalkAlbedo.anisotropy = maxAnisotropy;

  const sidewalkNormal = buildHeightToNormalTexture(
    256,
    (u, v) => {
      const gx = (u * 4) % 1;
      const gy = (v * 4) % 1;
      const groove = gx < 0.04 || gx > 0.96 || gy < 0.04 || gy > 0.96 ? -0.8 : 0.0;
      const grain = Math.sin(u * 188.5 + v * 125.7) * Math.cos(u * 94.2 - v * 219.9) * 0.18;
      return groove + grain;
    },
    2.4,
    14,
    14,
    maxAnisotropy
  );

  // Architectural Concrete / Basalt Micro-Grain Normal Map
  const concreteNormal = buildHeightToNormalTexture(
    256,
    (u, v) => {
      const fine = Math.sin(u * 157.0 + v * 113.0) * Math.cos(u * 211.0 - v * 179.0) * 0.45;
      const broad = Math.sin(u * 37.7) * Math.cos(v * 37.7) * 0.35;
      return fine + broad;
    },
    2.0,
    6,
    6,
    maxAnisotropy
  );

  // 2B. Natural Coastal Urban Turf / Soil / Gravel Ground Map
  const turfCanvas = document.createElement('canvas');
  turfCanvas.width = 512;
  turfCanvas.height = 512;
  const tfCtx = turfCanvas.getContext('2d')!;
  tfCtx.fillStyle = '#25322C';
  tfCtx.fillRect(0, 0, 512, 512);
  for (let p = 0; p < 90; p += 1) {
    const px = (p * 131 + 29) % 512;
    const py = (p * 197 + 43) % 512;
    const rad = 24 + (p % 4) * 14;
    const g = tfCtx.createRadialGradient(px, py, 4, px, py, rad);
    g.addColorStop(0, p % 3 === 0 ? 'rgba(34, 68, 48, 0.42)' : 'rgba(28, 34, 42, 0.36)');
    g.addColorStop(1, 'rgba(37, 50, 44, 0)');
    tfCtx.fillStyle = g;
    tfCtx.beginPath();
    tfCtx.arc(px, py, rad, 0, Math.PI * 2);
    tfCtx.fill();
  }
  for (let i = 0; i < 9500; i += 1) {
    const x = (i * 89 + (i % 13) * 17) % 512;
    const y = (i * 149 + (i % 29) * 11) % 512;
    tfCtx.fillStyle =
      i % 5 === 0
        ? 'rgba(74, 124, 89, 0.18)'
        : i % 3 === 0
        ? 'rgba(148, 163, 184, 0.08)'
        : 'rgba(10, 14, 18, 0.16)';
    tfCtx.fillRect(x, y, 2, 2);
  }
  const urbanTurfAlbedo = new THREE.CanvasTexture(turfCanvas);
  urbanTurfAlbedo.colorSpace = THREE.SRGBColorSpace;
  urbanTurfAlbedo.wrapS = THREE.RepeatWrapping;
  urbanTurfAlbedo.wrapT = THREE.RepeatWrapping;
  urbanTurfAlbedo.repeat.set(22, 26);
  urbanTurfAlbedo.anisotropy = maxAnisotropy;

  // 2C. Golden Coastal Beach Sand Albedo + Dune Ripple Normal
  const sandCanvas = document.createElement('canvas');
  sandCanvas.width = 512;
  sandCanvas.height = 512;
  const sdCtx = sandCanvas.getContext('2d')!;
  sdCtx.fillStyle = '#E0C59A';
  sdCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 6) {
    const ripple = Math.sin((y / 512) * Math.PI * 16) * 0.5 + 0.5;
    sdCtx.fillStyle = `rgba(178, 138, 86, ${0.06 + ripple * 0.07})`;
    sdCtx.fillRect(0, y, 512, 3);
  }
  for (let i = 0; i < 8500; i += 1) {
    const x = (i * 73 + (i % 17) * 19) % 512;
    const y = (i * 157 + (i % 11) * 23) % 512;
    sdCtx.fillStyle = i % 3 === 0 ? 'rgba(255, 248, 228, 0.18)' : 'rgba(146, 112, 68, 0.14)';
    sdCtx.fillRect(x, y, 2, 2);
  }
  const sandAlbedo = new THREE.CanvasTexture(sandCanvas);
  sandAlbedo.colorSpace = THREE.SRGBColorSpace;
  sandAlbedo.wrapS = THREE.RepeatWrapping;
  sandAlbedo.wrapT = THREE.RepeatWrapping;
  sandAlbedo.repeat.set(4, 38);
  sandAlbedo.anisotropy = maxAnisotropy;

  const sandNormal = buildHeightToNormalTexture(
    256,
    (u, v) => {
      const ripple = Math.sin(v * Math.PI * 16 + Math.sin(u * Math.PI * 4) * 0.8) * 0.45;
      const grain = Math.sin(u * 220 + v * 170) * Math.cos(u * 140 - v * 250) * 0.28;
      return ripple + grain;
    },
    2.4,
    4,
    38,
    maxAnisotropy
  );

  // 2D. Feathered Breaking Ocean Surf Foam Texture
  const fmCanvas = document.createElement('canvas');
  fmCanvas.width = 256;
  fmCanvas.height = 512;
  const fmCtx = fmCanvas.getContext('2d')!;
  fmCtx.clearRect(0, 0, 256, 512);
  const fmGrad = fmCtx.createLinearGradient(0, 0, 256, 0);
  fmGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
  fmGrad.addColorStop(0.28, 'rgba(240, 249, 255, 0.88)');
  fmGrad.addColorStop(0.45, 'rgba(224, 242, 254, 0.64)');
  fmGrad.addColorStop(0.75, 'rgba(186, 230, 253, 0.28)');
  fmGrad.addColorStop(1.0, 'rgba(125, 211, 252, 0.0)');
  fmCtx.fillStyle = fmGrad;
  fmCtx.fillRect(0, 0, 256, 512);
  for (let b = 0; b < 180; b += 1) {
    const bx = 32 + ((b * 41) % 180);
    const by = (b * 83) % 512;
    const br = 4 + (b % 9);
    fmCtx.fillStyle = b % 2 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(186,230,253,0.22)';
    fmCtx.beginPath();
    fmCtx.arc(bx, by, br, 0, Math.PI * 2);
    fmCtx.fill();
  }
  const surfFoamTex = new THREE.CanvasTexture(fmCanvas);
  surfFoamTex.colorSpace = THREE.SRGBColorSpace;
  surfFoamTex.wrapS = THREE.ClampToEdgeWrapping;
  surfFoamTex.wrapT = THREE.RepeatWrapping;
  surfFoamTex.repeat.set(1, 22);
  surfFoamTex.anisotropy = maxAnisotropy;

  // 3. Pedestrian Zebra Crosswalk Texture
  const cwCanvas = document.createElement('canvas');
  cwCanvas.width = 320;
  cwCanvas.height = 128;
  const cwCtx = cwCanvas.getContext('2d')!;
  cwCtx.clearRect(0, 0, 320, 128);
  cwCtx.fillStyle = 'rgba(248, 250, 252, 0.88)';
  for (let x = 14; x < 306; x += 32) {
    cwCtx.fillRect(x, 12, 18, 104);
  }
  const crosswalkTex = new THREE.CanvasTexture(cwCanvas);
  crosswalkTex.colorSpace = THREE.SRGBColorSpace;
  crosswalkTex.anisotropy = maxAnisotropy;

  // 4. Glass Curtain-Wall Skyscraper Albedo + Emissive Windows + Roughness Mask (Reflective Glass vs Matte Spandrels)
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 512;
  skyCanvas.height = 1024;
  const sCtx = skyCanvas.getContext('2d')!;
  sCtx.fillStyle = '#232B3A';
  sCtx.fillRect(0, 0, 512, 1024);

  const emCanvas = document.createElement('canvas');
  emCanvas.width = 512;
  emCanvas.height = 1024;
  const eCtx = emCanvas.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 512, 1024);

  const srCanvas = document.createElement('canvas');
  srCanvas.width = 512;
  srCanvas.height = 1024;
  const srCtx = srCanvas.getContext('2d')!;
  srCtx.fillStyle = '#B8B8B8'; // Matte concrete/stone spandrel & mullions (~0.72 roughness)
  srCtx.fillRect(0, 0, 512, 1024);

  const windowTones = ['#0D1829', '#16243A', '#1E324F', '#1A2B42'];
  const litColors = ['#FDE68A', '#FDBA74', '#7DD3FC', '#F9A8D4'];

  for (let floor = 0; floor < 32; floor += 1) {
    const fy = 10 + floor * 32;
    sCtx.fillStyle = '#2F384D';
    sCtx.fillRect(0, fy - 4, 512, 6);

    for (let bay = 0; bay < 12; bay += 1) {
      const bx = 10 + bay * 42;
      const hash = (floor * 31 + bay * 17) % 19;
      sCtx.fillStyle = windowTones[hash % windowTones.length];
      sCtx.fillRect(bx, fy + 2, 34, 24);

      // Mirror-smooth glass roughness on window panes
      srCtx.fillStyle = '#181818';
      srCtx.fillRect(bx, fy + 2, 34, 24);

      // Subtle vertical curtain mullion & diagonal glass sky highlight
      sCtx.fillStyle = 'rgba(186, 230, 253, 0.11)';
      sCtx.fillRect(bx + 2, fy + 4, 11, 20);
      sCtx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      sCtx.fillRect(bx + 16, fy + 2, 2, 24);

      if (hash < 6) {
        const lit = litColors[hash % litColors.length];
        sCtx.fillStyle = lit;
        sCtx.fillRect(bx + 2, fy + 4, 30, 20);
        // Subtle blind shadow across upper third of lit office windows
        sCtx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        sCtx.fillRect(bx + 2, fy + 4, 30, 7);

        eCtx.fillStyle = lit;
        eCtx.fillRect(bx + 2, fy + 4, 30, 20);
        eCtx.fillStyle = 'rgba(0, 0, 0, 0.32)';
        eCtx.fillRect(bx + 2, fy + 4, 30, 7);
      }
    }
  }

  const skyscraperAlbedo = new THREE.CanvasTexture(skyCanvas);
  skyscraperAlbedo.colorSpace = THREE.SRGBColorSpace;
  skyscraperAlbedo.wrapS = THREE.RepeatWrapping;
  skyscraperAlbedo.wrapT = THREE.RepeatWrapping;
  skyscraperAlbedo.anisotropy = maxAnisotropy;

  const skyscraperEmissive = new THREE.CanvasTexture(emCanvas);
  skyscraperEmissive.colorSpace = THREE.SRGBColorSpace;
  skyscraperEmissive.wrapS = THREE.RepeatWrapping;
  skyscraperEmissive.wrapT = THREE.RepeatWrapping;
  skyscraperEmissive.anisotropy = maxAnisotropy;

  const skyscraperRoughness = new THREE.CanvasTexture(srCanvas);
  skyscraperRoughness.colorSpace = THREE.NoColorSpace;
  skyscraperRoughness.wrapS = THREE.RepeatWrapping;
  skyscraperRoughness.wrapT = THREE.RepeatWrapping;
  skyscraperRoughness.anisotropy = maxAnisotropy;

  // 5. Procedural Rippling Water Normal Map (Sea + River)
  const normCanvas = document.createElement('canvas');
  normCanvas.width = 256;
  normCanvas.height = 256;
  const nCtx = normCanvas.getContext('2d')!;
  const imgData = nCtx.createImageData(256, 256);
  for (let y = 0; y < 256; y += 1) {
    for (let x = 0; x < 256; x += 1) {
      const u = (x / 256) * Math.PI * 2;
      const v = (y / 256) * Math.PI * 2;
      const dx =
        Math.cos(u * 4 + v * 2) * 0.4 +
        Math.cos(u * 9 - v * 5) * 0.25 +
        Math.sin(u * 13 + v * 7) * 0.15;
      const dy =
        Math.sin(v * 5 + u * 3) * 0.4 +
        Math.cos(v * 8 + u * 6) * 0.25 +
        Math.cos(u * 11 - v * 9) * 0.15;
      const idx = (y * 256 + x) * 4;
      imgData.data[idx] = Math.round((dx * 0.5 + 0.5) * 255);
      imgData.data[idx + 1] = Math.round((dy * 0.5 + 0.5) * 255);
      imgData.data[idx + 2] = 240;
      imgData.data[idx + 3] = 255;
    }
  }
  nCtx.putImageData(imgData, 0, 0);
  const waterNormal = new THREE.CanvasTexture(normCanvas);
  waterNormal.colorSpace = THREE.NoColorSpace;
  waterNormal.wrapS = THREE.RepeatWrapping;
  waterNormal.wrapT = THREE.RepeatWrapping;
  waterNormal.repeat.set(22, 34);
  waterNormal.anisotropy = maxAnisotropy;

  // 6. Coastal Timber Boardwalk & Pier Planks + Timber Seam Normal
  const bwCanvas = document.createElement('canvas');
  bwCanvas.width = 256;
  bwCanvas.height = 256;
  const bwCtx = bwCanvas.getContext('2d')!;
  bwCtx.fillStyle = '#9C7A54';
  bwCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    bwCtx.fillStyle = y % 32 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
    bwCtx.fillRect(0, y, 256, 14);
    bwCtx.fillStyle = 'rgba(65, 42, 22, 0.16)';
    bwCtx.fillRect(0, y + 4, 256, 2);
    bwCtx.fillStyle = '#5C442B';
    bwCtx.fillRect(0, y + 14, 256, 2);
  }
  const boardwalkAlbedo = new THREE.CanvasTexture(bwCanvas);
  boardwalkAlbedo.colorSpace = THREE.SRGBColorSpace;
  boardwalkAlbedo.wrapS = THREE.RepeatWrapping;
  boardwalkAlbedo.wrapT = THREE.RepeatWrapping;
  boardwalkAlbedo.repeat.set(2, 54);
  boardwalkAlbedo.anisotropy = maxAnisotropy;

  const boardwalkNormal = buildHeightToNormalTexture(
    256,
    (u, v) => {
      const plankPos = (v * 16) % 1;
      const seam = plankPos > 0.87 ? -0.9 : 0.0;
      const grain = Math.sin(u * 40 + Math.sin(v * 60) * 0.4) * 0.18;
      return seam + grain;
    },
    2.2,
    2,
    54,
    maxAnisotropy
  );

  // 7. Street Market Striped Awning Texture
  const awCanvas = document.createElement('canvas');
  awCanvas.width = 128;
  awCanvas.height = 128;
  const awCtx = awCanvas.getContext('2d')!;
  for (let s = 0; s < 8; s += 1) {
    awCtx.fillStyle = s % 2 === 0 ? '#FFFFFF' : '#CBD5E1';
    awCtx.fillRect(s * 16, 0, 16, 128);
  }
  const awningStripeTex = new THREE.CanvasTexture(awCanvas);
  awningStripeTex.colorSpace = THREE.SRGBColorSpace;
  awningStripeTex.anisotropy = maxAnisotropy;

  // 8. Sahyadri Mountain Waterfall Turbulent Foam & Feathered Mist Texture
  const wfCanvas = document.createElement('canvas');
  wfCanvas.width = 256;
  wfCanvas.height = 512;
  const wfCtx = wfCanvas.getContext('2d')!;
  wfCtx.clearRect(0, 0, 256, 512);

  const wfGrad = wfCtx.createLinearGradient(0, 0, 256, 0);
  wfGrad.addColorStop(0.0, 'rgba(186, 230, 253, 0.0)');
  wfGrad.addColorStop(0.12, 'rgba(125, 211, 252, 0.42)');
  wfGrad.addColorStop(0.32, 'rgba(224, 242, 254, 0.88)');
  wfGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.96)');
  wfGrad.addColorStop(0.68, 'rgba(224, 242, 254, 0.88)');
  wfGrad.addColorStop(0.88, 'rgba(125, 211, 252, 0.42)');
  wfGrad.addColorStop(1.0, 'rgba(186, 230, 253, 0.0)');
  wfCtx.fillStyle = wfGrad;
  wfCtx.fillRect(0, 0, 256, 512);

  for (let s = 0; s < 180; s += 1) {
    const sx = 18 + ((s * 43 + (s % 7) * 11) % 216);
    const sy = (s * 79) % 480;
    const w = 2 + (s % 5);
    const len = 34 + (s % 6) * 20;
    wfCtx.fillStyle =
      s % 3 === 0
        ? 'rgba(255, 255, 255, 0.86)'
        : s % 3 === 1
        ? 'rgba(186, 230, 253, 0.56)'
        : 'rgba(14, 165, 233, 0.28)';
    wfCtx.fillRect(sx, sy, w, len);
    if (sy + len > 512) {
      wfCtx.fillRect(sx, sy - 512, w, len);
    }
  }
  for (let b = 0; b < 90; b += 1) {
    const bx = 24 + ((b * 61) % 208);
    const by = (b * 107) % 512;
    const br = 2 + (b % 4);
    wfCtx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    wfCtx.beginPath();
    wfCtx.arc(bx, by, br, 0, Math.PI * 2);
    wfCtx.fill();
  }
  const waterfallTex = new THREE.CanvasTexture(wfCanvas);
  waterfallTex.colorSpace = THREE.SRGBColorSpace;
  waterfallTex.wrapS = THREE.RepeatWrapping;
  waterfallTex.wrapT = THREE.RepeatWrapping;
  waterfallTex.repeat.set(1, 2);
  waterfallTex.anisotropy = maxAnisotropy;

  // 8B. Lush Striped Cricket Ground Outfield + 30-Yard Inner Circle + Oval Boundary
  const crCanvas = document.createElement('canvas');
  crCanvas.width = 1024;
  crCanvas.height = 1024;
  const crCtx = crCanvas.getContext('2d')!;
  crCtx.fillStyle = '#15803d';
  crCtx.fillRect(0, 0, 1024, 1024);

  for (let s = 0; s < 24; s += 1) {
    crCtx.fillStyle = s % 2 === 0 ? 'rgba(22, 101, 52, 0.55)' : 'rgba(34, 197, 94, 0.14)';
    crCtx.fillRect(0, (s * 1024) / 24, 1024, 1024 / 24);
  }
  crCtx.strokeStyle = 'rgba(22, 101, 52, 0.25)';
  crCtx.lineWidth = 28;
  for (let r = 120; r <= 460; r += 85) {
    crCtx.beginPath();
    crCtx.arc(512, 512, r, 0, Math.PI * 2);
    crCtx.stroke();
  }
  crCtx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
  crCtx.lineWidth = 8;
  crCtx.beginPath();
  crCtx.arc(512, 512, 470, 0, Math.PI * 2);
  crCtx.stroke();

  crCtx.strokeStyle = 'rgba(248, 250, 252, 0.78)';
  crCtx.setLineDash([18, 12]);
  crCtx.lineWidth = 5;
  crCtx.beginPath();
  crCtx.arc(512, 512, 245, 0, Math.PI * 2);
  crCtx.stroke();
  crCtx.setLineDash([]);

  crCtx.fillStyle = '#C9A87C';
  crCtx.fillRect(486, 392, 52, 240);
  crCtx.fillStyle = '#D8BA92';
  crCtx.fillRect(490, 398, 44, 228);

  crCtx.strokeStyle = '#FFFFFF';
  crCtx.lineWidth = 3;
  crCtx.beginPath();
  crCtx.moveTo(476, 424);
  crCtx.lineTo(548, 424);
  crCtx.moveTo(482, 408);
  crCtx.lineTo(542, 408);
  crCtx.moveTo(476, 600);
  crCtx.lineTo(548, 600);
  crCtx.moveTo(482, 616);
  crCtx.lineTo(542, 616);
  crCtx.stroke();

  const cricketOutfieldTex = new THREE.CanvasTexture(crCanvas);
  cricketOutfieldTex.colorSpace = THREE.SRGBColorSpace;
  cricketOutfieldTex.anisotropy = maxAnisotropy;

  // 8C. Cricket Stadium Digital Scoreboard Texture
  const sbCanvas = document.createElement('canvas');
  sbCanvas.width = 512;
  sbCanvas.height = 192;
  const sbCtx = sbCanvas.getContext('2d')!;
  sbCtx.fillStyle = '#090D16';
  sbCtx.fillRect(0, 0, 512, 192);
  sbCtx.strokeStyle = '#10B981';
  sbCtx.lineWidth = 6;
  sbCtx.strokeRect(6, 6, 500, 180);
  sbCtx.fillStyle = '#34D399';
  sbCtx.font = 'bold 22px monospace';
  sbCtx.fillText('SOUTH BEACH CRICKET OVAL · T20', 26, 48);
  sbCtx.fillStyle = '#F8FAFC';
  sbCtx.font = 'bold 46px sans-serif';
  sbCtx.fillText('VICE XI  196 / 3', 26, 110);
  sbCtx.fillStyle = '#FBBF24';
  sbCtx.font = 'bold 22px monospace';
  sbCtx.fillText('OVERS 18.4   ·   CRR 10.50   ·   TARGET 210', 26, 156);

  const scoreboardTex = new THREE.CanvasTexture(sbCanvas);
  scoreboardTex.colorSpace = THREE.SRGBColorSpace;
  scoreboardTex.anisotropy = maxAnisotropy;

  // 9. Soft Radial Contact Shadow
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const shCtx = shCanvas.getContext('2d')!;
  const grad = shCtx.createRadialGradient(64, 64, 12, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  const createSignTexture = (kicker: string, title: string, accent: string) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 192;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0B0D14';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 176);

    ctx.fillStyle = accent;
    ctx.font = 'bold 24px monospace';
    ctx.fillText(kicker.toUpperCase(), 28, 60);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(title, 28, 130);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    extraTextures.push(tex);
    return tex;
  };

  return {
    roadAlbedo,
    roadNormal,
    roadRoughness,
    sidewalkAlbedo,
    sidewalkNormal,
    concreteNormal,
    urbanTurfAlbedo,
    sandAlbedo,
    sandNormal,
    surfFoamTex,
    crosswalkTex,
    skyscraperAlbedo,
    skyscraperEmissive,
    skyscraperRoughness,
    waterNormal,
    boardwalkAlbedo,
    boardwalkNormal,
    awningStripeTex,
    waterfallTex,
    cricketOutfieldTex,
    scoreboardTex,
    contactShadow,
    createSignTexture,
    dispose: () => {
      roadAlbedo.dispose();
      roadNormal.dispose();
      roadRoughness.dispose();
      sidewalkAlbedo.dispose();
      sidewalkNormal.dispose();
      concreteNormal.dispose();
      urbanTurfAlbedo.dispose();
      sandAlbedo.dispose();
      sandNormal.dispose();
      surfFoamTex.dispose();
      crosswalkTex.dispose();
      skyscraperAlbedo.dispose();
      skyscraperEmissive.dispose();
      skyscraperRoughness.dispose();
      waterNormal.dispose();
      boardwalkAlbedo.dispose();
      boardwalkNormal.dispose();
      awningStripeTex.dispose();
      waterfallTex.dispose();
      cricketOutfieldTex.dispose();
      scoreboardTex.dispose();
      contactShadow.dispose();
      extraTextures.forEach((t) => t.dispose());
    },
  };
}
