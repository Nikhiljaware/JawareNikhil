import * as THREE from 'three';
import { CityTexturePack } from './cityTextures';
import { CityColliderRegistry } from './cityColliders';
import { buildAnimatedStadiumCrowd, CrowdSeatSpec } from './buildStadiumCrowd';

interface BaseballPlayerRig {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  bat?: THREE.Mesh;
  role: 'pitcher' | 'batter' | 'catcher' | 'runner' | 'infielder' | 'outfielder';
  baseX: number;
  baseZ: number;
  rotY: number;
  phase: number;
}

export interface BaseballStadiumResult {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

function createBaseballFieldTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  // Concentric circular mowed outfield stripes anchored around home plate (512, 860)
  const hx = 512;
  const hy = 860;
  for (let r = 1100; r > 0; r -= 52) {
    ctx.fillStyle = Math.floor(r / 52) % 2 === 0 ? '#15803d' : '#16a34a';
    ctx.beginPath();
    ctx.arc(hx, hy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer warning track dirt arc
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 42;
  ctx.beginPath();
  ctx.arc(hx, hy, 740, -Math.PI * 0.78, -Math.PI * 0.22);
  ctx.stroke();

  // Clay Infield Diamond Fan
  ctx.fillStyle = '#c2783e';
  ctx.beginPath();
  ctx.arc(hx, hy - 140, 265, -Math.PI * 0.92, -Math.PI * 0.08);
  ctx.lineTo(hx + 72, hy + 46);
  ctx.lineTo(hx - 72, hy + 46);
  ctx.closePath();
  ctx.fill();

  // Inner Grass Diamond Square (between bases)
  ctx.fillStyle = '#15803d';
  ctx.beginPath();
  ctx.moveTo(hx, hy - 285); // 2nd base
  ctx.lineTo(hx + 145, hy - 140); // 1st base
  ctx.lineTo(hx, hy + 5); // Home
  ctx.lineTo(hx - 145, hy - 140); // 3rd base
  ctx.closePath();
  ctx.fill();

  // Pitcher's dirt mound & white rubber
  ctx.fillStyle = '#b46933';
  ctx.beginPath();
  ctx.arc(hx, hy - 140, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(hx - 14, hy - 143, 28, 6);

  // Home plate dirt circle
  ctx.fillStyle = '#c2783e';
  ctx.beginPath();
  ctx.arc(hx, hy, 54, 0, Math.PI * 2);
  ctx.fill();

  // White foul lines fanning out to outfield
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.95)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx - 540, hy - 540);
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx + 540, hy - 540);
  ctx.stroke();

