import * as THREE from 'three';
import { CityTexturePack } from './cityTextures';
import {
  DISTRICTS,
  DistrictId,
  getDrivableRoadElevation,
  ROAD_HALF,
  ROAD_WIDTH,
} from './cityTypes';
import { AnimatedBoat, buildRealisticSkyAndOcean } from './buildRealisticSkyAndOcean';
import { buildRealisticTrafficVehicle, TrafficVehicleKind } from './buildVehicles';
import { buildCityPedestrians, PedestrianActor } from './buildPedestrians';
import {
  buildDiverseCitySkyline,
  buildMultiSpeciesTrees,
  buildUniqueDistrictLandmark,
} from './buildUniqueArchitectureAndTrees';
import {
  buildBasketballMatchActors,
  buildCivicServiceBuildings,
} from './buildCivicBuildingsAndSports';
import { CityColliderRegistry } from './cityColliders';
import { buildCityTwoWheelers, MovingTwoWheeler } from './buildTwoWheelers';
import { buildFootballStadium } from './buildFootballStadium';
import { buildBaseballStadium } from './buildBaseballStadium';
import { buildCityFillers } from './buildCityFillers';
import { buildCityGardenAndBins } from './buildCityGardenAndBins';
import { buildAnimatedStadiumCrowd, CrowdSeatSpec } from './buildStadiumCrowd';
import { buildCityCommerceAndStalls } from './buildCityCommerceAndStalls';
import { buildMegaTower } from './buildMegaTower';
import { buildPortAndWaterPark } from './buildPortAndWaterPark';

export interface TrafficCar {
  group: THREE.Group;
  wheels: THREE.Group[];
  laneHalf: number;
  direction: 1 | -1; // 1 = Clockwise-Right (outer fast lane), -1 = Opposing inner lane
  loopProgress: number;
  speed: number;
}

export interface CityWorldResult {
  group: THREE.Group;
  oceanMesh: THREE.Mesh;
  foamMesh: THREE.Mesh;
  skyMat: THREE.ShaderMaterial;
  waterMat: THREE.MeshPhysicalMaterial;
  bollardLampMat: THREE.MeshStandardMaterial;
  streetBulbMat: THREE.MeshStandardMaterial;
  skyscraperWindowMats: THREE.MeshStandardMaterial[];
  returnParkingRing: THREE.Mesh;
  returnParkingBeacon: THREE.Group;
  returnParkingSignMat: THREE.MeshStandardMaterial;
  boats: AnimatedBoat[];
  waterfallMists: THREE.Mesh[];
  pedestrians: PedestrianActor[];
  updateBasketball: (elapsed: number) => void;
  updateCricket: (elapsed: number) => void;
  updateFootball: (elapsed: number) => void;
  updateBaseball: (elapsed: number) => void;
  updateFillers: (elapsed: number, nightFactor?: number) => void;
  updateGardenAndBins: (elapsed: number, nightFactor?: number) => void;
  updateWaterfalls: (elapsed: number, nightFactor?: number) => void;
  updateMegaTower: (elapsed: number, nightFactor?: number) => void;
  updatePortAndWaterPark: (elapsed: number, nightFactor?: number) => void;
  colliders: CityColliderRegistry;
  parkingPads: Map<DistrictId, THREE.Mesh>;
  landmarkGroups: Map<DistrictId, THREE.Group>;
  landmarkAccentMats: Map<DistrictId, THREE.MeshStandardMaterial>;
  districtHitBoxes: THREE.Mesh[];
  trafficCars: TrafficCar[];
  twoWheelers: MovingTwoWheeler[];
}

function buildStreetMarketQuadrant(
  textures: CityTexturePack,
  colliders: CityColliderRegistry
): THREE.Group {
  const market = new THREE.Group();

  // Courtyard Paving Base inside SE Downtown Block (x = 7..31, z = 11..28)
  const paverMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.78 });
  const court = new THREE.Mesh(new THREE.BoxGeometry(25, 0.08, 18), paverMat);
  court.position.set(19, 0.18, 19.5);
  court.receiveShadow = true;
  market.add(court);

  const stallPositions: [number, number, number][] = [
    [10, 15.2, 0xf43f5e],
    [16, 15.2, 0x06b6d4],
    [22, 15.2, 0xf59e0b],
    [28, 15.2, 0x10b981],
    [10, 23.8, 0x8b5cf6],
    [16, 23.8, 0xec4899],
    [22, 23.8, 0x38bdf8],
    [28, 23.8, 0xf97316],
  ];

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c583c, roughness: 0.85 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.7 });
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.8,
  });

  stallPositions.forEach(([sx, sz, colorHex], idx) => {
    const stall = new THREE.Group();
    stall.position.set(sx, 0.22, sz);
    if (sz > 19) stall.rotation.y = Math.PI;

    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.95, 1.4), woodMat);
    counter.position.set(0, 0.48, 0);
    counter.castShadow = true;
    stall.add(counter);

    [
      [-1.6, -0.6],
      [1.6, -0.6],
      [-1.6, 0.6],
      [1.6, 0.6],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.5, 6), poleMat);
      post.position.set(px, 1.25, pz);
      stall.add(post);
    });

    const awningMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      map: textures.awningStripeTex,
      roughness: 0.65,
    });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.12, 2.2), awningMat);
    awning.position.set(0, 2.52, 0.1);
    awning.rotation.x = 0.16;
    awning.castShadow = true;
    stall.add(awning);

    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.4, 0.55), crateMat);
    crate1.position.set(-0.7, 1.15, 0.15);
    const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 0.55), crateMat);
    crate2.position.set(0.65, 1.12, -0.1);
    stall.add(crate1, crate2);

    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), glowMat);
    lantern.position.set((idx % 2 === 0 ? 1 : -1) * 0.4, 2.28, 0.75);
    stall.add(lantern);

    market.add(stall);
    colliders.addBox(sx, sz, 3.6, 1.8, 0);
  });

  // Cafe Tables + Umbrellas down center market aisle (z = 19.5)
  [13, 19, 25].forEach((ux, i) => {
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 12), woodMat);
    table.position.set(ux, 0.92, 19.5);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.72, 8), poleMat);
    leg.position.set(ux, 0.56, 19.5);
    const umbrellaPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), poleMat);
    umbrellaPole.position.set(ux, 1.6, 19.5);
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.45, 0.55, 8),
      new THREE.MeshStandardMaterial({
        color: i === 1 ? 0x0ea5e9 : 0xf43f5e,
        roughness: 0.6,
      })
    );
    canopy.position.set(ux, 2.7, 19.5);
    canopy.castShadow = true;
    market.add(table, leg, umbrellaPole, canopy);
    colliders.addCircle(ux, 19.5, 0.8);
  });

  return market;
}

function buildCivicParkQuadrant(
  textures: CityTexturePack,
  colliders: CityColliderRegistry
): THREE.Group {
  const park = new THREE.Group();

  // SW Downtown Park Lawn (x = -30..-8, z = 10..30)
  const lawn = new THREE.Mesh(
    new THREE.BoxGeometry(23, 0.1, 21),
    new THREE.MeshStandardMaterial({
      map: textures.urbanTurfAlbedo,
      color: 0x3b8c5c,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  lawn.position.set(-19, 0.18, 20);
  lawn.receiveShadow = true;
  park.add(lawn);

  // Urban Asphalt Basketball Court (x = -19, z = 20)
  const court = new THREE.Mesh(
    new THREE.BoxGeometry(12, 0.06, 7.6),
    new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.82 })
  );
  court.position.set(-19, 0.24, 20);
  court.receiveShadow = true;
  park.add(court);

  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  // Center Line + Jump Circle
  const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 7.4), lineMat);
  centerLine.rotation.x = -Math.PI / 2;
  centerLine.position.set(-19, 0.278, 20);
  park.add(centerLine);

  const jumpCircle = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.18, 28), lineMat);
  jumpCircle.rotation.x = -Math.PI / 2;
  jumpCircle.position.set(-19, 0.279, 20);
  park.add(jumpCircle);

  // Outer Perimeter Court Lines
  [-3.65, 3.65].forEach((dz) => {
    const sideLine = new THREE.Mesh(new THREE.PlaneGeometry(11.8, 0.12), lineMat);
    sideLine.rotation.x = -Math.PI / 2;
    sideLine.position.set(-19, 0.278, 20 + dz);
    park.add(sideLine);
  });
  [-5.85, 5.85].forEach((dx) => {
    const endLine = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 7.42), lineMat);
    endLine.rotation.x = -Math.PI / 2;
    endLine.position.set(-19 + dx, 0.278, 20);
    park.add(endLine);
  });

  // Painted Key Boxes & Three-Point Arcs at Both Hoops
  const paintKeyMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.78 });
  [-1, 1].forEach((dir) => {
    const keyPad = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.2), paintKeyMat);
    keyPad.rotation.x = -Math.PI / 2;
    keyPad.position.set(-19 + dir * 4.65, 0.276, 20);
    park.add(keyPad);

    const arc = new THREE.Mesh(
      new THREE.RingGeometry(2.65, 2.78, 24, 1, dir < 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI),
      lineMat
    );
    arc.rotation.x = -Math.PI / 2;
    arc.position.set(-19 + dir * 5.1, 0.279, 20);
    park.add(arc);
  });

  // Basketball Hoops with Orange Rims & White Mesh Nets
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.3 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35, metalness: 0.4 });
  const netMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, wireframe: true, transparent: true, opacity: 0.8 });

  [-24.6, -13.4].forEach((hx) => {
    const inward = hx < -19 ? 1 : -1;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.9, 8), poleMat);
    post.position.set(hx, 1.65, 20);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.92, 1.44),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
    );
    board.position.set(hx + inward * 0.35, 2.78, 20);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.032, 8, 18), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(hx + inward * 0.65, 2.52, 20);

    const net = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.42, 10, 2, true), netMat);
    net.position.set(hx + inward * 0.65, 2.31, 20);

    park.add(post, board, rim, net);
    colliders.addCircle(hx, 20, 0.35);
  });

  // Sideline Wooden Player Benches along South Court Edge (z = 24.5)
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 });
  [-22.5, -15.5].forEach((bx) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.65), benchMat);
    bench.position.set(bx, 0.62, 24.5);
    bench.castShadow = true;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.55), poleMat);
    legL.position.set(bx - 1.25, 0.41, 24.5);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.55), poleMat);
    legR.position.set(bx + 1.25, 0.41, 24.5);
    park.add(bench, legL, legR);
    colliders.addBox(bx, 24.5, 3.2, 0.8);
  });

  return park;
}

