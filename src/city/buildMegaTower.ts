import * as THREE from 'three';
import { CityTexturePack } from './cityTextures';
import { CityColliderRegistry } from './cityColliders';

export interface MegaTowerResult {
  group: THREE.Group;
  update: (elapsed: number, nightFactor?: number) => void;
}

/**
 * Builds the monumental 86m-tall "VICE APEX TOWER" — a huge multi-tier downtown
 * infrastructure supertall centered in the NW Downtown block (-19.0, 0.16, -19.0).
 *
 * Includes:
 * - Stepped granite colonnade podium, twin corner reflection pools, & cantilevered glass porte-cocheres
 * - Lower Superframe Tier (y = 9.5..34m) with external brushed-steel diagrid mega-columns
 * - Cantilevered Panoramic Sky-Observatory & V-strut Skybridge Ring (y = 34..38.5m)
 * - Mid Tapered Sapphire Shaft (y = 38.5..56m) with vertical cyan/coral architectural light ribs
 * - Upper Crown Lantern Atrium (y = 56..66.5m) + Rooftop Cantilevered Sky-Helipad
 * - Soaring 86m Twin-Mast Architectural Spire with pulsing dual aviation warning beacons
 */
export function buildMegaTower(
  x: number,
  y: number,
  z: number,
  textures: CityTexturePack,
  colliders: CityColliderRegistry,
  skyscraperWindowMats: THREE.MeshStandardMaterial[]
): MegaTowerResult {
  const tower = new THREE.Group();
  tower.position.set(x, y, z);

  // Monumental 22m x 22m podium collider (centered cleanly inside 30.2m x 30.2m NW block)
  colliders.addBox(x, z, 22.0, 22.0, 0);

  // Varied PBR Material Library
  const graniteMat = new THREE.MeshStandardMaterial({
    color: 0x1e2433,
    roughness: 0.72,
    metalness: 0.18,
    normalMap: textures.concreteNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
  });
  const travertineMat = new THREE.MeshStandardMaterial({
    color: 0xd8d2c7,
    roughness: 0.62,
    metalness: 0.06,
    normalMap: textures.concreteNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
  });
  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.22,
    metalness: 0.88,
    envMapIntensity: 1.35,
  });
  const darkTitaniumMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.32,
    metalness: 0.82,
    envMapIntensity: 1.25,
  });
  const towerGlassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    map: textures.skyscraperAlbedo,
    roughnessMap: textures.skyscraperRoughness,
    emissiveMap: textures.skyscraperEmissive,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.75,
    roughness: 0.75,
    metalness: 0.76,
    envMapIntensity: 1.5,
  });
  const obsGlassMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    map: textures.skyscraperAlbedo,
    roughnessMap: textures.skyscraperRoughness,
    emissiveMap: textures.skyscraperEmissive,
    emissive: new THREE.Color(0xfbbf24),
    emissiveIntensity: 0.9,
    roughness: 0.65,
    metalness: 0.72,
    envMapIntensity: 1.45,
  });
  skyscraperWindowMats.push(towerGlassMat, obsGlassMat);

  const cyanRibMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.4,
    roughness: 0.25,
    metalness: 0.5,
  });
  const coralAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 1.3,
    roughness: 0.25,
    metalness: 0.45,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xff1e42,
    emissiveIntensity: 2.8,
  });
  const poolWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x06b6d4,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.05,
    clearcoat: 1.0,
    normalMap: textures.waterNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
  });

  // -------------------------------------------------------------------------
  // 1. STEPPED GRANITE COLONNADE PODIUM & TWIN REFLECTION POOLS (y = 0 .. 9.5m)
  // -------------------------------------------------------------------------
  const baseSlab = new THREE.Mesh(new THREE.BoxGeometry(22.0, 1.0, 22.0), graniteMat);
  baseSlab.position.y = 0.5;
  baseSlab.receiveShadow = true;
  baseSlab.castShadow = true;
  tower.add(baseSlab);

  const upperTerrace = new THREE.Mesh(new THREE.BoxGeometry(19.4, 1.4, 19.4), travertineMat);
  upperTerrace.position.y = 1.7;
  upperTerrace.receiveShadow = true;
  upperTerrace.castShadow = true;
  tower.add(upperTerrace);

  // Corner Reflection Pools on Granite Plaza
  [
    [-8.0, -8.0],
    [8.0, -8.0],
    [-8.0, 8.0],
    [8.0, 8.0],
  ].forEach(([px, pz]) => {
    const basin = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.34, 3.8), darkTitaniumMat);
    basin.position.set(px, 1.15, pz);
    const pool = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.2, 3.3), poolWaterMat);
    pool.position.set(px, 1.28, pz);
    tower.add(basin, pool);
  });

  // Grand Atrium Hall + Colonnade Piers
  const atriumCore = new THREE.Mesh(new THREE.BoxGeometry(15.2, 7.2, 15.2), towerGlassMat);
  atriumCore.position.y = 5.9;
  atriumCore.castShadow = true;
  atriumCore.receiveShadow = true;
  tower.add(atriumCore);

  const podiumCrown = new THREE.Mesh(new THREE.BoxGeometry(17.8, 1.1, 17.8), darkTitaniumMat);
  podiumCrown.position.y = 9.5;
  podiumCrown.castShadow = true;
  tower.add(podiumCrown);

  const podiumNeon = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.24, 18.0), cyanRibMat);
  podiumNeon.position.y = 10.15;
  tower.add(podiumNeon);

  // Colonnade Columns around All 4 Faces + Porte-Cocheres on East (+X) & South (+Z) Avenue Sides
  const colGeo = new THREE.CylinderGeometry(0.32, 0.38, 7.2, 10);
  [-5.6, -2.8, 0, 2.8, 5.6].forEach((offset) => {
    [-8.15, 8.15].forEach((edge) => {
      const colZ = new THREE.Mesh(colGeo, travertineMat);
      colZ.position.set(offset, 5.8, edge);
      colZ.castShadow = true;

      const colX = new THREE.Mesh(colGeo, travertineMat);
      colX.position.set(edge, 5.8, offset);
      colX.castShadow = true;

      tower.add(colZ, colX);
    });
  });

  // Cantilevered Glass Porte-Cochere Canopies + Illuminated Tower Signage
  const signTex = textures.createSignTexture('FINANCIAL HUB · 86M', 'VICE APEX TOWER', '#38BDF8');
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });
  [
    { px: 0, pz: 9.8, ry: 0 },
    { px: 9.8, pz: 0, ry: Math.PI / 2 },
  ].forEach((ent) => {
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.35, 3.6), darkTitaniumMat);
    canopy.position.set(ent.px, 4.8, ent.pz);
    canopy.rotation.y = ent.ry;
    canopy.castShadow = true;

    const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(8.35, 0.14, 3.72), cyanRibMat);
    canopyTrim.position.set(ent.px, 5.02, ent.pz);
    canopyTrim.rotation.y = ent.ry;

    const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 2.0), signMat);
    signBoard.position.set(
      ent.px + Math.sin(ent.ry) * 1.92,
      6.4,
      ent.pz + Math.cos(ent.ry) * 1.92
    );
    signBoard.rotation.y = ent.ry;

    tower.add(canopy, canopyTrim, signBoard);
  });

  // -------------------------------------------------------------------------
  // 2. LOWER SUPERFRAME TIER (y = 10.2 .. 34.0m) WITH EXTERNAL DIAGRID COLUMNS
  // -------------------------------------------------------------------------
  const lowerShaft = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 9.0, 24.0, 8), towerGlassMat);
  lowerShaft.rotation.y = Math.PI / 8;
  lowerShaft.position.y = 22.2;
  lowerShaft.castShadow = true;
  lowerShaft.receiveShadow = true;
  tower.add(lowerShaft);

  // 4 Heavy Brushed-Steel Corner Mega-Columns & Mechanical Belt Trusses
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const cx = Math.cos(a) * 8.65;
    const cz = Math.sin(a) * 8.65;

    const megaCol = new THREE.Mesh(new THREE.BoxGeometry(1.15, 25.0, 1.15), brushedSteelMat);
    megaCol.position.set(cx, 22.0, cz);
    megaCol.rotation.y = -a;
    megaCol.castShadow = true;
    tower.add(megaCol);

    // Glowing Vertical Light Fin on each Mega-Column
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 24.4, 0.36), cyanRibMat);
    fin.position.set(Math.cos(a) * 9.3, 22.0, Math.sin(a) * 9.3);
    fin.rotation.y = -a;
    tower.add(fin);
  }

  [18.0, 26.0].forEach((beltY) => {
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(8.75, 8.75, 0.85, 8), darkTitaniumMat);
    belt.rotation.y = Math.PI / 8;
    belt.position.y = beltY;
    tower.add(belt);
  });

  // -------------------------------------------------------------------------
  // 3. CANTILEVERED SKY-OBSERVATORY RING & STRUCTURAL V-STRUTS (y = 34 .. 39m)
  // -------------------------------------------------------------------------
  const obsLower = new THREE.Mesh(new THREE.CylinderGeometry(10.8, 8.0, 1.4, 16), darkTitaniumMat);
  obsLower.position.y = 34.8;
  obsLower.castShadow = true;
  const obsDeck = new THREE.Mesh(new THREE.CylinderGeometry(11.1, 10.9, 2.8, 16), obsGlassMat);
  obsDeck.position.y = 36.8;
  obsDeck.castShadow = true;
  const obsRoof = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 11.2, 1.1, 16), brushedSteelMat);
  obsRoof.position.y = 38.7;
  obsRoof.castShadow = true;
  const obsHalo = new THREE.Mesh(new THREE.TorusGeometry(11.15, 0.2, 10, 36), coralAccentMat);
  obsHalo.rotation.x = Math.PI / 2;
  obsHalo.position.y = 36.8;
  tower.add(obsLower, obsDeck, obsRoof, obsHalo);

  // 8 Angled Structural V-Struts supporting the Sky-Observatory overhang
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 4.6, 8), brushedSteelMat);
    strut.position.set(Math.cos(a) * 8.6, 33.2, Math.sin(a) * 8.6);
    strut.rotation.z = Math.cos(a) * 0.44;
    strut.rotation.x = -Math.sin(a) * 0.44;
    tower.add(strut);
  }

  // -------------------------------------------------------------------------
  // 4. MID TAPERED SAPPHIRE SHAFT (y = 39.2 .. 56.5m)
  // -------------------------------------------------------------------------
  const midShaft = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 7.2, 17.5, 8), towerGlassMat);
  midShaft.rotation.y = Math.PI / 8;
  midShaft.position.y = 47.9;
  midShaft.castShadow = true;
  tower.add(midShaft);

  // Vertical Architectural Exoskeleton Fins around Mid Shaft
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.34, 17.5, 0.55), brushedSteelMat);
    rib.position.set(Math.cos(a) * 6.5, 47.9, Math.sin(a) * 6.5);
    rib.rotation.y = -a;
    tower.add(rib);

    if (i % 2 === 0) {
      const glowRib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 17.2, 0.24), cyanRibMat);
      glowRib.position.set(Math.cos(a) * 6.85, 47.9, Math.sin(a) * 6.85);
      glowRib.rotation.y = -a;
      tower.add(glowRib);
    }
  }

  // -------------------------------------------------------------------------
  // 5. UPPER CROWN LANTERN ATRIUM & CANTILEVERED SKY-HELIPAD (y = 56.5 .. 66.5m)
  // -------------------------------------------------------------------------
  const crownCollar = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 5.8, 1.4, 12), darkTitaniumMat);
  crownCollar.position.y = 57.2;
  const lanternDrum = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.4, 8.4, 12), obsGlassMat);
  lanternDrum.position.y = 62.1;
  lanternDrum.castShadow = true;
  const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.7, 1.8, 12), brushedSteelMat);
  crownCap.position.y = 67.1;
  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(5.55, 0.18, 8, 32), cyanRibMat);
  crownRing.rotation.x = Math.PI / 2;
  crownRing.position.y = 58.0;
  tower.add(crownCollar, lanternDrum, crownCap, crownRing);

  // Cantilevered Rooftop Sky-Helipad overhanging East Face at y = 57.6m
  const skyPadGroup = new THREE.Group();
  skyPadGroup.position.set(6.8, 57.6, 0);
  const skyDeck = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.8, 0.45, 24), darkTitaniumMat);
  skyDeck.castShadow = true;
  const skyRing = new THREE.Mesh(
    new THREE.RingGeometry(2.2, 2.6, 24),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
  );
  skyRing.rotation.x = -Math.PI / 2;
  skyRing.position.y = 0.24;
  const hMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const hBarL = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 1.8), hMat);
  hBarL.rotation.x = -Math.PI / 2;
  hBarL.position.set(-0.62, 0.245, 0);
  const hBarR = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 1.8), hMat);
  hBarR.rotation.x = -Math.PI / 2;
  hBarR.position.set(0.62, 0.245, 0);
  const hBarM = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.32), hMat);
  hBarM.rotation.x = -Math.PI / 2;
  hBarM.position.set(0, 0.245, 0);
  const padStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 4.6, 8), brushedSteelMat);
  padStrut.position.set(-1.9, -2.1, 0);
  padStrut.rotation.z = -0.58;
  skyPadGroup.add(skyDeck, skyRing, hBarL, hBarR, hBarM, padStrut);
  tower.add(skyPadGroup);

  // -------------------------------------------------------------------------
  // 6. SOARING 86M TWIN-MAST ARCHITECTURAL SPIRE + AVIATION BEACONS
  // -------------------------------------------------------------------------
  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.4, 5.2, 8), darkTitaniumMat);
  spireBase.position.y = 70.6;
  const mainMast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.65, 13.8, 8), brushedSteelMat);
  mainMast.position.y = 79.1;
  const subMast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.28, 9.5, 8), brushedSteelMat);
  subMast.position.set(-1.15, 74.5, 0.9);
  tower.add(spireBase, mainMast, subMast);

  const spireHalo = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 8, 24), cyanRibMat);
  spireHalo.rotation.x = Math.PI / 2;
  spireHalo.position.y = 73.2;
  tower.add(spireHalo);

  const topBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 12), beaconMat);
  topBeacon.position.y = 86.1;
  const subBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), beaconMat);
  subBeacon.position.set(-1.15, 79.35, 0.9);
  tower.add(topBeacon, subBeacon);

  const update = (elapsed: number, nightFactor = 0.35) => {
    const pulse = Math.sin(elapsed * 2.6) > 0.35 ? 1.0 : 0.22;
    beaconMat.emissiveIntensity = (1.1 + nightFactor * 2.4) * pulse;
    cyanRibMat.emissiveIntensity = 0.65 + nightFactor * 1.45 + Math.sin(elapsed * 1.6) * 0.14;
    coralAccentMat.emissiveIntensity = 0.65 + nightFactor * 1.4 + Math.cos(elapsed * 1.8) * 0.14;
  };

  return { group: tower, update };
}
