import * as THREE from 'three';
import { CityTexturePack } from './cityTextures';
import { CityColliderRegistry } from './cityColliders';
import { buildRealisticFountain } from './buildRealisticFountain';

export interface CityGardenAndBinsResult {
  group: THREE.Group;
  update: (elapsed: number, nightFactor?: number) => void;
}

interface ButterflyActor {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  cx: number;
  cy: number;
  cz: number;
  rx: number;
  rz: number;
  speed: number;
  phase: number;
}

interface GardenVisitorActor {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  mode: 'walk' | 'stand' | 'sit';
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  yBase: number;
  rotY: number;
  speed: number;
  phase: number;
}

function createBinIconTexture(label: string, accent: string, maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 112, 112);

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(64, 48, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 64, 96);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Builds landscaped city gardens (Grand Botanical Garden, Oceanfront Terrace Garden,
 * and Downtown Rose Courtyard) plus dual-stream & coastal teak dustbins across sidewalks,
 * parks, beaches, markets, and stadiums.
 */
export function buildCityGardenAndBins(
  textures: CityTexturePack,
  colliders: CityColliderRegistry
): CityGardenAndBinsResult {
  const root = new THREE.Group();
  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();

  // Shared PBR Materials (varied roughness/metalness contrast)
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.72, metalness: 0.04 });
  const darkSlateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.25 });
  const brickPathMat = new THREE.MeshStandardMaterial({ color: 0x9a5b45, roughness: 0.88, metalness: 0.02 });
  const turfMat = new THREE.MeshStandardMaterial({ color: 0x1e6b3a, roughness: 0.92, metalness: 0.02 });
  const mossLawnMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9, metalness: 0.02 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.86 });
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.78, metalness: 0.04 });
  const brushedSteelMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.26, metalness: 0.82 });
  const wroughtIronMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.38, metalness: 0.72 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.56,
  });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x06b6d4,
    emissive: 0x0369a1,
    emissiveIntensity: 0.35,
    roughness: 0.05,
    clearcoat: 1.0,
  });

  // Collect colorful flower cluster & ornamental shrub positions across all gardens for InstancedMesh
  const flowerSpots: { x: number; y: number; z: number; color: number; scale: number }[] = [];
  const bushSpots: { x: number; y: number; z: number; color: number; scale: number }[] = [];

  const addFlowerPatch = (
    cx: number,
    yBase: number,
    cz: number,
    w: number,
    d: number,
    palette: number[],
    count: number
  ) => {
    for (let i = 0; i < count; i += 1) {
      const fx = cx + ((Math.sin(i * 12.9898 + cx) * 43758.5453) % 1) * (w * 0.44);
      const fz = cz + ((Math.cos(i * 78.233 + cz) * 23421.631) % 1) * (d * 0.44);
      flowerSpots.push({
        x: fx,
        y: yBase,
        z: fz,
        color: palette[i % palette.length],
        scale: 0.78 + (i % 5) * 0.12,
      });
    }
  };

  // Helper to build a composite park bench
  const addGardenBench = (parent: THREE.Group, x: number, y: number, z: number, rotY: number) => {
    const bench = new THREE.Group();
    bench.position.set(x, y, z);
    bench.rotation.y = rotY;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.52), teakMat);
    seat.position.y = 0.42;
    seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 0.07), teakMat);
    back.position.set(0, 0.68, -0.22);
    back.rotation.x = -0.15;
    back.castShadow = true;
    [-0.7, 0.7].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.5), wroughtIronMat);
      leg.position.set(lx, 0.21, 0);
      bench.add(leg);
    });
    bench.add(seat, back);
    parent.add(bench);
  };

  // Helper to build an ornate garden lantern post
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.85,
  });
  const addGardenLamp = (parent: THREE.Group, x: number, y: number, z: number) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 2.7, 8), wroughtIronMat);
    post.position.set(x, y + 1.35, z);
    post.castShadow = true;
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), lanternGlowMat);
    globe.position.set(x, y + 2.82, z);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 8), wroughtIronMat);
    cap.position.set(x, y + 3.0, z);
    parent.add(post, globe, cap);
  };

  // =========================================================================
  // 1. GRAND BOTANICAL GARDEN at (-48.5, 0, 88.0) — 14.6m x 34m Landscaped Park
  //    Between Hospital, Cricket Stadium, and Football Stadium
  // =========================================================================
  const botGarden = new THREE.Group();
  botGarden.position.set(-48.5, 0, 88.0);
  colliders.addBox(-48.5, 88.0, 14.6, 34.0, 0);

  // Raised Stone Terrace Curb & Lush Garden Lawn
  const gCurb = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.24, 33.8), stoneMat);
  gCurb.position.y = 0.12;
  gCurb.receiveShadow = true;
  botGarden.add(gCurb);

  const gLawn = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.08, 33.0), turfMat);
  gLawn.position.y = 0.25;
  gLawn.receiveShadow = true;
  botGarden.add(gLawn);

  // Warm Terracotta Brick Cross-Walkways
  const pathNS = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 33.4), brickPathMat);
  pathNS.position.y = 0.295;
  pathNS.receiveShadow = true;
  const pathEW = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.04, 2.6), brickPathMat);
  pathEW.position.y = 0.295;
  pathEW.receiveShadow = true;
  botGarden.add(pathNS, pathEW);

  // North & South Timber Entrance Pergola Arches with Signage
  [-16.2, 16.2].forEach((az, idx) => {
    [-1.45, 1.45].forEach((ax) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.1, 8), teakMat);
      col.position.set(ax, 1.75, az);
      col.castShadow = true;
      botGarden.add(col);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.24, 0.55), teakMat);
    beam.position.set(0, 3.32, az);
    beam.castShadow = true;
    botGarden.add(beam);

    if (idx === 0) {
      const gSignTex = textures.createSignTexture('VICE CITY', 'BOTANICAL GARDEN', '#10B981');
      const gSign = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 0.92),
        new THREE.MeshBasicMaterial({ map: gSignTex })
      );
      gSign.position.set(0, 3.35, az - 0.3);
      gSign.rotation.y = Math.PI;
      botGarden.add(gSign);
    }
  });

  // Central Lotus & Koi Reflection Pond (radius 3.4m) + Timber Footbridge
  const pondRim = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.75, 0.42, 24), stoneMat);
  pondRim.position.y = 0.36;
  pondRim.receiveShadow = true;
  const pondWater = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.38, 24), waterMat);
  pondWater.position.y = 0.39;
  botGarden.add(pondRim, pondWater);

  // Realistic Animated Multi-Tier Lotus Fountain inside the Reflection Pond
  const lotusFountain = buildRealisticFountain({
    scale: 0.68,
    includeOuterBasin: false,
    includePlazaFurniture: false,
    enablePointLight: false,
  });
  lotusFountain.group.position.set(0, 0.34, 0);
  botGarden.add(lotusFountain.group);

  // Lily Pads + Blooming Pink Lotus Buds Floating on Pond
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 });
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.45 });
  [
    [-1.4, -1.2],
    [1.6, -1.0],
    [-1.7, 1.3],
    [1.3, 1.6],
    [0.2, -2.1],
  ].forEach(([lx, lz], i) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 12, 1, false, 0.25, 5.7), lilyMat);
    pad.position.set(lx, 0.6, lz);
    pad.rotation.y = i * 1.1;
    const blossom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), lotusMat);
    blossom.position.set(lx + 0.06, 0.68, lz - 0.05);
    botGarden.add(pad, blossom);
  });

  // 4 Quadrants of Framed Timber-Edged Flower Beds (North & South Sections)
  const flowerBedCenters: [number, number, number, number, number[]][] = [
    [-4.1, -8.5, 4.4, 9.0, [0xf43f5e, 0xfb7185, 0xfbbf24, 0xfef08a]],
    [4.1, -8.5, 4.4, 9.0, [0xa855f7, 0xec4899, 0x38bdf8, 0xf43f5e]],
    [-4.1, 8.2, 4.4, 8.2, [0xf97316, 0xfacc15, 0xef4444, 0xfde047]],
    [4.1, 8.2, 4.4, 8.2, [0xec4899, 0x8b5cf6, 0xf43f5e, 0xffffff]],
  ];

  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3f2718, roughness: 0.95 });
  flowerBedCenters.forEach(([bx, bz, bw, bd, pal]) => {
    const border = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.35, 0.26, bd + 0.35), teakMat);
    border.position.set(bx, 0.36, bz);
    border.castShadow = true;
    const soil = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.28, bd), soilMat);
    soil.position.set(bx, 0.37, bz);
    botGarden.add(border, soil);

    addFlowerPatch(-48.5 + bx, 0.56, 88.0 + bz, bw, bd, pal, 22);
    bushSpots.push(
      { x: -48.5 + bx - bw * 0.38, y: 0.65, z: 88.0 + bz - bd * 0.38, color: 0x15803d, scale: 0.85 },
      { x: -48.5 + bx + bw * 0.38, y: 0.65, z: 88.0 + bz + bd * 0.38, color: 0x166534, scale: 0.9 }
    );
  });

  // Victorian Glass Conservatory Gazebo at South-East Botanical Corner (4.1, 0.3, 13.8) -> wait place centered at (0, 0, -13.6) or SE (3.9, 13.8)?
  // Flower bed ends at z=12.3, lawn ends at z=16.5 -> place Conservatory centered at (-3.8, 0.3, 14.1) & Wisteria Gazebo at (3.8, 0.3, 14.1)!
  const conservatory = new THREE.Group();
  conservatory.position.set(-3.9, 0.3, 14.1);
  const cPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.35, 0.45, 8), stoneMat);
  cPlinth.position.y = 0.22;
  const cFrame = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 2.1, 8, 1, true), glassMat);
  cFrame.position.y = 1.48;
  const cRibsMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.38,
    metalness: 0.72,
    wireframe: true,
  });
  const cRibs = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 2.15, 8, 1, true), cRibsMat);
  cRibs.position.y = 1.48;
  const cDome = new THREE.Mesh(new THREE.SphereGeometry(1.98, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), glassMat);
  cDome.position.y = 2.52;
  const cFinial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 8), wroughtIronMat);
  cFinial.position.y = 4.65;
  conservatory.add(cPlinth, cFrame, cRibs, cDome, cFinial);
  botGarden.add(conservatory);

  // Flowering Wisteria Pergola Canopy at (+3.9, 0.3, 14.1)
  const wisteriaPavilion = new THREE.Group();
  wisteriaPavilion.position.set(3.9, 0.3, 14.1);
  [-1.35, 1.35].forEach((px) => {
    [-1.15, 1.15].forEach((pz) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.5, 8), teakMat);
      p.position.set(px, 1.25, pz);
      wisteriaPavilion.add(p);
    });
  });
  const wRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 2.8), teakMat);
  wRoof.position.y = 2.55;
  const wBloom = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.28, 2.6),
    new THREE.MeshStandardMaterial({ color: 0xc084fc, roughness: 0.72 })
  );
  wBloom.position.y = 2.7;
  wisteriaPavilion.add(wRoof, wBloom);
  addGardenBench(wisteriaPavilion, 0, 0, 0, 0);
  botGarden.add(wisteriaPavilion);

  // Park Benches & Ornate Lanterns along Botanical Garden walkways
  addGardenBench(botGarden, -2.0, 0.3, -3.9, Math.PI / 2);
  addGardenBench(botGarden, 2.0, 0.3, -3.9, -Math.PI / 2);
  addGardenBench(botGarden, -2.0, 0.3, 4.1, Math.PI / 2);
  addGardenBench(botGarden, 2.0, 0.3, 4.1, -Math.PI / 2);
  [
    [-1.8, -14.2],
    [1.8, -14.2],
    [-4.8, 0],
    [4.8, 0],
    [-1.8, 11.2],
    [1.8, 11.2],
  ].forEach(([lx, lz]) => addGardenLamp(botGarden, lx, 0.3, lz));

  // Perimeter Clipped Boxwood Hedge Strips
  [-16.4, 16.4].forEach((hz) => {
    [-4.5, 4.5].forEach((hx) => {
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.68, 0.75), hedgeMat);
      hedge.position.set(hx, 0.56, hz);
      hedge.castShadow = true;
      botGarden.add(hedge);
    });
  });
  root.add(botGarden);

  // =========================================================================
  // 2. OCEANFRONT TERRACE GARDEN at (50.6, 0, 46.8) — Along Ocean Drive
  //    Between Boardwalk Cafe (z=34) & Vice Eye Ferris Wheel (z=61.5)
  // =========================================================================
  const oceanGarden = new THREE.Group();
  oceanGarden.position.set(50.6, 0, 46.8);
  colliders.addBox(50.6, 46.8, 6.4, 13.2, 0);

  const ogCurb = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.24, 13.0), stoneMat);
  ogCurb.position.y = 0.12;
  ogCurb.receiveShadow = true;
  const ogLawn = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 12.2), mossLawnMat);
  ogLawn.position.y = 0.25;
  ogLawn.receiveShadow = true;
  oceanGarden.add(ogCurb, ogLawn);

  // Brick Promenade Strip along West Side + Twin Raised Stone Flowerbeds
  const ogWalk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 12.6), brickPathMat);
  ogWalk.position.set(-1.6, 0.295, 0);
  oceanGarden.add(ogWalk);

  [-3.2, 3.2].forEach((fz, idx) => {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.32, 4.4), stoneMat);
    planter.position.set(1.0, 0.38, fz);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.34, 4.05), soilMat);
    soil.position.set(1.0, 0.39, fz);
    oceanGarden.add(planter, soil);

    addFlowerPatch(
      50.6 + 1.0,
      0.6,
      46.8 + fz,
      2.4,
      4.0,
      idx === 0 ? [0xf43f5e, 0xfbbf24, 0xfb7185] : [0xec4899, 0xa855f7, 0xf97316],
      14
    );
  });

  // Rose-Covered Timber Archway in Center + Bench & Garden Lamps
  [-0.95, 0.95].forEach((az) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.65, 8), teakMat);
    pillar.position.set(-1.6, 1.55, az);
    oceanGarden.add(pillar);
  });
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 2.4), teakMat);
  archTop.position.set(-1.6, 2.9, 0);
  oceanGarden.add(archTop);

  const ogSignTex = textures.createSignTexture('OCEAN DRIVE', 'TERRACE GARDEN', '#22C55E');
  const ogSign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.65), new THREE.MeshBasicMaterial({ map: ogSignTex }));
  ogSign.position.set(-1.82, 2.9, 0);
  ogSign.rotation.y = -Math.PI / 2;
  oceanGarden.add(ogSign);

  addGardenBench(oceanGarden, 1.0, 0.28, 0, -Math.PI / 2);
  addGardenLamp(oceanGarden, -2.3, 0.28, -5.6);
  addGardenLamp(oceanGarden, -2.3, 0.28, 5.6);
  bushSpots.push(
    { x: 50.6 + 1.0, y: 0.72, z: 46.8 - 5.6, color: 0x16a34a, scale: 0.9 },
    { x: 50.6 + 1.0, y: 0.72, z: 46.8 + 5.6, color: 0x15803d, scale: 0.9 }
  );
  root.add(oceanGarden);

  // =========================================================================
  // 3. DOWNTOWN ROSE COURTYARD GARDEN at (19.0, 0.16, -19.0)
  //    Nestled in the open square between the 4 NE Art Deco / Boutique Towers
  // =========================================================================
  const neGarden = new THREE.Group();
  neGarden.position.set(19.0, 0.16, -19.0);
  colliders.addBox(19.0, -19.0, 6.8, 6.8, 0);

  const neBase = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.22, 6.6), stoneMat);
  neBase.position.y = 0.11;
  neBase.receiveShadow = true;
  const neTurf = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.06, 5.8), mossLawnMat);
  neTurf.position.y = 0.24;
  neTurf.receiveShadow = true;
  neGarden.add(neBase, neTurf);

  const sundialPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 0.65, 16), stoneMat);
  sundialPlinth.position.y = 0.56;
  const sundialOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 })
  );
  sundialOrb.position.y = 1.25;
  neGarden.add(sundialPlinth, sundialOrb);

  addFlowerPatch(19.0, 0.34, -19.0, 5.0, 5.0, [0xf43f5e, 0xfb7185, 0xfacc15, 0xec4899], 18);
  [
    [-2.1, -2.1],
    [2.1, -2.1],
    [-2.1, 2.1],
    [2.1, 2.1],
  ].forEach(([bx, bz]) => {
    bushSpots.push({ x: 19.0 + bx, y: 0.55, z: -19.0 + bz, color: 0x166534, scale: 0.8 });
  });
  addGardenBench(neGarden, 0, 0.26, -2.2, 0);
  addGardenBench(neGarden, 0, 0.26, 2.2, Math.PI);
  root.add(neGarden);

  // =========================================================================
  // INSTANCED BLOOMING FLOWERS & CLIPPED ORNAMENTAL BUSHES (Low Draw-Call Budget)
  // =========================================================================
  const flowerStemGeo = new THREE.CylinderGeometry(0.02, 0.03, 0.28, 5);
  const flowerBloomGeo = new THREE.DodecahedronGeometry(0.16, 0);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
  const bloomMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });

  const stemsInst = new THREE.InstancedMesh(flowerStemGeo, stemMat, flowerSpots.length);
  const bloomsInst = new THREE.InstancedMesh(flowerBloomGeo, bloomMat, flowerSpots.length);
  flowerSpots.forEach((fl, i) => {
    dummy.position.set(fl.x, fl.y + 0.14 * fl.scale, fl.z);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.set(fl.scale, fl.scale, fl.scale);
    dummy.updateMatrix();
    stemsInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(fl.x, fl.y + 0.3 * fl.scale, fl.z);
    dummy.rotation.set(0.2, i * 1.1, 0.15);
    dummy.scale.set(fl.scale * 1.1, fl.scale * 0.78, fl.scale * 1.1);
    dummy.updateMatrix();
    bloomsInst.setMatrixAt(i, dummy.matrix);
    cColor.setHex(fl.color);
    bloomsInst.setColorAt(i, cColor);
  });
  [stemsInst, bloomsInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.castShadow = true;
    root.add(inst);
  });

  const bushGeo = new THREE.IcosahedronGeometry(0.52, 1);
  const bushMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
  const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, bushSpots.length);
  bushSpots.forEach((b, i) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.scale.set(b.scale, b.scale * 0.85, b.scale);
    dummy.updateMatrix();
    bushInst.setMatrixAt(i, dummy.matrix);
    cColor.setHex(b.color);
    bushInst.setColorAt(i, cColor);
  });
  bushInst.instanceMatrix.needsUpdate = true;
  if (bushInst.instanceColor) bushInst.instanceColor.needsUpdate = true;
  bushInst.computeBoundingSphere();
  bushInst.castShadow = true;
  root.add(bushInst);

  // =========================================================================
  // 4. ANIMATED GARDEN BUTTERFLIES (14 fluttering butterflies across the 3 gardens)
  // =========================================================================
  const butterflies: ButterflyActor[] = [];
  const wingGeo = new THREE.PlaneGeometry(0.22, 0.16);
  wingGeo.translate(0.11, 0, 0);
  const butterflyColors = [0xfbbf24, 0x38bdf8, 0xf472b6, 0xf97316, 0xa855f7];
  const butterflyMats = butterflyColors.map(
    (col) =>
      new THREE.MeshBasicMaterial({
        color: col,
        side: THREE.DoubleSide,
      })
  );

  const bCenters: { x: number; y: number; z: number; rx: number; rz: number }[] = [
    { x: -52.6, y: 1.45, z: 79.5, rx: 1.8, rz: 3.2 },
    { x: -44.4, y: 1.55, z: 79.5, rx: 1.8, rz: 3.2 },
    { x: -48.5, y: 1.35, z: 88.0, rx: 2.6, rz: 2.6 },
    { x: -52.6, y: 1.4, z: 96.2, rx: 1.6, rz: 2.8 },
    { x: -44.4, y: 1.5, z: 96.2, rx: 1.6, rz: 2.8 },
    { x: -48.5, y: 1.75, z: 83.8, rx: 2.2, rz: 2.2 },
    { x: -48.5, y: 1.65, z: 92.2, rx: 2.2, rz: 2.2 },
    { x: 51.6, y: 1.45, z: 43.6, rx: 1.2, rz: 1.9 },
    { x: 51.6, y: 1.5, z: 50.0, rx: 1.2, rz: 1.9 },
    { x: 50.6, y: 1.65, z: 46.8, rx: 1.4, rz: 2.4 },
    { x: 19.0, y: 1.3, z: -19.0, rx: 1.8, rz: 1.8 },
    { x: 17.8, y: 1.45, z: -20.2, rx: 1.2, rz: 1.2 },
    { x: 20.2, y: 1.4, z: -17.8, rx: 1.2, rz: 1.2 },
    { x: 19.0, y: 1.65, z: -19.0, rx: 2.1, rz: 2.1 },
  ];

  bCenters.forEach((bc, idx) => {
    const bg = new THREE.Group();
    const mat = butterflyMats[idx % butterflyMats.length];
    const rightWing = new THREE.Mesh(wingGeo, mat);
    const leftWing = new THREE.Mesh(wingGeo, mat);
    leftWing.scale.x = -1;
    bg.add(leftWing, rightWing);
    root.add(bg);
    butterflies.push({
      group: bg,
      leftWing,
      rightWing,
      cx: bc.x,
      cy: bc.y,
      cz: bc.z,
      rx: bc.rx,
      rz: bc.rz,
      speed: 0.75 + (idx % 4) * 0.16,
      phase: idx * 0.9,
    });
  });

  // =========================================================================
  // 5. STREET, GARDEN & BEACH DUSTBINS (Dual-Stream City Bins + Teak Beach Bins)
  //    Composite multi-part PBR assemblies placed via InstancedMesh + colliders
  // =========================================================================
  const cityBinSpots: { x: number; y: number; z: number; rotY: number }[] = [
    // East Ocean Drive Sidewalk & Landmarks (Home, About, Cafe, Fuel, Terrace Garden)
    { x: 49.0, y: 0.16, z: 15.0, rotY: -Math.PI / 2 },
    { x: 49.0, y: 0.16, z: 25.4, rotY: -Math.PI / 2 },
    { x: 46.3, y: 0.16, z: -12.6, rotY: -Math.PI / 2 },
    { x: 46.3, y: 0.16, z: 30.8, rotY: -Math.PI / 2 },
    { x: 46.3, y: 0.16, z: -30.5, rotY: -Math.PI / 2 },
    { x: 46.5, y: 0.0, z: 40.5, rotY: -Math.PI / 2 },
    { x: 46.5, y: 0.0, z: 53.0, rotY: -Math.PI / 2 },
    // North Boulevard (Education, Police Precinct)
    { x: 10.0, y: 0.16, z: -47.6, rotY: 0 },
    { x: -10.5, y: 0.16, z: -46.8, rotY: 0 },
    { x: -28.8, y: 0.16, z: -46.8, rotY: 0 },
    // West Midtown Strip (Projects & Midtown)
    { x: -48.6, y: 0.16, z: -10.2, rotY: Math.PI / 2 },
    { x: -46.8, y: 0.16, z: 23.6, rotY: Math.PI / 2 },
    // South Harbor Blvd Promenade (Hospital, Medical Store, South Beach Tower, Apex Bank, Metro Hub)
    { x: -41.5, y: 0.18, z: 48.2, rotY: Math.PI },
    { x: -12.2, y: 0.16, z: 46.8, rotY: Math.PI },
    { x: -5.8, y: 0.16, z: 47.6, rotY: Math.PI },
    { x: 5.8, y: 0.16, z: 47.6, rotY: Math.PI },
    { x: 12.2, y: 0.16, z: 46.8, rotY: Math.PI },
    { x: 24.5, y: 0.0, z: 48.2, rotY: Math.PI },
    // Downtown Market, Civic Park & Botanical Garden Gates
    { x: 14.2, y: 0.22, z: 11.2, rotY: 0 },
    { x: 24.0, y: 0.22, z: 26.5, rotY: Math.PI },
    { x: -13.8, y: 0.22, z: 15.4, rotY: 0 },
    { x: -24.8, y: 0.22, z: 26.2, rotY: Math.PI },
    { x: -48.5, y: 0.0, z: 70.3, rotY: Math.PI },
    { x: -48.5, y: 0.0, z: 105.7, rotY: 0 },
    // Stadium Concourses (Football, Cricket, Baseball)
    { x: -77.2, y: 0.0, z: 47.6, rotY: 0 },
    { x: -24.2, y: 0.0, z: 62.5, rotY: -Math.PI / 2 },
    { x: 44.2, y: 0.0, z: 74.0, rotY: -Math.PI / 2 },
  ];

  // Shared Geometries & Materials for Dual-Stream Recycling/Waste City Dustbin
  const binPlinthGeo = new THREE.BoxGeometry(1.16, 0.1, 0.62);
  const binBarrelGeo = new THREE.CylinderGeometry(0.22, 0.2, 0.78, 12);
  const binHoodGeo = new THREE.SphereGeometry(0.225, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const binBadgeGeo = new THREE.PlaneGeometry(0.24, 0.24);

  const recycleGreenMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.42, metalness: 0.25 });
  const wasteBlueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.42, metalness: 0.25 });
  const greenBadgeMat = new THREE.MeshBasicMaterial({
    map: createBinIconTexture('REC', '#10B981', textures.roadAlbedo.anisotropy || 4),
  });
  const blueBadgeMat = new THREE.MeshBasicMaterial({
    map: createBinIconTexture('BIN', '#38BDF8', textures.roadAlbedo.anisotropy || 4),
  });

  const cPlinthInst = new THREE.InstancedMesh(binPlinthGeo, darkSlateMat, cityBinSpots.length);
  const cGreenBodyInst = new THREE.InstancedMesh(binBarrelGeo, recycleGreenMat, cityBinSpots.length);
  const cBlueBodyInst = new THREE.InstancedMesh(binBarrelGeo, wasteBlueMat, cityBinSpots.length);
  const cGreenHoodInst = new THREE.InstancedMesh(binHoodGeo, brushedSteelMat, cityBinSpots.length);
  const cBlueHoodInst = new THREE.InstancedMesh(binHoodGeo, brushedSteelMat, cityBinSpots.length);
  const cGreenBadgeInst = new THREE.InstancedMesh(binBadgeGeo, greenBadgeMat, cityBinSpots.length);
  const cBlueBadgeInst = new THREE.InstancedMesh(binBadgeGeo, blueBadgeMat, cityBinSpots.length);

  cityBinSpots.forEach((b, i) => {
    const cos = Math.cos(b.rotY);
    const sin = Math.sin(b.rotY);
    const offX = 0.27;
    const frontZ = 0.23;

    // Base plinth
    dummy.position.set(b.x, b.y + 0.05, b.z);
    dummy.rotation.set(0, b.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    cPlinthInst.setMatrixAt(i, dummy.matrix);

    // Left (Green Recycle) + Right (Blue General Waste) barrels
    const gx = b.x - cos * offX;
    const gz = b.z + sin * offX;
    const wx = b.x + cos * offX;
    const wz = b.z - sin * offX;

    dummy.position.set(gx, b.y + 0.49, gz);
    dummy.updateMatrix();
    cGreenBodyInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(wx, b.y + 0.49, wz);
    dummy.updateMatrix();
    cBlueBodyInst.setMatrixAt(i, dummy.matrix);

    // Brushed Steel Rain Hoods
    dummy.position.set(gx, b.y + 0.88, gz);
    dummy.updateMatrix();
    cGreenHoodInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(wx, b.y + 0.88, wz);
    dummy.updateMatrix();
    cBlueHoodInst.setMatrixAt(i, dummy.matrix);

    // Front Icon Badges
    dummy.position.set(gx + sin * frontZ, b.y + 0.56, gz + cos * frontZ);
    dummy.updateMatrix();
    cGreenBadgeInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(wx + sin * frontZ, b.y + 0.56, wz + cos * frontZ);
    dummy.updateMatrix();
    cBlueBadgeInst.setMatrixAt(i, dummy.matrix);

    colliders.addCircle(b.x, b.z, 0.55);
  });

  [
    cPlinthInst,
    cGreenBodyInst,
    cBlueBodyInst,
    cGreenHoodInst,
    cBlueHoodInst,
    cGreenBadgeInst,
    cBlueBadgeInst,
  ].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.castShadow = true;
    root.add(inst);
  });

  // Coastal Slatted-Teak Cylindrical Beach & Pier Dustbins
  const beachBinSpots: { x: number; y: number; z: number }[] = [
    { x: 55.2, y: 0.0, z: 16.5 },
    { x: 55.2, y: 0.0, z: 23.5 },
    { x: 71.5, y: 0.0, z: 7.2 },
    { x: 74.2, y: 0.0, z: -25.0 },
    { x: 82.0, y: 0.56, z: 18.2 }, // On Ocean Pier
    { x: -22.0, y: 0.0, z: 126.5 }, // South Beach
    { x: 22.0, y: 0.0, z: 126.5 }, // South Beach
  ];

  const tBaseGeo = new THREE.CylinderGeometry(0.28, 0.31, 0.1, 14);
  const tDrumGeo = new THREE.CylinderGeometry(0.25, 0.23, 0.78, 12);
  const tCollarGeo = new THREE.TorusGeometry(0.25, 0.035, 8, 18);
  tCollarGeo.rotateX(Math.PI / 2);
  const tCapGeo = new THREE.ConeGeometry(0.28, 0.22, 12);

  const bBaseInst = new THREE.InstancedMesh(tBaseGeo, darkSlateMat, beachBinSpots.length);
  const bDrumInst = new THREE.InstancedMesh(tDrumGeo, teakMat, beachBinSpots.length);
  const bCollarInst = new THREE.InstancedMesh(tCollarGeo, brushedSteelMat, beachBinSpots.length);
  const bCapInst = new THREE.InstancedMesh(tCapGeo, brushedSteelMat, beachBinSpots.length);

  beachBinSpots.forEach((b, i) => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);

    dummy.position.set(b.x, b.y + 0.05, b.z);
    dummy.updateMatrix();
    bBaseInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(b.x, b.y + 0.49, b.z);
    dummy.updateMatrix();
    bDrumInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(b.x, b.y + 0.88, b.z);
    dummy.updateMatrix();
    bCollarInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(b.x, b.y + 1.06, b.z);
    dummy.updateMatrix();
    bCapInst.setMatrixAt(i, dummy.matrix);

    if (b.y < 0.3) {
      colliders.addCircle(b.x, b.z, 0.4);
    }
  });

  [bBaseInst, bDrumInst, bCollarInst, bCapInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.castShadow = true;
    root.add(inst);
  });

  // =========================================================================
  // 6. ANIMATED GARDEN VISITOR CROWD (28 Strollers, Bench Sitters & Photographers)
  // =========================================================================
  const visitors: GardenVisitorActor[] = [];
  const vHeadGeo = new THREE.SphereGeometry(0.14, 9, 9);
  const vHatGeo = new THREE.SphereGeometry(0.152, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const vTorsoGeo = new THREE.BoxGeometry(0.35, 0.5, 0.21);
  const vLegGeo = new THREE.BoxGeometry(0.12, 0.62, 0.13);
  vLegGeo.translate(0, -0.31, 0);
  const vArmGeo = new THREE.BoxGeometry(0.095, 0.45, 0.1);
  vArmGeo.translate(0, -0.22, 0);

  const vSkinMats = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xd99b78].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 })
  );
  const vShirtMats = [
    0xf43f5e, 0x38bdf8, 0xf59e0b, 0x10b981, 0xf8fafc, 0xa855f7, 0xfb7185, 0x06b6d4, 0xec4899,
  ].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 }));
  const vPantsMats = [0x1e293b, 0x334155, 0x0f172a, 0xd6d3d1, 0x475569].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78 })
  );
  const vCapMats = [0x18181b, 0xfef3c7, 0xf43f5e, 0x0ea5e9, 0x78350f].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 })
  );

  const visitorSpecs: {
    mode: 'walk' | 'stand' | 'sit';
    startX: number;
    startZ: number;
    endX?: number;
    endZ?: number;
    yBase: number;
    rotY?: number;
    speed?: number;
    hasCamera?: boolean;
  }[] = [
    // --- Grand Botanical Garden (-48.5, 0, 88.0) Walkers on Brick Paths ---
    { mode: 'walk', startX: -49.1, startZ: 72.8, endX: -49.1, endZ: 83.4, yBase: 0.31, speed: 0.12 },
    { mode: 'walk', startX: -47.9, startZ: 83.4, endX: -47.9, endZ: 73.0, yBase: 0.31, speed: 0.11 },
    { mode: 'walk', startX: -49.1, startZ: 92.6, endX: -49.1, endZ: 103.0, yBase: 0.31, speed: 0.12 },
    { mode: 'walk', startX: -47.9, startZ: 102.8, endX: -47.9, endZ: 92.6, yBase: 0.31, speed: 0.105 },
    { mode: 'walk', startX: -54.5, startZ: 87.6, endX: -52.6, endZ: 87.6, yBase: 0.31, speed: 0.28 },
    { mode: 'walk', startX: -42.5, startZ: 88.4, endX: -44.4, endZ: 88.4, yBase: 0.31, speed: 0.26 },
    // Standing Botanical Garden Visitors & Photographers
    { mode: 'stand', startX: -47.6, startZ: 83.9, yBase: 0.31, rotY: 2.8, hasCamera: true },
    { mode: 'stand', startX: -49.4, startZ: 92.1, yBase: 0.31, rotY: -0.25 },
    { mode: 'stand', startX: -52.5, startZ: 87.1, yBase: 0.31, rotY: 1.45 },
    { mode: 'stand', startX: -52.5, startZ: 88.6, yBase: 0.31, rotY: 1.75 },
    { mode: 'stand', startX: -51.2, startZ: 100.8, yBase: 0.31, rotY: -0.8, hasCamera: true },
    { mode: 'stand', startX: -50.2, startZ: 71.2, yBase: 0.31, rotY: 0.35 },
    { mode: 'stand', startX: -46.8, startZ: 71.4, yBase: 0.31, rotY: -0.45 },
    // Seated Botanical Garden Bench Visitors
    { mode: 'sit', startX: -50.45, startZ: 83.65, yBase: 0.3, rotY: Math.PI / 2 },
    { mode: 'sit', startX: -50.45, startZ: 84.45, yBase: 0.3, rotY: Math.PI / 2 },
    { mode: 'sit', startX: -46.55, startZ: 84.1, yBase: 0.3, rotY: -Math.PI / 2 },
    { mode: 'sit', startX: -50.45, startZ: 91.75, yBase: 0.3, rotY: Math.PI / 2 },
    { mode: 'sit', startX: -46.55, startZ: 92.4, yBase: 0.3, rotY: -Math.PI / 2 },
    { mode: 'sit', startX: -45.0, startZ: 102.1, yBase: 0.3, rotY: 0 },
    { mode: 'sit', startX: -44.2, startZ: 102.1, yBase: 0.3, rotY: 0 },
    // --- Oceanfront Terrace Garden (50.6, 0, 46.8) ---
    { mode: 'walk', startX: 48.65, startZ: 41.8, endX: 48.65, endZ: 51.8, yBase: 0.31, speed: 0.13 },
    { mode: 'walk', startX: 49.35, startZ: 51.8, endX: 49.35, endZ: 41.8, yBase: 0.31, speed: 0.12 },
    { mode: 'sit', startX: 51.55, startZ: 46.4, yBase: 0.28, rotY: -Math.PI / 2 },
    { mode: 'sit', startX: 51.55, startZ: 47.2, yBase: 0.28, rotY: -Math.PI / 2 },
    { mode: 'stand', startX: 49.7, startZ: 43.3, yBase: 0.31, rotY: 1.4, hasCamera: true },
    // --- Downtown Rose Courtyard (19.0, 0.16, -19.0) ---
    { mode: 'sit', startX: 18.6, startZ: -21.2, yBase: 0.42, rotY: 0 },
    { mode: 'sit', startX: 19.4, startZ: -21.2, yBase: 0.42, rotY: 0 },
    { mode: 'sit', startX: 19.0, startZ: -16.8, yBase: 0.42, rotY: Math.PI },
    { mode: 'stand', startX: 17.5, startZ: -18.6, yBase: 0.43, rotY: 1.8 },
    { mode: 'stand', startX: 20.5, startZ: -19.3, yBase: 0.43, rotY: -1.4 },
  ];

  visitorSpecs.forEach((sp, idx) => {
    const g = new THREE.Group();
    const skinMat = vSkinMats[idx % vSkinMats.length];
    const shirtMat = vShirtMats[(idx * 3) % vShirtMats.length];
    const pantsMat = vPantsMats[(idx * 2) % vPantsMats.length];
    const capMat = vCapMats[(idx * 5) % vCapMats.length];

    const isSit = sp.mode === 'sit';
    const hipY = isSit ? 0.5 : 0.64;
    const torsoY = isSit ? 0.74 : 0.9;
    const armY = isSit ? 0.94 : 1.1;
    const headY = isSit ? 1.13 : 1.3;

    const leftLeg = new THREE.Mesh(vLegGeo, pantsMat);
    leftLeg.position.set(-0.085, hipY, isSit ? 0.04 : 0);
    const rightLeg = new THREE.Mesh(vLegGeo, pantsMat);
    rightLeg.position.set(0.085, hipY, isSit ? 0.04 : 0);
    if (isSit) {
      leftLeg.rotation.x = -Math.PI / 2 + 0.18;
      rightLeg.rotation.x = -Math.PI / 2 + 0.18;
    }

    const torso = new THREE.Mesh(vTorsoGeo, shirtMat);
    torso.position.set(0, torsoY, 0);
    torso.castShadow = true;

    const leftArm = new THREE.Mesh(vArmGeo, skinMat);
    leftArm.position.set(-0.23, armY, 0);
    const rightArm = new THREE.Mesh(vArmGeo, skinMat);
    rightArm.position.set(0.23, armY, 0);

    if (sp.hasCamera) {
      const cam = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.09), darkSlateMat);
      cam.position.set(-0.04, -0.36, 0.12);
      rightArm.add(cam);
      rightArm.rotation.x = -1.15;
    }

    const head = new THREE.Mesh(vHeadGeo, skinMat);
    head.position.set(0, headY, 0);
    const hat = new THREE.Mesh(vHatGeo, capMat);
    hat.position.set(0, headY + 0.03, -0.01);

    g.add(leftLeg, rightLeg, torso, leftArm, rightArm, head, hat);
    g.position.set(sp.startX, sp.yBase, sp.startZ);
    g.rotation.y = sp.rotY ?? 0;
    root.add(g);

    visitors.push({
      group: g,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      mode: sp.mode,
      startX: sp.startX,
      startZ: sp.startZ,
      endX: sp.endX ?? sp.startX,
      endZ: sp.endZ ?? sp.startZ,
      yBase: sp.yBase,
      rotY: sp.rotY ?? 0,
      speed: sp.speed ?? 0.12,
      phase: idx * 0.77,
    });
  });

  // Zero-GC Per-Frame Animation Update
  const update = (elapsed: number, nightFactor = 0.35) => {
    // Fluttering butterflies gliding above the flowerbeds
    for (let i = 0; i < butterflies.length; i += 1) {
      const bf = butterflies[i];
      const t = elapsed * bf.speed + bf.phase;
      const nx = bf.cx + Math.cos(t) * bf.rx;
      const nz = bf.cz + Math.sin(t * 1.4) * bf.rz;
      const ny = bf.cy + Math.sin(t * 2.6) * 0.28;
      bf.group.position.set(nx, ny, nz);
      bf.group.rotation.y = Math.atan2(-Math.sin(t) * bf.rx, Math.cos(t * 1.4) * 1.4 * bf.rz);

      const flap = Math.sin(elapsed * 16 + bf.phase) * 0.95;
      bf.rightWing.rotation.z = flap;
      bf.leftWing.rotation.z = -flap;
    }

    // Animated Garden Visitors (strolling, chatting, photographing, relaxing on benches)
    for (let i = 0; i < visitors.length; i += 1) {
      const v = visitors[i];
      if (v.mode === 'walk') {
        const cycle = (elapsed * v.speed + v.phase) % 2;
        const forward = cycle <= 1;
        const u = forward ? cycle : 2 - cycle;
        const vx = v.startX + (v.endX - v.startX) * u;
        const vz = v.startZ + (v.endZ - v.startZ) * u;
        v.group.position.set(vx, v.yBase, vz);
        const dx = forward ? v.endX - v.startX : v.startX - v.endX;
        const dz = forward ? v.endZ - v.startZ : v.startZ - v.endZ;
        v.group.rotation.y = Math.atan2(dx, dz);

        const stride = Math.sin(elapsed * 5.8 + v.phase) * 0.42;
        v.leftLeg.rotation.x = stride;
        v.rightLeg.rotation.x = -stride;
        v.leftArm.rotation.x = -stride * 0.65;
        v.rightArm.rotation.x = stride * 0.65;
      } else if (v.mode === 'sit') {
        v.group.rotation.y = v.rotY + Math.sin(elapsed * 1.1 + v.phase) * 0.08;
        v.leftArm.rotation.x = -0.35 + Math.sin(elapsed * 1.9 + v.phase) * 0.1;
        v.rightArm.rotation.x = -0.35 + Math.cos(elapsed * 1.7 + v.phase) * 0.14;
      } else {
        v.group.rotation.y = v.rotY + Math.sin(elapsed * 0.9 + v.phase) * 0.12;
        v.leftArm.rotation.x = Math.sin(elapsed * 1.6 + v.phase) * 0.08;
        if (v.rightArm.children.length === 0) {
          v.rightArm.rotation.x = -0.15 + Math.sin(elapsed * 2.2 + v.phase) * 0.16;
        } else {
          v.rightArm.rotation.x = -1.15 + Math.sin(elapsed * 1.4 + v.phase) * 0.12;
        }
      }
    }

    // Realistic Botanical Garden Lotus Fountain & Downtown Sundial Rotation
    lotusFountain.update(elapsed, nightFactor);
    sundialOrb.rotation.y = elapsed * 0.45;
  };

  return { group: root, update };
}
