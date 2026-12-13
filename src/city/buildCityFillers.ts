import * as THREE from 'three';
import { CityTexturePack } from './cityTextures';
import { CityColliderRegistry } from './cityColliders';

export interface CityFillersResult {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

/**
 * Fills remaining open city blocks, park halves, coastal corners, and beach stretches
 * with distinctive interactive landmarks, transit hubs, recreation zones, and animated details.
 */
export function buildCityFillers(
  textures: CityTexturePack,
  colliders: CityColliderRegistry
): CityFillersResult {
  const root = new THREE.Group();

  const slateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.22 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.8 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.8 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.84 });
  const warmStoneMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.65 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    metalness: 0.45,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.75,
  });

  // =========================================================================
  // 1. COASTAL FERRIS WHEEL ("VICE EYE") at (52.5, 0, 61.5)
  //    Fills the empty coastal space north of Baseball Ground & east of Road
  // =========================================================================
  const ferrisGroup = new THREE.Group();
  ferrisGroup.position.set(52.5, 0, 61.5);
  ferrisGroup.rotation.y = Math.PI / 2; // Face West toward Cricket Road / Harbor Corner
  colliders.addBox(52.5, 61.5, 7.6, 11.4, 0);

  const fDeck = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.28, 7.4), concreteMat);
  fDeck.position.y = 0.14;
  fDeck.receiveShadow = true;
  ferrisGroup.add(fDeck);

  // Twin A-frame Support Legs
  const legGeo = new THREE.CylinderGeometry(0.16, 0.24, 10.2, 8);
  [-1.95, 1.95].forEach((lz) => {
    const legL = new THREE.Mesh(legGeo, steelMat);
    legL.position.set(-2.3, 4.9, lz);
    legL.rotation.z = -0.24;
    legL.castShadow = true;

    const legR = new THREE.Mesh(legGeo, steelMat);
    legR.position.set(2.3, 4.9, lz);
    legR.rotation.z = 0.24;
    legR.castShadow = true;

    ferrisGroup.add(legL, legR);
  });

  // Ticket Kiosk beside Base
  const ticketBooth = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.5, 2.2), slateMat);
  ticketBooth.position.set(-4.2, 1.5, 2.1);
  ticketBooth.castShadow = true;
  const boothRoof = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.25, 2.6),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 0.85 })
  );
  boothRoof.position.set(-4.2, 2.85, 2.1);
  ferrisGroup.add(ticketBooth, boothRoof);

  const fSignTex = textures.createSignTexture('COASTAL PIER', 'VICE EYE WHEEL', '#F43F5E');
  const fSign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.15), new THREE.MeshBasicMaterial({ map: fSignTex }));
  fSign.position.set(0, 1.6, 3.72);
  ferrisGroup.add(fSign);

  // Rotating Wheel Rim + Glowing Neon Halo + 10 Swinging Gondolas
  const wheelRotor = new THREE.Group();
  wheelRotor.position.set(0, 9.3, 0);
  ferrisGroup.add(wheelRotor);

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.1,
    metalness: 0.6,
    roughness: 0.3,
  });
  [-1.05, 1.05].forEach((rz) => {
    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.14, 8, 36), rimMat);
    outerRim.position.z = rz;
    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.09, 6, 28), steelMat);
    innerRim.position.z = rz;
    wheelRotor.add(outerRim, innerRim);
  });

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 4.4, 14), slateMat);
  hub.rotation.x = Math.PI / 2;
  wheelRotor.add(hub);

  const gondolas: THREE.Group[] = [];
  const cabinColors = [0xf43f5e, 0xf59e0b, 0x10b981, 0x38bdf8, 0xa855f7];
  const spokeGeo = new THREE.CylinderGeometry(0.06, 0.06, 12.8, 6);
  const cabinMats = cabinColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.2 })
  );

  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2;
    if (i < 5) {
      [-1.05, 1.05].forEach((rz) => {
        const spoke = new THREE.Mesh(spokeGeo, steelMat);
        spoke.rotation.z = angle;
        spoke.position.z = rz;
        wheelRotor.add(spoke);
      });
    }

    const gx = Math.cos(angle) * 6.4;
    const gy = Math.sin(angle) * 6.4;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6), steelMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(gx, gy, 0);
    wheelRotor.add(bar);

    const gondola = new THREE.Group();
    gondola.position.set(gx, gy, 0);

    const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 6), steelMat);
    hanger.position.y = -0.38;
    const pod = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.05, 1.45), cabinMats[i % cabinMats.length]);
    pod.position.y = -1.15;
    pod.castShadow = true;
    gondola.add(hanger, pod);

    wheelRotor.add(gondola);
    gondolas.push(gondola);
  }
  root.add(ferrisGroup);

  // =========================================================================
  // 2. CIVIC PARK WATER FOUNTAIN & SKATEPARK PLAZA (SW Downtown East Half)
  // =========================================================================
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(-9.2, 0.22, 12.2);
  colliders.addCircle(-9.2, 12.2, 3.2);

  const basinRim = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.35, 0.55, 24), warmStoneMat);
  basinRim.position.y = 0.28;
  basinRim.receiveShadow = true;
  fountainGroup.add(basinRim);

  const waterPoolMat = new THREE.MeshPhysicalMaterial({
    color: 0x06b6d4,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.06,
    clearcoat: 1.0,
  });
  const poolDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.75, 0.58, 24), waterPoolMat);
  poolDisc.position.y = 0.29;
  fountainGroup.add(poolDisc);

  const midBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 0.75, 0.45, 18), warmStoneMat);
  midBowl.position.y = 1.25;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 2.1, 12), warmStoneMat);
  stem.position.y = 1.1;
  fountainGroup.add(stem, midBowl);

  const sprayMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.78,
  });
  const sprayPlume = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.5, 10, 1, true), sprayMat);
  sprayPlume.rotation.x = Math.PI;
  sprayPlume.position.y = 2.4;
  fountainGroup.add(sprayPlume);

  // 4 Stone Park Benches framing the fountain
  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ba) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.42, 0.65), woodMat);
    bench.position.set(Math.cos(ba) * 4.2, 0.24, Math.sin(ba) * 4.2);
    bench.rotation.y = -ba + Math.PI / 2;
    bench.castShadow = true;
    fountainGroup.add(bench);
  });
  root.add(fountainGroup);

  // Urban Skatepark & Shaded Fitness Gazebo at (-9.2, 0.22, 22.8)
  const skatePark = new THREE.Group();
  skatePark.position.set(-9.2, 0.22, 22.8);
  colliders.addBox(-9.2, 22.8, 6.4, 7.6, 0);

  const skateSlab = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.14, 7.4), concreteMat);
  skateSlab.position.y = 0.07;
  skateSlab.receiveShadow = true;
  skatePark.add(skateSlab);

  // Twin Wedge Launch Ramps + Yellow Grind Rail + Central Funbox
  [-2.1, 2.1].forEach((rz) => {
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.9, 1.5), concreteMat);
    ramp.position.set(0, 0.36, rz);
    ramp.rotation.x = rz < 0 ? 0.36 : -0.36;
    ramp.castShadow = true;
    skatePark.add(ramp);
  });
  const funBox = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 2.0), slateMat);
  funBox.position.set(-0.9, 0.38, 0);
  const railMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.6 });
  const grindRail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.6, 8), railMat);
  grindRail.rotation.x = Math.PI / 2;
  grindRail.position.set(1.5, 0.58, 0);
  skatePark.add(funBox, grindRail);
  root.add(skatePark);

  // =========================================================================
  // 3. MARKET NORTH COURTYARD FOOD TRUCK & DINING GAZEBO at (19.0, 0, 8.6)
  // =========================================================================
  const foodPlaza = new THREE.Group();
  foodPlaza.position.set(19.0, 0.22, 8.6);
  colliders.addBox(19.0, 8.6, 11.4, 4.2, 0);

  // Stylized Street Food Truck ("CHAI & TACOS")
  const truckBody = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 2.35, 2.2),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42 })
  );
  truckBody.position.set(-2.4, 1.45, 0);
  truckBody.castShadow = true;
  const truckCab = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 1.75, 2.15),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
  );
  truckCab.position.set(0.85, 1.15, 0);
  const serviceWindow = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.95, 0.14), glassMat);
  serviceWindow.position.set(-2.4, 1.65, 1.12);
  const truckAwning = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.12, 1.35),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, map: textures.awningStripeTex, roughness: 0.65 })
  );
  truckAwning.position.set(-2.4, 2.35, 1.6);
  truckAwning.rotation.x = 0.25;
  foodPlaza.add(truckBody, truckCab, serviceWindow, truckAwning);

  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12);
  wheelGeo.rotateX(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
  [
    [-4.1, 1.05],
    [-4.1, -1.05],
    [0.5, 1.05],
    [0.5, -1.05],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.36, wz);
    foodPlaza.add(w);
  });

  // Pergola Dining Gazebo next to Food Truck
  const gazeboRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 3.6), woodMat);
  gazeboRoof.position.set(3.6, 2.85, 0);
  gazeboRoof.castShadow = true;
  foodPlaza.add(gazeboRoof);
  [1.7, 5.5].forEach((gx) => {
    [-1.5, 1.5].forEach((gz) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 8), slateMat);
      p.position.set(gx, 1.4, gz);
      foodPlaza.add(p);
    });
  });
  const picnicTable = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 1.25), woodMat);
  picnicTable.position.set(3.6, 0.36, 0);
  foodPlaza.add(picnicTable);
  root.add(foodPlaza);

  // =========================================================================
  // 4. HARBOR METRO TRANSIT HUB (29.5, 0, 52.0) & NEON SCULPTURE PLAZA (-29.5, 0, 52.0)
  // =========================================================================
  const transitHub = new THREE.Group();
  transitHub.position.set(29.5, 0, 52.0);
  transitHub.rotation.y = Math.PI; // Face North toward Harbor Blvd
  colliders.addBox(29.5, 52.0, 9.6, 5.4, 0);

  const tPad = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.22, 5.2), concreteMat);
  tPad.position.y = 0.11;
  tPad.receiveShadow = true;
  transitHub.add(tPad);

  const shelterBack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.8, 0.22), glassMat);
  shelterBack.position.set(-0.8, 1.62, -1.5);
  const shelterRoof = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.22, 2.6),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
  );
  shelterRoof.position.set(-0.8, 3.1, -0.5);
  shelterRoof.castShadow = true;
  transitHub.add(shelterBack, shelterRoof);

  const tSignTex = textures.createSignTexture('OCEAN LINE · 2 MIN', 'METRO TRANSIT', '#38BDF8');
  const tBoard = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.25), new THREE.MeshBasicMaterial({ map: tSignTex }));
  tBoard.position.set(-0.8, 2.2, -1.36);
  transitHub.add(tBoard);

  // Parked Electric Coastal Shuttle Bus at Curb
  const busBody = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 2.45, 2.15),
    new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.32, metalness: 0.25 })
  );
  busBody.position.set(0.8, 1.55, 1.25);
  busBody.castShadow = true;
  const busWindshield = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.0, 2.2), glassMat);
  busWindshield.position.set(0.8, 1.95, 1.25);
  transitHub.add(busBody, busWindshield);
  root.add(transitHub);

  // Modern Neon Sculpture Garden at (-27.2, 0, 52.0)
  const artPlaza = new THREE.Group();
  artPlaza.position.set(-27.2, 0, 52.0);
  colliders.addBox(-27.2, 52.0, 7.6, 6.0, 0);

  const aDeck = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.22, 5.8), warmStoneMat);
  aDeck.position.y = 0.11;
  aDeck.receiveShadow = true;
  artPlaza.add(aDeck);

  const plinthArt = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.35, 0.5, 16), slateMat);
  plinthArt.position.y = 0.45;
  artPlaza.add(plinthArt);

  const sculptureMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 0.7,
    metalness: 0.8,
    roughness: 0.18,
  });
  const kineticKnot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.15, 0.26, 64, 10), sculptureMat);
  kineticKnot.position.y = 2.65;
  kineticKnot.castShadow = true;
  artPlaza.add(kineticKnot);
  root.add(artPlaza);

  // =========================================================================
  // 5. VICE HELIPORT & COAST GUARD TOWER at (50.5, 0, -51.5) (NE Empty Corner)
  // =========================================================================
  const heliport = new THREE.Group();
  heliport.position.set(50.5, 0, -51.5);
  colliders.addBox(50.5, -51.5, 9.4, 9.4, 0);

  const padBase = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.24, 9.2), slateMat);
  padBase.position.y = 0.12;
  padBase.receiveShadow = true;
  heliport.add(padBase);

  const hRing = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 3.65, 28),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
  );
  hRing.rotation.x = -Math.PI / 2;
  hRing.position.y = 0.255;
  heliport.add(hRing);

  const hBarMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const hLeft = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 2.6), hBarMat);
  hLeft.rotation.x = -Math.PI / 2;
  hLeft.position.set(-0.9, 0.26, 0);
  const hRight = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 2.6), hBarMat);
  hRight.rotation.x = -Math.PI / 2;
  hRight.position.set(0.9, 0.26, 0);
  const hMid = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.45), hBarMat);
  hMid.rotation.x = -Math.PI / 2;
  hMid.position.set(0, 0.26, 0);
  heliport.add(hLeft, hRight, hMid);

  // Parked Coastal Rescue Helicopter on the Helipad
  const heliBody = new THREE.Group();
  heliBody.position.set(0, 0.95, 0);
  heliBody.rotation.y = -0.6;
  const fuse = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
  );
  fuse.scale.set(0.95, 0.88, 1.55);
  fuse.castShadow = true;
  const canopyGlass = new THREE.Mesh(new THREE.SphereGeometry(0.96, 12, 10), glassMat);
  canopyGlass.position.set(0, 0.15, 0.65);
  const tailBoom = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.26, 3.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
  );
  tailBoom.rotation.x = Math.PI / 2;
  tailBoom.position.set(0, 0.15, -2.35);
  const skidMat = steelMat;
  [-0.85, 0.85].forEach((sx) => {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.0, 6), skidMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, -0.68, 0.1);
    heliBody.add(skid);
  });

  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 1.15, 0);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.04, 0.22), slateMat);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 5.6), slateMat);
  mainRotor.add(blade1, blade2);
  heliBody.add(fuse, canopyGlass, tailBoom, mainRotor);
  heliport.add(heliBody);
  root.add(heliport);

  // =========================================================================
  // 6. FOOTBALL FAN PAVILION (-84, 0, 50) + NORTH BEACH TIKI BAR + PIER GAZEBO + SOUTH BEACH CABANAS
  // =========================================================================
  const fanZone = new THREE.Group();
  fanZone.position.set(-84.0, 0, 50.0);
  colliders.addBox(-84.0, 50.0, 14.0, 6.0, 0);

  const fzBase = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.22, 5.8), concreteMat);
  fzBase.position.y = 0.11;
  fzBase.receiveShadow = true;
  fanZone.add(fzBase);

  const merchKiosk = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 2.8, 3.4),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 })
  );
  merchKiosk.position.set(-2.6, 1.62, 0);
  merchKiosk.castShadow = true;
  const fzSignTex = textures.createSignTexture('STADIUM PLAZA', 'FAN ZONE & MERCH', '#EF4444');
  const fzSign = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.5), new THREE.MeshBasicMaterial({ map: fzSignTex }));
  fzSign.position.set(-2.6, 3.25, 1.75);
  const fzSignBack = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.5), new THREE.MeshBasicMaterial({ map: fzSignTex }));
  fzSignBack.position.set(-2.6, 3.25, -1.75);
  fzSignBack.rotation.y = Math.PI;
  fanZone.add(merchKiosk, fzSign, fzSignBack);

  [3.0, 5.2].forEach((tx) => {
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 12), woodMat);
    tbl.position.set(tx, 0.92, 0);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.4, 6), steelMat);
    pole.position.set(tx, 1.3, 0);
    const umb = new THREE.Mesh(
      new THREE.ConeGeometry(1.5, 0.5, 8),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6 })
    );
    umb.position.set(tx, 2.55, 0);
    fanZone.add(tbl, pole, umb);
  });
  root.add(fanZone);

  // North Beach Tiki Smoothie Bar & Surfboard Rack at (77.5, 0, -28.0)
  const tikiBar = new THREE.Group();
  tikiBar.position.set(77.5, 0, -28.0);
  tikiBar.rotation.y = -Math.PI / 2;
  colliders.addBox(77.5, -28.0, 4.6, 5.6, 0);

  const tDeck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 4.2), woodMat);
  tDeck.position.y = 0.12;
  const tCounter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 1.3), woodMat);
  tCounter.position.set(0, 0.78, 0.5);
  const thatchRoof = new THREE.Mesh(
    new THREE.ConeGeometry(3.4, 1.45, 6),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.92 })
  );
  thatchRoof.position.set(0, 3.5, 0);
  thatchRoof.castShadow = true;
  tikiBar.add(tDeck, tCounter, thatchRoof);
  [-1.9, 1.9].forEach((tx) => {
    [-1.2, 1.2].forEach((tz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.7, 7), woodMat);
      post.position.set(tx, 1.5, tz);
      tikiBar.add(post);
    });
  });
  // Colorful Upright Surfboards Leaning beside Tiki Bar
  [0xf43f5e, 0x38bdf8, 0xfacc15].forEach((sc, idx) => {
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 2.05, 0.08),
      new THREE.MeshStandardMaterial({ color: sc, roughness: 0.35 })
    );
    board.position.set(-2.35 + idx * 0.48, 1.15, -1.6);
    board.rotation.x = -0.22;
    tikiBar.add(board);
  });
  root.add(tikiBar);

  // Ocean Pier End Gazebo at (99.5, 0.56, 20.0)
  const pierGazebo = new THREE.Group();
  pierGazebo.position.set(99.5, 0.56, 20.0);
  const gRoof = new THREE.Mesh(
    new THREE.ConeGeometry(2.7, 1.3, 8),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.55 })
  );
  gRoof.position.y = 3.2;
  gRoof.castShadow = true;
  pierGazebo.add(gRoof);
  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ga) => {
    const gp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.6, 6), woodMat);
    gp.position.set(Math.cos(ga) * 1.7, 1.3, Math.sin(ga) * 1.7);
    pierGazebo.add(gp);
  });
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 2.0 })
  );
  lantern.position.y = 2.45;
  pierGazebo.add(lantern);
  root.add(pierGazebo);

  // South Beach Cabana Loungers along (x = -33, -11, 11, 34, z = 128.0)
  [-33, -11, 11, 34].forEach((cx, idx) => {
    const cabana = new THREE.Group();
    cabana.position.set(cx, 0, 128.0);
    colliders.addBox(cx, 128.0, 3.2, 2.8, 0);

    const cDeck = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 2.6), woodMat);
    cDeck.position.y = 0.08;
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(3.1, 0.12, 2.7),
      new THREE.MeshStandardMaterial({
        color: idx % 2 === 0 ? 0xf8fafc : 0xfb7185,
        roughness: 0.6,
      })
    );
    canopy.position.y = 2.35;
    canopy.castShadow = true;
    cabana.add(cDeck, canopy);
    [-1.3, 1.3].forEach((px) => {
      [-1.1, 1.1].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.25, 6), woodMat);
        post.position.set(px, 1.2, pz);
        cabana.add(post);
      });
    });
    root.add(cabana);
  });

  const update = (elapsed: number) => {
    // Rotate Ferris Wheel gently and keep every passenger gondola upright
    const wheelAngle = elapsed * 0.24;
    wheelRotor.rotation.z = wheelAngle;
    for (let i = 0; i < gondolas.length; i += 1) {
      gondolas[i].rotation.z = -wheelAngle + Math.sin(elapsed * 1.4 + i) * 0.03;
    }

    // Idle spin on Rescue Helicopter rotor & Fountain spray shimmer
    mainRotor.rotation.y = elapsed * 2.4;
    const sprayScale = 0.92 + Math.sin(elapsed * 6.5) * 0.14;
    sprayPlume.scale.set(1, sprayScale, 1);

    // Gentle rotation of modern art sculpture
    kineticKnot.rotation.y = elapsed * 0.55;
  };

  return { group: root, update };
}
