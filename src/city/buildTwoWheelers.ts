import * as THREE from 'three';
import { CityColliderRegistry } from './cityColliders';

export type TwoWheelerKind = 'bicycle' | 'sportbike' | 'scooter';

export interface MovingTwoWheeler {
  group: THREE.Group;
  kind: TwoWheelerKind;
  wheels: THREE.Group[];
  leftLeg?: THREE.Mesh;
  rightLeg?: THREE.Mesh;
  mode: 'loop' | 'patrol';
  laneHalf?: number;
  direction?: 1 | -1;
  loopProgress: number;
  startX?: number;
  startZ?: number;
  endX?: number;
  endZ?: number;
  yBase: number;
  speed: number;
}

function buildWheelMesh(radius: number, thickness: number, spokes = 4): THREE.Group {
  const wg = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.25 });

  const tire = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 8, 18), tireMat);
  tire.rotation.y = Math.PI / 2;
  tire.castShadow = true;
  wg.add(tire);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, thickness * 1.4, 8), rimMat);
  hub.rotation.z = Math.PI / 2;
  wg.add(hub);

  for (let s = 0; s < spokes; s += 1) {
    const spoke = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, radius * 1.9, 6),
      rimMat
    );
    spoke.rotation.x = (s / spokes) * Math.PI;
    wg.add(spoke);
  }
  return wg;
}

