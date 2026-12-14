import * as THREE from 'three';
import { CityTexturePack } from './cityTextures';
import { CityColliderRegistry } from './cityColliders';

export interface PortAndWaterParkResult {
  group: THREE.Group;
  update: (elapsed: number, nightFactor?: number) => void;
}

function createShipPlanform(halfBeam: number, sternZ: number, bowZ: number, shoulderZ: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, bowZ);
  s.quadraticCurveTo(halfBeam * 0.78, bowZ * 0.65, halfBeam, shoulderZ);
  s.lineTo(halfBeam * 0.94, sternZ + 2.0);
  s.quadraticCurveTo(halfBeam * 0.88, sternZ, 0, sternZ);
  s.quadraticCurveTo(-halfBeam * 0.88, sternZ, -halfBeam * 0.94, sternZ + 2.0);
  s.lineTo(-halfBeam, shoulderZ);
  s.quadraticCurveTo(-halfBeam * 0.78, bowZ * 0.65, 0, bowZ);
  return s;
}

/**
 * Builds two major coastal landmarks cleanly along the east shoreline flanking the Baseball Stadium:
 * 1. VICE COASTAL PORT ("CARGO TERMINAL") at (70..124, 0, 73.5..104.5) — drivable via Port Access Boulevard
 * 2. IMAGICAA AQUA WATER PARK at (61.2..85.5, 0, 46.8..70.8) — Mykonos/Santorini themed park inspired by Imagicaa
 */
