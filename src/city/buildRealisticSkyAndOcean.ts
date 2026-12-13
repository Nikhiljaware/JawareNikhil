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

function buildSahyadriRange(isNorthRange = true): THREE.Mesh {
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

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.04,
    flatShading: true,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -0.3, -160);
  mesh.receiveShadow = true;
  return mesh;
}

function buildWaterfallCascade(
  x: number,
  z: number,
  width: number,
  height: number,
  baseY: number,
  textures: CityTexturePack
): { group: THREE.Group; mist: THREE.Mesh } {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);

  // Dark wet basalt cliff chute behind the waterfall
  const chuteMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.28,
    metalness: 0.15,
  });
  const chute = new THREE.Mesh(new THREE.BoxGeometry(width + 3.2, height + 4, 3.6), chuteMat);
  chute.position.set(0, height / 2 - 1, -1.8);
  g.add(chute);

  // Primary Rushing Foam Ribbon (tilted slightly forward from cliff top to plunge pool)
  const fallMat = new THREE.MeshStandardMaterial({
    map: textures.waterfallTex,
    emissiveMap: textures.waterfallTex,
    emissive: new THREE.Color(0xbae6fd),
    emissiveIntensity: 0.7,
    transparent: true,
    opacity: 0.94,
    roughness: 0.2,
    side: THREE.DoubleSide,
  });

  const ribbonGeo = new THREE.PlaneGeometry(width, height, 4, 14);
  const rPos = ribbonGeo.attributes.position;
  for (let i = 0; i < rPos.count; i += 1) {
    const ry = rPos.getY(i);
    const normY = (height / 2 - ry) / height;
    const forwardZ = normY * normY * 4.2 + Math.sin(normY * Math.PI * 3) * 0.45;
    rPos.setZ(i, forwardZ);
  }
  ribbonGeo.computeVertexNormals();

  const ribbon = new THREE.Mesh(ribbonGeo, fallMat);
  ribbon.position.set(0, height / 2 + 0.1, 0.2);
  g.add(ribbon);

  // Shimmering Turquoise Plunge Pool at Cliff Base
  const poolMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
    normalMap: textures.waterNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
  });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(width * 1.45, 24), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.18, 4.6);
  g.add(pool);

  // Animated Spray / Mist Ring at Base of Falls
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const mist = new THREE.Mesh(new THREE.RingGeometry(width * 0.4, width * 1.18, 24), mistMat);
  mist.rotation.x = -Math.PI / 2;
  mist.position.set(0, 0.36, 4.0);
  g.add(mist);

  return { group: g, mist };
}

function buildSailboat(hullColor: number): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshPhysicalMaterial({
    color: hullColor,
    roughness: 0.25,
    clearcoat: 0.9,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x9c7a54, roughness: 0.72 });
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 5.0), hullMat);
  hull.position.y = 0.22;
  g.add(hull);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 4.1), woodMat);
  deck.position.y = 0.54;
  g.add(deck);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.46, 1.6), hullMat);
  cabin.position.set(0, 0.78, -0.3);
  g.add(cabin);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 4.6, 8), woodMat);
  mast.position.set(0, 2.8, 0.2);
  g.add(mast);

  const sailGeo = new THREE.BufferGeometry();
  const verts = new Float32Array([
    0, 1.0, 0.2,
    0, 4.8, 0.2,
    0, 1.0, -1.9,
  ]);
  sailGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  sailGeo.computeVertexNormals();
  const sail = new THREE.Mesh(sailGeo, sailMat);
  g.add(sail);

  return g;
}

