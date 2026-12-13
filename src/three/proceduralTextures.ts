import * as THREE from 'three';

export interface ProceduralTexturePack {
  gridFloor: THREE.CanvasTexture;
  transitDisplay: THREE.CanvasTexture;
  codeDisplay: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTexturePack {
  // 1. Architectural Floor Grid Texture
  const gridCanvas = document.createElement('canvas');
  gridCanvas.width = 512;
  gridCanvas.height = 512;
  const gCtx = gridCanvas.getContext('2d')!;
  gCtx.fillStyle = '#0F131C';
  gCtx.fillRect(0, 0, 512, 512);

  gCtx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  gCtx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 32) {
    gCtx.beginPath();
    gCtx.moveTo(i, 0);
    gCtx.lineTo(i, 512);
    gCtx.stroke();
    gCtx.beginPath();
    gCtx.moveTo(0, i);
    gCtx.lineTo(512, i);
    gCtx.stroke();
  }

  gCtx.strokeStyle = 'rgba(59, 130, 246, 0.35)';
  gCtx.lineWidth = 2;
  gCtx.strokeRect(1, 1, 510, 510);

  const gridFloor = new THREE.CanvasTexture(gridCanvas);
  gridFloor.colorSpace = THREE.SRGBColorSpace;
  gridFloor.wrapS = THREE.RepeatWrapping;
  gridFloor.wrapT = THREE.RepeatWrapping;
  gridFloor.repeat.set(8, 8);
  gridFloor.anisotropy = maxAnisotropy;

  // 2. Transit Atlas Screen Texture
  const transitCanvas = document.createElement('canvas');
  transitCanvas.width = 512;
  transitCanvas.height = 384;
  const tCtx = transitCanvas.getContext('2d')!;
  tCtx.fillStyle = '#F8FAFC';
  tCtx.fillRect(0, 0, 512, 384);
  tCtx.fillStyle = '#1E40AF';
  tCtx.fillRect(0, 0, 512, 48);
  tCtx.fillStyle = '#FFFFFF';
  tCtx.font = 'bold 20px monospace';
  tCtx.fillText('METROPULSE // LIVE TRANSIT', 20, 31);

  tCtx.strokeStyle = '#2563EB';
  tCtx.lineWidth = 6;
  tCtx.beginPath();
  tCtx.moveTo(40, 290);
  tCtx.lineTo(160, 210);
  tCtx.lineTo(310, 210);
  tCtx.lineTo(440, 115);
  tCtx.stroke();

  tCtx.strokeStyle = '#0EA5E9';
  tCtx.lineWidth = 4;
  tCtx.beginPath();
  tCtx.moveTo(90, 110);
  tCtx.lineTo(240, 290);
  tCtx.lineTo(460, 290);
  tCtx.stroke();

  [
    [160, 210],
    [310, 210],
    [440, 115],
    [240, 290],
  ].forEach(([cx, cy]) => {
    tCtx.fillStyle = '#FFFFFF';
    tCtx.beginPath();
    tCtx.arc(cx, cy, 9, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.strokeStyle = '#0F172A';
    tCtx.lineWidth = 3;
    tCtx.stroke();
  });

  const transitDisplay = new THREE.CanvasTexture(transitCanvas);
  transitDisplay.colorSpace = THREE.SRGBColorSpace;
  transitDisplay.anisotropy = maxAnisotropy;

  // 3. Code Editor / Sandbox Display Texture
  const codeCanvas = document.createElement('canvas');
  codeCanvas.width = 512;
  codeCanvas.height = 384;
  const cCtx = codeCanvas.getContext('2d')!;
  cCtx.fillStyle = '#09090B';
  cCtx.fillRect(0, 0, 512, 384);
  cCtx.fillStyle = '#18181B';
  cCtx.fillRect(0, 0, 512, 42);
  cCtx.fillStyle = '#60A5FA';
  cCtx.font = 'bold 16px monospace';
  cCtx.fillText('DOCCRAFT // AST WORKER SANDBOX', 20, 26);

  const lineColors = ['#3B82F6', '#A1A1AA', '#34D399', '#F4F4F5', '#60A5FA', '#71717A'];
  for (let row = 0; row < 12; row += 1) {
    cCtx.fillStyle = lineColors[row % lineColors.length];
    const barW = 120 + ((row * 73) % 240);
    cCtx.fillRect(28, 72 + row * 24, barW, 10);
  }
  cCtx.strokeStyle = '#27272A';
  cCtx.lineWidth = 2;
  cCtx.strokeRect(270, 64, 216, 290);
  cCtx.fillStyle = '#111827';
  cCtx.fillRect(272, 66, 212, 286);
  cCtx.fillStyle = '#38BDF8';
  cCtx.fillRect(290, 92, 140, 18);
  cCtx.fillStyle = '#2563EB';
  cCtx.fillRect(290, 128, 170, 54);
  cCtx.fillStyle = '#1E293B';
  cCtx.fillRect(290, 198, 170, 120);

  const codeDisplay = new THREE.CanvasTexture(codeCanvas);
  codeDisplay.colorSpace = THREE.SRGBColorSpace;
  codeDisplay.anisotropy = maxAnisotropy;

  // 4. Soft Radial Contact Shadow Texture
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sCtx = shadowCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(128, 128, 16, 128, 128, 128);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 256, 256);

  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  return {
    gridFloor,
    transitDisplay,
    codeDisplay,
    contactShadow,
    dispose: () => {
      gridFloor.dispose();
      transitDisplay.dispose();
      codeDisplay.dispose();
      contactShadow.dispose();
    },
  };
}