function buildTwoWheelerRig(
  kind: TwoWheelerKind,
  bodyColor: number,
  withRider: boolean
): {
  group: THREE.Group;
  wheels: THREE.Group[];
  leftLeg?: THREE.Mesh;
  rightLeg?: THREE.Mesh;
} {
  const root = new THREE.Group();
  const wheels: THREE.Group[] = [];

  const frameMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    roughness: 0.24,
    metalness: 0.55,
    clearcoat: 0.9,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.75 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.9 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.78 });

  let leftLeg: THREE.Mesh | undefined;
  let rightLeg: THREE.Mesh | undefined;

  if (kind === 'bicycle') {
    const fWheel = buildWheelMesh(0.32, 0.04, 4);
    fWheel.position.set(0, 0.36, 0.56);
    const rWheel = buildWheelMesh(0.32, 0.04, 4);
    rWheel.position.set(0, 0.36, -0.54);
    wheels.push(fWheel, rWheel);
    root.add(fWheel, rWheel);

    // Diamond bicycle frame tubes
    const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 6), frameMat);
    topTube.rotation.x = Math.PI / 2;
    topTube.position.set(0, 0.78, 0.05);

    const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.7, 6), frameMat);
    downTube.rotation.x = 0.85;
    downTube.position.set(0, 0.56, 0.14);

    const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.52, 6), frameMat);
    seatTube.rotation.x = -0.22;
    seatTube.position.set(0, 0.62, -0.18);

    const headFork = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.58, 6), frameMat);
    headFork.rotation.x = -0.24;
    headFork.position.set(0, 0.66, 0.44);

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 6), chromeMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 0.95, 0.36);

    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.28), seatMat);
    saddle.position.set(0, 0.9, -0.24);

    root.add(topTube, downTube, seatTube, headFork, handlebar, saddle);

    if (withRider) {
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xd99b78, roughness: 0.65 });
      const jerseyMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 });
      const shortsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75 });
      const helmetMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 });

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.2), jerseyMat);
      torso.position.set(0, 1.14, -0.08);
      torso.rotation.x = 0.38;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), skinMat);
      head.position.set(0, 1.42, 0.06);
      const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
        helmetMat
      );
      helmet.position.set(0, 1.44, 0.06);

      const legGeo = new THREE.BoxGeometry(0.11, 0.48, 0.11);
      legGeo.translate(0, -0.22, 0);
      leftLeg = new THREE.Mesh(legGeo, shortsMat);
      leftLeg.position.set(-0.1, 0.92, -0.22);
      rightLeg = new THREE.Mesh(legGeo, shortsMat);
      rightLeg.position.set(0.1, 0.92, -0.22);

      const armGeo = new THREE.BoxGeometry(0.08, 0.42, 0.08);
      armGeo.translate(0, -0.2, 0);
      const lArm = new THREE.Mesh(armGeo, skinMat);
      lArm.position.set(-0.18, 1.24, 0.02);
      lArm.rotation.x = -0.95;
      const rArm = new THREE.Mesh(armGeo, skinMat);
      rArm.position.set(0.18, 1.24, 0.02);
      rArm.rotation.x = -0.95;

      root.add(torso, head, helmet, leftLeg, rightLeg, lArm, rArm);
    }
  } else if (kind === 'sportbike') {
    const fWheel = buildWheelMesh(0.3, 0.08, 5);
    fWheel.position.set(0, 0.38, 0.72);
    const rWheel = buildWheelMesh(0.3, 0.095, 5);
    rWheel.position.set(0, 0.38, -0.68);
    wheels.push(fWheel, rWheel);
    root.add(fWheel, rWheel);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 1.1), darkMetalMat);
    chassis.position.set(0, 0.56, 0.02);
    chassis.castShadow = true;

    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.58), frameMat);
    tank.position.set(0, 0.82, 0.14);
    tank.rotation.x = -0.15;
    tank.castShadow = true;

    const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.48), frameMat);
    fairing.position.set(0, 0.84, 0.54);
    fairing.rotation.x = 0.25;

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.22, 0.22),
      new THREE.MeshPhysicalMaterial({ color: 0x090d16, roughness: 0.08, clearcoat: 1 })
    );
    visor.position.set(0, 1.06, 0.56);
    visor.rotation.x = -0.4;

    const headlight = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.1, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 1.8 })
    );
    headlight.position.set(0, 0.84, 0.78);

    const taillight = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.08, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xff2a4b, emissive: 0xff2a4b, emissiveIntensity: 1.8 })
    );
    taillight.position.set(0, 0.78, -0.78);

    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.62), seatMat);
    saddle.position.set(0, 0.8, -0.34);

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.7, 8), chromeMat);
    exhaust.rotation.x = Math.PI / 2 - 0.18;
    exhaust.position.set(0.2, 0.46, -0.5);

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 6), chromeMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 0.98, 0.44);

    root.add(chassis, tank, fairing, visor, headlight, taillight, saddle, exhaust, handlebar);

    if (withRider) {
      const jacketMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45 });
      const jeansMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.75 });
      const helmetMat = new THREE.MeshPhysicalMaterial({ color: bodyColor, roughness: 0.15, clearcoat: 1 });

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.24), jacketMat);
      torso.position.set(0, 1.1, -0.14);
      torso.rotation.x = 0.45;
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), helmetMat);
      helmet.position.set(0, 1.4, 0.04);

      const legGeo = new THREE.BoxGeometry(0.13, 0.44, 0.14);
      const lLeg = new THREE.Mesh(legGeo, jeansMat);
      lLeg.position.set(-0.18, 0.68, -0.2);
      lLeg.rotation.x = -0.55;
      const rLeg = new THREE.Mesh(legGeo, jeansMat);
      rLeg.position.set(0.18, 0.68, -0.2);
      rLeg.rotation.x = -0.55;

      const armGeo = new THREE.BoxGeometry(0.1, 0.44, 0.1);
      const lArm = new THREE.Mesh(armGeo, jacketMat);
      lArm.position.set(-0.22, 1.06, 0.16);
      lArm.rotation.x = -1.1;
      const rArm = new THREE.Mesh(armGeo, jacketMat);
      rArm.position.set(0.22, 1.06, 0.16);
      rArm.rotation.x = -1.1;

      root.add(torso, helmet, lLeg, rLeg, lArm, rArm);
    }
  } else {
    // Coastal Vespa-Style Scooter
    const fWheel = buildWheelMesh(0.24, 0.075, 4);
    fWheel.position.set(0, 0.31, 0.58);
    const rWheel = buildWheelMesh(0.24, 0.075, 4);
    rWheel.position.set(0, 0.31, -0.52);
    wheels.push(fWheel, rWheel);
    root.add(fWheel, rWheel);

    const floorboard = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.72), darkMetalMat);
    floorboard.position.set(0, 0.36, 0.04);

    const rearPod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.65), frameMat);
    rearPod.position.set(0, 0.56, -0.4);
    rearPod.castShadow = true;

    const frontApron = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.68, 0.2), frameMat);
    frontApron.position.set(0, 0.68, 0.48);
    frontApron.rotation.x = -0.18;

    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.56), seatMat);
    saddle.position.set(0, 0.82, -0.35);

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 6), chromeMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 1.04, 0.42);

    const lamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.1, 10),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfef08a, emissiveIntensity: 1.5 })
    );
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(0, 0.96, 0.54);

    root.add(floorboard, rearPod, frontApron, saddle, handlebar, lamp);

    if (withRider) {
      const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
      const pantsMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
      const helmetMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 });

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.46, 0.22), shirtMat);
      torso.position.set(0, 1.12, -0.25);
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), helmetMat);
      helmet.position.set(0, 1.48, -0.22);

      const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.14), pantsMat);
      lLeg.position.set(-0.12, 0.66, -0.02);
      lLeg.rotation.x = -0.45;
      const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.14), pantsMat);
      rLeg.position.set(0.12, 0.66, -0.02);
      rLeg.rotation.x = -0.45;

      const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.42, 0.09), shirtMat);
      lArm.position.set(-0.2, 1.12, 0.06);
      lArm.rotation.x = -1.15;
      const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.42, 0.09), shirtMat);
      rArm.position.set(0.2, 1.12, 0.06);
      rArm.rotation.x = -1.15;

      root.add(torso, helmet, lLeg, rLeg, lArm, rArm);
    }
  }

  return { group: root, wheels, leftLeg, rightLeg };
}

