import * as THREE from 'three';
import { CityTexturePack } from './cityTextures';
import { getDrivableRoadElevation } from './cityTypes';

export interface AnimatedBoat {
  group: THREE.Group;
  baseX: number;
  baseZ: number;
  driftAmp: number;
  driftSpeed: number;
  phase: number;
}

export interface SkyAndOceanResult {
  group: THREE.Group;
  oceanMesh: THREE.Mesh;
  foamMesh: THREE.Mesh;
  skyMesh: THREE.Mesh;
  skyMat: THREE.ShaderMaterial;
  waterMat: THREE.MeshPhysicalMaterial;
  bollardLampMat: THREE.MeshStandardMaterial;
  boats: AnimatedBoat[];
  waterfallMists: THREE.Mesh[];
  updateWaterfalls: (elapsed: number, nightFactor?: number) => void;
}

function distToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq === 0) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

function distToMountainRoad(x: number, worldZ: number): number {
  const dSpine = distToSegment(x, worldZ, 0, -64, 0, -135);
  const dLowerLoop = distToSegment(x, worldZ, -26, -115, 26, -115);
  const dUpperOverlook = distToSegment(x, worldZ, -26, -135, 26, -135);
  const dWestSwitch = distToSegment(x, worldZ, -26, -115, -26, -135);
  const dEastSwitch = distToSegment(x, worldZ, 26, -115, 26, -135);
  // Also carve flat terrace for Experience Landmark (Horizon Tech Plaza) & Waterfall Parking Bay
  const dxPlaza = Math.max(0, Math.max(-19.5 - x, x - -7.0));
  const dzPlaza = Math.max(0, Math.max(-151.0 - worldZ, worldZ - -137.5));
  const dPlaza = Math.hypot(dxPlaza, dzPlaza) + 4.0;
  return Math.min(dSpine, dLowerLoop, dUpperOverlook, dWestSwitch, dEastSwitch, dPlaza);
}

function buildSahyadriRange(textures: CityTexturePack, isNorthRange = true): THREE.Mesh {
  // Western Ghats / Sahyadri Mountains: Stepped Deccan basalt cliff plateaus & lush monsoon slopes
  const geo = new THREE.PlaneGeometry(480, 180, 160, 72);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cMoss = new THREE.Color(0x164e32); // Lush monsoon forest base
  const cSlope = new THREE.Color(0x286646); // Verdant Sahyadri ridge green
  const cBasalt = new THREE.Color(0x363d4a); // Steep dark Deccan basalt cliff face
  const cPlateau = new THREE.Color(0xc29e8d); // Golden sunset-lit flat tableland top
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const worldZ = z - 160; // When placed at z = -160

    // Front valley foot near worldZ = -93 (clear of Foothill Drive z=-89.5); tallest basalt cliffs behind worldZ = -146
    const frontFootMask = Math.min(1, Math.max(0, (67 - z) / 28));
    const backMask = Math.min(1, Math.max(0, (z + 88) / 36));
    const ridgeEnv = frontFootMask * backMask;

    // Broad organic ridge waves
    const baseNoise =
      28 +
      Math.sin(x * 0.032 + 0.4) * 14 +
      Math.cos(x * 0.075 - z * 0.04) * 9 +
      Math.sin(x * 0.16 + z * 0.11) * 3.5;

    const rawH = Math.max(0, baseNoise * ridgeEnv);

    // Sahyadri Stepped Basalt Terracing (flattens peaks into signature flat-topped fort mesas & ledges!)
    const stepSize = 11.5;
    const tier = Math.floor(rawH / stepSize);
    const frac = (rawH % stepSize) / stepSize;
    const terracedFrac = frac < 0.35 ? frac * 2.1 : 0.735 + (frac - 0.35) * 0.41;
    let h = (tier + Math.min(1, terracedFrac)) * stepSize;

    // Cap flat tableland tops smoothly
    h = Math.min(h, 48);

    // Keep far-eastern coastal sea horizon clear (x > 64 slopes to sea)
    const eastCoastMask = x > 60 ? Math.max(0, 1 - (x - 60) / 52) : 1;
    h *= eastCoastMask;

    // Exact Road Corridor Clearance: Keep ALL Sahyadri Mountain Highway & Summit Loop roads 100% above terrain!
    let isRoadCutSlope = false;
    if (isNorthRange && worldZ <= -60 && worldZ >= -156 && Math.abs(x) <= 44) {
      const roadDist = distToMountainRoad(x, worldZ);
      const roadBedElev = Math.max(0, getDrivableRoadElevation(x, worldZ) - 0.55);
      if (roadDist <= 7.5) {
        // Strictly beneath the 9.4m road & shoulders (terrain mesh y = -0.3 so worldY <= roadY - 0.85)
        h = Math.min(h, roadBedElev);
        isRoadCutSlope = true;
      } else if (roadDist < 17.5) {
        const u = (roadDist - 7.5) / 10.0;
        const smoothU = u * u * (3 - 2 * u);
        h = roadBedElev + (h - roadBedElev) * smoothU;
        if (u < 0.45) isRoadCutSlope = true;
      }
    }

    pos.setY(i, h);

    // Color by elevation + basalt cliff steepness
    const normH = Math.min(1, h / 44);
    if (isRoadCutSlope) {
      tmp.copy(cBasalt);
    } else if (normH < 0.28) {
      tmp.lerpColors(cMoss, cSlope, normH / 0.28);
    } else if (frac < 0.38 && normH < 0.85) {
      tmp.copy(cBasalt); // Exposed dark Deccan basalt cliff step!
    } else if (normH < 0.78) {
      tmp.lerpColors(cSlope, cBasalt, (normH - 0.28) / 0.5);
    } else {
      tmp.lerpColors(cBasalt, cPlateau, (normH - 0.78) / 0.22);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mountainNormal = textures.concreteNormal.clone();
  mountainNormal.repeat.set(28, 12);
  mountainNormal.needsUpdate = true;

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.04,
    normalMap: mountainNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    flatShading: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -0.3, -160);
  mesh.receiveShadow = true;
  return mesh;
}

