import * as THREE from 'three';
import { CityTexturePack } from './cityTextures';
import { CityColliderRegistry } from './cityColliders';

/**
 * Helper to create a crisp multi-part street vendor / food / retail stall with striped awning,
 * counter, crate/display props, and warm lantern bulb.
 */
function createMerchantStall(
  textures: CityTexturePack,
  woodMat: THREE.Material,
  poleMat: THREE.Material,
  glowMat: THREE.Material,
  awningHex: number,
  x: number,
  y: number,
  z: number,
  rotY: number,
  width = 3.2
): THREE.Group {
  const stall = new THREE.Group();
  stall.position.set(x, y, z);
  stall.rotation.y = rotY;

  const counter = new THREE.Mesh(new THREE.BoxGeometry(width, 0.92, 1.35), woodMat);
  counter.position.set(0, 0.46, 0);
  counter.castShadow = true;
  counter.receiveShadow = true;
  stall.add(counter);

  const halfW = width * 0.46;
  [
    [-halfW, -0.58],
    [halfW, -0.58],
    [-halfW, 0.58],
    [halfW, 0.58],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.45, 6), poleMat);
    post.position.set(px, 1.22, pz);
    stall.add(post);
  });

  const awningMat = new THREE.MeshStandardMaterial({
    color: awningHex,
    map: textures.awningStripeTex,
    roughness: 0.62,
  });
  const awning = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 0.12, 2.1), awningMat);
  awning.position.set(0, 2.48, 0.08);
  awning.rotation.x = 0.16;
  awning.castShadow = true;
  stall.add(awning);

  const crateMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.78 });
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.5), crateMat);
  c1.position.set(-width * 0.22, 1.1, 0.12);
  const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.48), crateMat);
  c2.position.set(width * 0.22, 1.08, -0.08);
  stall.add(c1, c2);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), glowMat);
  bulb.position.set(0, 2.24, 0.68);
  stall.add(bulb);

  return stall;
}

/**
 * Fills remaining open urban blocks, stadium lots, foothills, and boardwalk stretches with
 * PVR Cinemas Multiplex, Smart Bazaar Hypermarket, Shopping Arcade, and vibrant Street Stalls.
 */
