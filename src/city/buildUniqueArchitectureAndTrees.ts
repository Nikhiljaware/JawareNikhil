import * as THREE from 'three';
import { CityTexturePack } from './cityTextures';
import { DISTRICTS, getDrivableRoadElevation } from './cityTypes';
import { CityColliderRegistry } from './cityColliders';

export interface LandmarkBuildResult {
  group: THREE.Group;
  hitBox: THREE.Mesh;
  accentMat: THREE.MeshStandardMaterial;
}

/**
 * Helper to attach the road-facing portfolio district signage cleanly onto any custom landmark.
 */
function attachDistrictSign(
  parent: THREE.Group,
  district: (typeof DISTRICTS)[number],
  textures: CityTexturePack,
  stoneMat: THREE.Material,
  yPos: number,
  zPos: number,
  width = 6.0,
  height = 2.1
) {
  const signTex = textures.createSignTexture(
    `0${district.order}. ${district.label}`,
    district.landmarkName,
    district.accentCss
  );
  const signBacking = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.3, height + 0.25, 0.22),
    stoneMat
  );
  signBacking.position.set(0, yPos, zPos);
  signBacking.castShadow = true;
  parent.add(signBacking);

  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signFace.position.set(0, yPos, zPos + 0.13);
  parent.add(signFace);
}

/**
 * Builds 7 radically distinct, recognizable architectural landmarks—one per portfolio district.
 */