const _wfDropDummy = new THREE.Object3D();

function buildWaterfallCascade(
  x: number,
  z: number,
  width: number,
  height: number,
  baseY: number,
  textures: CityTexturePack
): {
  group: THREE.Group;
  mist: THREE.Mesh;
  update: (elapsed: number, nightFactor: number) => void;
} {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);

  // 1. Stepped Wet Basalt Cliff Gorge + Rock Overhang Ledges + Mossy Boulders
  const wetRockMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.24,
    metalness: 0.14,
    flatShading: true,
  });
  const mossRockMat = new THREE.MeshStandardMaterial({
    color: 0x1b4332,
    roughness: 0.78,
    metalness: 0.04,
    flatShading: true,
  });

  const mainChute = new THREE.Mesh(new THREE.BoxGeometry(width + 3.8, height + 4.5, 4.2), wetRockMat);
  mainChute.position.set(0, height / 2 - 1.2, -2.0);
  mainChute.receiveShadow = true;
  g.add(mainChute);

  // Flanking irregular wet cliff buttresses framing the gorge
  [-1, 1].forEach((side) => {
    const buttress = new THREE.Mesh(
      new THREE.CylinderGeometry(width * 0.38, width * 0.54, height + 3.5, 7),
      wetRockMat
    );
    buttress.position.set(side * (width * 0.68), height * 0.48, -0.7);
    buttress.rotation.y = side * 0.6;
    buttress.castShadow = true;
    g.add(buttress);

    const mossShelf = new THREE.Mesh(new THREE.DodecahedronGeometry(width * 0.34, 0), mossRockMat);
    mossShelf.scale.set(1.2, 0.7, 1.0);
    mossShelf.position.set(side * (width * 0.62), height * 0.62, 0.4);
    g.add(mossShelf);
  });

  // Mid-cliff basalt ledge shelf breaking the waterfall into upper & lower cascades
  const midLedge = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, 1.45, 2.2), wetRockMat);
  midLedge.position.set(0, height * 0.48, 0.75);
  midLedge.rotation.z = 0.06;
  g.add(midLedge);

  // Upper cliff headwater river channel curving over the lip
  const riverMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    emissive: 0x0369a1,
    emissiveIntensity: 0.25,
    roughness: 0.08,
    clearcoat: 1.0,
    normalMap: textures.waterNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
  });
  const headStream = new THREE.Mesh(new THREE.BoxGeometry(width * 0.9, 0.35, 6.2), riverMat);
  headStream.position.set(0, height + 0.1, -2.6);
  g.add(headStream);

  // 2. Multi-Layered Curving Whitewater Curtains (Primary Sheet + Forward Frothy Spray Veil + Side Rivulets)
  const primaryFallMat = new THREE.MeshStandardMaterial({
    map: textures.waterfallTex,
    emissiveMap: textures.waterfallTex,
    emissive: new THREE.Color(0xbae6fd),
    emissiveIntensity: 0.58,
    transparent: true,
    opacity: 0.92,
    roughness: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const veilMat = new THREE.MeshStandardMaterial({
    map: textures.waterfallTex,
    emissiveMap: textures.waterfallTex,
    emissive: new THREE.Color(0xe0f2fe),
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.56,
    roughness: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const makeCascadeRibbon = (w: number, bulgeZ: number, shelfKick: number) => {
    const geo = new THREE.PlaneGeometry(w, height + 0.4, 8, 22);
    const rPos = geo.attributes.position;
    for (let i = 0; i < rPos.count; i += 1) {
      const rx = rPos.getX(i);
      const ry = rPos.getY(i);
      const normY = (height / 2 - ry) / height; // 0 top -> 1 bottom
      const crestCurve = Math.sin(Math.min(1, normY * 5.0) * Math.PI * 0.5) * 0.9;
      const ledgeKick = normY > 0.48 ? Math.sin(Math.min(1, (normY - 0.48) * 3.8) * Math.PI * 0.6) * shelfKick : 0;
      const organicRipple = Math.sin(normY * Math.PI * 4 + rx * 0.65) * 0.32;
      const forwardZ = crestCurve + normY * normY * bulgeZ + ledgeKick + organicRipple;
      rPos.setZ(i, forwardZ);
    }
    geo.computeVertexNormals();
    return geo;
  };

  const primaryRibbon = new THREE.Mesh(makeCascadeRibbon(width * 0.96, 3.8, 1.35), primaryFallMat);
  primaryRibbon.position.set(0, height / 2 + 0.08, 0.25);
  g.add(primaryRibbon);

  const forwardVeil = new THREE.Mesh(makeCascadeRibbon(width * 0.82, 4.7, 1.65), veilMat);
  forwardVeil.position.set(0.15, height / 2 + 0.04, 0.55);
  g.add(forwardVeil);

  // Side thin secondary rivulet cascading over flanking basalt rock
  const sideStream = new THREE.Mesh(makeCascadeRibbon(width * 0.26, 2.8, 0.95), veilMat);
  sideStream.position.set(-width * 0.52, height * 0.46, 0.15);
  sideStream.scale.set(1, 0.88, 1);
  g.add(sideStream);

  // Whitewater Foam Cushion at Mid-Ledge Impact Zone
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const midSplash = new THREE.Mesh(
    new THREE.SphereGeometry(width * 0.34, 12, 8),
    foamMat
  );
  midSplash.scale.set(1.5, 0.42, 0.85);
  midSplash.position.set(0, height * 0.51, 2.1);
  g.add(midSplash);

  // 3. Natural Boulder-Rimmed Turquoise Plunge Pool + Expanding Ripples
  const poolMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.22,
    roughness: 0.06,
    metalness: 0.22,
    clearcoat: 1.0,
    normalMap: textures.waterNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
  });
  const poolRadius = width * 1.65;
  const pool = new THREE.Mesh(new THREE.CircleGeometry(poolRadius, 28), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.18, 4.9);
  g.add(pool);

  // Ring of Natural Basalt & Mossy Plunge Boulders around Front Pool Perimeter
  for (let b = 0; b < 9; b += 1) {
    const ba = -Math.PI * 0.12 + (b / 8) * (Math.PI * 1.24);
    const br = poolRadius * (0.94 + (b % 3) * 0.09);
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.75 + (b % 3) * 0.34, 0),
      b % 3 === 0 ? mossRockMat : wetRockMat
    );
    rock.scale.set(1.2, 0.68, 1.05);
    rock.rotation.set(b * 0.4, b * 0.9, 0);
    rock.position.set(Math.cos(ba) * br, 0.26, 4.9 + Math.sin(ba) * br);
    g.add(rock);
  }

  // Animated Churning Mist Ring + 2 Expanding Pool Ripple Rings
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });
  const mist = new THREE.Mesh(new THREE.RingGeometry(width * 0.38, width * 1.15, 24), mistMat);
  mist.rotation.x = -Math.PI / 2;
  mist.position.set(0, 0.36, 4.4);
  g.add(mist);

  const poolRipples: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
  for (let r = 0; r < 2; r += 1) {
    const rMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rMesh = new THREE.Mesh(new THREE.RingGeometry(width * 0.5, width * 0.62, 26), rMat);
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.set(0, 0.24, 4.8);
    g.add(rMesh);
    poolRipples.push({ mesh: rMesh, mat: rMat, phase: r * 0.5 });
  }

  // Soft Billowing Vapor Mist Clouds at Cliff Foot
  const mistPuffs: { mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; phase: number }[] = [];
  const puffMat = new THREE.MeshBasicMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  for (let p = 0; p < 5; p += 1) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(width * (0.28 + (p % 2) * 0.08), 10, 8), puffMat);
    const px = ((p - 2) / 2) * (width * 0.42);
    const py = 1.2 + (p % 2) * 0.65;
    const pz = 4.2 + (p % 3) * 0.5;
    puff.scale.set(1.5, 0.72, 1.1);
    puff.position.set(px, py, pz);
    g.add(puff);
    mistPuffs.push({ mesh: puff, baseX: px, baseY: py, baseZ: pz, phase: p * 1.25 });
  }

  // 4. InstancedMesh Plunge-Pool Spray Droplets (32 particles)
  const dropCount = 32;
  const dropGeo = new THREE.SphereGeometry(0.11, 5, 5);
  const dropMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.8,
  });
  const dropInst = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  dropInst.frustumCulled = false;
  g.add(dropInst);

  const update = (elapsed: number, nightFactor: number) => {
    primaryFallMat.emissiveIntensity = 0.45 + (1 - nightFactor) * 0.25 + nightFactor * 0.45;
    veilMat.emissiveIntensity = 0.52 + nightFactor * 0.48;
    midSplash.scale.set(1.45 + Math.sin(elapsed * 5.2) * 0.14, 0.42 + Math.cos(elapsed * 6.4) * 0.08, 0.85);

    for (let i = 0; i < poolRipples.length; i += 1) {
      const rp = poolRipples[i];
      const u = (elapsed * 0.42 + rp.phase) % 1;
      const sc = 0.7 + u * 1.65;
      rp.mesh.scale.set(sc, sc, 1);
      rp.mat.opacity = (1 - u) * 0.48;
    }

    for (let p = 0; p < mistPuffs.length; p += 1) {
      const mp = mistPuffs[p];
      const u = (elapsed * 0.35 + mp.phase) % 1;
      mp.mesh.position.set(
        mp.baseX + Math.sin(elapsed * 1.2 + mp.phase) * 0.55,
        mp.baseY + u * 2.1,
        mp.baseZ + u * 1.1
      );
      const sc = 0.85 + u * 0.65;
      mp.mesh.scale.set(1.4 * sc, 0.72 * sc, 1.1 * sc);
    }

    for (let d = 0; d < dropCount; d += 1) {
      const u = (elapsed * 0.95 + (d * 0.173) % 1) % 1;
      const t = u * 1.1;
      const spreadX = ((d % 7) - 3) * (width * 0.16);
      const vx = ((d % 5) - 2) * 0.85;
      const vz = 1.4 + (d % 4) * 0.75;
      const vy = 4.6 + (d % 3) * 0.95;
      const py = 0.45 + vy * t - 0.5 * 8.4 * t * t;
      if (py < 0.22) {
        _wfDropDummy.scale.setScalar(0.001);
      } else {
        _wfDropDummy.position.set(spreadX + vx * t, py, 4.1 + vz * t);
        _wfDropDummy.scale.setScalar(0.8 + (d % 3) * 0.25);
      }
      _wfDropDummy.updateMatrix();
      dropInst.setMatrixAt(d, _wfDropDummy.matrix);
    }
    dropInst.instanceMatrix.needsUpdate = true;
  };

  return { group: g, mist, update };
}

