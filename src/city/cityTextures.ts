import * as THREE from 'three';

export interface CityTexturePack {
  roadAlbedo: THREE.CanvasTexture;
  roadRoughness: THREE.CanvasTexture;
  sidewalkAlbedo: THREE.CanvasTexture;
  crosswalkTex: THREE.CanvasTexture;
  skyscraperAlbedo: THREE.CanvasTexture;
  skyscraperEmissive: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  boardwalkAlbedo: THREE.CanvasTexture;
  awningStripeTex: THREE.CanvasTexture;
  waterfallTex: THREE.CanvasTexture;
  cricketOutfieldTex: THREE.CanvasTexture;
  scoreboardTex: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  createSignTexture: (kicker: string, title: string, accent: string) => THREE.CanvasTexture;
  dispose: () => void;
}

export function createCityTextures(maxAnisotropy: number): CityTexturePack {
  const extraTextures: THREE.CanvasTexture[] = [];

  // 1. Wide 4-Lane Asphalt Boulevard Albedo + Wet-Puddle Roughness Map
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 512;
  const rCtx = roadCanvas.getContext('2d')!;
  rCtx.fillStyle = '#1B1D25';
  rCtx.fillRect(0, 0, 512, 512);

  // Subtle 4-lane tire wear tracks
  rCtx.fillStyle = 'rgba(10, 11, 15, 0.36)';
  [54, 156, 306, 408].forEach((tx) => {
    rCtx.fillRect(tx, 0, 52, 512);
  });

  // Fine mineral asphalt grain
  for (let i = 0; i < 4600; i += 1) {
    const x = (i * 97 + (i % 19) * 13) % 512;
    const y = (i * 173 + (i % 23) * 7) % 512;
    rCtx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.12)';
    rCtx.fillRect(x, y, 2, 2);
  }

  // Outer white curb edge stripes
  rCtx.fillStyle = '#E2E8F0';
  rCtx.fillRect(14, 0, 4, 512);
  rCtx.fillRect(494, 0, 4, 512);

  // Double yellow center median divider
  rCtx.fillStyle = '#F59E0B';
  rCtx.fillRect(249, 0, 5, 512);
  rCtx.fillRect(258, 0, 5, 512);

  // Dashed lane dividers for 4 lanes (two lanes each direction)
  rCtx.fillStyle = 'rgba(241, 245, 249, 0.78)';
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

  // Linear Roughness Map (wet specular sheen)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rgCtx = roughCanvas.getContext('2d')!;
  rgCtx.fillStyle = '#C6C6C6';
  rgCtx.fillRect(0, 0, 256, 256);

  for (let p = 0; p < 16; p += 1) {
    const px = (p * 67) % 220;
    const py = (p * 113) % 220;
    const grad = rgCtx.createRadialGradient(px, py, 6, px, py, 44);
    grad.addColorStop(0, '#363636');
    grad.addColorStop(1, 'rgba(198,198,198,0)');
    rgCtx.fillStyle = grad;
    rgCtx.beginPath();
    rgCtx.arc(px, py, 44, 0, Math.PI * 2);
    rgCtx.fill();
  }

  const roadRoughness = new THREE.CanvasTexture(roughCanvas);
  roadRoughness.colorSpace = THREE.NoColorSpace;
  roadRoughness.wrapS = THREE.RepeatWrapping;
  roadRoughness.wrapT = THREE.RepeatWrapping;
  roadRoughness.repeat.set(1, 12);
  roadRoughness.anisotropy = maxAnisotropy;

  // 2. Brushed Concrete Sidewalk Pavers
  const sideCanvas = document.createElement('canvas');
  sideCanvas.width = 256;
  sideCanvas.height = 256;
  const scCtx = sideCanvas.getContext('2d')!;
  scCtx.fillStyle = '#6B7280';
  scCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i += 1) {
    scCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)';
    scCtx.fillRect((i * 53) % 256, (i * 97) % 256, 2, 2);
  }
  scCtx.strokeStyle = 'rgba(30, 41, 59, 0.35)';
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

  // 3. Pedestrian Zebra Crosswalk Texture
  const cwCanvas = document.createElement('canvas');
  cwCanvas.width = 320;
  cwCanvas.height = 128;
  const cwCtx = cwCanvas.getContext('2d')!;
  cwCtx.clearRect(0, 0, 320, 128);
  cwCtx.fillStyle = 'rgba(248, 250, 252, 0.86)';
  for (let x = 14; x < 306; x += 32) {
    cwCtx.fillRect(x, 12, 18, 104);
  }
  const crosswalkTex = new THREE.CanvasTexture(cwCanvas);
  crosswalkTex.colorSpace = THREE.SRGBColorSpace;
  crosswalkTex.anisotropy = maxAnisotropy;

  // 4. Glass Curtain-Wall Skyscraper Albedo + Emissive Windows
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 512;
  skyCanvas.height = 1024;
  const sCtx = skyCanvas.getContext('2d')!;
  sCtx.fillStyle = '#1E2433';
  sCtx.fillRect(0, 0, 512, 1024);

  const emCanvas = document.createElement('canvas');
  emCanvas.width = 512;
  emCanvas.height = 1024;
  const eCtx = emCanvas.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 512, 1024);

  const windowTones = ['#0F172A', '#1E293B', '#334155', '#273549'];
  const litColors = ['#FDE68A', '#FDBA74', '#7DD3FC', '#F9A8D4'];

  for (let floor = 0; floor < 32; floor += 1) {
    const fy = 10 + floor * 32;
    sCtx.fillStyle = '#2B3245';
    sCtx.fillRect(0, fy - 4, 512, 6);

    for (let bay = 0; bay < 12; bay += 1) {
      const bx = 10 + bay * 42;
      const hash = (floor * 31 + bay * 17) % 19;
      sCtx.fillStyle = windowTones[hash % windowTones.length];
      sCtx.fillRect(bx, fy + 2, 34, 24);

      sCtx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      sCtx.fillRect(bx + 2, fy + 4, 10, 20);

      if (hash < 6) {
        const lit = litColors[hash % litColors.length];
        sCtx.fillStyle = lit;
        sCtx.fillRect(bx + 2, fy + 4, 30, 20);
        eCtx.fillStyle = lit;
        eCtx.fillRect(bx + 2, fy + 4, 30, 20);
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

  // 6. Coastal Timber Boardwalk & Pier Planks
  const bwCanvas = document.createElement('canvas');
  bwCanvas.width = 256;
  bwCanvas.height = 256;
  const bwCtx = bwCanvas.getContext('2d')!;
  bwCtx.fillStyle = '#9C7A54';
  bwCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    bwCtx.fillStyle = y % 32 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
    bwCtx.fillRect(0, y, 256, 14);
    bwCtx.fillStyle = '#5C442B';
    bwCtx.fillRect(0, y + 14, 256, 2);
  }
  const boardwalkAlbedo = new THREE.CanvasTexture(bwCanvas);
  boardwalkAlbedo.colorSpace = THREE.SRGBColorSpace;
  boardwalkAlbedo.wrapS = THREE.RepeatWrapping;
  boardwalkAlbedo.wrapT = THREE.RepeatWrapping;
  boardwalkAlbedo.repeat.set(2, 54);
  boardwalkAlbedo.anisotropy = maxAnisotropy;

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

  // 8. Sahyadri Mountain Waterfall Streak Texture
  const wfCanvas = document.createElement('canvas');
  wfCanvas.width = 256;
  wfCanvas.height = 512;
  const wfCtx = wfCanvas.getContext('2d')!;
  const wfGrad = wfCtx.createLinearGradient(0, 0, 256, 0);
  wfGrad.addColorStop(0, 'rgba(56, 189, 248, 0.2)');
  wfGrad.addColorStop(0.2, 'rgba(186, 230, 253, 0.85)');
  wfGrad.addColorStop(0.5, 'rgba(248, 250, 252, 0.96)');
  wfGrad.addColorStop(0.8, 'rgba(186, 230, 253, 0.85)');
  wfGrad.addColorStop(1, 'rgba(56, 189, 248, 0.2)');
  wfCtx.fillStyle = wfGrad;
  wfCtx.fillRect(0, 0, 256, 512);

  for (let s = 0; s < 110; s += 1) {
    const sx = (s * 47) % 236;
    const sy = (s * 83) % 440;
    const len = 36 + (s % 5) * 18;
    wfCtx.fillStyle = s % 2 === 0 ? 'rgba(255, 255, 255, 0.78)' : 'rgba(125, 211, 252, 0.45)';
    wfCtx.fillRect(sx, sy, 3 + (s % 4), len);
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

  // Mowed grass stripes
  for (let s = 0; s < 24; s += 1) {
    crCtx.fillStyle = s % 2 === 0 ? 'rgba(22, 101, 52, 0.55)' : 'rgba(34, 197, 94, 0.14)';
    crCtx.fillRect(0, (s * 1024) / 24, 1024, 1024 / 24);
  }
  // Concentric circular mow accent
  crCtx.strokeStyle = 'rgba(22, 101, 52, 0.25)';
  crCtx.lineWidth = 28;
  for (let r = 120; r <= 460; r += 85) {
    crCtx.beginPath();
    crCtx.arc(512, 512, r, 0, Math.PI * 2);
    crCtx.stroke();
  }
  // White outer boundary oval ring
  crCtx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
  crCtx.lineWidth = 8;
  crCtx.beginPath();
  crCtx.arc(512, 512, 470, 0, Math.PI * 2);
  crCtx.stroke();

  // White 30-yard inner fielding circle (powerplay ring)
  crCtx.strokeStyle = 'rgba(248, 250, 252, 0.78)';
  crCtx.setLineDash([18, 12]);
  crCtx.lineWidth = 5;
  crCtx.beginPath();
  crCtx.arc(512, 512, 245, 0, Math.PI * 2);
  crCtx.stroke();
  crCtx.setLineDash([]);

  // Rolled central 22-yard clay pitch + creases
  crCtx.fillStyle = '#C9A87C';
  crCtx.fillRect(486, 392, 52, 240);
  crCtx.fillStyle = '#D8BA92';
  crCtx.fillRect(490, 398, 44, 228);

  crCtx.strokeStyle = '#FFFFFF';
  crCtx.lineWidth = 3;
  // North popping + bowling crease
  crCtx.beginPath();
  crCtx.moveTo(476, 424);
  crCtx.lineTo(548, 424);
  crCtx.moveTo(482, 408);
  crCtx.lineTo(542, 408);
  // South popping + bowling crease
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
    roadRoughness,
    sidewalkAlbedo,
    crosswalkTex,
    skyscraperAlbedo,
    skyscraperEmissive,
    waterNormal,
    boardwalkAlbedo,
    awningStripeTex,
    waterfallTex,
    cricketOutfieldTex,
    scoreboardTex,
    contactShadow,
    createSignTexture,
    dispose: () => {
      roadAlbedo.dispose();
      roadRoughness.dispose();
      sidewalkAlbedo.dispose();
      crosswalkTex.dispose();
      skyscraperAlbedo.dispose();
      skyscraperEmissive.dispose();
      waterNormal.dispose();
      boardwalkAlbedo.dispose();
      awningStripeTex.dispose();
      waterfallTex.dispose();
      cricketOutfieldTex.dispose();
      scoreboardTex.dispose();
      contactShadow.dispose();
      extraTextures.forEach((t) => t.dispose());
    },
  };
}
