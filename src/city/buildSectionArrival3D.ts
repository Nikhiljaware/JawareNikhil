import * as THREE from 'three';
import { DISTRICTS, DistrictId, DistrictMeta, getDrivableRoadElevation } from './cityTypes';

export interface SectionArrival3DRig {
  group: THREE.Group;
  monumentGroup: THREE.Group;
  shockwaveRing: THREE.Mesh;
  beamMesh: THREE.Mesh;
  haloRingA: THREE.Mesh;
  haloRingB: THREE.Mesh;
  crownGem: THREE.Mesh;
  orbitGems: THREE.Mesh[];
  anchorPos: THREE.Vector3;
  isActive: () => boolean;
  getArrivalElapsed: () => number;
  trigger: (districtId: DistrictId) => void;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

function create3DTitleFaceTexture(
  district: DistrictMeta,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 320;
  const ctx = c.getContext('2d')!;

  // Deep dark glass backing gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 1024, 320);
  bgGrad.addColorStop(0, '#070912');
  bgGrad.addColorStop(0.5, '#0E1424');
  bgGrad.addColorStop(1, '#070912');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1024, 320);

  // Subtle horizontal scanlines for futuristic HUD feel
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  for (let y = 0; y < 320; y += 8) {
    ctx.fillRect(0, y, 1024, 2);
  }