  // Base chalk diamond & 4 bases
  ctx.fillStyle = '#f8fafc';
  [
    [hx + 145, hy - 140], // 1st
    [hx, hy - 285], // 2nd
    [hx - 145, hy - 140], // 3rd
    [hx, hy], // Home
  ].forEach(([bx, by]) => {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-10, -10, 20, 20);
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Builds a complete 3D Baseball Ground & Diamond Stadium cleanly positioned between
 * Cricket Stadium (East Road x=40) and East Beach (x=68..88) at (56.5, 0, 88).
 */
export function buildBaseballStadium(
  textures: CityTexturePack,
  colliders: CityColliderRegistry,
  maxAnisotropy = 4
): BaseballStadiumResult {
  const stadium = new THREE.Group();
  const cx = 56.5;
  const cz = 88.0;
  stadium.position.set(cx, 0, cz);

  // Register solid collider (24m x 28m)
  colliders.addBox(cx, cz, 24.0, 28.0, 0);

  const apronMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.84 });
  const apron = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.22, 28.0), apronMat);
  apron.position.y = 0.11;
  apron.receiveShadow = true;
  stadium.add(apron);

  // Turf Field Surface (21.6m x 24.6m)
  const fieldTex = createBaseballFieldTexture(maxAnisotropy);
  const fieldMat = new THREE.MeshStandardMaterial({
    map: fieldTex,
    roughness: 0.88,
    metalness: 0.02,
  });
  const field = new THREE.Mesh(new THREE.PlaneGeometry(21.6, 24.6), fieldMat);
  field.rotation.x = -Math.PI / 2;
  field.position.set(0, 0.23, 0);
  field.receiveShadow = true;
  stadium.add(field);

  // Outfield Curved Home-Run Padded Wall with Yellow Top Rail (North end z < 0)
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.6 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  const fenceSegCount = 13;
  for (let i = 0; i < fenceSegCount; i += 1) {
    const a = -Math.PI * 0.88 + (i / (fenceSegCount - 1)) * (Math.PI * 0.76);
    const fx = Math.cos(a) * 10.6;
    const fz = 8.4 + Math.sin(a) * 19.6;
    if (Math.abs(fx) > 11.4 || fz < -12.6 || fz > 12.6) continue;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 0.28), wallMat);
    seg.position.set(fx, 0.9, fz);
    seg.rotation.y = -a + Math.PI / 2;
    seg.castShadow = true;
    stadium.add(seg);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 0.34), railMat);
    rail.position.set(fx, 1.62, fz);
    rail.rotation.y = -a + Math.PI / 2;
    stadium.add(rail);
  }

  // Twin Tall Yellow Foul Poles at Left & Right Field Corners
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.1, 5.2, 8);
  [-9.6, 9.6].forEach((px) => {
    const foulPole = new THREE.Mesh(poleGeo, railMat);
    foulPole.position.set(px, 2.8, -5.2);
    foulPole.castShadow = true;
    stadium.add(foulPole);
  });

  // Home-Plate Backstop Screen & Canopy Grandstand (South end z = +9..+13)
  const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const seatRedMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.58 });
  const seatBlueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.58 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42 });

  const baseballCrowdSeats: CrowdSeatSpec[] = [];
  const bbJerseys = [0x2563eb, 0xf8fafc, 0xe11d48, 0xfbbf24, 0x0ea5e9];
  const bbCaps = [0x1d4ed8, 0x991b1b, 0x0f172a];
  const bbSkin = [0xf1c27d, 0xd99b78, 0xc68642, 0x8d5524];

  for (let t = 0; t < 3; t += 1) {
    const tierZ = 11.2 + t * 0.9;
    const tier = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.58, 1.05), standMat);
    tier.position.set(0, 0.52 + t * 0.58, tierZ);
    tier.castShadow = true;
    stadium.add(tier);

    const seats = new THREE.Mesh(
      new THREE.BoxGeometry(14.0, 0.14, 0.76),
      t % 2 === 0 ? seatBlueMat : seatRedMat
    );
    seats.position.set(0, 0.85 + t * 0.58, tierZ);
    stadium.add(seats);

    const seatTopY = 0.92 + t * 0.58;
    for (let sIdx = 0; sIdx < 12; sIdx += 1) {
      const sx = -5.85 + sIdx * 1.06;
      const seed = t * 15 + sIdx;
      baseballCrowdSeats.push({
        x: sx,
        y: seatTopY,
        z: tierZ,
        rotY: Math.PI, // Facing North (-Z) toward Home Plate & Diamond
        jerseyColor: bbJerseys[seed % bbJerseys.length],
        capColor: bbCaps[(seed + t) % bbCaps.length],
        skinColor: bbSkin[seed % bbSkin.length],
        waveAngle: (sIdx / 12) * Math.PI * 1.6 + t * 0.3,
        phase: seed * 0.61,
        scale: 0.9 + (seed % 4) * 0.04,
      });
    }
  }

  // Grandstand Shade Canopy + Columns
  const grandRoof = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.18, 4.2), roofMat);
  grandRoof.position.set(0, 4.1, 12.1);
  grandRoof.rotation.x = -0.14;
  grandRoof.castShadow = true;
  stadium.add(grandRoof);

  [-6.8, 0, 6.8].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 8), standMat);
    col.position.set(px, 2.1, 13.4);
    stadium.add(col);
  });

  // Curved Steel Mesh Backstop behind Home Plate (z = +9.8)
  const netMat = new THREE.MeshBasicMaterial({
    color: 0xcbd5e1,
    wireframe: true,
    transparent: true,
    opacity: 0.48,
  });
  const backstop = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.2, 2.6, 12, 2, true, Math.PI * 0.18, Math.PI * 0.64),
    netMat
  );
  backstop.position.set(0, 1.5, 7.6);
  stadium.add(backstop);

  // Twin Team Dugouts + Standing Foul-Line Bleacher Fans along 1st-Base (East) and 3rd-Base (West)
  [-1, 1].forEach((side) => {
    const dug = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.85, 5.2),
      side < 0 ? seatBlueMat : seatRedMat
    );
    dug.position.set(side * 9.8, 1.12, 5.8);
    dug.castShadow = true;
    stadium.add(dug);

    for (let f = 0; f < 10; f += 1) {
      const fz = -3.6 + f * 1.25;
      if (fz > 3.0 && fz < 8.6) continue; // Keep clear of dugout box
      const seed = (side < 0 ? 50 : 120) + f;
      baseballCrowdSeats.push({
        x: side * 9.85,
        y: 0.24,
        z: fz,
        rotY: side < 0 ? Math.PI / 2 : -Math.PI / 2,
        jerseyColor: side < 0 ? 0x2563eb : 0xe11d48,
        capColor: side < 0 ? 0x1e3a8a : 0x991b1b,
        skinColor: bbSkin[seed % bbSkin.length],
        waveAngle: (side < 0 ? 0 : Math.PI) + f * 0.35,
        phase: seed * 0.72,
        scale: 0.94,
      });
    }
  });

  const baseballCrowd = buildAnimatedStadiumCrowd(baseballCrowdSeats);
  stadium.add(baseballCrowd.group);

  // Center-Field Digital Baseball Scoreboard
  const sbBack = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.6, 0.35), standMat);
  sbBack.position.set(0, 4.2, -12.6);
  stadium.add(sbBack);

  const sbTex = textures.createSignTexture('INN 7 · BASES LOADED', 'VICE SOX  4 - 3  BEACH', '#38BDF8');
  const sbFace = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 2.3),
    new THREE.MeshBasicMaterial({ map: sbTex })
  );
  sbFace.position.set(0, 4.2, -12.4);
  stadium.add(sbFace);

  // 4 Baseball Floodlight Masts
  const mastMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.35 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef9c3,
    emissiveIntensity: 2.0,
  });
  [
    [-10.8, -11.4],
    [10.8, -11.4],
    [-10.8, 11.4],
    [10.8, 11.4],
  ].forEach(([fx, fz]) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 10.5, 8), mastMat);
    mast.position.set(fx, 5.25, fz);
    stadium.add(mast);

    const head = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 0.3), standMat);
    head.position.set(fx, 10.5, fz);
    head.lookAt(0, 0, 0);
    stadium.add(head);

    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.9), glowMat);
    face.position.set(fx, 10.5, fz);
    face.lookAt(0, 0, 0);
    face.translateZ(0.18);
    stadium.add(face);
  });

  // 10 Animated Baseball Players + Flying White Baseball
  const homeKitMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const homeCapMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 });
  const awayKitMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
  const awayCapMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd99b78, roughness: 0.65 });
  const batMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.68 });

  const bLegGeo = new THREE.BoxGeometry(0.12, 0.54, 0.12);
  bLegGeo.translate(0, -0.27, 0);
  const bArmGeo = new THREE.BoxGeometry(0.09, 0.42, 0.09);
  bArmGeo.translate(0, -0.21, 0);

  const players: BaseballPlayerRig[] = [];
  const roster: {
    x: number;
    z: number;
    rotY: number;
    role: BaseballPlayerRig['role'];
    isOffense: boolean;
  }[] = [
    { x: 0, z: 5.3, rotY: 0, role: 'pitcher', isOffense: false },
    { x: -0.65, z: 8.6, rotY: Math.PI * 0.85, role: 'batter', isOffense: true },
    { x: 0, z: 9.6, rotY: Math.PI, role: 'catcher', isOffense: false },
    { x: 3.1, z: 5.4, rotY: Math.PI, role: 'runner', isOffense: true }, // On 1st Base ready to sprint
    { x: 3.5, z: 4.5, rotY: -0.6, role: 'infielder', isOffense: false }, // 1st Base
    { x: 1.6, z: 1.9, rotY: 0, role: 'infielder', isOffense: false }, // 2nd Base
    { x: -1.8, z: 2.1, rotY: 0.2, role: 'infielder', isOffense: false }, // Shortstop
    { x: -3.5, z: 4.8, rotY: 0.6, role: 'infielder', isOffense: false }, // 3rd Base
    { x: -5.8, z: -4.2, rotY: 0.35, role: 'outfielder', isOffense: false }, // Left Field
    { x: 0.4, z: -6.8, rotY: 0, role: 'outfielder', isOffense: false }, // Center Field
    { x: 5.8, z: -4.0, rotY: -0.35, role: 'outfielder', isOffense: false }, // Right Field
  ];

  roster.forEach((sp, idx) => {
    const p = new THREE.Group();
    p.position.set(sp.x, 0.24, sp.z);
    p.rotation.y = sp.rotY;

    const uMat = sp.isOffense ? awayKitMat : homeKitMat;
    const capMat = sp.isOffense ? awayCapMat : homeCapMat;

    const leftLeg = new THREE.Mesh(bLegGeo, uMat);
    leftLeg.position.set(-0.08, 0.54, 0);
    const rightLeg = new THREE.Mesh(bLegGeo, uMat);
    rightLeg.position.set(0.08, 0.54, 0);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.2), uMat);
    torso.position.y = 0.78;
    torso.castShadow = true;

    const leftArm = new THREE.Mesh(bArmGeo, uMat);
    leftArm.position.set(-0.21, 0.98, 0);
    const rightArm = new THREE.Mesh(bArmGeo, uMat);
    rightArm.position.set(0.21, 0.98, 0);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), skinMat);
    head.position.y = 1.18;
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.142, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
      capMat
    );
    cap.position.y = 1.2;

    p.add(leftLeg, rightLeg, torso, leftArm, rightArm, head, cap);

    let bat: THREE.Mesh | undefined;
    if (sp.role === 'batter') {
      bat = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.02, 0.78, 6), batMat);
      bat.position.set(0.06, -0.42, 0.16);
      bat.rotation.x = 0.45;
      rightArm.add(bat);
    }

    stadium.add(p);
    players.push({
      group: p,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      bat,
      role: sp.role,
      baseX: sp.x,
      baseZ: sp.z,
      rotY: sp.rotY,
      phase: idx * 0.65,
    });
  });

  // Crisp White Baseball
  const baseball = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
  );
  baseball.castShadow = true;
  stadium.add(baseball);

  const update = (elapsed: number) => {
    const cycle = (elapsed * 0.22) % 1; // ~4.5s pitch -> hit -> base sprint -> center-field relay

    for (let i = 0; i < players.length; i += 1) {
      const p = players[i];
      if (p.role === 'pitcher') {
        if (cycle < 0.25) {
          // Wind-up & pitch release
          const wT = cycle / 0.25;
          p.leftLeg.rotation.x = Math.sin(wT * Math.PI) * -0.75;
          p.rightArm.rotation.x = -Math.sin(wT * Math.PI) * 2.2;
          p.group.position.set(p.baseX, 0.24, p.baseZ + wT * 0.35);
        } else {
          p.group.position.set(p.baseX, 0.24, p.baseZ);
          p.leftLeg.rotation.x = 0;
          p.rightArm.rotation.x = -0.35;
        }
      } else if (p.role === 'batter') {
        if (cycle >= 0.32 && cycle < 0.46) {
          const swingT = (cycle - 0.32) / 0.14;
          const arc = Math.sin(swingT * Math.PI);
          p.group.rotation.y = p.rotY + arc * 1.45;
          p.rightArm.rotation.x = -0.8 - arc * 1.1;
          p.leftArm.rotation.x = -0.8 - arc * 1.1;
        } else {
          p.group.rotation.y = p.rotY;
          p.rightArm.rotation.x = -0.75;
          p.leftArm.rotation.x = -0.75;
        }
      } else if (p.role === 'runner') {
        if (cycle >= 0.4 && cycle < 0.85) {
          // Sprint from 1st Base -> 2nd -> 3rd -> return ready
          const rT = (cycle - 0.4) / 0.45;
          let rx = 3.1;
          let rz = 5.4;
          let ry = -0.78;
          if (rT < 0.45) {
            const u = rT / 0.45;
            rx = THREE.MathUtils.lerp(3.1, 0, u);
            rz = THREE.MathUtils.lerp(5.4, 2.2, u);
            ry = -Math.PI * 0.75;
          } else if (rT < 0.9) {
            const u = (rT - 0.45) / 0.45;
            rx = THREE.MathUtils.lerp(0, -3.1, u);
            rz = THREE.MathUtils.lerp(2.2, 5.4, u);
            ry = Math.PI * 0.75;
          } else {
            const u = (rT - 0.9) / 0.1;
            rx = THREE.MathUtils.lerp(-3.1, 3.1, u);
            rz = 5.4;
            ry = Math.PI / 2;
          }
          p.group.position.set(rx, 0.24, rz);
          p.group.rotation.y = ry;
          const sprint = Math.sin(elapsed * 12) * 0.65;
          p.leftLeg.rotation.x = sprint;
          p.rightLeg.rotation.x = -sprint;
          p.leftArm.rotation.x = -sprint * 0.7;
          p.rightArm.rotation.x = sprint * 0.7;
        } else {
          p.group.position.set(p.baseX, 0.24, p.baseZ);
          p.leftLeg.rotation.x = 0;
          p.rightLeg.rotation.x = 0;
        }
      } else if (p.role === 'catcher') {
        p.leftArm.rotation.x = -0.7;
        p.rightArm.rotation.x = -0.7;
        p.group.position.set(Math.sin(elapsed * 2.5) * 0.15, 0.24, p.baseZ);
      } else if (p.role === 'outfielder') {
        // Center fielder charges forward on hit flyball (0.45..0.75)
        if (i === 9 && cycle >= 0.42 && cycle < 0.76) {
          const fT = Math.sin(((cycle - 0.42) / 0.34) * Math.PI);
          p.group.position.set(p.baseX, 0.24, p.baseZ + fT * 2.1);
          const stride = Math.sin(elapsed * 9.5) * 0.5;
          p.leftLeg.rotation.x = stride;
          p.rightLeg.rotation.x = -stride;
        } else {
          const drift = Math.sin(elapsed * 1.8 + p.phase) * 0.35;
          p.group.position.set(p.baseX + drift, 0.24, p.baseZ);
          const step = Math.sin(elapsed * 3.5 + p.phase) * 0.16;
          p.leftLeg.rotation.x = step;
          p.rightLeg.rotation.x = -step;
        }
      } else {
        const shuffle = Math.sin(elapsed * 2.4 + p.phase) * 0.42;
        p.group.position.set(p.baseX + shuffle, 0.24, p.baseZ);
        const step = Math.sin(elapsed * 4.2 + p.phase) * 0.22;
        p.leftLeg.rotation.x = step;
        p.rightLeg.rotation.x = -step;
      }
    }

    // Animate Baseball trajectory: mound -> home -> center-field fly ball -> return throw
    if (cycle < 0.24) {
      baseball.position.set(0.2, 1.18, 5.3);
    } else if (cycle < 0.38) {
      const t = (cycle - 0.24) / 0.14;
      baseball.position.set(0.05, 1.15 - t * 0.12, 5.3 + t * 3.3);
    } else if (cycle < 0.68) {
      const t = (cycle - 0.38) / 0.3;
      baseball.position.set(
        THREE.MathUtils.lerp(0, 0.4, t),
        1.0 + Math.sin(t * Math.PI) * 3.6,
        THREE.MathUtils.lerp(8.6, -4.7, t)
      );
    } else {
      const t = (cycle - 0.68) / 0.32;
      baseball.position.set(
        THREE.MathUtils.lerp(0.4, 0.2, t),
        1.1 + Math.sin(t * Math.PI) * 1.8,
        THREE.MathUtils.lerp(-4.7, 5.3, t)
      );
    }

    baseballCrowd.update(elapsed);
  };

  return { group: stadium, update };
}
