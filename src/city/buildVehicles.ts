import * as THREE from 'three';
import { CityTexturePack } from './cityTextures';

export type TrafficVehicleKind = 'sedan' | 'suv' | 'pickup' | 'coupe';

export interface BuiltTrafficVehicle {
  group: THREE.Group;
  wheels: THREE.Group[];
}

export interface SportsCarRig {
  group: THREE.Group;
  wheels: THREE.Group[];
  frontWheelPivots: THREE.Group[];
  driverSeatAnchor: THREE.Object3D;
  headlights: THREE.Mesh[];
  headlightMat: THREE.MeshStandardMaterial;
  headlightBeamMat: THREE.MeshBasicMaterial;
  frontSpotLight: THREE.SpotLight;
}

function makeWheelAssembly(
  radius: number,
  width: number,
  tireMat: THREE.Material,
  chromeMat: THREE.Material,
  caliperMat: THREE.Material,
  spokeMat: THREE.Material
): THREE.Group {
  const spinGroup = new THREE.Group();

  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 22);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  spinGroup.add(tire);

  const rimGeo = new THREE.CylinderGeometry(radius * 0.64, radius * 0.64, width + 0.015, 14);
  rimGeo.rotateZ(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, chromeMat);
  spinGroup.add(rim);

  const spoke1 = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.025, radius * 1.12, 0.045),
    spokeMat
  );
  const spoke2 = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.025, 0.045, radius * 1.12),
    spokeMat
  );
  const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.09), caliperMat);
  caliper.position.set(0, 0.06, -0.09);
  spinGroup.add(spoke1, spoke2, caliper);

  return spinGroup;
}

/**
 * Hero Player Convertible GT Supercar
 */
export function buildSportsCarGroup(textures: CityTexturePack): SportsCarRig {
  const group = new THREE.Group();
  const wheels: THREE.Group[] = [];
  const frontWheelPivots: THREE.Group[] = [];
  const headlights: THREE.Mesh[] = [];

  const bodyPaintMat = new THREE.MeshPhysicalMaterial({
    color: 0xe11d48,
    metalness: 0.78,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const carbonTrimMat = new THREE.MeshStandardMaterial({
    color: 0x11131a,
    roughness: 0.42,
    metalness: 0.45,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.12,
    metalness: 0.96,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.3,
    metalness: 0.6,
  });
  const cabinGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.06,
    metalness: 0.2,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.72,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.86, metalness: 0.04 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 1.8,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xff2a55,
    emissive: 0xff2a55,
    emissiveIntensity: 1.8,
  });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 5.6),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const floorChassis = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.14, 4.46), carbonTrimMat);
  floorChassis.position.set(0, 0.25, 0.02);
  floorChassis.castShadow = true;
  group.add(floorChassis);

  const profile = new THREE.Shape();
  profile.moveTo(-2.15, 0.25);
  profile.lineTo(2.15, 0.25);
  profile.lineTo(2.2, 0.58);
  profile.lineTo(1.25, 0.84);
  profile.lineTo(0.45, 0.92);
  profile.lineTo(-0.85, 0.92);
  profile.lineTo(-2.06, 0.88);
  profile.lineTo(-2.18, 0.55);
  profile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 1.84,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  bodyGeo.rotateY(-Math.PI / 2);
  bodyGeo.translate(0.92, 0, 0);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyPaintMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  [-1.02, 1.02].forEach((mx) => {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.14), bodyPaintMat);
    mirror.position.set(mx, 0.96, 0.52);
    group.add(mirror);
  });

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.44, 0.07), cabinGlassMat);
  windshield.position.set(0, 1.06, 0.68);
  windshield.rotation.x = -0.62;
  group.add(windshield);

  const rollBar = new THREE.Mesh(
    new THREE.TorusGeometry(0.54, 0.045, 8, 24, Math.PI),
    carbonTrimMat
  );
  rollBar.position.set(0, 0.96, -0.58);
  group.add(rollBar);

  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.06, 0.34), carbonTrimMat);
  wing.position.set(0, 1.12, -1.96);
  wing.castShadow = true;
  group.add(wing);

  [-0.56, 0.56].forEach((sx) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.16), carbonTrimMat);
    strut.position.set(sx, 0.98, -1.94);
    group.add(strut);

    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 12), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(sx * 0.9, 0.31, -2.22);
    group.add(pipe);
  });

  const headlightBeamMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const beamGeo = new THREE.ConeGeometry(1.75, 11.5, 16, 1, true);
  beamGeo.translate(0, -5.75, 0);
  beamGeo.rotateX(-Math.PI / 2);

  [-0.66, 0.66].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.08), headlightMat);
    hl.position.set(hx, 0.58, 2.22);
    group.add(hl);
    headlights.push(hl);

    const beam = new THREE.Mesh(beamGeo, headlightBeamMat);
    beam.position.set(hx, 0.56, 2.24);
    beam.rotation.x = 0.06;
    group.add(beam);
  });

  const frontSpotLight = new THREE.SpotLight(0xfef3c7, 0.0, 42, Math.PI * 0.24, 0.55, 1.4);
  frontSpotLight.position.set(0, 0.72, 2.2);
  frontSpotLight.target.position.set(0, 0.0, 16.0);
  group.add(frontSpotLight, frontSpotLight.target);

  const rearBar = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.09, 0.06), taillightMat);
  rearBar.position.set(0, 0.72, -2.18);
  group.add(rearBar);

  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.52, 0.12), carbonTrimMat);
  seatBack.position.set(-0.34, 0.9, -0.35);
  seatBack.rotation.x = -0.18;
  group.add(seatBack);

  const steeringRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 20), carbonTrimMat);
  steeringRim.position.set(-0.34, 0.96, 0.34);
  steeringRim.rotation.x = -0.4;
  group.add(steeringRim);

  const driverSeatAnchor = new THREE.Object3D();
  driverSeatAnchor.position.set(-0.34, 0.36, -0.05);
  group.add(driverSeatAnchor);

  const wheelPositions: { pos: [number, number, number]; isFront: boolean }[] = [
    { pos: [-0.95, 0.36, 1.38], isFront: true },
    { pos: [0.95, 0.36, 1.38], isFront: true },
    { pos: [-0.95, 0.36, -1.38], isFront: false },
    { pos: [0.95, 0.36, -1.38], isFront: false },
  ];

  wheelPositions.forEach(({ pos, isFront }) => {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(...pos);
    const spinGroup = makeWheelAssembly(0.36, 0.28, tireMat, chromeMat, caliperMat, carbonTrimMat);
    steerPivot.add(spinGroup);
    group.add(steerPivot);

    wheels.push(spinGroup);
    if (isFront) frontWheelPivots.push(steerPivot);
  });

  return {
    group,
    wheels,
    frontWheelPivots,
    driverSeatAnchor,
    headlights,
    headlightMat,
    headlightBeamMat,
    frontSpotLight,
  };
}