function buildCricketStadium(
  textures: CityTexturePack,
  colliders: CityColliderRegistry
): { group: THREE.Group; update: (elapsed: number) => void } {
  const stadium = new THREE.Group();
  const cx = 0;
  const cz = 84;
  stadium.position.set(cx, 0, cz);
  // Dual overlapping circles trace the 55.5m x 46m oval stadium apron accurately
  colliders.addCircle(cx - 4.2, cz, 23.8);
  colliders.addCircle(cx + 4.2, cz, 23.8);

  // Landscaped Stadium Lawn surrounding the oval apron inside the wider perimeter roads
  const groundsLawn = new THREE.Mesh(
    new THREE.BoxGeometry(62, 0.06, 54),
    new THREE.MeshStandardMaterial({ color: 0x1e4d36, roughness: 0.92 })
  );
  groundsLawn.position.y = 0.03;
  groundsLawn.receiveShadow = true;
  stadium.add(groundsLawn);

  // Outer Stadium Concrete Apron (x = -26..+26, z = -22..+22 local)
  const apronMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(25.8, 26.2, 0.22, 48), apronMat);
  apron.scale.set(1.06, 1, 0.88);
  apron.position.y = 0.11;
  apron.receiveShadow = true;
  stadium.add(apron);

  // Lush Striped Oval Cricket Outfield + Pitch + Creases
  const fieldGeo = new THREE.CircleGeometry(21.4, 48);
  fieldGeo.rotateX(-Math.PI / 2);
  const fieldMat = new THREE.MeshStandardMaterial({
    map: textures.cricketOutfieldTex,
    roughness: 0.88,
    metalness: 0.02,
  });
  const outfield = new THREE.Mesh(fieldGeo, fieldMat);
  outfield.scale.set(1.06, 1, 0.88);
  outfield.position.y = 0.24;
  outfield.receiveShadow = true;
  stadium.add(outfield);

  // Raised Rolled Clay Center Pitch Strip
  const pitchMat = new THREE.MeshStandardMaterial({ color: 0xd6b88d, roughness: 0.84 });
  const pitch = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.04, 10.6), pitchMat);
  pitch.position.set(0, 0.25, 0);
  pitch.receiveShadow = true;
  stadium.add(pitch);

  // Wooden Stumps + Bails at both ends of the 22-yard pitch (z = ±4.6)
  const stumpMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.45 });
  const stumpGeo = new THREE.CylinderGeometry(0.032, 0.035, 0.72, 6);
  [-4.55, 4.55].forEach((wz) => {
    [-0.14, 0, 0.14].forEach((wx) => {
      const stump = new THREE.Mesh(stumpGeo, stumpMat);
      stump.position.set(wx, 0.62, wz);
      stump.castShadow = true;
      stadium.add(stump);
    });
    const bails = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.04), stumpMat);
    bails.position.set(0, 0.99, wz);
    stadium.add(bails);
  });

  // 36 Padded Boundary Cushions around the oval edge
  const cushionGeo = new THREE.BoxGeometry(1.75, 0.34, 0.45);
  const cushionColors = [0xf43f5e, 0x0ea5e9, 0xf59e0b];
  const cushionMats = cushionColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 })
  );
  for (let i = 0; i < 36; i += 1) {
    const angle = (i / 36) * Math.PI * 2;
    const bx = Math.cos(angle) * 20.6 * 1.06;
    const bz = Math.sin(angle) * 20.6 * 0.88;
    const cushion = new THREE.Mesh(cushionGeo, cushionMats[i % cushionMats.length]);
    cushion.position.set(bx, 0.41, bz);
    cushion.rotation.y = -angle + Math.PI / 2;
    stadium.add(cushion);
  }

  // Curved Stepped Spectator Stands (West, South, East arcs — leaving North end open toward South Beach Tower!)
  const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const seatTierMats = [
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 }),
  ];

  // Build 18 curved stand bays spanning angles from -15deg (East) through +90deg (South) to +195deg (West)
  const bayCount = 18;
  const cricketCrowdSeats: CrowdSeatSpec[] = [];
  const cricketJerseys = [0x0284c7, 0xe11d48, 0xf59e0b, 0xf8fafc, 0x38bdf8, 0x10b981];
  const cricketCaps = [0x1d4ed8, 0xf43f5e, 0xfbbf24, 0x0f172a];
  const skinTones = [0xf1c27d, 0xd99b78, 0xc68642, 0x8d5524];

  for (let b = 0; b < bayCount; b += 1) {
    const theta = -0.18 + (b / (bayCount - 1)) * (Math.PI + 0.36);
    const sx = Math.cos(theta) * 23.8 * 1.06;
    const sz = Math.sin(theta) * 23.8 * 0.88;
    const rotY = -theta + Math.PI / 2;
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);

    const bay = new THREE.Group();
    bay.position.set(sx, 0.22, sz);
    bay.rotation.y = rotY;

    // 3 Stepped Seating Tiers + 3 Spectators per tier
    for (let t = 0; t < 3; t += 1) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.65, 1.35), standMat);
      step.position.set(0, 0.32 + t * 0.65, t * 1.05);
      step.castShadow = true;
      step.receiveShadow = true;
      bay.add(step);

      const seatStrip = new THREE.Mesh(
        new THREE.BoxGeometry(3.35, 0.14, 0.9),
        seatTierMats[(b + t) % seatTierMats.length]
      );
      seatStrip.position.set(0, 0.7 + t * 0.65, t * 1.05);
      bay.add(seatStrip);

      const lz = t * 1.05;
      const ly = 0.22 + 0.77 + t * 0.65;
      [-1.08, 0, 1.08].forEach((lx, sIdx) => {
        const idxSeed = b * 9 + t * 3 + sIdx;
        cricketCrowdSeats.push({
          x: sx + lx * cosR + lz * sinR,
          y: ly,
          z: sz - lx * sinR + lz * cosR,
          rotY: rotY + Math.PI,
          jerseyColor: cricketJerseys[idxSeed % cricketJerseys.length],
          capColor: cricketCaps[(idxSeed + t) % cricketCaps.length],
          skinColor: skinTones[(idxSeed + b) % skinTones.length],
          waveAngle: theta * 2.1 + t * 0.28,
          phase: idxSeed * 0.63,
          scale: 0.9 + (idxSeed % 4) * 0.05,
        });
      });
    }

    // Cantilevered Pavilion Roof over South Pavilion bays
    if (b >= 4 && b <= 13) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 8), standMat);
      pillar.position.set(0, 2.5, 2.3);
      bay.add(pillar);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(3.68, 0.16, 4.4),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.2 })
      );
      roof.position.set(0, 4.35, 1.0);
      roof.rotation.x = 0.14;
      roof.castShadow = true;
      bay.add(roof);
    }

    stadium.add(bay);
  }

  const cricketCrowd = buildAnimatedStadiumCrowd(cricketCrowdSeats);
  stadium.add(cricketCrowd.group);

  // Digital Cricket Scoreboard above the South Pavilion
  const sbBacking = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.4, 0.4), standMat);
  sbBacking.position.set(0, 5.9, 21.8);
  stadium.add(sbBacking);

  const sbFace = new THREE.Mesh(
    new THREE.PlaneGeometry(8.4, 3.1),
    new THREE.MeshBasicMaterial({ map: textures.scoreboardTex })
  );
  sbFace.position.set(0, 5.9, 21.56);
  sbFace.rotation.y = Math.PI;
  stadium.add(sbFace);

  // White Sightscreens at North & South Ends
  const sightMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  [-18.6, 18.6].forEach((sz) => {
    const screen = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.3, 0.3), sightMat);
    screen.position.set(0, 1.35, sz);
    screen.castShadow = true;
    stadium.add(screen);
  });

  // 4 Tall Stadium Floodlight Towers
  const towerPoleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.35 });
  const floodGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef9c3,
    emissiveIntensity: 2.2,
  });
  [
    [-22.5, -15.5],
    [22.5, -15.5],
    [-22.5, 15.5],
    [22.5, 15.5],
  ].forEach(([fx, fz]) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 14.5, 8), towerPoleMat);
    mast.position.set(fx, 7.25, fz);
    mast.castShadow = true;
    stadium.add(mast);

    const head = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 0.4), standMat);
    head.position.set(fx, 14.5, fz);
    head.lookAt(0, 0, 0);
    stadium.add(head);

    const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.25), floodGlowMat);
    panel.position.set(fx, 14.5, fz);
    panel.lookAt(0, 0, 0);
    panel.translateZ(0.22);
    stadium.add(panel);
  });

  // 11 Animated White-Kit Cricketers on the Pitch & Outfield + Red Cricket Ball
  const kitMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.65 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
  const batMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });

  const cLegGeo = new THREE.BoxGeometry(0.12, 0.56, 0.12);
  cLegGeo.translate(0, -0.28, 0);
  const cArmGeo = new THREE.BoxGeometry(0.09, 0.44, 0.09);
  cArmGeo.translate(0, -0.22, 0);

  interface CricketerRig {
    group: THREE.Group;
    leftLeg: THREE.Mesh;
    rightLeg: THREE.Mesh;
    leftArm: THREE.Mesh;
    rightArm: THREE.Mesh;
    bat?: THREE.Mesh;
    role: 'striker' | 'nonstriker' | 'keeper' | 'bowler' | 'cover' | 'fielder';
    baseX: number;
    baseZ: number;
    rotY: number;
    phase: number;
  }

  const cricketers: CricketerRig[] = [];
  const specs: {
    x: number;
    z: number;
    rotY: number;
    role: CricketerRig['role'];
    hasBat: boolean;
  }[] = [
    { x: 0.15, z: -3.9, rotY: 0, role: 'striker', hasBat: true },
    { x: -0.9, z: 4.1, rotY: Math.PI, role: 'nonstriker', hasBat: true },
    { x: 0, z: -5.8, rotY: 0, role: 'keeper', hasBat: false },
    { x: 0.45, z: 7.5, rotY: Math.PI, role: 'bowler', hasBat: false },
    { x: -1.4, z: -7.2, rotY: 0.3, role: 'fielder', hasBat: false },
    { x: -8.5, z: -3.0, rotY: 1.2, role: 'fielder', hasBat: false },
    { x: 9.2, z: -2.5, rotY: -1.2, role: 'cover', hasBat: false },
    { x: -10.5, z: 8.5, rotY: 2.2, role: 'fielder', hasBat: false },
    { x: 10.8, z: 9.2, rotY: -2.2, role: 'fielder', hasBat: false },
    { x: -16.0, z: -10.0, rotY: 0.7, role: 'fielder', hasBat: false },
    { x: 15.5, z: 11.5, rotY: -2.4, role: 'fielder', hasBat: false },
  ];

  specs.forEach((sp, idx) => {
    const p = new THREE.Group();
    p.position.set(sp.x, 0.25, sp.z);
    p.rotation.y = sp.rotY;

    const leftLeg = new THREE.Mesh(cLegGeo, kitMat);
    leftLeg.position.set(-0.08, 0.56, 0);
    const rightLeg = new THREE.Mesh(cLegGeo, kitMat);
    rightLeg.position.set(0.08, 0.56, 0);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.2), kitMat);
    torso.position.y = 0.8;
    torso.castShadow = true;

    const leftArm = new THREE.Mesh(cArmGeo, kitMat);
    leftArm.position.set(-0.22, 1.0, 0);
    const rightArm = new THREE.Mesh(cArmGeo, kitMat);
    rightArm.position.set(0.22, 1.0, 0);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.135, 8, 8),
      sp.hasBat ? helmetMat : skinMat
    );
    head.position.y = 1.2;

    p.add(leftLeg, rightLeg, torso, leftArm, rightArm, head);

    let bat: THREE.Mesh | undefined;
    if (sp.hasBat) {
      bat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.04), batMat);
      bat.position.set(0.04, -0.45, 0.14);
      bat.rotation.x = 0.35;
      rightArm.add(bat);
    }

    stadium.add(p);
    cricketers.push({
      group: p,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      bat,
      role: sp.role,
      baseX: sp.x,
      baseZ: sp.z,
      rotY: sp.rotY,
      phase: idx * 0.7,
    });
  });

  // Red Leather Cricket Ball
  const cricketBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 })
  );
  cricketBall.castShadow = true;
  stadium.add(cricketBall);

  const update = (elapsed: number) => {
    const cycle = (elapsed * 0.24) % 1; // ~4.1s realistic delivery + shot + run cycle

    for (let i = 0; i < cricketers.length; i += 1) {
      const c = cricketers[i];
      if (c.role === 'bowler') {
        if (cycle < 0.38) {
          // Run-up from z=8.8 -> 4.7
          const t = cycle / 0.38;
          c.group.position.set(c.baseX, 0.25, 8.8 - t * 4.1);
          c.group.rotation.y = Math.PI;
          const stride = Math.sin(elapsed * 11) * 0.6;
          c.leftLeg.rotation.x = stride;
          c.rightLeg.rotation.x = -stride;
          c.leftArm.rotation.x = -stride * 0.7;
          // Bowling arm windmill windup near crease
          c.rightArm.rotation.x = t > 0.75 ? -((t - 0.75) / 0.25) * Math.PI * 1.8 : stride * 0.7;
        } else if (cycle < 0.5) {
          // Follow through
          const t = (cycle - 0.38) / 0.12;
          c.group.position.set(c.baseX, 0.25, 4.7 - t * 0.9);
          c.rightArm.rotation.x = 0.45;
          c.leftLeg.rotation.x = 0.2;
          c.rightLeg.rotation.x = -0.2;
        } else {
          // Walk back to run-up mark
          const t = (cycle - 0.5) / 0.5;
          c.group.position.set(c.baseX, 0.25, 3.8 + t * 5.0);
          c.group.rotation.y = 0;
          const walk = Math.sin(elapsed * 6) * 0.35;
          c.leftLeg.rotation.x = walk;
          c.rightLeg.rotation.x = -walk;
          c.rightArm.rotation.x = walk * 0.5;
        }
      } else if (c.role === 'striker') {
        if (cycle < 0.44) {
          c.group.position.set(c.baseX, 0.25, c.baseZ);
          c.group.rotation.y = 0;
          c.rightArm.rotation.x = -0.35;
          c.leftArm.rotation.x = -0.35;
          c.leftLeg.rotation.x = 0.1;
          c.rightLeg.rotation.x = -0.1;
        } else if (cycle < 0.56) {
          // Classic Cover Drive bat swing
          const swingT = (cycle - 0.44) / 0.12;
          const swingArc = Math.sin(swingT * Math.PI);
          c.group.rotation.y = -swingArc * 0.55;
          c.rightArm.rotation.x = -0.4 - swingArc * 1.5;
          c.leftArm.rotation.x = -0.4 - swingArc * 1.1;
        } else if (cycle < 0.8) {
          // Sprint a quick single to non-striker end & back
          const runT = (cycle - 0.56) / 0.24;
          const u = runT < 0.5 ? runT * 2 : (1 - runT) * 2;
          c.group.position.set(0.55, 0.25, -3.9 + u * 7.8);
          c.group.rotation.y = runT < 0.5 ? 0 : Math.PI;
          const sprint = Math.sin(elapsed * 12) * 0.65;
          c.leftLeg.rotation.x = sprint;
          c.rightLeg.rotation.x = -sprint;
          c.rightArm.rotation.x = -sprint * 0.6;
        } else {
          c.group.position.set(c.baseX, 0.25, c.baseZ);
          c.group.rotation.y = 0;
          c.leftLeg.rotation.x = 0;
          c.rightLeg.rotation.x = 0;
        }
      } else if (c.role === 'nonstriker') {
        if (cycle >= 0.56 && cycle < 0.8) {
          const runT = (cycle - 0.56) / 0.24;
          const u = runT < 0.5 ? runT * 2 : (1 - runT) * 2;
          c.group.position.set(-0.75, 0.25, 4.1 - u * 7.8);
          c.group.rotation.y = runT < 0.5 ? Math.PI : 0;
          const sprint = Math.sin(elapsed * 12 + 0.5) * 0.65;
          c.leftLeg.rotation.x = sprint;
          c.rightLeg.rotation.x = -sprint;
        } else {
          c.group.position.set(c.baseX, 0.25, c.baseZ);
          c.group.rotation.y = Math.PI;
          c.leftLeg.rotation.x = 0;
          c.rightLeg.rotation.x = 0;
        }
      } else if (c.role === 'keeper') {
        const sway = Math.sin(elapsed * 3.2) * 0.25;
        c.group.position.set(sway, 0.25, c.baseZ);
        c.leftArm.rotation.x = -0.65;
        c.rightArm.rotation.x = -0.65;
      } else if (c.role === 'cover') {
        // Cover fielder darts forward to intercept drive when ball hits cover (0.52..0.78)
        if (cycle >= 0.5 && cycle < 0.82) {
          const fT = Math.sin(((cycle - 0.5) / 0.32) * Math.PI);
          c.group.position.set(c.baseX - fT * 2.1, 0.25, c.baseZ + fT * 0.4);
          const stride = Math.sin(elapsed * 10) * 0.52;
          c.leftLeg.rotation.x = stride;
          c.rightLeg.rotation.x = -stride;
        } else {
          c.group.position.set(c.baseX, 0.25, c.baseZ);
          c.leftLeg.rotation.x = 0;
          c.rightLeg.rotation.x = 0;
        }
      } else {
        // Outfielders walk in smoothly toward pitch during bowler run-up
        const walkIn = Math.sin(cycle * Math.PI * 2) * 0.55;
        const dx = Math.sin(c.rotY) * walkIn;
        const dz = Math.cos(c.rotY) * walkIn;
        c.group.position.set(c.baseX + dx, 0.25, c.baseZ + dz);
        const step = Math.sin(elapsed * 4.5 + c.phase) * 0.22;
        c.leftLeg.rotation.x = step;
        c.rightLeg.rotation.x = -step;
      }
    }

    // Animate Red Cricket Ball along pitch -> hit to Cover -> return throw
    if (cycle < 0.38) {
      // Ball in bowler's hand
      cricketBall.position.set(0.65, 1.15, 8.8 - (cycle / 0.38) * 4.1);
    } else if (cycle < 0.5) {
      // Ball speeds down pitch with one bounce at z=-1.6
      const t = (cycle - 0.38) / 0.12;
      const bz = 4.7 - t * 8.6;
      const bounceY = t < 0.72 ? Math.abs(Math.sin((t / 0.72) * Math.PI)) * 0.85 : Math.sin(((t - 0.72) / 0.28) * Math.PI * 0.5) * 0.65;
      cricketBall.position.set(0.15, 0.34 + bounceY, bz);
    } else if (cycle < 0.72) {
      // Ball driven toward Cover fielder
      const t = (cycle - 0.5) / 0.22;
      cricketBall.position.set(0.15 + t * 7.2, 0.36 + Math.sin(t * Math.PI) * 0.45, -3.9 + t * 1.6);
    } else {
      // Fielder returns throw to bowler
      const t = (cycle - 0.72) / 0.28;
      cricketBall.position.set(7.35 * (1 - t) + 0.5 * t, 0.8 + Math.sin(t * Math.PI) * 1.2, -2.3 * (1 - t) + 8.8 * t);
    }

    cricketCrowd.update(elapsed);
  };

  return { group: stadium, update };
}