export function buildUniqueDistrictLandmark(
  district: (typeof DISTRICTS)[number],
  textures: CityTexturePack
): LandmarkBuildResult {
  const landmarkGroup = new THREE.Group();
  const groundY = getDrivableRoadElevation(district.buildingPos[0], district.buildingPos[1]);
  landmarkGroup.position.set(district.buildingPos[0], groundY, district.buildingPos[1]);
  landmarkGroup.rotation.y = district.buildingRotY;

  const darkSlateMat = new THREE.MeshStandardMaterial({
    color: 0x1a1f2c,
    roughness: 0.72,
    metalness: 0.18,
    normalMap: textures.concreteNormal,
    normalScale: new THREE.Vector2(0.3, 0.3),
  });
  const warmStoneMat = new THREE.MeshStandardMaterial({
    color: 0xe7e0d2,
    roughness: 0.65,
    metalness: 0.05,
    normalMap: textures.concreteNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
  });
  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.28,
    metalness: 0.82,
    envMapIntensity: 1.25,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x162436,
    roughness: 0.06,
    metalness: 0.48,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.4,
  });
  const teakMat = new THREE.MeshStandardMaterial({
    color: 0x854d27,
    roughness: 0.78,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: district.accentHex,
    emissive: district.accentHex,
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.4,
  });

  // Shared grounded plinth step
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.42, 7.8), darkSlateMat);
  plinth.position.y = 0.21;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  landmarkGroup.add(plinth);

  let hitHeight = 8.8;

  if (district.id === 'home') {
    // 01. OCEAN DRIVE PENTHOUSE: Coastal Art Deco Villa with Curved Wings, Infinity Pool & Teak Pergola
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.26, 6.8), warmStoneMat);
    terrace.position.y = 0.55;
    terrace.receiveShadow = true;
    landmarkGroup.add(terrace);

    // Lower Villa Salon
    const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.8, 4.4), warmStoneMat);
    lowerHull.position.set(0, 2.08, -0.5);
    lowerHull.castShadow = true;
    lowerHull.receiveShadow = true;
    landmarkGroup.add(lowerHull);

    // Twin Curved Art Deco Drum Wings
    [-3.6, 3.6].forEach((wx) => {
      const wing = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.5, 4.4, 20), warmStoneMat);
      wing.position.set(wx, 2.88, -0.4);
      wing.castShadow = true;
      landmarkGroup.add(wing);

      const wingGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 1.5, 1.6, 20, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
        glassMat
      );
      wingGlass.position.set(wx, 2.9, -0.34);
      landmarkGroup.add(wingGlass);
    });

    // Upper Recessed Glass Penthouse + Cantilevered Ocean Balcony
    const upperGlass = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.35, 3.6), glassMat);
    upperGlass.position.set(0, 4.65, -0.6);
    upperGlass.castShadow = true;
    landmarkGroup.add(upperGlass);

    const balconySlab = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.28, 5.4), warmStoneMat);
    balconySlab.position.set(0, 3.55, 0.05);
    balconySlab.castShadow = true;
    landmarkGroup.add(balconySlab);

    // Neon Pink Art Deco Cornice Trim
    const neonBand = new THREE.Mesh(new THREE.BoxGeometry(9.75, 0.14, 5.55), accentMat);
    neonBand.position.set(0, 3.74, 0.05);
    landmarkGroup.add(neonBand);

    // Rooftop Infinity Pool + Teak Sun Pergola
    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.25, 4.6), warmStoneMat);
    roofDeck.position.set(0, 5.95, -0.4);
    roofDeck.castShadow = true;
    landmarkGroup.add(roofDeck);

    const poolWater = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.16, 2.5),
      new THREE.MeshPhysicalMaterial({
        color: 0x06b6d4,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        roughness: 0.06,
        clearcoat: 1.0,
      })
    );
    poolWater.position.set(-1.1, 6.12, -0.35);
    landmarkGroup.add(poolWater);

    // Sun Pergola Beams on East Side of Roof
    for (let bx = 1.4; bx <= 3.3; bx += 0.46) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 3.2), teakMat);
      beam.position.set(bx, 7.25, -0.4);
      landmarkGroup.add(beam);
    }
    [1.4, 3.3].forEach((px) => {
      [-1.8, 1.0].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.25, 8), teakMat);
        post.position.set(px, 6.62, pz);
        landmarkGroup.add(post);
      });
    });

    attachDistrictSign(landmarkGroup, district, textures, darkSlateMat, 2.25, 2.2, 5.6, 1.9);
    hitHeight = 8.0;
  } else if (district.id === 'about') {
    // 02. VICE CREATOR STUDIO: Asymmetric Sawtooth A-Frame Media Hub + Broadcast Dome + Neon Fins
    const podium = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.32, 6.6), darkSlateMat);
    podium.position.y = 0.58;
    landmarkGroup.add(podium);

    // Two Slanted Sawtooth Studio Halls (3-sided extruded prism look using CylinderGeometry(..., 3))
    [-2.2, 2.2].forEach((sx, idx) => {
      const h = idx === 0 ? 5.6 : 4.5;
      const hall = new THREE.Mesh(new THREE.BoxGeometry(3.8, h, 5.0), darkSlateMat);
      hall.position.set(sx, 0.74 + h / 2, -0.3);
      hall.castShadow = true;
      hall.receiveShadow = true;
      landmarkGroup.add(hall);

      // Sloped Sawtooth Skylight Roof Prism
      const wedge = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.55, 3.9, 3), glassMat);
      wedge.rotation.z = Math.PI / 2;
      wedge.rotation.x = idx === 0 ? 0.35 : -0.35;
      wedge.position.set(sx, 0.74 + h + 0.9, -0.3);
      wedge.castShadow = true;
      landmarkGroup.add(wedge);

      // Glowing Sky-Blue Vertical Media Fin
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, h + 1.8, 0.5), accentMat);
      fin.position.set(sx + (idx === 0 ? -1.95 : 1.95), 0.74 + (h + 1.8) / 2, 2.0);
      landmarkGroup.add(fin);
    });

    // Central Cylindrical Broadcast Studio Core
    const studioDrum = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.15, 4.8, 24), glassMat);
    studioDrum.position.set(0, 3.15, 0.3);
    studioDrum.castShadow = true;
    landmarkGroup.add(studioDrum);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.02, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      brushedSteelMat
    );
    dome.position.set(0, 5.55, 0.3);
    dome.castShadow = true;
    landmarkGroup.add(dome);

    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.11, 10, 32), accentMat);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.set(0, 5.56, 0.3);
    landmarkGroup.add(haloRing);

    // Rooftop Broadcast Dish Mast
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 2.5, 8), brushedSteelMat);
    mast.position.set(-2.2, 8.2, -0.5);
    landmarkGroup.add(mast);

    attachDistrictSign(landmarkGroup, district, textures, darkSlateMat, 2.75, 2.38, 5.8, 1.95);
    hitHeight = 9.4;
  } else if (district.id === 'education') {
    // 03. MOUNTAIN VIEW CAMPUS: Classical Collegiate Rotunda, Colonnade Portico, Dome & Clock Tower
    const steps = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.36, 6.8), warmStoneMat);
    steps.position.y = 0.6;
    steps.receiveShadow = true;
    landmarkGroup.add(steps);

    // Flanking Library Wings
    [-3.1, 3.1].forEach((wx) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(3.1, 4.1, 4.4), warmStoneMat);
      wing.position.set(wx, 2.83, -0.4);
      wing.castShadow = true;
      wing.receiveShadow = true;
      landmarkGroup.add(wing);

      const wingWin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.4, 4.52), glassMat);
      wingWin.position.set(wx, 2.9, -0.4);
      landmarkGroup.add(wingWin);
    });

    // Central Collegiate Hall + Classical 6-Column Portico
    const centerHall = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.8, 5.2), warmStoneMat);
    centerHall.position.set(0, 3.18, -0.35);
    centerHall.castShadow = true;
    landmarkGroup.add(centerHall);

    [-1.95, -1.15, -0.38, 0.38, 1.15, 1.95].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 4.2, 12), warmStoneMat);
      col.position.set(cx, 2.88, 2.55);
      col.castShadow = true;
      landmarkGroup.add(col);
    });

    // Triangular Classical Pediment Roof (Extruded Gable)
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-2.7, 0);
    pedShape.lineTo(2.7, 0);
    pedShape.lineTo(0, 1.35);
    pedShape.closePath();
    const pedGeo = new THREE.ExtrudeGeometry(pedShape, {
      depth: 5.0,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 2,
    });
    pedGeo.translate(0, 0, -2.5);
    const pediment = new THREE.Mesh(pedGeo, warmStoneMat);
    pediment.position.set(0, 5.15, 0.25);
    pediment.castShadow = true;
    landmarkGroup.add(pediment);

    // Octagonal Clock Tower + Golden Dome Cupola
    const clockShaft = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, 2.4), warmStoneMat);
    clockShaft.position.set(0, 7.1, -0.6);
    clockShaft.castShadow = true;
    landmarkGroup.add(clockShaft);

    // Illuminated Clock Faces (front & sides)
    const clockDialMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.1,
    });
    const clockFront = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.14, 18), clockDialMat);
    clockFront.rotation.x = Math.PI / 2;
    clockFront.position.set(0, 7.35, 0.62);
    landmarkGroup.add(clockFront);

    const cupolaBase = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.4, 0.9, 8), warmStoneMat);
    cupolaBase.position.set(0, 9.15, -0.6);
    landmarkGroup.add(cupolaBase);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.22, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      accentMat
    );
    dome.position.set(0, 9.6, -0.6);
    landmarkGroup.add(dome);

    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.3, 8), brushedSteelMat);
    finial.position.set(0, 11.4, -0.6);
    landmarkGroup.add(finial);

    attachDistrictSign(landmarkGroup, district, textures, darkSlateMat, 1.95, 2.75, 5.4, 1.85);
    hitHeight = 12.0;
  } else if (district.id === 'experience') {
    // 04. HORIZON TECH PLAZA: Twin Asymmetric Glass Towers + Diagonal Skybridge + Rooftop Helipad
    const podium = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.2, 6.2), darkSlateMat);
    podium.position.set(0, 1.02, -0.2);
    podium.castShadow = true;
    landmarkGroup.add(podium);

    // West Corporate Tower (Chamfered Octagonal Glass)
    const westTower = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.15, 7.4, 8), glassMat);
    westTower.rotation.y = Math.PI / 8;
    westTower.position.set(-2.55, 5.3, -0.3);
    westTower.castShadow = true;
    landmarkGroup.add(westTower);

    // East Flagship Tower (Taller Stepped Glass)
    const eastTower = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.35, 9.4, 8), glassMat);
    eastTower.rotation.y = Math.PI / 8;
    eastTower.position.set(2.55, 6.3, -0.3);
    eastTower.castShadow = true;
    landmarkGroup.add(eastTower);

    // Glowing Cyan Structural Exo-Ribs
    [-2.55, 2.55].forEach((tx, idx) => {
      const h = idx === 0 ? 7.4 : 9.4;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(idx === 0 ? 2.05 : 2.2, 0.1, 8, 24), accentMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(tx, 1.62 + h, -0.3);
      landmarkGroup.add(ring);
    });

    // Mid-Air Glass & Truss Skybridge Joining Both Towers
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.25, 1.75), glassMat);
    bridge.position.set(0, 5.9, -0.3);
    bridge.rotation.z = 0.14;
    bridge.castShadow = true;
    landmarkGroup.add(bridge);

    const bridgeTrim = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.14, 1.85), accentMat);
    bridgeTrim.position.set(0, 5.25, -0.3);
    bridgeTrim.rotation.z = 0.14;
    landmarkGroup.add(bridgeTrim);

    // Elevated Circular Helipad Crown atop East Tower
    const helipad = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.25, 0.28, 24), darkSlateMat);
    helipad.position.set(2.55, 11.15, -0.3);
    helipad.castShadow = true;
    landmarkGroup.add(helipad);

    const heliRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.85, 24), accentMat);
    heliRing.rotation.x = -Math.PI / 2;
    heliRing.position.set(2.55, 11.31, -0.3);
    landmarkGroup.add(heliRing);

    attachDistrictSign(landmarkGroup, district, textures, darkSlateMat, 2.2, 2.25, 5.8, 1.95);
    hitHeight = 11.6;
  } else if (district.id === 'projects') {
    // 05. MIDTOWN INNOVATION HUB: Cantilevered Rotated Glass Cube Stack + Diagrid Struts + Roof Prism
    const atrium = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.8, 5.4), darkSlateMat);
    atrium.position.set(0, 1.32, -0.2);
    atrium.castShadow = true;
    landmarkGroup.add(atrium);

    const cubeSpecs = [
      { x: -0.35, y: 3.1, z: -0.2, w: 5.8, h: 1.9, d: 4.4, ry: 0.08 },
      { x: 0.65, y: 5.05, z: -0.1, w: 5.3, h: 1.9, d: 4.2, ry: -0.26 },
      { x: -0.55, y: 7.0, z: -0.25, w: 4.8, h: 1.9, d: 4.0, ry: 0.34 },
      { x: 0.2, y: 8.95, z: -0.2, w: 3.9, h: 1.8, d: 3.6, ry: -0.15 },
    ];

    cubeSpecs.forEach((c) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), glassMat);
      box.position.set(c.x, c.y, c.z);
      box.rotation.y = c.ry;
      box.castShadow = true;
      box.receiveShadow = true;
      landmarkGroup.add(box);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(c.w + 0.14, 0.14, c.d + 0.14), accentMat);
      frame.position.set(c.x, c.y + c.h / 2 + 0.06, c.z);
      frame.rotation.y = c.ry;
      landmarkGroup.add(frame);
    });

    // Exposed Brushed-Steel Diagonal Cantilever Support Columns
    [-2.4, 2.4].forEach((sx, idx) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 7.6, 8), brushedSteelMat);
      strut.position.set(sx, 5.2, 1.45);
      strut.rotation.z = idx === 0 ? -0.14 : 0.14;
      strut.castShadow = true;
      landmarkGroup.add(strut);
    });

    // Glowing Rooftop Geometric Sculpture (Octahedron)
    const prism = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), accentMat);
    prism.position.set(0.2, 11.15, -0.2);
    landmarkGroup.add(prism);

    attachDistrictSign(landmarkGroup, district, textures, darkSlateMat, 2.1, 2.5, 5.8, 1.95);
    hitHeight = 12.2;
  } else if (district.id === 'skills') {
    // 06. CYBERNETICS STACK LAB: High-Tech Octagonal Reactor Core + Tilted Energy Torus Rings + Dishes
    const baseHex = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 1.4, 8), darkSlateMat);
    baseHex.position.set(0, 1.12, -0.2);
    baseHex.castShadow = true;
    landmarkGroup.add(baseHex);

    // Main Reactor Cylinder Core
    const coreDrum = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.95, 5.8, 12), glassMat);
    coreDrum.position.set(0, 4.72, -0.2);
    coreDrum.castShadow = true;
    landmarkGroup.add(coreDrum);

    // 4 Vertical Steel Exo-Conduits around Drum
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6.4, 8), brushedSteelMat);
      conduit.position.set(Math.cos(a) * 3.15, 4.9, -0.2 + Math.sin(a) * 3.15);
      conduit.castShadow = true;
      landmarkGroup.add(conduit);
    }

    // 3 Hovering Tilted Glowing Emerald Tech Torus Rings
    [
      { y: 3.4, r: 3.45, rx: Math.PI / 2 + 0.14, rz: 0.1 },
      { y: 5.2, r: 3.75, rx: Math.PI / 2 - 0.18, rz: -0.14 },
      { y: 6.9, r: 3.25, rx: Math.PI / 2 + 0.1, rz: 0.08 },
    ].forEach((tr) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(tr.r, 0.11, 10, 36), accentMat);
      ring.position.set(0, tr.y, -0.2);
      ring.rotation.set(tr.rx, 0, tr.rz);
      landmarkGroup.add(ring);
    });

    // Upper Dome Cap + Twin Comms Dishes
    const upperCap = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.7, 1.2, 12), darkSlateMat);
    upperCap.position.set(0, 8.2, -0.2);
    landmarkGroup.add(upperCap);

    [-1.4, 1.4].forEach((dx, idx) => {
      const dish = new THREE.Mesh(
        new THREE.ConeGeometry(0.75, 0.45, 16, 1, true),
        brushedSteelMat
      );
      dish.position.set(dx, 9.2, -0.2);
      dish.rotation.x = Math.PI * 0.72;
      dish.rotation.z = idx === 0 ? 0.35 : -0.35;
      landmarkGroup.add(dish);
    });

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 2.4, 8), brushedSteelMat);
    mast.position.set(0, 10.0, -0.2);
    landmarkGroup.add(mast);

    attachDistrictSign(landmarkGroup, district, textures, darkSlateMat, 2.0, 2.85, 5.6, 1.9);
    hitHeight = 11.2;
  } else {
    // 07. SOUTH BEACH TOWER (Contact Me): Iconic Stepped Miami Art Deco Coastal Beacon Spire
    const coralMat = new THREE.MeshStandardMaterial({
      color: 0xf8e7dc,
      roughness: 0.56,
      metalness: 0.08,
    });
    // Grand Stepped Lower Base
    const baseHall = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.2, 5.2), coralMat);
    baseHall.position.set(0, 2.02, -0.3);
    baseHall.castShadow = true;
    baseHall.receiveShadow = true;
    landmarkGroup.add(baseHall);

    // Recessed Glass Entrance Portal
    const portal = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.8, 5.4), glassMat);
    portal.position.set(0, 1.82, -0.3);
    landmarkGroup.add(portal);

    // Mid Stepped Art Deco Ziggurat Tier
    const midTier = new THREE.Mesh(new THREE.BoxGeometry(6.0, 4.2, 4.2), coralMat);
    midTier.position.set(0, 5.72, -0.3);
    midTier.castShadow = true;
    landmarkGroup.add(midTier);

    // Vertical Art Deco Fluted Fins
    [-2.6, -1.3, 1.3, 2.6].forEach((fx) => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 7.6, 4.5), accentMat);
      fin.position.set(fx, 4.2, -0.3);
      landmarkGroup.add(fin);
    });

    // Upper Flared Observation Deck Terrace
    const obsDeck = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 2.6, 0.45, 8), darkSlateMat);
    obsDeck.rotation.y = Math.PI / 8;
    obsDeck.position.set(0, 8.05, -0.3);
    obsDeck.castShadow = true;
    landmarkGroup.add(obsDeck);

    // Tapered Illuminated Lantern Crown
    const crownDrum = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 2.0, 2.4, 8), glassMat);
    crownDrum.rotation.y = Math.PI / 8;
    crownDrum.position.set(0, 9.45, -0.3);
    landmarkGroup.add(crownDrum);

    const crownNeon = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.12, 8, 24), accentMat);
    crownNeon.rotation.x = Math.PI / 2;
    crownNeon.position.set(0, 10.65, -0.3);
    landmarkGroup.add(crownNeon);

    // Soaring Coastal Beacon Mast + Glowing Sphere
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 3.6, 8), brushedSteelMat);
    mast.position.set(0, 12.45, -0.3);
    landmarkGroup.add(mast);

    const beaconOrb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 14), accentMat);
    beaconOrb.position.set(0, 14.35, -0.3);
    landmarkGroup.add(beaconOrb);

    attachDistrictSign(landmarkGroup, district, textures, darkSlateMat, 2.1, 2.45, 5.8, 1.95);
    hitHeight = 14.5;
  }

  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(10.8, hitHeight, 7.8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.y = hitHeight / 2;
  hitBox.layers.set(1);
  hitBox.userData.districtId = district.id;
  landmarkGroup.add(hitBox);

  return { group: landmarkGroup, hitBox, accentMat };
}