function createHullShape(halfBeam: number, sternZ: number, bowZ: number, shoulderZ: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, bowZ);
  s.quadraticCurveTo(halfBeam * 0.72, bowZ * 0.55, halfBeam, shoulderZ);
  s.lineTo(halfBeam * 0.88, sternZ + 0.6);
  s.quadraticCurveTo(halfBeam * 0.78, sternZ, 0, sternZ);
  s.quadraticCurveTo(-halfBeam * 0.78, sternZ, -halfBeam * 0.88, sternZ + 0.6);
  s.lineTo(-halfBeam, shoulderZ);
  s.quadraticCurveTo(-halfBeam * 0.72, bowZ * 0.55, 0, bowZ);
  return s;
}

function buildRealisticSailboat(hullColor: number): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshPhysicalMaterial({
    color: hullColor,
    roughness: 0.16,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x9c7248, roughness: 0.72 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.9 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.82,
  });
  const sailMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.45,
    sheen: 0.6,
    side: THREE.DoubleSide,
  });

  // Sculpted fiberglass hull via ExtrudeGeometry rotated horizontally
  const hullShape = createHullShape(1.15, -3.2, 3.6, 0.35);
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.92,
    bevelEnabled: true,
    bevelThickness: 0.22,
    bevelSize: 0.14,
    bevelSegments: 3,
  });
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.y = 0.76;
  hull.castShadow = true;
  g.add(hull);

  // Crisp waterline boot stripe + teak flush deck
  const stripeGeo = new THREE.ExtrudeGeometry(createHullShape(1.17, -3.15, 3.55, 0.35), {
    depth: 0.12,
    bevelEnabled: false,
  });
  stripeGeo.rotateX(Math.PI / 2);
  const bootStripe = new THREE.Mesh(stripeGeo, bootMat);
  bootStripe.position.y = 0.36;
  g.add(bootStripe);

  const deckGeo = new THREE.ExtrudeGeometry(createHullShape(1.02, -3.05, 3.35, 0.35), {
    depth: 0.08,
    bevelEnabled: false,
  });
  deckGeo.rotateX(Math.PI / 2);
  const deck = new THREE.Mesh(deckGeo, teakMat);
  deck.position.y = 0.84;
  g.add(deck);

  // Coachroof saloon + panoramic portlight strip + cockpit bench
  const coachroof = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.48, 2.55), bootMat);
  coachroof.position.set(0, 1.06, 0.15);
  coachroof.castShadow = true;
  const coachGlass = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 1.85), glassMat);
  coachGlass.position.set(0, 1.08, 0.25);
  const helmWheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 6, 16), chromeMat);
  helmWheel.position.set(0, 1.18, -2.15);
  g.add(coachroof, coachGlass, helmWheel);

  // Bow pulpit + safety stanchions along deck rails
  const pulpit = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 6, 12, Math.PI), chromeMat);
  pulpit.rotation.x = Math.PI / 2;
  pulpit.position.set(0, 1.05, 3.15);
  g.add(pulpit);

  // Aluminum mast, twin spreaders, boom, and standing rigging stays
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 6.4, 10), chromeMat);
  mast.position.set(0, 3.95, 0.35);
  mast.castShadow = true;
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 2.75, 8), chromeMat);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, 1.65, -1.02);
  const spreader1 = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.04, 0.05), chromeMat);
  spreader1.position.set(0, 3.8, 0.35);
  const spreader2 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.035, 0.045), chromeMat);
  spreader2.position.set(0, 5.2, 0.35);

  const forestay = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 6.75, 5), chromeMat);
  forestay.position.set(0, 3.95, 1.9);
  forestay.rotation.x = 0.48;
  const backstay = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 6.85, 5), chromeMat);
  backstay.position.set(0, 3.95, -1.35);
  backstay.rotation.x = -0.48;
  g.add(mast, boom, spreader1, spreader2, forestay, backstay);

  // Cambered 3D Mainsail (curved belly puffing in offshore wind)
  const mainGeo = new THREE.PlaneGeometry(2.55, 5.1, 10, 14);
  const mPos = mainGeo.attributes.position;
  for (let i = 0; i < mPos.count; i += 1) {
    const ux = (mPos.getX(i) + 1.275) / 2.55; // 0 = luff (mast), 1 = leech (aft)
    const uy = (mPos.getY(i) + 2.55) / 5.1;  // 0 = foot (boom), 1 = head
    // Taper into triangle at top
    const chord = 2.55 * (1 - uy * 0.88);
    const localZ = 0.35 - ux * chord;
    const localY = 1.7 + uy * 5.25;
    const belly = Math.sin(ux * Math.PI) * Math.sin((0.15 + uy * 0.85) * Math.PI) * 0.42;
    mPos.setXYZ(i, belly, localY, localZ);
  }
  mainGeo.computeVertexNormals();
  const mainSail = new THREE.Mesh(mainGeo, sailMat);
  mainSail.castShadow = true;
  g.add(mainSail);

  // Cambered 3D Jib Foresail
  const jibGeo = new THREE.PlaneGeometry(2.7, 5.3, 8, 12);
  const jPos = jibGeo.attributes.position;
  for (let i = 0; i < jPos.count; i += 1) {
    const ux = (jPos.getX(i) + 1.35) / 2.7; // 0 = forestay, 1 = clew
    const uy = (jPos.getY(i) + 2.65) / 5.3; // 0 = foot, 1 = head
    const stayZ = THREE.MathUtils.lerp(3.35, 0.38, uy);
    const aftZ = stayZ - ux * 2.45 * (1 - uy * 0.92);
    const localY = 1.35 + uy * 5.45;
    const belly = Math.sin(ux * Math.PI) * (1 - uy * 0.65) * 0.36;
    jPos.setXYZ(i, belly * 1.15, localY, aftZ);
  }
  jibGeo.computeVertexNormals();
  const jibSail = new THREE.Mesh(jibGeo, sailMat);
  g.add(jibSail);

  // Subtle trailing water wake V
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const wakeGeo = new THREE.RingGeometry(1.1, 1.65, 20);
  wakeGeo.rotateX(-Math.PI / 2);
  wakeGeo.scale(1.1, 1, 2.4);
  const wake = new THREE.Mesh(wakeGeo, wakeMat);
  wake.position.set(0, 0.06, -1.6);
  g.add(wake);

  return g;
}