/**
 * Adds moving 2-wheelers (sportbikes, coastal scooters, and pedaling bicycles)
 * plus parked bikes & motorcycles outside shops, boardwalk, and stadiums.
 */
export function buildCityTwoWheelers(colliders: CityColliderRegistry): {
  group: THREE.Group;
  twoWheelers: MovingTwoWheeler[];
} {
  const root = new THREE.Group();
  const twoWheelers: MovingTwoWheeler[] = [];

  // 1. Moving Bicycles & 2-Wheelers
  const movingSpecs: {
    kind: TwoWheelerKind;
    color: number;
    mode: 'loop' | 'patrol';
    laneHalf?: number;
    direction?: 1 | -1;
    progress: number;
    startX?: number;
    startZ?: number;
    endX?: number;
    endZ?: number;
    yBase: number;
    speed: number;
  }[] = [
    // Fast Sportbikes & Scooters weaving along Traffic Lanes (cleanly clear of player lane 43.0 and parking bays ±46.8)
    { kind: 'sportbike', color: 0xef4444, mode: 'loop', laneHalf: 40.6, direction: 1, progress: 0.14, yBase: 0.02, speed: 0.032 },
    { kind: 'sportbike', color: 0x38bdf8, mode: 'loop', laneHalf: 34.8, direction: -1, progress: 0.48, yBase: 0.02, speed: 0.032 },
    { kind: 'scooter', color: 0xf59e0b, mode: 'loop', laneHalf: 40.6, direction: 1, progress: 0.68, yBase: 0.02, speed: 0.025 },
    { kind: 'scooter', color: 0x10b981, mode: 'loop', laneHalf: 34.8, direction: -1, progress: 0.85, yBase: 0.02, speed: 0.026 },

    // Pedaling Bicycles along Ocean Boardwalk & West Hospital/Park Collector Road
    { kind: 'bicycle', color: 0x06b6d4, mode: 'patrol', startX: 55.4, startZ: -44, endX: 55.4, endZ: -6, yBase: 0.24, progress: 0.2, speed: 0.14 },
    { kind: 'bicycle', color: 0xf43f5e, mode: 'patrol', startX: 55.4, startZ: 9, endX: 55.4, endZ: 48, yBase: 0.24, progress: 0.5, speed: 0.13 },
    { kind: 'bicycle', color: 0xfbbf24, mode: 'patrol', startX: -60.2, startZ: -34, endX: -60.2, endZ: 98, yBase: 0.02, progress: 0.3, speed: 0.085 },
    { kind: 'scooter', color: 0xec4899, mode: 'patrol', startX: -63.8, startZ: 96, endX: -63.8, endZ: -30, yBase: 0.02, progress: 0.7, speed: 0.12 },
  ];

  movingSpecs.forEach((spec) => {
    const built = buildTwoWheelerRig(spec.kind, spec.color, true);
    root.add(built.group);
    twoWheelers.push({
      group: built.group,
      kind: spec.kind,
      wheels: built.wheels,
      leftLeg: built.leftLeg,
      rightLeg: built.rightLeg,
      mode: spec.mode,
      laneHalf: spec.laneHalf,
      direction: spec.direction,
      loopProgress: spec.progress,
      startX: spec.startX,
      startZ: spec.startZ,
      endX: spec.endX,
      endZ: spec.endZ,
      yBase: spec.yBase,
      speed: spec.speed,
    });
  });

  // 2. Parked Bicycles & 2-Wheelers outside Shops, Market, Medical Store, Cafe & Stadiums
  const parkedSpecs: {
    kind: TwoWheelerKind;
    color: number;
    x: number;
    y: number;
    z: number;
    rotY: number;
  }[] = [
    { kind: 'bicycle', color: 0x38bdf8, x: -20.5, y: 0.16, z: 47.6, rotY: 0.5 }, // Outside Medical Store
    { kind: 'bicycle', color: 0x10b981, x: -19.2, y: 0.16, z: 47.6, rotY: 0.35 },
    { kind: 'scooter', color: 0xf43f5e, x: 12.2, y: 0.16, z: 47.8, rotY: -0.4 }, // Outside Apex Bank
    { kind: 'sportbike', color: 0xf97316, x: 46.8, y: 0.16, z: 31.2, rotY: -1.1 }, // Outside Boardwalk Cafe
    { kind: 'bicycle', color: 0xfbbf24, x: 46.8, y: 0.16, z: 36.6, rotY: -1.3 },
    { kind: 'scooter', color: 0x06b6d4, x: 28.5, y: 0.16, z: 12.0, rotY: 0.9 }, // Vice Market
    { kind: 'bicycle', color: 0xe11d48, x: -9.5, y: 0.18, z: 24.5, rotY: 1.5 }, // Civic Basketball Court
    { kind: 'sportbike', color: 0x1e293b, x: -57.2, y: 0.08, z: 66.0, rotY: 1.4 }, // Football Stadium East Gate
    { kind: 'scooter', color: 0x8b5cf6, x: 10.0, y: 0.16, z: -48.6, rotY: 0.2 }, // Mountain View Campus
    { kind: 'bicycle', color: 0x22c55e, x: 54.2, y: 0.24, z: 22.8, rotY: -0.8 }, // Pier Entrance
  ];

  parkedSpecs.forEach((p) => {
    const built = buildTwoWheelerRig(p.kind, p.color, false);
    built.group.position.set(p.x, p.y, p.z);
    built.group.rotation.y = p.rotY;
    root.add(built.group);
    colliders.addCircle(p.x, p.z, 0.72);
  });

  return { group: root, twoWheelers };
}
