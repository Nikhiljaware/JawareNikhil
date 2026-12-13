import * as THREE from 'three';
import { CityTexturePack } from './cityTextures';
import { CityColliderRegistry } from './cityColliders';

export interface BasketballPlayerRig {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  team: 'crimson' | 'cobalt';
  role: 'dribbler' | 'defender' | 'shooter';
  baseX: number;
  baseZ: number;
  baseYaw: number;
  phase: number;
}

export interface BasketballMatchController {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

/**
 * Helper to mount crisp road-facing illuminated architectural signage on city service buildings.
 */
function addFacilitySign(
  parent: THREE.Group,
  textures: CityTexturePack,
  backingMat: THREE.Material,
  kicker: string,
  title: string,
  accentCss: string,
  x: number,
  y: number,
  z: number,
  width = 4.6,
  height = 1.65,
  rotY = 0
) {
  const tex = textures.createSignTexture(kicker, title, accentCss);
  const holder = new THREE.Group();
  holder.position.set(x, y, z);
  holder.rotation.y = rotY;

  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.24, height + 0.2, 0.18),
    backingMat
  );
  backing.castShadow = true;
  holder.add(backing);

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  face.position.z = 0.11;
  holder.add(face);

  parent.add(holder);
}

/**
 * Helper to build a stylized emergency/service vehicle parked cleanly beside a station.
 */
function buildParkedUtilityVehicle(
  kind: 'ambulance' | 'police' | 'firetruck',
  x: number,
  y: number,
  z: number,
  rotY: number
): THREE.Group {
  const veh = new THREE.Group();
  veh.position.set(x, y, z);
  veh.rotation.y = rotY;

  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.1,
    metalness: 0.4,
    clearcoat: 1.0,
  });

  if (kind === 'ambulance') {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.2 });
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.55,
      roughness: 0.35,
    });
    const blueBar = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.4,
    });

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.15, 1.5), whiteMat);
    cab.position.set(0, 0.85, 1.15);
    cab.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.55, 0.15), glassMat);
    windshield.position.set(0, 1.05, 1.88);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.65, 2.55), whiteMat);
    box.position.set(0, 1.12, -0.75);
    box.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.24, 2.58), redMat);
    stripe.position.set(0, 0.92, -0.75);
    const lightBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.28), blueBar);
    lightBar.position.set(0, 2.02, 0.3);
    veh.add(cab, windshield, box, stripe, lightBar);
  } else if (kind === 'police') {
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.28, metalness: 0.45 });
    const whiteDoorMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.2 });
    const beaconRed = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.5 });
    const beaconBlue = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 1.5 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.65, 3.85), blackMat);
    chassis.position.set(0, 0.55, 0);
    chassis.castShadow = true;
    const doors = new THREE.Mesh(new THREE.BoxGeometry(1.79, 0.52, 1.55), whiteDoorMat);
    doors.position.set(0, 0.56, 0.05);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.52, 1.85), glassMat);
    cabin.position.set(0, 1.06, -0.15);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.12, 1.35), whiteDoorMat);
    roof.position.set(0, 1.34, -0.15);
    const lRed = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.24), beaconRed);
    lRed.position.set(-0.26, 1.46, -0.1);
    const lBlue = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.24), beaconBlue);
    lBlue.position.set(0.26, 1.46, -0.1);
    veh.add(chassis, doors, cabin, roof, lRed, lBlue);
  } else {
    // Firetruck
    const fireRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.35 });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.85 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.65, 5.2), fireRedMat);
    body.position.set(0, 1.15, 0);
    body.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.65, 0.14), glassMat);
    windshield.position.set(0, 1.35, 2.56);
    const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 4.2), silverMat);
    ladder.position.set(0, 2.08, -0.35);
    const rollShutter = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.88, 2.3), silverMat);
    rollShutter.position.set(0, 1.02, -0.75);
    veh.add(body, windshield, ladder, rollShutter);
  }

  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.22, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const wz = kind === 'firetruck' ? 1.65 : 1.18;
  const wx = kind === 'firetruck' ? 0.96 : 0.82;
  [
    [-wx, 0.34, wz],
    [wx, 0.34, wz],
    [-wx, 0.34, -wz],
    [wx, 0.34, -wz],
  ].forEach(([px, py, pz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(px, py, pz);
    veh.add(w);
  });

  return veh;
}