export function buildCityCommerceAndStalls(
  textures: CityTexturePack,
  colliders: CityColliderRegistry
): THREE.Group {
  const root = new THREE.Group();

  const slateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.24 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.84 });
  const warmStoneMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.64 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.82 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.3, metalness: 0.82 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    metalness: 0.45,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  });
  const glowBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.7,
  });

  const addIlluminatedSign = (
    parent: THREE.Group,
    kicker: string,
    title: string,
    accentCss: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rotY = 0
  ) => {
    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    holder.rotation.y = rotY;
    const backing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, h + 0.2, 0.2), slateMat);
    backing.castShadow = true;
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: textures.createSignTexture(kicker, title, accentCss) })
    );
    face.position.z = 0.12;
    holder.add(backing, face);
    parent.add(holder);
  };

  // =========================================================================
  // 1. PVR CINEMAS IMAX MULTIPLEX at (-77.5, 0, 103.2) — South Stadium Block
  //    Fills the large empty block between Football Stadium, Skills Lab & Stadium South Rd
  // =========================================================================
  const pvr = new THREE.Group();
  pvr.position.set(-77.5, 0, 103.2);
  colliders.addBox(-77.5, 103.2, 18.4, 11.2, 0);

  const pvrApron = new THREE.Mesh(new THREE.BoxGeometry(18.2, 0.24, 11.0), concreteMat);
  pvrApron.position.y = 0.12;
  pvrApron.receiveShadow = true;
  pvr.add(pvrApron);

  // Main Cinema Multiplex Auditorium Hall (Dark Acoustic Cladding)
  const pvrRedMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0xbe123c,
    emissiveIntensity: 0.65,
    roughness: 0.35,
  });
  const pvrGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xeab308,
    emissiveIntensity: 0.55,
    metalness: 0.5,
    roughness: 0.3,
  });

  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(16.8, 7.6, 7.4), slateMat);
  mainHall.position.set(0, 4.04, -1.2);
  mainHall.castShadow = true;
  mainHall.receiveShadow = true;
  pvr.add(mainHall);

  // Twin IMAX Roof Projection Volumes + Neon Crimson Marquee Band
  [-4.4, 4.4].forEach((hx) => {
    const imaxBox = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.1, 5.4), slateMat);
    imaxBox.position.set(hx, 8.85, -1.4);
    imaxBox.castShadow = true;
    const neonTrim = new THREE.Mesh(new THREE.BoxGeometry(6.75, 0.16, 5.55), pvrGoldMat);
    neonTrim.position.set(hx, 7.9, -1.4);
    pvr.add(imaxBox, neonTrim);
  });

  const marqueeRibbon = new THREE.Mesh(new THREE.BoxGeometry(17.1, 0.34, 7.65), pvrRedMat);
  marqueeRibbon.position.set(0, 7.55, -1.2);
  pvr.add(marqueeRibbon);

  // Illuminated Glass Atrium Lobby + Cantilevered Red-Carpet Entrance Canopy
  const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(11.4, 3.6, 2.2), glassMat);
  lobbyGlass.position.set(0, 2.04, 3.3);
  const entranceCanopy = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.38, 3.4), slateMat);
  entranceCanopy.position.set(0, 4.05, 3.65);
  entranceCanopy.castShadow = true;
  const canopyGlow = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.14, 3.55), pvrGoldMat);
  canopyGlow.position.set(0, 4.28, 3.65);
  const redCarpet = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.04, 2.8),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.78 })
  );
  redCarpet.position.set(0, 0.26, 4.0);
  pvr.add(lobbyGlass, entranceCanopy, canopyGlow, redCarpet);

  [-5.6, -2.8, 2.8, 5.6].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.7, 8), steelMat);
    col.position.set(px, 2.08, 4.95);
    pvr.add(col);
  });

  addIlluminatedSign(pvr, 'IMAX · 4DX · DOLBY', 'PVR CINEMAS', '#FACC15', 0, 5.95, 2.65, 8.8, 2.45);
  // Outdoor Popcorn & Ticket Kiosk beside Lobby
  pvr.add(createMerchantStall(textures, woodMat, slateMat, glowBulbMat, 0xe11d48, -6.9, 0.24, 3.8, 0, 2.8));
  root.add(pvr);

  // =========================================================================
  // 2. SMART BAZAAR SUPERMARKET at (-14.6, 0, -52.4) — Mountain Blvd North
  //    Fills the empty plot between VCPD Newsstand (-25.4) & Ghat Spine (-4.8)
  // =========================================================================
  const bazaar = new THREE.Group();
  bazaar.position.set(-14.6, 0, -52.4);
  colliders.addBox(-14.6, -52.4, 12.4, 9.6, 0);

  const bzApron = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.24, 9.4), warmStoneMat);
  bzApron.position.y = 0.12;
  bzApron.receiveShadow = true;
  bazaar.add(bzApron);

  const bzBlueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.42 });
  const bzOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.48,
    roughness: 0.36,
  });

  const storeHall = new THREE.Mesh(new THREE.BoxGeometry(12.2, 4.9, 6.2), warmStoneMat);
  storeHall.position.set(0, 2.69, -1.1);
  storeHall.castShadow = true;
  storeHall.receiveShadow = true;
  bazaar.add(storeHall);

  const bzFascia = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.95, 6.5), bzBlueMat);
  bzFascia.position.set(0, 5.15, -1.1);
  const bzRibbon = new THREE.Mesh(new THREE.BoxGeometry(12.75, 0.24, 6.65), bzOrangeMat);
  bzRibbon.position.set(0, 4.58, -1.1);
  const bzGlass = new THREE.Mesh(new THREE.BoxGeometry(8.6, 2.6, 0.22), glassMat);
  bzGlass.position.set(0, 1.65, 2.02);
  const bzCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(9.8, 0.16, 2.0),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, map: textures.awningStripeTex, roughness: 0.6 })
  );
  bzCanopy.position.set(0, 3.25, 2.85);
  bzCanopy.rotation.x = 0.18;
  bazaar.add(bzFascia, bzRibbon, bzGlass, bzCanopy);

  // Shopping Cart Corral & Fresh Produce Crate Rack in front
  const cartFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.3), steelMat);
  cartFrame.position.set(-4.6, 0.68, 3.2);
  bazaar.add(cartFrame);
  bazaar.add(createMerchantStall(textures, woodMat, slateMat, glowBulbMat, 0xf97316, 4.2, 0.24, 3.25, 0, 3.0));

  addIlluminatedSign(bazaar, 'SUPERMARKET · FRESH', 'SMART BAZAAR', '#38BDF8', 0, 5.15, 2.22, 7.2, 1.85);
  root.add(bazaar);

  // =========================================================================
  // 3. OCEAN DRIVE NORTH SHOPPING ARCADE & COASTAL STALLS at (49.8, 0, -73.0)
  //    Fills the long coastal strip North of Heliport along Ocean Drive North
  // =========================================================================
  const northArcade = new THREE.Group();
  northArcade.position.set(49.8, 0, -73.0);
  northArcade.rotation.y = -Math.PI / 2; // Face West toward Ocean Drive North (x = 40)
  colliders.addBox(49.8, -73.0, 22.0, 8.0, -Math.PI / 2);

  const naDeck = new THREE.Mesh(new THREE.BoxGeometry(21.6, 0.24, 7.6), concreteMat);
  naDeck.position.y = 0.12;
  naDeck.receiveShadow = true;
  northArcade.add(naDeck);

  // Smart Mini-Mart Anchor Pavilion in Center + 4 Flanking Coastal Stalls
  const miniMart = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 4.2), warmStoneMat);
  miniMart.position.set(0, 2.04, -1.1);
  miniMart.castShadow = true;
  const martTrim = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.45, 4.4), bzBlueMat);
  martTrim.position.set(0, 3.85, -1.1);
  const martGlass = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.0, 0.2), glassMat);
  martGlass.position.set(0, 1.35, 1.02);
  northArcade.add(miniMart, martTrim, martGlass);
  addIlluminatedSign(northArcade, 'COASTAL MART · 24/7', 'NORTH BAZAAR', '#10B981', 0, 3.45, 1.15, 5.2, 1.4);

  [
    { x: -7.8, z: 0.6, c: 0xf43f5e },
    { x: -4.8, z: 0.6, c: 0xf59e0b },
    { x: 4.8, z: 0.6, c: 0x06b6d4 },
    { x: 7.8, z: 0.6, c: 0x10b981 },
  ].forEach((st) => {
    northArcade.add(createMerchantStall(textures, woodMat, slateMat, glowBulbMat, st.c, st.x, 0.24, st.z, 0, 2.7));
  });
  root.add(northArcade);

  // =========================================================================
  // 4. BUSTLING STREET STALLS ACROSS REMAINING COURTYARDS & STADIUM PLAZAS
  // =========================================================================
  const stallClusters: {
    cx: number;
    y: number;
    cz: number;
    bw: number;
    bd: number;
    rotY: number;
    title: string;
    accent: string;
    colors: number[];
  }[] = [
    // West Midtown Skyscraper Courtyard (-84, 0.16, -20)
    {
      cx: -84.0,
      y: 0.16,
      cz: -20.0,
      bw: 10.6,
      bd: 7.2,
      rotY: 0,
      title: 'MIDTOWN STALLS',
      accent: '#F59E0B',
      colors: [0xf43f5e, 0xf59e0b, 0x06b6d4],
    },
    // West Residential Block Courtyard (-84, 0.16, +20)
    {
      cx: -84.0,
      y: 0.16,
      cz: 20.0,
      bw: 10.6,
      bd: 7.2,
      rotY: Math.PI,
      title: 'NIGHT MARKET',
      accent: '#EC4899',
      colors: [0x8b5cf6, 0xec4899, 0x10b981],
    },
    // North Foothill Courtyard between Towers (-32, 0.16, -77)
    {
      cx: -32.0,
      y: 0.16,
      cz: -77.0,
      bw: 9.6,
      bd: 6.4,
      rotY: 0,
      title: 'CHAI & SNACK PLAZA',
      accent: '#38BDF8',
      colors: [0x38bdf8, 0xf97316],
    },
    // Football Stadium East & West Flanking Stalls (-71.2, 50) & (-96.8, 50)
    {
      cx: -71.2,
      y: 0.0,
      cz: 50.0,
      bw: 7.6,
      bd: 5.2,
      rotY: Math.PI,
      title: 'STADIUM GRILL',
      accent: '#F97316',
      colors: [0xef4444, 0xfacc15],
    },
    {
      cx: -96.8,
      y: 0.0,
      cz: 50.0,
      bw: 7.6,
      bd: 5.2,
      rotY: Math.PI,
      title: 'FAN GEAR STALLS',
      accent: '#10B981',
      colors: [0x10b981, 0x3b82f6],
    },
    // South Beach Snack & Coconut Stalls south of Baseball Stadium (49.0, 0, 108.0)
    {
      cx: 49.0,
      y: 0.0,
      cz: 108.0,
      bw: 7.4,
      bd: 5.0,
      rotY: -Math.PI / 2,
      title: 'COCONUT SHACK',
      accent: '#22C55E',
      colors: [0x22c55e, 0xf59e0b],
    },
  ];

  stallClusters.forEach((cl) => {
    const g = new THREE.Group();
    g.position.set(cl.cx, cl.y, cl.cz);
    g.rotation.y = cl.rotY;
    colliders.addBox(cl.cx, cl.cz, cl.bw, cl.bd, cl.rotY);

    const pad = new THREE.Mesh(new THREE.BoxGeometry(cl.bw, 0.14, cl.bd), concreteMat);
    pad.position.y = 0.07;
    pad.receiveShadow = true;
    g.add(pad);

    const count = cl.colors.length;
    const spacing = Math.min(3.3, (cl.bw - 0.6) / count);
    const startX = -((count - 1) * spacing) / 2;
    cl.colors.forEach((col, i) => {
      g.add(createMerchantStall(textures, woodMat, slateMat, glowBulbMat, col, startX + i * spacing, 0.14, -0.5, 0, Math.min(2.9, spacing - 0.25)));
    });

    // Overhead Market Banner Arch
    [-cl.bw * 0.38, cl.bw * 0.38].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.4, 7), slateMat);
      p.position.set(px, 1.84, 1.45);
      g.add(p);
    });
    addIlluminatedSign(g, 'STREET BAZAAR', cl.title, cl.accent, 0, 3.6, 1.45, Math.min(5.2, cl.bw * 0.78), 1.15);
    root.add(g);
  });

  // Compact Standalone Pocket Stalls (Education Campus Book Stall + Harbor Gelato & Flower Stalls)
  [
    { x: 23.8, y: 0.16, z: -52.1, rotY: 0, c: 0xf59e0b },
    { x: -8.8, y: 0.16, z: 54.8, rotY: Math.PI, c: 0xf43f5e },
    { x: 8.8, y: 0.16, z: 54.8, rotY: Math.PI, c: 0x0ea5e9 },
  ].forEach((sp) => {
    const pocket = createMerchantStall(textures, woodMat, slateMat, glowBulbMat, sp.c, sp.x, sp.y, sp.z, sp.rotY, 3.1);
    root.add(pocket);
    colliders.addBox(sp.x, sp.z, 3.3, 1.8, sp.rotY);
  });

  // =========================================================================
  // 5. BESIDE SUNSET FUEL STATION (East Ocean Drive North: z = -30.5 .. -6.9)
  //    Fills the empty sidewalk strip immediately South of the Fuel Station
  // =========================================================================
  // 5A. Turbo Car Wash & Auto Care Center at (50.4, 0.16, -24.6) facing West
  const carWash = new THREE.Group();
  carWash.position.set(50.4, 0.16, -24.6);
  carWash.rotation.y = -Math.PI / 2;
  colliders.addBox(50.4, -24.6, 7.6, 5.8, -Math.PI / 2);

  const cwDeck = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.2, 5.6), concreteMat);
  cwDeck.position.y = 0.1;
  cwDeck.receiveShadow = true;
  carWash.add(cwDeck);

  const cwTealMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0891b2,
    emissiveIntensity: 0.55,
    roughness: 0.32,
  });
  const cwBody = new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.8, 3.4), slateMat);
  cwBody.position.set(0, 2.1, -0.9);
  cwBody.castShadow = true;
  cwBody.receiveShadow = true;
  carWash.add(cwBody);

  const cwRoofTrim = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.24, 5.0), cwTealMat);
  cwRoofTrim.position.set(0, 4.05, -0.1);
  carWash.add(cwRoofTrim);

  // Twin Wash & Service Bay Roller Doors + Spinning Brush Rollers
  [-1.7, 1.7].forEach((bx) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.5, 0.18), glassMat);
    door.position.set(bx, 1.45, 0.85);
    const arch = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 1.8), slateMat);
    arch.position.set(bx, 3.0, 1.55);
    const brush = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 2.1, 10),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.55 })
    );
    brush.position.set(bx, 1.25, 1.9);
    carWash.add(door, arch, brush);
  });
  addIlluminatedSign(carWash, 'DETAILING · EV', 'TURBO CAR WASH', '#22D3EE', 0, 3.65, 2.35, 5.2, 1.35);
  root.add(carWash);

  // 5B. Express Pit-Stop Mart & Beverage Stalls at (50.4, 0.16, -15.6) facing West
  const pitMart = new THREE.Group();
  pitMart.position.set(50.4, 0.16, -15.6);
  pitMart.rotation.y = -Math.PI / 2;
  colliders.addBox(50.4, -15.6, 7.4, 5.6, -Math.PI / 2);

  const pmDeck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.2, 5.4), warmStoneMat);
  pmDeck.position.y = 0.1;
  pmDeck.receiveShadow = true;
  pitMart.add(pmDeck);

  const pmShop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.5, 3.2), warmStoneMat);
  pmShop.position.set(-1.1, 1.95, -0.8);
  pmShop.castShadow = true;
  const pmFascia = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.55, 3.4), bzOrangeMat);
  pmFascia.position.set(-1.1, 3.7, -0.8);
  const pmWin = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.9, 0.18), glassMat);
  pmWin.position.set(-1.1, 1.4, 0.82);
  pitMart.add(pmShop, pmFascia, pmWin);
  pitMart.add(createMerchantStall(textures, woodMat, slateMat, glowBulbMat, 0xf59e0b, 2.1, 0.2, 0.6, 0, 2.4));
  addIlluminatedSign(pitMart, 'SNACKS · 24/7', 'PIT STOP MART', '#FB923C', -1.1, 3.55, 0.95, 3.8, 1.25);
  root.add(pitMart);

  // 5C. Coastal Tire & Refreshments Kiosk at (50.6, 0.16, -9.2) facing West
  const tireKiosk = new THREE.Group();
  tireKiosk.position.set(50.6, 0.16, -9.2);
  tireKiosk.rotation.y = -Math.PI / 2;
  colliders.addBox(50.6, -9.2, 4.6, 4.4, -Math.PI / 2);

  const tkDeck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 4.2), concreteMat);
  tkDeck.position.y = 0.09;
  tkDeck.receiveShadow = true;
  tireKiosk.add(tkDeck);
  tireKiosk.add(createMerchantStall(textures, woodMat, slateMat, glowBulbMat, 0x10b981, 0, 0.18, 0.3, 0, 3.3));
  addIlluminatedSign(tireKiosk, 'AIR · COOLERS', 'COAST KIOSK', '#10B981', 0, 3.25, 1.25, 3.4, 1.0);
  root.add(tireKiosk);

  // =========================================================================
  // 6. BOTH SIDES OF PROJECTS DISTRICT (West Midtown Strip: North & South Flanks)
  // =========================================================================
  // 6A. North Side of Projects: Byte Book Cafe & Studio at (-50.6, 0.16, -26.2) facing East
  const byteCafe = new THREE.Group();
  byteCafe.position.set(-50.6, 0.16, -26.2);
  byteCafe.rotation.y = Math.PI / 2;
  colliders.addBox(-50.6, -26.2, 6.8, 6.2, Math.PI / 2);

  const bcDeck = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.2, 6.0), warmStoneMat);
  bcDeck.position.y = 0.1;
  bcDeck.receiveShadow = true;
  byteCafe.add(bcDeck);

  const bcBody = new THREE.Mesh(new THREE.BoxGeometry(5.8, 4.2, 3.4), slateMat);
  bcBody.position.set(0, 2.3, -1.0);
  bcBody.castShadow = true;
  const bcTrim = new THREE.Mesh(
    new THREE.BoxGeometry(6.0, 0.28, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x6366f1, emissive: 0x4f46e5, emissiveIntensity: 0.65 })
  );
  bcTrim.position.set(0, 4.45, -1.0);
  const bcGlass = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.2, 0.2), glassMat);
  bcGlass.position.set(0, 1.45, 0.72);
  const bcAwning = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.14, 1.8),
    new THREE.MeshStandardMaterial({ color: 0x6366f1, map: textures.awningStripeTex, roughness: 0.6 })
  );
  bcAwning.position.set(0, 2.85, 1.5);
  bcAwning.rotation.x = 0.2;
  byteCafe.add(bcBody, bcTrim, bcGlass, bcAwning);
  addIlluminatedSign(byteCafe, 'DEV BOOKS · ESPRESSO', 'BYTE CAFE', '#818CF8', 0, 3.9, 0.9, 4.6, 1.35);
  root.add(byteCafe);

  // 6B. North Side Corner Plaza: Startup Street Stalls at (-50.4, 0.16, -33.2) facing East
  const northProjStalls = new THREE.Group();
  northProjStalls.position.set(-50.4, 0.16, -33.2);
  northProjStalls.rotation.y = Math.PI / 2;
  colliders.addBox(-50.4, -33.2, 5.2, 5.4, Math.PI / 2);

  const npsDeck = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.16, 5.2), concreteMat);
  npsDeck.position.y = 0.08;
  npsDeck.receiveShadow = true;
  northProjStalls.add(npsDeck);
  northProjStalls.add(createMerchantStall(textures, woodMat, slateMat, glowBulbMat, 0x38bdf8, -1.2, 0.16, 0.2, 0, 2.2));
  northProjStalls.add(createMerchantStall(textures, woodMat, slateMat, glowBulbMat, 0xf43f5e, 1.2, 0.16, 0.2, 0, 2.2));
  addIlluminatedSign(northProjStalls, 'MIDTOWN PLAZA', 'DEV STALLS', '#38BDF8', 0, 3.4, 1.2, 4.2, 1.05);
  root.add(northProjStalls);

  // 6C. Immediate South Side of Projects: Quantum Tech Mart at (-53.0, 0.16, -7.2) facing East
  const techMart = new THREE.Group();
  techMart.position.set(-53.0, 0.16, -7.2);
  techMart.rotation.y = Math.PI / 2;
  colliders.addBox(-53.0, -7.2, 5.0, 5.2, Math.PI / 2);

  const tmDeck = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.18, 5.0), concreteMat);
  tmDeck.position.y = 0.09;
  tmDeck.receiveShadow = true;
  techMart.add(tmDeck);

  const tmBody = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.6, 2.8), slateMat);
  tmBody.position.set(0, 1.98, -0.8);
  tmBody.castShadow = true;
  const tmGlow = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.22, 2.95), cwTealMat);
  tmGlow.position.set(0, 3.8, -0.8);
  const tmWindow = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.9, 0.18), glassMat);
  tmWindow.position.set(0, 1.35, 0.62);
  techMart.add(tmBody, tmGlow, tmWindow);
  addIlluminatedSign(techMart, 'GADGETS · VR', 'QUANTUM MART', '#22D3EE', 0, 3.3, 0.78, 3.6, 1.15);
  root.add(techMart);

  // 6D. South Midtown Block across z = 0: Vertex Co-Work Hub (-52.4, 0.16, 13.5) & Creator Market (-52.4, 0.16, 23.2)
  const vertexHub = new THREE.Group();
  vertexHub.position.set(-52.4, 0.16, 13.5);
  vertexHub.rotation.y = Math.PI / 2;
  colliders.addBox(-52.4, 13.5, 7.6, 6.6, Math.PI / 2);

  const vhDeck = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.2, 6.4), warmStoneMat);
  vhDeck.position.y = 0.1;
  vhDeck.receiveShadow = true;
  vertexHub.add(vhDeck);

  const vhTower = new THREE.Mesh(new THREE.BoxGeometry(6.4, 4.8, 3.8), warmStoneMat);
  vhTower.position.set(0, 2.6, -1.0);
  vhTower.castShadow = true;
  const vhBand = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.45, 4.0), bzBlueMat);
  vhBand.position.set(0, 4.95, -1.0);
  const vhGlass = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.6, 0.2), glassMat);
  vhGlass.position.set(0, 1.7, 0.92);
  vertexHub.add(vhTower, vhBand, vhGlass);
  addIlluminatedSign(vertexHub, 'DESIGN · LABS', 'VERTEX CO-WORK', '#38BDF8', 0, 4.3, 1.1, 5.2, 1.45);
  root.add(vertexHub);

  const creatorStalls = new THREE.Group();
  creatorStalls.position.set(-52.4, 0.16, 23.2);
  creatorStalls.rotation.y = Math.PI / 2;
  colliders.addBox(-52.4, 23.2, 7.8, 5.6, Math.PI / 2);

  const csDeck = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.18, 5.4), concreteMat);
  csDeck.position.y = 0.09;
  csDeck.receiveShadow = true;
  creatorStalls.add(csDeck);
  creatorStalls.add(createMerchantStall(textures, woodMat, slateMat, glowBulbMat, 0xf59e0b, -2.2, 0.18, 0.2, 0, 2.1));
  creatorStalls.add(createMerchantStall(textures, woodMat, slateMat, glowBulbMat, 0x10b981, 0, 0.18, 0.2, 0, 2.1));
  creatorStalls.add(createMerchantStall(textures, woodMat, slateMat, glowBulbMat, 0xec4899, 2.2, 0.18, 0.2, 0, 2.1));
  addIlluminatedSign(creatorStalls, 'JUICE · ART · TECH', 'CREATOR MARKET', '#F59E0B', 0, 3.5, 1.3, 5.4, 1.15);
  root.add(creatorStalls);

  return root;
}