/**
 * Multi-Archetype Realistic City Traffic Cars (Sedan, Luxury SUV, Coastal Pickup, Fastback Coupe)
 */
export function buildRealisticTrafficVehicle(
  kind: TrafficVehicleKind,
  colorHex: number,
  textures: CityTexturePack
): BuiltTrafficVehicle {
  const group = new THREE.Group();
  const wheels: THREE.Group[] = [];

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    metalness: 0.68,
    roughness: 0.22,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x11131a, roughness: 0.45, metalness: 0.4 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.06,
    metalness: 0.35,
    clearcoat: 1.0,
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.94 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 1.4,
  });
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.4,
  });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 5.2),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.58,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  group.add(shadow);

  let wheelbaseZ = 1.32;
  let trackX = 0.9;
  let wheelRadius = 0.34;
  let wheelWidth = 0.24;
  let frontZ = 2.1;
  let rearZ = -2.1;

  if (kind === 'suv') {
    wheelbaseZ = 1.42;
    trackX = 0.96;
    wheelRadius = 0.41;
    wheelWidth = 0.28;
    frontZ = 2.25;
    rearZ = -2.25;

    const under = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.18, 4.46), trimMat);
    under.position.y = 0.34;
    group.add(under);

    const profile = new THREE.Shape();
    profile.moveTo(-2.2, 0.36);
    profile.lineTo(2.2, 0.36);
    profile.lineTo(2.24, 0.95);
    profile.lineTo(1.25, 1.06);
    profile.lineTo(0.7, 1.62);
    profile.lineTo(-1.85, 1.62);
    profile.lineTo(-2.2, 1.02);
    profile.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(profile, {
      depth: 1.78,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    bodyGeo.rotateY(-Math.PI / 2);
    bodyGeo.translate(0.89, 0, 0);
    const body = new THREE.Mesh(bodyGeo, paintMat);
    body.castShadow = true;
    group.add(body);

    const cabinGlass = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.46, 2.35), glassMat);
    cabinGlass.position.set(0, 1.32, -0.45);
    group.add(cabinGlass);

    // Roof rails + Rear mounted spare tire
    [-0.72, 0.72].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 2.2), chromeMat);
      rail.position.set(rx, 1.7, -0.55);
      group.add(rail);
    });
    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 18), tireMat);
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0, 0.96, -2.34);
    group.add(spare);
  } else if (kind === 'pickup') {
    wheelbaseZ = 1.48;
    trackX = 0.96;
    wheelRadius = 0.39;
    wheelWidth = 0.27;
    frontZ = 2.32;
    rearZ = -2.32;

    const under = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.18, 4.6), trimMat);
    under.position.y = 0.34;
    group.add(under);

    const profile = new THREE.Shape();
    profile.moveTo(-2.28, 0.35);
    profile.lineTo(2.28, 0.35);
    profile.lineTo(2.3, 0.92);
    profile.lineTo(1.2, 1.0);
    profile.lineTo(0.75, 1.56);
    profile.lineTo(-0.35, 1.56);
    profile.lineTo(-0.45, 0.98);
    profile.lineTo(-2.26, 0.98);
    profile.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(profile, {
      depth: 1.76,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    bodyGeo.rotateY(-Math.PI / 2);
    bodyGeo.translate(0.88, 0, 0);
    const body = new THREE.Mesh(bodyGeo, paintMat);
    body.castShadow = true;
    group.add(body);

    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.44, 0.98), glassMat);
    cabGlass.position.set(0, 1.28, 0.22);
    group.add(cabGlass);

    const cargoBed = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 1.58), trimMat);
    cargoBed.position.set(0, 0.95, -1.38);
    group.add(cargoBed);

    const chromeBumper = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.14, 0.12), chromeMat);
    chromeBumper.position.set(0, 0.42, 2.32);
    group.add(chromeBumper);
  } else if (kind === 'coupe') {
    wheelbaseZ = 1.35;
    trackX = 0.91;
    wheelRadius = 0.34;
    wheelWidth = 0.25;
    frontZ = 2.18;
    rearZ = -2.14;

    const profile = new THREE.Shape();
    profile.moveTo(-2.12, 0.24);
    profile.lineTo(2.12, 0.24);
    profile.lineTo(2.16, 0.62);
    profile.lineTo(1.15, 0.85);
    profile.lineTo(0.4, 1.24);
    profile.lineTo(-0.95, 1.24);
    profile.lineTo(-2.05, 0.88);
    profile.lineTo(-2.12, 0.56);
    profile.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(profile, {
      depth: 1.72,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    bodyGeo.rotateY(-Math.PI / 2);
    bodyGeo.translate(0.86, 0, 0);
    const body = new THREE.Mesh(bodyGeo, paintMat);
    body.castShadow = true;
    group.add(body);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.35, 1.48), glassMat);
    glass.position.set(0, 1.03, -0.22);
    group.add(glass);

    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.06, 0.24), trimMat);
    spoiler.position.set(0, 1.0, -1.92);
    group.add(spoiler);
  } else {
    // Executive 4-Door Sedan
    const under = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.12, 4.18), trimMat);
    under.position.y = 0.24;
    group.add(under);

    const profile = new THREE.Shape();
    profile.moveTo(-2.05, 0.26);
    profile.lineTo(2.05, 0.26);
    profile.lineTo(2.08, 0.68);
    profile.lineTo(1.12, 0.86);
    profile.lineTo(0.45, 1.32);
    profile.lineTo(-1.02, 1.32);
    profile.lineTo(-1.92, 0.92);
    profile.lineTo(-2.06, 0.62);
    profile.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(profile, {
      depth: 1.68,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    bodyGeo.rotateY(-Math.PI / 2);
    bodyGeo.translate(0.84, 0, 0);
    const body = new THREE.Mesh(bodyGeo, paintMat);
    body.castShadow = true;
    group.add(body);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.38, 1.72), glassMat);
    glass.position.set(0, 1.08, -0.25);
    group.add(glass);
  }

  // Side mirrors + Grille + Headlights + Taillights
  [-0.96, 0.96].forEach((mx) => {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.12), paintMat);
    mirror.position.set(mx, 0.94, 0.42);
    group.add(mirror);
  });

  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.2, 0.06), trimMat);
  grille.position.set(0, 0.56, frontZ);
  group.add(grille);

  [-0.64, 0.64].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.07), hlMat);
    hl.position.set(hx, 0.64, frontZ);
    group.add(hl);
  });

  const rearLights = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.1, 0.07), tlMat);
  rearLights.position.set(0, 0.68, rearZ);
  group.add(rearLights);

  // 4 Realistic Alloy Wheels
  [
    [-trackX, wheelRadius, wheelbaseZ],
    [trackX, wheelRadius, wheelbaseZ],
    [-trackX, wheelRadius, -wheelbaseZ],
    [trackX, wheelRadius, -wheelbaseZ],
  ].forEach(([wx, wy, wz]) => {
    const wheelGroup = makeWheelAssembly(
      wheelRadius,
      wheelWidth,
      tireMat,
      chromeMat,
      caliperMat,
      trimMat
    );
    wheelGroup.position.set(wx, wy, wz);
    group.add(wheelGroup);
    wheels.push(wheelGroup);
  });

  return { group, wheels };
}