export function buildPortAndWaterPark(
  textures: CityTexturePack,
  colliders: CityColliderRegistry
): PortAndWaterParkResult {
  const root = new THREE.Group();

  // Shared Materials
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.86,
    metalness: 0.06,
    normalMap: textures.concreteNormal,
    normalScale: new THREE.Vector2(0.42, 0.42),
  });
  const darkAsphaltMat = new THREE.MeshStandardMaterial({
    map: textures.roadAlbedo,
    normalMap: textures.roadNormal,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.86,
    metalness: 0.12,
  });
  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.68,
    metalness: 0.28,
    normalMap: textures.concreteNormal,
    normalScale: new THREE.Vector2(0.25, 0.25),
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.24, metalness: 0.86 });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x854d27,
    roughness: 0.82,
    normalMap: textures.boardwalkNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
  });
  const hazardYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.25 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b132b,
    roughness: 0.06,
    metalness: 0.48,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.82,
  });

  // =========================================================================
  // PART A: VICE COASTAL PORT & CARGO TERMINAL (Right beside Baseball East Side)
  //         Drivable Landside Quay: x = 70.1..88.9, z = 73.5..104.5
  //         Finger Piers & Ship Berth: x = 88.9..124, z = 73.5..107
  // =========================================================================
  const port = new THREE.Group();

  // Precise Quay Edge Colliders (leaving Port Gate z=104.5 open so cars & pedestrians enter cleanly!)
  colliders.addBox(79.5, 73.6, 18.8, 0.8, 0); // North seawall guard curb
  colliders.addBox(86.4, 89.0, 4.8, 30.8, 0); // East crane-rail quay edge safety barrier
  colliders.addBox(70.1, 89.0, 0.8, 30.8, 0); // West boundary fence beside Baseball Stadium

  // 1. Raised Concrete Quay Apron + Tarmac Lane + Yellow Safety Edge
  const quayDeck = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.76, 31.0), concreteMat);
  quayDeck.position.set(79.5, 0.14, 89.0);
  quayDeck.receiveShadow = true;
  quayDeck.castShadow = true;
  port.add(quayDeck);

  const quayRoad = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.04, 30.2), darkAsphaltMat);
  quayRoad.position.set(74.8, 0.54, 89.4);
  quayRoad.receiveShadow = true;
  port.add(quayRoad);

  const hazardEdge = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 31.0), hazardYellowMat);
  hazardEdge.position.set(88.78, 0.52, 89.0);
  port.add(hazardEdge);

  // Two Deep-Water Shipping Finger Piers jutting East into the Ocean (z = 77.2 & z = 100.8)
  const pilingGeo = new THREE.CylinderGeometry(0.28, 0.3, 1.4, 8);
  const pierDeckMat = new THREE.MeshStandardMaterial({
    map: textures.boardwalkAlbedo,
    normalMap: textures.boardwalkNormal,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.78,
    metalness: 0.08,
  });

  [77.2, 100.8].forEach((pz) => {
    const fingerPier = new THREE.Mesh(new THREE.BoxGeometry(31.5, 0.34, 4.6), concreteMat);
    fingerPier.position.set(104.6, 0.38, pz);
    fingerPier.castShadow = true;
    fingerPier.receiveShadow = true;
    port.add(fingerPier);

    const pierWalk = new THREE.Mesh(new THREE.BoxGeometry(30.8, 0.05, 3.6), pierDeckMat);
    pierWalk.position.set(104.5, 0.57, pz);
    port.add(pierWalk);

    for (let px = 91; px <= 119; px += 4.6) {
      [-1.85, 1.85].forEach((dz) => {
        const piling = new THREE.Mesh(pilingGeo, slateMat);
        piling.position.set(px, -0.32, pz + dz);
        port.add(piling);
      });
    }
  });

  // Mooring Bollards along Quay Edge & Finger Piers
  const bollardGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.52, 10);
  for (let bz = 75.5; bz <= 102.5; bz += 5.4) {
    const bol = new THREE.Mesh(bollardGeo, hazardYellowMat);
    bol.position.set(88.5, 0.78, bz);
    port.add(bol);
  }

  // 2. Harbor Master Control Tower & Customs Gatehouse at (74.2, 0.52, 77.2)
  const harborOffice = new THREE.Group();
  harborOffice.position.set(74.2, 0.52, 77.2);
  harborOffice.rotation.y = -Math.PI / 2;
  colliders.addBox(74.2, 77.2, 4.6, 5.6, 0);

  const officeHull = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.4, 4.2), slateMat);
  officeHull.position.y = 1.7;
  officeHull.castShadow = true;
  const controlDeck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.8, 3.6), glassMat);
  controlDeck.position.y = 4.3;
  controlDeck.castShadow = true;
  const controlRoof = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.28, 4.2), steelMat);
  controlRoof.position.y = 5.34;
  const radarMast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 2.2, 8), steelMat);
  radarMast.position.set(0, 6.5, 0);
  const radarScanner = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.24, 0.24), hazardYellowMat);
  radarScanner.position.set(0, 7.62, 0);
  harborOffice.add(officeHull, controlDeck, controlRoof, radarMast, radarScanner);

  const portSignTex = textures.createSignTexture('SHIPPING · MARINA', 'VICE CARGO PORT', '#F59E0B');
  const portSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 1.4),
    new THREE.MeshBasicMaterial({ map: portSignTex })
  );
  portSign.position.set(0, 2.6, 2.16);
  harborOffice.add(portSign);
  port.add(harborOffice);

  // 3. Towering Red & Amber Ship-to-Shore Gantry Cranes (x = 85.2, z = 82.0 & z = 96.0)
  const craneRedMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.36, metalness: 0.45 });
  const craneBoomMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.36, metalness: 0.45 });
  const craneBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xff1e42,
    emissiveIntensity: 2.2,
  });

  const craneTrolleys: { group: THREE.Group; baseX: number; phase: number }[] = [];
  const craneContainerColors = [0x0ea5e9, 0xf97316, 0x10b981, 0xe11d48, 0x6366f1];

  [82.0, 96.0].forEach((cz, cIdx) => {
    const crane = new THREE.Group();
    crane.position.set(85.2, 0.52, cz);

    [-2.1, 2.1].forEach((lx) => {
      [-2.3, 2.3].forEach((lz) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.48, 12.6, 0.48), craneRedMat);
        leg.position.set(lx, 6.3, lz);
        leg.castShadow = true;
        const bogie = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 1.3), slateMat);
        bogie.position.set(lx, 0.28, lz);
        crane.add(leg, bogie);
      });
    });

    const portalCross = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.65, 5.2), craneRedMat);
    portalCross.position.set(0, 6.4, 0);
    const machHouse = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.4, 4.4), slateMat);
    machHouse.position.set(-1.6, 13.8, 0);
    machHouse.castShadow = true;

    const boom = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.9, 3.6), craneBoomMat);
    boom.position.set(6.2, 12.4, 0);
    boom.castShadow = true;

    const apexTower = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.6, 4.2), craneRedMat);
    apexTower.position.set(0, 14.9, 0);
    const frontStay = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 15.8, 6), steelMat);
    frontStay.position.set(7.4, 14.8, 0);
    frontStay.rotation.z = 1.24;
    const backStay = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6.2, 6), steelMat);
    backStay.position.set(-2.2, 14.8, 0);
    backStay.rotation.z = -0.82;

    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), craneBeaconMat);
    beacon.position.set(0, 17.45, 0);
    crane.add(portalCross, machHouse, boom, apexTower, frontStay, backStay, beacon);

    const trolley = new THREE.Group();
    trolley.position.set(8.5, 11.9, 0);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 1.5), hazardYellowMat);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.6, 6), steelMat);
    cable.position.y = -2.1;
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 2.1, 4.4),
      new THREE.MeshStandardMaterial({
        color: craneContainerColors[(cIdx * 2) % craneContainerColors.length],
        roughness: 0.55,
      })
    );
    box.position.y = -4.2;
    box.castShadow = true;
    trolley.add(cab, cable, box);
    crane.add(trolley);
    craneTrolleys.push({ group: trolley, baseX: 8.5, phase: cIdx * 1.9 });

    port.add(crane);
  });

  // 4. Stacked Port Container Yard (x = 81.5, z = 76.5..100) + Parked Semi-Trailer Truck
  const containerGeo = new THREE.BoxGeometry(2.2, 2.05, 4.5);
  for (let row = 0; row < 4; row += 1) {
    const cz = 76.5 + row * 7.8;
    colliders.addBox(81.5, cz, 2.5, 4.8, 0);
    for (let tier = 0; tier < (row % 2 === 0 ? 2 : 1); tier += 1) {
      const cMesh = new THREE.Mesh(
        containerGeo,
        new THREE.MeshStandardMaterial({
          color: craneContainerColors[(row + tier) % craneContainerColors.length],
          roughness: 0.58,
          metalness: 0.18,
        })
      );
      cMesh.position.set(81.5, 1.55 + tier * 2.08, cz);
      cMesh.castShadow = true;
      cMesh.receiveShadow = true;
      port.add(cMesh);
    }
  }

  // Parked Semi-Trailer Container Hauler on Quay Asphalt Lane (east side clear of entrance)
  const truck = new THREE.Group();
  truck.position.set(78.2, 0.54, 94.0);
  colliders.addBox(78.2, 93.0, 2.5, 8.6, 0);
  const cabUnit = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 2.2, 2.1),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
  );
  cabUnit.position.set(0, 1.35, -3.2);
  cabUnit.castShadow = true;
  const trailerBed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.4, 5.6), slateMat);
  trailerBed.position.set(0, 0.85, 0.8);
  const trailerBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 2.15, 5.2),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.52 })
  );
  trailerBox.position.set(0, 2.1, 0.8);
  trailerBox.castShadow = true;
  truck.add(cabUnit, trailerBed, trailerBox);
  port.add(truck);

  // 5. Realistic Ocean-Going Container Ship ("M.V. VICE HORIZON") cleanly berthed East-West inside the slip between both finger piers
  const cargoShip = new THREE.Group();
  cargoShip.position.set(104.2, -0.15, 89.0);
  cargoShip.rotation.order = 'YXZ';
  cargoShip.rotation.y = -Math.PI / 2; // Bow points East (+X) out toward open ocean, parallel to both finger piers

  const hullRedMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.55, metalness: 0.16 });
  const hullNavyMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.34,
    metalness: 0.32,
    clearcoat: 0.4,
  });
  const whitePaintMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.36 });
  const shipDeckMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 });
  const lifeboatOrangeMat = new THREE.MeshPhysicalMaterial({ color: 0xf97316, roughness: 0.24, clearcoat: 0.85 });
  const bridgeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0xfde047,
    emissiveIntensity: 0.6,
    roughness: 0.25,
  });
  const navPortMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 2.0,
  });
  const navStbdMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 2.0,
  });

  // Sculpted Hull Planform (Lower Anti-Fouling + Boot-Top Stripe + Navy Freeboard + Flared Forecastle Bow)
  // Note: ExtrudeGeometry rotated +PI/2 maps shape.y -> +Z. Put bow toward -Z by rotating -PI/2 or flipping shape.
  const lowerShape = createShipPlanform(3.4, -12.6, 14.8, 7.6);
  const lowerGeo = new THREE.ExtrudeGeometry(lowerShape, {
    depth: 1.55,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.14,
    bevelSegments: 2,
  });
  lowerGeo.rotateX(Math.PI / 2);
  lowerGeo.rotateY(Math.PI); // Bow points North (-Z), stern points South (+Z)
  const lowerHull = new THREE.Mesh(lowerGeo, hullRedMat);
  lowerHull.position.y = 0.92;
  cargoShip.add(lowerHull);

  // Bulbous Bow protruding at waterline
  const bulbousBow = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 12), hullRedMat);
  bulbousBow.scale.set(0.85, 0.78, 2.2);
  bulbousBow.position.set(0, 0.05, -15.3);
  cargoShip.add(bulbousBow);

  // White Plimsoll / Boot-Top Waterline Stripe
  const bootGeo = new THREE.ExtrudeGeometry(createShipPlanform(3.48, -12.7, 15.0, 7.7), {
    depth: 0.22,
    bevelEnabled: false,
  });
  bootGeo.rotateX(Math.PI / 2);
  bootGeo.rotateY(Math.PI);
  const bootStripe = new THREE.Mesh(bootGeo, whitePaintMat);
  bootStripe.position.y = 1.12;
  cargoShip.add(bootStripe);

  // Upper Navy Steel Hull Topsides + Weather Deck
  const upperGeo = new THREE.ExtrudeGeometry(createShipPlanform(3.58, -12.9, 15.6, 8.0), {
    depth: 1.75,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.14,
    bevelSegments: 2,
  });
  upperGeo.rotateX(Math.PI / 2);
  upperGeo.rotateY(Math.PI);
  const upperHull = new THREE.Mesh(upperGeo, hullNavyMat);
  upperHull.position.y = 2.75;
  upperHull.castShadow = true;
  cargoShip.add(upperHull);

  const deckGeo = new THREE.ExtrudeGeometry(createShipPlanform(3.38, -12.5, 14.9, 7.8), {
    depth: 0.14,
    bevelEnabled: false,
  });
  deckGeo.rotateX(Math.PI / 2);
  deckGeo.rotateY(Math.PI);
  const shipDeck = new THREE.Mesh(deckGeo, shipDeckMat);
  shipDeck.position.y = 2.94;
  shipDeck.receiveShadow = true;
  cargoShip.add(shipDeck);

  // Raised Forecastle Bow Bulwark + Twin Mooring Winches + Hawsepipe Anchors + Foremast
  const bowBulwark = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.8, 3), whitePaintMat);
  bowBulwark.rotation.x = -Math.PI / 2;
  bowBulwark.rotation.z = Math.PI;
  bowBulwark.scale.set(1.05, 1.0, 0.22);
  bowBulwark.position.set(0, 3.22, -13.3);
  const foremast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 4.4, 8), whitePaintMat);
  foremast.position.set(0, 5.1, -13.6);
  const foreYard = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.08), whitePaintMat);
  foreYard.position.set(0, 6.4, -13.6);
  cargoShip.add(bowBulwark, foremast, foreYard);

  [-1, 1].forEach((side) => {
    const anchor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.52), slateMat);
    anchor.position.set(side * 2.1, 2.05, -13.1);
    anchor.rotation.y = side * 0.45;
    const winch = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.9, 10), craneRedMat);
    winch.rotation.z = Math.PI / 2;
    winch.position.set(side * 1.15, 3.3, -12.1);
    cargoShip.add(anchor, winch);
  });

  // Cargo Hatch Coamings + White Lashing Bridges + 3-Tier Ribbed Container Stacks
  for (let bz = 0; bz < 3; bz += 1) {
    const bayZ = -7.6 + bz * 5.6;
    const hatchCoaming = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.45, 5.1), hullRedMat);
    hatchCoaming.position.set(0, 3.12, bayZ);
    cargoShip.add(hatchCoaming);

    if (bz > 0) {
      const lashingBridge = new THREE.Mesh(new THREE.BoxGeometry(6.1, 2.2, 0.24), whitePaintMat);
      lashingBridge.position.set(0, 4.2, bayZ - 2.78);
      cargoShip.add(lashingBridge);
    }

    const tierCount = bz === 1 ? 3 : 2;
    for (let bx = -1; bx <= 1; bx += 2) {
      for (let tier = 0; tier < tierCount; tier += 1) {
        const cont = new THREE.Mesh(
          new THREE.BoxGeometry(2.45, 1.88, 4.75),
          new THREE.MeshStandardMaterial({
            color: craneContainerColors[(bz * 3 + tier + (bx > 0 ? 1 : 0)) % craneContainerColors.length],
            roughness: 0.48,
            metalness: 0.2,
          })
        );
        cont.position.set(bx * 1.48, 4.28 + tier * 1.92, bayZ);
        cont.castShadow = true;
        cargoShip.add(cont);
      }
    }
  }

  // Multi-Tiered Aft White Superstructure, Cantilevered Bridge Wings, Lifeboats, Funnel & Lattice Radar Mast
  const accomTier1 = new THREE.Mesh(new THREE.BoxGeometry(5.9, 2.4, 4.2), whitePaintMat);
  accomTier1.position.set(0, 4.1, 9.6);
  accomTier1.castShadow = true;
  const accomTier2 = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.2, 3.6), whitePaintMat);
  accomTier2.position.set(0, 6.4, 9.6);
  accomTier2.castShadow = true;

  // Illuminated cabin porthole strips on accommodation block
  [4.3, 5.5, 6.6].forEach((py) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(5.62, 0.34, 3.4), bridgeGlowMat);
    strip.position.set(0, py, 9.55);
    cargoShip.add(strip);
  });

  // Cantilevered Bridge Wing Deck & Panoramic Angled Wheelhouse
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.15, 2.6), whitePaintMat);
  bridgeDeck.position.set(0, 8.05, 9.35);
  bridgeDeck.castShadow = true;
  const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(7.35, 0.72, 2.72), glassMat);
  bridgeGlass.position.set(0, 8.15, 9.32);
  const bridgeRoof = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.22, 2.8), whitePaintMat);
  bridgeRoof.position.set(0, 8.74, 9.35);

  // Port & Starboard Bridge Wing Navigation Lights
  const portLight = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), navPortMat);
  portLight.position.set(-3.95, 8.3, 9.35);
  const stbdLight = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), navStbdMat);
  stbdLight.position.set(3.95, 8.3, 9.35);

  // Tapered Exhaust Funnel (Red-White-Navy Marine Stack) + Soot Lip
  const funnelBase = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.85, 2.3, 12), craneRedMat);
  funnelBase.position.set(0, 9.65, 10.75);
  funnelBase.castShadow = true;
  const funnelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.64, 0.45, 12), hullNavyMat);
  funnelCap.position.set(0, 10.9, 10.75);

  // Lattice Radar Mast + Spinning Marine Radar + Satellite Radome
  const shipMast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.22, 4.1, 8), steelMat);
  shipMast.position.set(0, 10.8, 9.15);
  const shipRadarBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.22), whitePaintMat);
  shipRadarBar.position.set(0, 12.15, 9.15);
  const shipSatDome = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), whitePaintMat);
  shipSatDome.position.set(-1.35, 9.35, 9.45);

  // Twin Orange Davit Lifeboats mounted on Superstructure Flanks
  [-3.15, 3.15].forEach((lx) => {
    const boat = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.35, 4, 8), lifeboatOrangeMat);
    boat.rotation.x = Math.PI / 2;
    boat.position.set(lx, 5.4, 9.8);
    cargoShip.add(boat);
  });

  // Hull Wake Foam Collar around M.V. VICE HORIZON
  const shipWakeMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const shipWake = new THREE.Mesh(new THREE.RingGeometry(4.4, 5.2, 32), shipWakeMat);
  shipWake.rotation.x = -Math.PI / 2;
  shipWake.scale.set(0.92, 1, 3.15);
  shipWake.position.set(0, 0.06, 0.2);

  cargoShip.add(
    accomTier1,
    accomTier2,
    bridgeDeck,
    bridgeGlass,
    bridgeRoof,
    portLight,
    stbdLight,
    funnelBase,
    funnelCap,
    shipMast,
    shipRadarBar,
    shipSatDome,
    shipWake
  );
  port.add(cargoShip);

  // 6. Realistic Harbor Tugboat ("VICE TITAN") standing off the South Finger Pier
  const tug = new THREE.Group();
  tug.position.set(116.5, -0.1, 106.8);
  tug.rotation.order = 'YXZ';
  tug.rotation.y = -Math.PI * 0.36;

  const tugHullGeo = new THREE.ExtrudeGeometry(createShipPlanform(1.45, -3.1, 3.6, 1.2), {
    depth: 1.15,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.14,
    bevelSegments: 2,
  });
  tugHullGeo.rotateX(Math.PI / 2);
  const tugHull = new THREE.Mesh(tugHullGeo, craneRedMat);
  tugHull.position.y = 1.02;
  tugHull.castShadow = true;

  const tugBulwark = new THREE.Mesh(
    new THREE.ExtrudeGeometry(createShipPlanform(1.48, -3.05, 3.55, 1.2), {
      depth: 0.28,
      bevelEnabled: false,
    }),
    hullNavyMat
  );
  tugBulwark.geometry.rotateX(Math.PI / 2);
  tugBulwark.position.y = 1.26;

  // Bow Push-Knee Bumper + Side Rubber Tire Fenders
  const pushKnee = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.25, 0.55), slateMat);
  pushKnee.position.set(0, 1.05, 3.65);
  [-1, 1].forEach((side) => {
    [-1.4, 0, 1.4].forEach((tz) => {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.09, 6, 12), slateMat);
      tire.rotation.y = Math.PI / 2;
      tire.position.set(side * 1.48, 0.68, tz);
      tug.add(tire);
    });
  });

  // Two-Tier Tug Wheelhouse + Twin Stacks + Fire Monitor + Radar Arch
  const tugLowerHouse = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.15, 2.35), whitePaintMat);
  tugLowerHouse.position.set(0, 1.65, 0.55);
  tugLowerHouse.castShadow = true;
  const tugWheelhouse = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.95, 1.75), whitePaintMat);
  tugWheelhouse.position.set(0, 2.65, 0.72);
  const tugGlass = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.52, 1.8), glassMat);
  tugGlass.position.set(0, 2.75, 0.72);
  const tugRoof = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.14, 1.95), whitePaintMat);
  tugRoof.position.set(0, 3.16, 0.72);

  [-0.58, 0.58].forEach((sx) => {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.45, 10), hazardYellowMat);
    stack.position.set(sx, 2.55, -0.95);
    const stackTop = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.25, 10), slateMat);
    stackTop.position.set(sx, 3.3, -0.95);
    tug.add(stack, stackTop);
  });

  const tugMast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.4, 6), steelMat);
  tugMast.position.set(0, 3.85, 0.65);
  const tugBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), hazardYellowMat);
  tugBeacon.position.set(0, 4.6, 0.65);
  const fireMonitor = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 6), craneRedMat);
  fireMonitor.position.set(0, 3.42, 1.35);
  fireMonitor.rotation.x = 0.6;

  const tugWake = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.3, 20), shipWakeMat);
  tugWake.rotation.x = -Math.PI / 2;
  tugWake.scale.set(0.85, 1, 1.9);
  tugWake.position.set(0, 0.06, 0);

  tug.add(
    tugHull,
    tugBulwark,
    pushKnee,
    tugLowerHouse,
    tugWheelhouse,
    tugGlass,
    tugRoof,
    tugMast,
    tugBeacon,
    fireMonitor,
    tugWake
  );
  port.add(tug);

  root.add(port);

  // =========================================================================
  // PART B: IMAGICAA AQUA WATER PARK (Coastal Zone: x = 61.2..85.5, z = 46.8..70.8)
  //         Mykonos Whitewashed & Santorini Royal-Blue Domes + Loopy Woopy Funnel +
  //         Zip Zap Zoom 3-Lane Mat Racer + Wacky Wavess + Floatsa Lazy River
  // =========================================================================
  const waterPark = new THREE.Group();
  const wpX = 73.3;
  const wpZ = 58.8;
  waterPark.position.set(wpX, 0, wpZ);
  colliders.addBox(wpX, wpZ, 24.4, 24.0, 0);

  // Mykonos / Santorini Theme Materials
  const mykonosWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.52 });
  const santoriniBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    roughness: 0.25,
    clearcoat: 0.7,
  });
  const royalDomeMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.2,
    clearcoat: 0.85,
  });
  const stoneDeckMat = new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.68 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.26, metalness: 0.8 });

  // 1. Sunlit Limestone Resort Deck + Cycladic White & Blue Perimeter Balustrade
  const wpDeck = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.3, 23.6), stoneDeckMat);
  wpDeck.position.y = 0.15;
  wpDeck.receiveShadow = true;
  waterPark.add(wpDeck);

  // Whitewashed Cycladic Entrance Castle Gate with Twin Santorini Blue Domes (-11.7, z = 0)
  const wpSignTex = textures.createSignTexture('LOOPY WOOPY · WACKY WAVESS', 'IMAGICAA AQUA', '#38BDF8');
  const wpSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 1.85),
    new THREE.MeshBasicMaterial({ map: wpSignTex })
  );
  wpSign.position.set(-11.82, 4.45, 0);
  wpSign.rotation.y = -Math.PI / 2;
  waterPark.add(wpSign);

  [-3.1, 3.1].forEach((az) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.3, 4.4, 1.3), mykonosWhiteMat);
    tower.position.set(-11.5, 2.5, az);
    tower.castShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.32, 1.36), santoriniBlueMat);
    band.position.set(-11.5, 4.35, az);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      royalDomeMat
    );
    dome.position.set(-11.5, 4.7, az);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.45, 8), goldTrimMat);
    finial.position.set(-11.5, 5.58, az);
    waterPark.add(tower, band, dome, finial);
  });
  const archSpan = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.6, 5.4), mykonosWhiteMat);
  archSpan.position.set(-11.5, 4.35, 0);
  waterPark.add(archSpan);

  // 2. WACKY WAVESS — Giant Turquoise Wave Pool + Cycladic Gazebo Stage + Wave Crests
  const wpWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x06b6d4,
    emissive: 0x0284c7,
    emissiveIntensity: 0.36,
    roughness: 0.05,
    clearcoat: 1.0,
    normalMap: textures.waterNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
  });

  const wavePoolRim = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.36, 10.6), mykonosWhiteMat);
  wavePoolRim.position.set(-4.2, 0.25, 4.8);
  const wavePoolTrim = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.14, 10.8), santoriniBlueMat);
  wavePoolTrim.position.set(-4.2, 0.44, 4.8);
  const wavePoolWater = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.28, 9.8), wpWaterMat);
  wavePoolWater.position.set(-4.2, 0.34, 4.8);
  waterPark.add(wavePoolRim, wavePoolTrim, wavePoolWater);

  // Iconic Greek Blue-Domed Wave Stage Gazebo at South Edge of Wacky Wavess Pool
  const stageDeck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.55, 2.2), mykonosWhiteMat);
  stageDeck.position.set(-4.2, 0.55, 10.4);
  [-1.7, 1.7].forEach((sx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.5, 8), mykonosWhiteMat);
    col.position.set(-4.2 + sx, 1.95, 10.4);
    waterPark.add(col);
  });
  const stageDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.55, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    royalDomeMat
  );
  stageDome.scale.set(1.45, 0.85, 0.9);
  stageDome.position.set(-4.2, 3.15, 10.4);
  waterPark.add(stageDeck, stageDome);

  const waveFoamMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });
  const waveCrests: THREE.Mesh[] = [];
  for (let w = 0; w < 3; w += 1) {
    const crest = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.07, 0.48), waveFoamMat);
    crest.position.set(-4.2, 0.5, 1.4 + w * 2.8);
    waterPark.add(crest);
    waveCrests.push(crest);
  }

  // 3. FLOATSA — Circular Lazy River Loop on East Side + Tropical Island + Colorful Tubes
  const lazyCenter = new THREE.Vector3(5.6, 0.3, -4.6);
  const lazyRim = new THREE.Mesh(new THREE.RingGeometry(2.45, 5.4, 30), mykonosWhiteMat);
  lazyRim.rotation.x = -Math.PI / 2;
  lazyRim.position.set(lazyCenter.x, 0.31, lazyCenter.z);
  const lazyOuter = new THREE.Mesh(new THREE.RingGeometry(2.6, 5.2, 28), wpWaterMat);
  lazyOuter.rotation.x = -Math.PI / 2;
  lazyOuter.position.set(lazyCenter.x, 0.34, lazyCenter.z);
  const lazyIsland = new THREE.Mesh(
    new THREE.CylinderGeometry(2.55, 2.65, 0.36, 24),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.86 })
  );
  lazyIsland.position.set(lazyCenter.x, 0.26, lazyCenter.z);
  const islandGazebo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 1.1, 0.5, 12),
    mykonosWhiteMat
  );
  islandGazebo.position.set(lazyCenter.x, 0.65, lazyCenter.z);
  const islandDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    royalDomeMat
  );
  islandDome.position.set(lazyCenter.x, 0.9, lazyCenter.z);
  waterPark.add(lazyRim, lazyOuter, lazyIsland, islandGazebo, islandDome);

  const tubeColors = [0xf43f5e, 0xfacc15, 0x38bdf8, 0xec4899];
  const swimTubes: { mesh: THREE.Mesh; phase: number }[] = [];
  tubeColors.forEach((col, i) => {
    const tube = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.16, 8, 16),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.32 })
    );
    tube.rotation.x = Math.PI / 2;
    tube.position.set(lazyCenter.x, 0.47, lazyCenter.z);
    waterPark.add(tube);
    swimTubes.push({ mesh: tube, phase: (i / tubeColors.length) * Math.PI * 2 });
  });

  // 4. GRAND AQUAMAGICAA TOWER (13.8m) + LOOPY WOOPY FUNNEL + ZIP ZAP ZOOM MAT RACERS
  const slideTower = new THREE.Group();
  slideTower.position.set(6.4, 0.3, 6.0);

  [-2.2, 2.2].forEach((sx) => {
    [-2.2, 2.2].forEach((sz) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 11.4, 8), mykonosWhiteMat);
      col.position.set(sx, 5.7, sz);
      col.castShadow = true;
      slideTower.add(col);
    });
  });

  [6.4, 10.2].forEach((py, idx) => {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.32, 5.1), mykonosWhiteMat);
    deck.position.y = py;
    deck.castShadow = true;
    const blueTrim = new THREE.Mesh(new THREE.BoxGeometry(5.22, 0.16, 5.22), santoriniBlueMat);
    blueTrim.position.y = py + 0.12;
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.88, 5.2),
      new THREE.MeshStandardMaterial({ color: idx === 0 ? 0x0284c7 : 0xf43f5e, wireframe: true })
    );
    rail.position.y = py + 0.56;
    slideTower.add(deck, blueTrim, rail);
  });

  // Iconic Santorini Blue Crown Dome atop the Grand Tower
  const towerDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    royalDomeMat
  );
  towerDome.position.y = 11.2;
  towerDome.castShadow = true;
  const towerSpire = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.4, 8), goldTrimMat);
  towerSpire.position.y = 14.3;
  slideTower.add(towerDome, towerSpire);
  waterPark.add(slideTower);

  // RIDE 1 — LOOPY WOOPY / SCREAMER GIANT STRIPED TORNADO FUNNEL (Signature Imagicaa Attraction!)
  const funnelGroup = new THREE.Group();
  funnelGroup.position.set(0.5, 4.6, 6.8);
  funnelGroup.rotation.z = -0.34;
  funnelGroup.rotation.y = 0.25;

  const funnelShell = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 0.65, 3.8, 22, 1, true),
    new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      roughness: 0.15,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
    })
  );
  funnelShell.rotation.z = Math.PI / 2;
  funnelShell.castShadow = true;

  // Vivid Coral & Yellow Vortex Rings circling the Funnel Mouth
  [
    { x: -1.65, r: 2.28, col: 0xf43f5e },
    { x: -0.65, r: 1.78, col: 0xfacc15 },
    { x: 0.45, r: 1.28, col: 0xf43f5e },
  ].forEach((ring) => {
    const rMesh = new THREE.Mesh(
      new THREE.TorusGeometry(ring.r, 0.11, 8, 24),
      new THREE.MeshPhysicalMaterial({ color: ring.col, roughness: 0.18, clearcoat: 1.0 })
    );
    rMesh.rotation.y = Math.PI / 2;
    rMesh.position.x = ring.x;
    funnelGroup.add(rMesh);
  });
  funnelGroup.add(funnelShell);
  waterPark.add(funnelGroup);

  // Support A-Frame beneath Tornado Funnel
  [-0.8, 0.8].forEach((fz) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 4.5, 6), steelMat);
    strut.position.set(0.3, 2.25, 6.8 + fz);
    waterPark.add(strut);
  });

  // Launch Chute feeding from Tower Deck (y=10.2) into Tornado Funnel + Exit Splash into Wave Pool
  const funnelFeedCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(4.3, 10.4, 6.2),
    new THREE.Vector3(2.8, 7.6, 6.8),
    new THREE.Vector3(1.8, 5.2, 6.8),
  ]);
  const funnelFeed = new THREE.Mesh(
    new THREE.TubeGeometry(funnelFeedCurve, 20, 0.56, 10, false),
    new THREE.MeshPhysicalMaterial({ color: 0xf43f5e, roughness: 0.15, clearcoat: 1.0 })
  );
  funnelFeed.castShadow = true;
  waterPark.add(funnelFeed);

  const funnelExitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.2, 3.8, 6.6),
    new THREE.Vector3(-2.8, 2.1, 5.8),
    new THREE.Vector3(-4.2, 0.58, 5.2),
  ]);
  const funnelExit = new THREE.Mesh(
    new THREE.TubeGeometry(funnelExitCurve, 18, 0.58, 10, false),
    new THREE.MeshPhysicalMaterial({ color: 0x06b6d4, roughness: 0.15, clearcoat: 1.0 })
  );
  waterPark.add(funnelExit);

  // RIDE 2 — ZIP ZAP ZOOM: Triple Parallel Rainbow Speed Mat-Racer Lanes!
  const racerColors = [0xf43f5e, 0xfacc15, 0x38bdf8];
  racerColors.forEach((rCol, laneIdx) => {
    const zOff = 3.2 + laneIdx * 0.92;
    const racerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(4.4, 6.6, zOff),
      new THREE.Vector3(1.6, 4.6, zOff),
      new THREE.Vector3(-0.8, 2.9, zOff),
      new THREE.Vector3(-2.6, 1.2, zOff),
      new THREE.Vector3(-4.2, 0.58, zOff),
    ]);
    const racerMesh = new THREE.Mesh(
      new THREE.TubeGeometry(racerCurve, 26, 0.34, 8, false),
      new THREE.MeshPhysicalMaterial({ color: rCol, roughness: 0.14, clearcoat: 1.0 })
    );
    racerMesh.castShadow = true;
    waterPark.add(racerMesh);
  });

  // RIDE 3 — TWISTER / RAFTA Spiral Tube plunging from Top Tower into Lazy River
  const twisterCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(6.4, 10.4, 3.8),
    new THREE.Vector3(8.1, 7.6, 1.2),
    new THREE.Vector3(6.2, 4.6, -1.5),
    new THREE.Vector3(3.6, 2.2, 0.2),
    new THREE.Vector3(2.4, 0.58, -1.8),
  ]);
  const twisterMesh = new THREE.Mesh(
    new THREE.TubeGeometry(twisterCurve, 34, 0.52, 10, false),
    new THREE.MeshPhysicalMaterial({ color: 0xa855f7, roughness: 0.14, clearcoat: 1.0 })
  );
  twisterMesh.castShadow = true;
  waterPark.add(twisterMesh);

  // 5. PIRATE BAY — Kids Splash Castle + Giant Tipping Bucket at (-5.2, 0.3, -5.8)
  const splashPad = new THREE.Group();
  splashPad.position.set(-5.2, 0.3, -5.8);

  const spDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(3.8, 4.0, 0.18, 24),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 })
  );
  spDeck.position.y = 0.08;
  splashPad.add(spDeck);

  const bucketTower = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 4.6, 8), mykonosWhiteMat);
  bucketTower.position.y = 2.3;
  const tippingBucket = new THREE.Group();
  tippingBucket.position.set(0, 4.5, 0);
  const bucketDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 0.58, 1.15, 14),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28 })
  );
  bucketDrum.position.y = 0.25;
  const bucketRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.78, 0.08, 6, 16),
    royalDomeMat
  );
  bucketRim.rotation.x = Math.PI / 2;
  bucketRim.position.y = 0.78;
  tippingBucket.add(bucketDrum, bucketRim);
  splashPad.add(bucketTower, tippingBucket);

  const splashRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 2.4, 24), waveFoamMat);
  splashRing.rotation.x = -Math.PI / 2;
  splashRing.position.y = 0.2;
  splashPad.add(splashRing);

  [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((a, i) => {
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.11, 8, 18, Math.PI),
      new THREE.MeshStandardMaterial({ color: [0xf43f5e, 0x0284c7, 0xfacc15][i], roughness: 0.35 })
    );
    arch.position.set(Math.cos(a) * 2.2, 0.15, Math.sin(a) * 2.2);
    arch.rotation.y = -a;
    splashPad.add(arch);
  });
  waterPark.add(splashPad);

  // Poolside Mykonos White & Blue Cabanas along North Deck Edge
  [-8.6, -4.6].forEach((cx, idx) => {
    const cab = new THREE.Group();
    cab.position.set(cx, 0.3, -10.0);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.45, 0.68, 4),
      new THREE.MeshStandardMaterial({ color: idx === 0 ? 0x0284c7 : 0xf43f5e, roughness: 0.55 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.0, 6), mykonosWhiteMat);
    post.position.y = 1.0;
    const lounger = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.22, 0.78),
      mykonosWhiteMat
    );
    lounger.position.set(0.3, 0.14, 0.4);
    cab.add(roof, post, lounger);
    waterPark.add(cab);
  });

  root.add(waterPark);

  // Zero-GC Per-Frame Animation Update
  const update = (elapsed: number, nightFactor = 0.35) => {
    // 1. Port Crane Trolleys + Port & Ship Radar Scanners + Ship/Tug Ocean Heave
    radarScanner.rotation.y = elapsed * 2.4;
    shipRadarBar.rotation.y = -elapsed * 3.1;
    const craneFlash = Math.sin(elapsed * 3.1) > 0.3 ? 1.0 : 0.25;
    craneBeaconMat.emissiveIntensity = (1.1 + nightFactor * 2.2) * craneFlash;
    bridgeGlowMat.emissiveIntensity = 0.3 + nightFactor * 1.4;

    for (let i = 0; i < craneTrolleys.length; i += 1) {
      const tr = craneTrolleys[i];
      tr.group.position.x = tr.baseX + Math.sin(elapsed * 0.35 + tr.phase) * 3.6;
    }

    cargoShip.position.y = -0.15 + Math.sin(elapsed * 1.15) * 0.12;
    cargoShip.rotation.z = Math.sin(elapsed * 0.95) * 0.016;
    cargoShip.rotation.x = Math.cos(elapsed * 0.78) * 0.006;
    tug.position.y = -0.1 + Math.cos(elapsed * 1.5) * 0.09;
    tug.rotation.z = Math.cos(elapsed * 1.3) * 0.028;

    // 2. Imagicaa Aqua Wave Pool Rolling Crests + Floatsa Tubes + Tipping Bucket
    for (let w = 0; w < waveCrests.length; w += 1) {
      const u = (elapsed * 0.32 + w / 3) % 1;
      waveCrests[w].position.z = 0.4 + u * 8.8;
    }
    for (let t = 0; t < swimTubes.length; t += 1) {
      const tb = swimTubes[t];
      const angle = elapsed * 0.48 + tb.phase;
      tb.mesh.position.set(
        lazyCenter.x + Math.cos(angle) * 3.9,
        0.47 + Math.sin(elapsed * 2.4 + tb.phase) * 0.04,
        lazyCenter.z + Math.sin(angle) * 3.9
      );
      tb.mesh.rotation.z = angle;
    }

    const bucketCycle = (elapsed * 0.25) % 1;
    tippingBucket.rotation.z =
      bucketCycle > 0.72 ? Math.sin(((bucketCycle - 0.72) / 0.28) * Math.PI) * 1.35 : 0;
    const splashBurst =
      bucketCycle > 0.76 ? 1.0 + Math.sin(((bucketCycle - 0.76) / 0.24) * Math.PI) * 0.45 : 0.75;
    splashRing.scale.set(splashBurst, splashBurst, 1);
  };

  return { group: root, update };
}
