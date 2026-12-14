import * as THREE from 'three';

export interface RealisticFountainOptions {
  /** Overall scale multiplier (1.0 for Civic Plaza Grand Fountain, ~0.72 for Botanical Lotus Fountain) */
  scale?: number;
  /** Whether to include outer stone basin wall & coping rim (set false when nestled inside an existing garden pond) */
  includeOuterBasin?: boolean;
  /** Whether to include 4 framing park benches & classic globe lanterns around the plaza */
  includePlazaFurniture?: boolean;
  /** Include a local underwater aqua PointLight (keep enabled only on hero plaza fountain for GPU budget) */
  enablePointLight?: boolean;
}

export interface RealisticFountainResult {
  group: THREE.Group;
  update: (elapsed: number, nightFactor?: number) => void;
}

interface DropletParticle {
  angle: number;
  speedXZ: number;
  speedY: number;
  startY: number;
  startR: number;
  phase: number;
  duration: number;
  scale: number;
}

const _dropDummy = new THREE.Object3D();

/**
 * Builds a multi-tiered sculpted limestone fountain with curved TubeGeometry water arcs,
 * translucent overflowing curtain sheets, expanding concentric water ripples, glowing
 * submerged uplights, and 100 InstancedMesh gravity-arcing ballistic water droplets.
 */