export function buildRealisticSkyAndOcean(textures: CityTexturePack): SkyAndOceanResult {
  const group = new THREE.Group();
  const boats: AnimatedBoat[] = [];
  const waterfallMists: THREE.Mesh[] = [];

  // 1. Dynamic Atmospheric Sky Dome (Morning -> Sunny Midday -> Golden Sunset -> Starry Vice Night)
  const skyGeo = new THREE.SphereGeometry(360, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.75, 0.36, -0.35).normalize() },
      uTimeOfDay: { value: 0.0 },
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

      float hashStar(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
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

        // Sun / Moon disc & atmospheric halo (fades to moon across 0.70..0.90)
        float sunAmt = max(dot(dir, uSunDir), 0.0);
        float nightMask = smoothstep(0.64, 0.78, cyc) * (1.0 - smoothstep(0.86, 0.95, cyc));
        vec3 glowCol = mix(vec3(1.0, 0.84, 0.56), vec3(0.68, 0.84, 1.0), nightMask);
        vec3 discCol = mix(vec3(1.0, 0.96, 0.84), vec3(0.92, 0.96, 1.0), nightMask);
        float glowStrength = mix(0.55, 0.25, nightMask);
        col += glowCol * pow(sunAmt, 12.0) * glowStrength;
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

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyMesh);

  // 2. Sahyadri Stepped Plateau Mountains (North & Far-West Western Ghats Ridge)
  const northSahyadri = buildSahyadriRange(true);
  group.add(northSahyadri);

  const westSahyadri = buildSahyadriRange(false);
  westSahyadri.rotation.y = Math.PI / 2;
  westSahyadri.position.set(-190, -0.3, 15);
  group.add(westSahyadri);

  // 3. Cascading Sahyadri Mountain Waterfalls Facing the Complete Mountain Summit Loop
  [
    { x: 0, z: -146, w: 7.4, h: 38, baseY: 5.4 }, // Grand Center Waterfall overlooking Summit Loop
    { x: -28, z: -144, w: 5.2, h: 34, baseY: 4.8 }, // Western Twin Cascade
    { x: 28, z: -144, w: 5.2, h: 34, baseY: 4.8 }, // Eastern Monsoon Cascade
  ].forEach((wf) => {
    const built = buildWaterfallCascade(wf.x, wf.z, wf.w, wf.h, wf.baseY, textures);
    group.add(built.group);
    waterfallMists.push(built.mist);
  });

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
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const foamMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 420), foamMat);
  foamMesh.rotation.x = -Math.PI / 2;
  foamMesh.position.set(87.2, -0.14, 0);
  group.add(foamMesh);

  // 5. Broad GTA 6 South Beach Sand + Split Boardwalk (Southern beach south of Cricket Stadium road z = 114..138)
  const sandMat = new THREE.MeshStandardMaterial({
    color: 0xe4cca3,
    roughness: 0.93,
    metalness: 0.02,
  });
  const beach = new THREE.Mesh(new THREE.PlaneGeometry(34, 420), sandMat);
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(73, -0.05, 0);
  beach.receiveShadow = true;
  group.add(beach);

  const southBeach = new THREE.Mesh(new THREE.PlaneGeometry(220, 24), sandMat);
  southBeach.rotation.x = -Math.PI / 2;
  southBeach.position.set(-8, -0.05, 129.5);
  southBeach.receiveShadow = true;
  group.add(southBeach);

  // Split Boardwalk & Seawall cleanly around Beach Access Road (z=-2.2..+6.2) AND Baseball Ground (z=72.5..103.5)
  const boardwalkMat = new THREE.MeshStandardMaterial({
    map: textures.boardwalkAlbedo,
    roughness: 0.78,
    metalness: 0.05,
  });
  const bwNorth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 155), boardwalkMat);
  bwNorth.position.set(56.5, 0.12, -80);
  bwNorth.receiveShadow = true;

  const bwMid = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 66), boardwalkMat);
  bwMid.position.set(56.5, 0.12, 39.5);
  bwMid.receiveShadow = true;

  const bwFarSouth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 52), boardwalkMat);
  bwFarSouth.position.set(56.5, 0.12, 129.5);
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
  const swFarSouth = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.42, 52), seawallMat);
  swFarSouth.position.set(59.3, 0.16, 129.5);
  group.add(swNorth, swMid, swFarSouth);

  // Promenade Bollard Lamps (skipping Beach Road crossing z=-3.5..7.5 and Baseball Stadium z=71.5..104.5)
  const bollardZ: number[] = [];
  for (let z = -138; z <= 138; z += 5.0) {
    if (z > -3.5 && z < 7.5) continue;
    if (z > 71.5 && z < 104.5) continue;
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

  // 6. Offshore Sailboats & Yachts
  const boatConfigs = [
    { x: 108, z: -8, color: 0xf8fafc, amp: 3.2, speed: 0.34, phase: 0 },
    { x: 122, z: -38, color: 0xef4444, amp: 4.0, speed: 0.26, phase: 1.8 },
    { x: 114, z: 36, color: 0x38bdf8, amp: 2.8, speed: 0.38, phase: 0.9 },
  ];
  boatConfigs.forEach((cfg) => {
    const b = buildSailboat(cfg.color);
    b.position.set(cfg.x, -0.18, cfg.z);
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
  };
}