/**
 * Builds realistic everyday & civic city buildings:
 * 1. Vice City General Hospital (+ Emergency Canopy, Helipad & Parked Ambulance)
 * 2. 24/7 Green Cross Medical Store & Pharmacy
 * 3. Apex National Bank (+ Columns, Vault Facade & ATM Kiosk)
 * 4. VCPD Police Precinct (+ Beacon Bar & Parked Police Cruiser)
 * 5. Fire & Rescue Station 07 (+ Twin Engine Bays, Hose Tower & Parked Firetruck)
 * 6. Sunset Fuel & EV Supercharger Canopy (+ Pumps & Mini Mart)
 * 7. Harbor Boardwalk Espresso & Bakery Cafe (+ Patio Seating)
 */
export function buildCivicServiceBuildings(
  textures: CityTexturePack,
  colliders?: CityColliderRegistry
): THREE.Group {
  const root = new THREE.Group();

  const darkSlateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.15 });
  const crispWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55, metalness: 0.08 });
  const limestoneMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.65, metalness: 0.06 });
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.82, metalness: 0.04 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.82 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    metalness: 0.45,
    clearcoat: 1.0,
  });

  // =========================================================================
  // 1. VICE CITY GENERAL HOSPITAL at (-47, 0, 56) facing North toward Harbor Blvd
  // =========================================================================
  const hospital = new THREE.Group();
  hospital.position.set(-47, 0, 56);
  hospital.rotation.y = Math.PI; // Face North (-Z world = local +Z)

  // Dedicated Sidewalk & Ambulance Bay Apron
  const hospApron = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.18, 15.0), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 }));
  hospApron.position.set(0, 0.09, 0);
  hospApron.receiveShadow = true;
  hospital.add(hospApron);

  // H-Shaped Hospital Main Wing + Flanking Clinical Wings
  const hospCenter = new THREE.Mesh(new THREE.BoxGeometry(12.6, 8.8, 5.2), crispWhiteMat);
  hospCenter.position.set(0, 4.58, -1.2);
  hospCenter.castShadow = true;
  hospCenter.receiveShadow = true;
  hospital.add(hospCenter);

  [-4.6, 4.6].forEach((wx) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 7.2, 8.2), crispWhiteMat);
    wing.position.set(wx, 3.78, -0.2);
    wing.castShadow = true;
    wing.receiveShadow = true;
    hospital.add(wing);
  });

  // Medical Glass Ribbon Windows
  [2.6, 5.0, 7.4].forEach((wy) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.95, 5.36), glassMat);
    band.position.set(0, wy, -1.2);
    hospital.add(band);
  });

  // Cantilevered Emergency Drop-Off Canopy + Pillars
  const erCanopy = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.4, 3.8), darkSlateMat);
  erCanopy.position.set(0, 3.4, 3.2);
  erCanopy.castShadow = true;
  hospital.add(erCanopy);
  [-3.1, 3.1].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 3.2, 10), steelMat);
    col.position.set(px, 1.78, 4.7);
    hospital.add(col);
  });

  // Glowing 3D Red Cross Medical Emblem on Upper Roof & Canopy
  const redCrossMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const addRedCross = (cx: number, cy: number, cz: number, s: number) => {
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.46 * s, 1.45 * s, 0.22 * s), redCrossMat);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.45 * s, 0.46 * s, 0.22 * s), redCrossMat);
    vBar.position.set(cx, cy, cz);
    hBar.position.set(cx, cy, cz);
    hospital.add(vBar, hBar);
  };
  addRedCross(0, 7.3, 1.5, 1.25);
  addRedCross(0, 3.65, 5.15, 0.72);

  // Rooftop Air-Ambulance Helipad
  const hPad = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.9, 0.25, 24), darkSlateMat);
  hPad.position.set(0, 9.1, -1.2);
  hospital.add(hPad);
  const hRing = new THREE.Mesh(new THREE.RingGeometry(1.85, 2.2, 24), redCrossMat);
  hRing.rotation.x = -Math.PI / 2;
  hRing.position.set(0, 9.25, -1.2);
  hospital.add(hRing);

  addFacilitySign(hospital, textures, darkSlateMat, '24/7 EMERGENCY', 'CITY HOSPITAL', '#EF4444', 0, 4.35, 3.3, 5.2, 1.65);

  // Parked Ambulance right at the ER Bay
  hospital.add(buildParkedUtilityVehicle('ambulance', -2.6, 0.18, 5.8, Math.PI / 2));
  root.add(hospital);

  // =========================================================================
  // 2. 24/7 MEDICAL STORE & PHARMACY at (-17, 0, 51.5) facing Harbor Blvd
  // =========================================================================
  const pharmacy = new THREE.Group();
  pharmacy.position.set(-17, 0, 51.5);
  pharmacy.rotation.y = Math.PI; // Face North toward Harbor Blvd

  const pharmBase = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.28, 5.4), darkSlateMat);
  pharmBase.position.y = 0.14;
  pharmacy.add(pharmBase);

  const pharmBody = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.0, 4.6), crispWhiteMat);
  pharmBody.position.set(0, 2.28, -0.1);
  pharmBody.castShadow = true;
  pharmBody.receiveShadow = true;
  pharmacy.add(pharmBody);

  // Clinical Teal Fascia Band & Illuminated Storefront Glass
  const tealMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.75,
    roughness: 0.3,
  });
  const pharmBand = new THREE.Mesh(new THREE.BoxGeometry(7.05, 0.55, 4.85), tealMat);
  pharmBand.position.set(0, 4.05, -0.1);
  pharmacy.add(pharmBand);

  const pharmGlass = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.1, 0.18), glassMat);
  pharmGlass.position.set(0, 1.45, 2.22);
  pharmacy.add(pharmGlass);

  // Glowing 3D Green Pharmacy Cross Sign on Roof Corner
  const greenCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.4, 0.25), tealMat);
  const greenCrossH = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.44, 0.25), tealMat);
  greenCrossV.position.set(-2.3, 5.2, 1.7);
  greenCrossH.position.set(-2.3, 5.2, 1.7);
  pharmacy.add(greenCrossV, greenCrossH);

  addFacilitySign(pharmacy, textures, darkSlateMat, '24H PHARMACY', 'MEDICAL STORE', '#10B981', 0.35, 3.25, 2.38, 4.6, 1.5);
  root.add(pharmacy);

  // =========================================================================
  // 3. APEX NATIONAL BANK at (+17, 0, 51.5) facing Harbor Blvd
  // =========================================================================
  const bank = new THREE.Group();
  bank.position.set(17, 0, 51.5);
  bank.rotation.y = Math.PI; // Face North toward Harbor Blvd

  const bankPlinth = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.42, 5.8), darkSlateMat);
  bankPlinth.position.y = 0.21;
  bank.add(bankPlinth);

  const bankVaultHall = new THREE.Mesh(new THREE.BoxGeometry(7.4, 4.9, 4.8), limestoneMat);
  bankVaultHall.position.set(0, 2.86, -0.2);
  bankVaultHall.castShadow = true;
  bankVaultHall.receiveShadow = true;
  bank.add(bankVaultHall);

  // 4 Tall Marble Entrance Columns + Gold Entablature Trim
  [-2.6, -1.0, 1.0, 2.6].forEach((cx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.4, 12), limestoneMat);
    col.position.set(cx, 2.62, 2.45);
    col.castShadow = true;
    bank.add(col);
  });

  const bankCornice = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.48, 5.6), limestoneMat);
  bankCornice.position.set(0, 5.2, 0.15);
  bank.add(bankCornice);

  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.16, 5.7), goldMat);
  goldTrim.position.set(0, 5.5, 0.15);
  bank.add(goldTrim);

  // Glass Revolving Door Entrance + Glowing Gold ATM Kiosk beside Steps
  const bankDoor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 0.24), glassMat);
  bankDoor.position.set(0, 1.72, 2.24);
  bank.add(bankDoor);

  const atmBox = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.55, 0.65), darkSlateMat);
  atmBox.position.set(3.4, 1.18, 2.15);
  const atmScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.55, 0.48),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  atmScreen.position.set(3.4, 1.42, 2.49);
  bank.add(atmBox, atmScreen);

  addFacilitySign(bank, textures, darkSlateMat, 'VAULT · ATM · FX', 'APEX NATIONAL BANK', '#FBBF24', 0, 3.85, 2.7, 5.2, 1.6);
  root.add(bank);

  // =========================================================================
  // 4. VCPD POLICE PRECINCT at (-34, 0, -52.1) facing South onto Mountain Blvd
  // =========================================================================
  const police = new THREE.Group();
  police.position.set(-34, 0, -52.1);
  police.rotation.y = 0; // Face South (+Z) toward Mountain Blvd

  const pdBase = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.36, 5.8), darkSlateMat);
  pdBase.position.y = 0.18;
  police.add(pdBase);

  const pdMain = new THREE.Mesh(new THREE.BoxGeometry(8.0, 4.8, 4.8), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.68 }));
  pdMain.position.set(0, 2.76, -0.2);
  pdMain.castShadow = true;
  police.add(pdMain);

  const pdLobby = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.8, 0.24), glassMat);
  pdLobby.position.set(0, 1.78, 2.22);
  police.add(pdLobby);

  const pdBlueBarMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x2563eb,
    emissiveIntensity: 1.5,
  });
  const pdLightStrip = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.24, 5.0), pdBlueBarMat);
  pdLightStrip.position.set(0, 5.24, -0.2);
  police.add(pdLightStrip);

  addFacilitySign(police, textures, darkSlateMat, 'PRECINCT 04', 'VICE CITY POLICE', '#3B82F6', 0, 3.85, 2.35, 5.0, 1.55);
  police.add(buildParkedUtilityVehicle('police', 3.4, 0.16, 3.9, Math.PI / 2));
  root.add(police);

  // =========================================================================
  // 4B. BESIDE POLICE STATION (WEST): VCPD INTERCEPTOR MOTOR POOL & K9 YARD (-43.6, 0, -52.4)
  // =========================================================================
  const motorPool = new THREE.Group();
  motorPool.position.set(-43.6, 0, -52.4);

  const mpPad = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 0.24, 6.8),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
  );
  mpPad.position.y = 0.12;
  mpPad.receiveShadow = true;
  motorPool.add(mpPad);

  // Painted yellow/blue patrol stall markings
  const stallStripeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  [-3.2, 0, 3.2].forEach((sx) => {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 4.6), stallStripeMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(sx, 0.25, 0.55);
    motorPool.add(line);
  });

  // Cantilevered Steel Carport Roof + Blue Precinct LED Fascia + K9 Operations Cabin
  const k9Shed = new THREE.Mesh(new THREE.BoxGeometry(7.8, 2.6, 1.6), darkSlateMat);
  k9Shed.position.set(0, 1.48, -2.25);
  k9Shed.castShadow = true;
  motorPool.add(k9Shed);

  const carportRoof = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.22, 4.4), darkSlateMat);
  carportRoof.position.set(0, 3.35, 0.25);
  carportRoof.castShadow = true;
  const carportNeon = new THREE.Mesh(new THREE.BoxGeometry(8.3, 0.16, 4.5), pdBlueBarMat);
  carportNeon.position.set(0, 3.5, 0.25);
  motorPool.add(carportRoof, carportNeon);

  [-3.6, 0, 3.6].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.1, 8), steelMat);
    col.position.set(px, 1.75, -1.35);
    motorPool.add(col);
  });

  // Protective amber security bollards along front apron corners
  [-3.8, 3.8].forEach((bx) => {
    const bollard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.85, 8),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
    );
    bollard.position.set(bx, 0.62, 3.15);
    motorPool.add(bollard);
  });

  addFacilitySign(motorPool, textures, darkSlateMat, 'K9 & INTERCEPTOR', 'VCPD MOTOR POOL', '#38BDF8', 0, 4.35, 2.45, 5.2, 1.35);
  // Two parked VCPD cruisers backed into the patrol bays facing Mountain Blvd
  motorPool.add(buildParkedUtilityVehicle('police', -1.6, 0.24, 0.8, 0));
  motorPool.add(buildParkedUtilityVehicle('police', 1.6, 0.24, 0.8, 0));
  root.add(motorPool);

  // =========================================================================
  // 4C. NW CORNER BESIDE MOTOR POOL: 24/7 "DONUT & JAVA" CORNER DINER (-52.4, 0, -53.2)
  // =========================================================================
  const donutDiner = new THREE.Group();
  donutDiner.position.set(-52.4, 0, -53.2);

  const dinerDeck = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.28, 5.6), darkSlateMat);
  dinerDeck.position.y = 0.14;
  donutDiner.add(dinerDeck);

  const dinerWallMat = new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.48 });
  const dinerCreamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 });
  const dinerBody = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.6, 4.4), dinerCreamMat);
  dinerBody.position.set(0, 2.08, -0.35);
  dinerBody.castShadow = true;
  const dinerBand = new THREE.Mesh(new THREE.BoxGeometry(5.76, 0.65, 4.56), dinerWallMat);
  dinerBand.position.set(0, 3.65, -0.35);
  const dinerGlass = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.85, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.72 })
  );
  dinerGlass.position.set(0, 1.45, 1.88);
  const dinerAwning = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 0.14, 1.8),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, map: textures.awningStripeTex, roughness: 0.65 })
  );
  dinerAwning.position.set(0, 2.72, 2.45);
  dinerAwning.rotation.x = 0.22;
  donutDiner.add(dinerBody, dinerBand, dinerGlass, dinerAwning);

  // Iconic Giant Pink-Frosted Glazed Donut Rooftop Sculpture
  const donutPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.1, 8), steelMat);
  donutPedestal.position.set(0, 4.45, -0.2);
  const donutDough = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.36, 12, 24),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 })
  );
  donutDough.position.set(0, 5.75, -0.2);
  const donutFrosting = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.31, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.35, emissive: 0xdb2777, emissiveIntensity: 0.25 })
  );
  donutFrosting.position.set(0, 5.82, -0.14);
  donutDiner.add(donutPedestal, donutDough, donutFrosting);

  addFacilitySign(donutDiner, textures, darkSlateMat, '24H GLAZED & ESPRESSO', 'DONUT & JAVA', '#F472B6', 0, 3.65, 2.02, 4.3, 1.35);

  // Two Outdoor Sidewalk Cafe Tables & Umbrellas facing Mountain Blvd (clear of corner tree at -56,-48)
  [-1.5, 1.3].forEach((tx, idx) => {
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 12), woodMat);
    tbl.position.set(tx, 0.88, 3.9);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.72, 6), steelMat);
    leg.position.set(tx, 0.52, 3.9);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.25, 6), steelMat);
    pole.position.set(tx, 1.45, 3.9);
    const umb = new THREE.Mesh(
      new THREE.ConeGeometry(1.22, 0.45, 8),
      new THREE.MeshStandardMaterial({ color: idx === 0 ? 0xf43f5e : 0x14b8a6, roughness: 0.6 })
    );
    umb.position.set(tx, 2.55, 3.9);
    umb.castShadow = true;
    donutDiner.add(tbl, leg, pole, umb);
  });
  root.add(donutDiner);

  // =========================================================================
  // 4D. BESIDE POLICE STATION (EAST): EV CHARGER & VICE DAILY NEWS PLAZA (-25.4, 0, -52.1)
  //     Fills the open pocket between Police Station (-29.5) and Experience Landmark (-21.4)
  // =========================================================================
  const precinctPocket = new THREE.Group();
  precinctPocket.position.set(-25.4, 0, -52.1);

  const pocketDeck = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.24, 5.8), limestoneMat);
  pocketDeck.position.y = 0.12;
  pocketDeck.receiveShadow = true;
  precinctPocket.add(pocketDeck);

  // Vice Daily Newsstand Kiosk on East Half of Pocket
  const newsBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 2.7, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
  );
  newsBody.position.set(1.15, 1.55, -0.6);
  newsBody.castShadow = true;
  const newsWindow = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 1.15, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.65 })
  );
  newsWindow.position.set(1.15, 1.7, 0.52);
  const newsAwning = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.12, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, map: textures.awningStripeTex, roughness: 0.62 })
  );
  newsAwning.position.set(1.15, 2.5, 0.92);
  newsAwning.rotation.x = 0.22;
  precinctPocket.add(newsBody, newsWindow, newsAwning);
  addFacilitySign(precinctPocket, textures, darkSlateMat, '24H PRESS', 'VICE DAILY', '#38BDF8', 1.15, 3.45, 0.55, 2.6, 0.92);

  // Twin VCPD EV Fast-Charger Pedestals on West Half + Flowering Stone Planter & Bench
  [-2.2, -1.1].forEach((cx) => {
    const charger = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.85, 0.42), darkSlateMat);
    charger.position.set(cx, 1.16, -1.2);
    charger.castShadow = true;
    const led = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.44),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    led.position.set(cx, 1.48, -0.98);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.14, 0.48), pdBlueBarMat);
    cap.position.set(cx, 2.12, -1.2);
    precinctPocket.add(charger, led, cap);
  });

  const pocketBench = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.58), woodMat);
  pocketBench.position.set(-1.55, 0.58, 1.65);
  const benchLegs = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.34, 0.46), darkSlateMat);
  benchLegs.position.set(-1.55, 0.39, 1.65);
  precinctPocket.add(pocketBench, benchLegs);
  root.add(precinctPocket);

  // =========================================================================
  // 5. FIRE & RESCUE STATION 07 at (+31.2, 0, -54.8) set back behind Mountain Blvd apron
  // =========================================================================
  const fireStation = new THREE.Group();
  fireStation.position.set(31.2, 0, -54.8);
  fireStation.rotation.y = 0; // Face South (+Z) toward Mountain Blvd

  const fsBase = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.34, 6.0), darkSlateMat);
  fsBase.position.y = 0.17;
  fireStation.add(fsBase);

  const fsHall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.6, 5.0), brickMat);
  fsHall.position.set(-0.7, 2.64, -0.2);
  fsHall.castShadow = true;
  fireStation.add(fsHall);

  // Classic Brick Hose-Drying Tower on Right Flank
  const hoseTower = new THREE.Mesh(new THREE.BoxGeometry(2.2, 8.2, 2.4), brickMat);
  hoseTower.position.set(3.1, 4.44, -0.8);
  hoseTower.castShadow = true;
  fireStation.add(hoseTower);

  const sirenOrb = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.45, 12),
    redCrossMat
  );
  sirenOrb.position.set(3.1, 8.8, -0.8);
  fireStation.add(sirenOrb);

  // Twin Engine Bay Glass Garage Doors
  [-2.35, 0.65].forEach((bx) => {
    const bay = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.1, 0.22), glassMat);
    bay.position.set(bx, 1.9, 2.32);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.24, 0.32), goldMat);
    frame.position.set(bx, 3.55, 2.35);
    fireStation.add(bay, frame);
  });

  addFacilitySign(fireStation, textures, darkSlateMat, 'STATION 07', 'FIRE & RESCUE', '#F97316', -0.7, 4.35, 2.45, 5.0, 1.5);
  fireStation.add(buildParkedUtilityVehicle('firetruck', -2.35, 0.16, 4.2, 0));
  root.add(fireStation);

  // =========================================================================
  // 6. SUNSET FUEL & EV SUPERCHARGER STATION at (+50.2, 0, -35) facing West
  // =========================================================================
  const fuelStation = new THREE.Group();
  fuelStation.position.set(50.2, 0, -35);
  fuelStation.rotation.y = -Math.PI / 2; // Face West onto Ocean Drive

  const fuelPad = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.24, 6.2), darkSlateMat);
  fuelPad.position.y = 0.12;
  fuelStation.add(fuelPad);

  // Mini Convenience Kiosk at Back of Pad
  const mart = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.2, 2.4), crispWhiteMat);
  mart.position.set(0, 1.84, -1.6);
  mart.castShadow = true;
  fuelStation.add(mart);

  // Cantilevered Illuminated Canopy Roof
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.45, 4.2), darkSlateMat);
  canopy.position.set(0, 3.9, 0.7);
  canopy.castShadow = true;
  fuelStation.add(canopy);

  const canopyNeon = new THREE.Mesh(
    new THREE.BoxGeometry(7.95, 0.18, 4.35),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.4 })
  );
  canopyNeon.position.set(0, 4.18, 0.7);
  fuelStation.add(canopyNeon);

  // Support Pillars + 3 Fuel / EV Charger Dispensers
  [-2.6, 0, 2.6].forEach((px, idx) => {
    if (idx !== 1) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 10), steelMat);
      post.position.set(px, 2.0, 0.9);
      fuelStation.add(post);
    }
    const pump = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 1.6, 0.52),
      idx === 2 ? tealMat : goldMat
    );
    pump.position.set(px, 1.04, 1.4);
    fuelStation.add(pump);
  });

  addFacilitySign(fuelStation, textures, darkSlateMat, '24H MART & EV', 'SUNSET FUEL', '#F59E0B', 0, 4.1, 2.9, 4.8, 1.45);
  root.add(fuelStation);

  // =========================================================================
  // 7. HARBOR BOARDWALK CAFE & BAKERY at (+50.0, 0, 34) facing West
  // =========================================================================
  const cafe = new THREE.Group();
  cafe.position.set(50.0, 0, 34);
  cafe.rotation.y = -Math.PI / 2;

  const cafeDeck = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.28, 5.4), woodMat);
  cafeDeck.position.y = 0.14;
  cafe.add(cafeDeck);

  const cafeBody = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.8, 3.8), limestoneMat);
  cafeBody.position.set(0, 2.18, -0.5);
  cafeBody.castShadow = true;
  cafe.add(cafeBody);

  const cafeAwning = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 0.16, 2.1),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, map: textures.awningStripeTex, roughness: 0.65 })
  );
  cafeAwning.position.set(0, 2.85, 1.85);
  cafeAwning.rotation.x = 0.22;
  cafe.add(cafeAwning);

  const cafeWindow = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 1.9, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.75 })
  );
  cafeWindow.position.set(0, 1.5, 1.42);
  cafe.add(cafeWindow);

  addFacilitySign(cafe, textures, darkSlateMat, 'ESPRESSO · BAKERY', 'BOARDWALK CAFE', '#FB7185', 0, 3.85, 1.52, 4.4, 1.4);
  root.add(cafe);

  if (colliders) {
    // Hospital complex + parked ambulance
    colliders.addBox(-47, 56, 13.8, 12.2, Math.PI);
    colliders.addBox(-44.4, 50.2, 4.2, 2.1, 0);
    // Medical Store & Apex Bank
    colliders.addBox(-17, 51.5, 7.4, 5.4, Math.PI);
    colliders.addBox(17, 51.5, 8.2, 5.8, Math.PI);
    // Police Precinct + Cruiser + West Motor Pool + Donut & Java Diner + East Newsstand & EV Plaza
    colliders.addBox(-34, -52.1, 9.0, 6.0, 0);
    colliders.addBox(-30.6, -48.2, 4.0, 2.0, 0);
    colliders.addBox(-43.6, -52.4, 8.4, 6.8, 0);
    colliders.addBox(-52.4, -53.2, 6.4, 5.6, 0);
    colliders.addCircle(-53.9, -49.3, 0.75);
    colliders.addCircle(-51.1, -49.3, 0.75);
    colliders.addBox(-25.4, -52.1, 6.4, 5.8, 0);
    // Fire Station + Parked Firetruck
    colliders.addBox(31.2, -54.8, 9.2, 6.2, 0);
    colliders.addBox(28.85, -50.6, 2.3, 5.4, 0);
    // Sunset Fuel & EV Station + Boardwalk Cafe
    colliders.addBox(50.2, -35, 8.4, 6.2, -Math.PI / 2);
    colliders.addBox(50.0, 34, 7.4, 5.4, -Math.PI / 2);
  }

  return root;
}