function buildLuxuryYacht(stripeColor: number): THREE.Group {
  const g = new THREE.Group();
  const pearlMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const hullAccentMat = new THREE.MeshPhysicalMaterial({
    color: stripeColor,
    roughness: 0.18,
    metalness: 0.42,
    clearcoat: 1.0,
  });
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x9c7248, roughness: 0.68 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b132b,
    roughness: 0.06,
    metalness: 0.35,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.92 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 });

  // Sculpted planing V-hull (8.8m long)
  const hullGeo = new THREE.ExtrudeGeometry(createHullShape(1.65, -4.1, 4.7, 0.45), {
    depth: 1.15,
    bevelEnabled: true,
    bevelThickness: 0.24,
    bevelSize: 0.16,
    bevelSegments: 3,
  });
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, pearlMat);
  hull.position.y = 0.95;
  hull.castShadow = true;
  g.add(hull);

  // Metallic sheer accent stripe + navy waterline
  const stripeGeo = new THREE.ExtrudeGeometry(createHullShape(1.68, -4.05, 4.65, 0.45), {
    depth: 0.22,
    bevelEnabled: false,
  });
  stripeGeo.rotateX(Math.PI / 2);
  const stripe = new THREE.Mesh(stripeGeo, hullAccentMat);
  stripe.position.y = 0.72;
  g.add(stripe);

  // Teak aft swim platform + foredeck sunpad
  const swimPlatform = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.14, 1.15), teakMat);
  swimPlatform.position.set(0, 0.48, -4.45);
  const aftDeck = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.1, 2.3), teakMat);
  aftDeck.position.set(0, 1.05, -2.75);
  const forePad = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 2.15), cushionMat);
  forePad.position.set(0, 1.12, 2.25);
  g.add(swimPlatform, aftDeck, forePad);

  // Curved Saloon Cabin + Wrap-around Tinted Panoramic Windshield
  const saloonBase = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.95, 3.65), pearlMat);
  saloonBase.position.set(0, 1.52, -0.35);
  saloonBase.castShadow = true;
  const saloonGlass = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.52, 3.35), glassMat);
  saloonGlass.position.set(0, 1.62, -0.25);
  g.add(saloonBase, saloonGlass);

  // Upper Flybridge Deck + Swept Radar Arch + Dual Sat Domes
  const flyDeck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 2.8), pearlMat);
  flyDeck.position.set(0, 2.08, -0.55);
  const flyWindscreen = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.36, 0.6), glassMat);
  flyWindscreen.position.set(0, 2.3, 0.45);
  flyWindscreen.rotation.x = -0.4;
  const flyLounger = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 1.35), cushionMat);
  flyLounger.position.set(0, 2.24, -1.05);
  const radarArch = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.085, 8, 16, Math.PI),
    pearlMat
  );
  radarArch.position.set(0, 2.1, -1.35);
  const satDomeL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), pearlMat);
  satDomeL.position.set(-0.48, 3.22, -1.35);
  const satDomeR = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), pearlMat);
  satDomeR.position.set(0.48, 3.22, -1.35);
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.09, 0.16), chromeMat);
  radarBar.position.set(0, 3.28, -1.35);
  g.add(flyDeck, flyWindscreen, flyLounger, radarArch, satDomeL, satDomeR, radarBar);

  // Subtle trailing wake foam behind stern
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const wakeMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.8), wakeMat);
  wakeMesh.rotation.x = -Math.PI / 2;
  wakeMesh.position.set(0, 0.05, -6.5);
  g.add(wakeMesh);

  return g;
}

