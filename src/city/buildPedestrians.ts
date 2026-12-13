import * as THREE from 'three';

export interface PedestrianActor {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  yBase: number;
  speed: number;
  progress: number;
  phaseOffset: number;
  isWalking: boolean;
}

export function buildCityPedestrians(): {
  group: THREE.Group;
  pedestrians: PedestrianActor[];
} {
  const root = new THREE.Group();
  const pedestrians: PedestrianActor[] = [];

  // Shared geometries for fast low-draw-call rendering of crowds
  const headGeo = new THREE.SphereGeometry(0.145, 10, 10);
  const hairGeo = new THREE.SphereGeometry(0.155, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const torsoGeo = new THREE.BoxGeometry(0.36, 0.52, 0.22);
  const legGeo = new THREE.BoxGeometry(0.13, 0.68, 0.14);
  legGeo.translate(0, -0.34, 0);
  const armGeo = new THREE.BoxGeometry(0.1, 0.48, 0.11);
  armGeo.translate(0, -0.24, 0);

  const skinPalette = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xd99b78];
  const shirtPalette = [
    0xf43f5e, 0x38bdf8, 0xf59e0b, 0x10b981, 0xf8fafc, 0x8b5cf6, 0xfb7185, 0x06b6d4,
  ];
  const pantsPalette = [0x1e293b, 0x334155, 0x0f172a, 0xd6d3d1, 0x475569];

  const skinMats = skinPalette.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 }));
  const shirtMats = shirtPalette.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 }));
  const pantsMats = pantsPalette.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78 }));
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });

  const routes: {
    startX: number;
    startZ: number;
    endX: number;
    endZ: number;
    yBase: number;
    speed: number;
    walking: boolean;
  }[] = [
    // Ocean Drive Boardwalk & Coastal Sidewalk Strollers
    { startX: 56.2, startZ: -38, endX: 56.2, endZ: 34, yBase: 0.24, speed: 0.045, walking: true },
    { startX: 57.5, startZ: 32, endX: 57.5, endZ: -34, yBase: 0.24, speed: 0.04, walking: true },
    { startX: 47.2, startZ: -28, endX: 47.2, endZ: -4.5, yBase: 0.16, speed: 0.055, walking: true },
    { startX: 47.4, startZ: 27, endX: 47.4, endZ: 56, yBase: 0.16, speed: 0.05, walking: true },
    { startX: 61.5, startZ: 19.2, endX: 96.0, endZ: 20.6, yBase: 0.56, speed: 0.045, walking: true }, // Pier walkers!
    { startX: 94.0, startZ: 20.8, endX: 60.5, endZ: 19.4, yBase: 0.56, speed: 0.042, walking: true },

    // East Sandy Beach: Shoreline Joggers, Strollers, Lifeguard & Beachgoers
    { startX: 83.2, startZ: -50, endX: 83.2, endZ: 50, yBase: 0.0, speed: 0.032, walking: true },
    { startX: 81.4, startZ: 46, endX: 81.4, endZ: -44, yBase: 0.0, speed: 0.038, walking: true },
    { startX: 73.0, startZ: -46, endX: 74.5, endZ: -12, yBase: 0.0, speed: 0.042, walking: true },
    { startX: 73.5, startZ: 26, endX: 75.5, endZ: 54, yBase: 0.0, speed: 0.04, walking: true },
    { startX: 67.5, startZ: -38, endX: 72.0, endZ: -20, yBase: 0.0, speed: 0.044, walking: true },
    { startX: 69.4, startZ: -10.5, endX: 69.4, endZ: -10.5, yBase: 0.0, speed: 0, walking: false }, // Lifeguard on duty
    { startX: 67.4, startZ: -34.2, endX: 67.4, endZ: -34.2, yBase: 0.0, speed: 0, walking: false },
    { startX: 72.4, startZ: -26.2, endX: 72.4, endZ: -26.2, yBase: 0.0, speed: 0, walking: false },
    { startX: 68.0, startZ: -18.6, endX: 68.0, endZ: -18.6, yBase: 0.0, speed: 0, walking: false },
    { startX: 70.6, startZ: 6.4, endX: 70.6, endZ: 6.4, yBase: 0.0, speed: 0, walking: false },
    { startX: 72.6, startZ: 28.5, endX: 72.6, endZ: 28.5, yBase: 0.0, speed: 0, walking: false },
    { startX: 68.2, startZ: 36.2, endX: 68.2, endZ: 36.2, yBase: 0.0, speed: 0, walking: false },
    { startX: 74.6, startZ: 44.2, endX: 74.6, endZ: 44.2, yBase: 0.0, speed: 0, walking: false },

    // Beach Volleyball Players around Net (x = 76, z = 12.5)
    { startX: 74.0, startZ: 11.2, endX: 74.6, endZ: 12.2, yBase: 0.0, speed: 0.14, walking: true },
    { startX: 74.2, startZ: 14.0, endX: 74.0, endZ: 13.0, yBase: 0.0, speed: 0.12, walking: true },
    { startX: 78.0, startZ: 11.2, endX: 77.4, endZ: 12.2, yBase: 0.0, speed: 0.14, walking: true },
    { startX: 77.8, startZ: 14.0, endX: 78.0, endZ: 13.0, yBase: 0.0, speed: 0.12, walking: true },

    // South Beach Strollers & Sunbathers (behind Cricket Stadium z = 120..132)
    { startX: -36, startZ: 124, endX: 36, endZ: 125, yBase: 0.0, speed: 0.032, walking: true },
    { startX: 30, startZ: 129, endX: -24, endZ: 128, yBase: 0.0, speed: 0.035, walking: true },
    { startX: -12, startZ: 121.5, endX: -12, endZ: 121.5, yBase: 0.0, speed: 0, walking: false },
    { startX: 16, startZ: 122.0, endX: 16, endZ: 122.0, yBase: 0.0, speed: 0, walking: false },

    // Vice Market Shoppers (SE Downtown Quadrant)
    { startX: 10, startZ: 19, endX: 28, endZ: 19, yBase: 0.22, speed: 0.08, walking: true },
    { startX: 27, startZ: 22, endX: 9, endZ: 22, yBase: 0.22, speed: 0.075, walking: true },
    { startX: 14, startZ: 15.5, endX: 14, endZ: 15.5, yBase: 0.22, speed: 0, walking: false },
    { startX: 21, startZ: 24.5, endX: 21, endZ: 24.5, yBase: 0.22, speed: 0, walking: false },
    { startX: 18, startZ: 20.5, endX: 18, endZ: 20.5, yBase: 0.22, speed: 0, walking: false },

    // Downtown Sidewalks & Midtown Crosswalks
    { startX: 33.4, startZ: -28, endX: 33.4, endZ: 28, yBase: 0.16, speed: 0.048, walking: true },
    { startX: -33.4, startZ: 26, endX: -33.4, endZ: -26, yBase: 0.16, speed: 0.044, walking: true },
    { startX: -28, startZ: -33.4, endX: 28, endZ: -33.4, yBase: 0.16, speed: 0.046, walking: true },
    { startX: 26, startZ: 33.4, endX: -26, endZ: 33.4, yBase: 0.16, speed: 0.05, walking: true },
    { startX: -5.2, startZ: -28, endX: -5.2, endZ: 28, yBase: 0.16, speed: 0.044, walking: true },
    { startX: 5.2, startZ: 28, endX: 5.2, endZ: -28, yBase: 0.16, speed: 0.046, walking: true },
    { startX: -28, startZ: 5.2, endX: 28, endZ: 5.2, yBase: 0.16, speed: 0.047, walking: true },
    { startX: -47.2, startZ: 5.5, endX: -47.2, endZ: 33.5, yBase: 0.16, speed: 0.05, walking: true },
    { startX: -19, startZ: 25.2, endX: -19, endZ: 25.2, yBase: 0.18, speed: 0, walking: false }, // Basketball sideline spectator
    { startX: -22, startZ: 47.0, endX: -6.5, endZ: 47.0, yBase: 0.16, speed: 0.055, walking: true }, // Medical Store / Plaza West sidewalk
    { startX: 6.5, startZ: 47.0, endX: 22, endZ: 47.0, yBase: 0.16, speed: 0.055, walking: true }, // Plaza East / Apex Bank sidewalk
    { startX: -42, startZ: 49.5, endX: -52, endZ: 49.5, yBase: 0.18, speed: 0.05, walking: true }, // City Hospital front walkway

    // VCPD Police Precinct, Motor Pool, Donut & Java Diner & Newsstand Frontage
    { startX: -55.0, startZ: -46.8, endX: -24.0, endZ: -46.8, yBase: 0.16, speed: 0.046, walking: true },
    { startX: -26.5, startZ: -47.4, endX: -52.5, endZ: -47.4, yBase: 0.16, speed: 0.042, walking: true },
    { startX: -52.5, startZ: -50.2, endX: -52.5, endZ: -50.2, yBase: 0.16, speed: 0, walking: false }, // Donut & Java cafe guest
    { startX: -24.2, startZ: -48.6, endX: -24.2, endZ: -48.6, yBase: 0.16, speed: 0, walking: false }, // Newsstand browser
  ];

  routes.forEach((r, idx) => {
    const g = new THREE.Group();
    const skinMat = skinMats[idx % skinMats.length];
    const shirtMat = shirtMats[(idx * 3) % shirtMats.length];
    const pantsMat = pantsMats[(idx * 2) % pantsMats.length];

    const leftLeg = new THREE.Mesh(legGeo, pantsMat);
    leftLeg.position.set(-0.09, 0.68, 0);
    const rightLeg = new THREE.Mesh(legGeo, pantsMat);
    rightLeg.position.set(0.09, 0.68, 0);

    const torso = new THREE.Mesh(torsoGeo, shirtMat);
    torso.position.set(0, 0.94, 0);
    torso.castShadow = true;

    const leftArm = new THREE.Mesh(armGeo, skinMat);
    leftArm.position.set(-0.24, 1.15, 0);
    const rightArm = new THREE.Mesh(armGeo, skinMat);
    rightArm.position.set(0.24, 1.15, 0);

    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.set(0, 1.35, 0);
    const hair = new THREE.Mesh(hairGeo, hairMat);
    hair.position.set(0, 1.38, -0.01);

    g.add(leftLeg, rightLeg, torso, leftArm, rightArm, head, hair);
    g.position.set(r.startX, r.yBase, r.startZ);
    if (!r.walking) {
      g.rotation.y = (idx * 1.3) % (Math.PI * 2);
    }

    root.add(g);
    pedestrians.push({
      group: g,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      startX: r.startX,
      startZ: r.startZ,
      endX: r.endX,
      endZ: r.endZ,
      yBase: r.yBase,
      speed: r.speed,
      progress: (idx * 0.19) % 1,
      phaseOffset: idx * 0.9,
      isWalking: r.walking,
    });
  });

  return { group: root, pedestrians };
}
