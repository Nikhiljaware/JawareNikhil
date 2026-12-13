import * as THREE from 'three';
import { CityTexturePack } from './cityTextures';
import { CityColliderRegistry } from './cityColliders';
import { buildAnimatedStadiumCrowd, CrowdSeatSpec } from './buildStadiumCrowd';

interface FootballPlayerRig {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  team: 'red' | 'blue' | 'keeper';
  baseX: number;
  baseZ: number;
  ampX: number;
  ampZ: number;
  freq: number;
  phase: number;
}

export interface FootballStadiumResult {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

function createFootballPitchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  // Rich striped mowed pitch
  for (let i = 0; i < 16; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#16a34a';
    ctx.fillRect(0, (i * 1024) / 16, 1024, 1024 / 16);
  }

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.94)';
  ctx.lineWidth = 8;
  // Outer touchlines & goal lines
  ctx.strokeRect(48, 42, 928, 940);

  // Halfway line + center circle + spot
  ctx.beginPath();
  ctx.moveTo(48, 512);
  ctx.lineTo(976, 512);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(512, 512, 118, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(512, 512, 10, 0, Math.PI * 2);
  ctx.fill();

  // Top & Bottom 18-yard & 6-yard penalty boxes + penalty arcs
  ctx.strokeRect(272, 42, 480, 152);
  ctx.strokeRect(392, 42, 240, 56);
  ctx.strokeRect(272, 830, 480, 152);
  ctx.strokeRect(392, 926, 240, 56);

  // Penalty spots
  ctx.beginPath();
  ctx.arc(512, 146, 8, 0, Math.PI * 2);
  ctx.arc(512, 878, 8, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Builds a complete GTA 6-scale Football Stadium right beside the Hospital road (-84, 0, 76),
 * complete with striped pitch, goalposts & nets, spectator stands, floodlights, scoreboard,
 * and 12 animated moving football players + passing ball.
 */
export function buildFootballStadium(
  textures: CityTexturePack,
  colliders: CityColliderRegistry,
  maxAnisotropy = 4
): FootballStadiumResult {
  const stadium = new THREE.Group();
  const cx = -84;
  const cz = 76;
  stadium.position.set(cx, 0, cz);

  // Register full solid collider for the Football Stadium (34m x 38m)
  colliders.addBox(cx, cz, 34, 38, 0);

  const apronMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.82 });
  const apron = new THREE.Mesh(new THREE.BoxGeometry(34, 0.22, 38), apronMat);
  apron.position.y = 0.11;
  apron.receiveShadow = true;
  stadium.add(apron);

  // Striped Football Pitch (24m x 30m)
  const pitchTex = createFootballPitchTexture(maxAnisotropy);
  const pitchMat = new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.86, metalness: 0.02 });
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(24, 30), pitchMat);
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.y = 0.24;
  pitch.receiveShadow = true;
  stadium.add(pitch);

  // 2 Crisp White Goals + Mesh Nets at z = ±14.2 local
  const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.3 });
  const netMat = new THREE.MeshBasicMaterial({
    color: 0xe2e8f0,
    wireframe: true,
    transparent: true,
    opacity: 0.65,
  });

  [-1, 1].forEach((dir) => {
    const gz = dir * 13.8;
    const goal = new THREE.Group();
    goal.position.set(0, 0.24, gz);
    if (dir < 0) goal.rotation.y = Math.PI;

    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), postMat);
    postL.position.set(-2.3, 1.1, 0);
    const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), postMat);
    postR.position.set(2.3, 1.1, 0);
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.76, 8), postMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, 2.2, 0);

    const netBox = new THREE.Mesh(new THREE.BoxGeometry(4.55, 2.15, 1.25), netMat);
    netBox.position.set(0, 1.08, 0.65);

    goal.add(postL, postR, crossbar, netBox);
    stadium.add(goal);
  });

  // Tiered Spectator Stands along West & East Sidelines + Canopy Roofs
  const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.2 });
  const seatRedMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.6 });
  const seatBlueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6 });

  const footballCrowdSeats: CrowdSeatSpec[] = [];
  const fbSkinTones = [0xf1c27d, 0xd99b78, 0xc68642, 0x8d5524];
  const redSectionJerseys = [0xef4444, 0xe11d48, 0xf8fafc, 0xfbbf24];
  const blueSectionJerseys = [0x0284c7, 0x38bdf8, 0xf8fafc, 0x6366f1];

  [-1, 1].forEach((side) => {
    const sx = side * 14.2;
    const faceRotY = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    const jerseys = side < 0 ? redSectionJerseys : blueSectionJerseys;

    for (let tier = 0; tier < 3; tier += 1) {
      const stepX = sx + side * tier * 1.05;
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 26), standMat);
      step.position.set(stepX, 0.55 + tier * 0.7, 0);
      step.castShadow = true;
      step.receiveShadow = true;
      stadium.add(step);

      const seat = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.16, 25.4),
        side < 0 ? seatRedMat : seatBlueMat
      );
      seat.position.set(stepX, 0.94 + tier * 0.7, 0);
      stadium.add(seat);

      const seatTopY = 1.02 + tier * 0.7;
      for (let sIdx = 0; sIdx < 18; sIdx += 1) {
        const sz = -11.7 + sIdx * 1.375;
        const seed = (side < 0 ? 0 : 100) + tier * 20 + sIdx;
        footballCrowdSeats.push({
          x: stepX,
          y: seatTopY,
          z: sz,
          rotY: faceRotY,
          jerseyColor: jerseys[seed % jerseys.length],
          capColor: side < 0 ? 0x991b1b : 0x1e3a8a,
          skinColor: fbSkinTones[seed % fbSkinTones.length],
          waveAngle: (side < 0 ? 0 : Math.PI) + (sIdx / 18) * Math.PI + tier * 0.25,
          phase: seed * 0.57,
          scale: 0.92 + (seed % 4) * 0.04,
        });
      }
    }

    // Cantilevered Roof Canopy
    [-9.5, 0, 9.5].forEach((pz) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 4.2, 8), standMat);
      pillar.position.set(sx + side * 2.4, 2.8, pz);
      stadium.add(pillar);
    });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 26.6), roofMat);
    canopy.position.set(sx + side * 1.1, 4.95, 0);
    canopy.rotation.z = side * 0.14;
    canopy.castShadow = true;
    stadium.add(canopy);
  });

  // Standing Fan Rows Behind North & South Goal Ends (flanking goalposts)
  [-1, 1].forEach((endDir) => {
    const endZ = endDir * 15.8;
    const rotY = endDir < 0 ? 0 : Math.PI;
    const jerseys = endDir < 0 ? redSectionJerseys : blueSectionJerseys;
    [-9.6, -8.2, -6.8, -5.4, 5.4, 6.8, 8.2, 9.6].forEach((ex, idx) => {
      const seed = idx + (endDir < 0 ? 300 : 400);
      footballCrowdSeats.push({
        x: ex,
        y: 0.24,
        z: endZ,
        rotY,
        jerseyColor: jerseys[seed % jerseys.length],
        capColor: endDir < 0 ? 0xdc2626 : 0x0284c7,
        skinColor: fbSkinTones[seed % fbSkinTones.length],
        waveAngle: Math.atan2(ex, endZ) + 1.5,
        phase: seed * 0.71,
        scale: 0.95,
      });
    });
  });

  const footballCrowd = buildAnimatedStadiumCrowd(footballCrowdSeats);
  stadium.add(footballCrowd.group);

  // Match Scoreboard at North End Facing Hospital / Harbor Blvd & East Gate
  const fbSignTex = textures.createSignTexture('VICE FC 2 - 1 COASTAL', 'VICE FOOTBALL ARENA', '#10B981');
  const sbBack = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.0, 0.35), standMat);
  sbBack.position.set(0, 4.8, -17.2);
  stadium.add(sbBack);

  const sbFrontFace = new THREE.Mesh(
    new THREE.PlaneGeometry(8.4, 2.7),
    new THREE.MeshBasicMaterial({ map: fbSignTex })
  );
  sbFrontFace.position.set(0, 4.8, -16.98);
  stadium.add(sbFrontFace);

  const sbStreetFace = new THREE.Mesh(
    new THREE.PlaneGeometry(8.4, 2.7),
    new THREE.MeshBasicMaterial({ map: fbSignTex })
  );
  sbStreetFace.rotation.y = Math.PI;
  sbStreetFace.position.set(0, 4.8, -17.42);
  stadium.add(sbStreetFace);

  // 4 Floodlight Masts at Stadium Corners
  const mastMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.35 });
  const floodGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef9c3,
    emissiveIntensity: 2.1,
  });
  [
    [-15.5, -16.5],
    [15.5, -16.5],
    [-15.5, 16.5],
    [15.5, 16.5],
  ].forEach(([fx, fz]) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 13.5, 8), mastMat);
    mast.position.set(fx, 6.75, fz);
    mast.castShadow = true;
    stadium.add(mast);

    const head = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.3, 0.35), standMat);
    head.position.set(fx, 13.5, fz);
    head.lookAt(0, 0, 0);
    stadium.add(head);

    const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.05), floodGlowMat);
    panel.position.set(fx, 13.5, fz);
    panel.lookAt(0, 0, 0);
    panel.translateZ(0.2);
    stadium.add(panel);
  });

  // =========================================================================
  // 12 ANIMATED FOOTBALL PLAYERS (5 Red vs 5 Blue + 2 Keepers) + FOOTBALL
  // =========================================================================
  const headGeo = new THREE.SphereGeometry(0.145, 9, 9);
  const hairGeo = new THREE.SphereGeometry(0.152, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const torsoGeo = new THREE.BoxGeometry(0.36, 0.5, 0.22);
  const legGeo = new THREE.BoxGeometry(0.13, 0.62, 0.14);
  legGeo.translate(0, -0.31, 0);
  const armGeo = new THREE.BoxGeometry(0.1, 0.44, 0.1);
  armGeo.translate(0, -0.22, 0);

  const skinMats = [0xf1c27d, 0xc68642, 0x8d5524, 0xe0ac69].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 })
  );
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });
  const redKitMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.52 });
  const blueKitMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.52 });
  const keeperKitMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.52 });
  const shortsWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });

  const playerSpecs: {
    team: 'red' | 'blue' | 'keeper';
    baseX: number;
    baseZ: number;
    ampX: number;
    ampZ: number;
    freq: number;
    phase: number;
  }[] = [
    // 2 Goalkeepers guarding z = -13.0 and z = +13.0
    { team: 'keeper', baseX: 0, baseZ: -12.8, ampX: 1.8, ampZ: 0.2, freq: 1.8, phase: 0 },
    { team: 'keeper', baseX: 0, baseZ: 12.8, ampX: 1.8, ampZ: 0.2, freq: 1.7, phase: 1.4 },

    // 5 Red Team Outfielders
    { team: 'red', baseX: -4.2, baseZ: -6.5, ampX: 2.0, ampZ: 3.2, freq: 1.1, phase: 0.2 },
    { team: 'red', baseX: 4.5, baseZ: -5.8, ampX: 1.8, ampZ: 3.4, freq: 1.25, phase: 1.6 },
    { team: 'red', baseX: 0.0, baseZ: -0.5, ampX: 3.6, ampZ: 4.8, freq: 1.05, phase: 0.8 },
    { team: 'red', baseX: -5.5, baseZ: 4.5, ampX: 2.4, ampZ: 4.5, freq: 1.35, phase: 2.3 },
    { team: 'red', baseX: 4.0, baseZ: 6.0, ampX: 2.8, ampZ: 4.2, freq: 1.18, phase: 3.1 },

    // 5 Blue Team Outfielders
    { team: 'blue', baseX: 4.2, baseZ: 6.8, ampX: 2.2, ampZ: 3.0, freq: 1.15, phase: 0.5 },
    { team: 'blue', baseX: -4.4, baseZ: 5.5, ampX: 2.0, ampZ: 3.5, freq: 1.22, phase: 2.1 },
    { team: 'blue', baseX: 0.4, baseZ: 0.8, ampX: 3.8, ampZ: 4.5, freq: 1.08, phase: 2.8 },
    { team: 'blue', baseX: 5.2, baseZ: -4.2, ampX: 2.4, ampZ: 4.4, freq: 1.3, phase: 1.0 },
    { team: 'blue', baseX: -3.8, baseZ: -6.2, ampX: 2.6, ampZ: 4.0, freq: 1.14, phase: 3.7 },
  ];

  const players: FootballPlayerRig[] = [];

  playerSpecs.forEach((spec, idx) => {
    const g = new THREE.Group();
    const skinMat = skinMats[idx % skinMats.length];
    const kitMat =
      spec.team === 'keeper' ? keeperKitMat : spec.team === 'red' ? redKitMat : blueKitMat;

    const leftLeg = new THREE.Mesh(legGeo, shortsWhiteMat);
    leftLeg.position.set(-0.09, 0.62, 0);
    const rightLeg = new THREE.Mesh(legGeo, shortsWhiteMat);
    rightLeg.position.set(0.09, 0.62, 0);

    const torso = new THREE.Mesh(torsoGeo, kitMat);
    torso.position.set(0, 0.88, 0);
    torso.castShadow = true;

    const leftArm = new THREE.Mesh(armGeo, skinMat);
    leftArm.position.set(-0.24, 1.08, 0);
    const rightArm = new THREE.Mesh(armGeo, skinMat);
    rightArm.position.set(0.24, 1.08, 0);

    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.set(0, 1.28, 0);
    const hair = new THREE.Mesh(hairGeo, hairMat);
    hair.position.set(0, 1.31, -0.01);

    g.add(leftLeg, rightLeg, torso, leftArm, rightArm, head, hair);
    g.position.set(spec.baseX, 0.24, spec.baseZ);
    stadium.add(g);

    players.push({
      group: g,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      team: spec.team,
      baseX: spec.baseX,
      baseZ: spec.baseZ,
      ampX: spec.ampX,
      ampZ: spec.ampZ,
      freq: spec.freq,
      phase: spec.phase,
    });
  });

  // Animated Football
  const football = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
  );
  football.castShadow = true;
  stadium.add(football);

  const update = (elapsed: number) => {
    // Pass ball across midfield & wings in a smooth dynamic trajectory
    const bx = Math.sin(elapsed * 1.15) * 6.2 + Math.cos(elapsed * 2.3) * 1.8;
    const bz = Math.cos(elapsed * 0.85) * 9.5;
    const bounce = Math.abs(Math.sin(elapsed * 3.8)) * 0.55;
    football.position.set(bx, 0.43 + bounce, bz);
    football.rotation.set(elapsed * 4.2, elapsed * 2.5, 0);

    for (let i = 0; i < players.length; i += 1) {
      const p = players[i];
      const t = elapsed * p.freq + p.phase;
      const px = p.baseX + Math.sin(t) * p.ampX;
      const pz = p.baseZ + Math.cos(t * 0.85) * p.ampZ;

      const vx = Math.cos(t) * p.ampX * p.freq;
      const vz = -Math.sin(t * 0.85) * p.ampZ * p.freq * 0.85;

      p.group.position.set(px, 0.24, pz);
      if (p.team === 'keeper') {
        p.group.rotation.y = p.baseZ < 0 ? 0 : Math.PI;
        const dive = Math.sin(elapsed * 2.6 + p.phase) * 0.45;
        p.leftArm.rotation.z = -0.6 - Math.abs(dive) * 0.5;
        p.rightArm.rotation.z = 0.6 + Math.abs(dive) * 0.5;
        p.leftLeg.rotation.x = dive * 0.35;
        p.rightLeg.rotation.x = -dive * 0.35;
      } else {
        p.group.rotation.y = Math.atan2(vx, vz);
        const speedMag = Math.hypot(vx, vz);
        const stride = Math.sin(elapsed * (5.2 + speedMag * 0.6) + p.phase) * 0.58;
        p.leftLeg.rotation.x = stride;
        p.rightLeg.rotation.x = -stride;
        p.leftArm.rotation.x = -stride * 0.8;
        p.rightArm.rotation.x = stride * 0.8;
      }
    }

    footballCrowd.update(elapsed);
  };

  return { group: stadium, update };
}