export function buildRealisticSkyAndOcean(textures: CityTexturePack): SkyAndOceanResult {
  const group = new THREE.Group();
  const boats: AnimatedBoat[] = [];
  const waterfallMists: THREE.Mesh[] = [];

  // 1. Dynamic Atmospheric Sky Dome with Procedural Drifting Clouds + Stars (Morning -> Midday -> Sunset -> Night)
  const skyGeo = new THREE.SphereGeometry(360, 36, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.75, 0.36, -0.35).normalize() },
      uTimeOfDay: { value: 0.0 },
      uElapsed: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldDir;
      uniform vec3 uSunDir;
      uniform float uTimeOfDay;
      uniform float uElapsed;

      float hashStar(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float hash2(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash2(i);
        float b = hash2(i + vec2(1.0, 0.0));
        float c = hash2(i + vec2(0.0, 1.0));
        float d = hash2(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbmCloud(vec2 p) {
        float val = 0.0;
        float amp = 0.52;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          val += amp * vnoise(p);
          p = rot * p * 2.05 + vec2(11.3, 7.1);
          amp *= 0.5;
        }
        return val;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -0.1, 1.0);
        float cyc = fract(uTimeOfDay);

        // Seamless Periodic 24-Hour Sky Loop:
        // 0.00 Morning -> 0.28 Midday -> 0.55 Golden Sunset -> 0.78..0.86 Vice Night -> 0.94 Dawn -> 1.00 Morning
        vec3 mHoriz = vec3(0.99, 0.88, 0.72);
        vec3 mMid   = vec3(0.45, 0.76, 0.98);
        vec3 mZen   = vec3(0.14, 0.38, 0.82);

        vec3 dHoriz = vec3(0.72, 0.90, 0.99);
        vec3 dMid   = vec3(0.24, 0.64, 0.96);
        vec3 dZen   = vec3(0.06, 0.28, 0.68);

        vec3 sHoriz = vec3(0.96, 0.46, 0.36);
        vec3 sMid   = vec3(0.45, 0.19, 0.46);
        vec3 sZen   = vec3(0.05, 0.08, 0.18);

        vec3 nHoriz = vec3(0.14, 0.11, 0.28);
        vec3 nMid   = vec3(0.04, 0.06, 0.16);
        vec3 nZen   = vec3(0.015, 0.02, 0.06);

        vec3 wHoriz = vec3(0.94, 0.62, 0.56); // Dawn sunrise peach-rose
        vec3 wMid   = vec3(0.38, 0.44, 0.74);
        vec3 wZen   = vec3(0.09, 0.18, 0.42);

        vec3 horizonColor;
        vec3 midSkyColor;
        vec3 zenithColor;

        if (cyc < 0.28) {
          float k = smoothstep(0.0, 0.28, cyc);
          horizonColor = mix(mHoriz, dHoriz, k);
          midSkyColor  = mix(mMid, dMid, k);
          zenithColor  = mix(mZen, dZen, k);
        } else if (cyc < 0.56) {
          float k = smoothstep(0.28, 0.56, cyc);
          horizonColor = mix(dHoriz, sHoriz, k);
          midSkyColor  = mix(dMid, sMid, k);
          zenithColor  = mix(dZen, sZen, k);
        } else if (cyc < 0.76) {
          float k = smoothstep(0.56, 0.76, cyc);
          horizonColor = mix(sHoriz, nHoriz, k);
          midSkyColor  = mix(sMid, nMid, k);
          zenithColor  = mix(sZen, nZen, k);
        } else if (cyc < 0.87) {
          horizonColor = nHoriz;
          midSkyColor  = nMid;
          zenithColor  = nZen;
        } else if (cyc < 0.94) {
          float k = smoothstep(0.87, 0.94, cyc);
          horizonColor = mix(nHoriz, wHoriz, k);
          midSkyColor  = mix(nMid, wMid, k);
          zenithColor  = mix(nZen, wZen, k);
        } else {
          float k = smoothstep(0.94, 1.0, cyc);
          horizonColor = mix(wHoriz, mHoriz, k);
          midSkyColor  = mix(wMid, mMid, k);
          zenithColor  = mix(wZen, mZen, k);
        }

        vec3 col = mix(horizonColor, midSkyColor, smoothstep(0.0, 0.24, h));
        col = mix(col, zenithColor, smoothstep(0.18, 0.72, h));

        // Sun / Moon disc & Mie atmospheric halo
        float sunAmt = max(dot(dir, uSunDir), 0.0);
        float nightMask = smoothstep(0.64, 0.78, cyc) * (1.0 - smoothstep(0.86, 0.95, cyc));
        float sunsetMask = smoothstep(0.42, 0.56, cyc) * (1.0 - smoothstep(0.62, 0.75, cyc));
        vec3 glowCol = mix(vec3(1.0, 0.84, 0.56), vec3(0.68, 0.84, 1.0), nightMask);
        vec3 discCol = mix(vec3(1.0, 0.96, 0.84), vec3(0.92, 0.96, 1.0), nightMask);
        float glowStrength = mix(0.58, 0.25, nightMask);
        col += glowCol * pow(sunAmt, 10.0) * glowStrength;
        col += discCol * smoothstep(0.9968, 0.9993, sunAmt) * mix(1.35, 1.15, nightMask);

        // Starfield twinkling smoothly across night phase
        if (nightMask > 0.02 && h > 0.06) {
          vec3 starCell = floor(dir * 210.0);
          float starVal = hashStar(starCell);
          if (starVal > 0.992) {
            float bright = (starVal - 0.992) / 0.008;
            col += vec3(0.85, 0.92, 1.0) * bright * nightMask * smoothstep(0.06, 0.28, h) * 0.95;
          }
        }

        // Volumetric-look layered coastal clouds projected onto sky dome above horizon
        if (h > 0.03) {
          vec2 cloudUv = dir.xz / (h + 0.18) * 1.45 + vec2(uElapsed * 0.008, uElapsed * 0.004);
          float density = fbmCloud(cloudUv);
          float cloudAlpha = smoothstep(0.49, 0.76, density) * smoothstep(0.03, 0.20, h) * (1.0 - smoothstep(0.75, 0.98, h) * 0.3);

          // Self-shadow thickness & sunward silver-lining rim
          float thickness = fbmCloud(cloudUv + uSunDir.xz * 0.14);
          float lit = clamp((density - thickness) * 3.5 + 0.58, 0.2, 1.0);
          vec3 cloudBright = mix(vec3(0.99, 0.98, 0.96), vec3(1.0, 0.68, 0.54), sunsetMask * 0.85);
          cloudBright = mix(cloudBright, vec3(0.24, 0.30, 0.48), nightMask * 0.88);
          vec3 cloudShadow = mix(vec3(0.68, 0.76, 0.88), vec3(0.46, 0.26, 0.42), sunsetMask * 0.85);
          cloudShadow = mix(cloudShadow, vec3(0.08, 0.10, 0.20), nightMask * 0.9);
          vec3 cloudCol = mix(cloudShadow, cloudBright, lit) + glowCol * pow(sunAmt, 5.0) * 0.28 * (1.0 - nightMask);

          col = mix(col, cloudCol, cloudAlpha * mix(0.84, 0.42, nightMask));
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyMesh);

  // 2. Sahyadri Stepped Plateau Mountains (North & Far-West Western Ghats Ridge)
  const northSahyadri = buildSahyadriRange(textures, true);
  group.add(northSahyadri);

  const westSahyadri = buildSahyadriRange(textures, false);
  westSahyadri.rotation.y = Math.PI / 2;
  westSahyadri.position.set(-190, -0.3, 15);
  group.add(westSahyadri);

  // 3. Cascading Sahyadri Mountain Waterfalls Facing the Complete Mountain Summit Loop
  const waterfallUpdaters: ((elapsed: number, nightFactor: number) => void)[] = [];
  [
    { x: 0, z: -146, w: 7.4, h: 38, baseY: 5.4 }, // Grand Center Waterfall overlooking Summit Loop
    { x: -28, z: -144, w: 5.2, h: 34, baseY: 4.8 }, // Western Twin Cascade
    { x: 28, z: -144, w: 5.2, h: 34, baseY: 4.8 }, // Eastern Monsoon Cascade
  ].forEach((wf) => {
    const built = buildWaterfallCascade(wf.x, wf.z, wf.w, wf.h, wf.baseY, textures);
    group.add(built.group);
    waterfallMists.push(built.mist);
    waterfallUpdaters.push(built.update);
  });

  const updateWaterfalls = (elapsed: number, nightFactor = 0.35) => {
    for (let i = 0; i < waterfallUpdaters.length; i += 1) {
      waterfallUpdaters[i](elapsed, nightFactor);
    }
  };

  // 4. Expansive Turquoise-Blue Coastal Ocean (x > 88 & South z > 130) + Surf Foam
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x085f7d,
    roughness: 0.11,
    metalness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    normalMap: textures.waterNormal,
    normalScale: new THREE.Vector2(0.9, 0.9),
  });

  const oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(340, 560), waterMat);
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.set(256, -0.22, 0);
  group.add(oceanMesh);

  const southSea = new THREE.Mesh(new THREE.PlaneGeometry(520, 220), waterMat);
  southSea.rotation.x = -Math.PI / 2;
  southSea.position.set(80, -0.24, 246);
  group.add(southSea);

  const foamMat = new THREE.MeshBasicMaterial({
    map: textures.surfFoamTex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const foamMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 420), foamMat);
  foamMesh.rotation.x = -Math.PI / 2;
  foamMesh.position.set(87.2, -0.11, 0);
  group.add(foamMesh);

  // 5. Broad GTA 6 South Beach Sand + Wet Shoreline Tide Sheen + Split Boardwalk
  const sandMat = new THREE.MeshStandardMaterial({
    map: textures.sandAlbedo,
    normalMap: textures.sandNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.91,
    metalness: 0.02,
  });
  const beach = new THREE.Mesh(new THREE.PlaneGeometry(34, 420), sandMat);
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(73, -0.05, 0);
  beach.receiveShadow = true;
  group.add(beach);

  const wetShoreMat = new THREE.MeshPhysicalMaterial({
    color: 0xb08f5e,
    normalMap: textures.sandNormal,
    normalScale: new THREE.Vector2(0.3, 0.3),
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
  });
  const wetShore = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 420), wetShoreMat);
  wetShore.rotation.x = -Math.PI / 2;
  wetShore.position.set(86.4, -0.035, 0);
  wetShore.receiveShadow = true;
  group.add(wetShore);

  const southBeach = new THREE.Mesh(new THREE.PlaneGeometry(220, 24), sandMat);
  southBeach.rotation.x = -Math.PI / 2;
  southBeach.position.set(-8, -0.05, 129.5);
  southBeach.receiveShadow = true;
  group.add(southBeach);

  // Split Boardwalk & Seawall cleanly around Beach Access Road (z=-2.2..+6.2) AND Baseball Ground (z=72.5..103.5)
  const boardwalkMat = new THREE.MeshStandardMaterial({
    map: textures.boardwalkAlbedo,
    normalMap: textures.boardwalkNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.78,
    metalness: 0.05,
  });
  const bwNorth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 155), boardwalkMat);
  bwNorth.position.set(56.5, 0.12, -80);
  bwNorth.receiveShadow = true;

  const bwMid = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 66), boardwalkMat);
  bwMid.position.set(56.5, 0.12, 39.5);
  bwMid.receiveShadow = true;

  const bwFarSouth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 36), boardwalkMat);
  bwFarSouth.position.set(56.5, 0.12, 137.5);
  bwFarSouth.receiveShadow = true;
  group.add(bwNorth, bwMid, bwFarSouth);

  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(44, 0.28, 4.6), boardwalkMat);
  pierDeck.position.set(80, 0.42, 20);
  pierDeck.castShadow = true;
  group.add(pierDeck);

  const seawallMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 });
  const swNorth = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.42, 155), seawallMat);
  swNorth.position.set(59.3, 0.16, -80);
  const swMid = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.42, 66), seawallMat);
  swMid.position.set(59.3, 0.16, 39.5);
  const swFarSouth = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.42, 36), seawallMat);
  swFarSouth.position.set(59.3, 0.16, 137.5);
  group.add(swNorth, swMid, swFarSouth);

  // Promenade Bollard Lamps (skipping Beach Road z=-3.5..7.5, Baseball/Port z=71.5..104.5, and Port Boulevard z=110.5..119.5)
  const bollardZ: number[] = [];
  for (let z = -138; z <= 138; z += 5.0) {
    if (z > -3.5 && z < 7.5) continue;
    if (z > 71.5 && z < 104.5) continue;
    if (z > 110.5 && z < 119.5) continue;
    bollardZ.push(z);
  }
  const postGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.95, 8);
  const postMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.75 });
  const posts = new THREE.InstancedMesh(postGeo, postMat, bollardZ.length);

  const lampGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.6,
  });
  const postLamps = new THREE.InstancedMesh(lampGeo, lampMat, bollardZ.length);

  const dummy = new THREE.Object3D();
  bollardZ.forEach((z, i) => {
    dummy.position.set(58.9, 0.55, z);
    dummy.updateMatrix();
    posts.setMatrixAt(i, dummy.matrix);

    dummy.position.set(58.9, 1.06, z);
    dummy.updateMatrix();
    postLamps.setMatrixAt(i, dummy.matrix);
  });
  posts.instanceMatrix.needsUpdate = true;
  postLamps.instanceMatrix.needsUpdate = true;
  posts.computeBoundingSphere();
  postLamps.computeBoundingSphere();
  group.add(posts, postLamps);

  // Beach Lifeguard Tower (shifted slightly to z = -10 to frame the Beach Road turnaround cleanly)
  const lifeguard = new THREE.Group();
  lifeguard.position.set(71, 0, -10);
  const woodPostMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const hutMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.55 });
  [
    [-0.9, -0.9],
    [0.9, -0.9],
    [-0.9, 0.9],
    [0.9, 0.9],
  ].forEach(([lx, lz]) => {
    const stilt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), woodPostMat);
    stilt.position.set(lx, 1.1, lz);
    stilt.castShadow = true;
    lifeguard.add(stilt);
  });
  const hutDeck = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 2.8), woodPostMat);
  hutDeck.position.y = 2.2;
  const hutBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.7, 2.1), hutMat);
  hutBody.position.y = 3.1;
  hutBody.castShadow = true;
  const hutRoof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 0.85, 4), roofMat);
  hutRoof.rotation.y = Math.PI / 4;
  hutRoof.position.y = 4.35;
  lifeguard.add(hutDeck, hutBody, hutRoof);
  group.add(lifeguard);

  // Beach Umbrellas + Sun Loungers along Sand (leaving Beach Road z = -3..+8 open!)
  const umbrellaColors = [0xf43f5e, 0x06b6d4, 0xf59e0b, 0x10b981, 0xfb7185, 0x3b82f6];
  const loungerMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const poleUmbrellaMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5 });

  for (let b = 0; b < 12; b += 1) {
    const bz = -42 + b * 7.8;
    const bx = 66 + (b % 2) * 5.2;
    if (Math.abs(bz - 20) < 5 || (bz > -4 && bz < 8)) continue;

    const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.1, 6), poleUmbrellaMat);
    uPole.position.set(bx, 1.0, bz);
    const uCanopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.35, 0.5, 8),
      new THREE.MeshStandardMaterial({
        color: umbrellaColors[b % umbrellaColors.length],
        roughness: 0.6,
      })
    );
    uCanopy.position.set(bx, 2.05, bz);
    uCanopy.castShadow = true;

    const lounger = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 0.72), loungerMat);
    lounger.position.set(bx + 1.1, 0.12, bz);
    lounger.castShadow = true;
    group.add(uPole, uCanopy, lounger);
  }

  // Beach Volleyball Court (x = 76, z = 12)
  const vbNetMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const vbPole1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), poleUmbrellaMat);
  vbPole1.position.set(76, 1.2, 9.5);
  const vbPole2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), poleUmbrellaMat);
  vbPole2.position.set(76, 1.2, 15.5);
  const vbNet = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 1.0), vbNetMat);
  vbNet.rotation.y = Math.PI / 2;
  vbNet.position.set(76, 1.85, 12.5);
  group.add(vbPole1, vbPole2, vbNet);

  // 6. Realistic Offshore Luxury Motor Yachts & Cruising Sailboats
  const boatConfigs: {
    kind: 'yacht' | 'sailboat';
    x: number;
    z: number;
    color: number;
    rotY: number;
    amp: number;
    speed: number;
    phase: number;
  }[] = [
    { kind: 'yacht', x: 112, z: -12, color: 0x0ea5e9, rotY: 0.24, amp: 3.8, speed: 0.32, phase: 0 },
    { kind: 'sailboat', x: 124, z: -40, color: 0x0f172a, rotY: 0.35, amp: 4.4, speed: 0.25, phase: 1.5 },
    { kind: 'yacht', x: 120, z: 34, color: 0xf43f5e, rotY: -0.22, amp: 3.4, speed: 0.36, phase: 0.9 },
    { kind: 'sailboat', x: 110, z: 54, color: 0x1d4ed8, rotY: -0.3, amp: 3.1, speed: 0.29, phase: 2.3 },
  ];
  boatConfigs.forEach((cfg) => {
    const b =
      cfg.kind === 'yacht' ? buildLuxuryYacht(cfg.color) : buildRealisticSailboat(cfg.color);
    b.position.set(cfg.x, -0.18, cfg.z);
    b.rotation.y = cfg.rotY;
    group.add(b);
    boats.push({
      group: b,
      baseX: cfg.x,
      baseZ: cfg.z,
      driftAmp: cfg.amp,
      driftSpeed: cfg.speed,
      phase: cfg.phase,
    });
  });

  return {
    group,
    oceanMesh,
    foamMesh,
    skyMesh,
    skyMat,
    waterMat,
    bollardLampMat: lampMat,
    boats,
    waterfallMists,
    updateWaterfalls,
  };
}