  // Outer glowing border + corner ticks
  ctx.strokeStyle = district.accentCss;
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 1000, 296);

  ctx.fillStyle = district.accentCss;
  ctx.fillRect(28, 28, 180, 36);
  ctx.fillStyle = '#090B12';
  ctx.font = 'bold 21px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`DISTRICT 0${district.order}`, 118, 47);

  // Landmark subtitle on top-right
  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(district.landmarkName.toUpperCase(), 982, 47);

  // Massive 3D-extruded-effect Section Name in Center
  const bigTitle = district.label.toUpperCase();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 108px sans-serif';

  // Multi-step simulated 3D extrusion depth shadow layers
  for (let depth = 10; depth >= 1; depth -= 1) {
    ctx.fillStyle = depth > 5 ? '#020617' : district.accentCss;
    ctx.globalAlpha = depth > 5 ? 0.9 : 0.25;
    ctx.fillText(bigTitle, 512 + depth * 1.1, 174 + depth * 1.4);
  }
  ctx.globalAlpha = 1;

  // Bright chrome-to-white top gradient fill
  const txtGrad = ctx.createLinearGradient(0, 110, 0, 230);
  txtGrad.addColorStop(0, '#FFFFFF');
  txtGrad.addColorStop(0.58, '#F1F5F9');
  txtGrad.addColorStop(1, district.accentCss);
  ctx.fillStyle = txtGrad;
  ctx.fillText(bigTitle, 512, 174);

  // Crisp highlight stroke
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeText(bigTitle, 512, 174);

  // Bottom accent status strip
  ctx.fillStyle = district.accentCss;
  ctx.fillRect(212, 266, 600, 6);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function buildSectionArrival3D(maxAnisotropy: number): SectionArrival3DRig {
  const root = new THREE.Group();
  root.visible = false;

  const monumentGroup = new THREE.Group();
  root.add(monumentGroup);

  // Cache 1024x320 crisp textures for all 7 districts
  const titleTextures = new Map<DistrictId, THREE.CanvasTexture>();
  DISTRICTS.forEach((d) => {
    titleTextures.set(d.id, create3DTitleFaceTexture(d, maxAnisotropy));
  });

  // Heavy beveled 3D chamfered housing frame (ExtrudeGeometry for real 3D silhouette)
  const frameW = 10.6;
  const frameH = 3.6;
  const cut = 0.65;
  const outerShape = new THREE.Shape();
  outerShape.moveTo(-frameW / 2 + cut, -frameH / 2);
  outerShape.lineTo(frameW / 2 - cut, -frameH / 2);
  outerShape.lineTo(frameW / 2, -frameH / 2 + cut);
  outerShape.lineTo(frameW / 2, frameH / 2 - cut);
  outerShape.lineTo(frameW / 2 - cut, frameH / 2);
  outerShape.lineTo(-frameW / 2 + cut, frameH / 2);
  outerShape.lineTo(-frameW / 2, frameH / 2 - cut);
  outerShape.lineTo(-frameW / 2, -frameH / 2 + cut);
  outerShape.closePath();

  const frameGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.78,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.14,
    bevelSegments: 2,
  });
  frameGeo.center();

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.25,
    metalness: 0.85,
  });
  const frameMesh = new THREE.Mesh(frameGeo, frameMat);
  monumentGroup.add(frameMesh);

  // Glowing Neon Accent Side & Top/Bottom Rails
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xff5e7e,
    emissive: 0xff5e7e,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.4,
  });

  const topRail = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.18, 1.15), accentMat);
  topRail.position.set(0, frameH / 2 + 0.14, 0);
  const bottomRail = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.18, 1.15), accentMat);
  bottomRail.position.set(0, -frameH / 2 - 0.14, 0);
  const leftFin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.5, 1.18), accentMat);
  leftFin.position.set(-frameW / 2 - 0.14, 0, 0);
  const rightFin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.5, 1.18), accentMat);
  rightFin.position.set(frameW / 2 + 0.14, 0, 0);
  monumentGroup.add(topRail, bottomRail, leftFin, rightFin);

  // Front & Back High-Contrast Illuminated Marquee Faces
  const faceMat = new THREE.MeshBasicMaterial({
    map: titleTextures.get('home'),
  });
  const faceGeo = new THREE.PlaneGeometry(9.6, 3.0);
  const frontFace = new THREE.Mesh(faceGeo, faceMat);
  frontFace.position.z = 0.56;
  const backFace = new THREE.Mesh(faceGeo, faceMat);
  backFace.position.z = -0.56;
  backFace.rotation.y = Math.PI;
  monumentGroup.add(frontFace, backFace);

  // Rotating 3D Crown Crystal above the Section Name
  const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), accentMat);
  crownGem.position.set(0, frameH / 2 + 1.15, 0);
  monumentGroup.add(crownGem);

  // Twin Counter-Rotating 3D Holographic Rings
  const ringMatA = new THREE.MeshStandardMaterial({
    color: 0xff5e7e,
    emissive: 0xff5e7e,
    emissiveIntensity: 1.2,
    transparent: true,
    opacity: 0.72,
    roughness: 0.25,
  });
  const haloRingA = new THREE.Mesh(new THREE.TorusGeometry(6.3, 0.06, 10, 48), ringMatA);
  haloRingA.rotation.x = Math.PI / 2 - 0.35;
  haloRingA.rotation.y = 0.22;

  const haloRingB = new THREE.Mesh(new THREE.TorusGeometry(6.9, 0.045, 10, 48), ringMatA);
  haloRingB.rotation.x = Math.PI / 2 + 0.35;
  haloRingB.rotation.y = -0.25;
  monumentGroup.add(haloRingA, haloRingB);

  // 4 Orbiting 3D Shards around the Monument
  const orbitGems: THREE.Mesh[] = [];
  const shardGeo = new THREE.OctahedronGeometry(0.26, 0);
  for (let i = 0; i < 4; i += 1) {
    const gem = new THREE.Mesh(shardGeo, accentMat);
    monumentGroup.add(gem);
    orbitGems.push(gem);
  }

  // Translucent Rising Holographic Projection Beam from Ground Plaza to Floating Title
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xff5e7e,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beamMesh = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.3, 12.0, 24, 1, true), beamMat);
  beamMesh.position.y = 6.0;
  root.add(beamMesh);

  // Ground Expanding Arrival Shockwave Ring
  const shockMat = new THREE.MeshBasicMaterial({
    color: 0xff5e7e,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shockwaveRing = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.35, 36), shockMat);
  shockwaveRing.rotation.x = -Math.PI / 2;
  shockwaveRing.position.y = 0.1;
  root.add(shockwaveRing);

  // Animation State
  let active = false;
  let animElapsed = 0;
  let baseRotY = 0;
  const targetFloatY = 4.4;
  const anchorPos = new THREE.Vector3();

  const trigger = (districtId: DistrictId) => {
    const meta = DISTRICTS.find((d) => d.id === districtId) ?? DISTRICTS[0];
    const tex = titleTextures.get(meta.id);
    if (tex) {
      faceMat.map = tex;
      faceMat.needsUpdate = true;
    }

    accentMat.color.setHex(meta.accentHex);
    accentMat.emissive.setHex(meta.accentHex);
    ringMatA.color.setHex(meta.accentHex);
    ringMatA.emissive.setHex(meta.accentHex);
    beamMat.color.setHex(meta.accentHex);
    shockMat.color.setHex(meta.accentHex);

    // Place the 3D Name directly IN FRONT of the car along its forward road heading,
    // shifted slightly toward the left/center open road view so the right-side dossier panel never covers it!
    const fwdX = Math.sin(meta.stopHeading);
    const fwdZ = Math.cos(meta.stopHeading);
    // Left vector perpendicular to forward (building is always on the right of the clockwise loop)
    const leftX = fwdZ;
    const leftZ = -fwdX;

    const frontX = meta.stopPos[0] + fwdX * 8.2 + leftX * 1.4;
    const frontZ = meta.stopPos[1] + fwdZ * 8.2 + leftZ * 1.4;
    const groundY = getDrivableRoadElevation(meta.stopPos[0], meta.stopPos[1]);

    root.position.set(frontX, groundY, frontZ);
    // Face directly back toward the parked car & chase camera
    baseRotY = meta.stopHeading + Math.PI;
    anchorPos.set(frontX, groundY + targetFloatY, frontZ);

    // Keep shockwave ring centered on the curb arrival pad right under the car
    shockwaveRing.position.set(meta.stopPos[0] - frontX, 0.14, meta.stopPos[1] - frontZ);

    active = true;
    animElapsed = 0;
    root.visible = true;
    monumentGroup.scale.setScalar(0.05);
    monumentGroup.position.y = 0.8;
  };

  const update = (dt: number, elapsed: number) => {
    if (!active) return;
    animElapsed += dt;

    // 1. Hero Entrance Pop + 360-degree 3D Spin Reveal directly in front of the car (0 -> 0.95s)
    const riseT = Math.min(1, animElapsed / 0.8);
    const spinT = Math.min(1, animElapsed / 0.95);

    const scaleEase = riseT < 1 ? easeOutBack(riseT) : 1;
    const clampedScale = Math.max(0.05, scaleEase) * 0.62;
    monumentGroup.scale.set(clampedScale, clampedScale, clampedScale);

    const yEase = 1 - Math.pow(1 - riseT, 3);
    const hoverBob = Math.sin(elapsed * 2.4) * 0.24;
    monumentGroup.position.y = THREE.MathUtils.lerp(0.8, targetFloatY, yEase) + hoverBob;

    // Dramatic 360-degree 3D spin settle facing straight toward the camera
    const spinEase = 1 - Math.pow(1 - spinT, 3);
    const extraSpin = (1 - spinEase) * Math.PI * 2;
    const idleSway = Math.sin(elapsed * 1.2) * 0.1;
    monumentGroup.rotation.y = baseRotY + extraSpin + idleSway;
    monumentGroup.rotation.z = Math.sin(elapsed * 1.5) * 0.025;

    // 2. Counter-Rotating 3D Holo Rings + Orbiting Shards + Crown Crystal
    crownGem.rotation.y = elapsed * 2.1;
    crownGem.rotation.x = Math.sin(elapsed * 1.8) * 0.25;
    haloRingA.rotation.z = elapsed * 0.9;
    haloRingB.rotation.z = -elapsed * 0.75;

    for (let i = 0; i < orbitGems.length; i += 1) {
      const a = elapsed * 1.6 + (i / orbitGems.length) * Math.PI * 2;
      orbitGems[i].position.set(
        Math.cos(a) * 6.5,
        Math.sin(a * 2) * 0.85,
        Math.sin(a) * 2.2
      );
      orbitGems[i].rotation.y = elapsed * 2.5 + i;
      orbitGems[i].rotation.x = elapsed * 1.8;
    }

    // 3. Projection Light Beam Pulse
    const beamFade = Math.min(1, animElapsed / 0.4);
    beamMat.opacity = beamFade * (0.11 + Math.sin(elapsed * 3.5) * 0.035);
    beamMesh.scale.y = 0.55;
    beamMesh.position.y = 3.2;

    // 4. Ground Arrival Shockwave Burst
    const burstCycle = animElapsed < 1.2 ? animElapsed / 1.2 : ((animElapsed - 1.2) % 2.4) / 2.4;
    const ringScale = 1 + burstCycle * (animElapsed < 1.2 ? 3.8 : 2.1);
    shockwaveRing.scale.set(ringScale, ringScale, 1);
    shockMat.opacity = (1 - burstCycle) * (animElapsed < 1.2 ? 0.92 : 0.45);
  };

  const dispose = () => {
    titleTextures.forEach((tex) => tex.dispose());
  };

  return {
    group: root,
    monumentGroup,
    shockwaveRing,
    beamMesh,
    haloRingA,
    haloRingB,
    crownGem,
    orbitGems,
    anchorPos,
    isActive: () => active,
    getArrivalElapsed: () => animElapsed,
    trigger,
    update,
    dispose,
  };
}
