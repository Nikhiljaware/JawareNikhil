import * as THREE from 'three';
import { ProceduralTexturePack } from './proceduralTextures';

export interface ExplodablePart {
  mesh: THREE.Object3D;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
}

export interface StationBuildResult {
  group: THREE.Group;
  hitBox: THREE.Mesh;
  explodableParts: ExplodablePart[];
  animatedNodes: {
    orbitRing?: THREE.Object3D;
    shuttle?: THREE.Object3D;
    shuttleCurve?: THREE.CatmullRomCurve3;
    eqBars?: THREE.Mesh[];
    dial?: THREE.Object3D;
  };
}

function registerExplodable(
  list: ExplodablePart[],
  mesh: THREE.Object3D,
  offsetX: number,
  offsetY: number,
  offsetZ: number
) {
  list.push({
    mesh,
    basePos: mesh.position.clone(),
    explodeOffset: new THREE.Vector3(offsetX, offsetY, offsetZ),
  });
}

function makeBeveledSlab(width: number, depth: number, height: number, bevel = 0.06): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hd = depth / 2;
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return geo;
}

export function createCentralWorkbench(textures: ProceduralTexturePack): {
  group: THREE.Group;
  explodableParts: ExplodablePart[];
  gantryPivot: THREE.Group;
  coreRing: THREE.Mesh;
  perimeterInstanced: THREE.InstancedMesh;
} {
  const group = new THREE.Group();
  const explodableParts: ExplodablePart[] = [];

  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x1b202b,
    roughness: 0.55,
    metalness: 0.25,
  });
  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0xd4d8e0,
    roughness: 0.22,
    metalness: 0.88,
  });
  const cobaltMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.3,
    metalness: 0.45,
  });
  const glassCoreMat = new THREE.MeshPhysicalMaterial({
    color: 0x60a5fa,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.85,
  });

  // 1. Primary Octagonal Architectural Plinth (grounded at y = 0)
  const plinthGeo = new THREE.CylinderGeometry(2.35, 2.55, 0.36, 8);
  const plinth = new THREE.Mesh(plinthGeo, slateMat);
  plinth.position.y = 0.18;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);
  registerExplodable(explodableParts, plinth, 0, -0.2, 0);

  // 2. Machined Aluminum Turntable Deck (offset >= 0.02 above plinth)
  const deckGeo = new THREE.CylinderGeometry(1.95, 2.02, 0.14, 32);
  const deck = new THREE.Mesh(deckGeo, aluminumMat);
  deck.position.y = 0.44;
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);
  registerExplodable(explodableParts, deck, 0, 0.35, 0);

  // 3. Recessed Grid Decal Ring (polygonOffset to prevent Z-fighting)
  const decalMat = new THREE.MeshStandardMaterial({
    map: textures.gridFloor,
    roughness: 0.7,
    metalness: 0.1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const decalGeo = new THREE.CylinderGeometry(1.75, 1.75, 0.02, 32);
  const decalMesh = new THREE.Mesh(decalGeo, decalMat);
  decalMesh.position.y = 0.52;
  decalMesh.receiveShadow = true;
  group.add(decalMesh);
  registerExplodable(explodableParts, decalMesh, 0, 0.55, 0);

  // 4. Precision Orbital Guide Ring
  const ringGeo = new THREE.TorusGeometry(1.38, 0.055, 16, 64);
  const coreRing = new THREE.Mesh(ringGeo, cobaltMat);
  coreRing.rotation.x = Math.PI / 2;
  coreRing.position.y = 0.78;
  coreRing.castShadow = true;
  group.add(coreRing);
  registerExplodable(explodableParts, coreRing, 0, 0.95, 0);

  // 5. Central Architectural Monolith Core
  const coreGeo = makeBeveledSlab(0.92, 0.92, 1.35, 0.06);
  const coreMesh = new THREE.Mesh(coreGeo, slateMat);
  coreMesh.position.y = 0.53;
  coreMesh.castShadow = true;
  group.add(coreMesh);
  registerExplodable(explodableParts, coreMesh, 0, 1.3, 0);

  // 6. Crystalline Optical Core Crown
  const crownGeo = new THREE.OctahedronGeometry(0.42, 0);
  const crownMesh = new THREE.Mesh(crownGeo, glassCoreMat);
  crownMesh.position.y = 2.38;
  crownMesh.castShadow = true;
  group.add(crownMesh);
  registerExplodable(explodableParts, crownMesh, 0, 2.0, 0);

  // 7. Articulated Gantry Crane Arm (Rotating Multi-part Sub-Assembly)
  const gantryPivot = new THREE.Group();
  gantryPivot.position.set(0, 0.54, 0);

  const mastGeo = new THREE.CylinderGeometry(0.09, 0.12, 1.9, 12);
  const mast = new THREE.Mesh(mastGeo, aluminumMat);
  mast.position.set(-1.35, 0.95, 0);
  mast.castShadow = true;
  gantryPivot.add(mast);

  const boomCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.35, 1.85, 0),
    new THREE.Vector3(-0.6, 2.2, 0),
    new THREE.Vector3(0.15, 2.05, 0),
  ]);
  const boomGeo = new THREE.TubeGeometry(boomCurve, 20, 0.06, 10, false);
  const boom = new THREE.Mesh(boomGeo, cobaltMat);
  boom.castShadow = true;
  gantryPivot.add(boom);

  const headGeo = new THREE.BoxGeometry(0.28, 0.14, 0.28);
  const head = new THREE.Mesh(headGeo, slateMat);
  head.position.set(0.15, 1.98, 0);
  gantryPivot.add(head);

  group.add(gantryPivot);
  registerExplodable(explodableParts, gantryPivot, -0.8, 1.1, 0);

  // 8. Soft Ground Contact Shadow Plane
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 6.4),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.01;
  group.add(shadowPlane);

  // 9. Instanced Perimeter Coordinate Pylons (120 nodes around horizon)
  const pylonGeo = new THREE.CylinderGeometry(0.03, 0.04, 0.24, 6);
  const pylonMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.4,
    metalness: 0.7,
  });
  const count = 96;
  const perimeterInstanced = new THREE.InstancedMesh(pylonGeo, pylonMat, count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    const ringRadius = 7.4 + (i % 3) * 1.4;
    const scaleY = 0.65 + ((i * 37) % 100) / 110;
    dummy.position.set(Math.cos(angle) * ringRadius, 0.12 * scaleY, Math.sin(angle) * ringRadius);
    dummy.scale.set(1, scaleY, 1);
    dummy.updateMatrix();
    perimeterInstanced.setMatrixAt(i, dummy.matrix);

    color.setHex(i % 8 === 0 ? 0x2563eb : 0x64748b);
    perimeterInstanced.setColorAt(i, color);
  }
  perimeterInstanced.instanceMatrix.needsUpdate = true;
  if (perimeterInstanced.instanceColor) perimeterInstanced.instanceColor.needsUpdate = true;
  perimeterInstanced.computeBoundingSphere();
  group.add(perimeterInstanced);

  return { group, explodableParts, gantryPivot, coreRing, perimeterInstanced };
}