export function buildRealisticFountain(
  options: RealisticFountainOptions = {}
): RealisticFountainResult {
  const {
    scale = 1.0,
    includeOuterBasin = true,
    includePlazaFurniture = false,
    enablePointLight = false,
  } = options;

  const root = new THREE.Group();
  const fountainCore = new THREE.Group();
  fountainCore.scale.setScalar(scale);
  root.add(fountainCore);

  // Materials with crisp roughness/metalness contrast
  const limestoneMat = new THREE.MeshStandardMaterial({
    color: 0xe9e2d4,
    roughness: 0.62,
    metalness: 0.05,
  });
  const carvedTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd6cfc2,
    roughness: 0.54,
    metalness: 0.08,
  });
  const poolTileMat = new THREE.MeshStandardMaterial({
    color: 0x0f3b4c,
    roughness: 0.25,
    metalness: 0.15,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a64a,
    roughness: 0.22,
    metalness: 0.88,
  });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.05,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.84,
  });
  const jetWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.32,
    roughness: 0.1,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.72,
  });
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const ledRingMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // 1. Stepped Octagonal/Circular Outer Coping Basin (LatheGeometry profile)
  if (includeOuterBasin) {
    const basinProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(3.55, 0.0),
      new THREE.Vector2(3.55, 0.14),
      new THREE.Vector2(3.32, 0.18),
      new THREE.Vector2(3.26, 0.56),
      new THREE.Vector2(3.38, 0.64),
      new THREE.Vector2(3.36, 0.72),
      new THREE.Vector2(2.96, 0.72),
      new THREE.Vector2(2.96, 0.26),
      new THREE.Vector2(0.0, 0.26),
    ];
    const basinGeo = new THREE.LatheGeometry(basinProfile, 32);
    const basinMesh = new THREE.Mesh(basinGeo, limestoneMat);
    basinMesh.castShadow = true;
    basinMesh.receiveShadow = true;
    fountainCore.add(basinMesh);

    const tileFloor = new THREE.Mesh(new THREE.CylinderGeometry(2.92, 2.92, 0.06, 28), poolTileMat);
    tileFloor.position.y = 0.28;
    tileFloor.receiveShadow = true;
    fountainCore.add(tileFloor);

    const waterSurface = new THREE.Mesh(new THREE.CylinderGeometry(2.94, 2.94, 0.08, 28), waterMat);
    waterSurface.position.y = 0.56;
    fountainCore.add(waterSurface);

    // 8 Brass Perimeter Jet Nozzles around inner rim
    const nozzleGeo = new THREE.CylinderGeometry(0.045, 0.065, 0.22, 8);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const nx = Math.cos(a) * 2.74;
      const nz = Math.sin(a) * 2.74;
      const nozzle = new THREE.Mesh(nozzleGeo, brassMat);
      nozzle.position.set(nx, 0.6, nz);
      nozzle.lookAt(0, 1.45, 0);
      nozzle.rotateX(Math.PI / 2);
      fountainCore.add(nozzle);

      // Curved Parabolic Water Arc from perimeter nozzle into central column
      const arcCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(nx, 0.66, nz),
        new THREE.Vector3(nx * 0.52, 1.85, nz * 0.52),
        new THREE.Vector3(nx * 0.18, 0.62, nz * 0.18)
      );
      const arcGeo = new THREE.TubeGeometry(arcCurve, 16, 0.032, 6, false);
      const arcMesh = new THREE.Mesh(arcGeo, jetWaterMat);
      fountainCore.add(arcMesh);
    }
  }

  // 2. Sculpted Multi-Tier Pedestal + Two Scalloped Lathe Bowls + Gilded Brass Finial
  const tierBaseY = includeOuterBasin ? 0.28 : 0.42;
  const pedestalProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.76, 0.0),
    new THREE.Vector2(0.72, 0.22),
    new THREE.Vector2(0.46, 0.42),
    new THREE.Vector2(0.36, 0.96),
    new THREE.Vector2(0.56, 1.12),
    new THREE.Vector2(1.42, 1.24),
    new THREE.Vector2(1.52, 1.42),
    new THREE.Vector2(1.36, 1.44),
    new THREE.Vector2(1.22, 1.28),
    new THREE.Vector2(0.32, 1.24),
    new THREE.Vector2(0.24, 1.98),
    new THREE.Vector2(0.42, 2.08),
    new THREE.Vector2(0.92, 2.18),
    new THREE.Vector2(0.98, 2.32),
    new THREE.Vector2(0.84, 2.34),
    new THREE.Vector2(0.72, 2.2),
    new THREE.Vector2(0.22, 2.16),
    new THREE.Vector2(0.14, 2.52),
    new THREE.Vector2(0.0, 2.58),
  ];
  const pedestalGeo = new THREE.LatheGeometry(pedestalProfile, 24);
  const pedestalMesh = new THREE.Mesh(pedestalGeo, carvedTrimMat);
  pedestalMesh.position.y = tierBaseY;
  pedestalMesh.castShadow = true;
  pedestalMesh.receiveShadow = true;
  fountainCore.add(pedestalMesh);

  // Brass Crown Nozzle & Collar Rings
  const brassFinial = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 0.34, 12), brassMat);
  brassFinial.position.y = tierBaseY + 2.66;
  const midBrassRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 8, 20), brassMat);
  midBrassRing.rotation.x = Math.PI / 2;
  midBrassRing.position.y = tierBaseY + 1.18;
  fountainCore.add(brassFinial, midBrassRing);

  // Translucent Water Pools Inside Mid & Upper Bowls
  const midBowlWater = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.2, 0.06, 22), waterMat);
  midBowlWater.position.y = tierBaseY + 1.38;
  const topBowlWater = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.72, 0.06, 18), waterMat);
  topBowlWater.position.y = tierBaseY + 2.28;
  fountainCore.add(midBowlWater, topBowlWater);

  // Overflowing Translucent Water Curtain Sheets cascading off Bowl Lips
  const upperCurtain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.89, 1.08, 0.92, 20, 1, true),
    jetWaterMat
  );
  upperCurtain.position.y = tierBaseY + 1.84;
  const lowerCurtain = new THREE.Mesh(
    new THREE.CylinderGeometry(1.44, 1.72, 1.12, 24, 1, true),
    jetWaterMat
  );
  lowerCurtain.position.y = tierBaseY + 0.86;
  fountainCore.add(upperCurtain, lowerCurtain);

  // 6 Upper Bowl Spout Arcs cascading gracefully down to the Main Pool
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(Math.cos(a) * 0.85, tierBaseY + 2.28, Math.sin(a) * 0.85),
      new THREE.Vector3(Math.cos(a) * 1.65, tierBaseY + 2.38, Math.sin(a) * 1.65),
      new THREE.Vector3(Math.cos(a) * 2.15, tierBaseY + 0.34, Math.sin(a) * 2.15)
    );
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.028, 6, false), jetWaterMat);
    fountainCore.add(tube);
  }

  // Central Frothy Vertical Geyser Column + Crown Spray Cone
  const geyserColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.08, 1.35, 12, 1, true), foamMat);
  geyserColumn.position.y = tierBaseY + 3.38;
  const crownCone = new THREE.Mesh(new THREE.ConeGeometry(0.54, 1.15, 14, 1, true), jetWaterMat);
  crownCone.rotation.x = Math.PI;
  crownCone.position.y = tierBaseY + 3.25;
  fountainCore.add(geyserColumn, crownCone);

  // Submerged Glowing LED Uplight Collar + Optional Local Aqua PointLight
  const submergedLed = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.055, 8, 28), ledRingMat);
  submergedLed.rotation.x = Math.PI / 2;
  submergedLed.position.y = tierBaseY + 0.32;
  fountainCore.add(submergedLed);

  let fountainLight: THREE.PointLight | null = null;
  if (enablePointLight) {
    fountainLight = new THREE.PointLight(0x38bdf8, 3.2, 12, 1.6);
    fountainLight.position.set(0, 1.5, 0);
    fountainCore.add(fountainLight);
  }

  // 3. Expanding Concentric Pool Ripple Rings
  const rippleRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
  for (let r = 0; r < 3; r += 1) {
    const rMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rMesh = new THREE.Mesh(new THREE.RingGeometry(0.85, 0.94, 28), rMat);
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.y = tierBaseY + 0.31;
    fountainCore.add(rMesh);
    rippleRings.push({ mesh: rMesh, mat: rMat, phase: r / 3 });
  }

  // 4. InstancedMesh Ballistic Water Droplets (100 particles, zero GC in tick)
  const dropCount = 100;
  const dropGeo = new THREE.SphereGeometry(0.055, 6, 5);
  const dropMat = new THREE.MeshBasicMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.85,
  });
  const dropInst = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  dropInst.frustumCulled = false;

  const droplets: DropletParticle[] = [];
  for (let i = 0; i < dropCount; i += 1) {
    const isApexJet = i < 55;
    const angle = (i / (isApexJet ? 55 : 45)) * Math.PI * 2 + (i % 5) * 0.21;
    if (isApexJet) {
      droplets.push({
        angle,
        speedXZ: 0.65 + (i % 7) * 0.14,
        speedY: 3.1 + (i % 4) * 0.38,
        startY: tierBaseY + 2.82,
        startR: 0.08,
        phase: (i * 0.137) % 1,
        duration: 1.05 + (i % 3) * 0.14,
        scale: 0.8 + (i % 4) * 0.2,
      });
    } else {
      droplets.push({
        angle,
        speedXZ: 1.05 + (i % 5) * 0.16,
        speedY: 1.55 + (i % 3) * 0.28,
        startY: tierBaseY + 2.28,
        startR: 0.88,
        phase: (i * 0.193) % 1,
        duration: 0.9 + (i % 4) * 0.12,
        scale: 0.72 + (i % 3) * 0.18,
      });
    }
  }
  fountainCore.add(dropInst);

  // 5. Optional Framing Stone & Teak Benches + Ornate Plaza Globe Lanterns
  if (includePlazaFurniture) {
    const teakMat = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.78 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.36, metalness: 0.75 });
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.6,
    });

    [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ba) => {
      const bench = new THREE.Group();
      bench.position.set(Math.cos(ba) * 4.35, 0, Math.sin(ba) * 4.35);
      bench.rotation.y = -ba + Math.PI / 2;

      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.62), teakMat);
      seat.position.y = 0.44;
      seat.castShadow = true;
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.44, 0.08), teakMat);
      back.position.set(0, 0.7, -0.26);
      back.rotation.x = -0.14;
      [-0.78, 0.78].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 0.56), ironMat);
        leg.position.set(lx, 0.22, 0);
        bench.add(leg);
      });
      bench.add(seat, back);
      root.add(bench);
    });

    [Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.75, -Math.PI * 0.25].forEach((la) => {
      const lx = Math.cos(la) * 4.45;
      const lz = Math.sin(la) * 4.45;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, 2.75, 8), ironMat);
      post.position.set(lx, 1.38, lz);
      post.castShadow = true;
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), lampMat);
      globe.position.set(lx, 2.86, lz);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 8), ironMat);
      cap.position.set(lx, 3.04, lz);
      root.add(post, globe, cap);
    });
  }

  const gravity = 7.4;

  const update = (elapsed: number, nightFactor = 0.35) => {
    const pulse = 0.94 + Math.sin(elapsed * 5.8) * 0.11;
    geyserColumn.scale.set(1, pulse, 1);
    crownCone.scale.set(0.96 + Math.sin(elapsed * 4.2) * 0.08, pulse, 0.96 + Math.cos(elapsed * 4.2) * 0.08);

    upperCurtain.material.opacity = 0.62 + Math.sin(elapsed * 7.2) * 0.12;
    ledRingMat.emissiveIntensity = 0.55 + nightFactor * 2.1 + Math.sin(elapsed * 2.4) * 0.22;
    if (fountainLight) {
      fountainLight.intensity = 1.2 + nightFactor * 5.2 + Math.sin(elapsed * 3.1) * 0.35;
    }

    // Expanding pool surface ripples
    for (let i = 0; i < rippleRings.length; i += 1) {
      const rp = rippleRings[i];
      const u = (elapsed * 0.55 + rp.phase) % 1;
      const s = 0.65 + u * 2.25;
      rp.mesh.scale.set(s, s, 1);
      rp.mat.opacity = (1 - u) * 0.55;
    }

    // Ballistic gravity-arcing droplet particles
    for (let i = 0; i < droplets.length; i += 1) {
      const d = droplets[i];
      const u = (elapsed / d.duration + d.phase) % 1;
      const t = u * d.duration;
      const r = d.startR + d.speedXZ * t;
      const px = Math.cos(d.angle) * r;
      const pz = Math.sin(d.angle) * r;
      const py = d.startY + d.speedY * t - 0.5 * gravity * t * t;

      if (py < tierBaseY + 0.25) {
        _dropDummy.scale.setScalar(0.001);
      } else {
        const stretch = 1 + Math.min(1.3, Math.abs(d.speedY - gravity * t) * 0.22);
        _dropDummy.position.set(px, py, pz);
        _dropDummy.rotation.set(0, -d.angle, 0);
        _dropDummy.scale.set(d.scale, d.scale * stretch, d.scale);
      }
      _dropDummy.updateMatrix();
      dropInst.setMatrixAt(i, _dropDummy.matrix);
    }
    dropInst.instanceMatrix.needsUpdate = true;
  };

  return { group: root, update };
}