type SkylineArchetype = 'artDeco' | 'cylinder' | 'prism' | 'twinBridge' | 'terracottaMidrise';

interface SkylineBuildingSpec {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  tint: number;
  rotY: number;
  archetype: SkylineArchetype;
}

/**
 * Populates downtown, midtown, outer west blocks, and north foothills with 5 distinct
 * architectural skyline archetypes so no two adjacent streets look repetitive.
 */
export function buildDiverseCitySkyline(
  group: THREE.Group,
  textures: CityTexturePack,
  colliders?: CityColliderRegistry,
  windowMats?: THREE.MeshStandardMaterial[]
) {
  const specs: SkylineBuildingSpec[] = [
    // NW Downtown Block (-19, -19) is occupied by the 86m Vice Apex Mega-Tower landmark

    // NE Vice Art Deco Hotels & Boutique Mid-Rises
    { x: 11.5, z: -26.5, w: 6.8, h: 19, d: 6.8, tint: 0xfda4af, rotY: 0, archetype: 'artDeco' },
    { x: 26.5, z: -26.5, w: 6.8, h: 24, d: 6.8, tint: 0xfde68a, rotY: Math.PI / 2, archetype: 'artDeco' },
    { x: 11.5, z: -11.5, w: 6.6, h: 12.5, d: 6.6, tint: 0xfb923c, rotY: 0, archetype: 'terracottaMidrise' },
    { x: 26.5, z: -11.5, w: 6.6, h: 20, d: 6.6, tint: 0x99f6e4, rotY: 0.5, archetype: 'prism' },

    // SW Residential Mid-Rises behind Civic Park
    { x: -28, z: 11.5, w: 6.2, h: 13.5, d: 6.2, tint: 0xfda4af, rotY: 0, archetype: 'terracottaMidrise' },
    { x: -28, z: 28, w: 6.2, h: 18, d: 6.2, tint: 0xfde68a, rotY: 0, archetype: 'artDeco' },

    // Outer West City Blocks (cleanly separated across streets)
    { x: -74, z: -74, w: 7.6, h: 24, d: 7.6, tint: 0x93c5fd, rotY: 0, archetype: 'cylinder' },
    { x: -94, z: -74, w: 7.8, h: 31, d: 7.8, tint: 0xc4b5fd, rotY: 0, archetype: 'twinBridge' },
    { x: -74, z: -52, w: 7.4, h: 14, d: 7.4, tint: 0xfb923c, rotY: Math.PI / 2, archetype: 'terracottaMidrise' },
    { x: -94, z: -52, w: 7.8, h: 25, d: 7.8, tint: 0x99f6e4, rotY: 0.35, archetype: 'prism' },
    { x: -74, z: -28, w: 7.6, h: 27, d: 7.6, tint: 0xfda4af, rotY: 0, archetype: 'artDeco' },
    { x: -94, z: -28, w: 8.0, h: 36, d: 8.0, tint: 0xf8fafc, rotY: 0, archetype: 'twinBridge' },
    { x: -74, z: -12, w: 7.4, h: 21, d: 7.4, tint: 0xfde68a, rotY: 0, archetype: 'cylinder' },
    { x: -94, z: -12, w: 7.8, h: 27, d: 7.8, tint: 0x93c5fd, rotY: -0.45, archetype: 'prism' },
    { x: -74, z: 12, w: 7.4, h: 13, d: 7.4, tint: 0xfda4af, rotY: 0, archetype: 'terracottaMidrise' },
    { x: -94, z: 12, w: 7.8, h: 30, d: 7.8, tint: 0x99f6e4, rotY: 0, archetype: 'cylinder' },
    { x: -74, z: 28, w: 7.4, h: 19, d: 7.4, tint: 0xfde68a, rotY: Math.PI / 2, archetype: 'artDeco' },
    { x: -94, z: 28, w: 7.6, h: 24, d: 7.6, tint: 0xc4b5fd, rotY: 0, archetype: 'prism' },

    // North Foothill Skyline (across North Foothill Ave z = -62, clear of Ocean Drive North x = 40)
    { x: -42, z: -77, w: 7.6, h: 21, d: 7.6, tint: 0xfda4af, rotY: 0, archetype: 'artDeco' },
    { x: -22, z: -77, w: 8.0, h: 29, d: 8.0, tint: 0x93c5fd, rotY: 0, archetype: 'twinBridge' },
    { x: 20.5, z: -77, w: 7.8, h: 26, d: 7.8, tint: 0x99f6e4, rotY: 0, archetype: 'cylinder' },
    { x: 31.5, z: -77, w: 7.6, h: 15, d: 7.6, tint: 0xfb923c, rotY: 0, archetype: 'terracottaMidrise' },
  ];

  if (colliders) {
    specs.forEach((s) => {
      colliders.addBox(s.x, s.z, s.w * 1.04, s.d * 1.04, s.rotY);
    });
  }

  const podiumMat = new THREE.MeshStandardMaterial({
    color: 0x1e222e,
    roughness: 0.72,
    normalMap: textures.concreteNormal,
    normalScale: new THREE.Vector2(0.3, 0.3),
  });
  const glassTowerMat = new THREE.MeshStandardMaterial({
    map: textures.skyscraperAlbedo,
    roughnessMap: textures.skyscraperRoughness,
    emissiveMap: textures.skyscraperEmissive,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.88,
    roughness: 0.88,
    metalness: 0.68,
    envMapIntensity: 1.4,
  });
  const plasterMat = new THREE.MeshStandardMaterial({
    map: textures.skyscraperAlbedo,
    roughnessMap: textures.skyscraperRoughness,
    normalMap: textures.concreteNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
    emissiveMap: textures.skyscraperEmissive,
    emissive: new THREE.Color(0xfef3c7),
    emissiveIntensity: 0.42,
    roughness: 0.72,
    metalness: 0.14,
  });
  if (windowMats) {
    windowMats.push(glassTowerMat, plasterMat);
  }
  const crownMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.78,
  });
  const warmRoofMat = new THREE.MeshStandardMaterial({
    color: 0x9a3412,
    roughness: 0.72,
    metalness: 0.12,
  });
  const spireMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.45,
    metalness: 0.85,
    roughness: 0.22,
  });

  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();

  const finalize = (inst: THREE.InstancedMesh) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.castShadow = true;
    inst.receiveShadow = true;
    group.add(inst);
  };

  // --- ARCHETYPE A: Art Deco Stepped Ziggurat Hotels ---
  const decoList = specs.filter((s) => s.archetype === 'artDeco');
  if (decoList.length > 0) {
    const baseI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), plasterMat, decoList.length);
    const midI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), plasterMat, decoList.length);
    const finI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), crownMat, decoList.length);
    const spireI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.15, 1, 6), spireMat, decoList.length);

    decoList.forEach((b, i) => {
      const lowerH = b.h * 0.62;
      const upperH = b.h * 0.26;
      const finH = b.h * 0.96;

      dummy.rotation.set(0, b.rotY, 0);
      dummy.position.set(b.x, lowerH / 2 + 0.14, b.z);
      dummy.scale.set(b.w * 0.96, lowerH, b.d * 0.92);
      dummy.updateMatrix();
      baseI.setMatrixAt(i, dummy.matrix);
      cColor.setHex(b.tint);
      baseI.setColorAt(i, cColor);

      dummy.position.set(b.x, lowerH + upperH / 2 + 0.14, b.z);
      dummy.scale.set(b.w * 0.66, upperH, b.d * 0.64);
      dummy.updateMatrix();
      midI.setMatrixAt(i, dummy.matrix);
      midI.setColorAt(i, cColor);

      dummy.position.set(b.x, finH / 2 + 0.14, b.z);
      dummy.scale.set(b.w * 0.24, finH, b.d * 1.04);
      dummy.updateMatrix();
      finI.setMatrixAt(i, dummy.matrix);

      dummy.position.set(b.x, lowerH + upperH + 1.9, b.z);
      dummy.scale.set(1, 3.6, 1);
      dummy.updateMatrix();
      spireI.setMatrixAt(i, dummy.matrix);
    });
    [baseI, midI, finI, spireI].forEach(finalize);
  }

  // --- ARCHETYPE B: Cylindrical 12-Sided Glass Skyscrapers ---
  const cylList = specs.filter((s) => s.archetype === 'cylinder');
  if (cylList.length > 0) {
    const podI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.58, 1, 12), podiumMat, cylList.length);
    const drumI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.48, 1, 14), glassTowerMat, cylList.length);
    const ringI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 14), crownMat, cylList.length);
    const capI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.42, 1, 14), spireMat, cylList.length);

    cylList.forEach((b, i) => {
      const podH = 3.0;
      const shaftH = b.h - 4.0;
      dummy.rotation.set(0, 0, 0);

      dummy.position.set(b.x, podH / 2 + 0.14, b.z);
      dummy.scale.set(b.w, podH, b.d);
      dummy.updateMatrix();
      podI.setMatrixAt(i, dummy.matrix);

      dummy.position.set(b.x, podH + shaftH / 2 + 0.14, b.z);
      dummy.scale.set(b.w, shaftH, b.d);
      dummy.updateMatrix();
      drumI.setMatrixAt(i, dummy.matrix);
      cColor.setHex(b.tint);
      drumI.setColorAt(i, cColor);

      dummy.position.set(b.x, podH + shaftH + 0.65, b.z);
      dummy.scale.set(b.w, 1.0, b.d);
      dummy.updateMatrix();
      ringI.setMatrixAt(i, dummy.matrix);

      dummy.position.set(b.x, podH + shaftH + 2.2, b.z);
      dummy.scale.set(b.w, 2.2, b.d);
      dummy.updateMatrix();
      capI.setMatrixAt(i, dummy.matrix);
    });
    [podI, drumI, ringI, capI].forEach(finalize);
  }

  // --- ARCHETYPE C: Triangular Flatiron Prism Towers ---
  const prismList = specs.filter((s) => s.archetype === 'prism');
  if (prismList.length > 0) {
    const bodyI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.52, 0.58, 1, 3), glassTowerMat, prismList.length);
    const roofI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.5, 1, 3), crownMat, prismList.length);

    prismList.forEach((b, i) => {
      dummy.rotation.set(0, b.rotY, 0);
      dummy.position.set(b.x, b.h * 0.45 + 0.14, b.z);
      dummy.scale.set(b.w, b.h * 0.9, b.d);
      dummy.updateMatrix();
      bodyI.setMatrixAt(i, dummy.matrix);
      cColor.setHex(b.tint);
      bodyI.setColorAt(i, cColor);

      dummy.position.set(b.x, b.h * 0.9 + 1.8, b.z);
      dummy.scale.set(b.w, 3.3, b.d);
      dummy.updateMatrix();
      roofI.setMatrixAt(i, dummy.matrix);
    });
    [bodyI, roofI].forEach(finalize);
  }

  // --- ARCHETYPE D: Twin-Tower Skybridge Complexes ---
  const twinList = specs.filter((s) => s.archetype === 'twinBridge');
  if (twinList.length > 0) {
    const podI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), podiumMat, twinList.length);
    const leftShaftI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glassTowerMat, twinList.length);
    const rightShaftI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glassTowerMat, twinList.length);
    const bridgeI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), spireMat, twinList.length);

    twinList.forEach((b, i) => {
      const podH = 3.2;
      const shaftH = b.h - 3.2;
      const cos = Math.cos(b.rotY);
      const sin = Math.sin(b.rotY);
      const off = b.w * 0.28;

      dummy.rotation.set(0, b.rotY, 0);
      dummy.position.set(b.x, podH / 2 + 0.14, b.z);
      dummy.scale.set(b.w * 1.05, podH, b.d * 0.85);
      dummy.updateMatrix();
      podI.setMatrixAt(i, dummy.matrix);

      cColor.setHex(b.tint);

      dummy.position.set(b.x - cos * off, podH + shaftH / 2 + 0.14, b.z + sin * off);
      dummy.scale.set(b.w * 0.36, shaftH, b.d * 0.72);
      dummy.updateMatrix();
      leftShaftI.setMatrixAt(i, dummy.matrix);
      leftShaftI.setColorAt(i, cColor);

      dummy.position.set(b.x + cos * off, podH + (shaftH * 0.9) / 2 + 0.14, b.z - sin * off);
      dummy.scale.set(b.w * 0.36, shaftH * 0.9, b.d * 0.72);
      dummy.updateMatrix();
      rightShaftI.setMatrixAt(i, dummy.matrix);
      rightShaftI.setColorAt(i, cColor);

      dummy.position.set(b.x, podH + shaftH * 0.62, b.z);
      dummy.scale.set(b.w * 0.88, 1.45, b.d * 0.42);
      dummy.updateMatrix();
      bridgeI.setMatrixAt(i, dummy.matrix);
    });
    [podI, leftShaftI, rightShaftI, bridgeI].forEach(finalize);
  }

  // --- ARCHETYPE E: Warm Terracotta & Loft Mid-Rise Buildings ---
  const midList = specs.filter((s) => s.archetype === 'terracottaMidrise');
  if (midList.length > 0) {
    const bodyI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), plasterMat, midList.length);
    const corniceI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), warmRoofMat, midList.length);
    const penthouseI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), crownMat, midList.length);

    midList.forEach((b, i) => {
      dummy.rotation.set(0, b.rotY, 0);
      dummy.position.set(b.x, b.h * 0.45 + 0.14, b.z);
      dummy.scale.set(b.w * 1.04, b.h * 0.9, b.d * 0.88);
      dummy.updateMatrix();
      bodyI.setMatrixAt(i, dummy.matrix);
      cColor.setHex(b.tint);
      bodyI.setColorAt(i, cColor);

      dummy.position.set(b.x, b.h * 0.9 + 0.4, b.z);
      dummy.scale.set(b.w * 1.1, 0.55, b.d * 0.94);
      dummy.updateMatrix();
      corniceI.setMatrixAt(i, dummy.matrix);

      dummy.position.set(b.x, b.h * 0.9 + 1.4, b.z);
      dummy.scale.set(b.w * 0.55, 1.5, b.d * 0.5);
      dummy.updateMatrix();
      penthouseI.setMatrixAt(i, dummy.matrix);
    });
    [bodyI, corniceI, penthouseI].forEach(finalize);
  }
}