export function createProjectStation(
  projectId: string,
  textures: ProceduralTexturePack,
  isSoftwareGl: boolean
): StationBuildResult {
  const group = new THREE.Group();
  const explodableParts: ExplodablePart[] = [];
  const animatedNodes: StationBuildResult['animatedNodes'] = {};

  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x181c24,
    roughness: 0.55,
    metalness: 0.25,
  });
  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.22,
    metalness: 0.88,
  });
  const cobaltMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.28,
    metalness: 0.45,
  });
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    roughness: 0.35,
    metalness: 0.35,
  });

  // Shared Grounded Base Pad for every Station
  const baseGeo = makeBeveledSlab(2.3, 2.3, 0.2, 0.04);
  const baseMesh = new THREE.Mesh(baseGeo, slateMat);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);
  registerExplodable(explodableParts, baseMesh, 0, -0.15, 0);

  // Contact shadow underneath station
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.008;
  group.add(shadowMesh);

  if (projectId === 'metro-pulse') {
    // 1. Display Billboard showing live transit map
    const frame = new THREE.Mesh(makeBeveledSlab(1.8, 0.14, 1.15, 0.03), aluminumMat);
    frame.position.set(0, 0.32, -0.55);
    frame.castShadow = true;
    group.add(frame);
    registerExplodable(explodableParts, frame, 0, 0.9, -0.35);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.62, 0.96),
      new THREE.MeshStandardMaterial({ map: textures.transitDisplay, roughness: 0.3 })
    );
    screen.position.set(0, 0.92, -0.44);
    group.add(screen);
    registerExplodable(explodableParts, screen, 0, 0.9, -0.25);

    // 2. Elevated Curved Transit Monorail Loop (TubeGeometry)
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-0.78, 0.42, 0.45),
        new THREE.Vector3(0, 0.56, 0.85),
        new THREE.Vector3(0.78, 0.42, 0.45),
        new THREE.Vector3(0.55, 0.38, -0.05),
        new THREE.Vector3(-0.55, 0.38, -0.05),
      ],
      true
    );
    const track = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.045, 8, true), cobaltMat);
    track.castShadow = true;
    group.add(track);
    registerExplodable(explodableParts, track, 0, 0.45, 0.25);

    // 3. Moving Shuttle Capsule on the Track
    const shuttle = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.08, 0.22, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.6 })
    );
    shuttle.rotation.z = Math.PI / 2;
    group.add(shuttle);
    animatedNodes.shuttle = shuttle;
    animatedNodes.shuttleCurve = curve;
  } else if (projectId === 'doccraft-sandbox') {
    // 1. Machined Desk Stand
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.55, 16), aluminumMat);
    stand.position.set(0, 0.52, -0.25);
    stand.castShadow = true;
    group.add(stand);
    registerExplodable(explodableParts, stand, 0, 0.3, 0);

    // 2. Main Split-Pane Workstation Slab
    const monitor = new THREE.Mesh(makeBeveledSlab(1.85, 0.12, 1.18, 0.03), slateMat);
    monitor.position.set(0, 0.55, -0.15);
    monitor.rotation.x = -0.14;
    monitor.castShadow = true;
    group.add(monitor);
    registerExplodable(explodableParts, monitor, 0, 0.85, 0);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 1.02),
      new THREE.MeshStandardMaterial({ map: textures.codeDisplay, roughness: 0.25 })
    );
    screen.position.set(0, 1.15, -0.17);
    screen.rotation.x = -0.14;
    group.add(screen);
    registerExplodable(explodableParts, screen, 0, 0.85, 0.15);

    // 3. Floating AST Parser Glass Prism
    const prismMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.05,
      metalness: 0.05,
      clearcoat: 1.0,
      transmission: isSoftwareGl ? 0 : 0.85,
      transparent: true,
      opacity: isSoftwareGl ? 0.45 : 1,
      ior: 1.55,
      thickness: 1.0,
    });
    const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), prismMat);
    prism.position.set(0.62, 0.65, 0.58);
    group.add(prism);
    registerExplodable(explodableParts, prism, 0.35, 0.9, 0.35);
    animatedNodes.orbitRing = prism;
  } else if (projectId === 'cadence-align') {
    // 1. Lathe-Turned Precision Aluminum Rotary Jog Wheel
    const profile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.46, 0),
      new THREE.Vector2(0.46, 0.22),
      new THREE.Vector2(0.4, 0.28),
      new THREE.Vector2(0.05, 0.28),
      new THREE.Vector2(0, 0.26),
    ];
    const dialGroup = new THREE.Group();
    const dialBody = new THREE.Mesh(new THREE.LatheGeometry(profile, 32), aluminumMat);
    dialBody.castShadow = true;
    dialGroup.add(dialBody);

    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.2), cobaltMat);
    marker.position.set(0, 0.29, 0.22);
    dialGroup.add(marker);
    dialGroup.position.set(-0.45, 0.26, 0.38);
    group.add(dialGroup);
    registerExplodable(explodableParts, dialGroup, -0.35, 0.55, 0.3);
    animatedNodes.dial = dialGroup;

    // 2. Stepped 3D Audio Waveform Bars Array
    const eqBars: THREE.Mesh[] = [];
    for (let i = 0; i < 9; i += 1) {
      const h = 0.35 + Math.abs(Math.sin(i * 0.7)) * 0.85;
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, h, 0.18),
        i % 2 === 0 ? cobaltMat : aluminumMat
      );
      bar.position.set(-0.75 + i * 0.19, 0.28 + h / 2, -0.45);
      bar.castShadow = true;
      group.add(bar);
      eqBars.push(bar);
      registerExplodable(explodableParts, bar, 0, 0.4 + i * 0.08, -0.2);
    }
    animatedNodes.eqBars = eqBars;
  } else {
    // hostel-ledger (SplitLedger Campus): 4 Graph Nodes + Directed Cash-Flow Pipes
    const nodeCoords: [number, number, number][] = [
      [-0.65, 0.65, -0.55],
      [0.65, 0.85, -0.55],
      [0.65, 0.55, 0.55],
      [-0.65, 0.75, 0.55],
    ];
    nodeCoords.forEach(([nx, ny, nz], idx) => {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.11, ny - 0.2, 16),
        aluminumMat
      );
      pillar.position.set(nx, 0.24 + (ny - 0.2) / 2, nz);
      pillar.castShadow = true;
      group.add(pillar);
      registerExplodable(explodableParts, pillar, nx * 0.3, 0.25, nz * 0.3);

      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 24, 24),
        idx % 2 === 0 ? cobaltMat : emeraldMat
      );
      sphere.position.set(nx, ny + 0.12, nz);
      sphere.castShadow = true;
      group.add(sphere);
      registerExplodable(explodableParts, sphere, nx * 0.45, 0.85 + idx * 0.12, nz * 0.45);
    });

    // Directed Transfer Pipes
    const edgePairs: [number, number][] = [
      [0, 1],
      [1, 2],
      [3, 0],
    ];
    edgePairs.forEach(([a, b]) => {
      const p1 = new THREE.Vector3(...nodeCoords[a]).add(new THREE.Vector3(0, 0.12, 0));
      const p2 = new THREE.Vector3(...nodeCoords[b]).add(new THREE.Vector3(0, 0.12, 0));
      const mid = p1.clone().lerp(p2, 0.5).add(new THREE.Vector3(0, 0.25, 0));
      const pipeCurve = new THREE.CatmullRomCurve3([p1, mid, p2]);
      const pipe = new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 20, 0.035, 8, false), cobaltMat);
      group.add(pipe);
      registerExplodable(explodableParts, pipe, 0, 1.1, 0);
    });
  }

  // Simplified Invisible Raycast Proxy Box on Layer 1
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 2.0, 2.4),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.y = 1.0;
  hitBox.layers.set(1);
  hitBox.userData.projectId = projectId;
  group.add(hitBox);

  return { group, hitBox, explodableParts, animatedNodes };
}