export function buildCityWorld(textures: CityTexturePack): CityWorldResult {
  const group = new THREE.Group();
  const colliders = new CityColliderRegistry();
  const parkingPads = new Map<DistrictId, THREE.Mesh>();
  const landmarkGroups = new Map<DistrictId, THREE.Group>();
  const landmarkAccentMats = new Map<DistrictId, THREE.MeshStandardMaterial>();
  const districtHitBoxes: THREE.Mesh[] = [];

  // 1. Sunset Sky Dome + Sahyadri Mountain Range + Waterfalls + Broad Beach + Ocean Pier + Sailboats
  const skyAndOcean = buildRealisticSkyAndOcean(textures);
  group.add(skyAndOcean.group);

  // 2. Vast Textured Coastal Urban Ground Plane (covering downtown, West city grid, North foothills, and Cricket Stadium south)
  const urbanGround = new THREE.Mesh(
    new THREE.PlaneGeometry(340, 420),
    new THREE.MeshStandardMaterial({
      map: textures.urbanTurfAlbedo,
      normalMap: textures.concreteNormal,
      normalScale: new THREE.Vector2(0.25, 0.25),
      roughness: 0.95,
      metalness: 0.02,
    })
  );
  urbanGround.rotation.x = -Math.PI / 2;
  urbanGround.position.set(-100, 0, -10);
  urbanGround.receiveShadow = true;
  group.add(urbanGround);

  // 3. Wide 4-Lane Wet-Reflective Asphalt Outer Boulevard (ROAD_HALF = 40, ROAD_WIDTH = 12)
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.roadAlbedo,
    normalMap: textures.roadNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: textures.roadRoughness,
    roughness: 0.85,
    metalness: 0.14,
    envMapIntensity: 1.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const roadLen = ROAD_HALF * 2 + ROAD_WIDTH;

  [-ROAD_HALF, ROAD_HALF].forEach((rx) => {
    const seg = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, roadLen), roadMat);
    seg.rotation.x = -Math.PI / 2;
    seg.position.set(rx, 0.02, 0);
    seg.receiveShadow = true;
    group.add(seg);
  });

  [-ROAD_HALF, ROAD_HALF].forEach((rz) => {
    const seg = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, roadLen), roadMat);
    seg.rotation.x = -Math.PI / 2;
    seg.rotation.z = Math.PI / 2;
    seg.position.set(0, 0.024, rz);
    seg.receiveShadow = true;
    group.add(seg);
  });

  // 4. Internal Downtown Cross-Avenues (x = 0 and z = 0)
  const crossLen = (ROAD_HALF - ROAD_WIDTH / 2) * 2;
  const crossRoadNS = new THREE.Mesh(new THREE.PlaneGeometry(7.6, crossLen), roadMat);
  crossRoadNS.rotation.x = -Math.PI / 2;
  crossRoadNS.position.set(0, 0.022, 0);
  crossRoadNS.receiveShadow = true;
  group.add(crossRoadNS);

  const crossRoadEW = new THREE.Mesh(new THREE.PlaneGeometry(7.6, crossLen), roadMat);
  crossRoadEW.rotation.x = -Math.PI / 2;
  crossRoadEW.rotation.z = Math.PI / 2;
  crossRoadEW.position.set(0, 0.026, 0);
  crossRoadEW.receiveShadow = true;
  group.add(crossRoadEW);

  // 4A. Connected Collector, Foothill & Stadium Road Network (Every road joins cleanly at both ends!)
  // North Foothill Avenue (z = -62, x = -108.6..+43.6) connecting West Outer Blvd to Ocean Drive North
  const northFoothillAve = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 152.2), roadMat);
  northFoothillAve.rotation.x = -Math.PI / 2;
  northFoothillAve.rotation.z = Math.PI / 2;
  northFoothillAve.position.set(-32.5, 0.025, -62);
  northFoothillAve.receiveShadow = true;
  group.add(northFoothillAve);

  // Foothill Drive (z = -89.5) bridging West Outer Blvd, West Collector & Ocean Drive North around the Ghat Spine
  const foothillDriveWest = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 100.0), roadMat);
  foothillDriveWest.rotation.x = -Math.PI / 2;
  foothillDriveWest.rotation.z = Math.PI / 2;
  foothillDriveWest.position.set(-58.6, 0.025, -89.5);
  foothillDriveWest.receiveShadow = true;

  const foothillDriveEast = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 35.0), roadMat);
  foothillDriveEast.rotation.x = -Math.PI / 2;
  foothillDriveEast.rotation.z = Math.PI / 2;
  foothillDriveEast.position.set(26.1, 0.025, -89.5);
  foothillDriveEast.receiveShadow = true;
  group.add(foothillDriveWest, foothillDriveEast);

  // North-South Foothill Connectors flanking the elevated Ghat Spine (x = ±12.0, z = -93.2..-58.2)
  [-12.0, 12.0].forEach((fx) => {
    const fLink = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 35.0), roadMat);
    fLink.rotation.x = -Math.PI / 2;
    fLink.position.set(fx, 0.024, -75.7);
    fLink.receiveShadow = true;
    group.add(fLink);
  });

  // Ocean Drive North Continuation (x = 40, z = -93.2..-43.0) linking North Mountain Blvd, Foothill Ave & Foothill Drive
  const oceanDriveNorth = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 50.2), roadMat);
  oceanDriveNorth.rotation.x = -Math.PI / 2;
  oceanDriveNorth.position.set(40, 0.024, -68.1);
  oceanDriveNorth.receiveShadow = true;
  group.add(oceanDriveNorth);

  // West Midtown & Hospital Collector Avenue (x = -62, z = -93.2..+118.7)
  const westCollectorAve = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 211.9), roadMat);
  westCollectorAve.rotation.x = -Math.PI / 2;
  westCollectorAve.position.set(-62, 0.024, 12.75);
  westCollectorAve.receiveShadow = true;
  group.add(westCollectorAve);

  // Continuous West Outer Boulevard (x = -105, z = -93.2..+118.7) closing every western cross-street
  const westOuterBlvd = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 211.9), roadMat);
  westOuterBlvd.rotation.x = -Math.PI / 2;
  westOuterBlvd.position.set(-105, 0.024, 12.75);
  westOuterBlvd.receiveShadow = true;
  group.add(westOuterBlvd);

  // West Block Cross-Streets at z = -40, z = 0, z = +40 (x = -105.5..-39.5)
  [-40, 0, 40].forEach((wz) => {
    const wStreet = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 66), roadMat);
    wStreet.rotation.x = -Math.PI / 2;
    wStreet.rotation.z = Math.PI / 2;
    wStreet.position.set(-72.5, 0.025, wz);
    wStreet.receiveShadow = true;
    group.add(wStreet);
  });

  // South Stadium Perimeter Loop Road (cleanly spaced away from Cricket Stadium + Hospital + Football Stadium!)
  [-35.2, 40.0].forEach((sx) => {
    const sideRd = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 78), roadMat);
    sideRd.rotation.x = -Math.PI / 2;
    sideRd.position.set(sx, 0.025, 79);
    sideRd.receiveShadow = true;
    group.add(sideRd);
  });
  const stadiumSouthRd = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 152.2), roadMat);
  stadiumSouthRd.rotation.x = -Math.PI / 2;
  stadiumSouthRd.rotation.z = Math.PI / 2;
  stadiumSouthRd.position.set(-32.5, 0.026, 115.0);
  stadiumSouthRd.receiveShadow = true;
  group.add(stadiumSouthRd);

  // 4B. Beach Access Road (branches East from Ocean Drive x=40 at z=2 straight onto the Beach Sand!)
  const beachRoad = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 36), roadMat);
  beachRoad.rotation.x = -Math.PI / 2;
  beachRoad.rotation.z = Math.PI / 2;
  beachRoad.position.set(58, 0.028, 2);
  beachRoad.receiveShadow = true;
  group.add(beachRoad);

  const beachCircle = new THREE.Mesh(
    new THREE.CircleGeometry(6.8, 32),
    new THREE.MeshStandardMaterial({ color: 0x262934, roughness: 0.85, metalness: 0.1 })
  );
  beachCircle.rotation.x = -Math.PI / 2;
  beachCircle.position.set(76, 0.03, 2);
  beachCircle.receiveShadow = true;
  group.add(beachCircle);

  // 4B2. Port Access Boulevard (extends Stadium South Rd at z=115.0 East to x=78.6, turns North into Port Gate & ramps up onto Quay!)
  const portBlvd = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 38.6), roadMat);
  portBlvd.rotation.x = -Math.PI / 2;
  portBlvd.rotation.z = Math.PI / 2;
  portBlvd.position.set(59.3, 0.027, 115.0);
  portBlvd.receiveShadow = true;
  group.add(portBlvd);

  const portGateSpur = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 7.9), roadMat);
  portGateSpur.rotation.x = -Math.PI / 2;
  portGateSpur.position.set(74.8, 0.028, 114.75);
  portGateSpur.receiveShadow = true;
  group.add(portGateSpur);

  // Sloped Asphalt Port Gate Ramp (z = 110.8 at y=0.03 smoothly climbing to z = 104.0 at y=0.54)
  const portRampGeo = new THREE.PlaneGeometry(8.2, 6.8, 4, 16);
  portRampGeo.rotateX(-Math.PI / 2);
  const prPos = portRampGeo.attributes.position;
  for (let i = 0; i < prPos.count; i += 1) {
    const wx = prPos.getX(i) + 74.8;
    const wz = prPos.getZ(i) + 107.4;
    prPos.setY(i, getDrivableRoadElevation(wx, wz) + 0.02);
  }
  portRampGeo.computeVertexNormals();
  const portRamp = new THREE.Mesh(portRampGeo, roadMat);
  portRamp.position.set(74.8, 0, 107.4);
  portRamp.receiveShadow = true;
  group.add(portRamp);

  // Concrete Curb Shoulders & Overhead Port Terminal Gantry Sign along Port Access Boulevard
  const portCurbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.78 });
  const portCurbSouth = new THREE.Mesh(new THREE.BoxGeometry(38.6, 0.16, 0.55), portCurbMat);
  portCurbSouth.position.set(59.3, 0.08, 119.0);
  const portCurbNorth = new THREE.Mesh(new THREE.BoxGeometry(29.8, 0.16, 0.55), portCurbMat);
  portCurbNorth.position.set(55.0, 0.08, 111.0);
  group.add(portCurbSouth, portCurbNorth);

  const portGantry = new THREE.Group();
  portGantry.position.set(53.5, 0, 115.0);
  const gantrySteelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.3 });
  [-4.2, 4.2].forEach((gz) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 5.4, 8), gantrySteelMat);
    col.position.set(0, 2.7, gz);
    col.castShadow = true;
    portGantry.add(col);
  });
  const gantryBeam = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 8.8), gantrySteelMat);
  gantryBeam.position.set(0, 5.3, 0);
  const portDirTex = textures.createSignTexture('CARGO TERMINAL · PIER', 'VICE PORT ->', '#F59E0B');
  const portDirBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.55),
    new THREE.MeshBasicMaterial({ map: portDirTex, side: THREE.DoubleSide })
  );
  portDirBoard.rotation.y = -Math.PI / 2;
  portDirBoard.position.set(-0.22, 5.15, 0);
  portGantry.add(gantryBeam, portDirBoard);
  group.add(portGantry);

  // 4C. COMPLETE Sahyadri Mountain Ghat Highway + Waterfall Gorge Bridge + Summit Loop (z = -40..-136)
  // Full Spine Ascent (z = -40..-136, x = 0, rising smoothly from y=0 to y=6.0)
  const ghatSpineGeo = new THREE.PlaneGeometry(9.6, 96, 8, 64);
  ghatSpineGeo.rotateX(-Math.PI / 2);
  const gPos = ghatSpineGeo.attributes.position;
  for (let i = 0; i < gPos.count; i += 1) {
    const gx = gPos.getX(i);
    const gz = gPos.getZ(i) - 88; // World z = -136 .. -40
    gPos.setY(i, getDrivableRoadElevation(gx, gz) + 0.08);
  }
  ghatSpineGeo.computeVertexNormals();
  const ghatSpine = new THREE.Mesh(ghatSpineGeo, roadMat);
  ghatSpine.position.set(0, 0, -88);
  ghatSpine.receiveShadow = true;
  group.add(ghatSpine);

  // Upper Mountain Cliff Summit Loop:
  // South Loop Link (z = -115, x = -28..+28), North Waterfall Overlook (z = -135, x = -28..+28),
  // West & East Mountain Switchback Connectors (x = ±26, z = -115..-135)
  const buildElevatedSegment = (
    cx: number,
    cz: number,
    w: number,
    len: number,
    rotZ: number,
    segX: number,
    segZ: number,
    yExtra = 0.09
  ) => {
    const geo = new THREE.PlaneGeometry(w, len, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    if (rotZ !== 0) geo.rotateY(rotZ);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const wx = pos.getX(i) + cx;
      const wz = pos.getZ(i) + cz;
      pos.setY(i, getDrivableRoadElevation(wx, wz) + yExtra);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, roadMat);
    mesh.position.set(cx, 0, cz);
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  buildElevatedSegment(0, -115, 8.8, 56, Math.PI / 2, 6, 28, 0.085); // Lower Loop Cross-Link
  buildElevatedSegment(0, -135, 9.2, 58, Math.PI / 2, 6, 28, 0.095); // Grand Waterfall Overlook Highway
  buildElevatedSegment(-26, -125, 8.6, 28, 0, 6, 24, 0.09); // West Mountain Switchback
  buildElevatedSegment(26, -125, 8.6, 28, 0, 6, 24, 0.09); // East Mountain Switchback

  // Mountain Highway Retaining Walls & Stone Guardrails along climb + summit overlook
  const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.45, metalness: 0.65 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  for (let gz = -70; gz >= -132; gz -= 6) {
    const gy = getDrivableRoadElevation(0, gz);
    if (gz > -112 || gz < -118) {
      [-4.95, 4.95].forEach((gx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.65, 5.8), railMat);
        rail.position.set(gx, gy + 0.4, gz);
        group.add(rail);
      });
    }
    const underWall = new THREE.Mesh(new THREE.BoxGeometry(9.8, gy + 0.25, 6.0), wallMat);
    underWall.position.set(0, gy / 2 - 0.08, gz);
    group.add(underWall);
  }
  // Overlook Cliff Guardrail facing the 3 Sahyadri Waterfalls (z = -139.5), leaving wide opening to Horizon Tech Plaza & Bay
  for (let gx = -26; gx <= 26; gx += 6.5) {
    if (gx > -23 && gx < -4) continue;
    const gy = getDrivableRoadElevation(gx, -135);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.72, 0.26), railMat);
    guard.position.set(gx, gy + 0.44, -139.5);
    group.add(guard);
  }

  // Cantilevered Basalt Mountain Terrace Deck + Waterfall Parking Bay Deck for Horizon Tech Plaza (-13.2, 6.0, -146.2)
  const expTerrace = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.36, 9.6), wallMat);
  expTerrace.position.set(-13.2, 5.84, -146.2);
  expTerrace.receiveShadow = true;
  const expBridge = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.28, 7.6), wallMat);
  expBridge.position.set(-13.2, 5.91, -139.2);
  expBridge.receiveShadow = true;
  const expUnder = new THREE.Mesh(new THREE.BoxGeometry(11.6, 5.8, 12.2), wallMat);
  expUnder.position.set(-13.2, 2.85, -144.4);
  group.add(expTerrace, expBridge, expUnder);

  // 5. Pedestrian Zebra Crosswalks at Outer Intersections
  const cwMat = new THREE.MeshBasicMaterial({
    map: textures.crosswalkTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const cwOffset = ROAD_HALF - 7.8;
  [
    [ROAD_HALF, cwOffset, 0],
    [ROAD_HALF, -cwOffset, 0],
    [-ROAD_HALF, cwOffset, 0],
    [-ROAD_HALF, -cwOffset, 0],
    [cwOffset, ROAD_HALF, Math.PI / 2],
    [-cwOffset, ROAD_HALF, Math.PI / 2],
    [cwOffset, -ROAD_HALF, Math.PI / 2],
    [-cwOffset, -ROAD_HALF, Math.PI / 2],
  ].forEach(([cx, cz, rotZ]) => {
    const cw = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 2.8), cwMat);
    cw.rotation.x = -Math.PI / 2;
    cw.rotation.z = rotZ;
    cw.position.set(cx, 0.032, cz);
    group.add(cw);
  });

  // 6. Raised Concrete Sidewalk Blocks (Each Block Cleanly Separated by Roads!)
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalkAlbedo,
    normalMap: textures.sidewalkNormal,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.82,
    metalness: 0.05,
  });

  // 4 Downtown Quadrant Sidewalks
  [
    [18.9, -18.9],
    [-18.9, -18.9],
    [18.9, 18.9],
    [-18.9, 18.9],
  ].forEach(([qx, qz]) => {
    const block = new THREE.Mesh(new THREE.BoxGeometry(30.2, 0.16, 30.2), sidewalkMat);
    block.position.set(qx, 0.08, qz);
    block.receiveShadow = true;
    group.add(block);
  });

  // Outer East Ocean Drive Sidewalk Split Around Beach Road (z = -2.2..+6.2), Return Lot (6.4..14.4), & Home Parking Bay (14.6..25.4)
  const eastSidewalkNorth = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.16, 40.4), sidewalkMat);
  eastSidewalkNorth.position.set(50.2, 0.08, -22.6);
  eastSidewalkNorth.receiveShadow = true;

  const eastSidewalkSouth = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.16, 38.8), sidewalkMat);
  eastSidewalkSouth.position.set(50.2, 0.08, 44.8);
  eastSidewalkSouth.receiveShadow = true;

  const homePenthousePad = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.16, 10.8), sidewalkMat);
  homePenthousePad.position.set(53.2, 0.08, 20.0);
  homePenthousePad.receiveShadow = true;
  group.add(eastSidewalkNorth, eastSidewalkSouth, homePenthousePad);

  // Separate Outer West Landmark Strips (x = -58.1..-46.1) split cleanly around z=0 West Cross-Street and Projects Parking Bay (z=-21..-11)
  [
    [-52.1, -28.6, 12.0, 15.2],
    [-53.55, -16.0, 9.1, 10.0],
    [-52.1, -7.4, 12.0, 7.2],
    [-52.1, 20.0, 12.0, 32.4],
  ].forEach(([sx, sz, sw, sd]) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.16, sd), sidewalkMat);
    strip.position.set(sx, 0.08, sz);
    strip.receiveShadow = true;
    group.add(strip);
  });

  // Individual West High-Rise City Blocks (separated cleanly by x=-105, x=-62 & z=-89.5, -62, -40, 0, +40!)
  [
    [-83.6, -75.8, 35.2, 19.6],
    [-83.6, -50.95, 35.2, 14.1],
    [-83.6, -20.0, 35.2, 32.4],
    [-83.6, 20.0, 35.2, 32.4],
  ].forEach(([bx, bz, bw, bd]) => {
    const blk = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.16, bd), sidewalkMat);
    blk.position.set(bx, 0.08, bz);
    blk.receiveShadow = true;
    group.add(blk);
  });

  // Separate North Landmark Strips (z = -58.2..-46.0), trimmed clear of Ocean Drive North & notched for Education Bay (x=11..21)
  const northLandmarkWest = new THREE.Mesh(new THREE.BoxGeometry(53.2, 0.16, 12.2), sidewalkMat);
  northLandmarkWest.position.set(-31.6, 0.08, -52.1);
  northLandmarkWest.receiveShadow = true;

  const northLandmarkEduLeft = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.16, 12.2), sidewalkMat);
  northLandmarkEduLeft.position.set(8.1, 0.08, -52.1);
  northLandmarkEduLeft.receiveShadow = true;

  const northLandmarkEduBack = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.16, 9.2), sidewalkMat);
  northLandmarkEduBack.position.set(16.0, 0.08, -53.6);
  northLandmarkEduBack.receiveShadow = true;

  const northLandmarkEast = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.16, 12.2), sidewalkMat);
  northLandmarkEast.position.set(28.6, 0.08, -52.1);
  northLandmarkEast.receiveShadow = true;
  group.add(northLandmarkWest, northLandmarkEduLeft, northLandmarkEduBack, northLandmarkEast);

  // Separate North Foothill Skyline Blocks (between z = -62 & z = -89.5, clear of Ghat Spine & Ocean Drive North)
  const northSkylineWest = new THREE.Mesh(new THREE.BoxGeometry(42.4, 0.16, 19.6), sidewalkMat);
  northSkylineWest.position.set(-36.8, 0.08, -75.8);
  northSkylineWest.receiveShadow = true;

  const northSkylineEast = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.16, 19.6), sidewalkMat);
  northSkylineEast.position.set(25.9, 0.08, -75.8);
  northSkylineEast.receiveShadow = true;
  group.add(northSkylineWest, northSkylineEast);

  // Separate South Beach Tower Plaza + Stadium Esplanade (z = 46..61.5, notched at x=-5.2..+5.2 for Contact Parking Bay!)
  const southTowerPlazaWest = new THREE.Mesh(new THREE.BoxGeometry(20.8, 0.16, 15.5), sidewalkMat);
  southTowerPlazaWest.position.set(-15.6, 0.08, 53.75);
  southTowerPlazaWest.receiveShadow = true;

  const southTowerPlazaBack = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.16, 12.5), sidewalkMat);
  southTowerPlazaBack.position.set(0, 0.08, 55.25);
  southTowerPlazaBack.receiveShadow = true;

  const southTowerPlazaEast = new THREE.Mesh(new THREE.BoxGeometry(20.8, 0.16, 15.5), sidewalkMat);
  southTowerPlazaEast.position.set(15.6, 0.08, 53.75);
  southTowerPlazaEast.receiveShadow = true;
  group.add(southTowerPlazaWest, southTowerPlazaBack, southTowerPlazaEast);

  // Beach Circle Studio Terrace Apron (About Me) & Football Stadium Concourse + Parking Apron (Skills)
  const beachStudioApron = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.18, 9.4), sidewalkMat);
  beachStudioApron.position.set(79.5, 0.09, -10.2);
  beachStudioApron.receiveShadow = true;
  const stadiumSkillsApron = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.16, 9.6), sidewalkMat);
  stadiumSkillsApron.position.set(-95.2, 0.08, 102.5);
  stadiumSkillsApron.receiveShadow = true;
  const stadiumBayPad = new THREE.Mesh(
    new THREE.BoxGeometry(22.0, 0.04, 7.6),
    new THREE.MeshStandardMaterial({ map: textures.roadAlbedo, roughness: 0.88, metalness: 0.1 })
  );
  stadiumBayPad.position.set(-94.0, 0.02, 109.6);
  stadiumBayPad.receiveShadow = true;
  group.add(beachStudioApron, stadiumSkillsApron, stadiumBayPad);

  // 7. Street Market + Civic Basketball Park + Cricket Stadium + Football Stadium + Civic Buildings
  group.add(buildStreetMarketQuadrant(textures, colliders));
  group.add(buildCivicParkQuadrant(textures, colliders));

  const cricketStadium = buildCricketStadium(textures, colliders);
  group.add(cricketStadium.group);

  const footballStadium = buildFootballStadium(textures, colliders);
  group.add(footballStadium.group);

  const baseballStadium = buildBaseballStadium(textures, colliders);
  group.add(baseballStadium.group);

  const portAndWaterPark = buildPortAndWaterPark(textures, colliders);
  group.add(portAndWaterPark.group);

  const cityFillers = buildCityFillers(textures, colliders);
  group.add(cityFillers.group);

  group.add(buildCityCommerceAndStalls(textures, colliders));

  const cityGardenAndBins = buildCityGardenAndBins(textures, colliders);
  group.add(cityGardenAndBins.group);

  group.add(buildCivicServiceBuildings(textures, colliders));

  const basketballMatch = buildBasketballMatchActors();
  group.add(basketballMatch.group);

  // 8. Large-Scale GTA 6 Skyline with 5 Distinct Architectural Archetypes + Vice Apex Mega Tower
  const skyscraperWindowMats: THREE.MeshStandardMaterial[] = [];
  const megaTower = buildMegaTower(-19.0, 0.16, -19.0, textures, colliders, skyscraperWindowMats);
  group.add(megaTower.group);
  buildDiverseCitySkyline(group, textures, colliders, skyscraperWindowMats);

  // 9. Multi-Species Trees Across Coast, Parks, Markets & Sahyadri Foothills (Coconut Palms, Banyan Oaks, Mountain Pines, Coral Blossoms)
  buildMultiSpeciesTrees(group, colliders);

  // 10. Boulevard + Mountain Highway Streetlights
  const dummy = new THREE.Object3D();
  const lampLocations: { x: number; y: number; z: number; rotY: number }[] = [];
  for (let d = -28; d <= 28; d += 14) {
    if (Math.abs(d) < 5) continue;
    lampLocations.push({ x: 33.4, y: 0, z: d, rotY: 0 });
    lampLocations.push({ x: -33.4, y: 0, z: d, rotY: Math.PI });
    lampLocations.push({ x: d, y: 0, z: 33.4, rotY: -Math.PI / 2 });
    lampLocations.push({ x: d, y: 0, z: -33.4, rotY: Math.PI / 2 });
  }
  // Ghat Highway & Summit Loop Streetlamps
  for (let gz = -72; gz >= -110; gz -= 14) {
    const gy = getDrivableRoadElevation(0, gz);
    lampLocations.push({ x: -5.2, y: gy, z: gz, rotY: 0 });
    lampLocations.push({ x: 5.2, y: gy, z: gz, rotY: Math.PI });
  }
  [-24, -6.5, 6.5, 24].forEach((gx) => {
    lampLocations.push({ x: gx, y: getDrivableRoadElevation(gx, -135), z: -139.2, rotY: -Math.PI / 2 });
  });
  // Port Access Boulevard Streetlamps
  [48, 60, 70].forEach((px) => {
    lampLocations.push({ x: px, y: 0, z: 119.2, rotY: Math.PI / 2 });
  });
  [48, 60].forEach((px) => {
    lampLocations.push({ x: px, y: 0, z: 110.8, rotY: -Math.PI / 2 });
  });

  const poleGeo = new THREE.CylinderGeometry(0.06, 0.09, 5.0, 8);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, lampLocations.length);

  const armGeo = new THREE.BoxGeometry(1.6, 0.07, 0.08);
  const armInst = new THREE.InstancedMesh(armGeo, poleMat, lampLocations.length);

  const bulbGeo = new THREE.BoxGeometry(0.45, 0.08, 0.22);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 2.0,
  });
  const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMat, lampLocations.length);

  lampLocations.forEach((loc, idx) => {
    dummy.position.set(loc.x, loc.y + 2.58, loc.z);
    dummy.rotation.set(0, loc.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);

    const armOffsetX = Math.cos(loc.rotY) * 0.75;
    const armOffsetZ = -Math.sin(loc.rotY) * 0.75;
    dummy.position.set(loc.x + armOffsetX, loc.y + 5.05, loc.z + armOffsetZ);
    dummy.rotation.set(0, loc.rotY, 0);
    dummy.updateMatrix();
    armInst.setMatrixAt(idx, dummy.matrix);

    const bulbOffsetX = Math.cos(loc.rotY) * 1.35;
    const bulbOffsetZ = -Math.sin(loc.rotY) * 1.35;
    dummy.position.set(loc.x + bulbOffsetX, loc.y + 4.97, loc.z + bulbOffsetZ);
    dummy.rotation.set(0, loc.rotY, 0);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(idx, dummy.matrix);
  });

  [poleInst, armInst, bulbInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  });
  lampLocations.forEach((loc) => colliders.addCircle(loc.x, loc.z, 0.28));

  // Beach Lifeguard Tower, Volleyball Poles & Sahyadri Gorge Cliff Boundaries (clear of Foothill Drive z=-89.5)
  colliders.addBox(71, -10, 2.8, 2.8);
  colliders.addCircle(76, 9.5, 0.35);
  colliders.addCircle(76, 15.5, 0.35);
  colliders.addBox(-24, -101.5, 34, 14);
  colliders.addBox(24, -101.5, 34, 14);

  // 11. Seven Unique Architectural Portfolio Landmarks + Dedicated Off-Road Parking Bays
  const bayAsphaltMat = new THREE.MeshStandardMaterial({
    map: textures.roadAlbedo,
    normalMap: textures.roadNormal,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.88,
    metalness: 0.1,
  });
  const bayStripeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const bayStopMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.65 });
  const bayPostMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 });

  DISTRICTS.forEach((district) => {
    const built = buildUniqueDistrictLandmark(district, textures);
    group.add(built.group);
    colliders.addBox(
      district.buildingPos[0],
      district.buildingPos[1],
      10.8,
      7.8,
      district.buildingRotY
    );
    districtHitBoxes.push(built.hitBox);
    landmarkGroups.set(district.id, built.group);
    landmarkAccentMats.set(district.id, built.accentMat);

    if (district.id !== 'about') {
      const stopGroundY = getDrivableRoadElevation(district.stopPos[0], district.stopPos[1]);
      const bayY = stopGroundY + (stopGroundY > 0.5 ? 0.07 : 0.032);

      // Dedicated painted off-lane asphalt parking bay aligned to stopHeading
      const bayGroup = new THREE.Group();
      bayGroup.position.set(district.stopPos[0], bayY, district.stopPos[1]);
      bayGroup.rotation.y = district.stopHeading;

      const bayPad = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.025, 7.6), bayAsphaltMat);
      bayPad.receiveShadow = true;
      bayGroup.add(bayPad);

      [-1.82, 1.82].forEach((lx) => {
        const sideLine = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 6.8), bayStripeMat);
        sideLine.rotation.x = -Math.PI / 2;
        sideLine.position.set(lx, 0.018, 0);
        bayGroup.add(sideLine);
      });
      const endLine = new THREE.Mesh(new THREE.PlaneGeometry(3.76, 0.12), bayStripeMat);
      endLine.rotation.x = -Math.PI / 2;
      endLine.position.set(0, 0.018, 3.4);
      bayGroup.add(endLine);

      const wheelStop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.22), bayStopMat);
      wheelStop.position.set(0, 0.06, 2.05);
      wheelStop.castShadow = true;
      bayGroup.add(wheelStop);

      // Compact illuminated "P" bollard at front-right corner of bay (outside car envelope)
      const pBollard = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.55, 8), bayPostMat);
      pBollard.position.set(1.75, 0.78, 3.35);
      const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.16), built.accentMat);
      pCap.position.set(1.75, 1.58, 3.35);
      bayGroup.add(pBollard, pCap);

      group.add(bayGroup);

      const padGeo = new THREE.RingGeometry(1.55, 2.05, 36);
      const padMat = new THREE.MeshBasicMaterial({
        color: district.accentHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });
      const padMesh = new THREE.Mesh(padGeo, padMat);
      padMesh.rotation.x = -Math.PI / 2;
      padMesh.position.set(district.stopPos[0], bayY + 0.022, district.stopPos[1]);
      group.add(padMesh);
      parkingPads.set(district.id, padMesh);
    }
  });

  // 12. 16 Realistic Moving Traffic Vehicles Across the Wide 4-Lane Boulevard
  const fleetSpecs: {
    kind: TrafficVehicleKind;
    color: number;
    laneHalf: number;
    direction: 1 | -1;
    progress: number;
    speed: number;
  }[] = [
    // Inner Oncoming Opposing Lanes (laneHalf = 36.0 & 38.0)
    { kind: 'suv', color: 0x0f172a, laneHalf: 36.0, direction: -1, progress: 0.04, speed: 0.022 },
    { kind: 'sedan', color: 0xf8fafc, laneHalf: 38.0, direction: -1, progress: 0.14, speed: 0.026 },
    { kind: 'pickup', color: 0xb45309, laneHalf: 36.0, direction: -1, progress: 0.28, speed: 0.021 },
    { kind: 'coupe', color: 0x0284c7, laneHalf: 38.0, direction: -1, progress: 0.41, speed: 0.028 },
    { kind: 'suv', color: 0x3f6212, laneHalf: 36.0, direction: -1, progress: 0.54, speed: 0.023 },
    { kind: 'sedan', color: 0x64748b, laneHalf: 38.0, direction: -1, progress: 0.67, speed: 0.025 },
    { kind: 'coupe', color: 0xf43f5e, laneHalf: 36.0, direction: -1, progress: 0.79, speed: 0.029 },
    { kind: 'pickup', color: 0x334155, laneHalf: 38.0, direction: -1, progress: 0.91, speed: 0.022 },
    // Fast Outer Same-Direction Lane (laneHalf = 40.6, safely clear of player lane 43.0 and parking bays ±46.8)
    { kind: 'coupe', color: 0xf59e0b, laneHalf: 40.6, direction: 1, progress: 0.08, speed: 0.028 },
    { kind: 'sedan', color: 0x1d4ed8, laneHalf: 40.6, direction: 1, progress: 0.21, speed: 0.025 },
    { kind: 'pickup', color: 0x10b981, laneHalf: 40.6, direction: 1, progress: 0.34, speed: 0.023 },
    { kind: 'suv', color: 0xe2e8f0, laneHalf: 40.6, direction: 1, progress: 0.48, speed: 0.026 },
    { kind: 'coupe', color: 0x8b5cf6, laneHalf: 40.6, direction: 1, progress: 0.62, speed: 0.030 },
    { kind: 'sedan', color: 0x18181b, laneHalf: 40.6, direction: 1, progress: 0.75, speed: 0.024 },
    { kind: 'suv', color: 0xbe123c, laneHalf: 40.6, direction: 1, progress: 0.88, speed: 0.027 },
    { kind: 'pickup', color: 0x0ea5e9, laneHalf: 40.6, direction: 1, progress: 0.97, speed: 0.022 },
  ];

  const trafficCars: TrafficCar[] = fleetSpecs.map((spec) => {
    const built = buildRealisticTrafficVehicle(spec.kind, spec.color, textures);
    group.add(built.group);
    return {
      group: built.group,
      wheels: built.wheels,
      laneHalf: spec.laneHalf,
      direction: spec.direction,
      loopProgress: spec.progress,
      speed: spec.speed,
    };
  });

  // 13. Parked Street Cars near Market, Downtown Plaza & Beach Boardwalk
  const parkedCars: { kind: TrafficVehicleKind; color: number; x: number; z: number; rotY: number }[] = [
    { kind: 'pickup', color: 0x0ea5e9, x: 29.5, z: 30.2, rotY: Math.PI / 2 },
    { kind: 'suv', color: 0x334155, x: -30.5, z: -4.8, rotY: Math.PI / 2 },
    { kind: 'coupe', color: 0xf59e0b, x: 4.8, z: -26, rotY: 0 },
    { kind: 'sedan', color: 0xf8fafc, x: -4.8, z: 24, rotY: Math.PI },
    { kind: 'suv', color: 0x0f172a, x: 52.0, z: -4, rotY: 0 },
  ];
  parkedCars.forEach((p) => {
    const built = buildRealisticTrafficVehicle(p.kind, p.color, textures);
    built.group.position.set(p.x, 0.16, p.z);
    built.group.rotation.y = p.rotY;
    group.add(built.group);
    colliders.addBox(p.x, p.z, 2.0, 4.3, p.rotY);
  });

  // 13B. Moving & Parked Bicycles, Sportbikes, and Scooters
  const fleet2W = buildCityTwoWheelers(colliders);
  group.add(fleet2W.group);

  // 13C. Final Return Parking Lot right beside Starting Point (empty space at x=46..54, z=6.4..14.2)
  const returnLot = new THREE.Group();
  const tarmacMat = new THREE.MeshStandardMaterial({
    map: textures.roadAlbedo,
    roughness: 0.88,
    metalness: 0.1,
  });
  const tarmacPad = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.03, 7.8), tarmacMat);
  tarmacPad.position.set(49.9, 0.168, 10.3);
  tarmacPad.receiveShadow = true;
  returnLot.add(tarmacPad);

  // Curb-cut ramp from Ocean Drive (x=45.6) onto Return Parking Lot
  const lotRamp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 6.2), tarmacMat);
  lotRamp.position.set(45.5, 0.08, 10.3);
  lotRamp.rotation.z = 0.09;
  lotRamp.receiveShadow = true;
  returnLot.add(lotRamp);

  // Crisp Painted Parking Stall Dividers (3 bays: z=7.7, z=10.3 VIP Return, z=12.9)
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  [-3.85, -1.35, 1.35, 3.85].forEach((dz) => {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.12), stripeMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(50.8, 0.19, 10.3 + dz);
    returnLot.add(line);
  });

  // Wheel Stops + Back Curb Barrier
  const stopMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.65 });
  [7.7, 10.3, 12.9].forEach((sz) => {
    const stop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 1.85), stopMat);
    stop.position.set(53.15, 0.24, sz);
    stop.castShadow = true;
    returnLot.add(stop);
  });
  const backCurb = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.34, 7.8),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78 })
  );
  backCurb.position.set(53.85, 0.32, 10.3);
  backCurb.castShadow = true;
  returnLot.add(backCurb);
  colliders.addBox(53.85, 10.3, 0.4, 7.8, 0);

  // Parked Visitor Coupe in North Stall (z=7.7), leaving Center Return Bay (10.3) & South Bay (12.9) open!
  const lotVisitorCar = buildRealisticTrafficVehicle('coupe', 0xcbd5e1, textures);
  lotVisitorCar.group.position.set(50.5, 0.18, 7.7);
  lotVisitorCar.group.rotation.y = Math.PI / 2;
  returnLot.add(lotVisitorCar.group);
  colliders.addBox(50.5, 7.7, 4.3, 2.0, 0);

  // Illuminated "P · RETURN PARKING" Sign Post facing Ocean Drive
  const pPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 3.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 })
  );
  pPost.position.set(53.5, 1.75, 13.75);
  returnLot.add(pPost);
  colliders.addCircle(53.5, 13.75, 0.35);

  const returnParkingSignMat = new THREE.MeshStandardMaterial({
    map: textures.createSignTexture('TOUR FINISH', 'RETURN PARKING', '#10B981'),
    emissive: 0x10b981,
    emissiveIntensity: 0.15,
    roughness: 0.35,
  });
  const pBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.15, 2.3),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
  );
  pBoard.position.set(53.5, 3.25, 13.75);
  const pFace = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 1.0), returnParkingSignMat);
  pFace.position.set(53.39, 3.25, 13.75);
  pFace.rotation.y = -Math.PI / 2;
  returnLot.add(pBoard, pFace);

  // Glowing Return Parking Pad + Floating 3D Beacon (unlocks brightly after visiting all 7 districts!)
  const returnParkingRing = new THREE.Mesh(
    new THREE.RingGeometry(1.45, 1.95, 36),
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.28,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    })
  );
  returnParkingRing.rotation.x = -Math.PI / 2;
  returnParkingRing.position.set(50.3, 0.205, 10.3);
  returnLot.add(returnParkingRing);

  const returnParkingBeacon = new THREE.Group();
  returnParkingBeacon.position.set(50.3, 3.1, 10.3);
  returnParkingBeacon.visible = false;
  const beaconCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    })
  );
  const beaconHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.82, 0.07, 8, 24),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
    })
  );
  beaconHalo.rotation.x = Math.PI / 2;
  returnParkingBeacon.add(beaconCrystal, beaconHalo);
  returnLot.add(returnParkingBeacon);

  group.add(returnLot);

  // 14. Animated Pedestrians (Boardwalk, Beach, Market, Downtown Sidewalks)
  const crowd = buildCityPedestrians();
  group.add(crowd.group);

  return {
    group,
    oceanMesh: skyAndOcean.oceanMesh,
    foamMesh: skyAndOcean.foamMesh,
    skyMat: skyAndOcean.skyMat,
    waterMat: skyAndOcean.waterMat,
    bollardLampMat: skyAndOcean.bollardLampMat,
    streetBulbMat: bulbMat,
    skyscraperWindowMats,
    returnParkingRing,
    returnParkingBeacon,
    returnParkingSignMat,
    boats: skyAndOcean.boats,
    waterfallMists: skyAndOcean.waterfallMists,
    pedestrians: crowd.pedestrians,
    updateBasketball: basketballMatch.update,
    updateCricket: cricketStadium.update,
    updateFootball: footballStadium.update,
    updateBaseball: baseballStadium.update,
    updateFillers: cityFillers.update,
    updateGardenAndBins: cityGardenAndBins.update,
    updateWaterfalls: skyAndOcean.updateWaterfalls,
    updateMegaTower: megaTower.update,
    updatePortAndWaterPark: portAndWaterPark.update,
    colliders,
    parkingPads,
    landmarkGroups,
    landmarkAccentMats,
    districtHitBoxes,
    trafficCars,
    twoWheelers: fleet2W.twoWheelers,
  };
}