/**
 * Builds 6 animated 3v3 basketball players + 2 bouncing orange basketballs on the
 * Civic Park Basketball Court (centered at x = -19, z = 20, surface y = 0.27).
 */
export function buildBasketballMatchActors(): BasketballMatchController {
  const root = new THREE.Group();
  const players: BasketballPlayerRig[] = [];

  const headGeo = new THREE.SphereGeometry(0.145, 10, 10);
  const hairGeo = new THREE.SphereGeometry(0.155, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const jerseyGeo = new THREE.BoxGeometry(0.38, 0.54, 0.24);
  const shortsGeo = new THREE.BoxGeometry(0.36, 0.24, 0.23);
  const legGeo = new THREE.BoxGeometry(0.13, 0.58, 0.14);
  legGeo.translate(0, -0.29, 0);
  const armGeo = new THREE.BoxGeometry(0.1, 0.48, 0.11);
  armGeo.translate(0, -0.24, 0);

  const skinPalette = [0x8d5524, 0xc68642, 0xf1c27d, 0xe0ac69];
  const skinMats = skinPalette.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 }));
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });
  const sneakerMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });

  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.55 });
  const cobaltMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55 });

  // 6 players positioned across the 12m x 7.6m court (-25..-13 in X, 16.2..23.8 in Z)
  const roster: {
    team: 'crimson' | 'cobalt';
    role: 'dribbler' | 'defender' | 'shooter';
    x: number;
    z: number;
    yaw: number;
    phase: number;
  }[] = [
    // Ball-handling Crimson Point Guard & Cobalt Defender near Left Hoop (-24.2)
    { team: 'crimson', role: 'dribbler', x: -20.8, z: 19.6, yaw: -Math.PI / 2, phase: 0.0 },
    { team: 'cobalt', role: 'defender', x: -22.2, z: 19.8, yaw: Math.PI / 2, phase: 0.5 },
    // Wing Shooter & Wing Defender
    { team: 'crimson', role: 'shooter', x: -16.8, z: 17.8, yaw: -Math.PI * 0.65, phase: 1.2 },
    { team: 'cobalt', role: 'defender', x: -18.2, z: 18.2, yaw: Math.PI * 0.35, phase: 2.0 },
    // Right Half-Court Dribbler & Defender attacking Right Hoop (-13.8)
    { team: 'cobalt', role: 'dribbler', x: -16.4, z: 21.8, yaw: Math.PI / 2, phase: 1.7 },
    { team: 'crimson', role: 'defender', x: -15.0, z: 21.5, yaw: -Math.PI / 2, phase: 2.6 },
  ];

  roster.forEach((spec, idx) => {
    const g = new THREE.Group();
    const skinMat = skinMats[idx % skinMats.length];
    const jerseyMat = spec.team === 'crimson' ? crimsonMat : cobaltMat;

    const leftLeg = new THREE.Mesh(legGeo, skinMat);
    leftLeg.position.set(-0.095, 0.58, 0);
    const rightLeg = new THREE.Mesh(legGeo, skinMat);
    rightLeg.position.set(0.095, 0.58, 0);

    const sneakerL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.22), sneakerMat);
    sneakerL.position.set(0, -0.54, 0.04);
    leftLeg.add(sneakerL);

    const sneakerR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.22), sneakerMat);
    sneakerR.position.set(0, -0.54, 0.04);
    rightLeg.add(sneakerR);

    const shorts = new THREE.Mesh(shortsGeo, jerseyMat);
    shorts.position.set(0, 0.68, 0);

    const torso = new THREE.Mesh(jerseyGeo, jerseyMat);
    torso.position.set(0, 1.02, 0);
    torso.castShadow = true;

    const leftArm = new THREE.Mesh(armGeo, skinMat);
    leftArm.position.set(-0.25, 1.23, 0);
    const rightArm = new THREE.Mesh(armGeo, skinMat);
    rightArm.position.set(0.25, 1.23, 0);

    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.set(0, 1.44, 0);
    const hair = new THREE.Mesh(hairGeo, hairMat);
    hair.position.set(0, 1.47, -0.01);

    g.add(leftLeg, rightLeg, shorts, torso, leftArm, rightArm, head, hair);
    g.position.set(spec.x, 0.27, spec.z);
    g.rotation.y = spec.yaw;
    root.add(g);

    players.push({
      group: g,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      team: spec.team,
      role: spec.role,
      baseX: spec.x,
      baseZ: spec.z,
      baseYaw: spec.yaw,
      phase: spec.phase,
    });
  });

  // 2 Realistic Ribbed Orange Basketballs
  const ballGeo = new THREE.SphereGeometry(0.16, 12, 12);
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55 });
  const ball1 = new THREE.Mesh(ballGeo, ballMat);
  ball1.castShadow = true;
  const ball2 = new THREE.Mesh(ballGeo, ballMat);
  ball2.castShadow = true;
  root.add(ball1, ball2);

  const update = (elapsed: number) => {
    const dribbler1 = players[0];
    const dribbler2 = players[4];

    for (let i = 0; i < players.length; i += 1) {
      const p = players[i];
      const t = elapsed + p.phase;

      if (p.role === 'dribbler') {
        const weaveX = Math.sin(t * 2.1) * 0.85;
        const weaveZ = Math.cos(t * 1.5) * 0.65;
        p.group.position.set(p.baseX + weaveX, 0.27, p.baseZ + weaveZ);
        p.group.rotation.y = p.baseYaw + Math.sin(t * 1.8) * 0.35;

        const stride = Math.sin(t * 7.2) * 0.42;
        p.leftLeg.rotation.x = stride;
        p.rightLeg.rotation.x = -stride;
        p.leftArm.rotation.x = -0.35;
        p.rightArm.rotation.x = -0.65 + Math.sin(t * 9.0) * 0.25; // Dribble hand bounce
      } else if (p.role === 'defender') {
        const shuffleZ = Math.sin(t * 2.2) * 0.7;
        p.group.position.set(p.baseX, 0.27, p.baseZ + shuffleZ);
        p.group.rotation.y = p.baseYaw + Math.sin(t * 1.6) * 0.22;

        const stance = Math.sin(t * 5.0) * 0.18;
        p.leftLeg.rotation.x = stance;
        p.rightLeg.rotation.x = -stance;
        p.leftArm.rotation.z = -0.55; // Defensive contest arms wide
        p.rightArm.rotation.z = 0.55;
        p.rightArm.rotation.x = -0.6 + Math.sin(t * 3.8) * 0.25;
      } else {
        // Shooter periodically jumps for a jump shot!
        const shotCycle = (t * 0.55) % 1;
        const jump = shotCycle > 0.72 ? Math.sin(((shotCycle - 0.72) / 0.28) * Math.PI) * 0.45 : 0;
        p.group.position.set(p.baseX, 0.27 + jump, p.baseZ);
        const armRaise = shotCycle > 0.68 ? -2.35 : -0.45;
        p.leftArm.rotation.x = armRaise * 0.7;
        p.rightArm.rotation.x = armRaise;
        p.leftLeg.rotation.x = jump * 0.4;
        p.rightLeg.rotation.x = -jump * 0.4;
      }
    }

    // Dribble ball 1 cleanly in front of Crimson PG
    const d1Pos = dribbler1.group.position;
    const d1Yaw = dribbler1.group.rotation.y;
    const bounce1 = Math.abs(Math.sin((elapsed + dribbler1.phase) * 4.5));
    ball1.position.set(
      d1Pos.x + Math.sin(d1Yaw) * 0.45,
      0.43 + bounce1 * 0.78,
      d1Pos.z + Math.cos(d1Yaw) * 0.45
    );
    ball1.rotation.x = elapsed * 4;

    // Dribble ball 2 cleanly in front of Cobalt PG
    const d2Pos = dribbler2.group.position;
    const d2Yaw = dribbler2.group.rotation.y;
    const bounce2 = Math.abs(Math.sin((elapsed + dribbler2.phase) * 4.5));
    ball2.position.set(
      d2Pos.x + Math.sin(d2Yaw) * 0.45,
      0.43 + bounce2 * 0.78,
      d2Pos.z + Math.cos(d2Yaw) * 0.45
    );
    ball2.rotation.z = elapsed * 4;
  };

  return { group: root, update };
}