/**
 * Adds 4 distinct realistic tree species across the city:
 * 1. Curved Coastal Coconut Palms (Ocean boardwalk, Beach sand, Pier, Harbor)
 * 2. Broad Shade Banyan / Oak Trees (Civic Park, Education Plaza, Downtown avenues)
 * 3. Sahyadri Evergreen Pine / Cypress Conifers (Mountain Ghat Highway & Foothills)
 * 4. Flowering Gulmohar & Coral Blossom Trees (Market Plaza, Home Villa, Stadium Esplanade)
 */
export function buildMultiSpeciesTrees(
  group: THREE.Group,
  colliders?: CityColliderRegistry
) {
  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();

  // --- SPECIES 1: Curved Tropical Coconut Trees (Beach Sand, Ocean Boardwalk, South Beach, Harbor) ---
  const palmSpots: [number, number][] = [];
  for (let z = -54; z <= 54; z += 9.5) {
    if (z > -5 && z < 9) continue; // Clear Beach Access Road corridor
    const nearEastBuilding =
      (z > 5.5 && z < 15.0) || // Clear Home Return Parking Lot beside starting point
      (z > 13.5 && z < 26.5) ||
      (z > -24.5 && z < -11.5) ||
      (z > -40 && z < -30) ||
      (z > 29 && z < 39);
    if (!nearEastBuilding) {
      palmSpots.push([54.5, z]); // Ocean boardwalk coconut trees
    }
    if (Math.abs(z - 20) > 3.5 && z < 44.5) {
      palmSpots.push([60.8, z]); // Beach sand coconut fringe (clear of Splash Cove Water Park)
    }
  }
  // Flank Home Villa & Return Parking cleanly without blocking stalls
  palmSpots.push([54.8, 27.5]);
  [-50, -34, -22, 29, 43].forEach((bz) => {
    palmSpots.push([64.5, bz]);
  });
  // South Beach Coconut Trees (along southern shore z = 121.5 south of shifted Cricket Road)
  [-45, -22, 0, 22, 46].forEach((bx) => {
    palmSpots.push([bx, 121.5]);
  });
  [-30, -10, 10, 30].forEach((x) => {
    palmSpots.push([x, 33.2]);
  });

  const palmBarkMat = new THREE.MeshStandardMaterial({ color: 0x8d6346, roughness: 0.9 });
  const palmFrondMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
  const coconutMat = new THREE.MeshStandardMaterial({ color: 0x5c3614, roughness: 0.82 });

  const trunkSeg1Geo = new THREE.CylinderGeometry(0.21, 0.3, 2.2, 8);
  const trunkSeg2Geo = new THREE.CylinderGeometry(0.15, 0.21, 2.1, 8);
  const trunkSeg3Geo = new THREE.CylinderGeometry(0.11, 0.15, 2.0, 8);

  // Curved, tapered coconut frond blade geometry (gracefully arches outward & droops at the tip)
  const frondArchGeo = new THREE.BoxGeometry(0.68, 0.055, 2.95, 2, 1, 8);
  frondArchGeo.translate(0, 0, 1.48);
  const fPos = frondArchGeo.attributes.position;
  for (let i = 0; i < fPos.count; i += 1) {
    const fx = fPos.getX(i);
    const fy = fPos.getY(i);
    const fz = fPos.getZ(i);
    const u = Math.max(0, Math.min(1, fz / 2.95));
    const widthScale = (0.42 + Math.sin(u * Math.PI) * 0.85) * (1 - u * 0.6);
    const droopY = Math.sin(u * Math.PI * 0.65) * 0.28 - u * u * 1.15;
    fPos.setXYZ(i, fx * widthScale, fy + droopY, fz);
  }
  frondArchGeo.computeVertexNormals();

  const coconutGeo = new THREE.SphereGeometry(0.2, 8, 8);

  const frondsPerPalm = 10;
  const coconutsPerPalm = 5;
  const pSeg1Inst = new THREE.InstancedMesh(trunkSeg1Geo, palmBarkMat, palmSpots.length);
  const pSeg2Inst = new THREE.InstancedMesh(trunkSeg2Geo, palmBarkMat, palmSpots.length);
  const pSeg3Inst = new THREE.InstancedMesh(trunkSeg3Geo, palmBarkMat, palmSpots.length);
  const pFrondsInst = new THREE.InstancedMesh(frondArchGeo, palmFrondMat, palmSpots.length * frondsPerPalm);
  const pCoconutsInst = new THREE.InstancedMesh(coconutGeo, coconutMat, palmSpots.length * coconutsPerPalm);

  const palmGreens = [0x15803d, 0x166534, 0x22c55e, 0x16a34a];

  palmSpots.forEach(([px, pz], idx) => {
    const scale = 0.92 + ((idx * 17) % 28) / 100;
    const yawLean = (idx * 1.37) % (Math.PI * 2);
    const lean1 = 0.07;
    const lean2 = 0.16;
    const lean3 = 0.27;
    const dirX = Math.sin(yawLean);
    const dirZ = Math.cos(yawLean);

    // Segment 1 (base)
    const c1x = px + dirX * Math.sin(lean1) * 1.1 * scale;
    const c1y = Math.cos(lean1) * 1.1 * scale;
    const c1z = pz + dirZ * Math.sin(lean1) * 1.1 * scale;
    dummy.position.set(c1x, c1y, c1z);
    dummy.rotation.set(dirZ * lean1, 0, -dirX * lean1);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    pSeg1Inst.setMatrixAt(idx, dummy.matrix);

    const j1x = px + dirX * Math.sin(lean1) * 2.15 * scale;
    const j1y = Math.cos(lean1) * 2.15 * scale;
    const j1z = pz + dirZ * Math.sin(lean1) * 2.15 * scale;

    // Segment 2 (mid bend)
    const c2x = j1x + dirX * Math.sin(lean2) * 1.05 * scale;
    const c2y = j1y + Math.cos(lean2) * 1.05 * scale;
    const c2z = j1z + dirZ * Math.sin(lean2) * 1.05 * scale;
    dummy.position.set(c2x, c2y, c2z);
    dummy.rotation.set(dirZ * lean2, 0, -dirX * lean2);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    pSeg2Inst.setMatrixAt(idx, dummy.matrix);

    const j2x = j1x + dirX * Math.sin(lean2) * 2.05 * scale;
    const j2y = j1y + Math.cos(lean2) * 2.05 * scale;
    const j2z = j1z + dirZ * Math.sin(lean2) * 2.05 * scale;

    // Segment 3 (upper sweep)
    const c3x = j2x + dirX * Math.sin(lean3) * 1.0 * scale;
    const c3y = j2y + Math.cos(lean3) * 1.0 * scale;
    const c3z = j2z + dirZ * Math.sin(lean3) * 1.0 * scale;
    dummy.position.set(c3x, c3y, c3z);
    dummy.rotation.set(dirZ * lean3, 0, -dirX * lean3);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    pSeg3Inst.setMatrixAt(idx, dummy.matrix);

    const crownX = j2x + dirX * Math.sin(lean3) * 1.98 * scale;
    const crownY = j2y + Math.cos(lean3) * 1.98 * scale;
    const crownZ = j2z + dirZ * Math.sin(lean3) * 1.98 * scale;

    // Cluster of 5 visible coconuts tucked neatly under the frond crown
    for (let c = 0; c < coconutsPerPalm; c += 1) {
      const ca = (c / coconutsPerPalm) * Math.PI * 2 + idx * 0.6;
      const drop = c % 2 === 0 ? 0.2 : 0.34;
      dummy.position.set(
        crownX + Math.cos(ca) * 0.25 * scale,
        crownY - drop * scale,
        crownZ + Math.sin(ca) * 0.25 * scale
      );
      dummy.rotation.set(0, ca, 0);
      dummy.scale.set(scale, scale * 1.15, scale);
      dummy.updateMatrix();
      pCoconutsInst.setMatrixAt(idx * coconutsPerPalm + c, dummy.matrix);
    }

    cColor.setHex(palmGreens[idx % palmGreens.length]);
    for (let f = 0; f < frondsPerPalm; f += 1) {
      const fyaw = (f / frondsPerPalm) * Math.PI * 2 + idx * 0.45;
      const isUpper = f % 2 === 0;
      const pitch = isUpper ? -0.18 : 0.14;
      dummy.position.set(crownX, crownY + (isUpper ? 0.08 : -0.06) * scale, crownZ);
      dummy.rotation.set(pitch, fyaw, 0);
      dummy.scale.set(scale, scale, scale * (isUpper ? 0.94 : 1.06));
      dummy.updateMatrix();
      pFrondsInst.setMatrixAt(idx * frondsPerPalm + f, dummy.matrix);
      pFrondsInst.setColorAt(idx * frondsPerPalm + f, cColor);
    }
  });

  [pSeg1Inst, pSeg2Inst, pSeg3Inst, pFrondsInst, pCoconutsInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.castShadow = true;
    group.add(inst);
  });

  // --- SPECIES 2: Broad Tropical Banyan / Oak Shade Trees ---
  const banyanSpots: [number, number][] = [
    // Civic Park Perimeter & Downtown Plazas
    [-25.5, 16.5],
    [-25.5, 23.5],
    [-12.5, 29.0],
    [-19.0, 29.0],
    // West Midtown Collector Avenues
    [-56.0, -48],
    [-56.0, -30],
    [-56.0, 6.2],
    [-56.0, 32],
    [-56.0, 48],
    // North & East Boulevard Shade Rows
    [-22, -33.2],
    [22, -33.2],
    [-33.2, -22],
    [-33.2, 22],
    [33.2, -22],
    [33.2, 22],
    // Stadium Esplanade Shade Trees
    [-21, 58.0],
    [21, 58.0],
  ];

  const banyanTrunkGeo = new THREE.CylinderGeometry(0.24, 0.42, 3.0, 8);
  const banyanTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92 });
  const banyanCrownGeo = new THREE.IcosahedronGeometry(1.55, 1);
  const banyanCrownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 });

  const lobesPerBanyan = 4;
  const bTrunks = new THREE.InstancedMesh(banyanTrunkGeo, banyanTrunkMat, banyanSpots.length);
  const bCrowns = new THREE.InstancedMesh(banyanCrownGeo, banyanCrownMat, banyanSpots.length * lobesPerBanyan);
  const oakGreens = [0x14532d, 0x166534, 0x15803d, 0x3f6212];

  banyanSpots.forEach(([bx, bz], idx) => {
    const scale = 0.9 + ((idx * 13) % 24) / 100;
    dummy.position.set(bx, 1.5 * scale, bz);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    bTrunks.setMatrixAt(idx, dummy.matrix);

    const lobeOffsets: [number, number, number, number][] = [
      [0, 3.9, 0, 1.15],
      [0.95, 3.25, 0.5, 0.88],
      [-0.9, 3.3, 0.4, 0.85],
      [0.05, 3.35, -0.95, 0.9],
    ];
    cColor.setHex(oakGreens[idx % oakGreens.length]);
    lobeOffsets.forEach(([ox, oy, oz, rScale], lIdx) => {
      dummy.position.set(bx + ox * scale, oy * scale, bz + oz * scale);
      dummy.rotation.set(lIdx * 0.4, idx + lIdx, 0);
      dummy.scale.set(scale * rScale, scale * rScale * 0.82, scale * rScale);
      dummy.updateMatrix();
      bCrowns.setMatrixAt(idx * lobesPerBanyan + lIdx, dummy.matrix);
      bCrowns.setColorAt(idx * lobesPerBanyan + lIdx, cColor);
    });
  });

  [bTrunks, bCrowns].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.castShadow = true;
    inst.receiveShadow = true;
    group.add(inst);
  });

  // --- SPECIES 3: Sahyadri Evergreen Pine / Cypress Trees (Mountain Ghat Highway & Foothills) ---
  const pineSpots: [number, number][] = [];
  for (let z = -50; z >= -104; z -= 10.5) {
    if (Math.abs(z + 62) < 6 || Math.abs(z + 89.5) < 5.5) continue; // Keep North Foothill Ave & Foothill Drive clear
    pineSpots.push([-6.8, z]);
    pineSpots.push([6.8, z]);
  }
  // Summit Overlook & Waterfall Ridge Pines
  [-32, -20, -10, 10, 20, 32].forEach((px) => {
    pineSpots.push([px, -110]);
  });
  [-20, 20].forEach((px) => {
    pineSpots.push([px, -125]);
  });

  const pineTrunkGeo = new THREE.CylinderGeometry(0.14, 0.24, 2.2, 7);
  const pineConeGeo = new THREE.ConeGeometry(1.35, 2.3, 7);
  const pineTrunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.92 });
  const pineFoliageMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });

  const tiersPerPine = 3;
  const pTrunks = new THREE.InstancedMesh(pineTrunkGeo, pineTrunkMat, pineSpots.length);
  const pCones = new THREE.InstancedMesh(pineConeGeo, pineFoliageMat, pineSpots.length * tiersPerPine);
  const pineGreens = [0x064e3b, 0x065f46, 0x14532d, 0x1b4332];

  pineSpots.forEach(([px, pz], idx) => {
    const groundY = getDrivableRoadElevation(px, pz);
    const scale = 0.88 + ((idx * 19) % 28) / 100;

    dummy.position.set(px, groundY + 1.1 * scale, pz);
    dummy.rotation.set(0, idx * 0.5, 0);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    pTrunks.setMatrixAt(idx, dummy.matrix);

    cColor.setHex(pineGreens[idx % pineGreens.length]);
    for (let t = 0; t < tiersPerPine; t += 1) {
      const tierScale = (1.15 - t * 0.24) * scale;
      dummy.position.set(px, groundY + (2.35 + t * 1.25) * scale, pz);
      dummy.rotation.set(0, idx * 0.4 + t * 0.5, 0);
      dummy.scale.set(tierScale, scale * (1.05 - t * 0.1), tierScale);
      dummy.updateMatrix();
      pCones.setMatrixAt(idx * tiersPerPine + t, dummy.matrix);
      pCones.setColorAt(idx * tiersPerPine + t, cColor);
    }
  });

  [pTrunks, pCones].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.castShadow = true;
    group.add(inst);
  });

  // --- SPECIES 4: Flowering Gulmohar & Coral Blossom Trees (Market & Harbor Plazas) ---
  const blossomSpots: [number, number][] = [
    [6.5, 6.5],
    [31, 6.5],
    [-7, 7],
    [-31, 7],
    [-13, 58.0],
    [13, 58.0],
    [-11, -33.2],
    [11, -33.2],
  ];

  const blossomTrunkGeo = new THREE.CylinderGeometry(0.18, 0.3, 2.7, 7);
  const blossomCanopyGeo = new THREE.DodecahedronGeometry(1.45, 1);
  const blossomCanopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 });

  const domesPerBlossom = 3;
  const fTrunks = new THREE.InstancedMesh(blossomTrunkGeo, banyanTrunkMat, blossomSpots.length);
  const fCanopies = new THREE.InstancedMesh(
    blossomCanopyGeo,
    blossomCanopyMat,
    blossomSpots.length * domesPerBlossom
  );
  const blossomPalette = [0xf43f5e, 0xfb7185, 0xf97316, 0xec4899];

  blossomSpots.forEach(([fx, fz], idx) => {
    const scale = 0.85 + ((idx * 11) % 22) / 100;
    dummy.position.set(fx, 1.35 * scale, fz);
    dummy.rotation.set(0, idx * 0.9, 0);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    fTrunks.setMatrixAt(idx, dummy.matrix);

    cColor.setHex(blossomPalette[idx % blossomPalette.length]);
    const puffs: [number, number, number, number][] = [
      [0, 3.25, 0, 1.1],
      [0.8, 2.9, 0.35, 0.82],
      [-0.75, 2.95, -0.4, 0.84],
    ];
    puffs.forEach(([ox, oy, oz, rs], pIdx) => {
      dummy.position.set(fx + ox * scale, oy * scale, fz + oz * scale);
      dummy.rotation.set(pIdx * 0.3, idx + pIdx, 0);
      dummy.scale.set(scale * rs, scale * rs * 0.68, scale * rs);
      dummy.updateMatrix();
      fCanopies.setMatrixAt(idx * domesPerBlossom + pIdx, dummy.matrix);
      fCanopies.setColorAt(idx * domesPerBlossom + pIdx, cColor);
    });
  });

  [fTrunks, fCanopies].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.castShadow = true;
    group.add(inst);
  });

  if (colliders) {
    palmSpots.forEach(([x, z]) => colliders.addCircle(x, z, 0.45));
    banyanSpots.forEach(([x, z]) => colliders.addCircle(x, z, 0.55));
    pineSpots.forEach(([x, z]) => colliders.addCircle(x, z, 0.55));
    blossomSpots.forEach(([x, z]) => colliders.addCircle(x, z, 0.48));
  }
}
